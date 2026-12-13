"""Business logic for booking tickets and cancelling bookings."""
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.errors import BusinessRuleError, ForbiddenError, NotFoundError
from app.models import Booking, Event, User
from app.utils import now_utc


class BookingService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def book(self, user: User, event_id: int, tickets: int) -> Booking:
        event = self.db.get(Event, event_id)
        if event is None:
            raise NotFoundError("Event not found")
        if event.starts_at <= now_utc():
            raise BusinessRuleError("This event has already started and cannot be booked")
        if tickets > event.seats_available:
            raise BusinessRuleError(f"Only {event.seats_available} seat(s) left for this event")

        # Reserve seats atomically: the UPDATE only succeeds if enough seats remain
        # at write time, which protects against two users grabbing the last seats.
        result = self.db.execute(
            update(Event)
            .where(Event.id == event_id, Event.seats_available >= tickets)
            .values(seats_available=Event.seats_available - tickets)
        )
        if result.rowcount != 1:
            self.db.rollback()
            raise BusinessRuleError("Not enough seats left for this event")

        booking = Booking(
            user_id=user.id,
            event_id=event_id,
            tickets=tickets,
            total_price=round(event.ticket_price * tickets, 2),  # price at time of booking
            booked_at=now_utc(),
            status="confirmed",
        )
        self.db.add(booking)
        self.db.commit()
        self.db.refresh(booking)
        return booking

    def list_for_user(self, user: User) -> list[Booking]:
        stmt = select(Booking).where(Booking.user_id == user.id).order_by(Booking.booked_at.desc())
        return list(self.db.scalars(stmt))

    def cancel(self, user: User, booking_id: int) -> Booking:
        booking = self.db.get(Booking, booking_id)
        if booking is None:
            raise NotFoundError("Booking not found")
        if booking.user_id != user.id:
            raise ForbiddenError("You can only cancel your own bookings")
        if booking.status == "cancelled":
            raise BusinessRuleError("Booking is already cancelled")
        event = booking.event
        if event.starts_at <= now_utc():
            raise BusinessRuleError("This event has already started; the booking can no longer be cancelled")

        booking.status = "cancelled"
        event.seats_available += booking.tickets
        self.db.commit()
        self.db.refresh(booking)
        return booking
