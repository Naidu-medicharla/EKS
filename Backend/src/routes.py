"""The URLs the backend answers."""
import socket

from fastapi import APIRouter

from data import ORDERS

api = APIRouter()


# "Are you alive?" Later, Kubernetes and the load balancer will call this.
@api.get("/health")
def health():
    return {"status": "ok"}


# The real data. The frontend calls this.
@api.get("/api/orders")
def orders():
    # served_by = which machine answered. On EKS this shows the pod name.
    return {"served_by": socket.gethostname(), "orders": ORDERS}
