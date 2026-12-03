import logging
import os

import psycopg
from fastapi import FastAPI
from fastapi.responses import JSONResponse

DATABASE_URL = os.environ.get("DATABASE_URL", "postgresql://localhost:5432/minicrm")

log = logging.getLogger("uvicorn.error")
app = FastAPI(title="minicrm")


def connect():
    # ponytail: one new connection per request; add psycopg_pool if connecting gets slow
    return psycopg.connect(DATABASE_URL, connect_timeout=2)


@app.get("/healthz")
def healthz():
    """The process is up. Deliberately does not touch the database."""
    return {"status": "ok"}


@app.get("/readyz")
def readyz():
    """The app can do real work: it can reach Postgres."""
    try:
        with connect() as conn:
            conn.execute("SELECT 1")
    except psycopg.Error as error:
        log.warning("database not reachable: %s", error)
        return JSONResponse({"status": "unavailable"}, status_code=503)
    return {"status": "ready"}
