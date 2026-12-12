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
    BookingResponse,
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


@router.post("/bookings/{booking_id}/cancel", response_model=BookingResponse)
def cancel_booking(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    booking = (
        db.query(Booking)
        .options(joinedload(Booking.event))
        .filter(Booking.id == booking_id)
        .first()
    )
    if booking is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Booking not found",
        )
    if booking.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not allowed to cancel this booking",
        )

    now_utc = datetime.now(timezone.utc)
    if booking.event.starts_at <= now_utc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot cancel a booking after the event has started",
        )

    # Conditional update prevents double-cancellation from returning seats twice.
    cancel_result = db.execute(
        update(Booking)
        .where(
            Booking.id == booking_id,
            Booking.user_id == current_user.id,
            Booking.status == "confirmed",
        )
        .values(status="cancelled")
    )
    if cancel_result.rowcount == 0:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Booking is already cancelled",
        )

    seat_result = db.execute(
        update(Event)
        .where(Event.id == booking.event_id, Event.starts_at > now_utc)
        .values(seats_available=Event.seats_available + booking.tickets)
    )
    if seat_result.rowcount == 0:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot cancel a booking after the event has started",
        )

    db.commit()
    db.expire_all()
    return db.query(Booking).filter(Booking.id == booking_id).one()
