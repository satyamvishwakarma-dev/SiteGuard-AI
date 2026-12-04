"""Centralized configuration loaded from environment variables / .env."""
from __future__ import annotations
from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"


class Settings(BaseSettings):
    APP_NAME: str = "SiteGuard AI"
    DEMO_MODE: bool = True
    DATABASE_URL: str = f"sqlite:///{(BASE_DIR / 'siteguard.db').as_posix()}"
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    LLM_PROVIDER: str = "mock"
    LLM_API_KEY: str = ""
    LLM_MODEL: str = "llama3.2"
    OLLAMA_BASE_URL: str = "http://localhost:11434"

    YOLO_MODEL: str = "yolov8n.pt"
    VISION_FPS: int = 6
    VISION_IMAGE_SIZE: int = 960
    VISION_CONFIDENCE: float = 0.25
    ENABLE_NIGHT_ENHANCEMENT: bool = True

    TELEGRAM_BOT_TOKEN: str = ""
    TELEGRAM_CHAT_ID: str = ""

    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://localhost:8000,null"

    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def rulebooks_dir(self) -> Path:
        return DATA_DIR / "rulebooks"

    @property
    def audio_dir(self) -> Path:
        p = DATA_DIR / "audio"
        p.mkdir(parents=True, exist_ok=True)
        return p

    @property
    def reports_dir(self) -> Path:
        p = DATA_DIR / "reports"
        p.mkdir(parents=True, exist_ok=True)
        return p

    @property
    def uploads_dir(self) -> Path:
        p = DATA_DIR / "uploads"
        p.mkdir(parents=True, exist_ok=True)
        return p

    @property
    def chroma_dir(self) -> Path:
        p = DATA_DIR / "chroma_db"
        p.mkdir(parents=True, exist_ok=True)
        return p


settings = Settings()
