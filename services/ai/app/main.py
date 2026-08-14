from fastapi import FastAPI, UploadFile, File
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

from core.config import settings
from providers.factory import get_ai_provider
from providers.base import AIProvider
from routers.quality import router as quality_router

app = FastAPI(title="DriveRelay AI Service")
app.include_router(quality_router, prefix="/ai")

# CORS
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.cors_origin],
    allow_methods=["*"],
    allow_headers=["*"],
)


def _get_provider() -> AIProvider:
    return get_ai_provider()


@app.get("/health")
def health_check():
    return {"status": "ok", "service": "driverelay-ai", "provider": settings.ai_provider}


# --- Models ---


class ImageQualityRequest(BaseModel):
    storage_key: str
    category: str


class OdometerRequest(BaseModel):
    storage_key: str


class OdometerResponse(BaseModel):
    reading_km: float
    confidence: float
    raw_ocr_text: str
    model: str
    model_version: str


class CompareRequest(BaseModel):
    booking_id: str
    category: str
    before_storage_key: str
    after_storage_key: str


class CompareResponse(BaseModel):
    status: str
    category: str
    description: str
    confidence: float
    requires_review: bool
    model: str
    model_version: str
    timestamp: str


# --- Endpoints ---


@app.post("/ai/odometer", response_model=OdometerResponse)
async def extract_odometer(file: UploadFile = File(...)):
    """Extract the odometer reading from a dashboard photo using Gemini OCR."""
    file_bytes = await file.read()
    provider = _get_provider()

    prompt = (
        "This is a photo of a vehicle odometer. Extract the exact numeric reading "
        "in kilometres. Respond with only the number, then 'Confidence: 0.XX' with "
        "your confidence between 0 and 1."
    )
    result = await provider.extract_text(file_bytes, prompt)

    import re

    match = re.search(r"[\d][\d,\s]*[\d]", result.get("text", ""))
    raw = match.group(0).replace(",", "").replace(" ", "") if match else ""
    try:
        reading = float(raw) if raw else 0.0
    except ValueError:
        reading = 0.0

    return OdometerResponse(
        reading_km=reading,
        confidence=result.get("confidence", 0.0),
        raw_ocr_text=result.get("text", ""),
        model=result.get("model", provider.get_model_info()["model"]),
        model_version=result.get("model_version", provider.get_model_info()["model_version"]),
    )


@app.post("/ai/compare", response_model=CompareResponse)
async def compare_photos(req: CompareRequest, before: UploadFile = File(...), after: UploadFile = File(...)):
    """
    Compare two photos of the same vehicle section and produce a structured finding.

    Language rules: the model never asserts who caused damage — only whether the
    visual evidence changed.
    """
    before_bytes = await before.read()
    after_bytes = await after.read()
    provider = _get_provider()

    prompt = (
        "Compare these two photos of the same section of the same vehicle. "
        "Photo 1 was taken before a trip, photo 2 after. Determine the visual condition change. "
        "Respond with EXACTLY one of these statuses: NO_SIGNIFICANT_CHANGE, EXISTING_DAMAGE, "
        "POSSIBLE_NEW_DAMAGE, INCONCLUSIVE, RETAKE_REQUIRED. "
        "Then one short sentence describing the evidence. Never assign blame to any person. "
        "End with 'Confidence: 0.XX'."
    )
    result = await provider.compare_images(before_bytes, after_bytes, prompt)

    requires_review = result["result_type"] in ("POSSIBLE_NEW_DAMAGE", "INCONCLUSIVE", "RETAKE_REQUIRED")
    return CompareResponse(
        status=result["result_type"],
        category=req.category,
        description=result["description"],
        confidence=result["confidence"],
        requires_review=requires_review,
        model=result["model"],
        model_version=result["model_version"],
        timestamp=datetime.utcnow().isoformat() + "Z",
    )


class ConditionRequest(BaseModel):
    booking_id: str
    findings: List[dict] = []


class ConditionResponse(BaseModel):
    overall_status: str
    findings_count: int
    confidence: float
    requires_review: bool
    model: str
    model_version: str


@app.post("/ai/vehicle-condition", response_model=ConditionResponse)
async def analyze_vehicle_condition(req: ConditionRequest):
    """Aggregate per-category comparison findings into an overall condition."""
    findings = req.findings or []
    if not findings:
        return ConditionResponse(
            overall_status="INCONCLUSIVE",
            findings_count=0,
            confidence=0.0,
            requires_review=True,
            model="aggregator",
            model_version="1.0",
        )

    serious = [f for f in findings if f.get("result_type") in ("POSSIBLE_NEW_DAMAGE", "RETAKE_REQUIRED")]
    existing = [f for f in findings if f.get("result_type") == "EXISTING_DAMAGE"]
    unchanged = [f for f in findings if f.get("result_type") == "NO_SIGNIFICANT_CHANGE"]

    if serious:
        overall = "POSSIBLE_NEW_DAMAGE"
        requires_review = True
    elif existing and not unchanged:
        overall = "EXISTING_DAMAGE"
        requires_review = False
    elif unchanged and not existing:
        overall = "NO_SIGNIFICANT_CHANGE"
        requires_review = False
    else:
        overall = "INCONCLUSIVE"
        requires_review = True

    avg_confidence = (
        sum(float(f.get("confidence", 0)) for f in findings) / len(findings)
        if findings
        else 0.0
    )

    return ConditionResponse(
        overall_status=overall,
        findings_count=len(findings),
        confidence=round(avg_confidence, 2),
        requires_review=requires_review,
        model="aggregator",
        model_version="1.0",
    )


class ReportRequest(BaseModel):
    booking_id: str
    trip_summary: Optional[dict] = None
    distance_reconciliation: Optional[dict] = None
    findings: List[dict] = []
    odometer: Optional[dict] = None


class ReportResult(BaseModel):
    success: bool
    report_data: Optional[dict] = None
    message: Optional[str] = None


@app.post("/ai/report", response_model=ReportResult)
async def generate_report(req: ReportRequest):
    """
    Generate the final AI-assisted trip and vehicle report.

    Combines trip summary, distance reconciliation, comparison findings,
    odometer records and AI confidence into a structured document.
    """
    findings = req.findings or []
    serious = [f for f in findings if f.get("result_type") == "POSSIBLE_NEW_DAMAGE"]

    report_data = {
        "booking_id": req.booking_id,
        "trip_summary": req.trip_summary,
        "distance_reconciliation": req.distance_reconciliation,
        "odometer": req.odometer,
        "vehicle_condition": {
            "findings": findings,
            "serious_findings": len(serious),
            "total_findings": len(findings),
        },
        "ai_confidence": {
            "inspection": req.trip_summary.get("inspection_confidence", 0.0) if req.trip_summary else 0.0,
            "ocr": req.odometer.get("confidence", 0.0) if req.odometer else 0.0,
            "visual_comparison": (
                round(sum(float(f.get("confidence", 0)) for f in findings) / len(findings), 2)
                if findings
                else 0.0
            ),
        },
        "generated_at": datetime.utcnow().isoformat() + "Z",
    }

    return ReportResult(success=True, report_data=report_data, message="Report generated.")
