# Moonlay Tasks

A task management app: create tasks, assign them to someone, set a deadline and follow their
status in a table or on a board. An AI assistant answers questions about the tasks.

Built for the Fullstack Developer Intern technical test of PT Moonlay Technologies.

![Dashboard with task counts, upcoming deadlines and recent tasks](docs/screenshots/dashboard.png)

**Contents:** [Features](#features) · [Run the project](#run-the-project) ·
[AI assistant](#ai-assistant) · [API](#api-documentation) · [Database](#database) ·
[Tests](#tests) · [Code structure](#code-structure) · [Decisions](#decisions) ·
[Troubleshooting](#troubleshooting)

## Where to find what

| Deliverable | Location |
| --- | --- |
| Frontend (Next.js) | [`frontend`](frontend) |
| Backend (Python, FastAPI) | [`backend`](backend) |
| Postman collection and environment | [`docs/postman`](docs/postman) |
| ERD | [PNG](docs/erd/erd.png), [PDF](docs/erd/erd.pdf), [DBML](docs/erd/schema.dbml) |
| How the chatbot works and how to run it | [AI assistant](#ai-assistant) |

## Features

- Log in and log out (JWT)
- Create, view, edit and delete tasks
- Change a status from the table, in the task details, or by dragging a card on the board
- Choose the assignee from a list of users that comes from the API
- Search, filter, sort and page through tasks
- Dashboard with task counts, upcoming deadlines and recent tasks
- AI assistant that answers questions about tasks in English or Indonesian

![Board with the columns Todo, In progress and Done](docs/screenshots/board.png)

| Part | Technology |
| --- | --- |
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4, shadcn/ui style components |
| Backend | Python, FastAPI, SQLAlchemy 2, Alembic, JWT |
| Database | PostgreSQL |
| AI assistant | Google Gemini with the `google-genai` library |

## Run the project

**You need:** Python 3.11+, Node.js 20.9+, PostgreSQL 16+ (running) and Git.

The commands are for Windows PowerShell. On macOS or Linux, replace
`.\.venv\Scripts\python` with `.venv/bin/python`, `Copy-Item` with `cp`, `notepad` with your
editor, and `npm.cmd` with `npm`.

### 1. Get the code and install the backend

```powershell
git clone https://github.com/GabeSimanjuntak/moonlay-tasks.git
cd moonlay-tasks\backend
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements-dev.txt
```

### 2. Fill in the settings

```powershell
Copy-Item .env.example .env
.\.venv\Scripts\python -c "import secrets; print(secrets.token_hex(32))"
notepad .env
```

Change these values in `backend/.env` and save the file:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Replace `YOUR_POSTGRES_PASSWORD` with your PostgreSQL password |
| `JWT_SECRET_KEY` | The text that the second command printed |
| `GEMINI_API_KEY` | Optional, only for the [AI assistant](#ai-assistant) |

### 3. Create the database and start the API

```powershell
.\.venv\Scripts\python -m scripts.create_db
.\.venv\Scripts\python -m alembic upgrade head
.\.venv\Scripts\python -m scripts.seed
.\.venv\Scripts\python -m uvicorn app.main:app --reload
```

These commands create the database, create the tables, add demo data and start the API at
http://127.0.0.1:8000. Leave this terminal open.

### 4. Start the frontend

Open a second terminal in the `moonlay-tasks` folder:

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

### 5. Log in

Open http://localhost:3000 and use this demo account:

| Email | Password |
| --- | --- |
| `nadia@example.com` | `Demo12345!` |

The other demo users are `raka@`, `bagas@`, `sinta@` and `fajar@example.com`, with the same
password.

<details>
<summary>All settings</summary>

| Variable | File | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | `backend/.env` | PostgreSQL connection |
| `JWT_SECRET_KEY` | `backend/.env` | Signs the tokens, at least 32 characters |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `backend/.env` | How long a login lasts, 480 by default |
| `APP_TIMEZONE` | `backend/.env` | Decides what "today" is, `Asia/Jakarta` by default |
| `SEED_USER_PASSWORD` | `backend/.env` | Password of the demo users |
| `GEMINI_API_KEY` | `backend/.env` | Turns on the AI assistant |
| `GEMINI_MODEL` | `backend/.env` | `gemini-3.5-flash-lite` by default |
| `GEMINI_FALLBACK_MODEL` | `backend/.env` | Backup model, `gemini-3.8-flash` by default |
| `API_URL` | `frontend/.env.local` | Only needed when the API is not at `http://127.0.0.1:8000` |

</details>

## AI assistant

![The assistant lists the seven tasks that are not done](docs/screenshots/assistant.png)

### How to run it

The assistant needs a Gemini API key. Without a key, the rest of the app works as usual.

1. Create a key at https://aistudio.google.com/apikey. The free tier is enough.
2. Put it in `backend/.env`: `GEMINI_API_KEY=your-key`
3. Stop the backend with Ctrl+C and start it again.
4. Log in, choose **Assistant** in the menu and ask a question, for example:
   - Tampilkan semua task yang statusnya belum selesai.
   - Berapa jumlah task yang sudah selesai?
   - Tugas apa saja yang deadlinenya hari ini?
   - Siapa assignee dari task Add JWT login endpoint?

### Library and model

| | |
| --- | --- |
| Library | `google-genai`, the official Python library for Gemini |
| Model | `gemini-3.5-flash-lite` |
| Backup model | `gemini-3.8-flash`, used when the first one is overloaded or has reached its limit |

### How it works

The answers come from the database and not from what the model knows. This uses **function
calling**: Gemini cannot reach the database and does not write SQL. It can only ask the backend to
run one of two functions, and both can only read.

| Function | Result |
| --- | --- |
| `find_tasks` | Tasks that match a status, text, assignee or deadline |
| `count_tasks` | The number of matching tasks, in total, per status or per assignee |

```mermaid
sequenceDiagram
    actor User
    participant API as FastAPI
    participant Gemini
    participant DB as PostgreSQL
    User->>API: How many tasks are done?
    API->>Gemini: Question and list of functions
    Gemini->>API: Run count_tasks with status done
    API->>DB: Check the filters, run the query
    DB->>API: 3
    API->>Gemini: Result: 3
    Gemini->>API: 3 tasks are done.
    API->>User: 3 tasks are done.
```

The first reply of Gemini must be a function call, so every answer starts from the database. The
code is in [`chat.py`](backend/app/services/chat.py) (the conversation) and
[`chat_tools.py`](backend/app/services/chat_tools.py) (the two functions).

### Good to know

- The assistant cannot create, change or delete tasks.
- A language model can still make mistakes. Task titles in an answer are links, so it is easy to
  check.
- The question, the names of users and the matching tasks are sent to Google. Emails and passwords
  are not. On the [free tier](https://aistudio.google.com/docs/pricing), Google may use this content
  to improve its products, so do not use it for confidential tasks.

## API documentation

The Postman collection has every endpoint, with example requests and responses for success and for
common errors.

1. Start the backend.
2. In Postman, choose **Import** and select both files in [`docs/postman`](docs/postman).
3. Choose the environment **Moonlay Tasks (local)** at the top right.
4. Send **Auth / Log in** first. The token is saved and used by all other requests.
5. Send **List users** and **Create task** before the requests for a single task, or run the whole
   collection in order with the Collection Runner.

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
| POST | `/chat` | Ask the AI assistant a question |

FastAPI also has interactive documentation at http://127.0.0.1:8000/docs.

## Database

![Entity relationship diagram](docs/erd/erd.png)

There are two tables. Every task has one assignee and one creator, and both refer to `users`. One
user can have many tasks. The tables are created by the migration in
[`backend/alembic/versions`](backend/alembic/versions).

## Tests

```powershell
cd backend
.\.venv\Scripts\python -m pytest
```

The tests run on a separate PostgreSQL database, `moonlay_tasks_test`, which is created
automatically. They do not need a Gemini key, because a small local server takes the place of
Gemini.

To check the frontend, run `npm.cmd run lint`, `npm.cmd run typecheck` and `npm.cmd run build` in
the `frontend` folder.

## Code structure

```text
backend/
  app/api/        endpoints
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
  features/       assistant, auth, dashboard, tasks and users
  lib/            API client, dates and helpers
  server/         code that runs only on the server
docs/             ERD, Postman and screenshots
```

## Decisions

- **JavaScript in the browser cannot read the JWT.** The Next.js server keeps it in an `httpOnly`
  cookie and adds it to the requests that it forwards to FastAPI.
- **Every logged-in user can manage every task**, because the assignment does not ask for roles.
- **There is no sign-up page.** The demo users come from the seed script.
- **A deadline is a date without a time.** A new task cannot have a deadline in the past, but an
  overdue task can still be edited.
- **Logging out removes the cookie.** A token that was copied elsewhere stays valid until it
  expires, because the API does not keep a list of revoked tokens.

## Troubleshooting

| Problem | Solution |
| --- | --- |
| `password authentication failed` | The password in `DATABASE_URL` is wrong. Write special characters in URL form, for example `%40` for `@`. |
| `jwt_secret_key ... too_short` | Set `JWT_SECRET_KEY` in `backend/.env`. |
| `EBUSY` during `npm ci` | Stop the frontend with Ctrl+C, then try again. |
| "The server cannot be reached" | Start the backend. |
| "The assistant is not set up" | Set `GEMINI_API_KEY` in `backend/.env` and restart the backend. |
| "Gemini rejected the request" | Check the key in `GEMINI_API_KEY`. |
| "Gemini is not available right now" | Google is overloaded or there is no internet connection. Try again in a moment. |
| "The assistant has reached its usage limit" | Wait a minute. The free tier allows a limited number of requests. |
