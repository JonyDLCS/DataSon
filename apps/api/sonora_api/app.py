from flask import Flask
from flask_compress import Compress
from flask_smorest import Api
from sqlalchemy import text

from sonora_api.config import Config
from sonora_api.extensions import SessionLocal, cache, engine


def create_app(config_class=Config) -> Flask:
    app = Flask(__name__)
    app.config.from_object(config_class)
    app.config.setdefault("COMPRESS_MIMETYPES", ["application/json"])
    cache.init_app(app)
    Compress(app)

    api = Api(app)
    from sonora_api.routes import register_blueprints

    register_blueprints(api)

    @app.teardown_appcontext
    def shutdown_session(_exc=None):
        SessionLocal.remove()

    @app.get("/health")
    def health():
        payload = {"status": "ok", "service": "sonora-atlas-api"}
        try:
            with engine.connect() as conn:
                conn.execute(text("SELECT 1"))
                postgis = conn.execute(text("SELECT PostGIS_Version()")).scalar()
            payload["database"] = "connected"
            payload["postgis"] = postgis
        except Exception as exc:
            return {**payload, "status": "degraded", "database": str(exc)}, 503
        return payload

    return app
