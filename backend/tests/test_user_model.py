import os

os.environ.setdefault("DATABASE_URL", "sqlite:///./test_placeholder.db")
os.environ.setdefault(
    "JWT_SECRET_KEY", "test-only-jwt-secret-key-at-least-32-bytes"
)
os.environ.setdefault("ADMIN_EMAIL", "admin@test.local")
os.environ.setdefault("ADMIN_PASSWORD", "AdminTestPass123!")

import pytest
from sqlalchemy import create_engine
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import sessionmaker

from app.auth import hash_password, verify_password
from app.database import Base
from app.models import User


@pytest.fixture()
def db_session(tmp_path):
    db_file = tmp_path / "test_users.db"
    engine = create_engine(
        f"sqlite:///{db_file}", connect_args={"check_same_thread": False}
    )
    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = sessionmaker(
        autocommit=False, autoflush=False, bind=engine
    )
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        engine.dispose()


def test_password_is_hashed_and_verified():
    raw_password = "SuperSecretPassword123!"
    hashed = hash_password(raw_password)

    assert hashed != raw_password
    assert hashed.startswith("$2")
    assert verify_password(raw_password, hashed) is True
    assert verify_password("WrongPassword123!", hashed) is False


def test_user_model_fields_and_default_not_admin(db_session):
    user = User(
        name="Alice",
        email="alice@example.com",
        hashed_password=hash_password("AlicePass123!"),
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    assert user.id is not None
    assert user.name == "Alice"
    assert user.email == "alice@example.com"
    assert user.hashed_password != "AlicePass123!"
    assert user.is_admin is False


def test_user_email_must_be_unique(db_session):
    user1 = User(
        name="Alice",
        email="duplicate@example.com",
        hashed_password=hash_password("Password123!"),
    )
    user2 = User(
        name="Bob",
        email="duplicate@example.com",
        hashed_password=hash_password("Password456!"),
    )
    db_session.add(user1)
    db_session.commit()

    db_session.add(user2)
    with pytest.raises(IntegrityError):
        db_session.commit()
