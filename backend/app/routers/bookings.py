"""Booking endpoints: list my bookings and cancel a booking."""
from fastapi import APIRouter, Depends

from app.database import get_db
from app.deps import get_current_user
from app.models import User
from app.schemas import BookingOut
from app.services.bookings import BookingService
from sqlalchemy.orm import Session

router = APIRouter(prefix="/api/bookings", tags=["bookings"], dependencies=[Depends(get_current_user)])


def booking_service(db: Session = Depends(get_db)) -> BookingService:
    return BookingService(db)


@router.get("/me", response_model=list[BookingOut])
def my_bookings(user: User = Depends(get_current_user), service: BookingService = Depends(booking_service)):
    return service.list_for_user(user)


@router.post("/{booking_id}/cancel", response_model=BookingOut)
def cancel_booking(
    booking_id: int,
    user: User = Depends(get_current_user),
    service: BookingService = Depends(booking_service),
):
    return service.cancel(user, booking_id)
