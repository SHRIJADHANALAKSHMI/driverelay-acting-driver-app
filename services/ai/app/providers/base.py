"""AI Provider abstraction — allows swapping between AI models."""

from abc import ABC, abstractmethod
from typing import Any


class AIProvider(ABC):
    """Base interface for AI model providers."""

    @abstractmethod
    async def analyze_image(self, image_bytes: bytes, prompt: str) -> dict[str, Any]:
        """Analyze a single image with a text prompt."""
        ...

    @abstractmethod
    async def compare_images(
        self, before_bytes: bytes, after_bytes: bytes, prompt: str
    ) -> dict[str, Any]:
        """Compare two images with a text prompt."""
        ...

    @abstractmethod
    async def extract_text(self, image_bytes: bytes, prompt: str) -> dict[str, Any]:
        """Extract text from an image (OCR-assisted)."""
        ...

    @abstractmethod
    def get_model_info(self) -> dict[str, str]:
        """Return model name and version."""
        ...
