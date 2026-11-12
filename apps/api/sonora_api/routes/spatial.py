from flask import request
from flask.views import MethodView
from flask_smorest import Blueprint
from sqlalchemy import text

from sonora_api.extensions import SessionLocal

blp = Blueprint("spatial", __name__, description="Spatial queries")


@blp.route("/spatial/within")
class WithinView(MethodView):
    def get(self):
        lon = request.args.get("lon", type=float)
        lat = request.args.get("lat", type=float)
        if lon is None or lat is None:
            return {"message": "lon and lat required"}, 400
        session = SessionLocal()
        try:
            row = session.execute(
                text(
                    """
                    SELECT g.code, g.name
                    FROM geographies g
                    INNER JOIN geography_versions gv ON gv.geography_id = g.id
                    WHERE g.geography_type = 'municipality'
                      AND gv.edition = '2024'
                      AND ST_Contains(gv.geom, ST_SetSRID(ST_MakePoint(:lon, :lat), 4326))
                    LIMIT 1
                    """
                ),
                {"lon": lon, "lat": lat},
            ).first()
        finally:
            session.close()
        if not row:
            return {"municipality": None}
        return {"municipality": {"code": row[0], "name": row[1]}}
