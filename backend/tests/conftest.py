"""Shared test fixtures. Each test runs against a fresh temporary SQLite file."""
import os
import tempfile

# Must be set before the app (and its config) is imported.
os.environ["DATABASE_URL"] = f"sqlite:///{os.path.join(tempfile.mkdtemp(), 'test.db')}"
os.environ["ADMIN_EMAIL"] = "admin@test.com"
os.environ["ADMIN_PASSWORD"] = "admin-pass"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.database import Base, engine  # noqa: E402
from app.main import app  # noqa: E402

ADMIN_CREDENTIALS = {"email": "admin@test.com", "password": "admin-pass"}
FUTURE = "2099-06-01T18:00:00Z"
PAST = "2020-01-01T18:00:00Z"


@pytest.fixture(autouse=True)
def fresh_database():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def register_user(client):
    def _register(email="user@test.com", password="secret123", name="Test User"):
        res = client.post("/api/auth/register", json={"name": name, "email": email, "password": password})
        assert res.status_code == 201, res.text
        return res.json()

    return _register


@pytest.fixture
def user_headers(register_user):
    return {"Authorization": f"Bearer {register_user()['access_token']}"}


@pytest.fixture
def admin_headers(client):
    res = client.post("/api/auth/login", json=ADMIN_CREDENTIALS)
    assert res.status_code == 200, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


@pytest.fixture
def make_event(client, admin_headers):
    def _make(**overrides):
        payload = {
            "code": "EV-001",
            "name": "Rock Night",
            "venue": "Main Hall",
            "category": "concert",
            "starts_at": FUTURE,
            "ticket_price": 50.0,
            "seats_available": 10,
        }
        payload.update(overrides)
        res = client.post("/api/events", json=payload, headers=admin_headers)
        assert res.status_code == 201, res.text
        return res.json()

    return _make
