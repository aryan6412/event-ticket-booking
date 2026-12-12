import os
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
BACKEND_DIR = ROOT_DIR / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

# Default to Vercel's writable /tmp directory when DATABASE_URL is not provided.
os.environ.setdefault("DATABASE_URL", "sqlite:////tmp/event_booking.db")

from app.config import get_settings  # noqa: E402
from app.database import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Event, User  # noqa: E402
from app.seed import seed_database  # noqa: E402


def ensure_seeded() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        has_admin = db.query(User.id).filter(User.is_admin.is_(True)).first()
        has_event = db.query(Event.id).first()
        if has_admin is None or has_event is None:
            seed_database(db, get_settings())
    finally:
        db.close()


ensure_seeded()


@app.get("/api/health")
def api_health_check():
    ensure_seeded()
    return {"status": "ok"}
