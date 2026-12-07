"""Server configuration, read from environment variables (or backend/.env locally).

Secrets live only here, on the server. Never copy them into the frontend.
"""
from functools import lru_cache
from typing import Annotated

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    environment: str = Field(default="development", alias="APP_ENV")

    # Comma-separated list of exact frontend origins allowed to call this API.
    cors_origins: Annotated[list[str], NoDecode] = Field(default=["http://localhost:5173"], alias="CORS_ORIGINS")

    supabase_url: str | None = Field(default=None, alias="SUPABASE_URL")
    supabase_anon_key: str | None = Field(default=None, alias="SUPABASE_ANON_KEY")
    supabase_service_role_key: str | None = Field(default=None, alias="SUPABASE_SERVICE_ROLE_KEY")

    gemini_api_key: str | None = Field(default=None, alias="GEMINI_API_KEY")

    # Optional, free from pexels.com/api: realistic photos for the demo product cards.
    pexels_api_key: str | None = Field(default=None, alias="PEXELS_API_KEY")
    unsplash_access_key: str | None = Field(default=None, alias="UNSPLASH_ACCESS_KEY")

    @field_validator("cors_origins", mode="before")
    @classmethod
    def _split_origins(cls, v: object) -> object:
        if isinstance(v, str):
            return [o.strip().rstrip("/") for o in v.split(",") if o.strip()]
        return v

    @property
    def supabase_configured(self) -> bool:
        return bool(self.supabase_url and self.supabase_anon_key)

    @property
    def gemini_configured(self) -> bool:
        return bool(self.gemini_api_key)


@lru_cache
def get_settings() -> Settings:
    return Settings()
