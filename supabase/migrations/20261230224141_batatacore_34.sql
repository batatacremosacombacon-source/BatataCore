-- Carteira do participante. As credenciais do painel de organização continuam separadas.
ALTER TABLE batata.requests ADD COLUMN IF NOT EXISTS plan text NOT NULL DEFAULT 'orientacao'
  CHECK (plan IN ('orientacao','encontro','serie','parceria'));
ALTER TABLE batata.requests ADD COLUMN IF NOT EXISTS frequency integer NOT NULL DEFAULT 1 CHECK (frequency BETWEEN 1 AND 365);
CREATE TABLE IF NOT EXISTS batata.people (
  email text PRIMARY KEY,
  display_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  seen_at timestamptz
);
CREATE TABLE IF NOT EXISTS batata.login_codes (
  email text PRIMARY KEY,
  id uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  requested_at timestamptz NOT NULL DEFAULT now(),
  available_at timestamptz NOT NULL DEFAULT now(),
  retries int NOT NULL DEFAULT 0,
  attempts int NOT NULL DEFAULT 0,
  lease uuid,
  sent_at timestamptz,
  proof text,
  expires_at timestamptz
);
CREATE INDEX IF NOT EXISTS login_recent ON batata.login_codes(requested_at);
CREATE TABLE IF NOT EXISTS batata.wallet_sessions (
  digest text PRIMARY KEY,
  email text NOT NULL REFERENCES batata.people(email),
  expires_at timestamptz NOT NULL DEFAULT now()+interval '8 hours'
);
CREATE INDEX IF NOT EXISTS sessions_by_email ON batata.wallet_sessions(email);
CREATE INDEX IF NOT EXISTS sessions_by_expiry ON batata.wallet_sessions(expires_at);
CREATE INDEX IF NOT EXISTS my_tickets ON batata.registrations(lower(email),created_at DESC);
CREATE TABLE IF NOT EXISTS batata.notices (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  registration_id uuid NOT NULL REFERENCES batata.registrations(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('booking','promotion','change','cancel','withdraw','arrival','certificate')),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX IF NOT EXISTS my_notices ON batata.notices(registration_id,created_at DESC);
DO $wallet$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['people','login_codes','wallet_sessions','notices'] LOOP
    EXECUTE format('ALTER TABLE batata.%I ENABLE ROW LEVEL SECURITY',t);
    EXECUTE format('REVOKE ALL ON batata.%I FROM PUBLIC',t);
    IF EXISTS(SELECT FROM pg_roles WHERE rolname='batata_api') THEN
      IF NOT EXISTS(SELECT FROM pg_policies WHERE schemaname='batata' AND tablename=t AND policyname='wallet_api') THEN
        EXECUTE format('CREATE POLICY wallet_api ON batata.%I TO batata_api USING (current_user = %L) WITH CHECK (current_user = %L)',t,'batata_api','batata_api');
      END IF;
    END IF;
  END LOOP;
  IF EXISTS(SELECT FROM pg_roles WHERE rolname='batata_api') THEN
    GRANT SELECT,INSERT,UPDATE ON batata.people TO batata_api;
    GRANT SELECT,INSERT,UPDATE,DELETE ON batata.login_codes TO batata_api;
    GRANT SELECT,INSERT,DELETE ON batata.wallet_sessions TO batata_api;
    GRANT SELECT,INSERT ON batata.notices TO batata_api;
  END IF;
END $wallet$;
