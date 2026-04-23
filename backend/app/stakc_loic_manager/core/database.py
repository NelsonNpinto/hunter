from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker, declarative_base

from .config import settings

engine = create_engine(
    settings.database_url,
    pool_pre_ping=True,
    pool_size=10,
    max_overflow=20,
)

# Set search_path to public schema on every new connection
@event.listens_for(engine, "connect")
def set_search_path(dbapi_conn, conn_record):
    cursor = dbapi_conn.cursor()
    cursor.execute(f"SET search_path TO {settings.db_schema}")
    cursor.close()

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()
