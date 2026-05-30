"""
Data pipeline: fetch → filter → indicators → score
"""
import logging
from datetime import datetime, timezone
from typing import Optional

import numpy as np
import pandas as pd
import yfinance as yf
import ta

from .stocks import STOCKS

logger = logging.getLogger(__name__)

PE_RATIO_LIMIT = 30
SCORE_ALERT_THRESHOLD = 75


def _safe_float(val) -> Optional[float]:
    try:
        if val is None or (isinstance(val, float) and np.isnan(val)):
            return None
        return float(val)
    except Exception:
        return None


def fetch_ohlcv(ticker: str, period: str = "6mo", interval: str = "1d") -> Optional[pd.DataFrame]:
    try:
        df = yf.download(ticker, period=period, interval=interval, progress=False, auto_adjust=True)
        if df is None or df.empty or len(df) < 30:
            return None
        df.columns = [c[0] if isinstance(c, tuple) else c for c in df.columns]
        df = df.rename(columns=str.lower)
        df = df.dropna(subset=["close", "open", "high", "low", "volume"])
        return df
    except Exception as e:
        logger.warning(f"[{ticker}] OHLCV fetch failed: {e}")
        return None


def fetch_info(ticker: str) -> dict:
    try:
        info = yf.Ticker(ticker).info
        return info if isinstance(info, dict) else {}
    except Exception as e:
        logger.warning(f"[{ticker}] Info fetch failed: {e}")
        return {}


def calculate_indicators(df: pd.DataFrame) -> pd.DataFrame:
    close = df["close"]
    high = df["high"]
    low = df["low"]
    volume = df["volume"]

    # RSI
    df["rsi"] = ta.momentum.RSIIndicator(close=close, window=14).rsi()

    # MACD
    macd_ind = ta.trend.MACD(close=close, window_slow=26, window_fast=12, window_sign=9)
    df["macd"] = macd_ind.macd()
    df["macd_signal"] = macd_ind.macd_signal()
    df["macd_diff"] = macd_ind.macd_diff()

    # Bollinger Bands
    bb = ta.volatility.BollingerBands(close=close, window=20, window_dev=2)
    df["bb_upper"] = bb.bollinger_hband()
    df["bb_lower"] = bb.bollinger_lband()
    df["bb_middle"] = bb.bollinger_mavg()
    df["bb_width"] = (df["bb_upper"] - df["bb_lower"]) / df["bb_middle"]

    # ATR
    df["atr"] = ta.volatility.AverageTrueRange(high=high, low=low, close=close, window=14).average_true_range()

    # OBV
    df["obv"] = ta.volume.OnBalanceVolumeIndicator(close=close, volume=volume).on_balance_volume()

    # EMAs
    df["ema20"] = ta.trend.EMAIndicator(close=close, window=20).ema_indicator()
    df["ema50"] = ta.trend.EMAIndicator(close=close, window=50).ema_indicator()
    df["ema200"] = ta.trend.EMAIndicator(close=close, window=200).ema_indicator()

    return df


def compute_score(df: pd.DataFrame) -> dict:
    """Return a dict with score breakdown and latest indicator snapshot."""
    latest = df.iloc[-1]
    prev = df.iloc[-2] if len(df) >= 2 else latest

    score = 0
    breakdown = {}

    # --- Technical Score (max 60) ---

    # RSI in 30-50 zone = +20
    rsi = _safe_float(latest.get("rsi"))
    rsi_pts = 0
    if rsi is not None and 30 <= rsi <= 50:
        rsi_pts = 20
    score += rsi_pts
    breakdown["rsi_pts"] = rsi_pts

    # MACD bullish crossover = +20
    # crossover: macd_diff flips from negative to positive
    macd_diff_now = _safe_float(latest.get("macd_diff"))
    macd_diff_prev = _safe_float(prev.get("macd_diff"))
    macd_pts = 0
    if macd_diff_now is not None and macd_diff_prev is not None:
        if macd_diff_now > 0 and macd_diff_prev <= 0:
            macd_pts = 20
        elif macd_diff_now > 0:
            # still bullish, award partial
            macd_pts = 10
    score += macd_pts
    breakdown["macd_pts"] = macd_pts

    # Price above EMA50 = +10
    close = _safe_float(latest.get("close"))
    ema50 = _safe_float(latest.get("ema50"))
    ema_pts = 0
    if close is not None and ema50 is not None and close > ema50:
        ema_pts = 10
    score += ema_pts
    breakdown["ema_pts"] = ema_pts

    # BB squeeze (bb_width percentile is low) = +10
    bb_width_series = df["bb_width"].dropna()
    bb_width_now = _safe_float(latest.get("bb_width"))
    bb_pts = 0
    if bb_width_now is not None and len(bb_width_series) >= 20:
        pct20 = float(bb_width_series.quantile(0.20))
        if bb_width_now <= pct20:
            bb_pts = 10
    score += bb_pts
    breakdown["bb_pts"] = bb_pts

    # --- Volume & Money Flow Score (max 40) ---

    # OBV trending up (last 5-bar slope > 0) = +20
    obv_pts = 0
    obv_series = df["obv"].dropna()
    if len(obv_series) >= 5:
        slope = float(obv_series.iloc[-1]) - float(obv_series.iloc[-5])
        if slope > 0:
            obv_pts = 20
    score += obv_pts
    breakdown["obv_pts"] = obv_pts

    # Recent volume > 20-bar avg = +20
    vol_pts = 0
    vol = _safe_float(latest.get("volume"))
    avg_vol = _safe_float(df["volume"].tail(20).mean())
    if vol is not None and avg_vol is not None and avg_vol > 0 and vol > avg_vol:
        vol_pts = 20
    score += vol_pts
    breakdown["vol_pts"] = vol_pts

    return {
        "score": min(score, 100),
        "breakdown": breakdown,
        "rsi": rsi,
        "macd": _safe_float(latest.get("macd")),
        "macd_signal": _safe_float(latest.get("macd_signal")),
        "macd_diff": macd_diff_now,
        "bb_upper": _safe_float(latest.get("bb_upper")),
        "bb_lower": _safe_float(latest.get("bb_lower")),
        "bb_middle": _safe_float(latest.get("bb_middle")),
        "bb_width": bb_width_now,
        "atr": _safe_float(latest.get("atr")),
        "obv": _safe_float(latest.get("obv")),
        "ema20": _safe_float(latest.get("ema20")),
        "ema50": ema50,
        "ema200": _safe_float(latest.get("ema200")),
        "close": close,
        "volume": vol,
        "avg_volume": avg_vol,
    }


def analyse_stock(stock: dict) -> Optional[dict]:
    ticker = stock["ticker"]
    logger.info(f"Analysing {ticker}…")

    info = fetch_info(ticker)
    pe_ratio = _safe_float(info.get("trailingPE") or info.get("forwardPE"))

    # P/E filter — skip if P/E exists and exceeds limit
    if pe_ratio is not None and pe_ratio >= PE_RATIO_LIMIT:
        logger.info(f"[{ticker}] Skipped — P/E {pe_ratio:.1f} >= {PE_RATIO_LIMIT}")
        return None

    df = fetch_ohlcv(ticker)
    if df is None:
        return None

    try:
        df = calculate_indicators(df)
    except Exception as e:
        logger.warning(f"[{ticker}] Indicator error: {e}")
        return None

    result = compute_score(df)
    result.update({
        "ticker": ticker,
        "name": stock["name"],
        "exchange": stock["exchange"],
        "pe_ratio": pe_ratio,
        "market_cap": _safe_float(info.get("marketCap")),
        "sector": info.get("sector", ""),
        "currency": info.get("currency", ""),
        "scanned_at": datetime.now(timezone.utc).isoformat(),
        "alert_triggered": result["score"] >= SCORE_ALERT_THRESHOLD,
    })
    return result


def run_full_scan() -> list[dict]:
    results = []
    for stock in STOCKS:
        try:
            result = analyse_stock(stock)
            if result is not None:
                results.append(result)
        except Exception as e:
            logger.error(f"[{stock['ticker']}] Unexpected error: {e}")
    results.sort(key=lambda x: x["score"], reverse=True)
    return results


def fetch_chart_data(ticker: str, period: str = "6mo") -> list[dict]:
    df = fetch_ohlcv(ticker, period=period)
    if df is None:
        return []
    df = calculate_indicators(df)
    df = df.reset_index()
    records = []
    for _, row in df.iterrows():
        dt = row.get("Date") or row.get("Datetime") or row.get("index")
        if hasattr(dt, "timestamp"):
            ts = int(dt.timestamp())
        else:
            ts = 0
        records.append({
            "time": ts,
            "open": _safe_float(row.get("open")),
            "high": _safe_float(row.get("high")),
            "low": _safe_float(row.get("low")),
            "close": _safe_float(row.get("close")),
            "volume": _safe_float(row.get("volume")),
            "rsi": _safe_float(row.get("rsi")),
            "macd": _safe_float(row.get("macd")),
            "macd_signal": _safe_float(row.get("macd_signal")),
            "macd_diff": _safe_float(row.get("macd_diff")),
            "ema20": _safe_float(row.get("ema20")),
            "ema50": _safe_float(row.get("ema50")),
            "ema200": _safe_float(row.get("ema200")),
            "bb_upper": _safe_float(row.get("bb_upper")),
            "bb_lower": _safe_float(row.get("bb_lower")),
            "bb_middle": _safe_float(row.get("bb_middle")),
        })
    return records
