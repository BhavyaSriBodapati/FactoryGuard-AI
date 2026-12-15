/*
# FactoryGuard AI — factory data schema (single-tenant, no auth)

1. Purpose
   Stores the shared synthetic factory dataset used by every page of the
   FactoryGuard AI production-disruption early-warning app.

2. New Tables
   - `machines`: machine master data (type, thresholds, maintenance).
   - `production_lines`: lines with target/actual, material & worker availability.
   - `machine_readings`: hourly temperature/vibration/output history.
   - `alerts`: generated warnings with risk level and status.
   - `risks`: detected disruption risks with transparent priority scoring inputs.
   - `recommendations`: Gemini-generated actions with a user status.
   - `maintenance_records`: maintenance history per machine.
   - `inspections`: quality inspection records.
   - `app_settings`: single-row factory settings + model metadata.
   - `production_daily`: daily production rollup for reports/trends.

3. Security
   - RLS enabled on every table. No sign-in exists, so policies target
     `anon, authenticated` and allow full access intentionally (shared demo data).
   - Grants given to anon + authenticated for the verbs the app uses.

4. Notes
   - No user_id columns: single-tenant hackathon demo.
*/

CREATE TABLE IF NOT EXISTS machines (
  id text PRIMARY KEY,
  name text NOT NULL,
  type text NOT NULL,
  production_line_id text,
  temperature numeric NOT NULL DEFAULT 0,
  vibration numeric NOT NULL DEFAULT 0,
  operating_hours integer NOT NULL DEFAULT 0,
  maintenance_status text NOT NULL DEFAULT 'OK',
  last_maintenance date,
  status text NOT NULL DEFAULT 'running',
  health_status text NOT NULL DEFAULT 'normal',
  health_score integer NOT NULL DEFAULT 100,
  temp_limit numeric NOT NULL DEFAULT 80,
  vibration_limit numeric NOT NULL DEFAULT 5,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS production_lines (
  id text PRIMARY KEY,
  name text NOT NULL,
  machine_id text REFERENCES machines(id),
  target integer NOT NULL DEFAULT 0,
  actual integer NOT NULL DEFAULT 0,
  material_availability numeric NOT NULL DEFAULT 100,
  worker_availability numeric NOT NULL DEFAULT 100,
  status text NOT NULL DEFAULT 'normal',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS machine_readings (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  machine_id text NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  temperature numeric NOT NULL,
  vibration numeric NOT NULL,
  output integer NOT NULL
);

CREATE TABLE IF NOT EXISTS alerts (
  id text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL,
  issue text NOT NULL,
  risk_level text NOT NULL,
  recommended_action text NOT NULL,
  status text NOT NULL DEFAULT 'new'
);

CREATE TABLE IF NOT EXISTS risks (
  id text PRIMARY KEY,
  machine text NOT NULL,
  production_line text,
  category text NOT NULL,
  probability numeric NOT NULL,
  impact integer NOT NULL,
  urgency integer NOT NULL,
  priority_score numeric NOT NULL,
  priority text NOT NULL,
  reason text NOT NULL,
  recommended_action text NOT NULL,
  status text NOT NULL DEFAULT 'New',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS recommendations (
  id text PRIMARY KEY,
  category text NOT NULL,
  problem text NOT NULL,
  explanation text NOT NULL,
  action text NOT NULL,
  priority text NOT NULL,
  team text NOT NULL,
  benefit text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  source text NOT NULL DEFAULT 'gemini',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS maintenance_records (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  machine_id text NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
  date date NOT NULL,
  type text NOT NULL,
  notes text,
  downtime_hours numeric NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS inspections (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  production_line_id text NOT NULL,
  inspected integer NOT NULL,
  defective integer NOT NULL,
  date date NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS production_daily (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  date date NOT NULL,
  shift text NOT NULL DEFAULT 'Day',
  target integer NOT NULL,
  actual integer NOT NULL,
  efficiency numeric NOT NULL,
  downtime_hours numeric NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS app_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  factory_name text NOT NULL DEFAULT 'FactoryGuard Demo Plant',
  factory_location text NOT NULL DEFAULT 'Pune, India',
  temp_limit numeric NOT NULL DEFAULT 80,
  vibration_limit numeric NOT NULL DEFAULT 5,
  daily_target integer NOT NULL DEFAULT 9000,
  shift_target integer NOT NULL DEFAULT 3000,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE machines ENABLE ROW LEVEL SECURITY;
ALTER TABLE production_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE machine_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE risks ENABLE ROW LEVEL SECURITY;
ALTER TABLE recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE inspections ENABLE ROW LEVEL SECURITY;
ALTER TABLE production_daily ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON machines, production_lines, machine_readings, alerts, risks, recommendations, maintenance_records, inspections, production_daily, app_settings TO anon, authenticated;

DROP POLICY IF EXISTS "factory_read" ON machines;
DROP POLICY IF EXISTS "factory_read" ON production_lines;
DROP POLICY IF EXISTS "factory_read" ON machine_readings;
DROP POLICY IF EXISTS "factory_read" ON alerts;
DROP POLICY IF EXISTS "factory_read" ON risks;
DROP POLICY IF EXISTS "factory_read" ON recommendations;
DROP POLICY IF EXISTS "factory_read" ON maintenance_records;
DROP POLICY IF EXISTS "factory_read" ON inspections;
DROP POLICY IF EXISTS "factory_read" ON production_daily;
DROP POLICY IF EXISTS "factory_read" ON app_settings;

CREATE POLICY "factory_read" ON machines FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "factory_read" ON production_lines FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "factory_read" ON machine_readings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "factory_read" ON alerts FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "factory_read" ON risks FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "factory_read" ON recommendations FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "factory_read" ON maintenance_records FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "factory_read" ON inspections FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "factory_read" ON production_daily FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "factory_read" ON app_settings FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "factory_write" ON machines;
DROP POLICY IF EXISTS "factory_write" ON production_lines;
DROP POLICY IF EXISTS "factory_write" ON machine_readings;
DROP POLICY IF EXISTS "factory_write" ON alerts;
DROP POLICY IF EXISTS "factory_write" ON risks;
DROP POLICY IF EXISTS "factory_write" ON recommendations;
DROP POLICY IF EXISTS "factory_write" ON maintenance_records;
DROP POLICY IF EXISTS "factory_write" ON inspections;
DROP POLICY IF EXISTS "factory_write" ON production_daily;
DROP POLICY IF EXISTS "factory_write" ON app_settings;

CREATE POLICY "factory_write" ON machines FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "factory_write" ON production_lines FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "factory_write" ON machine_readings FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "factory_write" ON alerts FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "factory_write" ON risks FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "factory_write" ON recommendations FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "factory_write" ON maintenance_records FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "factory_write" ON inspections FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "factory_write" ON production_daily FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "factory_write" ON app_settings FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "factory_update" ON machines;
DROP POLICY IF EXISTS "factory_update" ON production_lines;
DROP POLICY IF EXISTS "factory_update" ON machine_readings;
DROP POLICY IF EXISTS "factory_update" ON alerts;
DROP POLICY IF EXISTS "factory_update" ON risks;
DROP POLICY IF EXISTS "factory_update" ON recommendations;
DROP POLICY IF EXISTS "factory_update" ON maintenance_records;
DROP POLICY IF EXISTS "factory_update" ON inspections;
DROP POLICY IF EXISTS "factory_update" ON production_daily;
DROP POLICY IF EXISTS "factory_update" ON app_settings;

CREATE POLICY "factory_update" ON machines FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "factory_update" ON production_lines FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "factory_update" ON machine_readings FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "factory_update" ON alerts FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "factory_update" ON risks FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "factory_update" ON recommendations FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "factory_update" ON maintenance_records FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "factory_update" ON inspections FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "factory_update" ON production_daily FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "factory_update" ON app_settings FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "factory_delete" ON machines;
DROP POLICY IF EXISTS "factory_delete" ON production_lines;
DROP POLICY IF EXISTS "factory_delete" ON machine_readings;
DROP POLICY IF EXISTS "factory_delete" ON alerts;
DROP POLICY IF EXISTS "factory_delete" ON risks;
DROP POLICY IF EXISTS "factory_delete" ON recommendations;
DROP POLICY IF EXISTS "factory_delete" ON maintenance_records;
DROP POLICY IF EXISTS "factory_delete" ON inspections;
DROP POLICY IF EXISTS "factory_delete" ON production_daily;
DROP POLICY IF EXISTS "factory_delete" ON app_settings;

CREATE POLICY "factory_delete" ON machines FOR DELETE TO anon, authenticated USING (true);
CREATE POLICY "factory_delete" ON production_lines FOR DELETE TO anon, authenticated USING (true);
CREATE POLICY "factory_delete" ON machine_readings FOR DELETE TO anon, authenticated USING (true);
CREATE POLICY "factory_delete" ON alerts FOR DELETE TO anon, authenticated USING (true);
CREATE POLICY "factory_delete" ON risks FOR DELETE TO anon, authenticated USING (true);
CREATE POLICY "factory_delete" ON recommendations FOR DELETE TO anon, authenticated USING (true);
CREATE POLICY "factory_delete" ON maintenance_records FOR DELETE TO anon, authenticated USING (true);
CREATE POLICY "factory_delete" ON inspections FOR DELETE TO anon, authenticated USING (true);
CREATE POLICY "factory_delete" ON production_daily FOR DELETE TO anon, authenticated USING (true);
CREATE POLICY "factory_delete" ON app_settings FOR DELETE TO anon, authenticated USING (true);