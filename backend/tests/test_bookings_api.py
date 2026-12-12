from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest

from app.auth import create_access_token, hash_password
from app.models import Event, User


def _create_user(db_session, email: str, is_admin: bool = False) -> tuple[User, dict]:
    user = User(
        name=email.split("@")[0],
        email=email,
        hashed_password=hash_password("BookingPass123!"),
        is_admin=is_admin,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user, {"Authorization": f"Bearer {create_access_token(user.id)}"}


def _create_event(
    db_session,
    *,
    event_code: str = "BOOK-EVT-1",
    seats: int = 10,
    price: str = "49.50",
    days_offset: int = 7,
) -> Event:
    event = Event(
        event_code=event_code,
        name="Bookable Concert",
        venue="Main Stage",
        category="concert",
        starts_at=datetime.now(timezone.utc) + timedelta(days=days_offset),
        ticket_price=Decimal(price),
        seats_available=seats,
    )
    db_session.add(event)
    db_session.commit()
    db_session.refresh(event)
    return event


def test_book_requires_auth(client, db_session):
    event = _create_event(db_session)
    res = client.post(f"/api/events/{event.id}/book", json={"tickets": 1})
    assert res.status_code == 401


def test_book_happy_path_updates_seats_and_calculates_total_price(
    client, db_session
):
    user, headers = _create_user(db_session, "happy@example.com")
    event = _create_event(db_session, seats=10, price="49.50")

    res = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 3},
        headers=headers,
    )
    assert res.status_code == 201
    data = res.json()
    assert data["remaining_seats"] == 7
    assert data["booking"]["user_id"] == user.id
    assert data["booking"]["event_id"] == event.id
    assert data["booking"]["tickets"] == 3
    assert data["booking"]["total_price"] == "148.50"
    assert data["booking"]["status"] == "confirmed"

    db_session.refresh(event)
    assert event.seats_available == 7


@pytest.mark.parametrize("bad_tickets", [0, -2, 1.5, "two", True])
def test_book_rejects_invalid_ticket_counts_and_leaves_seats_unchanged(
    client, db_session, bad_tickets
):
    _user, headers = _create_user(db_session, "invalid-qty@example.com")
    event = _create_event(db_session, seats=10)

    res = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": bad_tickets},
        headers=headers,
    )
    assert res.status_code == 422

    db_session.refresh(event)
    assert event.seats_available == 10


def test_book_rejects_more_tickets_than_available_seats_unchanged(
    client, db_session
):
    _user, headers = _create_user(db_session, "oversell@example.com")
    event = _create_event(db_session, seats=4)

    res = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 5},
        headers=headers,
    )
    assert res.status_code == 409
    assert "seat" in res.json()["detail"].lower()

    db_session.refresh(event)
    assert event.seats_available == 4


def test_book_rejects_past_event_and_unknown_event(client, db_session):
    _user, headers = _create_user(db_session, "past-unk@example.com")
    past_event = _create_event(
        db_session, event_code="PAST-BK", seats=10, days_offset=-1
    )

    past_res = client.post(
        f"/api/events/{past_event.id}/book",
        json={"tickets": 1},
        headers=headers,
    )
    assert past_res.status_code == 400
    db_session.refresh(past_event)
    assert past_event.seats_available == 10

    unknown_res = client.post(
        "/api/events/999999/book",
        json={"tickets": 1},
        headers=headers,
    )
    assert unknown_res.status_code == 404


def test_book_exact_remaining_seats_then_next_booking_fails(
    client, db_session
):
    _user, headers = _create_user(db_session, "sellout@example.com")
    event = _create_event(db_session, event_code="SELLOUT", seats=2)

    first = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 2},
        headers=headers,
    )
    assert first.status_code == 201
    assert first.json()["remaining_seats"] == 0

    second = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 1},
        headers=headers,
    )
    assert second.status_code == 409

    db_session.refresh(event)
    assert event.seats_available == 0
