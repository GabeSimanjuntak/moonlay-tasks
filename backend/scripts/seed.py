"""Create demo users and tasks. Safe to run more than once."""

from datetime import timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.clock import today
from app.core.config import get_settings
from app.core.security import hash_password
from app.db.session import get_session_factory
from app.models import Task, TaskStatus, User

USERS = [
    ("Raka Pratama", "raka@example.com"),
    ("Nadia Putri", "nadia@example.com"),
    ("Bagas Wicaksono", "bagas@example.com"),
    ("Sinta Maharani", "sinta@example.com"),
    ("Fajar Nugroho", "fajar@example.com"),
]

TODO, IN_PROGRESS, DONE = TaskStatus.TODO, TaskStatus.IN_PROGRESS, TaskStatus.DONE

# Title, description, status, deadline in days from today, assignee's first name.
TASKS = [
    (
        "Design schema for users and tasks",
        "Two tables, with the assignee linked to a user.",
        DONE,
        -8,
        "raka",
    ),
    ("Set up Alembic migrations", "The first migration creates both tables.", DONE, -7, "fajar"),
    ("Seed five demo users", "Demo accounts for reviewers.", DONE, -2, "fajar"),
    (
        "Fix login redirect on refresh",
        "Refreshing a page sends a signed-in user back to login.",
        TODO,
        -1,
        "bagas",
    ),
    (
        "Add JWT login endpoint",
        "Return an access token when email and password match.",
        IN_PROGRESS,
        0,
        "nadia",
    ),
    (
        "Build task table with filters",
        "Search, status filter, assignee filter and sorting.",
        IN_PROGRESS,
        1,
        "bagas",
    ),
    ("Export ERD to PDF", "Export the final diagram from dbdiagram.io.", TODO, 1, "sinta"),
    (
        "Write Postman examples for tasks",
        "One saved request and response for each endpoint.",
        TODO,
        5,
        "raka",
    ),
    (
        "Validate deadline on task form",
        "Show the message next to the field before sending.",
        IN_PROGRESS,
        6,
        "nadia",
    ),
    (
        "Review empty and error states",
        "Check every list with no data and with a failed request.",
        TODO,
        7,
        "sinta",
    ),
]


def seed_users(session: Session, password: str) -> int:
    existing = set(session.scalars(select(User.email)))
    new_users = [
        User(name=name, email=email, password_hash=hash_password(password))
        for name, email in USERS
        if email not in existing
    ]
    session.add_all(new_users)
    session.flush()
    return len(new_users)


def seed_tasks(session: Session) -> int:
    if session.scalar(select(func.count()).select_from(Task)):
        return 0
    emails = [email for _, email in USERS]
    users = {
        user.email.split("@")[0]: user
        for user in session.scalars(select(User).where(User.email.in_(emails)))
    }
    for title, description, status, days, assignee in TASKS:
        session.add(
            Task(
                title=title,
                description=description,
                status=status,
                deadline=today() + timedelta(days=days),
                assignee=users[assignee],
                created_by=users["raka"],
            )
        )
        session.flush()
    return len(TASKS)


def main() -> None:
    password = get_settings().seed_user_password
    if password is None or not password.get_secret_value():
        raise SystemExit("Set SEED_USER_PASSWORD in .env first.")
    with get_session_factory().begin() as session:
        user_count = seed_users(session, password.get_secret_value())
        task_count = seed_tasks(session)
    print(f"Added {user_count} users and {task_count} tasks.")


if __name__ == "__main__":
    main()
