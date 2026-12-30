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
-- Apenas a API, depois de validar o e-mail e o ID no Supabase Auth, vincula o convite.
CREATE TABLE IF NOT EXISTS batata.memberships (
  email text PRIMARY KEY CHECK (email = lower(trim(email))),
  user_id uuid UNIQUE,
  org_id uuid NOT NULL REFERENCES batata.organizations,
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS memberships_organization ON batata.memberships(org_id);
CREATE INDEX IF NOT EXISTS registrations_organization ON batata.registrations(org_id,event_id);
ALTER TABLE batata.memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE batata.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE batata.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE batata.registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE batata.requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA batata FROM PUBLIC;
DO $$
DECLARE role_name text;
BEGIN
  FOR role_name IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon','authenticated') LOOP
    EXECUTE format('REVOKE ALL ON SCHEMA batata FROM %I',role_name);
    EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA batata FROM %I',role_name);
  END LOOP;
END $$;

-- Na instalação hospedada, crie os dois papéis sem senha antes de executar este arquivo.
-- O proprietário local continua podendo executar os testes sem papéis adicionais.
DO $roles$
DECLARE
  tbl text;
BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname='batata_api') THEN
    GRANT USAGE ON SCHEMA batata TO batata_api;
    GRANT SELECT ON batata.organizations, batata.events, batata.registrations,
      batata.memberships, batata.requests TO batata_api;
    GRANT INSERT ON batata.events, batata.registrations, batata.requests TO batata_api;
    GRANT UPDATE (published) ON batata.events TO batata_api;
    GRANT UPDATE (checked_at,cert_code,state) ON batata.registrations TO batata_api;
    GRANT UPDATE (user_id) ON batata.memberships TO batata_api;
    FOREACH tbl IN ARRAY ARRAY['organizations','events','registrations','memberships','requests'] LOOP
      IF NOT EXISTS (SELECT FROM pg_policies WHERE schemaname='batata' AND tablename=tbl AND policyname='api_server') THEN
        EXECUTE format('CREATE POLICY api_server ON batata.%I TO batata_api USING (current_user = %L) WITH CHECK (current_user = %L)',tbl,'batata_api','batata_api');
      END IF;
    END LOOP;
  END IF;
  IF EXISTS (SELECT FROM pg_roles WHERE rolname='batata_catalog') THEN
    GRANT USAGE ON SCHEMA batata TO batata_catalog;
    GRANT SELECT ON batata.organizations, batata.events TO batata_catalog;
    GRANT SELECT (event_id,state) ON batata.registrations TO batata_catalog;
    FOREACH tbl IN ARRAY ARRAY['organizations','events','registrations'] LOOP
      IF NOT EXISTS (SELECT FROM pg_policies WHERE schemaname='batata' AND tablename=tbl AND policyname='catalog_reader') THEN
        EXECUTE format('CREATE POLICY catalog_reader ON batata.%I FOR SELECT TO batata_catalog USING (%s)',tbl,
          CASE WHEN tbl='events' THEN 'published AND starts_at > now()' ELSE 'true' END);
      END IF;
    END LOOP;
  END IF;
END $roles$;
