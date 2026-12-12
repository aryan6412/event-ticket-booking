from datetime import datetime, timedelta, timezone

from app.auth import create_access_token, hash_password
from app.models import User


def _create_user_with_token(db_session, email: str, is_admin: bool) -> str:
    user = User(
        name="Admin" if is_admin else "User",
        email=email,
        hashed_password=hash_password("StrongPass123!"),
        is_admin=is_admin,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return create_access_token(user.id)


def _sample_event_payload(**overrides) -> dict:
    future = (datetime.now(timezone.utc) + timedelta(days=10)).isoformat()
    payload = {
        "event_code": "CONCERT-101",
        "name": "Symphony Live",
        "venue": "Grand Hall",
        "category": "concert",
        "starts_at": future,
        "ticket_price": "75.50",
        "seats_available": 120,
    }
    payload.update(overrides)
    return payload


def test_create_event_requires_auth(client):
    res = client.post("/api/events", json=_sample_event_payload())
    assert res.status_code == 401


def test_create_event_rejects_non_admin(client, db_session):
    token = _create_user_with_token(
        db_session, "regular@example.com", is_admin=False
    )
    res = client.post(
        "/api/events",
        json=_sample_event_payload(),
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 403


def test_create_event_succeeds_for_admin_and_normalizes_utc(client, db_session):
    token = _create_user_with_token(
        db_session, "admin@example.com", is_admin=True
    )
    payload = _sample_event_payload(
        starts_at="2027-05-10T20:00:00+05:30",
        ticket_price="50",
    )
    res = client.post(
        "/api/events",
        json=payload,
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 201
    data = res.json()
    assert data["event_code"] == "CONCERT-101"
    assert data["ticket_price"] == "50.00"
    assert data["seats_available"] == 120
    assert data["starts_at"].startswith("2027-05-10T14:30:00")


def test_create_event_rejects_duplicate_event_code(client, db_session):
    token = _create_user_with_token(
        db_session, "admin@example.com", is_admin=True
    )
    headers = {"Authorization": f"Bearer {token}"}

    first = client.post(
        "/api/events", json=_sample_event_payload(), headers=headers
    )
    assert first.status_code == 201

    second = client.post(
        "/api/events",
        json=_sample_event_payload(name="Another Event"),
        headers=headers,
    )
    assert second.status_code == 409
    assert "event_code" in second.json()["detail"].lower() or "event code" in second.json()["detail"].lower()


def test_create_event_validates_price_precision_and_non_negative_bounds(
    client, db_session
):
    token = _create_user_with_token(
        db_session, "admin@example.com", is_admin=True
    )
    headers = {"Authorization": f"Bearer {token}"}

    bad_precision = client.post(
        "/api/events",
        json=_sample_event_payload(event_code="E-PREC", ticket_price="12.345"),
        headers=headers,
    )
    assert bad_precision.status_code == 422

    neg_price = client.post(
        "/api/events",
        json=_sample_event_payload(event_code="E-NEG-P", ticket_price="-1.00"),
        headers=headers,
    )
    assert neg_price.status_code == 422

    neg_seats = client.post(
        "/api/events",
        json=_sample_event_payload(event_code="E-NEG-S", seats_available=-5),
        headers=headers,
    )
    assert neg_seats.status_code == 422
