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
- Ask an AI assistant about the tasks, in English or Indonesian ([how it works](#ai-assistant))

## Technology

| Part | Technology |
| --- | --- |
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4, components in the style of shadcn/ui |
| Backend | Python, FastAPI, SQLAlchemy 2, Alembic, JWT, Argon2 password hashing |
| Database | PostgreSQL |
| AI assistant | Gemini (`gemini-3.5-flash-lite`, with `gemini-3.8-flash` as backup) with the `google-genai` library |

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

## AI assistant

The assistant is optional. Without a key, the rest of the app works as usual.

### Run it

1. Create an API key at https://aistudio.google.com/apikey. The free tier is enough.
2. Put it in `backend/.env`: `GEMINI_API_KEY=your-key`
3. Restart the backend.
4. Log in, open **Assistant** in the menu and ask a question, for example:
   - Tampilkan semua task yang statusnya belum selesai.
   - Berapa jumlah task yang sudah selesai?
   - Tugas apa saja yang deadlinenya hari ini?
   - Siapa assignee dari task Add JWT login endpoint?

### How it works

The assistant uses **function calling**. Gemini does not know the tasks and does not write SQL. It
can only ask the backend to run one of two read-only functions:

| Function | Result |
| --- | --- |
| `find_tasks` | Tasks that match a status, text, assignee, deadline range or "overdue" |
| `count_tasks` | The exact number of matching tasks, also per status or per assignee |

```text
question ──> FastAPI ──> Gemini: which function, with which filters?
                 │
                 ├── checks the filters and queries PostgreSQL
                 │
                 └──> Gemini: here is the result, write the answer ──> answer
```

1. `POST /api/v1/chat` receives the question and the last messages of the conversation.
2. The backend sends them to Gemini with today's date and the name of the user. The first reply of
   Gemini must be a function call, so an answer always starts from the database.
3. The backend validates the filters, runs the query and returns the result to Gemini. Gemini can
   ask for more data up to two more times.
4. Gemini writes the answer. Task titles in it become links to the task.

The default model is `gemini-3.5-flash-lite`: choosing a filter and wording a result does not need a
larger model. When it is overloaded or has reached its limit, the question is sent to
`gemini-3.8-flash`.

The code is in `backend/app/services/chat.py` (conversation), `backend/app/services/chat_tools.py`
(functions) and `frontend/src/features/assistant` (chat panel).

### Limits

- The assistant can only read. It cannot create, change or delete tasks.
- A language model can still word something wrongly. The links make it easy to check an answer.
- The conversation is kept in the browser tab and not stored in the database.
- To answer, the backend sends the question, the names of users and the matching tasks to Google.
  Emails and passwords are not sent. On the free tier, Google may use this content to improve its
  products, so use the paid tier for confidential tasks
  ([Gemini pricing](https://aistudio.google.com/docs/pricing)).

## Configuration

| Variable | File | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | `backend/.env` | PostgreSQL connection |
| `JWT_SECRET_KEY` | `backend/.env` | Signs the tokens, at least 32 characters |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `backend/.env` | How long a login lasts, 480 by default |
| `APP_TIMEZONE` | `backend/.env` | Decides what "today" is, `Asia/Jakarta` by default |
| `SEED_USER_PASSWORD` | `backend/.env` | Password of the demo users |
| `GEMINI_API_KEY` | `backend/.env` | Optional, turns on the AI assistant |
| `GEMINI_MODEL` | `backend/.env` | Gemini model, `gemini-3.5-flash-lite` by default |
| `GEMINI_FALLBACK_MODEL` | `backend/.env` | Used when the first model is not available, `gemini-3.8-flash` by default |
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
| POST | `/chat` | Ask the AI assistant a question about tasks |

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
automatically. They do not need a Gemini key: a small local server takes the place of Gemini, while
the database queries are real. For the frontend, run `npm.cmd run lint`, `npm.cmd run typecheck` and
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
  features/       assistant, auth, dashboard, tasks and users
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
| "The assistant is not set up" | Set `GEMINI_API_KEY` in `backend/.env` and restart the backend. |
| "Gemini rejected the request" | Check `GEMINI_API_KEY` in `backend/.env`. |
| "Gemini is not available right now" | Google is overloaded, or there is no internet connection. Try again in a moment. |
| "The assistant has reached its usage limit" | Wait a minute. The free tier of Gemini allows a limited number of requests. |
| `EBUSY` during `npm ci` on Windows | Stop the frontend with Ctrl+C, then try again. |
