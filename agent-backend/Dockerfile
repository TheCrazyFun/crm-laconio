FROM python:3.12-slim

ARG INSTALL_ANTIGRAVITY_SDK=false

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    AGENT_MODE=docker \
    HOST=0.0.0.0 \
    PORT=8787 \
    AGENT_WORKSPACE=/workspace

WORKDIR /app

COPY requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r /app/requirements.txt \
    && if [ "$INSTALL_ANTIGRAVITY_SDK" = "true" ]; then \
         pip install --no-cache-dir google-antigravity || true; \
       fi

COPY server.py /app/server.py

RUN useradd --create-home --shell /bin/sh appuser \
    && mkdir -p /app/.agent_state /workspace \
    && chown -R appuser:appuser /app /workspace

USER appuser

EXPOSE 8787

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8787/api/ai/health', timeout=3)" || exit 1

CMD ["uvicorn", "server:app", "--host", "0.0.0.0", "--port", "8787", "--proxy-headers"]
