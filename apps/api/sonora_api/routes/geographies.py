from flask import request
from flask.views import MethodView
from flask_smorest import Blueprint

from sonora_api.extensions import SessionLocal
from sonora_api.repositories import geographies as geo_repo
from sonora_api.services.http_cache import cache_successful

blp = Blueprint(
    "geographies",
    __name__,
    description="Geographic entities and boundaries",
)


@blp.route("/geographies")
class GeographiesListView(MethodView):
    def get(self):
        geo_type = request.args.get("type", "municipality")
        session = SessionLocal()
        try:
            items = geo_repo.list_geographies(session, geo_type)
        finally:
            session.close()
        return items


@blp.route("/geographies/boundaries")
class BoundariesView(MethodView):
    @cache_successful(timeout=60)
    def get(self):
        geo_type = request.args.get("type", "municipality")
        edition = request.args.get("edition", "2024")
        # Optional: ?tolerance=0.0003 — lower = more detailed municipal borders
        raw_tol = request.args.get("tolerance", type=float) or 0.0003
        tolerance = max(0.00005, min(0.01, raw_tol))
        session = SessionLocal()
        try:
            data = geo_repo.boundaries_geojson(
                session, geo_type, edition, tolerance=tolerance
            )
        finally:
            session.close()
        return data


@blp.route("/geographies/<code>")
class GeographyDetailView(MethodView):
    def get(self, code: str):
        session = SessionLocal()
        try:
            geo = geo_repo.get_geography(session, code)
        finally:
            session.close()
        if not geo:
            return {"message": "Not found"}, 404
        return {
            "code": geo.code,
            "name": geo.name,
            "geography_type": geo.geography_type,
        }
