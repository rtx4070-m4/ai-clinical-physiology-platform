.PHONY: up down build logs test clean shell-backend shell-db migrate help

## ── Docker commands ───────────────────────────────────────────────────────────

up:
	docker-compose up --build

up-d:
	docker-compose up --build -d

down:
	docker-compose down

down-v:
	docker-compose down -v

build:
	docker-compose build

logs:
	docker-compose logs -f

logs-backend:
	docker-compose logs -f backend

logs-frontend:
	docker-compose logs -f frontend

## ── Production ────────────────────────────────────────────────────────────────

prod-up:
	docker-compose -f docker-compose.prod.yml up --build -d

prod-down:
	docker-compose -f docker-compose.prod.yml down

## ── Development ───────────────────────────────────────────────────────────────

dev-backend:
	cd backend && uvicorn app.main:app --reload --port 8000

dev-frontend:
	cd frontend && npm run dev

## ── Testing ───────────────────────────────────────────────────────────────────

test:
	cd backend && pytest tests/ -v

test-coverage:
	cd backend && pytest tests/ --cov=app --cov-report=term-missing --cov-report=html

test-calcs:
	cd backend && pytest tests/test_calculators.py -v

test-api:
	cd backend && pytest tests/test_api.py -v

test-ml:
	cd backend && pytest tests/test_risk_model.py -v

## ── Database ─────────────────────────────────────────────────────────────────

migrate:
	docker-compose exec backend alembic upgrade head

migrate-create:
	docker-compose exec backend alembic revision --autogenerate -m "$(MSG)"

shell-backend:
	docker-compose exec backend bash

shell-db:
	docker-compose exec db psql -U clinicaluser -d clinicaldb

## ── Utilities ─────────────────────────────────────────────────────────────────

clean:
	docker-compose down -v --remove-orphans
	find . -type d -name __pycache__ -exec rm -rf {} + 2>/dev/null || true
	find . -name "*.pyc" -delete 2>/dev/null || true
	rm -f backend/test.db

install-backend:
	cd backend && pip install -r requirements.txt

install-frontend:
	cd frontend && npm install

## ── Help ──────────────────────────────────────────────────────────────────────

help:
	@echo ""
	@echo "AI Clinical Physiology Intelligence Platform"
	@echo "────────────────────────────────────────────"
	@echo "  make up            — Start all services (with build)"
	@echo "  make up-d          — Start in background"
	@echo "  make down          — Stop all services"
	@echo "  make test          — Run all backend tests"
	@echo "  make test-coverage — Tests with HTML coverage report"
	@echo "  make dev-backend   — Run backend locally (no Docker)"
	@echo "  make dev-frontend  — Run frontend locally (no Docker)"
	@echo "  make migrate       — Run database migrations"
	@echo "  make shell-backend — Open shell in backend container"
	@echo "  make shell-db      — Open psql in database container"
	@echo "  make clean         — Remove all containers, volumes, cache"
	@echo "  make prod-up       — Start production stack (with nginx)"
	@echo ""
