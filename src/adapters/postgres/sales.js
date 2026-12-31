export function sales(one,rows){
  const active="(state IN ('paid','review') OR (state='pending' AND expires_at>now()))";
  const columns=`s.*,o.slug org,coalesce(e.title,r.event_type) title`;
  const from=` FROM batata.sales s JOIN batata.organizations o ON o.id=s.org_id
    LEFT JOIN batata.events e ON e.id=s.event_id LEFT JOIN batata.requests r ON r.id=s.request_id `;
  return {
    discounts:id=>one('SELECT codes FROM batata.discounts WHERE event_id=$1',id),
    saveCodes:(id,codes)=>rows(`INSERT INTO batata.discounts(event_id,codes) VALUES($1,$2::jsonb)
      ON CONFLICT(event_id) DO UPDATE SET codes=EXCLUDED.codes`,id,JSON.stringify(codes)),
    expire:id=>rows(`UPDATE batata.sales SET state='expired' WHERE (event_id=$1 OR request_id=$1) AND state='pending' AND expires_at<=now()`,id),
    committed:id=>one(`SELECT 1 FROM batata.sales WHERE (event_id=$1 OR request_id=$1) AND ${active}`,id),
    linkedPayment:id=>one('SELECT 1 FROM batata.sales WHERE receipt_id=$1',id),
    paidTicket:id=>one("SELECT 1 FROM batata.sales WHERE ticket=$1 AND state IN ('review','paid')",id),
    freeConflict:(id,email)=>one(`SELECT 1 FROM batata.sales WHERE event_id=$1 AND email=$2 AND ${active}`,id,email),
    liveTicket:(id,email)=>one("SELECT 1 FROM batata.registrations WHERE event_id=$1 AND lower(email)=$2 AND state<>'cancelled'",id,email),
    held:(id,type)=>one(`SELECT count(*)::int n FROM batata.sales WHERE event_id=$1 AND ticket_type=$2 AND state='pending' AND expires_at>now()`,id,type),
    holds:()=>rows(`SELECT event_id,ticket_type,count(*)::int n FROM batata.sales
      WHERE event_id IS NOT NULL AND state='pending' AND expires_at>now() GROUP BY event_id,ticket_type`),
    seller:id=>one('SELECT slug FROM batata.organizations WHERE id=$1',id),
    order:id=>one(`SELECT ${columns} ${from} WHERE s.id=$1`,id),
    lockOrder:id=>one('SELECT * FROM batata.sales WHERE id=$1 FOR UPDATE',id),
    hold:input=>one(`INSERT INTO batata.sales(org_id,event_id,request_id,email,name,ticket_type,reminder,original,cents,coupon,merchant,expires_at)
      SELECT id,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,now()+interval '35 minutes' FROM batata.organizations WHERE slug=$1
      ON CONFLICT DO NOTHING RETURNING *`,input.org,input.eventId,input.requestId,input.email,input.name,input.type,input.reminder===true,
      input.original,input.cents,input.coupon,input.merchant),
    attach:(id,pid)=>one(`UPDATE batata.sales SET provider_id=$2 WHERE id=$1 AND (provider_id IS NULL OR provider_id=$2) RETURNING *`,id,pid),
    finishSale:(id,state,ticket=null,receipt=null)=>one(`UPDATE batata.sales SET state=$2,
      settled_at=CASE WHEN $2='paid' THEN coalesce(settled_at,now()) ELSE settled_at END,
      ticket=coalesce($3,ticket),receipt_id=coalesce($4,receipt_id) WHERE id=$1 RETURNING *`,id,state,ticket,receipt),
    requestRefund:(id,email)=>one(`UPDATE batata.sales SET refund_requested_at=coalesce(refund_requested_at,now())
      WHERE id=$1 AND email=$2 AND state='paid' AND event_id IS NOT NULL RETURNING id`,id,email),
    purchases:email=>rows(`SELECT s.id,coalesce(e.title,r.event_type) title,s.ticket_type,s.cents,s.state,s.expires_at,
      s.ticket,s.refund_requested_at,s.created_at ${from} WHERE s.email=$1 ORDER BY s.created_at DESC LIMIT 100`,email),
    balances:email=>rows(`SELECT r.id,r.event_type,r.agreed_cents FROM batata.requests r
      WHERE lower(r.email)=$1 AND r.stage='fechada' AND r.agreed_cents>0
      AND NOT EXISTS(SELECT FROM batata.receipts WHERE request_id=r.id AND voided_at IS NULL)
      AND NOT EXISTS(SELECT FROM batata.sales WHERE request_id=r.id AND ${active})`,email),
    ledger:org=>rows(`SELECT s.id,s.state,s.original,s.cents,s.created_at,s.settled_at,s.expires_at,s.ticket_type,s.coupon,s.provider_id,
      s.refund_requested_at,coalesce(e.title,r.event_type) title,s.event_id ${from} WHERE o.slug=$1 ORDER BY s.created_at DESC`,org)
  };
}
