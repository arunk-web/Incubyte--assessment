from tests.conftest import PAST


def test_admin_can_create_event(make_event):
    event = make_event()

    assert event["code"] == "EV-001"
    assert event["seats_available"] == 10


def test_regular_user_cannot_create_event(client, user_headers):
    res = client.post(
        "/api/events",
        json={
            "code": "X-1", "name": "N", "venue": "V", "category": "concert",
            "starts_at": "2099-01-01T10:00:00Z", "ticket_price": 10, "seats_available": 5,
        },
        headers=user_headers,
    )

    assert res.status_code == 403


def test_duplicate_event_code_is_rejected_on_create(client, admin_headers, make_event):
    make_event(code="SAME")

    res = client.post(
        "/api/events",
        json={
            "code": "SAME", "name": "Other", "venue": "V", "category": "sports",
            "starts_at": "2099-01-01T10:00:00Z", "ticket_price": 10, "seats_available": 5,
        },
        headers=admin_headers,
    )

    assert res.status_code == 409
    assert "SAME" in res.json()["detail"]


def test_upcoming_list_excludes_past_events(client, user_headers, make_event):
    make_event(code="FUT-1")
    make_event(code="PAST-1", starts_at=PAST)

    res = client.get("/api/events", headers=user_headers)

    assert [e["code"] for e in res.json()] == ["FUT-1"]


def test_search_by_name_is_case_insensitive(client, user_headers, make_event):
    make_event(code="A", name="Jazz Evening")
    make_event(code="B", name="Tech Summit", category="conference")

    res = client.get("/api/events/search", params={"name": "jazz"}, headers=user_headers)

    assert [e["code"] for e in res.json()] == ["A"]


def test_search_by_venue_and_category(client, user_headers, make_event):
    make_event(code="A", venue="Dome Arena", category="sports")
    make_event(code="B", venue="Main Hall", category="concert")

    by_venue = client.get("/api/events/search", params={"venue": "dome"}, headers=user_headers)
    by_category = client.get("/api/events/search", params={"category": "concert"}, headers=user_headers)

    assert [e["code"] for e in by_venue.json()] == ["A"]
    assert [e["code"] for e in by_category.json()] == ["B"]


def test_search_by_price_range(client, user_headers, make_event):
    make_event(code="CHEAP", ticket_price=20)
    make_event(code="PRICEY", ticket_price=200)

    res = client.get("/api/events/search", params={"min_price": 100}, headers=user_headers)
    res_low = client.get("/api/events/search", params={"max_price": 100}, headers=user_headers)

    assert [e["code"] for e in res.json()] == ["PRICEY"]
    assert [e["code"] for e in res_low.json()] == ["CHEAP"]


def test_search_by_date_range(client, user_headers, make_event):
    make_event(code="JUNE", starts_at="2099-06-10T10:00:00Z")
    make_event(code="JULY", starts_at="2099-07-10T10:00:00Z")

    res = client.get(
        "/api/events/search",
        params={"date_from": "2099-07-01T00:00:00Z", "date_to": "2099-07-31T23:59:59Z"},
        headers=user_headers,
    )

    assert [e["code"] for e in res.json()] == ["JULY"]


def test_admin_can_update_event(client, admin_headers, make_event):
    event = make_event()

    res = client.put(f"/api/events/{event['id']}", json={"ticket_price": 75}, headers=admin_headers)

    assert res.status_code == 200
    assert res.json()["ticket_price"] == 75
    assert res.json()["name"] == "Rock Night"  # untouched fields stay the same


def test_update_rejects_code_used_by_another_event(client, admin_headers, make_event):
    make_event(code="FIRST")
    second = make_event(code="SECOND")

    res = client.put(f"/api/events/{second['id']}", json={"code": "FIRST"}, headers=admin_headers)

    assert res.status_code == 409


def test_admin_can_delete_event_without_bookings(client, admin_headers, user_headers, make_event):
    event = make_event()

    res = client.delete(f"/api/events/{event['id']}", headers=admin_headers)

    assert res.status_code == 200
    assert client.get("/api/events", headers=user_headers).json() == []


def test_user_cannot_delete_event(client, user_headers, make_event):
    event = make_event()

    res = client.delete(f"/api/events/{event['id']}", headers=user_headers)

    assert res.status_code == 403


def test_admin_can_add_seats(client, admin_headers, make_event):
    event = make_event(seats_available=10)

    res = client.post(f"/api/events/{event['id']}/add-seats", json={"seats": 5}, headers=admin_headers)

    assert res.status_code == 200
    assert res.json()["seats_available"] == 15


def test_add_seats_rejects_zero_and_non_admin(client, user_headers, admin_headers, make_event):
    event = make_event()

    zero = client.post(f"/api/events/{event['id']}/add-seats", json={"seats": 0}, headers=admin_headers)
    as_user = client.post(f"/api/events/{event['id']}/add-seats", json={"seats": 5}, headers=user_headers)

    assert zero.status_code == 422
    assert as_user.status_code == 403
