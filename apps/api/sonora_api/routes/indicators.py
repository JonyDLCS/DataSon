from flask import request
from flask.views import MethodView
from flask_smorest import Blueprint

from sonora_api.extensions import SessionLocal
from sonora_api.repositories import observations as obs_repo

blp = Blueprint("indicators", __name__, description="Indicator catalog")


@blp.route("/indicators")
class IndicatorsListView(MethodView):
    def get(self):
        domain = request.args.get("domain")
        session = SessionLocal()
        try:
            indicators = obs_repo.list_indicators(session, domain)
            periods_map = obs_repo.periods_by_indicator(session)
            payload = []
            for ind in indicators:
                periods = periods_map.get(ind.code, [])
                payload.append(
                    {
                        "code": ind.code,
                        "name": ind.name,
                        "domain": ind.domain,
                        "unit": ind.unit,
                        "palette_key": ind.palette_key,
                        "geographic_resolution": ind.geographic_resolution,
                        "is_derived": ind.is_derived,
                        "available_periods": periods,
                    }
                )
        finally:
            session.close()
        return payload


@blp.route("/indicators/<code>")
class IndicatorDetailView(MethodView):
    def get(self, code: str):
        session = SessionLocal()
        try:
            ind = obs_repo.get_indicator(session, code)
            if not ind:
                return {"message": "Not found"}, 404
            periods = obs_repo.available_periods(session, code)
            prov = obs_repo.provenance_for_indicator(session, code)
        finally:
            session.close()
        return {
            "code": ind.code,
            "name": ind.name,
            "domain": ind.domain,
            "unit": ind.unit,
            "description": ind.description,
            "methodology": ind.methodology,
            "palette_key": ind.palette_key,
            "is_derived": ind.is_derived,
            "derivation": ind.derivation,
            "available_periods": periods,
            "provenance": prov,
        }
