# Moonlay Tasks

A simple task management app. Log in, create tasks, assign them to someone, set a deadline and
follow their status in a table or on a board.

![Dashboard with task counts, upcoming deadlines and recent tasks](docs/screenshots/dashboard.png)

![Board with the columns Todo, In progress and Done](docs/screenshots/board.png)

## Features

- Log in with email and password (JWT), log out
- Dashboard with task counts, upcoming deadlines and recent tasks
- Create, read, edit and delete tasks
- Change a status from the table, the detail view, or by dragging a card on the board
- Choose an assignee from the users that the API returns
- Search, filter by status and assignee, sort, and pages of 20 tasks

## Technology

| Part | Technology |
| --- | --- |
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4, components in the style of shadcn/ui |
| Backend | Python, FastAPI, SQLAlchemy 2, Alembic, JWT, Argon2 password hashing |
| Database | PostgreSQL |

## Run the project

You need **Python 3.11+**, **Node.js 20.9+** and **PostgreSQL 16+**.

The commands are for Windows PowerShell. On macOS or Linux, use `.venv/bin/python` instead of
`.\.venv\Scripts\python`, `cp` instead of `Copy-Item`, and `npm` instead of `npm.cmd`.

### 1. Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements-dev.txt
Copy-Item .env.example .env
.\.venv\Scripts\python -c "import secrets; print(secrets.token_hex(32))"
```

Open `backend/.env` and change two values:

- `JWT_SECRET_KEY`: the text that the last command printed
- `DATABASE_URL`: replace `YOUR_POSTGRES_PASSWORD` with your PostgreSQL password

Create the database, run the migration, add demo data and start the API:

```powershell
.\.venv\Scripts\python -m scripts.create_db
.\.venv\Scripts\python -m alembic upgrade head
.\.venv\Scripts\python -m scripts.seed
.\.venv\Scripts\python -m uvicorn app.main:app --reload
```

The API runs at http://127.0.0.1:8000, with interactive documentation at
http://127.0.0.1:8000/docs.

### 2. Frontend

In a second terminal:

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

Open http://localhost:3000.

### 3. Log in

| Email | Password |
| --- | --- |
| `nadia@example.com` | `Demo12345!` |

`raka@`, `bagas@`, `sinta@` and `fajar@example.com` have the same password. It comes from
`SEED_USER_PASSWORD` in `backend/.env`.

## Configuration

| Variable | File | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | `backend/.env` | PostgreSQL connection |
| `JWT_SECRET_KEY` | `backend/.env` | Signs the tokens, at least 32 characters |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `backend/.env` | How long a login lasts, 480 by default |
| `APP_TIMEZONE` | `backend/.env` | Decides what "today" is, `Asia/Jakarta` by default |
| `SEED_USER_PASSWORD` | `backend/.env` | Password of the demo users |
| `API_URL` | `frontend/.env.local` | Address of the API, only needed when it is not `http://127.0.0.1:8000` |

## API documentation

The Postman files are in [`docs/postman`](docs/postman). Every request has example requests and
responses, for success and for common errors.

1. In Postman, choose **Import** and select both files.
2. Choose the environment **Moonlay Tasks (local)**.
3. Send **Auth / Log in**. The token is stored and used by the other requests.
4. Send **Users / List users** and **Tasks / Create task** before the requests for one task.
   They set the ids that those requests use. The Collection Runner does all of this in order.

All paths start with `/api/v1`. Everything except login needs `Authorization: Bearer <token>`.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/auth/login` | Log in and get a token |
| GET | `/auth/me` | Current user |
| GET | `/users` | Users for the assignee list |
| GET | `/tasks` | Tasks with search, filters, sorting and pages |
| POST | `/tasks` | Create a task |
| GET | `/tasks/{id}` | Read a task |
| PUT | `/tasks/{id}` | Edit a task |
| PATCH | `/tasks/{id}/status` | Change only the status |
| DELETE | `/tasks/{id}` | Delete a task |
| GET | `/dashboard/summary` | Counts, upcoming deadlines and recent tasks |

## Database

![Entity relationship diagram](docs/erd/erd.png)

A task has one assignee and one creator, both from `users`. The diagram is also available as
[PDF](docs/erd/erd.pdf) and as [DBML](docs/erd/schema.dbml) for dbdiagram.io.

To change the schema, edit the models and create a migration:

```powershell
.\.venv\Scripts\python -m alembic revision --autogenerate -m "describe the change"
.\.venv\Scripts\python -m alembic upgrade head
```

## Tests

```powershell
cd backend
.\.venv\Scripts\python -m pytest
```

The tests use a separate PostgreSQL database, `moonlay_tasks_test`, which is created
automatically. For the frontend, run `npm.cmd run lint`, `npm.cmd run typecheck` and
`npm.cmd run build` in `frontend`.

## Structure

```text
backend/
  app/api/        routes and shared dependencies
  app/core/       settings, security and the current date
  app/models/     database tables
  app/schemas/    request and response validation
  app/services/   queries and business rules
  alembic/        migrations
  scripts/        create the database and demo data
  tests/
frontend/src/
  app/            pages, and the two routes that talk to the backend
  components/     shared UI and layout
  features/       auth, dashboard, tasks and users
  lib/            API client, dates and helpers
  server/         code that runs only on the server
docs/             ERD, Postman and screenshots
```

## Decisions

- **The browser never sees the JWT.** The Next.js server keeps it in an `httpOnly` cookie and adds
  it to the requests it forwards to FastAPI. FastAPI checks it on every request.
- **Every logged-in user can manage every task.** The assignment does not ask for roles.
- **There is no sign-up page.** Users come from the seed script.
- **A deadline is a date without a time.** New tasks cannot have a deadline in the past, but an
  overdue task can still be edited. "Overdue" is calculated and not stored.
- **Logging out removes the cookie.** A token that was copied elsewhere stays valid until it
  expires, because the API does not keep a list of revoked tokens.

## Troubleshooting

| Problem | Solution |
| --- | --- |
| `password authentication failed` | The password in `DATABASE_URL` is wrong. Write special characters in URL form, for example `%40` for `@`. |
| `jwt_secret_key ... too_short` | Set `JWT_SECRET_KEY` in `backend/.env`. |
| "The server cannot be reached" in the app | Start the backend, or check `API_URL`. |
| `EBUSY` during `npm ci` on Windows | Stop the frontend with Ctrl+C, then try again. |
