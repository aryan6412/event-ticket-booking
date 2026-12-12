from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest

from app.auth import create_access_token, hash_password
from app.models import Booking, Event, User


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


def test_list_events_requires_auth(client):
    res = client.get("/api/events")
    assert res.status_code == 401


def test_list_events_returns_upcoming_only_soonest_first(client, db_session):
    now = datetime.now(timezone.utc)
    past_event = Event(
        event_code="EVT-PAST",
        name="Past Show",
        venue="Old Hall",
        category="concert",
        starts_at=now - timedelta(hours=2),
        ticket_price=Decimal("20.00"),
        seats_available=10,
    )
    later_event = Event(
        event_code="EVT-LATER",
        name="Later Conference",
        venue="Convention Center",
        category="conference",
        starts_at=now + timedelta(days=15),
        ticket_price=Decimal("150.00"),
        seats_available=300,
    )
    sooner_event = Event(
        event_code="EVT-SOONER",
        name="Sooner Match",
        venue="City Stadium",
        category="sports",
        starts_at=now + timedelta(days=2),
        ticket_price=Decimal("40.00"),
        seats_available=500,
    )
    db_session.add_all([past_event, later_event, sooner_event])
    db_session.commit()

    token = _create_user_with_token(
        db_session, "viewer@example.com", is_admin=False
    )
    res = client.get(
        "/api/events", headers={"Authorization": f"Bearer {token}"}
    )

    assert res.status_code == 200
    codes = [item["event_code"] for item in res.json()]
    assert codes == ["EVT-SOONER", "EVT-LATER"]


def test_update_event_requires_admin(client, db_session):
    no_auth = client.put("/api/events/1", json=_sample_event_payload())
    assert no_auth.status_code == 401

    user_token = _create_user_with_token(
        db_session, "nonadmin-upd@example.com", is_admin=False
    )
    non_admin = client.put(
        "/api/events/1",
        json=_sample_event_payload(),
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert non_admin.status_code == 403


def test_update_event_succeeds_and_allows_same_event_code(client, db_session):
    admin_token = _create_user_with_token(
        db_session, "admin-upd@example.com", is_admin=True
    )
    headers = {"Authorization": f"Bearer {admin_token}"}
    created = client.post(
        "/api/events", json=_sample_event_payload(), headers=headers
    ).json()

    updated_payload = _sample_event_payload(
        name="Updated Symphony",
        venue="Royal Arena",
        ticket_price="99.95",
        seats_available=80,
    )
    res = client.put(
        f"/api/events/{created['id']}", json=updated_payload, headers=headers
    )
    assert res.status_code == 200
    body = res.json()
    assert body["id"] == created["id"]
    assert body["event_code"] == "CONCERT-101"
    assert body["name"] == "Updated Symphony"
    assert body["venue"] == "Royal Arena"
    assert body["ticket_price"] == "99.95"
    assert body["seats_available"] == 80


def test_update_event_rejects_duplicate_event_code(client, db_session):
    admin_token = _create_user_with_token(
        db_session, "admin-dup-upd@example.com", is_admin=True
    )
    headers = {"Authorization": f"Bearer {admin_token}"}
    first = client.post(
        "/api/events",
        json=_sample_event_payload(event_code="EVT-ONE"),
        headers=headers,
    ).json()
    client.post(
        "/api/events",
        json=_sample_event_payload(event_code="EVT-TWO"),
        headers=headers,
    )

    res = client.put(
        f"/api/events/{first['id']}",
        json=_sample_event_payload(event_code="EVT-TWO"),
        headers=headers,
    )
    assert res.status_code == 409
    assert "event code" in res.json()["detail"].lower()


def test_update_event_unknown_id_returns_404(client, db_session):
    admin_token = _create_user_with_token(
        db_session, "admin-404-upd@example.com", is_admin=True
    )
    res = client.put(
        "/api/events/999999",
        json=_sample_event_payload(),
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert res.status_code == 404


def test_delete_event_requires_admin(client, db_session):
    no_auth = client.delete("/api/events/1")
    assert no_auth.status_code == 401

    user_token = _create_user_with_token(
        db_session, "nonadmin-del@example.com", is_admin=False
    )
    non_admin = client.delete(
        "/api/events/1",
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert non_admin.status_code == 403


def test_delete_event_succeeds_for_admin(client, db_session):
    admin_token = _create_user_with_token(
        db_session, "admin-del@example.com", is_admin=True
    )
    headers = {"Authorization": f"Bearer {admin_token}"}
    created = client.post(
        "/api/events", json=_sample_event_payload(), headers=headers
    ).json()

    res = client.delete(f"/api/events/{created['id']}", headers=headers)
    assert res.status_code == 204

    listed = client.get("/api/events", headers=headers).json()
    assert listed == []


def test_delete_event_unknown_id_returns_404(client, db_session):
    admin_token = _create_user_with_token(
        db_session, "admin-404-del@example.com", is_admin=True
    )
    res = client.delete(
        "/api/events/999999",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert res.status_code == 404
    assert res.json()["detail"] == "Event not found"


def test_add_seats_requires_admin(client, db_session):
    no_auth = client.post("/api/events/1/add-seats", json={"seats": 10})
    assert no_auth.status_code == 401

    user_token = _create_user_with_token(
        db_session, "nonadmin-seats@example.com", is_admin=False
    )
    non_admin = client.post(
        "/api/events/1/add-seats",
        json={"seats": 10},
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert non_admin.status_code == 403


def test_add_seats_succeeds_for_admin_and_returns_updated_event(
    client, db_session
):
    admin_token = _create_user_with_token(
        db_session, "admin-seats@example.com", is_admin=True
    )
    headers = {"Authorization": f"Bearer {admin_token}"}
    created = client.post(
        "/api/events",
        json=_sample_event_payload(seats_available=25),
        headers=headers,
    ).json()

    res = client.post(
        f"/api/events/{created['id']}/add-seats",
        json={"seats": 50},
        headers=headers,
    )
    assert res.status_code == 200
    body = res.json()
    assert body["id"] == created["id"]
    assert body["seats_available"] == 75


@pytest.mark.parametrize("bad_seats", [0, -10, 2.5, "five", True])
def test_add_seats_rejects_invalid_seat_counts(
    client, db_session, bad_seats
):
    admin_token = _create_user_with_token(
        db_session, "admin-bad-seats@example.com", is_admin=True
    )
    headers = {"Authorization": f"Bearer {admin_token}"}
    created = client.post(
        "/api/events",
        json=_sample_event_payload(seats_available=25),
        headers=headers,
    ).json()

    res = client.post(
        f"/api/events/{created['id']}/add-seats",
        json={"seats": bad_seats},
        headers=headers,
    )
    assert res.status_code == 422


def test_add_seats_unknown_event_returns_404(client, db_session):
    admin_token = _create_user_with_token(
        db_session, "admin-404-seats@example.com", is_admin=True
    )
    res = client.post(
        "/api/events/999999/add-seats",
        json={"seats": 10},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert res.status_code == 404


def test_delete_event_blocked_when_event_has_bookings(client, db_session):
    admin_token = _create_user_with_token(
        db_session, "admin-del-guard@example.com", is_admin=True
    )
    headers = {"Authorization": f"Bearer {admin_token}"}
    created = client.post(
        "/api/events", json=_sample_event_payload(), headers=headers
    ).json()

    user = User(
        name="Booker",
        email="booker-guard@example.com",
        hashed_password=hash_password("Pass12345!"),
        is_admin=False,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    booking = Booking(
        user_id=user.id,
        event_id=created["id"],
        tickets=1,
        total_price=Decimal("75.50"),
        status="confirmed",
    )
    db_session.add(booking)
    db_session.commit()

    res = client.delete(f"/api/events/{created['id']}", headers=headers)
    assert res.status_code == 409
    assert "booking" in res.json()["detail"].lower()

    remaining = db_session.query(Event).filter(Event.id == created["id"]).first()
    assert remaining is not None
