import os

import pytest
from sonora_api.app import create_app

pytestmark = pytest.mark.skipif(
    not os.getenv("DATABASE_URL"),
    reason="DATABASE_URL required for integration tests",
)


@pytest.fixture
def client():
    app = create_app()
    app.config["TESTING"] = True
    return app.test_client()


def test_choropleth_after_seed(client):
    res = client.get("/api/v1/map/choropleth?indicator=population_density&period=2020")
    if res.status_code == 404:
        pytest.skip("No data loaded")
    assert res.status_code == 200
    body = res.get_json()
    assert body["indicator"]["code"] == "population_density"
    assert "class_breaks" in body


def test_population_density_uses_municipal_area(client):
    url = "/api/v1/map/choropleth/series?indicator="
    total = client.get(url + "population_total")
    density = client.get(url + "population_density")
    if total.status_code == 404 or density.status_code == 404:
        pytest.skip("Population indicators are unavailable")
    assert total.status_code == density.status_code == 200

    boundaries = client.get("/api/v1/geographies/boundaries")
    assert boundaries.status_code == 200
    areas = {
        f["properties"]["code"]: f["properties"]["area_km2"]
        for f in boundaries.get_json()["features"]
    }
    totals = {row["code"]: row["values"] for row in total.get_json()["geographies"]}
    rows = density.get_json()["geographies"]
    if not rows:
        pytest.skip("Population density has not been imported")

    for row in rows:
        for period, cell in row["values"].items():
            if cell["status"] == "derived":
                expected = totals[row["code"]][period]["value"] / float(areas[row["code"]])
                assert cell["value"] == pytest.approx(expected, abs=1e-6)
