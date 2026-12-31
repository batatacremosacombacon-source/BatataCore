-- Os preparativos ficam fora do catálogo, das inscrições e da fila de e-mails.
CREATE TABLE IF NOT EXISTS batata.drafts(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 org_id uuid NOT NULL REFERENCES batata.organizations(id),
 revision integer NOT NULL DEFAULT 1,
 details jsonb NOT NULL,
 banner bytea CHECK(octet_length(banner)<=1048576),
 checks jsonb NOT NULL DEFAULT '[]',
 rehearsed_at timestamptz,
 updated_at timestamptz NOT NULL DEFAULT now(),
 archived boolean NOT NULL DEFAULT false,
 event_id uuid UNIQUE,
 FOREIGN KEY(org_id,event_id) REFERENCES batata.events(org_id,id)
);
CREATE INDEX IF NOT EXISTS drafts_org_time ON batata.drafts(org_id,updated_at DESC);
CREATE INDEX IF NOT EXISTS drafts_org_event ON batata.drafts(org_id,event_id);
CREATE TABLE IF NOT EXISTS batata.interviews(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 org_id uuid NOT NULL REFERENCES batata.organizations(id),
 revision integer NOT NULL DEFAULT 1,
 details jsonb NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS interviews_org_time ON batata.interviews(org_id,updated_at DESC);
ALTER TABLE batata.drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE batata.interviews ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON batata.drafts,batata.interviews FROM PUBLIC;
DO $access$
BEGIN
 IF EXISTS(SELECT FROM pg_roles WHERE rolname='batata_api') THEN
   IF NOT EXISTS(SELECT FROM pg_policies WHERE schemaname='batata' AND tablename='drafts' AND policyname='draft_api') THEN
     CREATE POLICY draft_api ON batata.drafts TO batata_api USING (current_user='batata_api') WITH CHECK (current_user='batata_api');
   END IF;
   IF NOT EXISTS(SELECT FROM pg_policies WHERE schemaname='batata' AND tablename='interviews' AND policyname='interview_api') THEN
     CREATE POLICY interview_api ON batata.interviews TO batata_api USING (current_user='batata_api') WITH CHECK (current_user='batata_api');
   END IF;
   GRANT SELECT,INSERT ON batata.drafts,batata.interviews TO batata_api;
   GRANT UPDATE(revision,details,banner,checks,rehearsed_at,updated_at,archived,event_id) ON batata.drafts TO batata_api;
   GRANT UPDATE(revision,details,updated_at) ON batata.interviews TO batata_api;
 END IF;
END $access$;
