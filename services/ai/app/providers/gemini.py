"""Gemini AI Provider implementation using the Gemini REST API via httpx."""

import base64
from typing import Any

import httpx

from .base import AIProvider
from core.config import settings

GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models"


class GeminiProvider(AIProvider):
    """Google Gemini multimodal AI provider."""

    def __init__(self, api_key: str, model: str = "gemini-2.0-flash") -> None:
        self.api_key = api_key
        self.model = model
        self._model_version = "2.0"

    def _is_configured(self) -> bool:
        return bool(self.api_key) and self.api_key != ""

    def get_model_info(self) -> dict[str, str]:
        return {"model": self.model, "model_version": self._model_version}

    async def _generate(
        self, contents: list[dict[str, Any]], generation_config: dict[str, Any] | None = None
    ) -> dict[str, Any]:
        """Call the Gemini generateContent endpoint."""
        if not self._is_configured():
            raise RuntimeError("GEMINI_API_KEY is not configured on the AI service")

        url = f"{GEMINI_API_BASE}/{self.model}:generateContent"
        payload: dict[str, Any] = {"contents": contents}
        if generation_config:
            payload["generationConfig"] = generation_config

        async with httpx.AsyncClient(timeout=60) as client:
            resp = await client.post(
                url,
                params={"key": self.api_key},
                json=payload,
            )
            resp.raise_for_status()
            return resp.json()

    async def analyze_image(self, image_bytes: bytes, prompt: str) -> dict[str, Any]:
        """Analyze a single image using Gemini multimodal."""
        try:
            response = await self._generate(
                contents=[
                    {
                        "parts": [
                            {"text": prompt},
                            {
                                "inline_data": {
                                    "mime_type": "image/jpeg",
                                    "data": base64.b64encode(image_bytes).decode("utf-8"),
                                }
                            },
                        ]
                    }
                ]
            )
            text = self._extract_text(response)
            return {
                "status": "ok",
                "description": text,
                "confidence": self._extract_confidence(text),
                "model": self.model,
                "model_version": self._model_version,
            }
        except Exception as exc:  # noqa: BLE001
            return {
                "status": "error",
                "description": f"Gemini call failed: {exc}",
                "confidence": 0.0,
                "model": self.model,
                "model_version": self._model_version,
            }

    async def compare_images(
        self, before_bytes: bytes, after_bytes: bytes, prompt: str
    ) -> dict[str, Any]:
        """Compare two images using Gemini multimodal."""
        try:
            response = await self._generate(
                contents=[
                    {
                        "parts": [
                            {"text": prompt},
                            {
                                "inline_data": {
                                    "mime_type": "image/jpeg",
                                    "data": base64.b64encode(before_bytes).decode("utf-8"),
                                }
                            },
                            {
                                "inline_data": {
                                    "mime_type": "image/jpeg",
                                    "data": base64.b64encode(after_bytes).decode("utf-8"),
                                }
                            },
                        ]
                    }
                ]
            )
            text = self._extract_text(response)
            return {
                "result_type": self._parse_result_type(text),
                "description": text,
                "confidence": self._extract_confidence(text),
                "model": self.model,
                "model_version": self._model_version,
            }
        except Exception as exc:  # noqa: BLE001
            return {
                "result_type": "INCONCLUSIVE",
                "description": f"Gemini comparison failed: {exc}",
                "confidence": 0.0,
                "model": self.model,
                "model_version": self._model_version,
            }

    async def extract_text(self, image_bytes: bytes, prompt: str) -> dict[str, Any]:
        """Extract text from an image using Gemini (odometer OCR)."""
        try:
            response = await self._generate(
                contents=[
                    {
                        "parts": [
                            {"text": prompt},
                            {
                                "inline_data": {
                                    "mime_type": "image/jpeg",
                                    "data": base64.b64encode(image_bytes).decode("utf-8"),
                                }
                            },
                        ]
                    }
                ]
            )
            text = self._extract_text(response)
            return {
                "text": text,
                "confidence": self._extract_confidence(text),
                "model": self.model,
                "model_version": self._model_version,
            }
        except Exception as exc:  # noqa: BLE001
            return {
                "text": "",
                "confidence": 0.0,
                "model": self.model,
                "model_version": self._model_version,
            }

    @staticmethod
    def _extract_text(response: dict[str, Any]) -> str:
        try:
            return response["candidates"][0]["content"]["parts"][0]["text"].strip()
        except (KeyError, IndexError, TypeError):
            return ""

    @staticmethod
    def _extract_confidence(text: str) -> float:
        """Parse a confidence percentage like 'Confidence: 0.87' or '87%'."""
        import re

        match = re.search(r"confidence[:\s]*([0-9]*\.?[0-9]+)", text, re.IGNORECASE)
        if match:
            value = float(match.group(1))
            if value > 1:
                value = value / 100
            return round(min(1.0, max(0.0, value)), 2)
        return 0.7  # conservative default

    @staticmethod
    def _parse_result_type(text: str) -> str:
        """Map Gemini output to the structured result vocabulary."""
        upper = text.upper()
        if "NO SIGNIFICANT" in upper or "NO_SIGNIFICANT" in upper:
            return "NO_SIGNIFICANT_CHANGE"
        if "EXISTING" in upper:
            return "EXISTING_DAMAGE"
        if "NEW DAMAGE" in upper or "POSSIBLE NEW" in upper or "POSSIBLE_NEW" in upper:
            return "POSSIBLE_NEW_DAMAGE"
        if "RETAKE" in upper or "UNCLEAR" in upper:
            return "RETAKE_REQUIRED"
        return "INCONCLUSIVE"
