# Cron Documentation

This document describes what cron is and how it is used in this project to run the metrics snapshot job on a schedule.

---

## What is cron?

**Cron** is a time-based job scheduler on Unix-like systems. It runs commands at fixed times, dates, or intervals (e.g. every minute, daily at 2:00 AM). The cron **daemon** (background process) reads configuration files and executes the listed commands when their schedule matches the current time.

### Key concepts

- **Cron daemon** (`cron`): A long-running process that wakes up every minute, checks the current time, and runs any jobs whose schedule matches.
- **Cron schedule**: A line in a cron file that defines *when* and *what* to run. Format (for system cron files like `/etc/cron.d/`):
  ```
  minute  hour  day-of-month  month  day-of-week  user  command
  ```
  Examples:
  - `*/1 * * * *` = every minute
  - `0 2 * * *` = every day at 02:00
  - `0 */6 * * *` = every 6 hours
- **Cron does not inherit environment variables** from the shell or from Docker. Jobs run in a minimal environment. Debian’s cron reads `/etc/environment` to add variables for all jobs; our entrypoint writes the container’s env there so the metrics binary can see `TARGET_DB_*`, etc.

### Why use cron in a container?

We want the **metrics snapshot** (APV, TFI, revenue, margin, etc.) to be recalculated periodically so the dashboard charts stay up to date. Options:

1. **External cron on the host** — possible but ties the app to the host’s OS and cron setup.
2. **Scheduler inside the app** — would require threading or a separate process in the main backend.
3. **Dedicated cron container** — runs the same `calculate_metrics` binary on a schedule, with the same image and env as the rest of the stack. Easiest to reason about and to change the schedule (edit a file and restart the container).

We chose (3): a **metrics-cron** service that runs the cron daemon and executes `calculate_metrics` on the schedule defined in `scripts/metrics-cron`.

---

## How cron is applied in this project

### Architecture overview

1. **`metrics-cron` service** (in `docker-compose.yml`)
   - Builds the **cron-runner** stage of `backend/Dockerfile`.
   - Starts as root, runs the **entrypoint** script, which:
     - Exports the container’s environment to `/etc/environment` (so cron jobs see DB credentials, etc.).
     - Creates and chowns `/app/metrics.log` so the `app` user can append to it.
     - Starts `tail -f /app/metrics.log` in the background so logs appear in `docker compose logs`.
     - Copies the schedule from the mounted `scripts/metrics-cron` into `/etc/cron.d/metrics` (with CRLF stripped).
     - Runs `cron -f` (cron in the foreground so the container stays up).
   - Every time the schedule fires (e.g. every minute), cron runs **`/app/run-metrics-with-debug.sh`** as root.

2. **`run-metrics-with-debug.sh`**
   - Appends a timestamp line to `/app/metrics.log` (so you can see each run in logs).
   - Runs `./calculate_metrics` as the **app** user, with stdout/stderr appended to `/app/metrics.log`.

3. **`calculate_metrics`**
   - Connects to Postgres using `TARGET_DB_*` (and any other env from `/etc/environment`).
   - Computes account and role metrics (revenue, margin, APV, TFI, etc.) and writes/updates rows in `account_metrics_snapshot` and `role_metrics_snapshot` for **today’s date** (`CURRENT_DATE`).

So: **Cron (in the container) → run-metrics-with-debug.sh → calculate_metrics → PostgreSQL snapshot tables.** The frontend charts read from these snapshot tables (and related APIs).

### Files involved

| File | Purpose |
|------|--------|
| `scripts/metrics-cron` | Cron schedule and command. Mounted read-only into the container; copied into `/etc/cron.d/metrics` at startup. Edit this file and restart `metrics-cron` to change the schedule. |
| `scripts/cron-debug-entrypoint.sh` | Container entrypoint: env export, log file setup, tail to stdout, copy schedule, then `exec cron -f`. |
| `scripts/run-metrics-with-debug.sh` | Writes a “cron triggered” log line, then runs `calculate_metrics` as user `app`, appending output to `/app/metrics.log`. |
| `backend/Dockerfile` (stage `cron-runner`) | Installs `cron`, copies the two scripts into `/app`, strips CRLF, sets execute bit, sets entrypoint. |
| `docker-compose.yml` (`metrics-cron`) | Defines the service: build target `cron-runner`, same env as backend/metrics-job, mount `./scripts:/scripts:ro`. |

### Schedule format (scripts/metrics-cron)

The file uses the **system** cron format (e.g. `/etc/cron.d/`):

```
minute  hour  day-of-month  month  day-of-week  user  command
```

- **user**: must be present; we use `root` so the script can `su` to `app` and write to `/app/metrics.log`.
- **command**: full path to the script, e.g. `/app/run-metrics-with-debug.sh`.
- **Comments**: lines starting with `#` are ignored. Blank lines are fine.

Example for production (daily at 2 AM):

```
0 2 * * * root /app/run-metrics-with-debug.sh
```

Current debug schedule (every minute):

```
*/1 * * * * root /app/run-metrics-with-debug.sh
```

After editing `scripts/metrics-cron`, restart the service so the entrypoint re-copies it:

```bash
docker compose restart metrics-cron
```

(No image rebuild needed; the file is mounted.)

### Viewing logs

- **Docker Compose logs** (includes tail of `/app/metrics.log` and thus each cron run and `calculate_metrics` output):
  ```bash
  docker compose logs -f metrics-cron
  ```
- **Inside the container**:
  ```bash
  docker compose exec metrics-cron cat /app/metrics.log
  docker compose exec metrics-cron tail -f /app/metrics.log
  ```

### Running the job once (no cron)

To run the same logic once without the scheduler:

```bash
docker compose run --rm metrics-job
```

This uses the **runner** image (default Dockerfile target) with `command: ["./calculate_metrics"]` and the same env as the rest of the stack.

---

## Summary

- **Cron** = time-based job scheduler; in this project it runs inside the **metrics-cron** container.
- The **schedule** is defined in `scripts/metrics-cron` and copied into `/etc/cron.d/metrics` at container start.
- Each scheduled run executes **run-metrics-with-debug.sh**, which logs a timestamp and runs **calculate_metrics** as user **app**, updating `account_metrics_snapshot` and `role_metrics_snapshot` for the current date.
- Environment variables are exported to **/etc/environment** so the metrics binary can connect to Postgres. Log output is written to **/app/metrics.log** and tailed to stdout so it appears in **docker compose logs**.
