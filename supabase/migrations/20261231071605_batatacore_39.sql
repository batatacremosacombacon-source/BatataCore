-- Acesso exclusivo do administrador original. Sem seleção automática se houver ambiguidade.
CREATE TABLE IF NOT EXISTS batata.owner_access(
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 email text NOT NULL UNIQUE REFERENCES batata.memberships(email)
);
INSERT INTO batata.owner_access(email)
 SELECT min(m.email) FROM batata.memberships m JOIN batata.organizations o ON o.id=m.org_id
 WHERE o.slug='batatacore' AND m.enabled AND m.role='admin' HAVING count(*)=1
 ON CONFLICT DO NOTHING;

-- A operação privada nunca escreve no catálogo, nas inscrições comerciais ou na fila de envio.
CREATE TABLE IF NOT EXISTS batata.private_rooms(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 owner_email text NOT NULL REFERENCES batata.owner_access(email),
 draft_id uuid NOT NULL REFERENCES batata.drafts(id),
 source_revision integer NOT NULL,
 revision integer NOT NULL DEFAULT 1,
 details jsonb NOT NULL,
 banner bytea CHECK(octet_length(banner)<=1048576),
 closed boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(owner_email,draft_id,source_revision)
);
CREATE INDEX IF NOT EXISTS private_rooms_source ON batata.private_rooms(draft_id);
CREATE TABLE IF NOT EXISTS batata.private_passes(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 room_id uuid NOT NULL REFERENCES batata.private_rooms(id),
 ticket uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
 name text NOT NULL,
 ticket_type text NOT NULL,
 state text NOT NULL CHECK(state IN ('pending','confirmed','waiting','cancelled')),
 cents integer NOT NULL DEFAULT 0 CHECK(cents>=0),
 checked_at timestamptz,
 score smallint CHECK(score BETWEEN 1 AND 5),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS private_passes_room ON batata.private_passes(room_id,id);
CREATE TABLE IF NOT EXISTS batata.private_news(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 room_id uuid NOT NULL REFERENCES batata.private_rooms(id),
 category text NOT NULL CHECK(category IN ('booking','entry','message','system')),
 audience text NOT NULL DEFAULT 'team',
 body text NOT NULL CHECK(length(body) BETWEEN 1 AND 600),
 seen boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS private_news_room ON batata.private_news(room_id,id DESC);
ALTER TABLE batata.events ADD COLUMN IF NOT EXISTS page jsonb NOT NULL DEFAULT '{}';
ALTER TABLE batata.owner_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE batata.private_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE batata.private_passes ENABLE ROW LEVEL SECURITY;
ALTER TABLE batata.private_news ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON batata.owner_access,batata.private_rooms,batata.private_passes,batata.private_news FROM PUBLIC;
DO $access$
DECLARE t text;
BEGIN
 IF EXISTS(SELECT FROM pg_roles WHERE rolname='batata_api') THEN
  FOREACH t IN ARRAY ARRAY['owner_access','private_rooms','private_passes','private_news'] LOOP
    IF NOT EXISTS(SELECT FROM pg_policies WHERE schemaname='batata' AND tablename=t AND policyname='private_api') THEN
      EXECUTE format('CREATE POLICY private_api ON batata.%I TO batata_api USING (current_user=''batata_api'') WITH CHECK (current_user=''batata_api'')',t);
    END IF;
  END LOOP;
  GRANT SELECT ON batata.owner_access TO batata_api;
  GRANT SELECT,INSERT ON batata.private_rooms,batata.private_passes,batata.private_news TO batata_api;
  GRANT UPDATE(closed,revision) ON batata.private_rooms TO batata_api;
  GRANT UPDATE(state,checked_at,score) ON batata.private_passes TO batata_api;
  GRANT UPDATE(seen) ON batata.private_news TO batata_api;
  GRANT SELECT(page),INSERT(page),UPDATE(page) ON batata.events TO batata_api;
 END IF;
 IF EXISTS(SELECT FROM pg_roles WHERE rolname='batata_catalog') THEN
  GRANT SELECT(page) ON batata.events TO batata_catalog;
 END IF;
END $access$;
