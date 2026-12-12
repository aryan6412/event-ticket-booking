from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest
from sqlalchemy.exc import IntegrityError

from app.auth import hash_password
from app.models import Booking, Event, User


def _create_user_and_event(db_session):
    user = User(
        name="Booker",
        email="booker@example.com",
        hashed_password=hash_password("BookPass123!"),
        is_admin=False,
    )
    event = Event(
        event_code="BK-MOD-001",
        name="Theatre Night",
        venue="Playhouse",
        category="theatre",
        starts_at=datetime.now(timezone.utc) + timedelta(days=5),
        ticket_price=Decimal("42.50"),
        seats_available=50,
    )
    db_session.add_all([user, event])
    db_session.commit()
    db_session.refresh(user)
    db_session.refresh(event)
    return user, event


def test_booking_model_persists_fields_and_utc_booked_at(db_session):
    user, event = _create_user_and_event(db_session)
    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        tickets=3,
        total_price=event.ticket_price * 3,
    )
    db_session.add(booking)
    db_session.commit()
    db_session.refresh(booking)

    assert booking.id is not None
    assert booking.user_id == user.id
    assert booking.event_id == event.id
    assert booking.tickets == 3
    assert booking.total_price == Decimal("127.50")
    assert booking.status == "confirmed"
    assert booking.booked_at.tzinfo == timezone.utc


def test_booking_enforces_foreign_keys(db_session):
    user, _event = _create_user_and_event(db_session)
    bad_booking = Booking(
        user_id=user.id,
        event_id=999999,
        tickets=1,
        total_price=Decimal("42.50"),
    )
    db_session.add(bad_booking)
    with pytest.raises(IntegrityError):
        db_session.commit()


def test_booking_enforces_status_and_positive_tickets(db_session):
    user, event = _create_user_and_event(db_session)
    bad_status = Booking(
        user_id=user.id,
        event_id=event.id,
        tickets=1,
        total_price=Decimal("42.50"),
        status="pending",
    )
    db_session.add(bad_status)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()

    bad_tickets = Booking(
        user_id=user.id,
        event_id=event.id,
        tickets=0,
        total_price=Decimal("0.00"),
    )
    db_session.add(bad_tickets)
    with pytest.raises(IntegrityError):
        db_session.commit()
