-- =========================
-- ENUM TYPES
-- =========================

CREATE TYPE account_status AS ENUM (
    'active',
    'inactive',
    'archived'
);

CREATE TYPE project_status AS ENUM (
    'ongoing',
    'completed',
    'cancelled',
    'on hold'
);

CREATE TYPE requisition_status AS ENUM (
    'ongoing',
    'filled',
    'not_filled',
    'open'
);

CREATE TYPE consultant_status AS ENUM (
    'active',
    'terminated'
);

CREATE TYPE seniority_level AS ENUM (
    'junior',
    'mid',
    'senior',
    'lead',
    'principal'
);

CREATE TYPE access_level_type AS ENUM (
    'admin',
    'manager'
);

-- =========================
-- USERS TABLE
-- =========================

CREATE TABLE IF NOT EXISTS users (
    user_id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    user_name VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    access_level access_level_type NOT NULL DEFAULT 'manager',
    is_active BOOLEAN DEFAULT true,
    last_access TIMESTAMP WITH TIME ZONE,
    created_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_name ON users(user_name);
CREATE INDEX IF NOT EXISTS idx_users_access ON users(access_level);

-- =========================
-- AUTO UPDATE TRIGGER (USERS)
-- =========================

CREATE OR REPLACE FUNCTION update_users_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_date = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_users_timestamp ON users;

CREATE TRIGGER trigger_update_users_timestamp
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION update_users_timestamp();

-- =========================
-- AUDIT LOG TABLE
-- =========================

CREATE TABLE IF NOT EXISTS users_audit_log (
    log_id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(100),
    resource_id VARCHAR(255),
    details JSONB DEFAULT '{}',
    ip_address INET,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_audit_log_user ON users_audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_date ON users_audit_log(created_at DESC);

-- =========================
-- CORE BUSINESS TABLES
-- =========================

CREATE TABLE IF NOT EXISTS accounts (
    account_id BIGSERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
    account_name TEXT NOT NULL UNIQUE,
    industry TEXT,
    country TEXT,
    status account_status NOT NULL DEFAULT 'inactive',
    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_date TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =========================
-- ACCOUNT CONTACTS TABLE
-- =========================

CREATE TABLE IF NOT EXISTS account_contacts (
    contact_id BIGSERIAL PRIMARY KEY,
    account_id BIGINT NOT NULL REFERENCES accounts(account_id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    role TEXT,
    email TEXT,
    phone TEXT,
    phone_country_code TEXT,
    phone_type TEXT,
    is_primary BOOLEAN DEFAULT FALSE,
    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_date TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_account_contacts_account ON account_contacts(account_id);

CREATE TABLE IF NOT EXISTS roles (
    role_id BIGSERIAL PRIMARY KEY,
    role_name TEXT NOT NULL,
    seniority seniority_level,
    salary_range_min NUMERIC(14,2),
    salary_range_max NUMERIC(14,2),
    is_archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_date TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS projects (
    project_id BIGSERIAL PRIMARY KEY,
    account_id BIGINT NOT NULL REFERENCES accounts(account_id) ON DELETE CASCADE,
    project_name TEXT NOT NULL,
    start_date DATE,
    end_date DATE,
    status project_status NOT NULL DEFAULT 'ongoing',
    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_date TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS talents (
    talent_id BIGSERIAL PRIMARY KEY,
    role_id BIGINT NOT NULL REFERENCES roles(role_id),
    project_id BIGINT REFERENCES projects(project_id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    email TEXT,
    is_archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_date TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS requisitions (
    requisition_id BIGSERIAL PRIMARY KEY,
    account_id BIGINT NOT NULL REFERENCES accounts(account_id) ON DELETE CASCADE,
    project_id BIGINT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
    role_id BIGINT NOT NULL REFERENCES roles(role_id),
    amount INTEGER NOT NULL,
    open_date DATE,
    fill_date DATE,
    status requisition_status NOT NULL DEFAULT 'ongoing',
    qualified INTEGER NOT NULL DEFAULT 0 CHECK (qualified >= 0),
    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (fill_date IS NULL OR open_date IS NULL OR fill_date >= open_date)
);

CREATE TABLE IF NOT EXISTS consultants (
    consultant_id BIGSERIAL PRIMARY KEY,
    project_id BIGINT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
    requisition_id BIGINT NOT NULL REFERENCES requisitions(requisition_id) ON DELETE CASCADE,
    role_id BIGINT NOT NULL REFERENCES roles(role_id),
    talent_id BIGINT REFERENCES talents(talent_id) ON DELETE SET NULL,
    bill_rate NUMERIC(14,2) CHECK (bill_rate IS NULL OR bill_rate >= 0),
    buy_rate NUMERIC(14,2) CHECK (buy_rate IS NULL OR buy_rate >= 0),
    de_minimis NUMERIC(14,2) CHECK (de_minimis IS NULL OR de_minimis >= 0),
    duration_months INTEGER CHECK (duration_months IS NULL OR duration_months >= 0),
    start_date DATE,
    end_date DATE,
    status consultant_status NOT NULL DEFAULT 'active',
    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);

-- =========================
-- CALCULATOR HISTORY TABLE
-- =========================

CREATE TABLE IF NOT EXISTS calculator_history (
    calc_id BIGSERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
    label TEXT,
    inputs JSONB DEFAULT '{}',
    result NUMERIC(18,2),
    created_date TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =========================
-- SNAPSHOT TABLES
-- =========================

CREATE TABLE IF NOT EXISTS account_metrics_snapshot (
    ams_id BIGSERIAL PRIMARY KEY,
    account_id BIGINT NOT NULL REFERENCES accounts(account_id) ON DELETE CASCADE,
    snapshot_date DATE NOT NULL,
    total_revenue NUMERIC(18,2) NOT NULL DEFAULT 0,
    total_margin NUMERIC(18,2) NOT NULL DEFAULT 0,
    margin_percentage NUMERIC(8,4) NOT NULL DEFAULT 0,
    active_placement_count INTEGER NOT NULL DEFAULT 0,
    active_project_count INTEGER NOT NULL DEFAULT 0,
    apv_score NUMERIC(12,4) NOT NULL DEFAULT 0,
    tfi_score NUMERIC(12,4) NOT NULL DEFAULT 0,
    UNIQUE (account_id, snapshot_date)
);

CREATE TABLE IF NOT EXISTS role_metrics_snapshot (
    rms_id BIGSERIAL PRIMARY KEY,
    role_id BIGINT NOT NULL REFERENCES roles(role_id),
    snapshot_date DATE NOT NULL,
    margin_per_hire NUMERIC(12,2) NOT NULL DEFAULT 0,
    avg_time_to_fill NUMERIC(12,4) NOT NULL DEFAULT 0,
    avg_qualified_candidates NUMERIC(12,4) NOT NULL DEFAULT 0,
    tfi_score NUMERIC(12,4) NOT NULL DEFAULT 0,
    UNIQUE (role_id, snapshot_date)
);

-- =========================
-- OPTIONAL: SEED USERS
-- =========================

INSERT INTO users (email, user_name, password_hash, access_level, last_access) VALUES
('alyanna@company.com', 'alyanna', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', 'manager', NOW() - INTERVAL '2 hours'),
('kate@company.com', 'kate', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', 'manager', NOW() - INTERVAL '4 hours'),
('rizal@company.com', 'rizal', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', 'admin', NOW() - INTERVAL '1 day'),
('syd@company.com', 'syd', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', 'manager', NOW() - INTERVAL '6 hours'),
('andre@company.com', 'andre', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', 'manager', NOW() - INTERVAL '1 day'),
('joebert@company.com', 'joebert', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822 eight 09f74c720a9', 'manager', NOW() - INTERVAL '3 hours'),
('aaron@company.com', 'aaron', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', 'manager', NOW() - INTERVAL '30 minutes'),
('christian@company.com', 'christian', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', 'manager', NOW() - INTERVAL '12 hours')
ON CONFLICT DO NOTHING;
