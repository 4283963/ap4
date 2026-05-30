from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime

from .database import Base


class Master(Base):
    __tablename__ = "masters"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(50), unique=True, index=True, nullable=False)
    employee_id = Column(String(20), unique=True, index=True, nullable=False)
    phone = Column(String(20))
    avatar = Column(String(255))
    experience_years = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    is_active = Column(Boolean, default=True)

    records = relationship("PaperRecord", back_populates="master")


class PaperRecord(Base):
    __tablename__ = "paper_records"

    id = Column(Integer, primary_key=True, index=True)
    master_id = Column(Integer, ForeignKey("masters.id"), nullable=False)
    image_path = Column(String(255), nullable=False)
    thickness_uniformity = Column(Float)
    viscosity_score = Column(Float)
    water_flow_score = Column(Float)
    overall_score = Column(Float)
    is_qualified = Column(Boolean)
    analysis_result = Column(String(500))
    created_at = Column(DateTime, default=datetime.utcnow)

    master = relationship("Master", back_populates="records")


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), default="admin")
    created_at = Column(DateTime, default=datetime.utcnow)


class SystemSetting(Base):
    __tablename__ = "system_settings"

    id = Column(Integer, primary_key=True, index=True)
    key = Column(String(50), unique=True, index=True, nullable=False)
    value = Column(String(500))
    description = Column(String(200))
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class FeedRecord(Base):
    __tablename__ = "feed_records"

    id = Column(Integer, primary_key=True, index=True)
    triggered_by = Column(String(50), default="auto")
    trigger_reason = Column(String(200))
    success = Column(Boolean, default=True)
    message = Column(String(500))
    created_at = Column(DateTime, default=datetime.utcnow)
