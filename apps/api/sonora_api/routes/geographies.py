from flask import jsonify, request
from flask.views import MethodView
from flask_smorest import Blueprint

from sonora_api.extensions import SessionLocal, cache
from sonora_api.repositories import geographies as geo_repo

blp = Blueprint(
    "geographies",
    __name__,
    description="Geographic entities and boundaries",
)


@blp.route("/geographies/boundaries")
class BoundariesView(MethodView):
    @cache.cached(timeout=3600, query_string=True)
    def get(self):
        geo_type = request.args.get("type", "municipality")
        edition = request.args.get("edition", "2024")
        session = SessionLocal()
        try:
            data = geo_repo.boundaries_geojson(session, geo_type, edition)
        finally:
            session.close()
        return jsonify(data)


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
