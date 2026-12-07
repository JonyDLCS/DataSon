import json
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


def test_choropleth_series_shape(client):
    res = client.get("/api/v1/map/choropleth/series?indicator=population_density")
    if res.status_code == 404:
        pytest.skip("No data loaded")
    assert res.status_code == 200
    assert "Cache-Control" in res.headers
    assert "ETag" in res.headers
    body = res.get_json()
    assert body["indicator"]["code"] == "population_density"
    assert "periods" in body
    assert "geographies" in body
    if body["geographies"]:
        g0 = body["geographies"][0]
        assert "values" in g0
        for period in body["periods"]:
            if period in g0["values"]:
                assert "value" in g0["values"][period]


def test_choropleth_etag_304(client):
    first = client.get("/api/v1/map/choropleth?indicator=population_density&period=2020")
    if first.status_code == 404:
        pytest.skip("No data loaded")
    etag = first.headers.get("ETag")
    assert etag
    second = client.get(
        "/api/v1/map/choropleth?indicator=population_density&period=2020",
        headers={"If-None-Match": etag},
    )
    assert second.status_code == 304