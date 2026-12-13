"""Event endpoints, plus booking entry point /events/{id}/book (as per the spec)."""
from datetime import datetime

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user, require_admin
from app.models import User
from app.schemas import AddSeatsRequest, BookingOut, BookRequest, EventCreate, EventOut, EventUpdate
from app.services.bookings import BookingService
from app.services.events import EventService

router = APIRouter(prefix="/api/events", tags=["events"], dependencies=[Depends(get_current_user)])


def event_service(db: Session = Depends(get_db)) -> EventService:
    return EventService(db)


def booking_service(db: Session = Depends(get_db)) -> BookingService:
    return BookingService(db)


@router.get("", response_model=list[EventOut])
def list_upcoming_events(service: EventService = Depends(event_service)):
    return service.list_upcoming()


@router.get("/search", response_model=list[EventOut])
def search_events(
    name: str | None = None,
    venue: str | None = None,
    category: str | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    min_price: float | None = Query(default=None, ge=0),
    max_price: float | None = Query(default=None, ge=0),
    service: EventService = Depends(event_service),
):
    return service.search(
        name=name,
        venue=venue,
        category=category,
        date_from=date_from,
        date_to=date_to,
        min_price=min_price,
        max_price=max_price,
    )


@router.post("", status_code=201, response_model=EventOut, dependencies=[Depends(require_admin)])
def create_event(body: EventCreate, service: EventService = Depends(event_service)):
    return service.create(body)


@router.put("/{event_id}", response_model=EventOut, dependencies=[Depends(require_admin)])
def update_event(event_id: int, body: EventUpdate, service: EventService = Depends(event_service)):
    return service.update(event_id, body)


@router.delete("/{event_id}", dependencies=[Depends(require_admin)])
def delete_event(event_id: int, service: EventService = Depends(event_service)):
    service.delete(event_id)
    return {"message": "Event deleted"}


@router.post("/{event_id}/add-seats", response_model=EventOut, dependencies=[Depends(require_admin)])
def add_seats(event_id: int, body: AddSeatsRequest, service: EventService = Depends(event_service)):
    return service.add_seats(event_id, body.seats)


@router.post("/{event_id}/book", status_code=201, response_model=BookingOut)
def book_tickets(
    event_id: int,
    body: BookRequest,
    user: User = Depends(get_current_user),
    service: BookingService = Depends(booking_service),
):
    return service.book(user, event_id, body.tickets)
