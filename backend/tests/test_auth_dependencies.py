from datetime import timedelta

import jwt
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

from app.auth import (
    create_access_token,
    get_current_user,
    hash_password,
    require_admin,
)
from app.config import get_settings
from app.database import get_db
from app.models import User


def _build_probe_client(db_session) -> TestClient:
    probe_app = FastAPI()

    @probe_app.get("/protected")
    def protected_route(current_user: User = Depends(get_current_user)):
        return {"id": current_user.id, "is_admin": current_user.is_admin}

    @probe_app.get("/admin-only")
    def admin_route(admin_user: User = Depends(require_admin)):
        return {"id": admin_user.id, "is_admin": admin_user.is_admin}

    def override_get_db():
        yield db_session

    probe_app.dependency_overrides[get_db] = override_get_db
    return TestClient(probe_app)


def _create_user(db_session, email: str, is_admin: bool = False) -> User:
    user = User(
        name="Test User",
        email=email,
        hashed_password=hash_password("Password123!"),
        is_admin=is_admin,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


def test_protected_endpoint_rejects_missing_token(db_session):
    probe = _build_probe_client(db_session)
    res = probe.get("/protected")
    assert res.status_code == 401


def test_protected_endpoint_rejects_invalid_token(db_session):
    probe = _build_probe_client(db_session)
    res = probe.get(
        "/protected", headers={"Authorization": "Bearer not-a-valid-jwt"}
    )
    assert res.status_code == 401


def test_protected_endpoint_rejects_wrong_signature(db_session):
    user = _create_user(db_session, "sig@example.com")
    settings = get_settings()
    bad_token = jwt.encode(
        {"sub": str(user.id)},
        "completely-different-secret-key-not-matching",
        algorithm=settings.jwt_algorithm,
    )
    probe = _build_probe_client(db_session)
    res = probe.get(
        "/protected", headers={"Authorization": f"Bearer {bad_token}"}
    )
    assert res.status_code == 401


def test_protected_endpoint_rejects_expired_token(db_session):
    user = _create_user(db_session, "expired@example.com")
    expired_token = create_access_token(
        user.id, expires_delta=timedelta(minutes=-5)
    )
    probe = _build_probe_client(db_session)
    res = probe.get(
        "/protected", headers={"Authorization": f"Bearer {expired_token}"}
    )
    assert res.status_code == 401


def test_protected_endpoint_rejects_nonexistent_user_token(db_session):
    token = create_access_token(999999)
    probe = _build_probe_client(db_session)
    res = probe.get("/protected", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 401


def test_protected_endpoint_allows_valid_user(db_session):
    user = _create_user(db_session, "valid@example.com")
    token = create_access_token(user.id)
    probe = _build_probe_client(db_session)
    res = probe.get("/protected", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    assert res.json() == {"id": user.id, "is_admin": False}


def test_admin_endpoint_rejects_non_admin_with_403(db_session):
    user = _create_user(db_session, "regular@example.com", is_admin=False)
    token = create_access_token(user.id)
    probe = _build_probe_client(db_session)
    res = probe.get("/admin-only", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 403


def test_admin_endpoint_allows_admin_user(db_session):
    admin = _create_user(db_session, "admin@example.com", is_admin=True)
    token = create_access_token(admin.id)
    probe = _build_probe_client(db_session)
    res = probe.get("/admin-only", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    assert res.json() == {"id": admin.id, "is_admin": True}
