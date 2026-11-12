from flask import request
from flask.views import MethodView
from flask_smorest import Blueprint

from sonora_api.extensions import SessionLocal
from sonora_api.repositories import observations as obs_repo

blp = Blueprint("compare", __name__, description="Regional comparison")


@blp.route("/compare")
class CompareView(MethodView):
    def get(self):
        geos = request.args.get("geographies", "")
        indicators = request.args.get("indicators", "")
        period = request.args.get("period", "2020")
        geo_codes = [c.strip() for c in geos.split(",") if c.strip()]
        indicator_codes = [c.strip() for c in indicators.split(",") if c.strip()]
        if len(geo_codes) < 2:
            return {"message": "Provide at least two geographies"}, 400
        if not indicator_codes:
            return {"message": "Provide at least one indicator"}, 400

        session = SessionLocal()
        try:
            comparison = []
            for ic in indicator_codes:
                ind = obs_repo.get_indicator(session, ic)
                if not ind:
                    continue
                rows = obs_repo.current_observations_for_period(session, ic, period)
                by_code = {g.code: (g.name, val, status) for g, val, status in rows}
                municipalities = []
                for code in geo_codes:
                    if code not in by_code:
                        municipalities.append({"code": code, "value": None, "status": "missing"})
                        continue
                    name, val, status = by_code[code]
                    municipalities.append(
                        {"code": code, "name": name, "value": val, "status": status}
                    )
                comparison.append(
                    {
                        "indicator": {
                            "code": ind.code,
                            "name": ind.name,
                            "unit": ind.unit,
                        },
                        "period": period,
                        "municipalities": municipalities,
                    }
                )
        finally:
            session.close()
        return {"comparisons": comparison}


@blp.route("/rankings")
class RankingsView(MethodView):
    def get(self):
        indicator = request.args.get("indicator")
        period = request.args.get("period", "2020")
        limit = int(request.args.get("limit", "10"))
        if not indicator:
            return {"message": "indicator is required"}, 400
        session = SessionLocal()
        try:
            rows = obs_repo.current_observations_for_period(session, indicator, period)
            ranked = sorted(
                [
                    {"code": g.code, "name": g.name, "value": v, "status": s}
                    for g, v, s in rows
                    if v is not None
                ],
                key=lambda x: x["value"],
                reverse=True,
            )[:limit]
        finally:
            session.close()
        return {"indicator": indicator, "period": period, "rankings": ranked}


@blp.route("/distribution")
class DistributionView(MethodView):
    def get(self):
        indicator = request.args.get("indicator")
        period = request.args.get("period", "2020")
        if not indicator:
            return {"message": "indicator is required"}, 400
        session = SessionLocal()
        try:
            rows = obs_repo.current_observations_for_period(session, indicator, period)
            values = [v for _, v, _ in rows if v is not None]
            if not values:
                stats = {}
            else:
                values_sorted = sorted(values)
                n = len(values_sorted)
                stats = {
                    "count": n,
                    "min": values_sorted[0],
                    "max": values_sorted[-1],
                    "median": values_sorted[n // 2],
                    "values": values_sorted,
                }
        finally:
            session.close()
        return {"indicator": indicator, "period": period, "distribution": stats}
