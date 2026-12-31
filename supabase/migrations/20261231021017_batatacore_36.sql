-- Conta e preferências são privadas. Os perfis públicos continuam em organizations.
ALTER TABLE batata.people ADD COLUMN IF NOT EXISTS avatar text CHECK(length(avatar)<=140000);
ALTER TABLE batata.people ADD COLUMN IF NOT EXISTS city text NOT NULL DEFAULT '';
ALTER TABLE batata.people ADD COLUMN IF NOT EXISTS prefer_reminder boolean NOT NULL DEFAULT false;
ALTER TABLE batata.people ADD COLUMN IF NOT EXISTS interest text NOT NULL DEFAULT '';
ALTER TABLE batata.memberships ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'admin'
  CHECK(role IN ('admin','producer','reception'));
CREATE TABLE IF NOT EXISTS batata.follows(
  email text NOT NULL REFERENCES batata.people(email) ON DELETE CASCADE,
  org_id uuid NOT NULL REFERENCES batata.organizations(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(email,org_id)
);
CREATE INDEX IF NOT EXISTS follows_by_org ON batata.follows(org_id);
CREATE TABLE IF NOT EXISTS batata.applications(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL REFERENCES batata.people(email),
  name text NOT NULL,
  city text NOT NULL,
  purpose text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','declined')),
  created_at timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz
);
CREATE INDEX IF NOT EXISTS applications_email ON batata.applications(email,created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS applications_pending ON batata.applications(email) WHERE status='pending';
-- Baixa manual de valores recebidos fora da plataforma. A simulação Pix nunca escreve aqui.
CREATE TABLE IF NOT EXISTS batata.receipts(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES batata.requests(id),
  cents integer NOT NULL CHECK(cents>0),
  recorded_by text NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  voided_at timestamptz,
  voided_by text
);
CREATE INDEX IF NOT EXISTS receipts_request ON batata.receipts(request_id);
CREATE UNIQUE INDEX IF NOT EXISTS one_receipt ON batata.receipts(request_id) WHERE voided_at IS NULL;
DO $access$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['follows','applications','receipts'] LOOP
    EXECUTE format('ALTER TABLE batata.%I ENABLE ROW LEVEL SECURITY',t);
    EXECUTE format('REVOKE ALL ON batata.%I FROM PUBLIC',t);
    IF EXISTS(SELECT FROM pg_roles WHERE rolname='batata_api') AND NOT EXISTS(
      SELECT FROM pg_policies WHERE schemaname='batata' AND tablename=t AND policyname='account_api') THEN
      EXECUTE format('CREATE POLICY account_api ON batata.%I TO batata_api USING (current_user = %L) WITH CHECK (current_user = %L)',t,'batata_api','batata_api');
    END IF;
  END LOOP;
  IF EXISTS(SELECT FROM pg_roles WHERE rolname='batata_api') THEN
    GRANT SELECT,INSERT ON batata.applications,batata.follows,batata.receipts TO batata_api;
    GRANT DELETE ON batata.follows TO batata_api;
    GRANT UPDATE(status,decided_at) ON batata.applications TO batata_api;
    GRANT UPDATE(voided_at,voided_by) ON batata.receipts TO batata_api;
    GRANT INSERT(role),UPDATE(enabled,role) ON batata.memberships TO batata_api;
    GRANT UPDATE(avatar,city,interest,prefer_reminder) ON batata.people TO batata_api;
  END IF;
END $access$;
