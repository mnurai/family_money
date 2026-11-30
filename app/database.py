"""Database session for the API (D-4: PostgreSQL).

The connection string comes from the environment variable DATABASE_URL, for example
    postgresql+psycopg://fbt:secret@localhost:5432/fbt
There is no default: without DATABASE_URL the API refuses to start a session.
The schema is created only by the migrations in db/migrations, never by the application.

The engine is created on first use, so importing app.main (e.g. in tests) needs no database.
"""
import os
from typing import Iterator, Optional

from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import Session, sessionmaker

_engine: Optional[Engine] = None
_session_factory: Optional[sessionmaker] = None


def get_engine() -> Engine:
    global _engine, _session_factory
    if _engine is None:
        url = os.environ.get("DATABASE_URL", "").strip()
        if not url:
            raise RuntimeError(
                "Set the environment variable DATABASE_URL to the PostgreSQL connection string, "
                "e.g. postgresql+psycopg://user:password@localhost:5432/fbt"
            )
        _engine = create_engine(url, pool_pre_ping=True)
        _session_factory = sessionmaker(bind=_engine, autoflush=False, expire_on_commit=False)
    return _engine


def get_db() -> Iterator[Session]:
    """FastAPI dependency: one session per request, always closed."""
    get_engine()
    db = _session_factory()
    try:
        yield db
    finally:
        db.close()
