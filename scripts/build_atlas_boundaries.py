"""Build the versioned GeoJSON served by the atlas frontend."""

import json
from pathlib import Path

import shapely
from shapely.geometry import mapping, shape

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "database/seeds/sonora_municipios.geojson"
OUTPUT = ROOT / "apps/web/public/geography/sonora-municipalities-2024-v1.geojson"
SIMPLIFICATION_TOLERANCE = 0.0006  # Degrees, roughly 67 m of latitude.
COORDINATE_GRID = 0.00001


def main() -> None:
    source = json.loads(SOURCE.read_text(encoding="utf-8"))
    features = sorted(source["features"], key=lambda feature: feature["properties"]["cvegeo"])
    expected_codes = [f"26{code:03d}" for code in range(1, 73)]
    if [feature["properties"]["cvegeo"] for feature in features] != expected_codes:
        raise ValueError("Expected one feature per Sonora municipality.")

    geometries = [shape(feature["geometry"]) for feature in features]
    if not shapely.is_valid(geometries).all() or not shapely.coverage_is_valid(geometries):
        raise ValueError("Source municipality polygons must form a valid coverage.")

    # Simplify shared borders together so neighboring municipalities still meet.
    simplified = shapely.coverage_simplify(geometries, SIMPLIFICATION_TOLERANCE)
    simplified = shapely.set_precision(simplified, COORDINATE_GRID)
    simplified = shapely.transform(simplified, lambda coords: coords.round(5))
    if shapely.is_empty(simplified).any() or not shapely.coverage_is_valid(simplified):
        raise ValueError("Simplification must preserve every municipality and its shared borders.")

    simplified = shapely.orient_polygons(simplified)
    centers = shapely.point_on_surface(simplified)
    centers = shapely.transform(centers, lambda coords: coords.round(5))
    output_features = [
        {
            "type": "Feature",
            "properties": {
                "code": feature["properties"]["cvegeo"],
                "name": feature["properties"]["nomgeo"],
                "centroid": mapping(center),
            },
            "geometry": mapping(geometry),
        }
        for feature, geometry, center in zip(features, simplified, centers, strict=True)
    ]

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    output = {"type": "FeatureCollection", "features": output_features}
    payload = json.dumps(output, ensure_ascii=False, separators=(",", ":"))
    OUTPUT.write_bytes((payload + "\n").encode())


if __name__ == "__main__":
    main()
