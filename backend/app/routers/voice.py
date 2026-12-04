"""Offline TTS voice test & alert playback endpoint (English & Hindi)."""
from __future__ import annotations
from typing import Optional
from fastapi import APIRouter, Query
from app.services.voice_service import voice_service

router = APIRouter(prefix="/api/voice", tags=["Voice PA"])


@router.get("/test")
def test_voice(
    lang: str = Query("hi", description="Language code: en, hi, bho, bn"),
    text: Optional[str] = Query(None, description="Optional custom alert message"),
):
    path, url = voice_service.synthesize(text=text or "", lang=lang)
    return {"lang": lang, "filename": path.name, "audio_url": url}
