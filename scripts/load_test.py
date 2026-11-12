"""Simple choropleth load test — run with API + DB up."""
from __future__ import annotations

import os
import time

import requests

URL = os.getenv("LOAD_TEST_URL", "http://127.0.0.1:5000/api/v1/map/choropleth")
PARAMS = {"indicator": "population_density", "period": "2020"}


def main() -> None:
    times: list[float] = []
    for _ in range(20):
        t0 = time.perf_counter()
        r = requests.get(URL, params=PARAMS, timeout=30)
        r.raise_for_status()
        times.append(time.perf_counter() - t0)
    times.sort()
    p95 = times[int(len(times) * 0.95) - 1]
    print(f"samples={len(times)} median={times[len(times)//2]:.3f}s p95={p95:.3f}s")


if __name__ == "__main__":
    main()
