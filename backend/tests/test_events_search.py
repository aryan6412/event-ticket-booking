from datetime import datetime, timedelta, timezone
from decimal import Decimal

from app.auth import create_access_token, hash_password
from app.models import Event, User


def _auth_headers(db_session, email: str = "searcher@example.com") -> dict:
    user = User(
        name="Searcher",
        email=email,
        hashed_password=hash_password("SearchPass123!"),
        is_admin=False,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return {"Authorization": f"Bearer {create_access_token(user.id)}"}


def _seed_search_events(db_session):
    now = datetime.now(timezone.utc)
    events = [
        Event(
            event_code="SRC-PAST",
            name="Jazz Retrospective",
            venue="Blue Note",
            category="concert",
            starts_at=now - timedelta(days=2),
            ticket_price=Decimal("40.00"),
            seats_available=50,
        ),
        Event(
            event_code="SRC-JAZZ",
            name="Midnight Jazz Gala",
            venue="Grand Symphony Hall",
            category="concert",
            starts_at=now + timedelta(days=5),
            ticket_price=Decimal("80.00"),
            seats_available=100,
        ),
        Event(
            event_code="SRC-TECH",
            name="Cloud Native Summit",
            venue="Grand Metro Arena",
            category="conference",
            starts_at=now + timedelta(days=12),
            ticket_price=Decimal("150.00"),
            seats_available=200,
        ),
        Event(
            event_code="SRC-SPORT",
            name="Championship Finals",
            venue="National Stadium",
            category="sports",
            starts_at=now + timedelta(days=20),
            ticket_price=Decimal("45.00"),
            seats_available=300,
        ),
    ]
    db_session.add_all(events)
    db_session.commit()
    return now


def test_search_requires_auth(client):
    res = client.get("/api/events/search")
    assert res.status_code == 401


def test_search_no_filters_matches_upcoming_soonest_first(client, db_session):
    _seed_search_events(db_session)
    headers = _auth_headers(db_session)

    res = client.get("/api/events/search", headers=headers)
    assert res.status_code == 200
    assert [e["event_code"] for e in res.json()] == [
        "SRC-JAZZ",
        "SRC-TECH",
        "SRC-SPORT",
    ]


def test_search_by_q_matches_name_or_venue_case_insensitive(
    client, db_session
):
    _seed_search_events(db_session)
    headers = _auth_headers(db_session)

    by_name = client.get("/api/events/search?q=jazz", headers=headers)
    assert by_name.status_code == 200
    assert [e["event_code"] for e in by_name.json()] == ["SRC-JAZZ"]

    by_venue = client.get("/api/events/search?q=GRAND", headers=headers)
    assert by_venue.status_code == 200
    assert [e["event_code"] for e in by_venue.json()] == [
        "SRC-JAZZ",
        "SRC-TECH",
    ]


def test_search_by_category_date_range_price_range_and_combined(
    client, db_session
):
    now = _seed_search_events(db_session)
    headers = _auth_headers(db_session)

    cat = client.get("/api/events/search?category=conference", headers=headers)
    assert cat.status_code == 200
    assert [e["event_code"] for e in cat.json()] == ["SRC-TECH"]

    d_from = (now + timedelta(days=10)).date().isoformat()
    d_to = (now + timedelta(days=25)).date().isoformat()
    by_date = client.get(
        f"/api/events/search?date_from={d_from}&date_to={d_to}",
        headers=headers,
    )
    assert by_date.status_code == 200
    assert [e["event_code"] for e in by_date.json()] == [
        "SRC-TECH",
        "SRC-SPORT",
    ]

    by_price = client.get(
        "/api/events/search?min_price=45&max_price=100", headers=headers
    )
    assert by_price.status_code == 200
    assert [e["event_code"] for e in by_price.json()] == [
        "SRC-JAZZ",
        "SRC-SPORT",
    ]

    combined = client.get(
        f"/api/events/search?q=grand&category=concert&min_price=50&max_price=90&date_to={d_to}",
        headers=headers,
    )
    assert combined.status_code == 200
    assert [e["event_code"] for e in combined.json()] == ["SRC-JAZZ"]


def test_search_rejects_invalid_ranges_and_negative_prices(client, db_session):
    headers = _auth_headers(db_session)

    bad_dates = client.get(
        "/api/events/search?date_from=2027-05-10&date_to=2027-05-01",
        headers=headers,
    )
    assert bad_dates.status_code == 422

    bad_prices = client.get(
        "/api/events/search?min_price=100&max_price=50", headers=headers
    )
    assert bad_prices.status_code == 422

    neg_min = client.get("/api/events/search?min_price=-1", headers=headers)
    assert neg_min.status_code == 422

    neg_max = client.get("/api/events/search?max_price=-5", headers=headers)
    assert neg_max.status_code == 422
