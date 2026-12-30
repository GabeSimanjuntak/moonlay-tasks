from collections.abc import Generator
from functools import lru_cache

from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings


def build_engine(database_url: str) -> Engine:
    return create_engine(
        database_url,
        pool_pre_ping=True,
        connect_args={"options": f"-c timezone={get_settings().app_timezone}"},
    )


@lru_cache
def get_session_factory() -> sessionmaker[Session]:
    return sessionmaker(build_engine(get_settings().database_url), expire_on_commit=False)


def get_db() -> Generator[Session, None, None]:
    with get_session_factory()() as session:
        yield session
