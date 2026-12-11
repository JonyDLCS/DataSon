import logging

import pytest
from sonora_api import app as app_module
from sonora_api.app import create_app, log_werkzeug_request


@pytest.fixture
def client():
    app = create_app()
    app.config["TESTING"] = True
    return app.test_client()


def test_health(client):
    res = client.get("/health")
    assert res.status_code in (200, 503)
    body = res.get_json()
    assert body["service"] == "datason-api"
    assert "database" in body


def test_failed_health_hides_database_error(client, monkeypatch, caplog):
    def fail():
        raise RuntimeError("private database diagnostics")

    monkeypatch.setattr(app_module.engine, "connect", fail)
    response = client.get("/health")
    assert response.status_code == 503
    assert response.get_json()["database"] == "unavailable"
    assert "private database diagnostics" not in response.get_data(as_text=True)
    assert "Database health check failed" in caplog.text


@pytest.mark.parametrize(
    ("address", "path", "status", "should_log"),
    [
        ("127.0.0.1", "/health", "200", False),
        ("127.0.0.1", "/health", "503", True),
        ("127.0.0.1", "/api/v1/indicators", "200", True),
        ("192.0.2.1", "/health", "200", True),
    ],
)
def test_werkzeug_access_log_filter(address, path, status, should_log):
    record = logging.LogRecord(
        "werkzeug",
        logging.INFO,
        "",
        0,
        f'{address} - - [date] "%s" %s %s',
        (f"GET {path} HTTP/1.1", status, "-"),
        None,
    )
    assert log_werkzeug_request(record) is should_log
