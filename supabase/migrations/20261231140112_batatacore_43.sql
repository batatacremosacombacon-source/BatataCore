-- Dados operacionais continuam sob as políticas das edições privadas.
ALTER TABLE batata.private_rooms ADD COLUMN IF NOT EXISTS automations jsonb NOT NULL DEFAULT '{}'::jsonb
  CHECK (jsonb_typeof(automations) = 'object');
ALTER TABLE batata.private_passes ADD COLUMN IF NOT EXISTS days smallint[] NOT NULL DEFAULT '{}'
  CHECK (days <@ ARRAY[1,2,3]::smallint[] AND cardinality(days)<=3);
DO $grant$
BEGIN
  IF EXISTS(SELECT FROM pg_roles WHERE rolname='batata_api') THEN
    GRANT UPDATE(automations) ON batata.private_rooms TO batata_api;
    GRANT UPDATE(days) ON batata.private_passes TO batata_api;
  END IF;
END $grant$;
