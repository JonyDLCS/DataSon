from flask import request
from flask.views import MethodView
from flask_smorest import Blueprint

from sonora_api.extensions import SessionLocal
from sonora_api.repositories import observations as obs_repo
from sonora_api.services.breaks import quantile_breaks, rank_value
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
            for geo, value, status in rows:
                if value is None:
                    missing.append(geo.code)
                geographies.append(
                    {
                        "code": geo.code,
                        "name": geo.name,
                        "value": value,
                        "status": status,
                        "rank": rank_value(value, numeric_vals, reverse=True),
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


@blp.route("/map/layers")
class MapLayersView(MethodView):
    def get(self):
        return {
            "layers": [
                {
                    "id": "municipalities",
                    "name": "Municipal boundaries",
                    "type": "choropleth",
                    "edition": "2024",
                },
                {
                    "id": "roads",
                    "name": "Road network",
                    "type": "vector",
                    "source": "osm",
                    "status": "optional",
                },
                {
                    "id": "protected_areas",
                    "name": "Protected natural areas",
                    "type": "polygon",
                    "domain": "environment",
                },
                {
                    "id": "drought",
                    "name": "Drought monitor",
                    "type": "polygon",
                    "domain": "environment",
                },
                {
                    "id": "reservoirs",
                    "name": "Reservoirs",
                    "type": "point",
                    "domain": "environment",
                },
            ]
        }
