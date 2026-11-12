FROM python:3.12-slim

WORKDIR /app
RUN pip install uv
COPY pyproject.toml uv.lock* ./
COPY database ./database
COPY apps/api ./apps/api
COPY data-platform ./data-platform
RUN uv sync --all-packages
ENV FLASK_APP=sonora_api.app:create_app
EXPOSE 5000
CMD ["uv", "run", "flask", "run", "--host", "0.0.0.0", "--port", "5000"]
