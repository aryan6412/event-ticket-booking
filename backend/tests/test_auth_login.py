import jwt

from app.config import get_settings


def test_login_returns_valid_jwt_for_valid_credentials(client):
    reg = client.post(
        "/api/auth/register",
        json={
            "name": "Login User",
            "email": "login@example.com",
            "password": "ValidPassword123!",
        },
    )
    assert reg.status_code == 201
    user_id = reg.json()["id"]

    res = client.post(
        "/api/auth/login",
        json={
            "email": "LOGIN@example.com",
            "password": "ValidPassword123!",
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["token_type"] == "bearer"
    assert isinstance(body["access_token"], str) and len(body["access_token"]) > 0

    settings = get_settings()
    payload = jwt.decode(
        body["access_token"],
        settings.jwt_secret_key,
        algorithms=[settings.jwt_algorithm],
    )
    assert payload["sub"] == str(user_id)
    assert "exp" in payload


def test_login_returns_identical_generic_error_for_wrong_email_and_wrong_password(
    client,
):
    client.post(
        "/api/auth/register",
        json={
            "name": "Real User",
            "email": "real@example.com",
            "password": "RealPassword123!",
        },
    )

    wrong_password = client.post(
        "/api/auth/login",
        json={"email": "real@example.com", "password": "WrongPassword123!"},
    )
    unknown_email = client.post(
        "/api/auth/login",
        json={"email": "missing@example.com", "password": "RealPassword123!"},
    )

    assert wrong_password.status_code == 401
    assert unknown_email.status_code == 401
    assert wrong_password.json()["detail"] == unknown_email.json()["detail"]
    assert "invalid" in wrong_password.json()["detail"].lower()
