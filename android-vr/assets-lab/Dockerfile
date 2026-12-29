FROM python:3.12-slim AS download
WORKDIR /lab
COPY tools.json fetch_tools.py ./
RUN python fetch_tools.py

FROM python:3.12-slim
WORKDIR /lab
COPY --from=download /opt/asset-tools /opt/asset-tools
COPY manifest.json tools.json run.py validate_glb.py ./
COPY models/ ./models/
ENV HOME=/tmp PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
USER 1000:1000
ENTRYPOINT ["python","/lab/run.py"]
