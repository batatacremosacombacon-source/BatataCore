-- Edições anteriores preservam a entrada livre. Apenas reservas ativas ocupam lugar.
ALTER TABLE batata.private_passes ADD COLUMN IF NOT EXISTS seat integer
  CHECK (seat IS NULL OR (seat BETWEEN 1 AND 100000 AND state <> 'waiting'));
CREATE UNIQUE INDEX IF NOT EXISTS private_passes_taken_seat
 ON batata.private_passes(room_id,ticket_type,seat)
 WHERE seat IS NOT NULL AND state IN ('pending','confirmed');
DO $grant$
BEGIN
 IF EXISTS(SELECT FROM pg_roles WHERE rolname='batata_api') THEN
   GRANT UPDATE(seat) ON batata.private_passes TO batata_api;
 END IF;
END $grant$;
