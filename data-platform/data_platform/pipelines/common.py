from __future__ import annotations

import hashlib
import subprocess
from datetime import UTC, datetime
from pathlib import Path

from atlas_db.models import Dataset, DatasetVersion, PipelineRun
from sqlalchemy import select
from sqlalchemy.orm import Session


def git_sha() -> str | None:
    try:
        return (
            subprocess.check_output(["git", "rev-parse", "HEAD"], stderr=subprocess.DEVNULL)
            .decode()
            .strip()
        )
    except Exception:
        return None


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def ensure_dataset_version(
    session: Session,
    dataset_code: str,
    version: str,
    raw_uri: str | None,
    checksum: str | None,
    geography_edition: str | None = None,
) -> DatasetVersion:
    dataset = session.scalar(select(Dataset).where(Dataset.code == dataset_code))
    if not dataset:
        raise RuntimeError(f"Dataset not found: {dataset_code}")
    existing = session.scalar(
        select(DatasetVersion).where(
            DatasetVersion.dataset_id == dataset.id,
            DatasetVersion.version == version,
        )
    )
    if existing:
        return existing
    dv = DatasetVersion(
        dataset_id=dataset.id,
        version=version,
        retrieved_at=datetime.now(UTC),
        raw_uri=raw_uri,
        checksum=checksum,
        pipeline_git_sha=git_sha(),
        geography_edition=geography_edition,
    )
    session.add(dv)
    session.flush()
    return dv


def start_pipeline_run(session: Session, pipeline_id: str, dataset_id: int | None) -> PipelineRun:
    run = PipelineRun(
        pipeline_id=pipeline_id,
        dataset_id=dataset_id,
        started_at=datetime.now(UTC),
        status="running",
    )
    session.add(run)
    session.flush()
    return run


def complete_pipeline_run(
    session: Session,
    run: PipelineRun,
    status: str,
    records: int,
    report: dict | None,
) -> None:
    run.status = status
    run.records_processed = records
    run.completed_at = datetime.now(UTC)
    run.validation_report = report
    session.commit()
