from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models import CalculationRecord, Patient, User
from app.schemas import RecordOut
from app.security import get_current_user

router = APIRouter()


@router.get("/patient/{patient_id}", response_model=List[RecordOut])
def get_patient_records(
    patient_id: int,
    skip: int = 0,
    limit: int = 200,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return all calculation records for a patient."""
    # Verify ownership
    patient = db.query(Patient).filter(
        Patient.id == patient_id,
        Patient.clinician_id == current_user.id,
    ).first()
    if not patient:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found.")

    return (
        db.query(CalculationRecord)
        .filter(CalculationRecord.patient_id == patient_id)
        .order_by(CalculationRecord.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )


@router.get("/{record_id}", response_model=RecordOut)
def get_record(
    record_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a single calculation record."""
    record = db.query(CalculationRecord).filter(CalculationRecord.id == record_id).first()
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Record not found.")
    # Verify the record belongs to a patient of this clinician
    patient = db.query(Patient).filter(
        Patient.id == record.patient_id,
        Patient.clinician_id == current_user.id,
    ).first()
    if not patient:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")
    return record


@router.delete("/{record_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_record(
    record_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a calculation record."""
    record = db.query(CalculationRecord).filter(CalculationRecord.id == record_id).first()
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Record not found.")
    patient = db.query(Patient).filter(
        Patient.id == record.patient_id,
        Patient.clinician_id == current_user.id,
    ).first()
    if not patient:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")
    db.delete(record)
    db.commit()
