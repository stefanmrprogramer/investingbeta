import asyncio
import logging
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from .database import get_db
from .engine import run_full_scan, fetch_chart_data, SCORE_ALERT_THRESHOLD
from .models import AlertHistory
from .scheduler import get_latest_results, run_scan_job
from .stocks import STOCKS
from .telegram import build_alert_message, send_message

router = APIRouter()
logger = logging.getLogger(__name__)


@router.get("/api/stocks")
async def get_stocks(
    sort_by: str = Query("score", regex="^(score|ticker|exchange|pe_ratio|rsi)$"),
    order: str = Query("desc", regex="^(asc|desc)$"),
):
    results = get_latest_results()
    if not results:
        return {"stocks": [], "scanned_at": None, "total": 0}

    reverse = order == "desc"
    results_sorted = sorted(
        results,
        key=lambda x: (x.get(sort_by) is None, x.get(sort_by) or 0),
        reverse=reverse,
    )
    return {
        "stocks": results_sorted,
        "scanned_at": results[0].get("scanned_at") if results else None,
        "total": len(results_sorted),
    }


@router.post("/api/scan")
async def trigger_scan():
    """Manual scan trigger."""
    logger.info("Manual scan triggered via API")
    results = await run_scan_job()

    # Persist alerts to DB
    from .database import SessionLocal
    db = SessionLocal()
    try:
        for stock in results:
            if stock.get("alert_triggered"):
                alert = AlertHistory(
                    ticker=stock["ticker"],
                    exchange=stock["exchange"],
                    score=stock["score"],
                    price=stock.get("close"),
                    rsi=stock.get("rsi"),
                    macd=stock.get("macd"),
                    pe_ratio=stock.get("pe_ratio"),
                    alert_type="SCORE_ALERT",
                    message=build_alert_message(stock),
                    triggered_at=datetime.now(timezone.utc),
                )
                db.add(alert)
        db.commit()
    finally:
        db.close()

    return {"status": "ok", "stocks_scanned": len(results)}


@router.get("/api/alerts")
async def get_alerts(
    limit: int = Query(50, ge=1, le=500),
    db: Session = Depends(get_db),
):
    alerts = (
        db.query(AlertHistory)
        .order_by(AlertHistory.triggered_at.desc())
        .limit(limit)
        .all()
    )
    return {
        "alerts": [
            {
                "id": a.id,
                "ticker": a.ticker,
                "exchange": a.exchange,
                "score": a.score,
                "price": a.price,
                "rsi": a.rsi,
                "macd": a.macd,
                "pe_ratio": a.pe_ratio,
                "alert_type": a.alert_type,
                "triggered_at": a.triggered_at.isoformat() if a.triggered_at else None,
            }
            for a in alerts
        ]
    }


@router.get("/api/chart/{ticker}")
async def get_chart(
    ticker: str,
    period: str = Query("6mo", regex="^(1mo|3mo|6mo|1y|2y)$"),
):
    # Validate ticker is in our universe
    known = {s["ticker"] for s in STOCKS}
    if ticker not in known:
        raise HTTPException(status_code=404, detail="Ticker not in universe")

    loop = asyncio.get_event_loop()
    data = await loop.run_in_executor(None, lambda: fetch_chart_data(ticker, period))
    return {"ticker": ticker, "period": period, "bars": data}


@router.get("/api/health")
async def health():
    return {"status": "ok", "time": datetime.now(timezone.utc).isoformat()}
