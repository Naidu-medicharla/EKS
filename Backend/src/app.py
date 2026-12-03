"""Starting point of the backend. Run with uvicorn."""
from fastapi import FastAPI

from routes import api

app = FastAPI(title="Orders API")
app.include_router(api)  # plug in the URLs from routes.py
