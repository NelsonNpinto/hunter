# syntax=docker/dockerfile:1.6
FROM python:3.12-slim AS base

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

# System deps for psycopg / psycopg2 build + iconv for UTF-16 requirements file
RUN apt-get update && apt-get install -y --no-install-recommends \
        build-essential \
        libpq-dev \
        gcc \
        curl \
    && rm -rf /var/lib/apt/lists/*

# requirements.txt in this repo is UTF-16 LE with CRLF; normalize to UTF-8 LF for pip

COPY requirements.txt .

RUN iconv -f UTF-16LE -t UTF-8 requirements.txt \
    | tr -d '\r' \
    | grep -iv -E "^(pywin32)" \
> requirements.docker.txt \
&& pip install --no-cache-dir -r requirements.docker.txt

COPY . /app

EXPOSE 8000

CMD ["python", "-m", "uvicorn", "app.stakc_loic_manager.main:app", "--host", "0.0.0.0", "--port", "8000"]
