# AI Clinical Physiology Intelligence Platform

> A production-ready, full-stack clinical decision support system featuring **22+ physiology calculators**, **Claude AI interpretation**, **ML-based risk stratification**, **patient management**, **JWT authentication**, and **real-time alerts** — all deployable with a single command.

---

## Table of Contents

1. [Quick Start](#quick-start)
2. [Architecture](#architecture)
3. [Features](#features)
4. [Calculators Reference](#calculators-reference)
5. [API Reference](#api-reference)
6. [Environment Variables](#environment-variables)
7. [Development Setup](#development-setup)
8. [Running Tests](#running-tests)
9. [Deployment Guide](#deployment-guide)
10. [Project Structure](#project-structure)
11. [Technology Stack](#technology-stack)

---

## Quick Start

### Prerequisites
- Docker ≥ 24
- Docker Compose ≥ 2.20

### One-command launch

```bash
git clone <repo-url> ai-clinical-platform
cd ai-clinical-platform

# Copy environment file and set your Anthropic API key
cp backend/.env.example .env
# Edit .env and set ANTHROPIC_API_KEY=sk-ant-...

# Launch the entire stack
docker-compose up --build
```

| Service       | URL                         |
|---------------|-----------------------------|
| Frontend      | http://localhost:3000        |
| Backend API   | http://localhost:8000        |
| API Docs      | http://localhost:8000/docs   |
| ReDoc         | http://localhost:8000/redoc  |

**Default first use:** Navigate to http://localhost:3000 → click *Create Account* → register → log in.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Browser                              │
│   Next.js 14 · Tailwind CSS · Chart.js · React             │
└──────────────────────┬──────────────────────────────────────┘
                       │ HTTP / JSON
┌──────────────────────▼──────────────────────────────────────┐
│                    FastAPI Backend                          │
│  ┌──────────┐ ┌───────────┐ ┌──────────┐ ┌─────────────┐  │
│  │   Auth   │ │Calculators│ │ Patients │ │ AI / Risk   │  │
│  │  (JWT)   │ │  (22+)    │ │ Records  │ │  (Claude)   │  │
│  └──────────┘ └───────────┘ └──────────┘ └─────────────┘  │
│                    SQLAlchemy ORM                           │
└──────────────────────┬──────────────────────────────────────┘
                       │
          ┌────────────▼────────────┐    ┌──────────────────┐
          │   PostgreSQL 16         │    │  Anthropic API   │
          │   (users, patients,     │    │  Claude Sonnet   │
          │    calculation records) │    │  (AI interpret.) │
          └─────────────────────────┘    └──────────────────┘
```

### Data flow

1. Clinician enters values in a calculator card (browser)
2. Result computed instantly client-side (JavaScript)
3. Clinician requests AI interpretation → calls Claude API
4. On save: POST to `/api/calculators/calculate?save_record=true` → stored in PostgreSQL
5. Risk engine (ML + rule-based) scores composite risk from session data
6. Alerts shown for any abnormal values with clinical context

---

## Features

| Feature | Description |
|---------|-------------|
| **22+ Calculators** | BMI, BSA, IBW, MAP, PP, CO (Fick), CI, SVR, eGFR (CKD-EPI), FENa, Anion Gap, Corrected Na, Osmolality, CHA₂DS₂-VASc, Wells DVT, A-a Gradient, Tidal Volume, DO₂, SOFA, APACHE II, GCS, MELD-Na |
| **AI Interpretation** | Claude Sonnet generates 4-section clinical commentary per result |
| **AI Risk Summary** | Holistic 4-paragraph patient summary from all session calculations |
| **ML Risk Engine** | Scikit-learn logistic regression + rule-based composite risk scoring |
| **Risk Dashboard** | CV / Renal / Septic / Respiratory domain scores with visual bars |
| **Alert System** | Real-time danger/warning flags for abnormal values |
| **Patient Management** | Create, view, update, delete patients with MRN, demographics, ward |
| **Calculation Records** | Save results to patient records; retrieve full history |
| **JWT Authentication** | Secure register/login; token-based API access |
| **Session History** | All calculations tracked in the browser session |
| **Chart Visualisation** | Session activity Chart.js line graph |
| **Full REST API** | OpenAPI/Swagger docs at `/docs` |

---

## Calculators Reference

### Anthropometry
| Calculator | Formula | Normal Range |
|-----------|---------|-------------|
| BMI | weight(kg) / height(m)² | 18.5–24.9 |
| BSA (Mosteller) | √(height×weight / 3600) | 1.5–2.2 m² |
| IBW (Devine) | 50 + 2.3×(height_in − 60) ♂ | — |

### Cardiovascular
| Calculator | Formula | Normal Range |
|-----------|---------|-------------|
| MAP | DBP + (SBP−DBP)/3 | 65–110 mmHg |
| Pulse Pressure | SBP − DBP | 25–60 mmHg |
| CO (Fick) | VO₂ / (CaO₂−CvO₂)×10 | 4–8 L/min |
| Cardiac Index | CO / BSA | 2.2–4.0 L/min/m² |
| SVR | (MAP−CVP)×80 / CO | 800–1200 dyn·s/cm⁵ |

### Renal
| Calculator | Formula | Normal |
|-----------|---------|--------|
| eGFR (CKD-EPI 2021) | 142×(Cr/κ)^α × 0.9938^age | ≥60 |
| FENa | (UNa/PNa) / (UCr/PCr) × 100 | <1% = pre-renal |

### Acid-Base / Electrolytes
| Calculator | Formula | Normal |
|-----------|---------|--------|
| Anion Gap | Na − Cl − HCO₃ | 3–12 mEq/L |
| Corrected Na | Na + 0.016×(Glucose−100) | 135–145 mEq/L |
| Serum Osmolality | 2×Na + Glu/18 + BUN/2.8 | 275–295 mOsm/kg |

### Respiratory
| Calculator | Formula | Normal |
|-----------|---------|--------|
| A-a Gradient | PAO₂ − PaO₂ | <15 mmHg |
| DO₂ | CO × CaO₂ × 10 | 520–720 mL/min |
| Tidal Volume | IBW × 6 mL/kg | ARDSnet protective |

### Critical Care
| Calculator | Range | Significance |
|-----------|-------|-------------|
| SOFA | 0–24 | Organ dysfunction / sepsis |
| APACHE II | 0–71 | ICU predicted mortality |
| GCS | 3–15 | Consciousness level |

### Cardiovascular Risk / Thrombosis
| Calculator | Significance |
|-----------|-------------|
| CHA₂DS₂-VASc | Stroke risk in AF |
| Wells DVT | Pre-test probability of DVT |

### Hepatology
| Calculator | Formula | Significance |
|-----------|---------|-------------|
| MELD-Na | 3.78×ln(Bili) + 11.2×ln(INR) + 9.57×ln(Cr) + 6.43 + Na adjustment | Liver transplant prioritisation |

---

## API Reference

### Authentication

```
POST /api/auth/register
Body: { email, full_name, password, role?, department? }

POST /api/auth/login
Body: { email, password }
Response: { access_token, token_type, user }

GET  /api/auth/me          (requires Bearer token)
PUT  /api/auth/me          (requires Bearer token)
```

### Calculators

```
GET  /api/calculators/list
POST /api/calculators/calculate
     Body: { calc_type, inputs, patient_id?, save_record? }
GET  /api/calculators/history
```

**Example — calculate eGFR:**
```bash
curl -X POST http://localhost:8000/api/calculators/calculate \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"calc_type":"egfr","inputs":{"creatinine":1.2,"age":55,"sex":0}}'
```

### AI Interpretation

```
POST /api/ai/interpret
     Body: { calc_type, inputs, result_value, result_unit, is_abnormal, patient_context? }

POST /api/ai/risk-summary
     Body: { calculations: [...], patient_context? }
```

### Patients

```
GET    /api/patients/              List all patients
POST   /api/patients/              Create patient
GET    /api/patients/{id}          Get patient
PUT    /api/patients/{id}          Update patient
DELETE /api/patients/{id}          Delete patient
```

### Records

```
GET    /api/records/patient/{id}   List patient records
GET    /api/records/{id}           Get single record
DELETE /api/records/{id}           Delete record
```

---

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `DATABASE_URL` | Yes | postgres://… | PostgreSQL connection string |
| `SECRET_KEY` | Yes | (insecure default) | JWT signing key — **change in production** |
| `ANTHROPIC_API_KEY` | No | — | Enables AI interpretation features |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | No | 1440 | JWT expiry in minutes |
| `ALGORITHM` | No | HS256 | JWT algorithm |
| `NEXT_PUBLIC_API_URL` | No | http://localhost:8000 | Backend URL for frontend |
| `NEXT_PUBLIC_ANTHROPIC_KEY` | No | — | Direct browser→Claude calls (optional) |

---

## Development Setup

### Without Docker

**Backend**
```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

pip install -r requirements.txt

# Set env vars
cp .env.example .env
# Edit .env with your DATABASE_URL and ANTHROPIC_API_KEY

# Start backend (auto-reload)
uvicorn app.main:app --reload --port 8000
```

**Frontend**
```bash
cd frontend

npm install

# Set env
echo "NEXT_PUBLIC_API_URL=http://localhost:8000" > .env.local
echo "NEXT_PUBLIC_ANTHROPIC_KEY=sk-ant-..." >> .env.local

npm run dev    # http://localhost:3000
```

**PostgreSQL** (local)
```bash
# macOS
brew install postgresql && brew services start postgresql
createdb clinicaldb

# Ubuntu
sudo apt install postgresql
sudo -u postgres createuser clinicaluser --pwprompt
sudo -u postgres createdb clinicaldb --owner=clinicaluser
```

---

## Running Tests

```bash
cd backend

pip install -r requirements.txt
pip install pytest httpx

# Run all tests
pytest tests/ -v

# Run only calculator unit tests
pytest tests/test_calculators.py -v

# Run only API integration tests
pytest tests/test_api.py -v

# Run risk model tests
pytest tests/test_risk_model.py -v

# Coverage report
pip install pytest-cov
pytest tests/ --cov=app --cov-report=term-missing
```

Expected output:
```
tests/test_calculators.py::TestBMI::test_normal_bmi PASSED
tests/test_calculators.py::TestBMI::test_underweight PASSED
...
tests/test_api.py::TestHealth::test_health_check PASSED
tests/test_api.py::TestAuth::test_register PASSED
...
55 passed in 4.23s
```

---

## Deployment Guide

### Production with Docker

```bash
# 1. Set production secrets
export SECRET_KEY=$(openssl rand -hex 32)
export ANTHROPIC_API_KEY=sk-ant-...

# 2. Build and run
docker-compose -f docker-compose.yml up --build -d

# 3. Check health
curl http://localhost:8000/api/health
```

### Production hardening checklist

- [ ] Change `SECRET_KEY` to a random 256-bit value
- [ ] Set `ANTHROPIC_API_KEY`
- [ ] Use a managed PostgreSQL instance (RDS, Cloud SQL, etc.)
- [ ] Enable HTTPS via nginx reverse proxy or Cloudflare
- [ ] Set `NODE_ENV=production` in frontend
- [ ] Restrict `CORS` origins in `backend/app/main.py`
- [ ] Set up database backups
- [ ] Configure log aggregation

### Nginx reverse proxy example

```nginx
server {
    listen 80;
    server_name yourclinic.example.com;

    location / {
        proxy_pass http://frontend:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location /api {
        proxy_pass http://backend:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

---

## Project Structure

```
ai-clinical-platform/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app, CORS, router registration
│   │   ├── database.py          # SQLAlchemy engine + session
│   │   ├── models.py            # ORM: User, Patient, CalculationRecord
│   │   ├── schemas.py           # Pydantic request/response models
│   │   ├── security.py          # JWT create/verify, password hashing
│   │   ├── calculators.py       # 22 calculator functions + metadata
│   │   ├── ml/
│   │   │   └── risk_model.py    # Scikit-learn + rule-based risk engine
│   │   └── routers/
│   │       ├── auth.py          # POST /login, /register, GET /me
│   │       ├── calculators.py   # POST /calculate, GET /list, /history
│   │       ├── patients.py      # CRUD /patients
│   │       ├── records.py       # GET /records/patient/{id}
│   │       └── ai.py            # POST /interpret, /risk-summary
│   ├── tests/
│   │   ├── test_calculators.py  # 40+ unit tests
│   │   ├── test_api.py          # API integration tests (TestClient)
│   │   └── test_risk_model.py   # ML model + risk engine tests
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
│
├── frontend/
│   ├── pages/
│   │   ├── index.js             # Root redirect
│   │   ├── login.js             # Auth page (login + register)
│   │   ├── dashboard.js         # Overview, stats, charts
│   │   ├── calculators.js       # 22 calc cards + AI panel
│   │   ├── risk.js              # Risk stratification + AI summary
│   │   ├── alerts.js            # Clinical alerts + abnormal table
│   │   ├── patients.js          # Patient CRUD
│   │   └── history.js           # Calculation history log
│   ├── components/
│   │   ├── Layout.js            # Sidebar + topbar shell
│   │   ├── CalcCard.js          # Individual calculator card
│   │   ├── AIPanel.js           # AI interpretation panel
│   │   └── RiskBars.js          # Risk domain bar charts
│   ├── lib/
│   │   ├── api.js               # Axios client + all API calls
│   │   └── calculators.js       # Client-side calculator logic
│   ├── hooks/
│   │   └── useAuth.js           # Auth state hook
│   ├── store/
│   │   └── sessionStore.js      # Session storage for calc results
│   ├── styles/
│   │   └── globals.css          # CSS variables + global reset
│   ├── package.json
│   ├── next.config.js
│   ├── tailwind.config.js
│   └── Dockerfile
│
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## Technology Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Frontend Framework | Next.js | 14.2 |
| UI Styling | Tailwind CSS | 3.4 |
| HTTP Client | Axios | 1.7 |
| Charts | Chart.js + react-chartjs-2 | 4.4 |
| Backend Framework | FastAPI | 0.111 |
| Data Validation | Pydantic v2 | 2.7 |
| ORM | SQLAlchemy | 2.0 |
| Database Driver | psycopg2-binary | 2.9 |
| Database | PostgreSQL | 16 |
| Authentication | python-jose (JWT) | 3.3 |
| Password Hashing | passlib / bcrypt | 1.7 |
| ML | scikit-learn | 1.4 |
| AI | Anthropic Claude Sonnet | claude-sonnet-4-20250514 |
| HTTP (backend) | httpx | 0.27 |
| Containerisation | Docker + Compose | latest |

---

## Clinical Disclaimer

This platform is intended as a **clinical decision support tool for trained medical professionals**. It does not replace clinical judgement. All calculations and AI interpretations should be verified against established clinical guidelines and the patient's full clinical context.

---

*Built with FastAPI · Next.js · PostgreSQL · Claude AI · scikit-learn*
