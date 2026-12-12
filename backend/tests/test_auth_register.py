from app.models import User


def test_register_creates_non_admin_user_with_hashed_password(client, db_session):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Jane Doe",
            "email": "Jane@Example.com",
            "password": "StrongPassword123!",
        },
    )

    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Jane Doe"
    assert data["email"] == "jane@example.com"
    assert data["is_admin"] is False
    assert "password" not in data
    assert "hashed_password" not in data
    assert isinstance(data["id"], int)

    user = db_session.query(User).filter(User.email == "jane@example.com").one()
    assert user.hashed_password != "StrongPassword123!"
    assert user.is_admin is False


def test_register_cannot_escalate_to_admin(client, db_session):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Attacker",
            "email": "attacker@example.com",
            "password": "StrongPassword123!",
            "is_admin": True,
        },
    )

    assert response.status_code == 201
    assert response.json()["is_admin"] is False
    user = (
        db_session.query(User).filter(User.email == "attacker@example.com").one()
    )
    assert user.is_admin is False


def test_register_rejects_invalid_email(client):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Bad Email",
            "email": "not-an-email",
            "password": "StrongPassword123!",
        },
    )

    assert response.status_code == 422


def test_register_rejects_short_password(client):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Short Pass",
            "email": "short@example.com",
            "password": "abc",
        },
    )

    assert response.status_code == 422
    assert "8" in response.text or "password" in response.text.lower()


def test_register_rejects_duplicate_email_with_clear_error(client):
    payload = {
        "name": "First User",
        "email": "dup@example.com",
        "password": "StrongPassword123!",
    }
    first = client.post("/api/auth/register", json=payload)
    assert first.status_code == 201

    second = client.post(
        "/api/auth/register",
        json={
            "name": "Second User",
            "email": "DUP@example.com",
            "password": "AnotherPassword123!",
        },
    )
    assert second.status_code == 409
    assert "email" in second.json()["detail"].lower()
