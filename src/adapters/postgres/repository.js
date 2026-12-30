// Todas as consultas do painel são limitadas à organização da credencial.
function repository(db) {
  const rows = async (sql, ...params) => (await db.query(sql, params)).rows;
  const one = async (...args) => (await rows(...args))[0];
  return {
    list: () => rows(`SELECT e.id,e.title,e.category,e.venue,e.city,e.starts_at,e.duration,
      e.description,e.media,e.capacity,e.certificate,e.sample,o.name AS organizer,
      e.capacity-(SELECT count(*)::int FROM batata.registrations r WHERE r.event_id=e.id AND r.state='confirmed') AS available
      FROM batata.events e JOIN batata.organizations o ON e.org_id=o.id
      WHERE e.published AND e.starts_at>now() ORDER BY e.starts_at,e.id`),
    lockEvent: id => one('SELECT * FROM batata.events WHERE id=$1 FOR UPDATE',id),
    taken: async id => (await one(`SELECT count(*)::int n FROM batata.registrations
        WHERE event_id=$1 AND state='confirmed'`,id)).n,
    reserve: (event,person,state) => one(`INSERT INTO batata.registrations(org_id,event_id,name,email,state)
      VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING RETURNING ticket`,
      event.org_id,event.id,person.name,person.email,state),
    ticket: token => one(`SELECT r.ticket,r.name,r.state,r.event_id,r.checked_at,r.cert_code,
      e.title,e.starts_at,e.duration,e.venue,e.city,e.sample,e.certificate,o.name AS organizer
      FROM batata.registrations r JOIN batata.events e ON r.event_id=e.id
      JOIN batata.organizations o ON e.org_id=o.id WHERE r.ticket=$1`,token),
    cancel: token => one(`UPDATE batata.registrations SET state='cancelled'
      WHERE ticket=$1 AND checked_at IS NULL AND state <> 'cancelled' RETURNING id`,token),
    promote: id => one(`UPDATE batata.registrations SET state='confirmed' WHERE id=(
      SELECT id FROM batata.registrations WHERE event_id=$1 AND state='waiting'
      ORDER BY created_at,id LIMIT 1 FOR UPDATE) RETURNING id`,id),
    checkTarget: (org,event,token) => one(`SELECT r.id,r.name,r.state,r.checked_at,e.starts_at,e.duration,e.certificate,e.sample
      FROM batata.registrations r JOIN batata.events e ON e.id=r.event_id
      JOIN batata.organizations o ON o.id=r.org_id
      WHERE o.slug=$1 AND e.id=$2 AND r.ticket=$3 FOR UPDATE OF r`,org,event,token),
    check: (id,certificate) => one(`UPDATE batata.registrations SET checked_at=now(),
      cert_code=CASE WHEN $2 THEN gen_random_uuid() END
      WHERE id=$1 AND checked_at IS NULL AND state='confirmed' RETURNING name,checked_at`,id,certificate),
    certificate: code => one(`SELECT e.title,e.duration,e.starts_at,e.sample,o.name AS organizer
      FROM batata.registrations r JOIN batata.events e ON r.event_id=e.id JOIN batata.organizations o ON o.id=e.org_id
      WHERE r.cert_code=$1 AND r.checked_at IS NOT NULL`,code),
    eventsFor: org => rows(`SELECT e.id,e.title,e.starts_at,e.capacity,e.sample,
      count(r.id) FILTER (WHERE state='confirmed')::int AS confirmed,
      count(r.id) FILTER (WHERE state='waiting')::int AS waiting,
      count(r.checked_at)::int AS present
      FROM batata.events e JOIN batata.organizations o ON e.org_id=o.id
      LEFT JOIN batata.registrations r ON e.id=r.event_id WHERE o.slug=$1
      GROUP BY e.id ORDER BY e.starts_at`,org),
    participants: (org,id) => rows(`SELECT r.name,r.email,r.state,r.checked_at FROM batata.registrations r
      JOIN batata.organizations o ON o.id=r.org_id WHERE o.slug=$1 AND r.event_id=$2
      ORDER BY r.created_at,r.id`,org,id),
    publish: (org,e) => one(`INSERT INTO batata.events
      (org_id,title,category,starts_at,duration,venue,city,capacity,description,media,certificate)
      SELECT id,$2,$3,$4,$5,$6,$7,$8,$9,'padrao',$10 FROM batata.organizations WHERE slug=$1 RETURNING id`,
      org,e.title,e.category,e.startsAt,e.duration,e.venue,e.city,e.capacity,e.description,e.certificate),
    request: (person,type,size) => one(`INSERT INTO batata.requests(name,email,event_type,size)
      VALUES ($1,$2,$3,$4) RETURNING created_at`,person.name,person.email,type,size)
  };
}

export function postgres(db) {
  return {
    ...repository(db),
    atomic: work => db.transaction(tx => work(repository(tx)))
  };
}
