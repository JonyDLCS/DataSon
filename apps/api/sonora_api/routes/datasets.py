from atlas_db.models import Dataset, DatasetVersion, PipelineRun
from flask.views import MethodView
from flask_smorest import Blueprint
from sqlalchemy import select

from sonora_api.extensions import SessionLocal

blp = Blueprint("datasets", __name__, description="Data catalog")


@blp.route("/datasets")
class DatasetsListView(MethodView):
    def get(self):
        session = SessionLocal()
        try:
            datasets = session.scalars(select(Dataset).order_by(Dataset.domain, Dataset.name)).all()
            payload = [
                {
                    "code": d.code,
                    "name": d.name,
                    "domain": d.domain,
                    "coverage": d.coverage,
                    "source_url": d.source_url,
                    "update_frequency": d.update_frequency,
                }
                for d in datasets
            ]
        finally:
            session.close()
        return payload


@blp.route("/datasets/<code>")
class DatasetDetailView(MethodView):
    def get(self, code: str):
        session = SessionLocal()
        try:
            ds = session.scalar(select(Dataset).where(Dataset.code == code))
            if not ds:
                return {"message": "Not found"}, 404
            versions = session.scalars(
                select(DatasetVersion)
                .where(DatasetVersion.dataset_id == ds.id)
                .order_by(DatasetVersion.retrieved_at.desc())
            ).all()
            runs = session.scalars(
                select(PipelineRun)
                .where(PipelineRun.dataset_id == ds.id)
                .order_by(PipelineRun.started_at.desc())
                .limit(5)
            ).all()
        finally:
            session.close()
        return {
            "code": ds.code,
            "name": ds.name,
            "domain": ds.domain,
            "description": ds.description,
            "methodology": ds.methodology,
            "limitations": ds.limitations,
            "license": ds.license,
            "source_url": ds.source_url,
            "versions": [
                {
                    "version": v.version,
                    "retrieved_at": v.retrieved_at.isoformat() if v.retrieved_at else None,
                    "checksum": v.checksum,
                    "geography_edition": v.geography_edition,
                }
                for v in versions
            ],
            "validation_reports": [
                {
                    "pipeline_id": r.pipeline_id,
                    "status": r.status,
                    "completed_at": r.completed_at.isoformat() if r.completed_at else None,
                    "report": r.validation_report,
                }
                for r in runs
                if r.validation_report
            ],
        }
