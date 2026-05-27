#!/bin/sh
# Run by cron: execute calculate_metrics as app
echo "[$(date '+%Y-%m-%d %H:%M:%S')] cron triggered calculate_metrics" >> /app/metrics.log
exec su -s /bin/sh app -c 'cd /app && ./calculate_metrics >> /app/metrics.log 2>&1'
