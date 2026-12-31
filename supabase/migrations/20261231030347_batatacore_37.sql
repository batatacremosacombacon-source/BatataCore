-- O catálogo público só vê preços e datas de venda em ticket_types.
CREATE TABLE IF NOT EXISTS batata.discounts (
  event_id uuid PRIMARY KEY REFERENCES batata.events(id) ON DELETE CASCADE,
  codes jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS batata.sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES batata.organizations(id),
  event_id uuid,
  request_id uuid REFERENCES batata.requests(id),
  FOREIGN KEY(org_id,event_id) REFERENCES batata.events(org_id,id),
  CHECK ((event_id IS NULL) <> (request_id IS NULL)),
  email text NOT NULL,
  name text NOT NULL,
  ticket_type text,
  reminder boolean NOT NULL DEFAULT false,
  original integer NOT NULL CHECK(original>0),
  cents integer NOT NULL CHECK(cents>0 AND cents<=original),
  coupon text,
  merchant text NOT NULL,
  provider_id text,
  state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','expired','paid','review','refunded','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  settled_at timestamptz,
  refund_requested_at timestamptz,
  ticket uuid UNIQUE REFERENCES batata.registrations(ticket),
  receipt_id uuid UNIQUE REFERENCES batata.receipts(id),
  UNIQUE(merchant,provider_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS payment_booking ON batata.sales(event_id,email) WHERE state IN ('pending','paid');
CREATE UNIQUE INDEX IF NOT EXISTS payment_proposal ON batata.sales(request_id) WHERE state IN ('pending','paid');
CREATE INDEX IF NOT EXISTS sales_accounts ON batata.sales(email,created_at DESC);
CREATE INDEX IF NOT EXISTS sales_events ON batata.sales(org_id,event_id);
CREATE INDEX IF NOT EXISTS sales_requests ON batata.sales(request_id);
CREATE INDEX IF NOT EXISTS sales_capacity ON batata.sales(event_id,ticket_type,expires_at);
ALTER TABLE batata.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE batata.discounts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON batata.sales,batata.discounts FROM PUBLIC;
DO $access$
BEGIN
 IF EXISTS(SELECT FROM pg_roles WHERE rolname='batata_api') THEN
   IF NOT EXISTS(SELECT FROM pg_policies WHERE schemaname='batata' AND tablename='sales' AND policyname='sales_api') THEN
     CREATE POLICY sales_api ON batata.sales TO batata_api USING (current_user='batata_api') WITH CHECK (current_user='batata_api');
   END IF;
   IF NOT EXISTS(SELECT FROM pg_policies WHERE schemaname='batata' AND tablename='discounts' AND policyname='discounts_api') THEN
     CREATE POLICY discounts_api ON batata.discounts TO batata_api USING (current_user='batata_api') WITH CHECK (current_user='batata_api');
   END IF;
   GRANT SELECT,INSERT ON batata.sales,batata.discounts TO batata_api;
   GRANT UPDATE(codes) ON batata.discounts TO batata_api;
   GRANT UPDATE(provider_id,state,settled_at,ticket,receipt_id,refund_requested_at) ON batata.sales TO batata_api;
 END IF;
END $access$;
