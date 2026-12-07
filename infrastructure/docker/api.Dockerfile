FROM python:3.12-slim

ENV PYTHONUNBUFFERED=1 \
    UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    PATH="/app/.venv/bin:$PATH" \
    FLASK_APP=sonora_api.app:create_app

WORKDIR /app
RUN pip install --no-cache-dir uv
COPY pyproject.toml uv.lock ./
COPY database ./database
COPY apps/api ./apps/api
COPY data-platform ./data-platform
RUN uv sync --frozen --all-packages --no-dev
COPY infrastructure/docker/bootstrap.py ./infrastructure/docker/bootstrap.py
EXPOSE 5000
CMD ["flask", "run", "--host", "0.0.0.0", "--port", "5000"]
