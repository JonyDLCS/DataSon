from atlas_db.models import Story
from flask.views import MethodView
from flask_smorest import Blueprint
from sqlalchemy import select

from sonora_api.extensions import SessionLocal

blp = Blueprint("stories", __name__, description="Data stories")


@blp.route("/stories")
class StoriesListView(MethodView):
    def get(self):
        session = SessionLocal()
        try:
            stories = session.scalars(select(Story).order_by(Story.published_at.desc())).all()
            payload = [
                {
                    "slug": s.slug,
                    "title": s.title,
                    "summary": s.summary,
                    "published_at": s.published_at.isoformat() if s.published_at else None,
                }
                for s in stories
            ]
        finally:
            session.close()
        return payload
