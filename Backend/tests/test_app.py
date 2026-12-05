"""Automatic checks. The CI/CD pipeline can run these before building."""
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from fastapi.testclient import TestClient  # noqa: E402

from app import app  # noqa: E402


class BackendTest(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def test_health(self):
        self.assertEqual(self.client.get("/health").status_code, 200)

    def test_orders(self):
        response = self.client.get("/api/orders")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()["orders"]), 3)

    # The tests fake the external API, so they never depend on the internet.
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
