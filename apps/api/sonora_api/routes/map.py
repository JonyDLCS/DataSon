from flask import request
from flask.views import MethodView
from flask_smorest import Blueprint

from sonora_api.extensions import SessionLocal
from sonora_api.repositories import observations as obs_repo
from sonora_api.services.breaks import competition_ranks, quantile_breaks
from sonora_api.services.http_cache import cache_successful

blp = Blueprint("map", __name__, description="Map visualization data")


@blp.route("/map/choropleth")
class ChoroplethView(MethodView):
    @cache_successful(timeout=300)
    def get(self):
        indicator = request.args.get("indicator")
        period = request.args.get("period")
        if not indicator or not period:
            return {"message": "indicator and period are required"}, 400

        session = SessionLocal()
        try:
            ind = obs_repo.get_indicator(session, indicator)
            if not ind:
                return {"message": "Unknown indicator"}, 404

            rows = obs_repo.current_observations_for_period(session, indicator, period)
            all_vals = obs_repo.all_values_for_indicator(session, indicator)
            breaks = quantile_breaks(all_vals, 5)
            prov = obs_repo.provenance_for_indicator(session, indicator)

            geographies = []
            missing = []
            numeric_vals = [v for _, v, _ in rows if v is not None]
            ranks = competition_ranks(numeric_vals, reverse=True)
            for geo, value, status in rows:
                if value is None:
                    missing.append(geo.code)
                geographies.append(
                    {
                        "code": geo.code,
                        "name": geo.name,
                        "value": value,
                        "status": status,
                        "rank": ranks.get(value) if value is not None else None,
                    }
                )
        finally:
            session.close()

        return {
            "indicator": {
                "code": ind.code,
                "name": ind.name,
                "unit": ind.unit,
                "palette_key": ind.palette_key,
            },
            "period": period,
            "class_breaks": breaks,
            "geographies": geographies,
            "missing_codes": missing,
            "metadata": {"provenance": prov, "status": "published"},
        }


def _build_choropleth_series(session, indicator: str):
    ind = obs_repo.get_indicator(session, indicator)
    if not ind:
        return None
    raw = obs_repo.observations_all_periods(session, indicator)
    periods = sorted({p for _, _, p, _, _ in raw})
    by_geo: dict[str, dict] = {}
    values_by_period: dict[str, list[float]] = {p: [] for p in periods}

    for code, name, period, value, status in raw:
        if code not in by_geo:
            by_geo[code] = {"code": code, "name": name, "values": {}}
        by_geo[code]["values"][period] = {
            "value": value,
            "status": status,
            "rank": None,
        }
        if value is not None:
            values_by_period[period].append(value)

    for period in periods:
        ranks = competition_ranks(values_by_period[period], reverse=True)
        for geo in by_geo.values():
            cell = geo["values"].get(period)
            if cell and cell["value"] is not None:
                cell["rank"] = ranks.get(cell["value"])

    all_vals = obs_repo.all_values_for_indicator(session, indicator)
    breaks = quantile_breaks(all_vals, 5)
    prov = obs_repo.provenance_for_indicator(session, indicator)

    return {
        "indicator": {
            "code": ind.code,
            "name": ind.name,
            "unit": ind.unit,
            "palette_key": ind.palette_key,
        },
        "periods": periods,
        "class_breaks": breaks,
        "geographies": list(by_geo.values()),
        "metadata": {"provenance": prov, "status": "published"},
    }


@blp.route("/map/choropleth/series")
class ChoroplethSeriesView(MethodView):
    @cache_successful(timeout=300)
    def get(self):
        indicator = request.args.get("indicator")
        if not indicator:
            return {"message": "indicator is required"}, 400
        session = SessionLocal()
        try:
            payload = _build_choropleth_series(session, indicator)
        finally:
            session.close()
        if not payload:
            return {"message": "Unknown indicator"}, 404
        return payload


@blp.route("/map/layers")
class MapLayersView(MethodView):
    def get(self):
        return {
            "layers": [
                {
                    "id": "indicator",
                    "name": "Selected indicator",
                    "type": "choropleth",
                },
                {
                    "id": "boundaries",
                    "name": "Municipal boundaries",
                    "type": "line",
                    "edition": "2024",
                },
            ]
        }
