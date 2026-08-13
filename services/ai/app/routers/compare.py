"""Before/after image comparison endpoint."""

from fastapi import APIRouter, UploadFile, File
from pydantic import BaseModel

router = APIRouter()


class ComparisonResult(BaseModel):
    """Result of before/after image comparison."""
    result_type: str  # NO_SIGNIFICANT_CHANGE, EXISTING_DAMAGE, POSSIBLE_NEW_DAMAGE, INCONCLUSIVE, RETAKE_REQUIRED
    category: str
    description: str
    confidence: float
    requires_review: bool
    model: str
    model_version: str


@router.post("/compare", response_model=ComparisonResult)
async def compare_images(
    before: UploadFile = File(...),
    after: UploadFile = File(...),
    category: str = "FRONT",
) -> ComparisonResult:
    """
    Compare before and after inspection photographs.

    Uses image preprocessing, alignment, visual similarity analysis,
    and multimodal AI reasoning.
    """
    # TODO: Phase 13 — implement AI vehicle comparison
    return ComparisonResult(
        result_type="INCONCLUSIVE",
        category=category,
        description="Image comparison not yet implemented.",
        confidence=0.0,
        requires_review=True,
        model="none",
        model_version="0.0.0",
    )
