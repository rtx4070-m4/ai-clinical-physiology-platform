from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models import CalculationRecord, User
from app.schemas import CalculationRequest, CalculationOut
from app.calculators import run_calculator, CALCULATOR_META
from app.security import get_current_user

router = APIRouter()


@router.get("/list")
def list_calculators():
    """Return all available calculators with metadata."""
    return CALCULATOR_META


@router.post("/calculate", response_model=CalculationOut)
def calculate(
    req: CalculationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Run a physiology calculator. Optionally save to a patient record."""
    try:
        result = run_calculator(req.calc_type, req.inputs)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                            detail=f"Calculation error: {str(e)}")

    meta = CALCULATOR_META.get(req.calc_type, {})

    record = None
    if req.save_record and req.patient_id:
        record = CalculationRecord(
            patient_id=req.patient_id,
            calc_type=req.calc_type,
            calc_label=meta.get("label"),
            inputs=req.inputs,
            result_value=result["value"],
            result_unit=result.get("unit", ""),
            result_category=result.get("category"),
            is_abnormal=result.get("isAbnormal", False),
            created_by=current_user.id,
        )
        db.add(record)
        db.commit()
        db.refresh(record)

    return CalculationOut(
        id=record.id if record else None,
        calc_type=req.calc_type,
        calc_label=meta.get("label"),
        inputs=req.inputs,
        result_value=result["value"],
        result_unit=result.get("unit", ""),
        result_category=result.get("category"),
        is_abnormal=result.get("isAbnormal", False),
        created_at=record.created_at if record else None,
    )


@router.get("/history", response_model=List[CalculationOut])
def my_history(
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return the 50 most recent calculations saved by this clinician."""
    records = (
        db.query(CalculationRecord)
        .filter(CalculationRecord.created_by == current_user.id)
        .order_by(CalculationRecord.created_at.desc())
        .limit(limit)
        .all()
    )
    return records
