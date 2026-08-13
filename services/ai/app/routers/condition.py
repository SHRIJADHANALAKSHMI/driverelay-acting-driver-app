"""Vehicle condition analysis endpoint."""

from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter()


class ConditionAnalysis(BaseModel):
    """Overall vehicle condition analysis."""
    overall_status: str
    findings_count: int
    findings: list[dict]
    confidence: float
    model: str
    model_version: str


@router.post("/vehicle-condition", response_model=ConditionAnalysis)
async def analyze_vehicle_condition(booking_id: str = "") -> ConditionAnalysis:
    """
    Analyze overall vehicle condition from all inspection comparisons.
    """
    # TODO: Phase 13 — implement vehicle condition analysis
    return ConditionAnalysis(
        overall_status="INCONCLUSIVE",
        findings_count=0,
        findings=[],
        confidence=0.0,
        model="none",
        model_version="0.0.0",
    )
