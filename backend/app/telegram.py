import logging
import os
from datetime import datetime, timezone
from typing import Optional

import httpx

logger = logging.getLogger(__name__)

BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "")
CHAT_ID = os.getenv("TELEGRAM_CHAT_ID", "")

TELEGRAM_API = "https://api.telegram.org/bot{token}/sendMessage"


def _score_bar(score: float) -> str:
    filled = round(score / 10)
    return "█" * filled + "░" * (10 - filled)


def _pe_str(pe: Optional[float]) -> str:
    return f"{pe:.1f}" if pe is not None else "N/A"


def _fmt(val: Optional[float], decimals: int = 2) -> str:
    return f"{val:.{decimals}f}" if val is not None else "N/A"


def build_alert_message(stock: dict) -> str:
    score = stock.get("score", 0)
    bar = _score_bar(score)
    now = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")

    emoji = "🚀" if score >= 85 else "📈" if score >= 75 else "📊"
    exch_flag = "🇵🇱" if stock.get("exchange") == "WSE" else "🇺🇸"

    lines = [
        f"{emoji} *ALERT — {stock['ticker']}* {exch_flag}",
        f"_{stock.get('name', '')}_ · {stock.get('exchange', '')}",
        "",
        f"📊 Score: *{score}/100*",
        f"`{bar}`",
        "",
        "📉 *Indicators*",
        f"  RSI(14):     `{_fmt(stock.get('rsi'), 1)}`",
        f"  MACD diff:   `{_fmt(stock.get('macd_diff'), 4)}`",
        f"  Price:       `{_fmt(stock.get('close'), 2)}`",
        f"  EMA50:       `{_fmt(stock.get('ema50'), 2)}`",
        f"  BB Width:    `{_fmt(stock.get('bb_width'), 4)}`",
        f"  P/E Ratio:   `{_pe_str(stock.get('pe_ratio'))}`",
        "",
        "🔔 *Breakdown*",
        f"  RSI zone:    +{stock.get('breakdown', {}).get('rsi_pts', 0)} pts",
        f"  MACD cross:  +{stock.get('breakdown', {}).get('macd_pts', 0)} pts",
        f"  EMA50 above: +{stock.get('breakdown', {}).get('ema_pts', 0)} pts",
        f"  BB squeeze:  +{stock.get('breakdown', {}).get('bb_pts', 0)} pts",
        f"  OBV trend:   +{stock.get('breakdown', {}).get('obv_pts', 0)} pts",
        f"  Volume:      +{stock.get('breakdown', {}).get('vol_pts', 0)} pts",
        "",
        f"🕐 {now}",
    ]
    return "\n".join(lines)


def build_daily_summary(stocks: list[dict]) -> str:
    now = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    lines = [
        f"🌅 *Daily Top-5 Opportunities — {now}*",
        "━━━━━━━━━━━━━━━━━━━━",
        "",
    ]
    for i, s in enumerate(stocks[:5], 1):
        score = s.get("score", 0)
        flag = "🇵🇱" if s.get("exchange") == "WSE" else "🇺🇸"
        lines.append(
            f"{i}. {flag} *{s['ticker']}* — Score: `{score}/100`\n"
            f"   RSI: `{_fmt(s.get('rsi'), 1)}` | MACD diff: `{_fmt(s.get('macd_diff'), 4)}`\n"
            f"   Price: `{_fmt(s.get('close'), 2)}` | P/E: `{_pe_str(s.get('pe_ratio'))}`\n"
        )
    lines.append("━━━━━━━━━━━━━━━━━━━━")
    lines.append("_InvestingBeta — Automated Summary_")
    return "\n".join(lines)


async def send_message(text: str) -> bool:
    if not BOT_TOKEN or not CHAT_ID:
        logger.warning("Telegram not configured — skipping send")
        return False
    url = TELEGRAM_API.format(token=BOT_TOKEN)
    payload = {
        "chat_id": CHAT_ID,
        "text": text,
        "parse_mode": "Markdown",
        "disable_web_page_preview": True,
    }
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.post(url, json=payload)
            if resp.status_code != 200:
                logger.error(f"Telegram error {resp.status_code}: {resp.text}")
                return False
            return True
    except Exception as e:
        logger.error(f"Telegram send failed: {e}")
        return False
