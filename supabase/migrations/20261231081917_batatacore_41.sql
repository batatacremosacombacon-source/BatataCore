-- Simulação local à edição. Edições anteriores iniciam sem despesas.
ALTER TABLE batata.private_rooms ADD COLUMN IF NOT EXISTS budget jsonb NOT NULL DEFAULT '{}'::jsonb
 CHECK (jsonb_typeof(budget) = 'object' AND octet_length(budget::text) <= 1024);
DO $grant$
BEGIN
 IF EXISTS(SELECT FROM pg_roles WHERE rolname='batata_api') THEN
   GRANT UPDATE(budget) ON batata.private_rooms TO batata_api;
 END IF;
END $grant$;
