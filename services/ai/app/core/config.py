"""Application configuration."""

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """AI service configuration from environment variables."""

    environment: str = "development"
    port: int = 8000
    cors_origin: str = "http://localhost:3001"

    # API authentication (backend-to-AI communication)
    api_key: str = "dev-ai-api-key"

    # AI Provider
    ai_provider: str = "gemini"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.0-flash"

    # Image processing
    max_image_size_mb: int = 10
    thumbnail_width: int = 400
    thumbnail_quality: int = 85

    # OCR
    ocr_confidence_threshold: float = 0.7

    # Comparison
    comparison_confidence_threshold: float = 0.6

    class Config:
        env_file = ".env"
        env_prefix = "AI_"


settings = Settings()
