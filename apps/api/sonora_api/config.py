import os


class Config:
    API_TITLE = "SONORA ATLAS API"
    API_VERSION = "v1"
    OPENAPI_VERSION = "3.0.3"
    OPENAPI_URL_PREFIX = "/"
    OPENAPI_SWAGGER_UI_PATH = "/swagger-ui"
    OPENAPI_SWAGGER_UI_URL = "https://cdn.jsdelivr.net/npm/swagger-ui-dist/"
    # Prefer 127.0.0.1 over localhost — on Windows, localhost can resolve to ::1
    # while Docker PostGIS only listens on IPv4, which hangs the connection.
    SQLALCHEMY_DATABASE_URI = os.getenv(
        "DATABASE_URL",
        "postgresql://atlas:atlas_dev@127.0.0.1:5432/sonora_atlas",
    )
    CACHE_TYPE = "SimpleCache"
    CACHE_DEFAULT_TIMEOUT = 300
    SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret")
