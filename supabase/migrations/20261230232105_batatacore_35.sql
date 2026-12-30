-- A organização guarda a identidade atual. A presença congela o modelo emitido.
ALTER TABLE batata.organizations ADD COLUMN IF NOT EXISTS branding jsonb NOT NULL DEFAULT '{}';
ALTER TABLE batata.organizations ADD COLUMN IF NOT EXISTS design_revision integer NOT NULL DEFAULT 1;
ALTER TABLE batata.registrations ADD COLUMN IF NOT EXISTS issued_design jsonb;
ALTER TABLE batata.requests ADD COLUMN IF NOT EXISTS estimate_cents integer CHECK(estimate_cents>=0);
ALTER TABLE batata.requests ADD COLUMN IF NOT EXISTS agreed_cents integer CHECK(agreed_cents>=0);
ALTER TABLE batata.requests ADD COLUMN IF NOT EXISTS workspace text UNIQUE;
CREATE TABLE IF NOT EXISTS batata.feedback (
  registration_id uuid PRIMARY KEY REFERENCES batata.registrations(id) ON DELETE CASCADE,
  score smallint NOT NULL CHECK(score BETWEEN 1 AND 5),
  organization smallint NOT NULL CHECK(organization BETWEEN 1 AND 5),
  again boolean NOT NULL,
  comment text NOT NULL CHECK(length(comment)<=500),
  created_at timestamptz NOT NULL DEFAULT now()
);
-- Uma linha só quando houve opção explícita. Fila separada para preservar os avisos urgentes.
CREATE TABLE IF NOT EXISTS batata.reminders (
  registration_id uuid PRIMARY KEY REFERENCES batata.registrations(id) ON DELETE CASCADE,
  id uuid UNIQUE NOT NULL DEFAULT gen_random_uuid(),
  opted_at timestamptz NOT NULL DEFAULT now(),
  disabled_at timestamptz,
  available_at timestamptz NOT NULL DEFAULT now(),
  attempts int NOT NULL DEFAULT 0,
  lease uuid,
  sent_at timestamptz
);
CREATE INDEX IF NOT EXISTS reminders_due ON batata.reminders(available_at) WHERE sent_at IS NULL AND disabled_at IS NULL;
DO $access$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['feedback','reminders'] LOOP
    EXECUTE format('ALTER TABLE batata.%I ENABLE ROW LEVEL SECURITY',t);
    EXECUTE format('REVOKE ALL ON batata.%I FROM PUBLIC',t);
    IF EXISTS (SELECT FROM pg_roles WHERE rolname='batata_api') AND
      NOT EXISTS (SELECT FROM pg_policies WHERE schemaname='batata' AND tablename=t AND policyname='workspace_api') THEN
      EXECUTE format('CREATE POLICY workspace_api ON batata.%I TO batata_api USING (current_user = %L) WITH CHECK (current_user = %L)',t,'batata_api','batata_api');
    END IF;
  END LOOP;
  IF EXISTS (SELECT FROM pg_roles WHERE rolname='batata_api') THEN
    GRANT SELECT,INSERT ON batata.feedback,batata.reminders TO batata_api;
    GRANT UPDATE(disabled_at,available_at,attempts,lease,sent_at) ON batata.reminders TO batata_api;
    GRANT INSERT(slug,name), UPDATE(branding,design_revision) ON batata.organizations TO batata_api;
    GRANT INSERT(email,org_id) ON batata.memberships TO batata_api;
    GRANT UPDATE(issued_design) ON batata.registrations TO batata_api;
    GRANT UPDATE(agreed_cents,workspace) ON batata.requests TO batata_api;
  END IF;
  IF EXISTS (SELECT FROM pg_roles WHERE rolname='batata_catalog') THEN
    GRANT SELECT(branding) ON batata.organizations TO batata_catalog;
  END IF;
END $access$;
