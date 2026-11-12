import pytest
from sonora_api.app import create_app


@pytest.fixture
def client():
    app = create_app()
    app.config["TESTING"] = True
    return app.test_client()


def test_health(client):
    res = client.get("/health")
    assert res.status_code in (200, 503)
    body = res.get_json()
    assert body["service"] == "sonora-atlas-api"
    assert "database" in body
