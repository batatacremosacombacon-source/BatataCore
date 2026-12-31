-- Edições privadas. O roteiro fica no ingresso e os horários são os da confirmação no servidor.
ALTER TABLE batata.private_rooms ADD COLUMN IF NOT EXISTS proposal jsonb NOT NULL DEFAULT '{}'::jsonb
  CHECK (jsonb_typeof(proposal)='object');
ALTER TABLE batata.private_passes ADD COLUMN IF NOT EXISTS itinerary jsonb NOT NULL DEFAULT '[]'::jsonb
  CHECK (jsonb_typeof(itinerary)='array' AND jsonb_array_length(itinerary)<=21);
ALTER TABLE batata.private_passes ADD COLUMN IF NOT EXISTS arrivals jsonb NOT NULL DEFAULT '{}'::jsonb
  CHECK (jsonb_typeof(arrivals)='object');
DO $grant$
BEGIN
  IF EXISTS(SELECT FROM pg_roles WHERE rolname='batata_api') THEN
    GRANT UPDATE(proposal) ON batata.private_rooms TO batata_api;
    GRANT UPDATE(itinerary,arrivals) ON batata.private_passes TO batata_api;
  END IF;
END $grant$;
