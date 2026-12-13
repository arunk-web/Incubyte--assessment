from datetime import datetime

from tests.conftest import PAST


def seats_left(client, headers, code):
    events = client.get("/api/events", headers=headers).json()
    return next(e["seats_available"] for e in events if e["code"] == code)


def test_booking_reduces_seats_and_stores_total_price(client, user_headers, make_event):
    event = make_event(ticket_price=50, seats_available=10)

    res = client.post(f"/api/events/{event['id']}/book", json={"tickets": 2}, headers=user_headers)

    assert res.status_code == 201
    body = res.json()
    assert body["tickets"] == 2
    assert body["total_price"] == 100.0
    assert body["status"] == "confirmed"
    assert body["event"]["code"] == "EV-001"
    assert seats_left(client, user_headers, "EV-001") == 8


def test_cannot_book_more_tickets_than_seats(client, user_headers, make_event):
    event = make_event(seats_available=3)

    res = client.post(f"/api/events/{event['id']}/book", json={"tickets": 4}, headers=user_headers)

    assert res.status_code == 400
    assert seats_left(client, user_headers, "EV-001") == 3


def test_rejects_zero_negative_and_fractional_tickets(client, user_headers, make_event):
    event = make_event(seats_available=5)

    for bad in (0, -1, 1.5):
        res = client.post(f"/api/events/{event['id']}/book", json={"tickets": bad}, headers=user_headers)
        assert res.status_code == 422, bad

    assert seats_left(client, user_headers, "EV-001") == 5


def test_cannot_book_past_event(client, user_headers, make_event):
    event = make_event(starts_at=PAST)

    res = client.post(f"/api/events/{event['id']}/book", json={"tickets": 1}, headers=user_headers)

    assert res.status_code == 400


def test_sold_out_event_rejects_further_bookings(client, user_headers, register_user, make_event):
    event = make_event(seats_available=1)
    other_headers = {"Authorization": f"Bearer {register_user(email='two@test.com')['access_token']}"}

    first = client.post(f"/api/events/{event['id']}/book", json={"tickets": 1}, headers=user_headers)
    second = client.post(f"/api/events/{event['id']}/book", json={"tickets": 1}, headers=other_headers)

    assert first.status_code == 201
    assert second.status_code == 400
    assert seats_left(client, user_headers, "EV-001") == 0


def test_my_bookings_lists_only_own_bookings(client, user_headers, register_user, make_event):
    event = make_event(seats_available=10)
    other_headers = {"Authorization": f"Bearer {register_user(email='other@test.com')['access_token']}"}
    client.post(f"/api/events/{event['id']}/book", json={"tickets": 1}, headers=user_headers)
    client.post(f"/api/events/{event['id']}/book", json={"tickets": 3}, headers=other_headers)

    res = client.get("/api/bookings/me", headers=user_headers)

    assert res.status_code == 200
    assert [b["tickets"] for b in res.json()] == [1]


def test_cancel_marks_booking_and_returns_seats(client, user_headers, make_event):
    event = make_event(seats_available=10)
    booking = client.post(f"/api/events/{event['id']}/book", json={"tickets": 3}, headers=user_headers).json()

    res = client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)

    assert res.status_code == 200
    assert res.json()["status"] == "cancelled"
    assert seats_left(client, user_headers, "EV-001") == 10


def test_cannot_cancel_twice(client, user_headers, make_event):
    event = make_event()
    booking = client.post(f"/api/events/{event['id']}/book", json={"tickets": 1}, headers=user_headers).json()
    client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)

    res = client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)

    assert res.status_code == 400
    assert seats_left(client, user_headers, "EV-001") == 10  # seats returned only once


def test_only_booking_owner_can_cancel(client, user_headers, register_user, make_event):
    event = make_event()
    booking = client.post(f"/api/events/{event['id']}/book", json={"tickets": 1}, headers=user_headers).json()
    other_headers = {"Authorization": f"Bearer {register_user(email='intruder@test.com')['access_token']}"}

    res = client.post(f"/api/bookings/{booking['id']}/cancel", headers=other_headers)

    assert res.status_code == 403


def test_cannot_cancel_after_event_has_started(client, user_headers, make_event, monkeypatch):
    event = make_event(starts_at="2099-06-01T18:00:00Z")
    booking = client.post(f"/api/events/{event['id']}/book", json={"tickets": 1}, headers=user_headers).json()

    # Fast-forward the clock past the event start for the cancellation check.
    monkeypatch.setattr("app.services.bookings.now_utc", lambda: datetime(2099, 7, 1))
    res = client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)

    assert res.status_code == 400
