from sqlalchemy import (
    Column, Integer, String, Float, DateTime,
    ForeignKey, JSON, Boolean, Text,
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class User(Base):
    __tablename__ = "users"

    id               = Column(Integer, primary_key=True, index=True)
    email            = Column(String(255), unique=True, index=True, nullable=False)
    full_name        = Column(String(255), nullable=False)
    hashed_password  = Column(String(255), nullable=False)
    role             = Column(String(50), default="clinician")   # clinician | admin
    is_active        = Column(Boolean, default=True)
    department       = Column(String(255), nullable=True)
    created_at       = Column(DateTime(timezone=True), server_default=func.now())
    updated_at       = Column(DateTime(timezone=True), onupdate=func.now())

    patients = relationship("Patient", back_populates="clinician", cascade="all, delete-orphan")


class Patient(Base):
    __tablename__ = "patients"

    id            = Column(Integer, primary_key=True, index=True)
    mrn           = Column(String(100), unique=True, index=True, nullable=False)
    full_name     = Column(String(255), nullable=False)
    date_of_birth = Column(String(20), nullable=True)
    sex           = Column(String(10), nullable=True)    # Male | Female | Other
    weight_kg     = Column(Float, nullable=True)
    height_cm     = Column(Float, nullable=True)
    diagnosis     = Column(String(500), nullable=True)
    ward          = Column(String(100), nullable=True)
    clinician_id  = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at    = Column(DateTime(timezone=True), server_default=func.now())
    updated_at    = Column(DateTime(timezone=True), onupdate=func.now())

    clinician = relationship("User", back_populates="patients")
    records   = relationship("CalculationRecord", back_populates="patient", cascade="all, delete-orphan")


class CalculationRecord(Base):
    __tablename__ = "calculation_records"

    id                 = Column(Integer, primary_key=True, index=True)
    patient_id         = Column(Integer, ForeignKey("patients.id"), nullable=False)
    calc_type          = Column(String(100), nullable=False)
    calc_label         = Column(String(255), nullable=True)
    inputs             = Column(JSON, nullable=False)
    result_value       = Column(Float, nullable=False)
    result_unit        = Column(String(100), nullable=True)
    result_category    = Column(String(255), nullable=True)
    is_abnormal        = Column(Boolean, default=False)
    ai_interpretation  = Column(Text, nullable=True)
    risk_flags         = Column(JSON, nullable=True)   # list of alert strings
    created_by         = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at         = Column(DateTime(timezone=True), server_default=func.now())

    patient = relationship("Patient", back_populates="records")
