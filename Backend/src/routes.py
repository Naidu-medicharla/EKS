"""The URLs the backend answers."""
import logging
import socket

from fastapi import APIRouter
from fastapi.responses import JSONResponse

import external
from data import ORDERS

api = APIRouter()
log = logging.getLogger("uvicorn.error")  # shows up in "kubectl logs"


# "Are you alive?" Later, Kubernetes and the load balancer will call this.
# It does NOT call the external API: their outage must not mark our pods unhealthy.
@api.get("/health")
def health():
    return {"status": "ok"}


# The real data. The frontend calls this.
@api.get("/api/orders")
def orders():
    # served_by = which machine answered. On EKS this shows the pod name.
    return {"served_by": socket.gethostname(), "orders": ORDERS}


# Depends on the internet. If it fails, orders still work.
@api.get("/api/rate")
def rate():
    try:
        return external.fetch_usd_to_inr()
    except Exception as error:  # any network, DNS or bad-reply problem
        log.error("External API call failed: %r", error)
        return JSONResponse(status_code=502, content={"error": type(error).__name__})
