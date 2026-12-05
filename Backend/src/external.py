"""Calls a small public API on the internet (currency rates, no key needed)."""
import json
import os
import urllib.request

# Can be changed from the Kubernetes YAML, without changing code.
EXTERNAL_API_URL = os.getenv(
    "EXTERNAL_API_URL",
    "https://api.frankfurter.dev/v1/latest?base=USD&symbols=INR",
)


def fetch_usd_to_inr():
    request = urllib.request.Request(EXTERNAL_API_URL, headers={"User-Agent": "orders-demo"})
    # Never wait forever for someone else's service.
    with urllib.request.urlopen(request, timeout=3) as response:
        data = json.load(response)
    return {"usd_to_inr": data["rates"]["INR"], "date": data["date"]}
