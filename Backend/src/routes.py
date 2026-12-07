"""The URLs the backend answers."""
import logging
import socket
from decimal import Decimal

from fastapi import APIRouter, HTTPException, Response
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field

import db
import external

api = APIRouter()
log = logging.getLogger("uvicorn.error")  # shows up in "kubectl logs"


class OrderIn(BaseModel):
    """What the frontend may send. Bad input is refused with a 422 before it reaches the database."""

    model_config = ConfigDict(str_strip_whitespace=True)
    item: str = Field(min_length=1, max_length=100)
    qty: int = Field(ge=1, le=1000)
    price_usd: Decimal = Field(default=Decimal("0"), ge=0, le=100000, decimal_places=2)  # for one unit


# "Are you alive?" Kubernetes and the load balancer call this.
# It checks neither the database nor the external API: their outage must not mark every pod unhealthy.
@api.get("/health")
def health():
    return {"status": "ok"}


# --- CRUD: Create, Read, Update, Delete ---

@api.get("/api/orders")
def list_orders():
    # served_by = which pod answered. Handy to show load balancing.
    return {"served_by": socket.gethostname(), "orders": db.list_orders()}


@api.post("/api/orders", status_code=201)
def create_order(order: OrderIn):
    return db.create_order(order.item, order.qty, order.price_usd)


@api.get("/api/orders/{order_id}")
def get_order(order_id: int):
    found = db.get_order(order_id)
    if found is None:
        raise HTTPException(status_code=404, detail="order not found")
    return found


@api.put("/api/orders/{order_id}")
def update_order(order_id: int, order: OrderIn):
    updated = db.update_order(order_id, order.item, order.qty, order.price_usd)
    if updated is None:
        raise HTTPException(status_code=404, detail="order not found")
    return updated


@api.delete("/api/orders/{order_id}", status_code=204)
def delete_order(order_id: int):
    if not db.delete_order(order_id):
        raise HTTPException(status_code=404, detail="order not found")
    return Response(status_code=204)


# --- Depends on the internet. If it fails, orders still work. ---

@api.get("/api/rate")
def rate():
    try:
        return external.fetch_usd_to_inr()
    except Exception as error:  # any network, DNS or bad-reply problem
        log.error("External API call failed: %r", error)
        return JSONResponse(status_code=502, content={"error": type(error).__name__})
