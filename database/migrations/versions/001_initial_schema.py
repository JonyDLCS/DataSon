"""Initial schema with PostGIS and mv_current_observations

Revision ID: 001
Revises:
Create Date: 2026-03-22
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from geoalchemy2 import Geometry
from sqlalchemy.dialects import postgresql

revision: str = "001"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS postgis")

    op.create_table(
        "data_sources",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column("code", sa.String(length=50), nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("institution", sa.String(length=255), nullable=False),
        sa.Column("base_url", sa.Text(), nullable=True),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("code"),
    )
    op.create_table(
        "dimensions",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column("code", sa.String(length=50), nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("code"),
    )
    op.create_table(
        "geographies",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column("code", sa.String(length=30), nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("geography_type", sa.String(length=30), nullable=False),
        sa.Column("parent_id", sa.BigInteger(), nullable=True),
        sa.ForeignKeyConstraint(["parent_id"], ["geographies.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("code", "geography_type", name="uq_geography_code_type"),
    )
    op.create_table(
        "indicators",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column("code", sa.String(length=100), nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("domain", sa.String(length=50), nullable=False),
        sa.Column("unit", sa.String(length=50), nullable=True),
        sa.Column("value_type", sa.String(length=30), nullable=True),
        sa.Column(
            "geographic_resolution",
            sa.String(length=30),
            nullable=False,
            server_default="municipality",
        ),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("methodology", sa.Text(), nullable=True),
        sa.Column("palette_key", sa.String(length=50), nullable=True),
        sa.Column("is_derived", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column("derivation", sa.Text(), nullable=True),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("code"),
    )
    op.create_table(
        "stories",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("slug", sa.String(length=100), nullable=False),
        sa.Column("summary", sa.Text(), nullable=True),
        sa.Column("content_path", sa.String(length=255), nullable=True),
        sa.Column("published_at", sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("slug"),
    )
    op.create_table(
        "datasets",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column("source_id", sa.BigInteger(), nullable=False),
        sa.Column("code", sa.String(length=100), nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("domain", sa.String(length=50), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("license", sa.Text(), nullable=True),
        sa.Column("source_url", sa.Text(), nullable=True),
        sa.Column("coverage", sa.String(length=255), nullable=True),
        sa.Column("update_frequency", sa.String(length=50), nullable=True),
        sa.Column("observation_start", sa.Date(), nullable=True),
        sa.Column("observation_end", sa.Date(), nullable=True),
        sa.Column("methodology", sa.Text(), nullable=True),
        sa.Column("limitations", sa.Text(), nullable=True),
        sa.ForeignKeyConstraint(["source_id"], ["data_sources.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("code"),
    )
    op.create_table(
        "dimension_members",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column("dimension_id", sa.BigInteger(), nullable=False),
        sa.Column("code", sa.String(length=100), nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.ForeignKeyConstraint(["dimension_id"], ["dimensions.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("dimension_id", "code", name="uq_dimension_member"),
    )
    op.create_table(
        "geography_versions",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column("geography_id", sa.BigInteger(), nullable=False),
        sa.Column("edition", sa.String(length=30), nullable=False),
        sa.Column("valid_from", sa.Date(), nullable=True),
        sa.Column("valid_to", sa.Date(), nullable=True),
        sa.Column("area_km2", sa.Numeric(precision=14, scale=4), nullable=True),
        sa.Column(
            "geom",
            Geometry(geometry_type="MULTIPOLYGON", srid=4326, spatial_index=False),
            nullable=True,
        ),
        sa.ForeignKeyConstraint(["geography_id"], ["geographies.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("geography_id", "edition", name="uq_geography_edition"),
    )
    op.create_index(
        "idx_geography_geom",
        "geography_versions",
        ["geom"],
        unique=False,
        postgresql_using="gist",
    )
    op.create_table(
        "dataset_versions",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column("dataset_id", sa.BigInteger(), nullable=False),
        sa.Column("version", sa.String(length=50), nullable=False),
        sa.Column("published_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("retrieved_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("raw_uri", sa.Text(), nullable=True),
        sa.Column("checksum", sa.String(length=64), nullable=True),
        sa.Column("pipeline_git_sha", sa.String(length=40), nullable=True),
        sa.Column("geography_edition", sa.String(length=30), nullable=True),
        sa.ForeignKeyConstraint(["dataset_id"], ["datasets.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("dataset_id", "version", name="uq_dataset_version"),
    )
    op.create_table(
        "pipeline_runs",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column("pipeline_id", sa.String(length=100), nullable=False),
        sa.Column("dataset_id", sa.BigInteger(), nullable=True),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("status", sa.String(length=30), nullable=False),
        sa.Column("records_processed", sa.BigInteger(), nullable=True),
        sa.Column("validation_report", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.ForeignKeyConstraint(["dataset_id"], ["datasets.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_table(
        "observations",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column("indicator_id", sa.BigInteger(), nullable=False),
        sa.Column("geography_id", sa.BigInteger(), nullable=False),
        sa.Column("version_id", sa.BigInteger(), nullable=False),
        sa.Column("period_start", sa.Date(), nullable=False),
        sa.Column("period_end", sa.Date(), nullable=False),
        sa.Column("value", sa.Numeric(precision=20, scale=6), nullable=True),
        sa.Column("status", sa.String(length=30), nullable=False, server_default="observed"),
        sa.Column("dimensions", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column("dimensions_key", sa.String(length=255), nullable=False, server_default=""),
        sa.ForeignKeyConstraint(["geography_id"], ["geographies.id"]),
        sa.ForeignKeyConstraint(["indicator_id"], ["indicators.id"]),
        sa.ForeignKeyConstraint(["version_id"], ["dataset_versions.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "indicator_id",
            "geography_id",
            "period_start",
            "period_end",
            "version_id",
            "dimensions_key",
            name="uq_observation_slice",
        ),
    )
    op.create_index(
        "idx_obs_indicator_geo_period",
        "observations",
        ["indicator_id", "geography_id", "period_start"],
        unique=False,
    )
    op.create_index("idx_obs_dimensions_key", "observations", ["dimensions_key"], unique=False)

    op.execute(
        """
        CREATE MATERIALIZED VIEW mv_current_observations AS
        SELECT DISTINCT ON (
            o.indicator_id, o.geography_id, o.period_start, o.period_end, o.dimensions_key
        )
            o.id,
            o.indicator_id,
            o.geography_id,
            o.version_id,
            o.period_start,
            o.period_end,
            o.value,
            o.status,
            o.dimensions,
            o.dimensions_key
        FROM observations o
        INNER JOIN dataset_versions dv ON dv.id = o.version_id
        ORDER BY
            o.indicator_id,
            o.geography_id,
            o.period_start,
            o.period_end,
            o.dimensions_key,
            dv.retrieved_at DESC,
            o.id DESC
        """
    )
    op.create_index(
        "idx_mv_current_obs_lookup",
        "mv_current_observations",
        ["indicator_id", "period_start", "dimensions_key"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("idx_mv_current_obs_lookup", table_name="mv_current_observations")
    op.execute("DROP MATERIALIZED VIEW IF EXISTS mv_current_observations")
    op.drop_table("observations")
    op.drop_table("pipeline_runs")
    op.drop_table("dataset_versions")
    op.drop_index("idx_geography_geom", table_name="geography_versions")
    op.drop_table("geography_versions")
    op.drop_table("dimension_members")
    op.drop_table("datasets")
    op.drop_table("stories")
    op.drop_table("indicators")
    op.drop_table("geographies")
    op.drop_table("dimensions")
    op.drop_table("data_sources")
