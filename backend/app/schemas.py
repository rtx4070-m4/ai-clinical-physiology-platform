from pydantic import BaseModel, EmailStr, field_validator
from typing import Optional, Any, Dict, List
from datetime import datetime


# ─── Auth ─────────────────────────────────────────────────────────────────────

class UserCreate(BaseModel):
    email: EmailStr
    full_name: str
    password: str
    role: str = "clinician"
    department: Optional[str] = None

    @field_validator("password")
    @classmethod
    def password_strength(cls, v):
        if len(v) < 6:
            raise ValueError("Password must be at least 6 characters")
        return v


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    department: Optional[str] = None


class UserOut(BaseModel):
    id: int
    email: str
    full_name: str
    role: str
    is_active: bool
    department: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserOut


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


# ─── Patients ─────────────────────────────────────────────────────────────────

class PatientCreate(BaseModel):
    mrn: str
    full_name: str
    date_of_birth: Optional[str] = None
    sex: Optional[str] = None
    weight_kg: Optional[float] = None
    height_cm: Optional[float] = None
    diagnosis: Optional[str] = None
    ward: Optional[str] = None


class PatientUpdate(BaseModel):
    full_name: Optional[str] = None
    date_of_birth: Optional[str] = None
    sex: Optional[str] = None
    weight_kg: Optional[float] = None
    height_cm: Optional[float] = None
    diagnosis: Optional[str] = None
    ward: Optional[str] = None


class PatientOut(BaseModel):
    id: int
    mrn: str
    full_name: str
    date_of_birth: Optional[str] = None
    sex: Optional[str] = None
    weight_kg: Optional[float] = None
    height_cm: Optional[float] = None
    diagnosis: Optional[str] = None
    ward: Optional[str] = None
    clinician_id: int
    created_at: datetime

    model_config = {"from_attributes": True}


# ─── Calculations ─────────────────────────────────────────────────────────────

class CalculationRequest(BaseModel):
    calc_type: str
    inputs: Dict[str, Any]
    patient_id: Optional[int] = None
    save_record: bool = False


class CalculationResult(BaseModel):
    value: float
    unit: str
    category: Optional[str] = None
    is_abnormal: bool
    interpretation_hint: Optional[str] = None


class CalculationOut(BaseModel):
    id: Optional[int] = None
    calc_type: str
    calc_label: Optional[str] = None
    inputs: Dict[str, Any]
    result_value: float
    result_unit: str
    result_category: Optional[str] = None
    is_abnormal: bool
    ai_interpretation: Optional[str] = None
    risk_flags: Optional[List[str]] = None
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class AIInterpretRequest(BaseModel):
    calc_type: str
    inputs: Dict[str, Any]
    result_value: float
    result_unit: str
    result_category: Optional[str] = None
    is_abnormal: bool
    patient_context: Optional[str] = None


class AIInterpretResponse(BaseModel):
    interpretation: str
    model: str
    tokens_used: Optional[int] = None


class RiskSummaryRequest(BaseModel):
    calculations: List[CalculationOut]
    patient_context: Optional[str] = None


class RiskSummaryResponse(BaseModel):
    cv_risk: int
    renal_risk: int
    septic_risk: int
    respiratory_risk: int
    overall_risk: int
    alerts: List[Dict[str, str]]
    ai_summary: Optional[str] = None


# ─── Records ──────────────────────────────────────────────────────────────────

class RecordOut(BaseModel):
    id: int
    patient_id: int
    calc_type: str
    calc_label: Optional[str] = None
    inputs: Dict[str, Any]
    result_value: float
    result_unit: str
    result_category: Optional[str] = None
    is_abnormal: bool
    ai_interpretation: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}
