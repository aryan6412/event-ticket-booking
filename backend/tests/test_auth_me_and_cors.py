from app.auth import create_access_token, hash_password
from app.models import User


def test_me_requires_auth(client):
    res = client.get("/api/auth/me")
    assert res.status_code == 401


def test_me_returns_authenticated_user_profile(client, db_session):
    user = User(
        name="Profile User",
        email="profile@example.com",
        hashed_password=hash_password("ProfilePass123!"),
        is_admin=True,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    token = create_access_token(user.id)
    res = client.get(
        "/api/auth/me", headers={"Authorization": f"Bearer {token}"}
    )
    assert res.status_code == 200
    assert res.json() == {
        "id": user.id,
        "name": "Profile User",
        "email": "profile@example.com",
        "is_admin": True,
    }


def test_cors_preflight_allows_vite_dev_origin(client):
    res = client.options(
        "/api/events",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
            "Access-Control-Request-Headers": "Authorization,Content-Type",
        },
    )
    assert res.status_code == 200
    assert res.headers.get("access-control-allow-origin") == "http://localhost:5173"
