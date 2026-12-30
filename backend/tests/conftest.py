"""Tests run on a real PostgreSQL database named <your database>_test.

The database is created when missing. Every test runs in a transaction that is
rolled back, so tests never see each other's data or touch the main database.
"""

from collections.abc import Callable, Generator, Iterator
from datetime import timedelta

import pytest
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session

from alembic import command
from app.core.clock import today
from app.core.config import BACKEND_DIR, get_settings
from app.core.security import create_access_token, hash_password
from app.db.session import build_engine, get_db
from app.main import app
from app.models import Task, TaskStatus, User
from scripts.create_db import create_database

PASSWORD = "correct-password"


@pytest.fixture(scope="session")
def engine() -> Iterator[Engine]:
    main_url = make_url(get_settings().database_url)
    test_url = main_url.set(database=f"{main_url.database}_test").render_as_string(
        hide_password=False
    )
    create_database(test_url)
    config = Config(BACKEND_DIR / "alembic.ini")
    config.attributes["database_url"] = test_url
    command.upgrade(config, "head")
    engine = build_engine(test_url)
    yield engine
    engine.dispose()


@pytest.fixture
def db(engine: Engine) -> Iterator[Session]:
    with engine.connect() as connection:
        transaction = connection.begin()
        with Session(
            connection, expire_on_commit=False, join_transaction_mode="create_savepoint"
        ) as session:
            yield session
        transaction.rollback()


@pytest.fixture
def client(db: Session) -> Iterator[TestClient]:
    """A client that is not logged in."""

    def override_get_db() -> Generator[Session, None, None]:
        yield db

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app, base_url="http://testserver/api/v1") as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture(scope="session")
def password_hash() -> str:
    return hash_password(PASSWORD)


@pytest.fixture
def nadia(db: Session, password_hash: str) -> User:
    user = User(name="Nadia Putri", email="nadia@example.com", password_hash=password_hash)
    db.add(user)
    db.commit()
    return user


@pytest.fixture
def bagas(db: Session, password_hash: str) -> User:
    user = User(name="Bagas Wicaksono", email="bagas@example.com", password_hash=password_hash)
    db.add(user)
    db.commit()
    return user


@pytest.fixture
def auth_client(client: TestClient, nadia: User) -> TestClient:
    """A client logged in as Nadia."""
    token, _ = create_access_token(nadia.id)
    client.headers["Authorization"] = f"Bearer {token}"
    return client


@pytest.fixture
def make_task(db: Session, nadia: User) -> Callable[..., Task]:
    def factory(
        title: str = "A task",
        *,
        status: TaskStatus = TaskStatus.TODO,
        due_in: int = 1,
        assignee: User | None = None,
        description: str = "",
    ) -> Task:
        task = Task(
            title=title,
            description=description,
            status=status,
            deadline=today() + timedelta(days=due_in),
            assignee=assignee or nadia,
            created_by=nadia,
        )
        db.add(task)
        db.commit()
        return task

    return factory
