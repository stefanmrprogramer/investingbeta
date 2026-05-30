from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, Text
from sqlalchemy.ext.declarative import declarative_base

Base = declarative_base()


class AlertHistory(Base):
    __tablename__ = "alert_history"

    id = Column(Integer, primary_key=True, index=True)
    ticker = Column(String(20), nullable=False, index=True)
    exchange = Column(String(10), nullable=False)
    score = Column(Float, nullable=False)
    price = Column(Float, nullable=True)
    rsi = Column(Float, nullable=True)
    macd = Column(Float, nullable=True)
    pe_ratio = Column(Float, nullable=True)
    alert_type = Column(String(50), nullable=False)  # "SCORE_ALERT" | "DAILY_SUMMARY"
    message = Column(Text, nullable=True)
    triggered_at = Column(DateTime, default=datetime.utcnow, nullable=False)
