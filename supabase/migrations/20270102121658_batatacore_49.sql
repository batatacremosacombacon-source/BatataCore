-- A apresentação personalizada é reversível e preserva o rascunho da edição.
ALTER TABLE batata.private_rooms ADD COLUMN IF NOT EXISTS presentation jsonb
  NOT NULL DEFAULT '{}'::jsonb
  CHECK (jsonb_typeof(presentation)='object' AND
         presentation - ARRAY['theme','cover','page','studio']::text[] = '{}'::jsonb);
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname='batata_api') THEN
    GRANT UPDATE(presentation) ON batata.private_rooms TO batata_api;
  END IF;
END $$;
