import logging
import os
from typing import Annotated, Literal

import psycopg
from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field, StringConstraints

DEFAULT_DATABASE_URL = "postgresql://localhost:5432/minicrm"

log = logging.getLogger("uvicorn.error")
app = FastAPI(title="minicrm")
# ponytail: Vite dev origin only; make it an env var when the frontend is deployed (Week 3)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["Content-Type"],
)


@app.exception_handler(RequestValidationError)
def validation_error(request: Request, exc: RequestValidationError) -> JSONResponse:
    # Default 422 body echoes the bad input; inf/nan in it cannot be written as JSON.
    errors = [{k: v for k, v in e.items() if k != "input"} for e in exc.errors()]
    return JSONResponse({"detail": errors}, status_code=422)


class ContactIn(BaseModel):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
    email: str | None = None
    company: str | None = None
    phone: str | None = None


class Contact(ContactIn):
    id: int


Stage = Literal["Lead", "Negotiation", "Won"]


class DealIn(BaseModel):
    contact_id: Annotated[int, Field(le=2**31 - 1)]  # the column is a 32-bit integer
    title: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
    # ponytail: float in JSON for easy frontend use; Postgres keeps exact numeric(12,2)
    value: Annotated[float, Field(ge=0, le=9_999_999_999.99, allow_inf_nan=False)] = 0
    stage: Stage = "Lead"


class Deal(DealIn):
    id: int


class StageChange(BaseModel):
    model_config = ConfigDict(extra="forbid")  # this endpoint changes the stage only
    stage: Stage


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


@app.put("/api/contacts/{contact_id}")
def update_contact(contact_id: int, contact: ContactIn) -> Contact:
    with connect() as conn:
        updated = conn.execute(
            "UPDATE contacts SET name = %s, email = %s, company = %s, phone = %s"
            " WHERE id = %s",
            (contact.name, contact.email, contact.company, contact.phone, contact_id),
        )
    if updated.rowcount == 0:
        raise HTTPException(status_code=404, detail="Contact not found")
    return Contact(id=contact_id, **contact.model_dump())


@app.post("/api/deals", status_code=201)
def create_deal(deal: DealIn) -> Deal:
    try:
        with connect() as conn:
            row = conn.execute(
                "INSERT INTO deals (contact_id, title, value, stage)"
                " VALUES (%s, %s, %s, %s)"
                " RETURNING id, contact_id, title, value, stage",
                (deal.contact_id, deal.title, deal.value, deal.stage),
            ).fetchone()
    except psycopg.errors.ForeignKeyViolation:
        raise HTTPException(status_code=404, detail="Contact not found")
    id, contact_id, title, value, stage = row
    return Deal(id=id, contact_id=contact_id, title=title, value=value, stage=stage)


@app.get("/api/deals")
def list_deals() -> list[Deal]:
    with connect() as conn:
        rows = conn.execute(
            "SELECT id, contact_id, title, value, stage FROM deals ORDER BY id"
        ).fetchall()
    return [
        Deal(id=id, contact_id=contact_id, title=title, value=value, stage=stage)
        for id, contact_id, title, value, stage in rows
    ]


@app.patch("/api/deals/{deal_id}")
def change_deal_stage(deal_id: int, change: StageChange) -> Deal:
    with connect() as conn:
        row = conn.execute(
            "UPDATE deals SET stage = %s WHERE id = %s"
            " RETURNING id, contact_id, title, value, stage",
            (change.stage, deal_id),
        ).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="Deal not found")
    id, contact_id, title, value, stage = row
    return Deal(id=id, contact_id=contact_id, title=title, value=value, stage=stage)
