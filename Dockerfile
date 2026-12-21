FROM python:3.13-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 RELAY_DATA=/data RELAY_NOTES=/notes RELAY_BIND=0.0.0.0
WORKDIR /app
RUN pip install --no-cache-dir qrcode==8.2
COPY accounts.py replica.py server.py relay_api.py relay_mcp.py ./
COPY dist/ ./dist/
RUN grep -q 'content="beta10"' dist/index.html && test -s dist/scenery.js && test -s dist/appearance.js
USER 1000:1000
EXPOSE 8787
CMD ["python", "server.py"]
