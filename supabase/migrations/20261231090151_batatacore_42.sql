-- Tarefas da operação exclusiva. A edição controla concorrência por revisão.
ALTER TABLE batata.private_rooms ADD COLUMN IF NOT EXISTS tasks jsonb NOT NULL DEFAULT '[]'::jsonb
 CHECK (jsonb_typeof(tasks) = 'array' AND jsonb_array_length(tasks) <= 60);
DO $grant$
BEGIN
 IF EXISTS(SELECT FROM pg_roles WHERE rolname='batata_api') THEN
   GRANT UPDATE(tasks) ON batata.private_rooms TO batata_api;
 END IF;
END $grant$;
