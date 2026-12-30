-- A prévia soma confirmações por modalidade sem receber dados de identificação.
DO $access$
BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname='batata_catalog') THEN
    GRANT SELECT (ticket_type) ON batata.registrations TO batata_catalog;
  END IF;
END $access$;
