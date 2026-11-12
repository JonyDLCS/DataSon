from flask_caching import Cache
from sqlalchemy import create_engine
from sqlalchemy.orm import scoped_session, sessionmaker

from sonora_api.config import Config

cache = Cache()
engine = create_engine(Config.SQLALCHEMY_DATABASE_URI, pool_pre_ping=True)
SessionLocal = scoped_session(sessionmaker(bind=engine, expire_on_commit=False))
