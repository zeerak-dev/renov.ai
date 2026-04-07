"""FastAPI AI Service — Configuration."""

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """AI service configuration from environment."""

    service_token: str = "change-me-shared-service-token"

    # LLM provider (OpenAI-compatible)
    provider_base_url: str = "https://api.openai.com/v1"
    provider_api_key: str = ""
    llm_model: str = "gpt-4o"
    vision_model: str = "gpt-4o"
    embedding_model: str = "text-embedding-3-small"
    llm_temperature: float = 0.2

    # Chunking
    chunk_size: int = 800
    chunk_overlap: int = 150

    # Sentry
    sentry_dsn: str = ""

    model_config = {"env_prefix": "", "env_file": "../.env", "extra": "ignore"}


settings = Settings()
