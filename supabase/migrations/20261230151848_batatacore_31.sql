-- Complemento da versão 3.0. O histórico e os códigos emitidos continuam válidos.
ALTER TABLE batata.events ADD COLUMN IF NOT EXISTS cancelled_at timestamptz;
ALTER TABLE batata.events ADD COLUMN IF NOT EXISTS revision integer NOT NULL DEFAULT 1;
ALTER TABLE batata.events ADD COLUMN IF NOT EXISTS cover text NOT NULL DEFAULT 'comunidade'
  CHECK (cover IN ('comunidade','encontro','producao','cafe','design','conexao'));
ALTER TABLE batata.requests ADD COLUMN IF NOT EXISTS stage text NOT NULL DEFAULT 'nova'
  CHECK(stage IN ('nova','conversa','fechada','arquivada'));
CREATE TABLE IF NOT EXISTS batata.outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_id uuid NOT NULL UNIQUE REFERENCES batata.registrations(id),
  kind text NOT NULL CHECK(kind IN ('booking','promotion','change','cancel','withdraw')),
  attempts integer NOT NULL DEFAULT 0,
  available_at timestamptz NOT NULL DEFAULT now(),
  lease uuid,
  sent_at timestamptz
);
CREATE INDEX IF NOT EXISTS mail_due ON batata.outbox(available_at) WHERE sent_at IS NULL;
CREATE TABLE IF NOT EXISTS batata.mailer (
  singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
  fingerprint text NOT NULL CHECK(length(fingerprint)=64),
  last_poll timestamptz
);
ALTER TABLE batata.mailer ENABLE ROW LEVEL SECURITY;
ALTER TABLE batata.outbox ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON batata.mailer, batata.outbox FROM PUBLIC;
DO $permissions$
BEGIN
 IF EXISTS (SELECT FROM pg_roles WHERE rolname='batata_api') THEN
   GRANT UPDATE (title,category,starts_at,venue,city,duration,description,certificate,capacity,cover,revision,cancelled_at) ON batata.events TO batata_api;
   GRANT UPDATE (stage) ON batata.requests TO batata_api;
   GRANT SELECT,INSERT,UPDATE ON batata.outbox TO batata_api;
   GRANT SELECT,UPDATE(last_poll) ON batata.mailer TO batata_api;
   IF NOT EXISTS (SELECT FROM pg_policies WHERE schemaname='batata' AND tablename='outbox' AND policyname='server_queue') THEN
     CREATE POLICY server_queue ON batata.outbox TO batata_api USING (current_user='batata_api') WITH CHECK (current_user='batata_api');
     CREATE POLICY server_mailer ON batata.mailer TO batata_api USING (current_user='batata_api') WITH CHECK (current_user='batata_api');
   END IF;
 END IF;
END $permissions$;
