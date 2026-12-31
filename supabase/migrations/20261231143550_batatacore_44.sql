-- Convites e credenciais ficam sob a mesma política da sala.
ALTER TABLE batata.private_rooms ADD COLUMN IF NOT EXISTS roster jsonb NOT NULL DEFAULT '[]'::jsonb
 CHECK (jsonb_typeof(roster)='array' AND jsonb_array_length(roster)<=400);
ALTER TABLE batata.private_passes ADD COLUMN IF NOT EXISTS batch smallint NOT NULL DEFAULT 1
 CHECK (batch BETWEEN 1 AND 3);
DO $grant$
BEGIN
 IF EXISTS(SELECT FROM pg_roles WHERE rolname='batata_api') THEN
  GRANT UPDATE(roster) ON batata.private_rooms TO batata_api;
 END IF;
END $grant$;
