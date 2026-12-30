"""Create the database named in DATABASE_URL if it does not exist yet."""

from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url

from app.core.config import get_settings


def create_database(database_url: str) -> bool:
    """Return True when the database was created, False when it already existed."""
    url = make_url(database_url)
    engine = create_engine(url.set(database="postgres"), isolation_level="AUTOCOMMIT")
    try:
        with engine.connect() as connection:
            exists = connection.scalar(
                text("SELECT 1 FROM pg_database WHERE datname = :name"), {"name": url.database}
            )
            if exists:
                return False
            name = engine.dialect.identifier_preparer.quote(url.database)
            connection.execute(text(f"CREATE DATABASE {name}"))
            return True
    finally:
        engine.dispose()


if __name__ == "__main__":
    database_url = get_settings().database_url
    name = make_url(database_url).database
    created = create_database(database_url)
    print(f"Database '{name}' {'created' if created else 'already exists'}.")
