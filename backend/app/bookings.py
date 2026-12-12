from datetime import datetime, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import update
from sqlalchemy.orm import Session, joinedload

from app.auth import get_current_user
from app.database import get_db
from app.models import Booking, Event, User
from app.schemas import (
    BookingCreateRequest,
    BookingCreateResponse,
    BookingDetailResponse,
)

router = APIRouter(prefix="/api", tags=["bookings"])


@router.post(
    "/events/{event_id}/book",
    response_model=BookingCreateResponse,
    status_code=status.HTTP_201_CREATED,
)
def book_event(
    event_id: int,
    payload: BookingCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    now_utc = datetime.now(timezone.utc)
    stmt = (
        update(Event)
        .where(
            Event.id == event_id,
            Event.seats_available >= payload.tickets,
            Event.starts_at > now_utc,
        )
        .values(seats_available=Event.seats_available - payload.tickets)
    )
    result = db.execute(stmt)
    if result.rowcount == 0:
        db.rollback()
        event = db.query(Event).filter(Event.id == event_id).first()
        if event is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Event not found",
            )
        if event.starts_at <= now_utc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot book an event that has already started",
            )
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Not enough seats available",
        )

    db.expire_all()
    event = db.query(Event).filter(Event.id == event_id).one()
    total_price = (event.ticket_price * payload.tickets).quantize(
        Decimal("0.01")
    )
    booking = Booking(
        user_id=current_user.id,
        event_id=event.id,
        tickets=payload.tickets,
        total_price=total_price,
        booked_at=now_utc,
        status="confirmed",
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    db.refresh(event)
    return BookingCreateResponse(
        booking=booking,
        remaining_seats=event.seats_available,
    )


@router.get("/bookings/me", response_model=list[BookingDetailResponse])
def list_my_bookings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(Booking)
        .options(joinedload(Booking.event))
        .filter(Booking.user_id == current_user.id)
        .order_by(Booking.booked_at.desc(), Booking.id.desc())
        .all()
    )
