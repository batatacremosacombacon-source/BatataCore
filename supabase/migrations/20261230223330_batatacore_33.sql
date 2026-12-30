-- Compatível com 3.2. Sem modalidades configuradas, a capacidade vai para Geral.
ALTER TABLE batata.events ADD COLUMN IF NOT EXISTS ticket_types jsonb NOT NULL DEFAULT '[]'
  CHECK (jsonb_typeof(ticket_types)='array' AND jsonb_array_length(ticket_types)<=6);
ALTER TABLE batata.events ADD COLUMN IF NOT EXISTS theme text NOT NULL DEFAULT 'solar'
  CHECK (theme IN ('solar','oceano','bosque','uva','cereja','noite'));
ALTER TABLE batata.events ADD COLUMN IF NOT EXISTS banner bytea CHECK (octet_length(banner)<=1048576);
ALTER TABLE batata.registrations ADD COLUMN IF NOT EXISTS ticket_type text NOT NULL DEFAULT 'Geral'
  CHECK (length(ticket_type) BETWEEN 1 AND 32);
CREATE INDEX IF NOT EXISTS event_type_queue ON batata.registrations(event_id,ticket_type,state,created_at,id);
DO $access$
BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname='batata_api') THEN
    GRANT UPDATE(ticket_types,theme,banner) ON batata.events TO batata_api;
  END IF;
END $access$;
