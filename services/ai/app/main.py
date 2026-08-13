from fastapi import FastAPI
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

app = FastAPI(title="DriveRelay AI Service")

@app.get("/health")
def health_check():
    return {"status": "ok", "service": "driverelay-ai"}

# --- Models ---

class ImageQualityRequest(BaseModel):
    storage_key: str
    category: str

class ImageQualityResponse(BaseModel):
    quality_score: float
    is_acceptable: bool
    issues: List[str]

class OdometerRequest(BaseModel):
    storage_key: str

class OdometerResponse(BaseModel):
    reading_km: float
    confidence: float
    raw_ocr_text: str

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

@app.post("/ai/image-quality", response_model=ImageQualityResponse)
def validate_image_quality(req: ImageQualityRequest):
    # Mocking for MVP
    # In a real scenario, this would download the image from S3/R2 and run OpenCV blur detection
    return ImageQualityResponse(
        quality_score=0.95,
        is_acceptable=True,
        issues=[]
    )

@app.post("/ai/odometer", response_model=OdometerResponse)
def extract_odometer(req: OdometerRequest):
    # Mocking for MVP
    return OdometerResponse(
        reading_km=45210.5,
        confidence=0.98,
        raw_ocr_text="45210"
    )

@app.post("/ai/compare", response_model=CompareResponse)
def compare_photos(req: CompareRequest):
    # Mocking for MVP
    # This aligns exactly with the AI Language rules from PRD
    return CompareResponse(
        status="NO_SIGNIFICANT_CHANGE",
        category=req.category,
        description="No significant visual difference was detected.",
        confidence=0.92,
        requires_review=False,
        model="gemini-2.0-flash-mock",
        model_version="mock-1.0",
        timestamp=datetime.utcnow().isoformat() + "Z"
    )
