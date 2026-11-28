from atlas_db.session import create_session_factory
from sqlalchemy import text

s = create_session_factory()()
rows = s.execute(
    text(
        """
        SELECT g.code, g.name, gv.area_km2, ST_GeometryType(gv.geom)
        FROM geographies g
        JOIN geography_versions gv ON gv.geography_id = g.id
        WHERE g.code IN ('26030','26018','26001') AND gv.edition = '2024'
        """
    )
).fetchall()
for r in rows:
    print(r)

p = s.execute(
    text(
        """
        SELECT g.code, o.value, o.status
        FROM observations o
        JOIN indicators i ON i.id = o.indicator_id
        JOIN geographies g ON g.id = o.geography_id
        WHERE i.code = 'population_total'
          AND g.code = '26030'
          AND o.period_start = '2020-01-01'
        """
    )
).fetchall()
print("pop", p)

d = s.execute(
    text(
        """
        SELECT g.code, o.value
        FROM observations o
        JOIN indicators i ON i.id = o.indicator_id
        JOIN geographies g ON g.id = o.geography_id
        WHERE i.code = 'population_density'
          AND g.code = '26030'
          AND o.period_start = '2020-01-01'
        """
    )
).fetchall()
print("density", d)
