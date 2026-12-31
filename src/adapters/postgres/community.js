export function community(one,rows){
  return {
    profilePage:slug=>one(`SELECT slug,name,design_revision,branding->>'tagline' AS tagline,
      branding->>'color' AS color,branding->>'logo' IS NOT NULL AS has_logo FROM batata.organizations WHERE slug=$1`,slug),
    member:email=>one(`SELECT m.email,m.role,o.slug AS org,o.name FROM batata.memberships m
      JOIN batata.organizations o ON o.id=m.org_id WHERE m.email=$1 AND m.enabled`,email),
    team:org=>rows(`SELECT m.email,m.role,m.enabled FROM batata.memberships m JOIN batata.organizations o
      ON o.id=m.org_id WHERE o.slug=$1 ORDER BY m.enabled DESC,m.created_at`,org),
    lockTeam:org=>one('SELECT id FROM batata.organizations WHERE slug=$1 FOR UPDATE',org),
    assign:(id,email,role,enabled)=>one(`INSERT INTO batata.memberships(org_id,email,role)
      VALUES($1,$2,$3) ON CONFLICT(email) DO UPDATE SET role=EXCLUDED.role,enabled=$4
      WHERE memberships.org_id=EXCLUDED.org_id RETURNING email,role,enabled`,id,email,role,enabled),
    applications:()=>rows(`SELECT id,email,name,purpose,city,created_at FROM batata.applications
      WHERE status='pending' ORDER BY created_at LIMIT 100`),
    decide:(id,status)=>one(`UPDATE batata.applications SET status=$2,decided_at=now()
      WHERE id=$1 AND status='pending' RETURNING email,name,status`,id,status),
    finance:()=>rows(`SELECT r.plan,r.stage,r.agreed_cents,r.estimate_cents,x.cents AS paid
      FROM batata.requests r LEFT JOIN batata.receipts x ON x.request_id=r.id AND x.voided_at IS NULL`),
    outstanding:()=>rows(`SELECT r.id,r.plan,r.event_type,r.name,r.agreed_cents,r.created_at,x.id AS receipt,x.recorded_at
      FROM batata.requests r LEFT JOIN batata.receipts x ON x.request_id=r.id AND x.voided_at IS NULL
      WHERE r.stage='fechada' AND r.agreed_cents>0 ORDER BY r.created_at DESC`),
    receipt:id=>one('SELECT id FROM batata.receipts WHERE request_id=$1 AND voided_at IS NULL',id),
    record:(id,cents,user)=>one(`INSERT INTO batata.receipts(request_id,cents,recorded_by) VALUES($1,$2,$3)
      ON CONFLICT DO NOTHING RETURNING id`,id,cents,user),
    reverse:(id,receipt,user)=>one(`UPDATE batata.receipts SET voided_at=now(),voided_by=$3
      WHERE request_id=$1 AND id=$2 AND voided_at IS NULL RETURNING id`,id,receipt,user)
  };
}
export function accountDetails(one,rows){
  return {
    prefs:email=>one(`SELECT avatar,city,interest,prefer_reminder,
      EXISTS(SELECT FROM batata.memberships WHERE email=$1 AND NOT enabled) AS suspended
      FROM batata.people WHERE email=$1`,email),
    preferences:(email,input)=>one(`UPDATE batata.people SET display_name=$2,city=$3,interest=$4,
      prefer_reminder=$5,avatar=CASE WHEN $6 THEN $7 ELSE avatar END WHERE email=$1 RETURNING display_name`,
      email,input.name,input.city,input.interest,input.reminders,input.avatar!==undefined,input.avatar??null),
    application:email=>one(`SELECT name,status,created_at FROM batata.applications WHERE email=$1
      ORDER BY created_at DESC LIMIT 1`,email),
    apply:(email,name,city,purpose)=>one(`INSERT INTO batata.applications(email,name,city,purpose)
      SELECT $1,$2,$3,$4 WHERE NOT EXISTS(SELECT FROM batata.memberships WHERE email=$1)
      ON CONFLICT DO NOTHING RETURNING status`,email,name,city,purpose),
    followed:email=>rows(`SELECT o.name,o.slug,o.branding->>'color' AS color,
      o.branding->>'logo' IS NOT NULL AS has_logo,o.design_revision
      FROM batata.follows f JOIN batata.organizations o ON o.id=f.org_id WHERE f.email=$1
      ORDER BY f.created_at DESC`,email),
    upcoming:email=>rows(`SELECT e.id,e.title,e.city,e.starts_at,o.name FROM batata.follows f
      JOIN batata.organizations o ON o.id=f.org_id JOIN batata.events e ON e.org_id=o.id WHERE f.email=$1
      AND e.published AND e.cancelled_at IS NULL AND e.starts_at>now() ORDER BY e.starts_at LIMIT 30`,email),
    follow:(email,slug,on)=>rows(on?`INSERT INTO batata.follows(email,org_id)
      SELECT $1,id FROM batata.organizations WHERE slug=$2 ON CONFLICT DO NOTHING`:
      `DELETE FROM batata.follows WHERE email=$1 AND org_id=(SELECT id FROM batata.organizations WHERE slug=$2)`,email,slug)
  };
}
