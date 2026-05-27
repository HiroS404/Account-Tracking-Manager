#!/bin/sh
# Export container env vars into /etc/environment so cron jobs can see them
# (cron does not inherit the process environment; Debian cron reads /etc/environment)
printenv | grep -v '^_=' > /etc/environment

# Ensure log file exists and is writable by the app user
# (/app is owned by root:root from WORKDIR; the app user can't create files there)
touch /app/metrics.log && chown app:app /app/metrics.log

# Tail the log file to stdout so output appears in docker compose logs
tail -f /app/metrics.log &

# Copy schedule from mount into /etc/cron.d; strip CRLF so cron parses the job
if [ -f /scripts/metrics-cron ]; then
  sed 's/\r$//' /scripts/metrics-cron > /etc/cron.d/metrics && chmod 644 /etc/cron.d/metrics
fi
exec cron -f
