export function workspace(one,rows){
  return {
    organization:org=>one('SELECT name,slug,branding,design_revision FROM batata.organizations WHERE slug=$1',org),
    saveDesign:(org,revision,design)=>one(`UPDATE batata.organizations SET branding=$3::jsonb,design_revision=design_revision+1
      WHERE slug=$1 AND design_revision=$2 RETURNING name,slug,branding,design_revision`,org,revision,JSON.stringify(design)),
    proposal:id=>one('SELECT id,email,stage,workspace,agreed_cents FROM batata.requests WHERE id=$1 FOR UPDATE',id),
    newSpace:name=>one(`INSERT INTO batata.organizations(slug,name) VALUES('org-'||gen_random_uuid()::text,$1) RETURNING id,slug`,name),
    addMember:(org,email)=>one(`INSERT INTO batata.memberships(org_id,email) VALUES($1,lower(trim($2)))
      ON CONFLICT DO NOTHING RETURNING org_id`,org,email),
    linked:(id,slug)=>one('UPDATE batata.requests SET workspace=$2 WHERE id=$1 RETURNING workspace',id,slug),
    optIn:ticket=>one(`INSERT INTO batata.reminders(registration_id)
      SELECT id FROM batata.registrations WHERE ticket=$1 RETURNING id`,ticket),
    optOut:ticket=>one(`UPDATE batata.reminders m SET disabled_at=now() FROM batata.registrations r
      WHERE r.ticket=$1 AND r.id=m.registration_id AND m.sent_at IS NULL AND m.disabled_at IS NULL RETURNING m.id`,ticket),
    feedback:(ticket,input)=>one(`INSERT INTO batata.feedback(registration_id,score,organization,again,comment)
      SELECT r.id,$2,$3,$4,$5 FROM batata.registrations r JOIN batata.events e ON e.id=r.event_id
      WHERE r.ticket=$1 AND r.state='confirmed' AND r.checked_at IS NOT NULL AND e.cancelled_at IS NULL
        AND e.starts_at + e.duration * interval '1 minute' <= now()
      ON CONFLICT DO NOTHING RETURNING score`,ticket,input.score,input.organization,input.again,input.comment),
    satisfaction:(org,id)=>one(`SELECT count(*)::int AS total,round(avg(f.score),1)::float AS score,
      round(avg(f.organization),1)::float AS organization,round(avg(f.again::int)*100)::int AS again,
      count(*) FILTER(WHERE f.score=5)::int AS stars
      FROM batata.feedback f JOIN batata.registrations r ON r.id=f.registration_id
      JOIN batata.organizations o ON o.id=r.org_id WHERE o.slug=$1 AND r.event_id=$2`,org,id),
    comments:(org,id)=>rows(`SELECT f.comment FROM batata.feedback f JOIN batata.registrations r ON r.id=f.registration_id
      JOIN batata.organizations o ON o.id=r.org_id WHERE o.slug=$1 AND r.event_id=$2 AND f.comment<>''
      ORDER BY f.created_at DESC LIMIT 50`,org,id)
  };
}
