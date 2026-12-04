import logging
import os
from typing import Annotated

import psycopg
from fastapi import FastAPI, Response
from pydantic import BaseModel, StringConstraints

DEFAULT_DATABASE_URL = "postgresql://localhost:5432/minicrm"

log = logging.getLogger("uvicorn.error")
app = FastAPI(title="minicrm")


class ContactIn(BaseModel):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
    email: str | None = None
    company: str | None = None
    phone: str | None = None


class Contact(ContactIn):
    id: int


def connect() -> psycopg.Connection:
    # ponytail: one new connection per request; add psycopg_pool if that gets slow
    url = os.environ.get("DATABASE_URL", DEFAULT_DATABASE_URL)
    return psycopg.connect(url, connect_timeout=2)


@app.get("/healthz")
def healthz() -> dict[str, str]:
    """The process is up. Deliberately does not touch the database."""
    return {"status": "ok"}


@app.get("/readyz")
def readyz(response: Response) -> dict[str, str]:
    """The app can do real work: it can reach Postgres."""
    try:
        with connect() as conn:
            conn.execute("SELECT 1")
    except psycopg.Error as error:
        log.warning("database not reachable: %s", error)
        response.status_code = 503
        return {"status": "unavailable"}
    return {"status": "ready"}


@app.post("/api/contacts", status_code=201)
def create_contact(contact: ContactIn) -> Contact:
    with connect() as conn:
        row = conn.execute(
            "INSERT INTO contacts (name, email, company, phone)"
            " VALUES (%s, %s, %s, %s) RETURNING id",
            (contact.name, contact.email, contact.company, contact.phone),
        ).fetchone()
    return Contact(id=row[0], **contact.model_dump())


@app.get("/api/contacts")
def list_contacts() -> list[Contact]:
    with connect() as conn:
        rows = conn.execute(
            "SELECT id, name, email, company, phone FROM contacts ORDER BY id"
        ).fetchall()
    return [
        Contact(id=id, name=name, email=email, company=company, phone=phone)
        for id, name, email, company, phone in rows
    ]
