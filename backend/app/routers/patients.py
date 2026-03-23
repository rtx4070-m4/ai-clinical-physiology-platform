from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models import Patient, User
from app.schemas import PatientCreate, PatientOut, PatientUpdate
from app.security import get_current_user

router = APIRouter()


@router.get("/", response_model=List[PatientOut])
def list_patients(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all patients for the authenticated clinician."""
    return (
        db.query(Patient)
        .filter(Patient.clinician_id == current_user.id)
        .offset(skip)
        .limit(limit)
        .all()
    )


@router.post("/", response_model=PatientOut, status_code=status.HTTP_201_CREATED)
def create_patient(
    patient_in: PatientCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new patient record."""
    if db.query(Patient).filter(Patient.mrn == patient_in.mrn).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Patient with MRN {patient_in.mrn!r} already exists.",
        )
    patient = Patient(**patient_in.model_dump(), clinician_id=current_user.id)
    db.add(patient)
    db.commit()
    db.refresh(patient)
    return patient


@router.get("/{patient_id}", response_model=PatientOut)
def get_patient(
    patient_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a single patient by ID."""
    p = db.query(Patient).filter(
        Patient.id == patient_id,
        Patient.clinician_id == current_user.id,
    ).first()
    if not p:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found.")
    return p


@router.put("/{patient_id}", response_model=PatientOut)
def update_patient(
    patient_id: int,
    updates: PatientUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update patient demographics."""
    p = db.query(Patient).filter(
        Patient.id == patient_id,
        Patient.clinician_id == current_user.id,
    ).first()
    if not p:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found.")
    for field, val in updates.model_dump(exclude_none=True).items():
        setattr(p, field, val)
    db.commit()
    db.refresh(p)
    return p


@router.delete("/{patient_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_patient(
    patient_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a patient and all associated records."""
    p = db.query(Patient).filter(
        Patient.id == patient_id,
        Patient.clinician_id == current_user.id,
    ).first()
    if not p:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found.")
    db.delete(p)
    db.commit()
