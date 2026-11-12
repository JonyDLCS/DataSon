from sqlalchemy import text
from sqlalchemy.orm import Session


def refresh_current_observations(session: Session) -> None:
    session.execute(text("REFRESH MATERIALIZED VIEW mv_current_observations"))
    session.commit()
