# Modifications (uncommitted / metrics job + cron work)

This document lists all files that were added or changed for the metrics job, metrics-cron container, and related frontend/scripts work, **with the exact lines changed or added**. Use it as a checklist for what to commit or to re-apply on another branch.

---

## 1. backend/Dockerfile

**Lines changed / added:**

**1a. Production stage (lines 54–55)** — changed to named stage:

```dockerfile
# Production stage (default image for backend and metrics-job)
FROM debian:bookworm-slim AS runner
```

**1b. After `COPY ... config.json` (lines 72–78)** — added ETL binary copies:

```dockerfile
# ETL and snapshot executables (run via docker compose run metrics-job or manually)
COPY --from=builder --chown=app:app /app/build/sync_accounts .
COPY --from=builder --chown=app:app /app/build/sync_roles .
COPY --from=builder --chown=app:app /app/build/sync_projects .
COPY --from=builder --chown=app:app /app/build/sync_requisitions .
COPY --from=builder --chown=app:app /app/build/sync_contractors .
COPY --from=builder --chown=app:app /app/build/calculate_metrics .
```

**1c. After `EXPOSE 80` (lines 88–91)** — added uploads dir and user switch before CMD:

```dockerfile
USER root
RUN mkdir -p ./uploads/tmp && chown -R 1000:1000 ./uploads

USER app
```

**1d. After `CMD ["./main"]` (lines 94–106)** — added cron-runner stage and default target:

```dockerfile
# Cron runner stage (for metrics-cron service; schedule via mounted /etc/cron.d)
FROM runner AS cron-runner
USER root
RUN apt-get update && apt-get install -y --no-install-recommends cron \
    && rm -rf /var/lib/apt/lists/*
COPY scripts/cron-debug-entrypoint.sh scripts/run-metrics-with-debug.sh /app/
RUN sed -i 's/\r$//' /app/cron-debug-entrypoint.sh /app/run-metrics-with-debug.sh \
    && chmod +x /app/cron-debug-entrypoint.sh /app/run-metrics-with-debug.sh
ENTRYPOINT ["/app/cron-debug-entrypoint.sh"]

# Default target: same as runner (for backend and metrics-job)
FROM runner
```

---

## 2. docker-compose.yml

**Lines added:** Inserted after the `backend` service (before `frontend`), lines 47–91.

**metrics-job service:**

```yaml
  metrics-job:
    build:
      context: .
      dockerfile: backend/Dockerfile
    env_file:
      - .env
    environment:
      TARGET_DB_HOST: postgres
      SOURCE_DB_HOST: postgres
      TARGET_DB_PORT: ${TARGET_DB_PORT:-5432}
      SOURCE_DB_PORT: ${SOURCE_DB_PORT:-5432}
      TARGET_DB_USER: ${POSTGRES_USER}
      TARGET_DB_PASSWORD: ${POSTGRES_PASSWORD}
      SOURCE_DB_USER: ${POSTGRES_USER}
      SOURCE_DB_PASSWORD: ${POSTGRES_PASSWORD}
      TARGET_DB_NAME: ${POSTGRES_DB}
      SOURCE_DB_NAME: ${SOURCE_DB_NAME:-${POSTGRES_DB}}
    depends_on:
      postgres:
        condition: service_healthy
    command: ["./calculate_metrics"]
```

**metrics-cron service:**

```yaml
  metrics-cron:
    build:
      context: .
      dockerfile: backend/Dockerfile
      target: cron-runner
    env_file:
      - .env
    environment:
      TARGET_DB_HOST: postgres
      SOURCE_DB_HOST: postgres
      TARGET_DB_PORT: ${TARGET_DB_PORT:-5432}
      SOURCE_DB_PORT: ${SOURCE_DB_PORT:-5432}
      TARGET_DB_USER: ${POSTGRES_USER}
      TARGET_DB_PASSWORD: ${POSTGRES_PASSWORD}
      SOURCE_DB_USER: ${POSTGRES_USER}
      SOURCE_DB_PASSWORD: ${POSTGRES_PASSWORD}
      TARGET_DB_NAME: ${POSTGRES_DB}
      SOURCE_DB_NAME: ${SOURCE_DB_NAME:-${POSTGRES_DB}}
    depends_on:
      postgres:
        condition: service_healthy
    volumes:
      - ./scripts:/scripts:ro
    restart: unless-stopped
```

---

## 3. scripts/ (new directory and files)

**3a. scripts/metrics-cron** (new file — full content)

```
# Metrics cron: schedule and command (edit this file, then restart metrics-cron to apply)
# Format: minute hour day-of-month month day-of-week user command
# Example: 0 2 * * * = daily at 02:00
# Logs are written to /app/metrics.log inside the container
# 0 2 * * * app cd /app && ./calculate_metrics >> /app/metrics.log 2>&1


*/1 * * * * root /app/run-metrics-with-debug.sh
```

**3b. scripts/cron-debug-entrypoint.sh** (new file — full content)

```sh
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
```

**3c. scripts/run-metrics-with-debug.sh** (new file — full content)

```sh
#!/bin/sh
# Run by cron: execute calculate_metrics as app
echo "[$(date '+%Y-%m-%d %H:%M:%S')] cron triggered calculate_metrics" >> /app/metrics.log
exec su -s /bin/sh app -c 'cd /app && ./calculate_metrics >> /app/metrics.log 2>&1'
```

---

## 4. frontend/src/hooks/useAccountMetrics.js

**Lines changed:** Only the `calculateDateRange` helper (lines 69–90). Replaced “end date = yesterday” with “end date = today” and start date relative to today.

**Removed (old logic):**

```javascript
// Helper function to calculate date ranges
const calculateDateRange = (period) => {
  // End date is YESTERDAY (last complete day)
  const endDate = new Date();
  endDate.setDate(endDate.getDate() - 1);

  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 1);

  switch(period) {
    case 'week':
      startDate.setDate(startDate.getDate() - 6);  // 7 days total
      break;
    // ... etc
  }
  return { startDate, endDate };
};
```

**Added (current):**

```javascript
// Helper function to calculate date ranges (end date is today so metrics reflect calculate_metrics runs)
const calculateDateRange = (period) => {
  const endDate = new Date();
  const startDate = new Date(endDate);

  switch(period) {
    case 'week':
      startDate.setDate(startDate.getDate() - 6);  // 7 days total
      break;
    case 'month':
      startDate.setDate(startDate.getDate() - 29);  // 30 days total
      break;
    case 'quarter':
      startDate.setDate(startDate.getDate() - 89);  // 90 days total
      break;
    case 'year':
      startDate.setDate(startDate.getDate() - 364);  // 365 days total
      break;
  }

  return { startDate, endDate };
};
```

---

## 5. frontend/src/utils/chartDataHelpers.js

**Status:** New file (entire file added).

**Full content (148 lines):**

```javascript
// utils/chartDataHelpers.js
import api from './apiHelper'; // Import your new Axios helper

const formatDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatChartLabel = (date, period) => {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  switch(period) {
    case 'week': return days[date.getDay()];
    case 'month':
    case 'quarter': return `${months[date.getMonth()]} ${date.getDate()}`;
    case 'year': return months[date.getMonth()];
    default: return date.toLocaleDateString();
  }
};

// Range includes today so dashboard reflects data after running calculate_metrics.
const generateChartDates = (period) => {
  const endDate = new Date();
  const dates = [];
  let numPoints, dayInterval;

  switch(period) {
    case 'week': numPoints = 7; dayInterval = 1; break;
    case 'month': numPoints = 10; dayInterval = 3; break;
    case 'quarter': numPoints = 12; dayInterval = 7.5; break;
    case 'year': numPoints = 12; dayInterval = 30.4; break;
    default: numPoints = 7; dayInterval = 1;
  }

  for (let i = numPoints - 1; i >= 0; i--) {
    const date = new Date(endDate);
    date.setDate(endDate.getDate() - Math.round(dayInterval * i));
    dates.push(date);
  }
  return dates;
};

// --- FETCH FUNCTIONS USING THE API HELPER ---

export const fetchChartData = async (period) => {
  try {
    const endDate = new Date();
    const startDate = new Date(endDate);

    if (period === 'week') startDate.setDate(endDate.getDate() - 6);
    else if (period === 'month') startDate.setDate(endDate.getDate() - 29);
    else if (period === 'quarter') startDate.setDate(endDate.getDate() - 89);
    else if (period === 'year') startDate.setDate(endDate.getDate() - 364);

    const response = await api.get('/accounts/daily-snapshots', {
      params: {
        start_date: formatDate(startDate),
        end_date: formatDate(endDate)
      }
    });

    const data = response.data;
    const snapshotsByDate = {};
    data.snapshots?.forEach(snapshot => {
      const date = snapshot.snapshot_date;
      if (!snapshotsByDate[date]) snapshotsByDate[date] = [];
      snapshotsByDate[date].push(snapshot);
    });

    const chartDates = generateChartDates(period);

    const apvData = chartDates.map(date => {
      const dateStr = formatDate(date);
      const snapshots = snapshotsByDate[dateStr] || [];
      const totalAPV = snapshots.reduce((sum, acc) => sum + (acc.apv_score || 0), 0);
      return {
        label: formatChartLabel(date, period),
        value: totalAPV,
        display: `$${(totalAPV / 1000).toFixed(1)}K`,
        date: dateStr
      };
    });

    const tfiData = chartDates.map(date => {
      const dateStr = formatDate(date);
      const snapshots = snapshotsByDate[dateStr] || [];
      const accountsWithTFI = snapshots.filter(acc => (acc.tfi_score || 0) > 0);
      const avgTFI = accountsWithTFI.length > 0
        ? accountsWithTFI.reduce((sum, acc) => sum + acc.tfi_score, 0) / accountsWithTFI.length
        : 0;
      return { label: formatChartLabel(date, period), value: avgTFI, date: dateStr };
    });

    return { apv: apvData, tfi: tfiData };
  } catch (error) {
    console.error('Error fetching chart data:', error);
    return { apv: [], tfi: [] };
  }
};

export const fetchRoleChartData = async (period) => {
  try {
    const endDate = new Date();
    const startDate = new Date(endDate);

    if (period === 'week') startDate.setDate(endDate.getDate() - 6);
    else if (period === 'month') startDate.setDate(endDate.getDate() - 29);
    else if (period === 'quarter') startDate.setDate(endDate.getDate() - 89);
    else if (period === 'year') startDate.setDate(endDate.getDate() - 364);

    const response = await api.get('/roles/daily-snapshots', {
      params: {
        start_date: formatDate(startDate),
        end_date: formatDate(endDate)
      }
    });

    const data = response.data;
    const snapshotsByDate = {};
    data.snapshots?.forEach(snapshot => {
      const date = snapshot.snapshot_date;
      if (!snapshotsByDate[date]) snapshotsByDate[date] = [];
      snapshotsByDate[date].push(snapshot);
    });

    const chartDates = generateChartDates(period);

    const tfiData = chartDates.map(date => {
      const dateStr = formatDate(date);
      const snapshots = snapshotsByDate[dateStr] || [];
      const rolesWithTFI = snapshots.filter(role => (role.tfi_score || 0) > 0);
      const avgTFI = rolesWithTFI.length > 0
        ? rolesWithTFI.reduce((sum, role) => sum + role.tfi_score, 0) / rolesWithTFI.length
        : 0;
      return { label: formatChartLabel(date, period), value: avgTFI, date: dateStr };
    });

    return { tfi: tfiData };
  } catch (error) {
    console.error('Error fetching role chart data:', error);
    return { tfi: [] };
  }
};
```

---

## Summary table

| File | Action | Lines |
|------|--------|--------|
| `backend/Dockerfile` | Modified | 54–55 (stage name), 72–78 (ETL copies), 88–91 (uploads + user), 94–106 (cron-runner + default) |
| `docker-compose.yml` | Modified | 47–91 added (metrics-job, metrics-cron) |
| `scripts/metrics-cron` | Created | 1–9 (full file) |
| `scripts/cron-debug-entrypoint.sh` | Created | 1–18 (full file) |
| `scripts/run-metrics-with-debug.sh` | Created | 1–5 (full file) |
| `frontend/src/hooks/useAccountMetrics.js` | Modified | 69–90 (calculateDateRange) |
| `frontend/src/utils/chartDataHelpers.js` | Created | 1–148 (full file) |

All of the above are the files that were modified or added for the metrics job + cron container and related frontend behavior; none of these changes are assumed to be committed yet.
