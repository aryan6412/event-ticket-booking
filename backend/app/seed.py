from datetime import datetime, timedelta, timezone
from decimal import Decimal

from sqlalchemy.orm import Session

from app.auth import hash_password
from app.config import Settings, get_settings
from app.database import Base, SessionLocal, engine
from app.models import Event, User


def _default_sample_events(now: datetime) -> list[dict]:
    return [
        {
            "event_code": "EVT-CONCERT-001",
            "name": "Midnight Echoes Tour",
            "venue": "National Stadium Arena",
            "category": "concert",
            "starts_at": now + timedelta(days=7),
            "ticket_price": Decimal("79.00"),
            "seats_available": 250,
        },
        {
            "event_code": "EVT-CONF-001",
            "name": "PyCon Builders Summit",
            "venue": "Metro Convention Center",
            "category": "conference",
            "starts_at": now + timedelta(days=14),
            "ticket_price": Decimal("149.50"),
            "seats_available": 180,
        },
        {
            "event_code": "EVT-SPORTS-001",
            "name": "City Derby Championship",
            "venue": "Olympic Grounds",
            "category": "sports",
            "starts_at": now + timedelta(days=21),
            "ticket_price": Decimal("45.00"),
            "seats_available": 500,
        },
        {
            "event_code": "EVT-THEATRE-001",
            "name": "The Glass Horizon",
            "venue": "Grand Playhouse",
            "category": "theatre",
            "starts_at": now + timedelta(days=28),
            "ticket_price": Decimal("62.50"),
            "seats_available": 120,
        },
    ]


def seed_database(db: Session, settings: Settings) -> dict[str, int]:
    admin_email = settings.admin_email.strip().lower()
    existing_admin = db.query(User).filter(User.email == admin_email).first()
    admins_created = 0
    if existing_admin is None:
        admin = User(
            name=settings.admin_name.strip(),
            email=admin_email,
            hashed_password=hash_password(settings.admin_password),
            is_admin=True,
        )
        db.add(admin)
        admins_created = 1

    now = datetime.now(timezone.utc)
    events_created = 0
    for item in _default_sample_events(now):
        existing_event = (
            db.query(Event)
            .filter(Event.event_code == item["event_code"])
            .first()
        )
        if existing_event is None:
            db.add(Event(**item))
            events_created += 1

    db.commit()
    return {"admins_created": admins_created, "events_created": events_created}


def main() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        summary = seed_database(db, get_settings())
        print(
            f"Seed complete: {summary['admins_created']} admin(s) created, "
            f"{summary['events_created']} event(s) created."
        )
    finally:
        db.close()


if __name__ == "__main__":
    main()
