# Step-by-Step Setup Guide

## Option A: Docker (Recommended — One Command)

### Prerequisites
- Docker Desktop 4.x+ (Mac/Windows) or Docker Engine 24+ (Linux)
- Docker Compose 2.20+

### Steps

```bash
# 1. Enter the project folder
cd ai-clinical-platform

# 2. Copy environment file
cp .env.example .env

# 3. Edit .env — at minimum set:
#    ANTHROPIC_API_KEY=sk-ant-...   (for AI features)
#    SECRET_KEY=<random 64-char hex> (for production)
nano .env

# 4. Launch
docker-compose up --build

# ✓ Frontend: http://localhost:3000
# ✓ Backend:  http://localhost:8000
# ✓ API Docs: http://localhost:8000/docs
```

**First login:** Go to http://localhost:3000 → Create Account → Sign In

---

## Option B: Local Development (No Docker)

### Backend

```bash
# 1. Install Python 3.11+
python --version   # must be 3.11+

# 2. Create virtual environment
cd backend
python -m venv venv
source venv/bin/activate       # Windows: venv\Scripts\activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Set up PostgreSQL
#    macOS:   brew install postgresql && brew services start postgresql
#    Ubuntu:  sudo apt install postgresql && sudo systemctl start postgresql
#    Windows: download from postgresql.org

# 5. Create database
createdb clinicaldb
# OR via psql:
# CREATE USER clinicaluser WITH PASSWORD 'clinicalpass';
# CREATE DATABASE clinicaldb OWNER clinicaluser;

# 6. Configure environment
cp .env.example .env
# Edit DATABASE_URL, ANTHROPIC_API_KEY, SECRET_KEY

# 7. Start backend
uvicorn app.main:app --reload --port 8000
# → http://localhost:8000
# → http://localhost:8000/docs (Swagger UI)
```

### Frontend

```bash
# 1. Install Node.js 20+
node --version   # must be 18+

# 2. Install dependencies
cd frontend
npm install

# 3. Configure environment
echo "NEXT_PUBLIC_API_URL=http://localhost:8000" > .env.local
echo "NEXT_PUBLIC_ANTHROPIC_KEY=sk-ant-..." >> .env.local

# 4. Start frontend
npm run dev
# → http://localhost:3000
```

---

## Option C: Production Deployment

### With nginx reverse proxy

```bash
# 1. Set required secrets
export SECRET_KEY=$(openssl rand -hex 32)
export ANTHROPIC_API_KEY=sk-ant-...
export POSTGRES_PASSWORD=$(openssl rand -hex 16)

# 2. Launch production stack
docker-compose -f docker-compose.prod.yml up --build -d

# ✓ Everything accessible at http://localhost:80
```

### SSL / HTTPS (Let's Encrypt example)

```bash
# Install certbot
sudo apt install certbot python3-certbot-nginx

# Get certificate
sudo certbot --nginx -d yourclinic.example.com

# nginx auto-configures HTTPS
```

---

## Running Database Migrations

```bash
# If using Docker:
make migrate

# If using local Python:
cd backend
alembic upgrade head

# Create a new migration after model changes:
alembic revision --autogenerate -m "add new column"
alembic upgrade head
```

---

## Running Tests

```bash
# All tests
cd backend
pytest tests/ -v

# With coverage
pytest tests/ --cov=app --cov-report=term-missing

# Individual suites
pytest tests/test_calculators.py  -v   # 40+ calculator unit tests
pytest tests/test_api.py          -v   # API integration tests
pytest tests/test_risk_model.py   -v   # ML risk model tests
```

---

## Common Issues

| Problem | Solution |
|---------|----------|
| `port 5432 already in use` | Stop local PostgreSQL: `brew services stop postgresql` or `sudo systemctl stop postgresql` |
| `port 3000 already in use` | Kill the process: `lsof -ti:3000 \| xargs kill` |
| `port 8000 already in use` | Kill: `lsof -ti:8000 \| xargs kill` |
| AI features not working | Set `ANTHROPIC_API_KEY` in `.env` and restart |
| Login fails with 401 | Check `SECRET_KEY` is set and matches between restarts |
| Database connection refused | Wait for PostgreSQL to be healthy: `docker-compose logs db` |
| Frontend shows blank page | Check `NEXT_PUBLIC_API_URL` points to backend |

---

## Useful Commands

```bash
# View logs
make logs                    # all services
make logs-backend            # backend only

# Database shell
make shell-db                # psql prompt

# Backend shell
make shell-backend           # bash in container

# Stop everything
make down

# Full reset (deletes database!)
make clean
```

---

## Environment Variables Reference

| Variable | Where Used | Description |
|----------|-----------|-------------|
| `DATABASE_URL` | Backend | Full PostgreSQL connection string |
| `SECRET_KEY` | Backend | JWT signing key (change in prod!) |
| `ANTHROPIC_API_KEY` | Backend + Frontend | Claude API key for AI features |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Backend | JWT token lifetime (default: 1440) |
| `NEXT_PUBLIC_API_URL` | Frontend | Backend base URL |
| `NEXT_PUBLIC_ANTHROPIC_KEY` | Frontend | Direct browser→Claude calls |
| `POSTGRES_PASSWORD` | Docker | Database password override |

> **Security Note:** Never commit `.env` to version control. Always use strong random values for `SECRET_KEY` in production.
