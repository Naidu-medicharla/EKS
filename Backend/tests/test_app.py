"""Automatic checks. The CI/CD pipeline runs these before building.
The database is replaced by a fake, so the tests need no PostgreSQL and no internet."""
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

import psycopg  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app import app  # noqa: E402


class FakeDB:
    """Stands in for db.py, using a plain Python list."""

    def __init__(self):
        self.rows = [
            {"id": 1, "item": "Laptop", "qty": 1, "price_usd": 800},
            {"id": 2, "item": "Monitor", "qty": 2, "price_usd": 150},
        ]

    def list_orders(self):
        return list(self.rows)

    def get_order(self, order_id):
        return next((r for r in self.rows if r["id"] == order_id), None)

    def create_order(self, item, qty, price_usd):
        new_id = max([r["id"] for r in self.rows], default=0) + 1
        row = {"id": new_id, "item": item, "qty": qty, "price_usd": price_usd}
        self.rows.append(row)
        return row

    def update_order(self, order_id, item, qty, price_usd):
        row = self.get_order(order_id)
        if row:
            row.update(item=item, qty=qty, price_usd=price_usd)
        return row

    def delete_order(self, order_id):
        row = self.get_order(order_id)
        if row:
            self.rows.remove(row)
        return row is not None


class DownDB:
    def list_orders(self):
        raise psycopg.OperationalError("connection refused")


class BackendTest(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)
        self.patcher = patch("routes.db", FakeDB())
        self.patcher.start()

    def tearDown(self):
        self.patcher.stop()

    def test_health(self):
        self.assertEqual(self.client.get("/health").json(), {"status": "ok"})

    def test_list(self):
        response = self.client.get("/api/orders")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()["orders"]), 2)

    def test_create(self):
        response = self.client.post("/api/orders", json={"item": "  Mouse ", "qty": 3, "price_usd": 19.99})
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json(), {"id": 3, "item": "Mouse", "qty": 3, "price_usd": 19.99})
        self.assertEqual(len(self.client.get("/api/orders").json()["orders"]), 3)

    def test_create_rejects_bad_input(self):
        for bad in (
            {"item": "", "qty": 1},
            {"item": "Mouse", "qty": 0},
            {"item": "Mouse"},
            {"item": "Mouse", "qty": 1, "price_usd": -5},
            {"item": "Mouse", "qty": 1, "price_usd": 1.999},
        ):
            self.assertEqual(self.client.post("/api/orders", json=bad).status_code, 422)

    def test_read_one_and_missing(self):
        self.assertEqual(self.client.get("/api/orders/1").json()["item"], "Laptop")
        self.assertEqual(self.client.get("/api/orders/99").status_code, 404)

    def test_update(self):
        response = self.client.put("/api/orders/1", json={"item": "Gaming Laptop", "qty": 2, "price_usd": 950})
        self.assertEqual(response.json(), {"id": 1, "item": "Gaming Laptop", "qty": 2, "price_usd": 950})
        self.assertEqual(self.client.put("/api/orders/99", json={"item": "x", "qty": 1}).status_code, 404)

    def test_delete(self):
        self.assertEqual(self.client.delete("/api/orders/1").status_code, 204)
        self.assertEqual(self.client.delete("/api/orders/1").status_code, 404)

    def test_database_down_gives_503_but_health_stays_ok(self):
        with patch("routes.db", DownDB()):
            self.assertEqual(self.client.get("/api/orders").status_code, 503)
            self.assertEqual(self.client.get("/health").status_code, 200)

    # The external API is faked too, so the tests never depend on the internet.
    def test_rate(self):
        fake = {"usd_to_inr": 90.0, "date": "2026-01-01"}
        with patch("external.fetch_usd_to_inr", return_value=fake):
            self.assertEqual(self.client.get("/api/rate").json(), fake)

    def test_rate_failure_does_not_break_orders(self):
        with patch("external.fetch_usd_to_inr", side_effect=TimeoutError):
            self.assertEqual(self.client.get("/api/rate").status_code, 502)
        self.assertEqual(self.client.get("/api/orders").status_code, 200)


if __name__ == "__main__":
    unittest.main()
