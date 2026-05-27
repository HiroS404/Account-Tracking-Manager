# APV & TFI QA Guide — Data to Change for Chart Testing

This document is for QA: it explains how **APV** and **TFI** are computed in `backend/etl/calculate_metrics.cpp` and which **database rows to add or change** so that charts (account and role metrics, daily snapshots) reflect the new values. Table structure is taken from `backend/db_init/atm-query-v4.sql`.

---

## Where the numbers come from

- **Snapshot tables** (what the charts read):
  - `account_metrics_snapshot` — one row per (account_id, snapshot_date) with `apv_score`, `tfi_score`, revenue, margin, etc.
  - `role_metrics_snapshot` — one row per (role_id, snapshot_date) with `tfi_score`, margin_per_hire, etc.

- **Source of truth**: The ETL binary `calculate_metrics` runs (on a schedule or via `docker compose run --rm metrics-job`). It uses **only** the following tables to compute snapshots:
  - `accounts`, `roles`, `projects`, `requisitions`, `contractors`

So to move APV/TFI (and thus the charts), you must change data in those source tables, then **run `calculate_metrics`** so it writes new rows (or updates existing) in the snapshot tables for **today** (`CURRENT_DATE`). The frontend uses APIs that read from the snapshot tables filtered by date range.

---

## 1. APV (Account-level)

**Definition in code:**  
`apv_score = total_margin / 12` (monthly average margin for the account).

**Where it comes from:**

- **total_margin** is computed from **contractors** linked to the account via **requisitions**:
  - Formula: `(bill_rate - pay_rate - (pay_rate * burden_rate)) * duration_hours` per contractor, summed.
  - Only contractors that are “in window”: either no contractor row, or `start_date >= window_start` or (start before window and `end_date` is NULL or >= window_start). Window = last 365 days from today.
  - Joined: accounts → requisitions → contractors (requisition_id).

So **APV changes** when you change, for that account’s requisitions/placements:

- **contractors.bill_rate**
- **contractors.pay_rate**
- **contractors.burden_rate**
- **contractors.duration_hours**
- **contractors.start_date** / **contractors.end_date** (inclusion in the 365-day window)
- **contractors.requisition_id** (which account the contractor is tied to)

**Tables to touch for QA:**  
`contractors` (and ensure `requisitions.account_id` is correct).

**Example QA checks:**

- Increase `bill_rate` or `duration_hours` for a contractor → run metrics → account’s `apv_score` in `account_metrics_snapshot` for today should go up (revenue and margin go up).
- Decrease `pay_rate` (margin up) → APV should go up.
- Set `contractors.end_date` before the 365-day window start → that contractor is excluded → margin/APV can go down.

---

## 2. TFI — Account-level

**Definition in code:**  
Per account: average of a **normalized** TFI over its requisitions.  
For each **filled** requisition in the last 365 days:

- `days_to_fill = fill_date - open_date`
- `raw_tfi = qualified / days_to_fill` (if days_to_fill > 0; else 0)
- `normalized_tfi = raw_tfi / (raw_tfi + 1)`
- Account TFI = `AVG(normalized_tfi)` over those requisitions.

**Requisitions are included only if:**

- `status = 'filled'`
- `open_date` and `fill_date` are NOT NULL
- `fill_date >= window_start` (last 365 days)

So **account TFI changes** when you change:

- **requisitions.qualified** (more qualified → higher raw_tfi → higher normalized TFI)
- **requisitions.open_date** / **requisitions.fill_date** (changes days_to_fill and whether the req is in the window)
- **requisitions.status** (must be `'filled'` to be counted)

**Tables to touch for QA:**  
`requisitions` (and ensure `account_id` is set correctly).

**Example QA checks:**

- For an account, set a requisition to `status = 'filled'`, set `open_date` and `fill_date` (e.g. 5 days apart), set `qualified` to 10 → run metrics → account’s `tfi_score` in `account_metrics_snapshot` for today should reflect that (higher qualified and/or shorter days_to_fill → higher TFI).
- Set `fill_date` to before the 365-day window → that req drops out → account TFI can change.

---

## 3. TFI — Role-level

**Definition in code:**  
Same formula as account TFI, but grouped by **role_id** instead of account_id.  
Uses the same `requisitions` CTE (filled, open_date/fill_date not null, fill_date in last 365 days), then:

- `raw_tfi = qualified / (fill_date - open_date)` (0 if same day)
- `normalized_tfi = raw_tfi / (raw_tfi + 1)`
- Role TFI = `AVG(normalized_tfi)` per role.

So **role TFI changes** when you change:

- **requisitions.qualified**
- **requisitions.open_date** / **requisitions.fill_date**
- **requisitions.status** = `'filled'`
- **requisitions.role_id** (which role the req belongs to)

**Tables to touch for QA:**  
`requisitions` (role_id, qualified, open_date, fill_date, status).

---

## 4. Snapshot tables (reference)

From `atm-query-v4.sql`:

**account_metrics_snapshot**

- account_id, snapshot_date, total_revenue, total_margin, margin_percentage, active_placement_count, active_project_count, **apv_score**, **tfi_score**
- UNIQUE (account_id, snapshot_date)

**role_metrics_snapshot**

- role_id, snapshot_date, avg_time_to_fill, avg_qualified_candidates, **tfi_score**, margin_per_hire
- UNIQUE (role_id, snapshot_date)

**Source tables (relevant columns):**

- **accounts**: account_id, account_name, …
- **roles**: role_id, role_name, …
- **projects**: project_id, account_id, status ('active' counts for active_project_count)
- **requisitions**: requisition_id, account_id, project_id, role_id, open_date, fill_date, status, **qualified**
- **contractors**: contractor_id, requisition_id, role_id, **bill_rate**, **pay_rate**, **burden_rate**, **duration_hours**, **start_date**, **end_date**, status

---

## 5. QA workflow for chart reflection

1. **Pick a scenario** (e.g. “increase APV for account X”, “increase TFI for role Y”).
2. **Apply the data change** in the DB (see sections above for which table/columns).
3. **Run the metrics job** so today’s snapshot is (re)computed:  
   `docker compose run --rm metrics-job`
4. **Reload the dashboard** and confirm:
   - Account charts use `account_metrics_snapshot` (APV/TFI) for the selected date range (including today).
   - Role charts use `role_metrics_snapshot` (TFI) for the selected date range.
5. Optionally **change dates** (e.g. set a requisition’s `fill_date` to a past date within the last 365 days) and re-run metrics to see different days in the chart.

**Important:** The ETL always writes/updates snapshots for **CURRENT_DATE** only. So charts that “include today” will show the new values after you run `calculate_metrics`; no need to change the snapshot tables by hand.

---

## 6. Quick reference: what to change for APV vs TFI

| Goal | Table(s) | Key columns |
|------|----------|-------------|
| Change **APV** (account) | contractors, requisitions | bill_rate, pay_rate, burden_rate, duration_hours, start_date, end_date; requisition → account_id |
| Change **TFI** (account) | requisitions | qualified, open_date, fill_date, status='filled', account_id |
| Change **TFI** (role) | requisitions | qualified, open_date, fill_date, status='filled', role_id |

After any change, run **calculate_metrics** (metrics-job or metrics-cron), then check the snapshot rows for **today** and the frontend charts.
