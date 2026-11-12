from flask_smorest import Api

from sonora_api.routes.compare import blp as compare_blp
from sonora_api.routes.datasets import blp as datasets_blp
from sonora_api.routes.geographies import blp as geographies_blp
from sonora_api.routes.indicators import blp as indicators_blp
from sonora_api.routes.map import blp as map_blp
from sonora_api.routes.observations import blp as observations_blp
from sonora_api.routes.spatial import blp as spatial_blp
from sonora_api.routes.stories import blp as stories_blp


def register_blueprints(api: Api) -> None:
    api.register_blueprint(geographies_blp, url_prefix="/api/v1")
    api.register_blueprint(indicators_blp, url_prefix="/api/v1")
    api.register_blueprint(observations_blp, url_prefix="/api/v1")
    api.register_blueprint(map_blp, url_prefix="/api/v1")
    api.register_blueprint(compare_blp, url_prefix="/api/v1")
    api.register_blueprint(datasets_blp, url_prefix="/api/v1")
    api.register_blueprint(stories_blp, url_prefix="/api/v1")
    api.register_blueprint(spatial_blp, url_prefix="/api/v1")
