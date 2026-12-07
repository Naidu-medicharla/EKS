"""Starting point of the backend. Run with uvicorn."""
import logging

import psycopg
from fastapi import FastAPI
from fastapi.responses import JSONResponse

from routes import api

app = FastAPI(title="Orders API")
app.include_router(api)  # plug in the URLs from routes.py
log = logging.getLogger("uvicorn.error")


@app.exception_handler(psycopg.OperationalError)
def database_unreachable(request, error):
    """Wrong host, wrong password, database down: answer 503 and write the reason to the log."""
    log.error("Database error on %s: %s", request.url.path, str(error).strip())
    return JSONResponse(status_code=503, content={"detail": "database unavailable"})
