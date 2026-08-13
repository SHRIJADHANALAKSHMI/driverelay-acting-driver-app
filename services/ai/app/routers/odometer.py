"""Odometer OCR endpoint."""

from fastapi import APIRouter, UploadFile, File
from pydantic import BaseModel

router = APIRouter()


class OdometerResult(BaseModel):
    """Result of odometer OCR reading."""
    success: bool
    reading_km: float | None = None
    confidence: float
    raw_ocr_text: str
    model: str
    model_version: str
    message: str | None = None


@router.post("/odometer", response_model=OdometerResult)
async def read_odometer(file: UploadFile = File(...)) -> OdometerResult:
    """
    Extract odometer reading from a photograph.

    Pipeline: Image → Preprocessing → OCR → Text Cleanup →
    Numeric Validation → Confidence → Stored Reading
    """
    # TODO: Phase 6 — implement OCR pipeline
    return OdometerResult(
        success=False,
        reading_km=None,
        confidence=0.0,
        raw_ocr_text="",
        model="none",
        model_version="0.0.0",
        message="Odometer OCR not yet implemented.",
    )
