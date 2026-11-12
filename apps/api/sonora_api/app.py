from flask import Flask
from flask_smorest import Api

from sonora_api.config import Config
from sonora_api.extensions import SessionLocal, cache


def create_app(config_class=Config) -> Flask:
    app = Flask(__name__)
    app.config.from_object(config_class)
    cache.init_app(app)

    api = Api(app)
    from sonora_api.routes import register_blueprints

    register_blueprints(api)

    @app.teardown_appcontext
    def shutdown_session(_exc=None):
        SessionLocal.remove()

    @app.get("/health")
    def health():
        return {"status": "ok", "service": "sonora-atlas-api"}

    return app
