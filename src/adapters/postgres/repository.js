import {passportStore} from './passport.js';
import {privateStore} from './private.js';
import {preparation} from './preparation.js';
import {sales} from './sales.js';
import {community} from './community.js';
import {workspace} from './workspace.js';
import {options} from '../../core/eventos/regras.js';

const eventColumns='id,org_id,starts_at,duration,capacity,published,sample,revision,cancelled_at,ticket_types,theme';
const publicTypes=({counts,...e})=>({...e,ticket_types:options(e).map(t=>({
  ...t,available:t.capacity-(counts.find(g=>g.ticket_type===t.name)?.n||0)
}))});

// Todas as consultas do painel são limitadas à organização da credencial.
function repository(db) {
  const rows = async (sql, ...params) => (await db.query(sql, params)).rows;
  const one = async (...args) => (await rows(...args))[0];
  return {
    ...workspace(one,rows),
    ...community(one,rows),
    ...sales(one,rows),
    ...preparation(one,rows),
    ...privateStore(one,rows),...passportStore(one,rows),
    invited: email => one('SELECT 1 FROM batata.memberships WHERE email=$1 AND enabled AND user_id IS NULL',email),
    async membership(userId,email) {
      const lookup = `SELECT o.slug AS org,o.name,m.role,m.email FROM batata.memberships m JOIN batata.organizations o ON o.id=m.org_id
        WHERE m.enabled AND m.user_id=$1 AND m.email=$2`;
      const current = await one(lookup,userId,email);
      if(current) return current;
      await rows(`UPDATE batata.memberships SET user_id=$1
        WHERE enabled AND email=$2 AND user_id IS NULL`,userId,email);
      return one(lookup,userId,email);
    },
    inbox: org => rows(`SELECT id,name,email,event_type,size,stage,plan,frequency,estimate_cents,agreed_cents,workspace,created_at FROM batata.requests
      WHERE $1::text='batatacore' ORDER BY created_at DESC LIMIT 100`,org),
    stage: (org,id,stage,amount) => one("UPDATE batata.requests SET stage=$3,agreed_cents=$4 WHERE $1::text='batatacore' AND id=$2 RETURNING id,stage,agreed_cents",org,id,stage,amount),
    banner: id=>one('SELECT banner FROM batata.events WHERE id=$1 AND published AND cancelled_at IS NULL AND starts_at>now()',id),
    list: async () => (await rows(`SELECT e.id,e.title,e.category,e.venue,e.city,e.starts_at,e.duration,
      e.description,e.media,e.cover,e.capacity,e.certificate,e.sample,o.name AS organizer,
      o.slug AS org_slug,o.branding->>'color' AS brand_color,o.branding->>'tagline' AS tagline,
      o.design_revision AS brand_revision,o.branding->>'logo' IS NOT NULL AS has_logo,
      e.theme,e.ticket_types,e.page,e.revision,e.banner IS NOT NULL AS has_banner,
      ARRAY_TO_JSON(ARRAY(SELECT row_to_json(x) FROM (
        SELECT ticket_type,count(*)::int AS n FROM batata.registrations r
        WHERE r.event_id=e.id AND r.state='confirmed' GROUP BY ticket_type) x)) AS counts,
      e.capacity-(SELECT count(*)::int FROM batata.registrations r WHERE r.event_id=e.id AND r.state='confirmed') AS available
      FROM batata.events e JOIN batata.organizations o ON e.org_id=o.id
      WHERE e.published AND e.starts_at>now() ORDER BY e.starts_at,e.id`)).map(publicTypes),
    owned: (org,id) => one(`SELECT ${eventColumns.split(',').map(c=>'e.'+c).join(',')} FROM batata.events e JOIN batata.organizations o ON o.id=e.org_id
      WHERE o.slug=$1 AND e.id=$2 FOR UPDATE OF e`,org,id),
    present: id => one('SELECT 1 FROM batata.registrations WHERE event_id=$1 AND checked_at IS NOT NULL LIMIT 1',id),
    edit: (id,e) => one(`UPDATE batata.events SET title=$2,category=$3,starts_at=$4,duration=$5,
      venue=$6,city=$7,capacity=$8,description=$9,certificate=$10,cover=$11,revision=revision+1,
      theme=$12,ticket_types=$13::jsonb,page=$16::jsonb,banner=CASE WHEN $14 THEN banner ELSE $15::bytea END
      WHERE id=$1 RETURNING id,revision`,id,e.title,e.category,e.startsAt,e.duration,e.venue,e.city,e.capacity,e.description,e.certificate,e.cover,
      e.theme,JSON.stringify(e.ticket_types),e.banner===undefined,e.banner??null,JSON.stringify(e.page||{})),
    withdrawEvent: id=>one(`UPDATE batata.events SET published=false,cancelled_at=now(),revision=revision+1
      WHERE id=$1 RETURNING id,cancelled_at`,id),
    closeBookings: id=>rows("UPDATE batata.registrations SET state='cancelled' WHERE event_id=$1 AND state<>'cancelled'",id),
    promoteMany: (id,n,type)=>rows(`UPDATE batata.registrations SET state='confirmed' WHERE id IN
      (SELECT id FROM batata.registrations WHERE event_id=$1 AND state='waiting' AND ticket_type=$3 ORDER BY created_at,id LIMIT $2 FOR UPDATE)
      RETURNING ticket`,id,n,type),
    // O aviso mais recente substitui o que ainda não saiu e invalida a concessão anterior.
    notify: (kind,eventId,token=null) => rows(`WITH notice AS (
      INSERT INTO batata.notices(registration_id,kind)
      SELECT id,$1 FROM batata.registrations WHERE event_id=$2 AND
        (($3::uuid IS NOT NULL AND ticket=$3) OR ($3 IS NULL AND state<>'cancelled')) RETURNING registration_id)
      INSERT INTO batata.outbox (registration_id,kind)
      SELECT registration_id,$1 FROM notice
      ON CONFLICT (registration_id) DO UPDATE SET kind=EXCLUDED.kind,id=gen_random_uuid(),
        available_at=now(),sent_at=NULL,lease=NULL,attempts=0`,kind,eventId,token),
    lockEvent: id => one(`SELECT ${eventColumns} FROM batata.events WHERE id=$1 FOR UPDATE`,id),
    allocation: id=>rows(`SELECT ticket_type,count(*) FILTER (WHERE state='confirmed')::int AS confirmed,
      count(*) FILTER (WHERE state='waiting')::int AS waiting FROM batata.registrations
      WHERE event_id=$1 AND state<>'cancelled' GROUP BY ticket_type`,id),
    taken: async (id,type) => (await one(`SELECT count(*)::int n FROM batata.registrations
        WHERE event_id=$1 AND state='confirmed' AND ticket_type=$2`,id,type)).n,
    reserve: (event,person,state,type) => one(`INSERT INTO batata.registrations(org_id,event_id,name,email,state,ticket_type)
      VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING RETURNING ticket`,
      event.org_id,event.id,person.name,person.email,state,type),
    ticket: token => one(`SELECT r.id AS admission_id,r.ticket,r.name,r.state,r.ticket_type,EXISTS(SELECT FROM batata.sales WHERE ticket=r.ticket) AS paid,e.theme,coalesce(r.issued_design,o.branding) AS branding,
      EXISTS(SELECT FROM batata.reminders m WHERE m.registration_id=r.id AND m.disabled_at IS NULL AND m.sent_at IS NULL) AS reminder,
      EXISTS(SELECT FROM batata.feedback f WHERE f.registration_id=r.id) AS reviewed,
      r.checked_at IS NOT NULL AND e.starts_at + e.duration*interval '1 minute'<=now() AS review_open,
      (SELECT kind->>'detail' FROM jsonb_array_elements(e.ticket_types) kind WHERE kind->>'name'=r.ticket_type LIMIT 1) AS ticket_detail,
      CASE WHEN r.state='waiting' THEN (SELECT count(*)::int FROM batata.registrations w
        WHERE w.event_id=r.event_id AND w.ticket_type=r.ticket_type AND w.state='waiting'
        AND (w.created_at,w.id)<=(r.created_at,r.id)) END AS queue_position,e.cancelled_at,r.event_id,r.checked_at,r.cert_code,
      e.title,e.starts_at,e.duration,e.venue,e.city,e.sample,e.certificate,o.name AS organizer
      FROM batata.registrations r JOIN batata.events e ON r.event_id=e.id
      JOIN batata.organizations o ON e.org_id=o.id WHERE r.ticket=$1`,token),
    cancel: token => one(`UPDATE batata.registrations SET state='cancelled'
      WHERE ticket=$1 AND checked_at IS NULL AND state <> 'cancelled' RETURNING id`,token),
    promote: (id,type) => one(`UPDATE batata.registrations SET state='confirmed' WHERE id=(
      SELECT id FROM batata.registrations WHERE event_id=$1 AND state='waiting' AND ticket_type=$2
      ORDER BY created_at,id LIMIT 1 FOR UPDATE) RETURNING ticket`,id,type),
    checkTarget: (org,event,token) => one(`SELECT r.id,r.name,r.state,r.checked_at,e.starts_at,e.duration,e.certificate,e.sample
      FROM batata.registrations r JOIN batata.events e ON e.id=r.event_id
      JOIN batata.organizations o ON o.id=r.org_id
      WHERE o.slug=$1 AND e.id=$2 AND r.id=$3 FOR UPDATE OF r`,org,event,token),
    arrival: (id,certificate)=>rows('INSERT INTO batata.notices(registration_id,kind) VALUES($1,$2)',id,certificate?'certificate':'arrival'),
    check: (id,certificate) => one(`UPDATE batata.registrations SET checked_at=now(),
      issued_design=(SELECT branding FROM batata.organizations WHERE id=registrations.org_id),
      cert_code=CASE WHEN $2 THEN
        left(encode(sha256(convert_to(gen_random_uuid()::text || ':' || id::text,'UTF8')),'hex'),32)::uuid END
      WHERE id=$1 AND checked_at IS NULL AND state='confirmed' RETURNING name,checked_at,ticket_type`,id,certificate),
    certificate: code => one(`SELECT e.title,e.duration,e.starts_at,e.sample,o.name AS organizer
      FROM batata.registrations r JOIN batata.events e ON r.event_id=e.id JOIN batata.organizations o ON o.id=e.org_id
      WHERE r.cert_code=$1 AND r.checked_at IS NOT NULL AND r.state='confirmed' AND e.certificate AND e.cancelled_at IS NULL`,code),
    eventsFor: org => rows(`SELECT e.id,(SELECT codes FROM batata.discounts WHERE event_id=e.id) AS coupons,e.page,e.ticket_types,e.theme,e.banner IS NOT NULL AS has_banner,e.title,e.starts_at,e.capacity,e.sample,e.category,e.venue,e.city,e.duration,e.description,e.certificate,e.cover,e.revision,e.cancelled_at,
      count(r.id) FILTER (WHERE state='cancelled')::int AS withdrawals,
      (SELECT count(*)::int FROM batata.outbox q JOIN batata.registrations x ON x.id=q.registration_id
       WHERE x.event_id=e.id AND q.sent_at IS NULL) AS pending,
      count(r.id) FILTER (WHERE state='confirmed')::int AS confirmed,
      count(r.id) FILTER (WHERE state='waiting')::int AS waiting,
      count(r.checked_at)::int AS present
      FROM batata.events e JOIN batata.organizations o ON e.org_id=o.id
      LEFT JOIN batata.registrations r ON e.id=r.event_id WHERE o.slug=$1
      GROUP BY e.id ORDER BY e.cancelled_at NULLS FIRST,e.starts_at`,org),
    report: (org,id)=>one(`SELECT e.capacity,e.ticket_types,
      (SELECT coalesce(json_agg(g),'[]'::json) FROM (
        SELECT ticket_type,count(*) FILTER (WHERE state='confirmed')::int AS confirmed,
          count(*) FILTER (WHERE state='waiting')::int AS waiting,
          count(*) FILTER (WHERE state='cancelled')::int AS withdrawals,count(checked_at)::int AS present
        FROM batata.registrations WHERE event_id=e.id GROUP BY ticket_type ORDER BY ticket_type) g) AS groups,
      (SELECT coalesce(json_agg(d ORDER BY d.day),'[]'::json) FROM (
        SELECT to_char(created_at AT TIME ZONE 'America/Sao_Paulo','YYYY-MM-DD') AS day,count(*)::int AS bookings
        FROM batata.registrations WHERE event_id=e.id GROUP BY 1) d) AS days
      FROM batata.events e JOIN batata.organizations o ON e.org_id=o.id
      WHERE o.slug=$1 AND e.id=$2`,org,id),
    participants: (org,id) => rows(`SELECT r.name,r.email,r.state,r.checked_at,r.ticket_type FROM batata.registrations r
      JOIN batata.organizations o ON o.id=r.org_id WHERE o.slug=$1 AND r.event_id=$2
      ORDER BY r.created_at,r.id`,org,id),
    publish: (org,e) => one(`INSERT INTO batata.events
      (org_id,title,category,starts_at,duration,venue,city,capacity,description,media,certificate,cover,theme,ticket_types,banner,page)
      SELECT id,$2,$3,$4,$5,$6,$7,$8,$9,'padrao',$10,$11,$12,$13::jsonb,$14,$15::jsonb FROM batata.organizations WHERE slug=$1 RETURNING id`,
      org,e.title,e.category,e.startsAt,e.duration,e.venue,e.city,e.capacity,e.description,e.certificate,e.cover,
      e.theme,JSON.stringify(e.ticket_types),e.banner??null,JSON.stringify(e.page||{})),
    request: (person,type,size,plan,frequency,estimate) => one(`INSERT INTO batata.requests(name,email,event_type,size,plan,frequency,estimate_cents)
      VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING created_at,plan,frequency,estimate_cents`,person.name,person.email,type,size,plan,frequency,estimate)
  };
}

export function postgres(db) {
  return {
    ...repository(db),
    atomic: work => db.transaction(tx => work(repository(tx)))
  };
}
