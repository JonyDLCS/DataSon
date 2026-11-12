from __future__ import annotations

import os
from typing import Any

import requests

INDICATORS_BASE = (
    "https://www.inegi.org.mx/app/api/indicadores/desarrolladores/jsonxml/INDICATOR"
)


def fetch_indicator_series(
    indicator_id: str,
    area_code: str,
    token: str | None = None,
) -> list[dict[str, Any]]:
    """
    Fetch INEGI Banco de Indicadores series for one geographic area.
    area_code examples: national '00', state '26', municipality CVEGEO e.g. '26030'.
    Geography is encoded in the path, not as a query parameter.
    """
    token = token or os.getenv("INEGI_TOKEN", "")
    if not token:
        return []
    url = (
        f"{INDICATORS_BASE}/{indicator_id}/es/{area_code}/false/BISE/2.0/{token}"
        "?type=JSON"
    )
    resp = requests.get(url, timeout=60)
    resp.raise_for_status()
    payload = resp.json()
    series = []
    for item in payload if isinstance(payload, list) else payload.get("Series", []):
        observations = item.get("OBSERVATIONS") or item.get("OBSERVACIONES") or []
        for obs in observations:
            series.append(
                {
                    "period": obs.get("TIME_PERIOD") or obs.get("TIME_PERIOD_ID"),
                    "value": obs.get("OBS_VALUE") or obs.get("OBSERVATION"),
                }
            )
    return series


# Censo población total municipal — indicator used in demos; verify via API spike.
POPULATION_INDICATOR_ID = "1002000004"
