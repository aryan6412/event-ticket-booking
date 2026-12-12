from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest
from sqlalchemy.exc import IntegrityError

from app.models import Event


def test_event_model_persists_fields_and_utc_starts_at(db_session):
    ist = timezone(timedelta(hours=5, minutes=30))
    local_start = datetime(2027, 1, 15, 19, 30, tzinfo=ist)

    event = Event(
        event_code="EVT-001",
        name="Indie Rock Night",
        venue="Blue Note Arena",
        category="concert",
        starts_at=local_start,
        ticket_price=Decimal("49.99"),
        seats_available=250,
    )
    db_session.add(event)
    db_session.commit()
    db_session.refresh(event)

    assert event.id is not None
    assert event.event_code == "EVT-001"
    assert event.ticket_price == Decimal("49.99")
    assert event.seats_available == 250
    assert event.starts_at.tzinfo == timezone.utc
    assert event.starts_at == datetime(2027, 1, 15, 14, 0, tzinfo=timezone.utc)


def test_event_code_must_be_unique(db_session):
    starts_at = datetime(2027, 2, 1, 18, 0, tzinfo=timezone.utc)
    e1 = Event(
        event_code="EVT-DUP",
        name="First",
        venue="Hall A",
        category="conference",
        starts_at=starts_at,
        ticket_price=Decimal("10.00"),
        seats_available=10,
    )
    e2 = Event(
        event_code="EVT-DUP",
        name="Second",
        venue="Hall B",
        category="conference",
        starts_at=starts_at,
        ticket_price=Decimal("20.00"),
        seats_available=20,
    )
    db_session.add(e1)
    db_session.commit()

    db_session.add(e2)
    with pytest.raises(IntegrityError):
        db_session.commit()


def test_event_db_check_rejects_negative_seats(db_session):
    event = Event(
        event_code="EVT-NEG-SEATS",
        name="Bad Seats",
        venue="Hall",
        category="sports",
        starts_at=datetime(2027, 2, 1, 18, 0, tzinfo=timezone.utc),
        ticket_price=Decimal("15.00"),
        seats_available=-1,
    )
    db_session.add(event)
    with pytest.raises(IntegrityError):
        db_session.commit()


def test_event_db_check_rejects_negative_price(db_session):
    event = Event(
        event_code="EVT-NEG-PRICE",
        name="Bad Price",
        venue="Hall",
        category="theatre",
        starts_at=datetime(2027, 2, 1, 18, 0, tzinfo=timezone.utc),
        ticket_price=Decimal("-0.01"),
        seats_available=10,
    )
    db_session.add(event)
    with pytest.raises(IntegrityError):
        db_session.commit()
