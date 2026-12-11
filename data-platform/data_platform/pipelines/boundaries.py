from __future__ import annotations

import zipfile
from pathlib import Path

import geopandas as gpd
import typer
from atlas_db.models import Dataset, Geography, GeographyVersion
from atlas_db.refresh import refresh_current_observations
from atlas_db.seeds import seed_catalog
from atlas_db.session import create_session_factory
from data_platform.pipelines.common import (
    complete_pipeline_run,
    ensure_dataset_version,
    sha256_file,
    start_pipeline_run,
)
from data_platform.validations.core import ValidationReport, flag
from shapely.geometry import box
from sqlalchemy import select, text

ROOT = Path(__file__).resolve().parents[3]
LOCAL_BOUNDARIES = ROOT / "data" / "raw" / "sonora_municipios.geojson"
BUNDLED_BOUNDARIES = ROOT / "database" / "seeds" / "sonora_municipios.geojson"
BOUNDARIES_EDITION = "2024"
DEMO_BOUNDARIES_URI = "demo://grid"
SONORA_STATE_CODE = "26"
EXPECTED_MUNICIPALITIES = 72

# Official CVEGEO + name for demo grid (subset); full import uses shapefile CVE_MUN / CVEGEO.
SONORA_MUNICIPALITIES = [
    ("26001", "Aconchi"),
    ("26002", "Agua Prieta"),
    ("26003", "Álamos"),
    ("26004", "Altar"),
    ("26005", "Arivechi"),
    ("26006", "Arizpe"),
    ("26007", "Atil"),
    ("26008", "Bacadéhuachi"),
    ("26009", "Bacanora"),
    ("26010", "Bacerac"),
    ("26011", "Bacoachi"),
    ("26012", "Bácum"),
    ("26013", "Banámichi"),
    ("26014", "Baviácora"),
    ("26015", "Bavispe"),
    ("26016", "Benjamín Hill"),
    ("26017", "Caborca"),
    ("26018", "Cajeme"),
    ("26019", "Cananea"),
    ("26020", "Carbó"),
    ("26021", "La Colorada"),
    ("26022", "Cucurpe"),
    ("26023", "Cumpas"),
    ("26024", "Divisaderos"),
    ("26025", "Empalme"),
    ("26026", "Etchojoa"),
    ("26027", "Fronteras"),
    ("26028", "Granados"),
    ("26029", "Guaymas"),
    ("26030", "Hermosillo"),
    ("26031", "Huachinera"),
    ("26032", "Huásabas"),
    ("26033", "Huatabampo"),
    ("26034", "Huépac"),
    ("26035", "Imuris"),
    ("26036", "Magdalena"),
    ("26037", "Mazatán"),
    ("26038", "Moctezuma"),
    ("26039", "Naco"),
    ("26040", "Nácori Chico"),
    ("26041", "Nacozari de García"),
    ("26042", "Navojoa"),
    ("26043", "Nogales"),
    ("26044", "Ónavas"),
    ("26045", "Opodepe"),
    ("26046", "Oquitoa"),
    ("26047", "Pitiquito"),
    ("26048", "Puerto Peñasco"),
    ("26049", "Quiriego"),
    ("26050", "Rayón"),
    ("26051", "Rosario"),
    ("26052", "Sahuaripa"),
    ("26053", "San Felipe de Jesús"),
    ("26054", "San Javier"),
    ("26055", "San Luis Río Colorado"),
    ("26056", "San Miguel de Horcasitas"),
    ("26057", "San Pedro de la Cueva"),
    ("26058", "Santa Ana"),
    ("26059", "Santa Cruz"),
    ("26060", "Sáric"),
    ("26061", "Soyopa"),
    ("26062", "Suaqui Grande"),
    ("26063", "Tepache"),
    ("26064", "Trincheras"),
    ("26065", "Tubutama"),
    ("26066", "Ures"),
    ("26067", "Villa Hidalgo"),
    ("26068", "Villa Pesqueira"),
    ("26069", "Yécora"),
    ("26070", "General Plutarco Elías Calles"),
    ("26071", "Benito Juárez"),
    ("26072", "San Ignacio Río Muerto"),
]


def _load_municipalities(source_path: Path | None) -> gpd.GeoDataFrame:
    if source_path is not None:
        path = source_path
        if not path.is_file():
            raise typer.BadParameter(f"Boundary file not found: {path}", param_hint="--source-path")
        if path.suffix.lower() == ".zip":
            with zipfile.ZipFile(path) as zf:
                shp = next(n for n in zf.namelist() if n.lower().endswith(".shp"))
                return gpd.read_file(f"zip://{path}!{shp}")
        return gpd.read_file(path)

    typer.echo("No shapefile provided — building demo grid geometries for 72 municipalities.")
    features = []
    # Sonora approximate bounding box
    xmin, ymin, xmax, ymax = -115.0, 26.0, -108.5, 32.5
    cols, rows = 9, 8
    dx = (xmax - xmin) / cols
    dy = (ymax - ymin) / rows
    idx = 0
    for code, name in SONORA_MUNICIPALITIES:
        r = idx // cols
        c = idx % cols
        geom = box(xmin + c * dx, ymax - (r + 1) * dy, xmin + (c + 1) * dx, ymax - r * dy)
        features.append({"CVEGEO": code, "NOMGEO": name, "geometry": geom})
        idx += 1
    return gpd.GeoDataFrame(features, crs="EPSG:4326")


def _normalize_columns(gdf: gpd.GeoDataFrame) -> gpd.GeoDataFrame:
    # Prefer full CVEGEO (5 digits) over CVE_MUN (3 digits).
    cols_upper = {c.upper(): c for c in gdf.columns}
    code_col = cols_upper.get("CVEGEO") or cols_upper.get("CVE_MUN") or cols_upper.get("CVE_MPIO")
    name_col = cols_upper.get("NOMGEO") or cols_upper.get("NOM_MUN") or cols_upper.get("NOM_MPIO")
    if not code_col:
        raise RuntimeError(f"No municipality code column in {list(gdf.columns)}")
    gdf["CVEGEO"] = gdf[code_col].astype(str).str.zfill(5)
    # If only 3-digit mun codes, prefix Sonora state.
    if gdf["CVEGEO"].str.len().max() == 3:
        gdf["CVEGEO"] = "26" + gdf["CVEGEO"].str.zfill(3)
    if name_col:
        gdf["NOMGEO"] = gdf[name_col]
    if gdf.crs is None:
        gdf = gdf.set_crs(4326)
    elif gdf.crs.to_epsg() != 4326:
        gdf = gdf.to_crs(4326)
    gdf["geometry"] = gdf.geometry.make_valid()
    return gdf


def run(
    edition: str = BOUNDARIES_EDITION,
    source_path: str | None = None,
    use_demo: bool = False,
) -> None:
    if use_demo:
        raw_path = None
    elif source_path is not None:
        raw_path = Path(source_path)
    else:
        raw_path = LOCAL_BOUNDARIES if LOCAL_BOUNDARIES.is_file() else BUNDLED_BOUNDARIES

    gdf = _normalize_columns(_load_municipalities(raw_path))
    gdf = gdf[gdf["CVEGEO"].str.startswith(SONORA_STATE_CODE)]
    report = ValidationReport(dataset="inegi_marco_geoestadistico")
    report.rows_processed = len(gdf)

    if len(gdf) != EXPECTED_MUNICIPALITIES:
        flag(
            report,
            "geographic",
            f"Expected {EXPECTED_MUNICIPALITIES} municipalities, got {len(gdf)}",
        )

    session_factory = create_session_factory()
    session = session_factory()
    seed_catalog(session)
    dataset = session.scalar(select(Dataset).where(Dataset.code == "inegi_marco_geoestadistico"))
    if not dataset:
        raise RuntimeError("Dataset inegi_marco_geoestadistico missing; run seed-catalog first.")
    run_row = start_pipeline_run(session, "boundaries", dataset.id)

    checksum = sha256_file(raw_path) if raw_path else None
    raw_uri = str(raw_path) if raw_path else DEMO_BOUNDARIES_URI
    version = ensure_dataset_version(
        session,
        "inegi_marco_geoestadistico",
        edition,
        raw_uri,
        checksum,
        geography_edition=edition,
    )
    version.raw_uri = raw_uri
    version.checksum = checksum

    state = session.scalar(
        select(Geography).where(
            Geography.code == SONORA_STATE_CODE,
            Geography.geography_type == "state",
        )
    )
    if not state:
        state = Geography(
            code=SONORA_STATE_CODE,
            name="Sonora",
            geography_type="state",
        )
        session.add(state)
        session.flush()

    for _, row in gdf.iterrows():
        code = str(row["CVEGEO"]).zfill(5)
        if len(code) != 5:
            flag(report, "geographic", f"Invalid code {code}")
            continue
        name = row.get("NOMGEO") or code
        geo = session.scalar(
            select(Geography).where(
                Geography.code == code,
                Geography.geography_type == "municipality",
            )
        )
        if not geo:
            geo = Geography(
                code=code,
                name=name,
                geography_type="municipality",
                parent_id=state.id,
            )
            session.add(geo)
            session.flush()
        else:
            geo.name = name

        wkt = row.geometry.wkt
        area_km2 = session.execute(
            text(
                "SELECT ST_Area(ST_GeomFromText(:wkt, 4326)::geography) / 1000000"
            ),
            {"wkt": wkt},
        ).scalar()

        gv = session.scalar(
            select(GeographyVersion).where(
                GeographyVersion.geography_id == geo.id,
                GeographyVersion.edition == edition,
            )
        )
        if not gv:
            gv = GeographyVersion(geography_id=geo.id, edition=edition)
            session.add(gv)
            session.flush()

        session.execute(
            text(
                """
                UPDATE geography_versions
                SET geom = ST_Multi(ST_GeomFromText(:wkt, 4326)),
                    area_km2 = :area
                WHERE id = :id
                """
            ),
            {"wkt": wkt, "area": area_km2, "id": gv.id},
        )
        report.rows_valid += 1

    session.flush()
    if raw_path is not None:
        result = session.execute(
            text(
                """
                UPDATE observations AS density
                SET value = round(total.value / gv.area_km2, 6)
                FROM observations AS total
                JOIN indicators AS ti ON ti.id = total.indicator_id
                JOIN geography_versions AS gv ON gv.geography_id = total.geography_id
                JOIN geographies AS g ON g.id = total.geography_id
                JOIN dataset_versions AS dv ON dv.id = total.version_id
                JOIN indicators AS di ON di.code = 'population_density'
                WHERE ti.code = 'population_total'
                  AND gv.edition = :edition AND dv.geography_edition = gv.edition
                  AND g.geography_type = 'municipality' AND g.code LIKE '26%'
                  AND gv.area_km2 > 0 AND total.value IS NOT NULL
                  AND density.indicator_id = di.id AND density.status = 'derived'
                  AND density.geography_id = total.geography_id
                  AND density.version_id = total.version_id
                  AND density.period_start = total.period_start
                  AND density.period_end = total.period_end
                  AND density.dimensions_key = total.dimensions_key
                  AND density.value IS DISTINCT FROM round(total.value / nullif(gv.area_km2, 0), 6)
                """
            ),
            {"edition": edition},
        )
        typer.echo(f"Population density observations recalculated: {result.rowcount}")
    refresh_current_observations(session)
    complete_pipeline_run(
        session,
        run_row,
        "succeeded" if report.passed else "succeeded_with_flags",
        report.rows_processed,
        report.to_dict(),
    )
    typer.echo(f"Boundaries loaded: {report.rows_valid}/{report.rows_processed}")
