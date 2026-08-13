"""AI Provider factory — instantiates the configured provider."""

from .base import AIProvider
from .gemini import GeminiProvider
from core.config import settings


def get_ai_provider() -> AIProvider:
    """Create and return the configured AI provider."""
    if settings.ai_provider == "gemini":
        return GeminiProvider(
            api_key=settings.gemini_api_key,
            model=settings.gemini_model,
        )
    raise ValueError(f"Unknown AI provider: {settings.ai_provider}")
