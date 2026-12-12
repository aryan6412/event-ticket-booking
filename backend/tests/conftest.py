import os

os.environ.setdefault("DATABASE_URL", "sqlite:///./test_placeholder.db")
os.environ.setdefault(
    "JWT_SECRET_KEY", "test-only-jwt-secret-key-at-least-32-bytes"
)
os.environ.setdefault("ADMIN_NAME", "Test Admin")
os.environ.setdefault("ADMIN_EMAIL", "admin@test.local")
os.environ.setdefault("ADMIN_PASSWORD", "AdminTestPass123!")

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import sessionmaker

from app.database import Base, create_db_engine, get_db
from app.main import app


@pytest.fixture()
def db_session(tmp_path):
    db_file = tmp_path / "test_app.db"
    test_engine = create_db_engine(f"sqlite:///{db_file}")
    Base.metadata.create_all(bind=test_engine)
    TestingSessionLocal = sessionmaker(
        autocommit=False, autoflush=False, bind=test_engine
    )
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        test_engine.dispose()


@pytest.fixture()
def client(db_session):
    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
