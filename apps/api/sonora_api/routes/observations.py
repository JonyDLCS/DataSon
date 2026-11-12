from flask import request
from flask.views import MethodView
from flask_smorest import Blueprint

from sonora_api.extensions import SessionLocal
from sonora_api.repositories import observations as obs_repo

blp = Blueprint("observations", __name__, description="Historical observations")


@blp.route("/observations")
class ObservationsView(MethodView):
    def get(self):
        indicator = request.args.get("indicator")
        geography = request.args.get("geography")
        if not indicator or not geography:
            return {"message": "indicator and geography are required"}, 400
        session = SessionLocal()
        try:
            series = obs_repo.time_series(session, indicator, geography)
            ind = obs_repo.get_indicator(session, indicator)
        finally:
            session.close()
        if not ind:
            return {"message": "Unknown indicator"}, 404
        return {
            "indicator": {"code": ind.code, "unit": ind.unit, "name": ind.name},
            "geography_code": geography,
            "series": series,
        }
