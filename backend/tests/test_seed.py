from datetime import datetime, timezone

from app.auth import verify_password
from app.config import Settings
from app.models import Event, User
from app.seed import seed_database


def _test_settings() -> Settings:
    return Settings(
        database_url="sqlite:///./unused.db",
        jwt_secret_key="test-only-jwt-secret-key-at-least-32-bytes",
        admin_name="Seeded Admin",
        admin_email="seed-admin@example.com",
        admin_password="SeedAdminPassword123!",
    )


def test_seed_creates_admin_and_sample_events_across_categories(db_session):
    settings = _test_settings()
    seed_database(db_session, settings)

    admins = (
        db_session.query(User)
        .filter(User.email == "seed-admin@example.com")
        .all()
    )
    assert len(admins) == 1
    assert admins[0].is_admin is True
    assert admins[0].name == "Seeded Admin"
    assert verify_password("SeedAdminPassword123!", admins[0].hashed_password)

    events = db_session.query(Event).all()
    categories = {event.category for event in events}
    assert {"concert", "conference", "sports", "theatre"}.issubset(categories)

    now = datetime.now(timezone.utc)
    assert all(event.starts_at > now for event in events)


def test_seed_is_idempotent_when_run_multiple_times(db_session):
    settings = _test_settings()
    seed_database(db_session, settings)
    first_user_count = db_session.query(User).count()
    first_event_count = db_session.query(Event).count()

    seed_database(db_session, settings)
    second_user_count = db_session.query(User).count()
    second_event_count = db_session.query(Event).count()

    assert first_user_count == second_user_count == 1
    assert first_event_count == second_event_count >= 4
