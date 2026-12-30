# Moonlay Tasks: backend

REST API with FastAPI, SQLAlchemy, Alembic and PostgreSQL.

## Requirements

- Python 3.11 or newer
- PostgreSQL 16 or newer

## Setup (Windows, PowerShell)

Run every command from the `backend` folder.

1. Create a virtual environment and install the packages.

   ```powershell
   python -m venv .venv
   .\.venv\Scripts\python -m pip install -r requirements-dev.txt
   ```

2. Create the configuration file.

   ```powershell
   Copy-Item .env.example .env
   .\.venv\Scripts\python -c "import secrets; print(secrets.token_hex(32))"
   notepad .env
   ```

   In `.env`, put the printed text after `JWT_SECRET_KEY=` and replace
   `YOUR_POSTGRES_PASSWORD` with your PostgreSQL password.

3. Create the database, its tables and the demo data.

   ```powershell
   .\.venv\Scripts\python -m scripts.create_db
   .\.venv\Scripts\python -m alembic upgrade head
   .\.venv\Scripts\python -m scripts.seed
   ```

4. Start the API.

   ```powershell
   .\.venv\Scripts\python -m uvicorn app.main:app --reload
   ```

Open http://localhost:8000/docs to try every endpoint.

On macOS or Linux, use `.venv/bin/python` instead of `.\.venv\Scripts\python`,
and `cp` instead of `Copy-Item`.

## Demo users

`raka@example.com`, `nadia@example.com`, `bagas@example.com`, `sinta@example.com` and
`fajar@example.com`. The password is the value of `SEED_USER_PASSWORD` in `.env`
(`Demo12345!` unless you change it).

## Tests

```powershell
.\.venv\Scripts\python -m pytest
```

Tests use a separate database, `moonlay_tasks_test`, which is created automatically.

## Endpoints

All paths start with `/api/v1`. Everything except login needs `Authorization: Bearer <token>`.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/auth/login` | Log in and get a token |
| GET | `/auth/me` | Current user |
| GET | `/users` | Users for the assignee list |
| GET | `/tasks` | List with search, filters, sorting and pages |
| POST | `/tasks` | Create a task |
| GET | `/tasks/{id}` | Read a task |
| PUT | `/tasks/{id}` | Edit a task |
| PATCH | `/tasks/{id}/status` | Change only the status |
| DELETE | `/tasks/{id}` | Delete a task |
| GET | `/dashboard/summary` | Counts, upcoming deadlines and recent tasks |
| POST | `/chat` | Ask the assistant a question about tasks (needs `GEMINI_API_KEY`) |

## Structure

```text
app/
  api/       routes and shared dependencies
  core/      settings, security and the current date
  db/        engine and session
  models/    database tables
  schemas/   request and response validation
  services/  queries and business rules
alembic/     migrations
scripts/     create the database and demo data
tests/       run against a real PostgreSQL database
```
