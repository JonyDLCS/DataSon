import os

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker


def get_database_url() -> str:
    return os.getenv(
        "DATABASE_URL",
        "postgresql://atlas:atlas_dev@localhost:5432/sonora_atlas",
    )


def create_session_factory(url: str | None = None):
    engine = create_engine(url or get_database_url(), pool_pre_ping=True)
    return sessionmaker(bind=engine, expire_on_commit=False)


def get_session() -> Session:
    factory = create_session_factory()
    return factory()
