"""
API integration tests using FastAPI TestClient.
Run: pytest tests/ -v
"""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.main import app
from app.database import Base, get_db

# ─── In-memory SQLite for tests ───────────────────────────────────────────────
SQLALCHEMY_TEST_URL = "sqlite:///./test.db"

engine_test = create_engine(
    SQLALCHEMY_TEST_URL, connect_args={"check_same_thread": False}
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine_test)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture(scope="module", autouse=True)
def setup_db():
    Base.metadata.create_all(bind=engine_test)
    app.dependency_overrides[get_db] = override_get_db
    yield
    Base.metadata.drop_all(bind=engine_test)
    app.dependency_overrides.clear()


@pytest.fixture(scope="module")
def client():
    return TestClient(app)


@pytest.fixture(scope="module")
def auth_headers(client):
    """Register and login, return Bearer headers."""
    client.post("/api/auth/register", json={
        "email": "testdoc@hospital.org",
        "full_name": "Dr Test",
        "password": "testpass123",
    })
    resp = client.post("/api/auth/login", json={
        "email": "testdoc@hospital.org",
        "password": "testpass123",
    })
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


# ─── Health ───────────────────────────────────────────────────────────────────

class TestHealth:
    def test_health_check(self, client):
        r = client.get("/api/health")
        assert r.status_code == 200
        assert r.json()["status"] == "healthy"


# ─── Auth ─────────────────────────────────────────────────────────────────────

class TestAuth:
    def test_register(self, client):
        r = client.post("/api/auth/register", json={
            "email": "new_doc@hospital.org",
            "full_name": "Dr New",
            "password": "securepass",
        })
        assert r.status_code == 201
        assert r.json()["email"] == "new_doc@hospital.org"

    def test_duplicate_register(self, client):
        payload = {"email": "dup@hospital.org", "full_name": "Dr Dup", "password": "pass123"}
        client.post("/api/auth/register", json=payload)
        r = client.post("/api/auth/register", json=payload)
        assert r.status_code == 400

    def test_login_success(self, client):
        client.post("/api/auth/register", json={
            "email": "login_test@hospital.org",
            "full_name": "Dr Login",
            "password": "loginpass",
        })
        r = client.post("/api/auth/login", json={
            "email": "login_test@hospital.org",
            "password": "loginpass",
        })
        assert r.status_code == 200
        assert "access_token" in r.json()
        assert r.json()["token_type"] == "bearer"

    def test_login_wrong_password(self, client):
        r = client.post("/api/auth/login", json={
            "email": "login_test@hospital.org",
            "password": "wrongpass",
        })
        assert r.status_code == 401

    def test_get_me(self, client, auth_headers):
        r = client.get("/api/auth/me", headers=auth_headers)
        assert r.status_code == 200
        assert r.json()["email"] == "testdoc@hospital.org"

    def test_protected_without_token(self, client):
        r = client.get("/api/auth/me")
        assert r.status_code == 401


# ─── Calculators ─────────────────────────────────────────────────────────────

class TestCalculators:
    def test_list_calculators(self, client, auth_headers):
        r = client.get("/api/calculators/list", headers=auth_headers)
        assert r.status_code == 200
        data = r.json()
        assert "bmi" in data
        assert len(data) >= 20

    def test_calculate_bmi(self, client, auth_headers):
        r = client.post("/api/calculators/calculate", headers=auth_headers, json={
            "calc_type": "bmi",
            "inputs": {"weight": 70, "height": 175},
        })
        assert r.status_code == 200
        body = r.json()
        assert body["calc_type"] == "bmi"
        assert abs(body["result_value"] - 22.9) < 0.2
        assert body["is_abnormal"] is False

    def test_calculate_map(self, client, auth_headers):
        r = client.post("/api/calculators/calculate", headers=auth_headers, json={
            "calc_type": "map",
            "inputs": {"sbp": 120, "dbp": 80},
        })
        assert r.status_code == 200
        assert abs(r.json()["result_value"] - 93.3) < 0.5

    def test_calculate_abnormal_egfr(self, client, auth_headers):
        r = client.post("/api/calculators/calculate", headers=auth_headers, json={
            "calc_type": "egfr",
            "inputs": {"creatinine": 4.0, "age": 65, "sex": 0},
        })
        assert r.status_code == 200
        assert r.json()["is_abnormal"] is True

    def test_unknown_calculator_returns_400(self, client, auth_headers):
        r = client.post("/api/calculators/calculate", headers=auth_headers, json={
            "calc_type": "fake_calculator",
            "inputs": {},
        })
        assert r.status_code == 400

    def test_calculate_sofa(self, client, auth_headers):
        r = client.post("/api/calculators/calculate", headers=auth_headers, json={
            "calc_type": "sofa",
            "inputs": {"pf": 3, "platelets": 2, "bilirubin": 2,
                       "cv": 3, "gcs_s": 2, "creatinine": 2},
        })
        assert r.status_code == 200
        assert r.json()["result_value"] == 14
        assert r.json()["is_abnormal"] is True

    def test_calculate_gcs(self, client, auth_headers):
        r = client.post("/api/calculators/calculate", headers=auth_headers, json={
            "calc_type": "gcs",
            "inputs": {"eye": 2, "verbal": 2, "motor": 3},
        })
        assert r.status_code == 200
        assert r.json()["result_value"] == 7
        assert r.json()["is_abnormal"] is True


# ─── Patients ─────────────────────────────────────────────────────────────────

class TestPatients:
    def test_create_patient(self, client, auth_headers):
        r = client.post("/api/patients/", headers=auth_headers, json={
            "mrn": "MRN-001",
            "full_name": "Jane Doe",
            "date_of_birth": "1980-05-15",
            "sex": "Female",
            "ward": "ICU",
        })
        assert r.status_code == 201
        assert r.json()["mrn"] == "MRN-001"
        assert r.json()["full_name"] == "Jane Doe"

    def test_list_patients(self, client, auth_headers):
        r = client.get("/api/patients/", headers=auth_headers)
        assert r.status_code == 200
        assert isinstance(r.json(), list)
        assert len(r.json()) >= 1

    def test_get_patient(self, client, auth_headers):
        create_r = client.post("/api/patients/", headers=auth_headers, json={
            "mrn": "MRN-002", "full_name": "John Smith",
        })
        pid = create_r.json()["id"]
        r = client.get(f"/api/patients/{pid}", headers=auth_headers)
        assert r.status_code == 200
        assert r.json()["id"] == pid

    def test_duplicate_mrn(self, client, auth_headers):
        client.post("/api/patients/", headers=auth_headers, json={
            "mrn": "MRN-DUP", "full_name": "First Patient",
        })
        r = client.post("/api/patients/", headers=auth_headers, json={
            "mrn": "MRN-DUP", "full_name": "Second Patient",
        })
        assert r.status_code == 400

    def test_update_patient(self, client, auth_headers):
        create_r = client.post("/api/patients/", headers=auth_headers, json={
            "mrn": "MRN-UPD", "full_name": "Old Name",
        })
        pid = create_r.json()["id"]
        r = client.put(f"/api/patients/{pid}", headers=auth_headers, json={
            "full_name": "Updated Name",
            "ward": "HDU",
        })
        assert r.status_code == 200
        assert r.json()["full_name"] == "Updated Name"
        assert r.json()["ward"] == "HDU"

    def test_patient_not_found(self, client, auth_headers):
        r = client.get("/api/patients/99999", headers=auth_headers)
        assert r.status_code == 404


# ─── Records ─────────────────────────────────────────────────────────────────

class TestRecords:
    def test_save_and_retrieve_record(self, client, auth_headers):
        p = client.post("/api/patients/", headers=auth_headers, json={
            "mrn": "MRN-REC", "full_name": "Record Patient",
        })
        pid = p.json()["id"]

        calc_r = client.post("/api/calculators/calculate", headers=auth_headers, json={
            "calc_type": "bmi",
            "inputs": {"weight": 80, "height": 180},
            "patient_id": pid,
            "save_record": True,
        })
        assert calc_r.status_code == 200
        assert calc_r.json()["id"] is not None

        records_r = client.get(f"/api/records/patient/{pid}", headers=auth_headers)
        assert records_r.status_code == 200
        assert len(records_r.json()) == 1
        assert records_r.json()[0]["calc_type"] == "bmi"
