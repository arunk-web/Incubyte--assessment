"""Business logic for managing and searching events."""
from datetime import datetime

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.errors import BusinessRuleError, ConflictError, NotFoundError
from app.models import Booking, Event
from app.schemas import EventCreate, EventUpdate
from app.utils import now_utc, to_naive_utc


class EventService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, event_id: int) -> Event:
        event = self.db.get(Event, event_id)
        if event is None:
            raise NotFoundError("Event not found")
        return event

    def create(self, data: EventCreate) -> Event:
        event = Event(**data.model_dump())
        self.db.add(event)
        self._save(event, data.code)
        return event

    def update(self, event_id: int, data: EventUpdate) -> Event:
        event = self.get(event_id)
        changes = data.model_dump(exclude_none=True)
        for field, value in changes.items():
            setattr(event, field, value)
        self._save(event, event.code)
        return event

    def delete(self, event_id: int) -> None:
        event = self.get(event_id)
        active = self.db.scalar(
            select(func.count()).select_from(Booking).where(
                Booking.event_id == event_id, Booking.status == "confirmed"
            )
        )
        if active:
            raise BusinessRuleError("Cannot delete an event that has active bookings")
        self.db.delete(event)
        self.db.commit()

    def add_seats(self, event_id: int, seats: int) -> Event:
        event = self.get(event_id)
        event.seats_available += seats
        self.db.commit()
        self.db.refresh(event)
        return event

    def list_upcoming(self) -> list[Event]:
        return list(self.db.scalars(self._upcoming_query().order_by(Event.starts_at)))

    def search(
        self,
        *,
        name: str | None = None,
        venue: str | None = None,
        category: str | None = None,
        date_from: datetime | None = None,
        date_to: datetime | None = None,
        min_price: float | None = None,
        max_price: float | None = None,
    ) -> list[Event]:
        stmt = self._upcoming_query()
        if name:
            stmt = stmt.where(Event.name.ilike(f"%{name}%"))
        if venue:
            stmt = stmt.where(Event.venue.ilike(f"%{venue}%"))
        if category:
            stmt = stmt.where(func.lower(Event.category) == category.lower())
        if date_from:
            stmt = stmt.where(Event.starts_at >= to_naive_utc(date_from))
        if date_to:
            stmt = stmt.where(Event.starts_at <= to_naive_utc(date_to))
        if min_price is not None:
            stmt = stmt.where(Event.ticket_price >= min_price)
        if max_price is not None:
            stmt = stmt.where(Event.ticket_price <= max_price)
        return list(self.db.scalars(stmt.order_by(Event.starts_at)))

    # --- helpers -----------------------------------------------------------

    @staticmethod
    def _upcoming_query():
        return select(Event).where(Event.starts_at >= now_utc())

    def _save(self, event: Event, code: str) -> None:
        """Commit and translate a unique-constraint failure into a clear 409."""
        try:
            self.db.commit()
        except IntegrityError:
            self.db.rollback()
            raise ConflictError(f"Event code '{code}' already exists")
        self.db.refresh(event)
