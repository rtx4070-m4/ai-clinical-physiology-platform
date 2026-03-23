from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.routers import auth, calculators, patients, records, ai
from app.database import engine, Base
import os

# Create all tables on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="AI Clinical Physiology Intelligence Platform",
    description=(
        "Advanced physiological calculators with AI-powered clinical interpretation, "
        "risk stratification, patient management, and real-time alerts."
    ),
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS
origins = [
    "http://localhost:3000",
    "http://localhost:80",
    "http://frontend:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth.router,        prefix="/api/auth",        tags=["Authentication"])
app.include_router(calculators.router, prefix="/api/calculators", tags=["Calculators"])
app.include_router(patients.router,    prefix="/api/patients",    tags=["Patients"])
app.include_router(records.router,     prefix="/api/records",     tags=["Records"])
app.include_router(ai.router,          prefix="/api/ai",          tags=["AI Interpretation"])


@app.get("/api/health", tags=["Health"])
def health_check():
    return {
        "status": "healthy",
        "version": "2.0.0",
        "service": "AI Clinical Physiology Intelligence Platform",
    }


@app.exception_handler(404)
async def not_found_handler(request, exc):
    return JSONResponse(status_code=404, content={"detail": "Resource not found"})


@app.exception_handler(500)
async def server_error_handler(request, exc):
    return JSONResponse(status_code=500, content={"detail": "Internal server error"})
