from fastapi import FastAPI

app = FastAPI(title="minicrm")


@app.get("/healthz")
def healthz():
    """The process is up. Deliberately does not touch the database."""
    return {"status": "ok"}
