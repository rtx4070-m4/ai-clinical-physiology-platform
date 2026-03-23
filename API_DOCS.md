# API Documentation

**Base URL:** `http://localhost:8000`  
**Interactive Docs:** `http://localhost:8000/docs` (Swagger UI)  
**ReDoc:** `http://localhost:8000/redoc`

All endpoints (except `/api/auth/register`, `/api/auth/login`, `/api/health`) require:
```
Authorization: Bearer <access_token>
```

---

## Health

### GET /api/health
Check if the API is running.

**Response 200:**
```json
{
  "status": "healthy",
  "version": "2.0.0",
  "service": "AI Clinical Physiology Intelligence Platform"
}
```

---

## Authentication

### POST /api/auth/register
Create a new clinician account.

**Request body:**
```json
{
  "email": "clinician@hospital.org",
  "full_name": "Dr. Jane Smith",
  "password": "securepassword",
  "role": "clinician",
  "department": "Intensive Care"
}
```

**Response 201:**
```json
{
  "id": 1,
  "email": "clinician@hospital.org",
  "full_name": "Dr. Jane Smith",
  "role": "clinician",
  "is_active": true,
  "department": "Intensive Care",
  "created_at": "2025-01-01T00:00:00Z"
}
```

**Errors:**
- `400` — Email already registered

---

### POST /api/auth/login
Authenticate and receive a JWT token.

**Request body:**
```json
{
  "email": "clinician@hospital.org",
  "password": "securepassword"
}
```

**Response 200:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "user": { "id": 1, "email": "...", "full_name": "...", "role": "clinician" }
}
```

**Errors:**
- `401` — Invalid credentials

---

### GET /api/auth/me
Get the currently authenticated user.

**Response 200:** User object (same as register response)

---

### PUT /api/auth/me
Update user profile.

**Request body (all optional):**
```json
{
  "full_name": "Dr. Jane Smith",
  "department": "HDU"
}
```

---

## Calculators

### GET /api/calculators/list
List all available calculators with metadata.

**Response 200:**
```json
{
  "bmi": {
    "label": "Body Mass Index (BMI)",
    "category": "Anthropometry",
    "icon": "⚖️",
    "fields": [
      { "id": "weight", "label": "Weight (kg)", "min": 1, "max": 500, "step": 0.1 },
      { "id": "height", "label": "Height (cm)", "min": 50, "max": 250, "step": 0.1 }
    ]
  },
  "map": { ... },
  ...
}
```

---

### POST /api/calculators/calculate
Run a calculation and optionally save to a patient record.

**Request body:**
```json
{
  "calc_type": "bmi",
  "inputs": {
    "weight": 70,
    "height": 175
  },
  "patient_id": 1,
  "save_record": true
}
```

**Available calc_types:**
`bmi` · `bsa` · `ibw` · `map` · `pp` · `co_fick` · `cardiac_index` · `svr` ·
`egfr` · `fena` · `anion_gap` · `corrected_na` · `osmolality` · `chadsvasc` ·
`wells_dvt` · `aa_gradient` · `tidal_vol` · `do2` · `sofa` · `apache2` ·
`gcs` · `meld`

**Response 200:**
```json
{
  "id": 42,
  "calc_type": "bmi",
  "calc_label": "Body Mass Index (BMI)",
  "inputs": { "weight": 70, "height": 175 },
  "result_value": 22.9,
  "result_unit": "kg/m²",
  "result_category": "Normal weight",
  "is_abnormal": false,
  "ai_interpretation": null,
  "created_at": "2025-01-01T12:00:00Z"
}
```

**Errors:**
- `400` — Unknown calculator type or invalid inputs

**Example — eGFR:**
```bash
curl -X POST http://localhost:8000/api/calculators/calculate \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "calc_type": "egfr",
    "inputs": { "creatinine": 2.1, "age": 65, "sex": 0 }
  }'
```

**Example — SOFA:**
```bash
curl -X POST http://localhost:8000/api/calculators/calculate \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "calc_type": "sofa",
    "inputs": { "pf": 3, "platelets": 2, "bilirubin": 2, "cv": 3, "gcs_s": 2, "creatinine": 2 }
  }'
```

---

### GET /api/calculators/history
Return the 50 most recent calculations saved by this clinician.

**Response 200:** Array of calculation records.

---

## AI Interpretation

### POST /api/ai/interpret
Get a Claude AI clinical interpretation for a single calculation result.

**Request body:**
```json
{
  "calc_type": "egfr",
  "inputs": { "creatinine": 2.1, "age": 65, "sex": 0 },
  "result_value": 31.4,
  "result_unit": "mL/min/1.73 m²",
  "result_category": "G3b – Moderately-severely decreased",
  "is_abnormal": true,
  "patient_context": "Patient has T2DM and hypertension, on metformin and amlodipine"
}
```

**Response 200:**
```json
{
  "interpretation": "**Clinical Significance**\n\neGFR of 31.4 mL/min/1.73 m² represents...",
  "model": "claude-sonnet-4-20250514",
  "tokens_used": 387
}
```

**Requires:** `ANTHROPIC_API_KEY` environment variable set on backend.

---

### POST /api/ai/risk-summary
Generate a composite risk profile and optional AI summary.

**Request body:**
```json
{
  "calculations": [
    {
      "calc_type": "map",
      "calc_label": "Mean Arterial Pressure",
      "inputs": { "sbp": 82, "dbp": 48 },
      "result_value": 59.3,
      "result_unit": "mmHg",
      "is_abnormal": true,
      "result_category": "Critically low"
    },
    {
      "calc_type": "sofa",
      "calc_label": "SOFA Score",
      "inputs": { "pf": 3, "platelets": 2, "bilirubin": 2, "cv": 3, "gcs_s": 2, "creatinine": 3 },
      "result_value": 15,
      "result_unit": "points",
      "is_abnormal": true,
      "result_category": "Estimated ICU mortality: 50–60%"
    }
  ],
  "patient_context": "68-year-old male, post-laparotomy day 2"
}
```

**Response 200:**
```json
{
  "cv_risk": 70,
  "renal_risk": 40,
  "septic_risk": 85,
  "respiratory_risk": 35,
  "overall_risk": 57,
  "alerts": [
    {
      "type": "danger",
      "title": "Critical MAP: 59.3 mmHg",
      "msg": "MAP <65 mmHg – high risk of end-organ hypoperfusion."
    },
    {
      "type": "danger",
      "title": "High SOFA Score: 15",
      "msg": "Estimated ICU mortality: 50–60%. Sepsis / organ failure – aggressive management required."
    }
  ],
  "ai_summary": "The clinical picture is dominated by haemodynamic instability with septic shock..."
}
```

---

## Patients

### GET /api/patients/
List all patients for the authenticated clinician.

**Query params:** `skip` (int, default 0), `limit` (int, default 100)

**Response 200:** Array of patient objects.

---

### POST /api/patients/
Create a new patient.

**Request body:**
```json
{
  "mrn": "MRN-2024-001",
  "full_name": "John Doe",
  "date_of_birth": "1956-03-14",
  "sex": "Male",
  "ward": "ICU-A",
  "diagnosis": "Septic shock, pneumonia",
  "weight_kg": 78.5,
  "height_cm": 175
}
```

**Response 201:** Patient object with `id` and `clinician_id`.

**Errors:**
- `400` — MRN already exists

---

### GET /api/patients/{patient_id}
Get a single patient by ID.

**Errors:**
- `404` — Patient not found

---

### PUT /api/patients/{patient_id}
Update patient details (all fields optional).

---

### DELETE /api/patients/{patient_id}
Delete patient and all associated calculation records.

**Response 204:** No content.

---

## Records

### GET /api/records/patient/{patient_id}
Get all calculation records for a patient.

**Query params:** `skip`, `limit` (default 200)

**Response 200:**
```json
[
  {
    "id": 1,
    "patient_id": 1,
    "calc_type": "bmi",
    "calc_label": "Body Mass Index (BMI)",
    "inputs": { "weight": 70, "height": 175 },
    "result_value": 22.9,
    "result_unit": "kg/m²",
    "result_category": "Normal weight",
    "is_abnormal": false,
    "ai_interpretation": null,
    "created_at": "2025-01-01T12:00:00Z"
  }
]
```

---

### GET /api/records/{record_id}
Get a single calculation record by ID.

---

### DELETE /api/records/{record_id}
Delete a single record.

---

## Error Format

All errors return:
```json
{
  "detail": "Human-readable error message"
}
```

Common HTTP status codes:
| Code | Meaning |
|------|---------|
| 200  | Success |
| 201  | Created |
| 204  | Deleted (no content) |
| 400  | Bad request / validation error |
| 401  | Not authenticated |
| 403  | Forbidden (wrong user) |
| 404  | Not found |
| 422  | Unprocessable entity (Pydantic validation) |
| 502  | AI service error (Claude API) |
| 500  | Internal server error |
