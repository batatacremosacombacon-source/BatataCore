-- O esquema não é publicado na API automática do Supabase.
CREATE SCHEMA IF NOT EXISTS batata;
REVOKE ALL ON SCHEMA batata FROM PUBLIC;
CREATE TABLE IF NOT EXISTS batata.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL
);
CREATE TABLE IF NOT EXISTS batata.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES batata.organizations,
  title text NOT NULL,
  category text NOT NULL,
  starts_at timestamptz NOT NULL,
  duration integer NOT NULL CHECK(duration BETWEEN 1 AND 1440),
  venue text NOT NULL,
  city text NOT NULL,
  capacity integer NOT NULL CHECK(capacity BETWEEN 1 AND 100000),
  description text NOT NULL,
  media text NOT NULL CHECK (media IN ('design','cafe','conexao','padrao')),
  certificate boolean NOT NULL DEFAULT false,
  published boolean NOT NULL DEFAULT true,
  sample boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (org_id, id)
);
CREATE INDEX IF NOT EXISTS events_schedule ON batata.events(starts_at) WHERE published;
CREATE TABLE IF NOT EXISTS batata.registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL,
  event_id uuid NOT NULL,
  name text NOT NULL,
  email text NOT NULL,
  ticket uuid UNIQUE NOT NULL DEFAULT gen_random_uuid(),
  state text NOT NULL CHECK (state IN ('confirmed','waiting','cancelled')),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  consent_at timestamptz NOT NULL DEFAULT now(),
  checked_at timestamptz,
  cert_code uuid UNIQUE,
  FOREIGN KEY (org_id, event_id) REFERENCES batata.events(org_id,id),
  CHECK (checked_at IS NULL OR state = 'confirmed'),
  CHECK (cert_code IS NULL OR checked_at IS NOT NULL)
);
CREATE UNIQUE INDEX IF NOT EXISTS active_registration ON batata.registrations(event_id,lower(email)) WHERE state <> 'cancelled';
CREATE INDEX IF NOT EXISTS queue ON batata.registrations(event_id,state,created_at,id);
CREATE TABLE IF NOT EXISTS batata.requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  event_type text NOT NULL,
  size integer NOT NULL CHECK(size BETWEEN 1 AND 100000),
  created_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON ALL TABLES IN SCHEMA batata FROM PUBLIC;
DO $$
DECLARE role_name text;
BEGIN
  FOR role_name IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon','authenticated') LOOP
    EXECUTE format('REVOKE ALL ON SCHEMA batata FROM %I',role_name);
    EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA batata FROM %I',role_name);
  END LOOP;
END $$;
