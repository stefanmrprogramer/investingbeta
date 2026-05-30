import asyncio
import logging
from datetime import datetime

import pytz
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger

from .engine import run_full_scan, SCORE_ALERT_THRESHOLD
from .telegram import build_alert_message, build_daily_summary, send_message

logger = logging.getLogger(__name__)

ET = pytz.timezone("America/New_York")

# In-memory cache of latest scan results (shared with API)
_latest_results: list[dict] = []


def get_latest_results() -> list[dict]:
    return _latest_results


async def run_scan_job():
    global _latest_results
    logger.info("Scheduler: starting scan…")
    loop = asyncio.get_event_loop()
    results = await loop.run_in_executor(None, run_full_scan)
    _latest_results = results
    logger.info(f"Scheduler: scan done — {len(results)} stocks")

    # Send alerts for stocks crossing the threshold
    for stock in results:
        if stock.get("alert_triggered"):
            msg = build_alert_message(stock)
            await send_message(msg)

    return results


async def run_daily_summary():
    global _latest_results
    logger.info("Scheduler: daily summary…")
    if not _latest_results:
        loop = asyncio.get_event_loop()
        _latest_results = await loop.run_in_executor(None, run_full_scan)

    top5 = sorted(_latest_results, key=lambda x: x["score"], reverse=True)[:5]
    msg = build_daily_summary(top5)
    await send_message(msg)
    logger.info("Scheduler: daily summary sent")


def create_scheduler() -> AsyncIOScheduler:
    scheduler = AsyncIOScheduler(timezone=ET)

    # Every 30 min, Mon-Fri, during market hours (9:30-16:00 ET)
    scheduler.add_job(
        run_scan_job,
        CronTrigger(
            day_of_week="mon-fri",
            hour="9-15",
            minute="0,30",
            timezone=ET,
        ),
        id="market_scan",
        name="30-min market scan",
        max_instances=1,
        replace_existing=True,
    )

    # Daily summary at 17:00 ET Mon-Fri
    scheduler.add_job(
        run_daily_summary,
        CronTrigger(
            day_of_week="mon-fri",
            hour=17,
            minute=0,
            timezone=ET,
        ),
        id="daily_summary",
        name="Daily summary",
        max_instances=1,
        replace_existing=True,
    )

    return scheduler
