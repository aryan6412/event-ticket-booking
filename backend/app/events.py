from datetime import date, datetime, time, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, or_, update
from sqlalchemy.orm import Session

from app.auth import get_current_user, require_admin
from app.database import get_db
from app.models import Booking, Event, User
from app.schemas import AddSeatsRequest, EventCreate, EventResponse, EventUpdate

router = APIRouter(prefix="/api/events", tags=["events"])


def _ensure_unique_event_code(
    db: Session, event_code: str, exclude_id: int | None = None
) -> None:
    query = db.query(Event).filter(Event.event_code == event_code)
    if exclude_id is not None:
        query = query.filter(Event.id != exclude_id)
    if query.first() is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Event code '{event_code}' already exists",
        )


def _get_event_or_404(db: Session, event_id: int) -> Event:
    event = db.query(Event).filter(Event.id == event_id).first()
    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found",
        )
    return event


def _parse_filter_datetime(raw: str, *, end_of_day: bool) -> datetime:
    value = raw.strip()
    try:
        if "T" not in value and " " not in value and ":" not in value:
            parsed_date = date.fromisoformat(value)
            boundary = time.max if end_of_day else time.min
            return datetime.combine(parsed_date, boundary, tzinfo=timezone.utc)
        parsed_dt = datetime.fromisoformat(value)
        if parsed_dt.tzinfo is None:
            return parsed_dt.replace(tzinfo=timezone.utc)
        return parsed_dt.astimezone(timezone.utc)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"Invalid date/datetime format: '{raw}'",
        ) from exc


@router.get("", response_model=list[EventResponse])
def list_upcoming_events(
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    now_utc = datetime.now(timezone.utc)
    return (
        db.query(Event)
        .filter(Event.starts_at > now_utc)
        .order_by(Event.starts_at.asc())
        .all()
    )


@router.get("/search", response_model=list[EventResponse])
def search_upcoming_events(
    q: str | None = None,
    category: str | None = None,
    date_from: str | None = None,
    date_to: str | None = None,
    min_price: Decimal | None = None,
    max_price: Decimal | None = None,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if (min_price is not None and min_price < 0) or (
        max_price is not None and max_price < 0
    ):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Price filters cannot be negative",
        )
    if (
        min_price is not None
        and max_price is not None
        and min_price > max_price
    ):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="min_price cannot be greater than max_price",
        )

    dt_from = (
        _parse_filter_datetime(date_from, end_of_day=False)
        if date_from is not None and date_from.strip()
        else None
    )
    dt_to = (
        _parse_filter_datetime(date_to, end_of_day=True)
        if date_to is not None and date_to.strip()
        else None
    )
    if dt_from is not None and dt_to is not None and dt_from > dt_to:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="date_from cannot be after date_to",
        )

    now_utc = datetime.now(timezone.utc)
    query = db.query(Event).filter(Event.starts_at > now_utc)

    if q is not None and q.strip():
        pattern = f"%{q.strip()}%"
        query = query.filter(
            or_(Event.name.ilike(pattern), Event.venue.ilike(pattern))
        )
    if category is not None and category.strip():
        query = query.filter(
            func.lower(Event.category) == category.strip().lower()
        )
    if dt_from is not None:
        query = query.filter(Event.starts_at >= dt_from)
    if dt_to is not None:
        query = query.filter(Event.starts_at <= dt_to)
    if min_price is not None:
        query = query.filter(Event.ticket_price >= min_price)
    if max_price is not None:
        query = query.filter(Event.ticket_price <= max_price)

    return query.order_by(Event.starts_at.asc()).all()


@router.post(
    "",
    response_model=EventResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_event(
    payload: EventCreate,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    _ensure_unique_event_code(db, payload.event_code)
    event = Event(**payload.model_dump())
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


@router.put("/{event_id}", response_model=EventResponse)
def update_event(
    event_id: int,
    payload: EventUpdate,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    event = _get_event_or_404(db, event_id)
    _ensure_unique_event_code(db, payload.event_code, exclude_id=event_id)

    for field, value in payload.model_dump().items():
        setattr(event, field, value)

    db.commit()
    db.refresh(event)
    return event


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(
    event_id: int,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    event = _get_event_or_404(db, event_id)
    has_bookings = (
        db.query(Booking.id).filter(Booking.event_id == event_id).first()
        is not None
    )
    if has_bookings:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot delete event with existing bookings",
        )
    db.delete(event)
    db.commit()


@router.post("/{event_id}/add-seats", response_model=EventResponse)
def add_seats(
    event_id: int,
    payload: AddSeatsRequest,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    result = db.execute(
        update(Event)
        .where(Event.id == event_id)
        .values(seats_available=Event.seats_available + payload.seats)
    )
    if result.rowcount == 0:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found",
        )
    db.commit()
    db.expire_all()
    return _get_event_or_404(db, event_id)
