"""Image quality validation endpoint — real checks with OpenCV/Pillow."""

from fastapi import APIRouter, UploadFile, File
from pydantic import BaseModel

router = APIRouter()


class ImageQualityResult(BaseModel):
    """Result of image quality analysis."""

    is_acceptable: bool
    quality_score: float
    issues: list[str]
    suggestions: list[str]
    resolution: dict[str, int] | None = None


def _analyze_with_cv(file_bytes: bytes) -> dict:
    """Analyze the image with OpenCV (blur, brightness) and Pillow (resolution)."""
    issues: list[str] = []
    suggestions: list[str] = []
    score = 1.0

    try:
        import cv2
        import numpy as np

        image = cv2.imdecode(np.frombuffer(file_bytes, np.uint8), cv2.IMREAD_COLOR)
        if image is None:
            return {
                "issues": ["CAMERA_OBSTRUCTION"],
                "suggestions": ["The image could not be read. Capture a new photo."],
                "score": 0.0,
            }

        height, width = image.shape[:2]

        # Resolution check
        if width < 800 or height < 600:
            issues.append("LOW_RESOLUTION")
            suggestions.append("The vehicle is too small in frame. Move closer and capture the entire side.")
            score -= 0.3

        # Blur detection — variance of Laplacian
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        laplacian_var = cv2.Laplacian(gray, cv2.CV_64F).var()
        if laplacian_var < 100:
            issues.append("BLURRED")
            suggestions.append("The photo is blurry. Hold the camera steady and retake.")
            score -= 0.25
        elif laplacian_var < 200:
            score -= 0.05

        # Lighting — mean brightness
        mean_brightness = gray.mean()
        if mean_brightness < 45:
            issues.append("TOO_DARK")
            suggestions.append("The photo is too dark. Move to better lighting and retake.")
            score -= 0.2
        elif mean_brightness > 235:
            issues.append("TOO_BRIGHT")
            suggestions.append("The photo is overexposed. Avoid direct sun glare and retake.")
            score -= 0.15

        return {
            "issues": issues,
            "suggestions": suggestions,
            "score": max(0.0, round(score, 2)),
            "resolution": {"width": width, "height": height},
        }
    except ImportError:
        # Pillow fallback (no OpenCV available)
        try:
            from PIL import Image
            import io

            with Image.open(io.BytesIO(file_bytes)) as img:
                width, height = img.size
                if width < 800 or height < 600:
                    issues.append("LOW_RESOLUTION")
                    suggestions.append("The vehicle is too far away. Move closer and capture the entire side.")
                    score -= 0.3
                return {
                    "issues": issues,
                    "suggestions": suggestions,
                    "score": max(0.0, round(score, 2)),
                    "resolution": {"width": width, "height": height},
                }
        except Exception:
            return {
                "issues": ["CAMERA_OBSTRUCTION"],
                "suggestions": ["The image could not be read. Capture a new photo."],
                "score": 0.0,
                "resolution": None,
            }


@router.post("/image-quality", response_model=ImageQualityResult)
async def analyze_image_quality(file: UploadFile = File(...)) -> ImageQualityResult:
    """
    Validate image quality before accepting it for inspection.

    Checks: resolution, blur, darkness, brightness, readability.
    """
    file_bytes = await file.read()
    result = _analyze_with_cv(file_bytes)

    is_acceptable = result["score"] >= 0.55 and "CAMERA_OBSTRUCTION" not in result["issues"]

    return ImageQualityResult(
        is_acceptable=is_acceptable,
        quality_score=result["score"],
        issues=result["issues"],
        suggestions=result["suggestions"],
        resolution=result["resolution"],
    )
