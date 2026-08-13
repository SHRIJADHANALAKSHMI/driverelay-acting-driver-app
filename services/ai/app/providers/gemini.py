"""Gemini AI Provider implementation."""

from typing import Any
from .base import AIProvider


class GeminiProvider(AIProvider):
    """Google Gemini multimodal AI provider."""

    def __init__(self, api_key: str, model: str = "gemini-2.0-flash") -> None:
        self.api_key = api_key
        self.model = model
        self._model_version = "2.0"

    async def analyze_image(self, image_bytes: bytes, prompt: str) -> dict[str, Any]:
        """Analyze a single image using Gemini multimodal."""
        # TODO: Phase 13 — implement Gemini API call
        return {
            "status": "not_implemented",
            "description": "Gemini integration pending.",
            "confidence": 0.0,
            "model": self.model,
            "model_version": self._model_version,
        }

    async def compare_images(
        self, before_bytes: bytes, after_bytes: bytes, prompt: str
    ) -> dict[str, Any]:
        """Compare two images using Gemini multimodal."""
        # TODO: Phase 13 — implement comparison with Gemini
        return {
            "result_type": "INCONCLUSIVE",
            "description": "Gemini comparison pending.",
            "confidence": 0.0,
            "model": self.model,
            "model_version": self._model_version,
        }

    async def extract_text(self, image_bytes: bytes, prompt: str) -> dict[str, Any]:
        """Extract text from an image using Gemini."""
        # TODO: Phase 6 — implement OCR with Gemini
        return {
            "text": "",
            "confidence": 0.0,
            "model": self.model,
            "model_version": self._model_version,
        }

    def get_model_info(self) -> dict[str, str]:
        return {"model": self.model, "version": self._model_version}
