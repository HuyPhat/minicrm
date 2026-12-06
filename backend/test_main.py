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


def make_contact(name="Ada Lovelace"):
    return client.post("/api/contacts", json={"name": name}).json()["id"]


def test_create_deal_returns_it_with_an_id_and_starts_as_lead():
    contact_id = make_contact()
    response = client.post(
        "/api/deals",
        json={"contact_id": contact_id, "title": "Pilot project", "value": 1500.5},
    )
    assert response.status_code == 201
    assert response.json() == {
        "id": 1,
        "contact_id": 1,
        "title": "Pilot project",
        "value": 1500.5,
        "stage": "Lead",
    }


def test_list_deals_returns_all_in_creation_order():
    ada = make_contact("Ada Lovelace")
    grace = make_contact("Grace Hopper")
    client.post("/api/deals", json={"contact_id": ada, "title": "Pilot", "value": 1500.5})
    client.post("/api/deals", json={"contact_id": grace, "title": "Renewal", "stage": "Won"})
    response = client.get("/api/deals")
    assert response.status_code == 200
    assert response.json() == [
        {"id": 1, "contact_id": 1, "title": "Pilot", "value": 1500.5, "stage": "Lead"},
        {"id": 2, "contact_id": 2, "title": "Renewal", "value": 0, "stage": "Won"},
    ]


def test_deal_for_unknown_contact_returns_404_and_nothing_is_stored():
    response = client.post("/api/deals", json={"contact_id": 999, "title": "Ghost deal"})
    assert response.status_code == 404
    assert response.json() == {"detail": "Contact not found"}
    assert client.get("/api/deals").json() == []


@pytest.mark.parametrize(
    "bad_field",
    [{"stage": "Lost"}, {"title": "   "}, {"value": -1}],
    ids=["unknown stage", "blank title", "negative value"],
)
def test_invalid_deal_is_rejected_and_nothing_is_stored(bad_field):
    deal = {"contact_id": make_contact(), "title": "Pilot", **bad_field}
    response = client.post("/api/deals", json=deal)
    assert response.status_code == 422
    assert client.get("/api/deals").json() == []


def test_patch_changes_only_the_stage():
    client.post("/api/deals", json={"contact_id": make_contact(), "title": "Pilot", "value": 1500.5})
    response = client.patch("/api/deals/1", json={"stage": "Won"})
    expected = {"id": 1, "contact_id": 1, "title": "Pilot", "value": 1500.5, "stage": "Won"}
    assert response.status_code == 200
    assert response.json() == expected
    assert client.get("/api/deals").json() == [expected]


def test_patch_with_unknown_stage_is_rejected_and_nothing_changes():
    client.post("/api/deals", json={"contact_id": make_contact(), "title": "Pilot"})
    response = client.patch("/api/deals/1", json={"stage": "Lost"})
    assert response.status_code == 422
    assert client.get("/api/deals").json()[0]["stage"] == "Lead"


def test_patch_unknown_deal_returns_404():
    response = client.patch("/api/deals/999", json={"stage": "Won"})
    assert response.status_code == 404
    assert response.json() == {"detail": "Deal not found"}


def test_create_deal_returns_the_stored_value_not_the_sent_one():
    # numeric(12,2) rounds 1.005 to 1.01; the response must agree with a later GET
    response = client.post(
        "/api/deals", json={"contact_id": make_contact(), "title": "Pilot", "value": 1.005}
    )
    assert response.json()["value"] == 1.01
    assert client.get("/api/deals").json()[0]["value"] == 1.01


@pytest.mark.parametrize(
    "raw_value", ["10000000000", "Infinity"], ids=["too large for numeric(12,2)", "infinity"]
)
def test_value_the_database_cannot_hold_is_rejected_with_422(raw_value):
    body = f'{{"contact_id": {make_contact()}, "title": "Pilot", "value": {raw_value}}}'
    response = client.post(
        "/api/deals", content=body, headers={"Content-Type": "application/json"}
    )
    assert response.status_code == 422
    assert client.get("/api/deals").json() == []


def test_contact_id_too_large_for_the_database_is_rejected_with_422():
    response = client.post("/api/deals", json={"contact_id": 2**31, "title": "Pilot"})
    assert response.status_code == 422
    assert client.get("/api/deals").json() == []


def test_patch_rejects_fields_other_than_stage_and_changes_nothing():
    client.post("/api/deals", json={"contact_id": make_contact(), "title": "Pilot"})
    response = client.patch("/api/deals/1", json={"stage": "Won", "title": "hacked"})
    assert response.status_code == 422
    deal = client.get("/api/deals").json()[0]
    assert (deal["title"], deal["stage"]) == ("Pilot", "Lead")
