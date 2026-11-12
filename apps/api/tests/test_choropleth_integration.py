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
