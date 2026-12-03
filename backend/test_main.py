import os

import pytest
from fastapi.testclient import TestClient

import main

TEST_DATABASE_URL = os.environ.get(
    "TEST_DATABASE_URL", "postgresql://localhost:5432/minicrm_test"
)

client = TestClient(main.app)


@pytest.fixture(autouse=True)
def use_test_database(monkeypatch):
    monkeypatch.setattr(main, "DATABASE_URL", TEST_DATABASE_URL)


def test_healthz():
    response = client.get("/healthz")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_readyz_when_database_is_up():
    response = client.get("/readyz")
    assert response.status_code == 200
    assert response.json() == {"status": "ready"}


def test_database_down_fails_readyz_but_not_healthz(monkeypatch):
    # nothing listens on port 1
    monkeypatch.setattr(main, "DATABASE_URL", "postgresql://localhost:1/minicrm")
    assert client.get("/readyz").status_code == 503
    assert client.get("/healthz").status_code == 200
