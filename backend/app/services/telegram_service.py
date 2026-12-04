"""Optional Telegram Bot dispatcher (disabled when TELEGRAM_BOT_TOKEN is unset)."""
from __future__ import annotations
import logging
from app.config import settings

logger = logging.getLogger("siteguard.telegram")


class TelegramService:
    @property
    def enabled(self) -> bool:
        return bool(settings.TELEGRAM_BOT_TOKEN and settings.TELEGRAM_CHAT_ID)

    async def send_alert(self, title: str, zone: str, clause: str = "") -> bool:
        if not self.enabled:
            return False
        try:
            from telegram import Bot  # type: ignore
            bot = Bot(token=settings.TELEGRAM_BOT_TOKEN)
            text = f"🚨 SiteGuard AI Alert\nZone: {zone}\nEvent: {title}"
            if clause:
                text += f"\nRule: {clause}"
            await bot.send_message(chat_id=settings.TELEGRAM_CHAT_ID, text=text)
            return True
        except Exception as exc:
            logger.warning("Telegram notification skipped: %s", exc)
            return False


telegram_service = TelegramService()
