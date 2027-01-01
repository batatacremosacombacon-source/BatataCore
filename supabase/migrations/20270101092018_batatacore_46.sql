-- BatataPass: perfis privados sem credenciais de login ou acesso ao catálogo.
CREATE TABLE IF NOT EXISTS batata.private_profiles(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 owner_email text NOT NULL REFERENCES batata.owner_access(email),
 nickname text NOT NULL CHECK (char_length(nickname) BETWEEN 2 AND 48),
 outfit text NOT NULL DEFAULT 'classic' CHECK (outfit IN ('classic','explorer','maestro','royal')),
 color text NOT NULL DEFAULT 'midnight' CHECK (color IN ('midnight','coral','jade','aurora')),
 revision integer NOT NULL DEFAULT 1,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS private_profiles_owner ON batata.private_profiles(owner_email,created_at);
ALTER TABLE batata.private_profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON batata.private_profiles FROM PUBLIC;
ALTER TABLE batata.private_passes
 ADD COLUMN IF NOT EXISTS passport_id uuid REFERENCES batata.private_profiles(id),
 ADD COLUMN IF NOT EXISTS keepsake text NOT NULL DEFAULT '' CHECK (char_length(keepsake)<=280),
 ADD COLUMN IF NOT EXISTS photo bytea CHECK (octet_length(photo)<=1048576);
CREATE INDEX IF NOT EXISTS private_passes_profile ON batata.private_passes(passport_id,room_id);
DO $grant$
BEGIN
 IF EXISTS(SELECT FROM pg_roles WHERE rolname='batata_api') THEN
  IF NOT EXISTS(SELECT FROM pg_policies WHERE schemaname='batata' AND tablename='private_profiles' AND policyname='private_api') THEN
    CREATE POLICY private_api ON batata.private_profiles TO batata_api
      USING (current_user='batata_api') WITH CHECK (current_user='batata_api');
  END IF;
  GRANT SELECT,INSERT ON batata.private_profiles TO batata_api;
  GRANT UPDATE(nickname,outfit,color,revision) ON batata.private_profiles TO batata_api;
  GRANT UPDATE(passport_id,keepsake,photo) ON batata.private_passes TO batata_api;
 END IF;
END $grant$;
