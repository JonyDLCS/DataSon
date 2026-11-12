from __future__ import annotations

import enum
from datetime import date, datetime
from typing import Any

from geoalchemy2 import Geometry
from sqlalchemy import (
    BigInteger,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from atlas_db.base import Base


class ObservationStatus(str, enum.Enum):
    OBSERVED = "observed"
    ESTIMATED = "estimated"
    DERIVED = "derived"
    PROVISIONAL = "provisional"
    REVISED = "revised"


class DataSource(Base):
    __tablename__ = "data_sources"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    code: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    institution: Mapped[str] = mapped_column(String(255), nullable=False)
    base_url: Mapped[str | None] = mapped_column(Text)

    datasets: Mapped[list[Dataset]] = relationship(back_populates="source")


class Dataset(Base):
    __tablename__ = "datasets"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    source_id: Mapped[int] = mapped_column(ForeignKey("data_sources.id"), nullable=False)
    code: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    domain: Mapped[str] = mapped_column(String(50), nullable=False)
    description: Mapped[str | None] = mapped_column(Text)
    license: Mapped[str | None] = mapped_column(String(100))
    source_url: Mapped[str | None] = mapped_column(Text)
    coverage: Mapped[str | None] = mapped_column(String(255))
    update_frequency: Mapped[str | None] = mapped_column(String(50))
    observation_start: Mapped[date | None] = mapped_column(Date)
    observation_end: Mapped[date | None] = mapped_column(Date)
    methodology: Mapped[str | None] = mapped_column(Text)
    limitations: Mapped[str | None] = mapped_column(Text)

    source: Mapped[DataSource] = relationship(back_populates="datasets")
    versions: Mapped[list[DatasetVersion]] = relationship(back_populates="dataset")


class DatasetVersion(Base):
    __tablename__ = "dataset_versions"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    dataset_id: Mapped[int] = mapped_column(ForeignKey("datasets.id"), nullable=False)
    version: Mapped[str] = mapped_column(String(50), nullable=False)
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    retrieved_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    raw_uri: Mapped[str | None] = mapped_column(Text)
    checksum: Mapped[str | None] = mapped_column(String(64))
    pipeline_git_sha: Mapped[str | None] = mapped_column(String(40))
    geography_edition: Mapped[str | None] = mapped_column(String(30))

    dataset: Mapped[Dataset] = relationship(back_populates="versions")

    __table_args__ = (UniqueConstraint("dataset_id", "version", name="uq_dataset_version"),)


class Geography(Base):
    __tablename__ = "geographies"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    code: Mapped[str] = mapped_column(String(30), nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    geography_type: Mapped[str] = mapped_column(String(30), nullable=False)
    parent_id: Mapped[int | None] = mapped_column(ForeignKey("geographies.id"))

    parent: Mapped[Geography | None] = relationship(remote_side=[id])
    versions: Mapped[list[GeographyVersion]] = relationship(back_populates="geography")

    __table_args__ = (
        UniqueConstraint("code", "geography_type", name="uq_geography_code_type"),
    )


class GeographyVersion(Base):
    __tablename__ = "geography_versions"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    geography_id: Mapped[int] = mapped_column(ForeignKey("geographies.id"), nullable=False)
    edition: Mapped[str] = mapped_column(String(30), nullable=False)
    valid_from: Mapped[date | None] = mapped_column(Date)
    valid_to: Mapped[date | None] = mapped_column(Date)
    area_km2: Mapped[float | None] = mapped_column(Numeric(14, 4))
    geom = mapped_column(Geometry(geometry_type="MULTIPOLYGON", srid=4326))

    geography: Mapped[Geography] = relationship(back_populates="versions")

    __table_args__ = (
        UniqueConstraint("geography_id", "edition", name="uq_geography_edition"),
        Index("idx_geography_geom", "geom", postgresql_using="gist"),
    )


class Indicator(Base):
    __tablename__ = "indicators"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    code: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    domain: Mapped[str] = mapped_column(String(50), nullable=False)
    unit: Mapped[str | None] = mapped_column(String(50))
    value_type: Mapped[str | None] = mapped_column(String(30))
    geographic_resolution: Mapped[str] = mapped_column(String(30), default="municipality")
    description: Mapped[str | None] = mapped_column(Text)
    methodology: Mapped[str | None] = mapped_column(Text)
    palette_key: Mapped[str | None] = mapped_column(String(50))
    is_derived: Mapped[bool] = mapped_column(default=False)
    derivation: Mapped[str | None] = mapped_column(Text)


class Dimension(Base):
    __tablename__ = "dimensions"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    code: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text)

    members: Mapped[list[DimensionMember]] = relationship(back_populates="dimension")


class DimensionMember(Base):
    __tablename__ = "dimension_members"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    dimension_id: Mapped[int] = mapped_column(ForeignKey("dimensions.id"), nullable=False)
    code: Mapped[str] = mapped_column(String(100), nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)

    dimension: Mapped[Dimension] = relationship(back_populates="members")

    __table_args__ = (
        UniqueConstraint("dimension_id", "code", name="uq_dimension_member"),
    )


class Observation(Base):
    __tablename__ = "observations"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    indicator_id: Mapped[int] = mapped_column(ForeignKey("indicators.id"), nullable=False)
    geography_id: Mapped[int] = mapped_column(ForeignKey("geographies.id"), nullable=False)
    version_id: Mapped[int] = mapped_column(ForeignKey("dataset_versions.id"), nullable=False)
    period_start: Mapped[date] = mapped_column(Date, nullable=False)
    period_end: Mapped[date] = mapped_column(Date, nullable=False)
    value: Mapped[float | None] = mapped_column(Numeric(20, 6))
    status: Mapped[str] = mapped_column(String(30), default=ObservationStatus.OBSERVED.value)
    dimensions: Mapped[dict[str, Any] | None] = mapped_column(JSONB)
    dimensions_key: Mapped[str] = mapped_column(String(255), default="", nullable=False)

    __table_args__ = (
        UniqueConstraint(
            "indicator_id",
            "geography_id",
            "period_start",
            "period_end",
            "version_id",
            "dimensions_key",
            name="uq_observation_slice",
        ),
        Index(
            "idx_obs_indicator_geo_period",
            "indicator_id",
            "geography_id",
            "period_start",
        ),
        Index("idx_obs_dimensions_key", "dimensions_key"),
    )


class PipelineRun(Base):
    __tablename__ = "pipeline_runs"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    pipeline_id: Mapped[str] = mapped_column(String(100), nullable=False)
    dataset_id: Mapped[int | None] = mapped_column(ForeignKey("datasets.id"))
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    status: Mapped[str] = mapped_column(String(30), nullable=False)
    records_processed: Mapped[int | None] = mapped_column(BigInteger)
    validation_report: Mapped[dict[str, Any] | None] = mapped_column(JSONB)


class Story(Base):
    __tablename__ = "stories"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    slug: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    summary: Mapped[str | None] = mapped_column(Text)
    content_path: Mapped[str | None] = mapped_column(String(255))
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
