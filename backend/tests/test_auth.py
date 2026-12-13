from tests.conftest import ADMIN_CREDENTIALS


def test_register_returns_token_and_user(register_user):
    data = register_user(email="new@test.com")

    assert data["token_type"] == "bearer"
    assert data["access_token"]
    assert data["user"]["email"] == "new@test.com"
    assert data["user"]["role"] == "user"
    assert "password" not in data["user"]


def test_register_rejects_duplicate_email(client, register_user):
    register_user(email="dup@test.com")

    res = client.post("/api/auth/register", json={"name": "X", "email": "dup@test.com", "password": "secret123"})

    assert res.status_code == 409


def test_register_rejects_short_password(client):
    res = client.post("/api/auth/register", json={"name": "X", "email": "a@test.com", "password": "123"})

    assert res.status_code == 422


def test_login_with_valid_credentials_returns_token(client, register_user):
    register_user(email="login@test.com", password="secret123")

    res = client.post("/api/auth/login", json={"email": "login@test.com", "password": "secret123"})

    assert res.status_code == 200
    assert res.json()["access_token"]


def test_login_rejects_wrong_password(client, register_user):
    register_user(email="login@test.com", password="secret123")

    res = client.post("/api/auth/login", json={"email": "login@test.com", "password": "wrong-pass"})

    assert res.status_code == 401


def test_protected_endpoint_requires_token(client):
    assert client.get("/api/events").status_code == 401


def test_invalid_token_is_rejected(client):
    res = client.get("/api/events", headers={"Authorization": "Bearer not-a-real-token"})

    assert res.status_code == 401


def test_admin_account_is_seeded_from_environment(client):
    res = client.post("/api/auth/login", json=ADMIN_CREDENTIALS)

    assert res.status_code == 200
    assert res.json()["user"]["role"] == "admin"
