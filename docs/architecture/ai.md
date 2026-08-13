# DriveRelay — AI Architecture

## Overview

The AI service is a standalone Python/FastAPI microservice that handles image processing, OCR, and vehicle condition analysis. The backend API communicates with it over internal HTTP.

## AI Pipeline

```
Camera
   ↓
Guided Photo Capture (Mobile)
   ↓
Image Quality Validation (OpenCV)
   ↓
Inspection-Angle Validation
   ↓
Vehicle Visibility Check
   ↓
OCR / Computer Vision (Odometer)
   ↓
Image Preprocessing
   ↓
Before/After Image Pairing
   ↓
Visual Similarity / Difference Analysis (OpenCV)
   ↓
Multimodal AI Reasoning (Gemini)
   ↓
Confidence Scoring
   ↓
Structured AI Result (JSON)
   ↓
Vehicle Condition Report
```

## Provider Abstraction

```python
class AIProvider(ABC):
    async def analyze_image(image_bytes, prompt) -> dict
    async def compare_images(before, after, prompt) -> dict
    async def extract_text(image_bytes, prompt) -> dict
    def get_model_info() -> dict
```

Current implementation: `GeminiProvider`

Future: Any model can be swapped by implementing the `AIProvider` interface.

## Endpoints

| Endpoint | Purpose |
|---|---|
| `POST /ai/image-quality` | Validate image quality (blur, darkness, glare, etc.) |
| `POST /ai/odometer` | Extract odometer reading via OCR |
| `POST /ai/compare` | Compare before/after inspection photos |
| `POST /ai/vehicle-condition` | Analyze overall vehicle condition |
| `POST /ai/report` | Generate comprehensive trip report |

## Image Quality Checks

Before accepting any inspection photo:
- Resolution ≥ minimum threshold
- Blur detection (Laplacian variance)
- Darkness detection (histogram analysis)
- Glare detection (overexposed regions)
- Vehicle visibility (object detection)
- Correct orientation
- Duplicate detection (perceptual hashing)

## Condition Result Types

| Type | Meaning |
|---|---|
| `NO_SIGNIFICANT_CHANGE` | No meaningful visual difference |
| `EXISTING_DAMAGE` | Damage already existed in initial inspection |
| `POSSIBLE_NEW_DAMAGE` | Possible new difference identified |
| `INCONCLUSIVE` | Images insufficient for reliable comparison |
| `RETAKE_REQUIRED` | Image quality inadequate |

## AI Language Rules

- NEVER: "Driver definitely damaged the vehicle"
- NEVER: "Vehicle has 100% no damage"
- ALWAYS: "A possible new scratch was detected..."
- ALWAYS: "No significant visual difference was detected..."
- ALWAYS: "The available photographs are insufficient..."

Reports are informational, not legal determinations.

## Output Format

All AI services return structured JSON, never free-form text:

```json
{
  "status": "POSSIBLE_NEW_DAMAGE",
  "category": "front_bumper",
  "description": "Possible linear scratch detected in lower-right bumper area.",
  "confidence": 0.91,
  "requires_review": false,
  "model": "gemini-2.0-flash",
  "model_version": "2.0",
  "timestamp": "2026-08-13T10:30:00Z"
}
```
