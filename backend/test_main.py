import os
from pathlib import Path

import psycopg
import pytest
from fastapi.testclient import TestClient

from main import app

TEST_DATABASE_URL = os.environ.get(
    "TEST_DATABASE_URL", "postgresql://localhost:5432/minicrm_test"
)
SCHEMA = (Path(__file__).parent / "schema.sql").read_text()

client = TestClient(app)


@pytest.fixture(autouse=True)
def clean_test_database(monkeypatch):
    """Point the app at minicrm_test and start every test with empty tables."""
    monkeypatch.setenv("DATABASE_URL", TEST_DATABASE_URL)
    with psycopg.connect(TEST_DATABASE_URL) as conn:
        conn.execute(SCHEMA)
        conn.execute("TRUNCATE contacts, deals RESTART IDENTITY")


def test_healthz_reports_the_process_is_up():
    response = client.get("/healthz")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_readyz_reports_ready_when_the_database_is_reachable(monkeypatch):
    monkeypatch.setenv("DATABASE_URL", TEST_DATABASE_URL)
    response = client.get("/readyz")
    assert response.status_code == 200
    assert response.json() == {"status": "ready"}


def test_unreachable_database_fails_readyz_but_not_healthz(monkeypatch):
    # nothing listens on port 1
    monkeypatch.setenv("DATABASE_URL", "postgresql://localhost:1/minicrm")
    response = client.get("/readyz")
    assert response.status_code == 503
    assert response.json() == {"status": "unavailable"}
    assert client.get("/healthz").status_code == 200


def test_create_contact_returns_it_with_an_id():
    contact = {
        "name": "Ada Lovelace",
        "email": "ada@example.com",
        "company": "Analytical Engines",
        "phone": "555-0100",
    }
    response = client.post("/api/contacts", json=contact)
    assert response.status_code == 201
    assert response.json() == {"id": 1, **contact}


def test_list_contacts_returns_all_in_creation_order():
    client.post("/api/contacts", json={"name": "Ada Lovelace"})
    client.post("/api/contacts", json={"name": "Grace Hopper", "company": "US Navy"})
    response = client.get("/api/contacts")
    assert response.status_code == 200
    assert response.json() == [
        {"id": 1, "name": "Ada Lovelace", "email": None, "company": None, "phone": None},
        {"id": 2, "name": "Grace Hopper", "email": None, "company": "US Navy", "phone": None},
    ]


def test_blank_name_is_rejected_and_nothing_is_stored():
    response = client.post("/api/contacts", json={"name": "   "})
    assert response.status_code == 422
    assert client.get("/api/contacts").json() == []


def test_update_contact_replaces_its_fields():
    client.post("/api/contacts", json={"name": "Ada Lovelace", "company": "Analytical Engines"})
    update = {"name": "Ada King", "email": "ada@example.com", "company": None, "phone": "555-0100"}
    response = client.put("/api/contacts/1", json=update)
    assert response.status_code == 200
    assert response.json() == {"id": 1, **update}
    assert client.get("/api/contacts").json() == [{"id": 1, **update}]


def test_update_unknown_contact_returns_404():
    response = client.put("/api/contacts/999", json={"name": "Nobody"})
    assert response.status_code == 404
    assert response.json() == {"detail": "Contact not found"}
    assert client.get("/api/contacts").json() == []


def preflight(origin):
    return client.options(
        "/api/contacts",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )


def test_frontend_origin_may_call_the_api_but_other_origins_may_not():
    allowed = preflight("http://localhost:5173")
    assert allowed.status_code == 200
    assert allowed.headers["access-control-allow-origin"] == "http://localhost:5173"

    stranger = preflight("http://evil.example")
    assert "access-control-allow-origin" not in stranger.headers
