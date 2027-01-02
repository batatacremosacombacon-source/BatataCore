// O proprietário é fixado na migração e a autorização ativa é conferida a cada acesso.
export function privateStore(one,rows){
  return {
    owner: async email=>!!(await one(`SELECT 1 FROM batata.owner_access a
      JOIN batata.memberships m USING(email) JOIN batata.organizations o ON o.id=m.org_id
      WHERE a.email=$1 AND m.enabled AND m.role='admin' AND o.slug='batatacore'`,email)),
    createRoom:(email,draft)=>one(`INSERT INTO batata.private_rooms(owner_email,draft_id,source_revision,details,banner)
      SELECT $1,id,revision,details,banner FROM batata.drafts WHERE id=$2
      ON CONFLICT(owner_email,draft_id,source_revision) DO NOTHING RETURNING id`,email,draft.id),
    originalRoom:(email,draft)=>one(`SELECT id FROM batata.private_rooms WHERE owner_email=$1
      AND draft_id=$2 AND source_revision=$3`,email,draft.id,draft.revision),
    rooms:email=>rows(`SELECT r.id,r.closed,r.created_at,r.tasks,r.budget,
      CASE WHEN r.details->'page'->>'festival'='sol43' THEN 3 ELSE 1 END AS days,
      coalesce(nullif(r.details->'studio'->>'host',''),'BatataCore') AS organizer,
      r.details->'studio'->>'bio' AS bio,coalesce(r.presentation->>'theme',r.details->>'theme') AS theme,coalesce(r.presentation->>'cover',r.details->>'cover') AS cover,
      (SELECT coalesce(sum(p.cents),0)::bigint FROM batata.private_passes p WHERE p.room_id=r.id AND p.state='confirmed') AS gross,r.details->>'title' AS title,
      r.details->>'starts_at' AS starts_at,(r.details->>'duration')::int AS duration,r.draft_id,r.source_revision,r.revision,
      (SELECT jsonb_agg(n ORDER BY n.id DESC) FROM (SELECT id,category,body,seen,created_at
        FROM batata.private_news WHERE room_id=r.id ORDER BY id DESC LIMIT 3) n) AS recent,
      r.details->>'venue' AS venue,r.details->>'city' AS city,
      (SELECT count(*)::int FROM batata.private_passes p WHERE p.room_id=r.id AND p.checked_at IS NOT NULL) AS present,
      (SELECT count(*)::int FROM batata.private_passes p WHERE p.room_id=r.id AND p.state='waiting') AS waiting,(r.details->>'capacity')::int AS capacity,
      (SELECT count(*)::int FROM batata.private_news n WHERE n.room_id=r.id AND NOT n.seen) AS unread,
      (SELECT count(*)::int FROM batata.private_passes p WHERE p.room_id=r.id AND p.state='confirmed') AS confirmed
      FROM batata.private_rooms r WHERE r.owner_email=$1 ORDER BY r.closed,r.created_at DESC`,email),
    privateRoom:(email,id,lock=false,light=false)=>one(`SELECT id,revision,details||presentation AS details,
      presentation<>'{}'::jsonb AS customized, presentation ? 'cover' AS custom_cover, details->>'cover' AS original_cover,
      closed,budget,tasks,automations,roster,proposal,created_at${lock||light?'':',banner'}
      FROM batata.private_rooms WHERE owner_email=$1 AND id=$2${lock?' FOR UPDATE':' FOR SHARE'}`,email,id),
    boardInfo:(email,id)=>one(`SELECT id,revision,closed,jsonb_build_object('ticket_types',details->'ticket_types') AS details
      FROM batata.private_rooms WHERE owner_email=$1 AND id=$2 FOR SHARE`,email,id),
    staffInfo:(email,id,credential)=>one(`SELECT r.closed,person->>'name' AS name,person->>'role' AS role,
      person->'shifts' AS shifts,person->>'note' AS note,person->>'state' AS state
      FROM batata.private_rooms r CROSS JOIN LATERAL jsonb_array_elements(r.roster) AS person
      WHERE r.owner_email=$1 AND r.id=$2 AND person->>'kind'='staff' AND person->>'id'=$3`,email,id,credential),
    pulse:(email,id)=>one('SELECT revision FROM batata.private_rooms WHERE owner_email=$1 AND id=$2',email,id),
    saveAutomation:(id,data)=>one('UPDATE batata.private_rooms SET automations=$2::jsonb WHERE id=$1 RETURNING id',id,JSON.stringify(data)),
    saveProposal:(id,data)=>one('UPDATE batata.private_rooms SET proposal=$2::jsonb WHERE id=$1 RETURNING id',id,JSON.stringify(data)),
    saveItinerary:(id,ticket,data)=>one(`UPDATE batata.private_passes SET itinerary=$3::jsonb
      WHERE room_id=$1 AND ticket=$2 AND state='confirmed' RETURNING id`,id,ticket,JSON.stringify(data)),
    flow45:(id,now)=>rows(`SELECT a.key::int AS day, floor(extract(epoch FROM ($2::timestamptz-a.value::timestamptz))/900)::int AS slot,
      count(*)::int AS total FROM batata.private_passes p CROSS JOIN LATERAL jsonb_each_text(p.arrivals) a
      WHERE p.room_id=$1 AND a.value::timestamptz>$2::timestamptz-interval '1 hour' AND a.value::timestamptz<=$2::timestamptz
      GROUP BY 1,2`,id,now.toISOString()),
    savePresentation:(id,settings)=>one('UPDATE batata.private_rooms SET presentation=$2::jsonb WHERE id=$1 RETURNING id',id,JSON.stringify(settings)),
    saveRoster:(id,roster)=>one('UPDATE batata.private_rooms SET roster=$2::jsonb WHERE id=$1 RETURNING id',id,JSON.stringify(roster)),
    wallet:(email,q,status,offset,ref)=>rows(`SELECT p.id::text AS ref,p.ticket,p.ticket_type,p.name,p.state,p.checked_at,p.batch,p.itinerary,p.passport_id,r.details->'page'->>'festival' AS festival,
      p.cents,r.id,r.details->>'title' AS title,r.details->>'city' AS city,coalesce(r.presentation->>'theme',r.details->>'theme') AS theme,
      r.details->>'starts_at' AS starts_at,coalesce(r.presentation->>'cover',r.details->>'cover') AS cover,r.closed
      FROM batata.private_rooms r JOIN batata.private_passes p ON p.room_id=r.id
      WHERE r.owner_email=$1 AND ($3='all' OR p.state=$3) AND ($5::bigint IS NULL OR p.id=$5)
        AND strpos(lower(p.name||' '||(r.details->>'title')),lower($2))>0
      ORDER BY r.closed,r.details->>'starts_at',p.id DESC LIMIT 13 OFFSET $4`,email,q,status,offset,ref),
    board:(email,id)=>rows(`SELECT p.ticket_type,count(*)::int AS issued,max(p.batch)::int AS highest,
      count(*) FILTER(WHERE p.state='confirmed')::int AS confirmed,
      count(*) FILTER(WHERE p.state='pending')::int AS pending,
      count(*) FILTER(WHERE p.state='waiting')::int AS waiting,
      count(*) FILTER(WHERE p.checked_at IS NOT NULL)::int AS present,
      count(*) FILTER(WHERE 1=ANY(p.days) OR (p.checked_at IS NOT NULL AND cardinality(p.days)=0))::int AS day1,
      count(*) FILTER(WHERE 2=ANY(p.days))::int AS day2,
      count(*) FILTER(WHERE 3=ANY(p.days))::int AS day3,
      coalesce(sum(p.cents) FILTER(WHERE p.state='confirmed'),0)::bigint AS gross
      FROM batata.private_passes p JOIN batata.private_rooms r ON r.id=p.room_id
      WHERE r.owner_email=$1 AND r.id=$2 GROUP BY p.ticket_type`,email,id),
    saveTasks:(id,tasks)=>one('UPDATE batata.private_rooms SET tasks=$2::jsonb WHERE id=$1 RETURNING id',id,JSON.stringify(tasks)),
    saveBudget:(id,budget)=>one('UPDATE batata.private_rooms SET budget=$2::jsonb WHERE id=$1 RETURNING id',id,JSON.stringify(budget)),
    advanceRoom:(id,closed)=>one(`UPDATE batata.private_rooms SET revision=revision+1,closed=$2 WHERE id=$1 RETURNING revision`,id,closed),
    passes:id=>rows(`SELECT id::text AS ref,days,arrivals,batch,itinerary,ticket,name,ticket_type,state,cents,seat,checked_at,score,created_at FROM batata.private_passes
      WHERE room_id=$1 ORDER BY id`,id),
    addPrivatePass:(id,name,type,state,cents,seat,batch=1)=>one(`INSERT INTO batata.private_passes(room_id,name,ticket_type,state,cents,seat,batch)
      VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING ticket`,id,name,type,state,cents,seat,batch),
    promotePrivate:(id,ticket,seat)=>one(`UPDATE batata.private_passes SET state='confirmed',seat=$3
      WHERE room_id=$1 AND ticket=$2 AND state='waiting' RETURNING ticket`,id,ticket,seat),
    statePrivate:(id,ticket,state)=>one(`UPDATE batata.private_passes SET state=$3 WHERE room_id=$1 AND ticket=$2 RETURNING ticket`,id,ticket,state),
    admitPrivate:(id,ticket,day=1)=>one(`UPDATE batata.private_passes
      SET checked_at=coalesce(checked_at,now()),
      arrivals=arrivals||jsonb_build_object(($3::smallint)::text,now()),days=array_append(days,$3::smallint)
      WHERE room_id=$1 AND ticket=$2 AND state='confirmed' AND NOT ($3::smallint=ANY(days))
      AND (checked_at IS NULL OR cardinality(days)>0) RETURNING ticket`,id,ticket,day),
    scorePrivate:(id,ticket,score)=>one(`UPDATE batata.private_passes SET score=$3 WHERE room_id=$1 AND ticket=$2
      AND score IS NULL AND checked_at IS NOT NULL RETURNING ticket`,id,ticket,score),
    news:id=>rows(`SELECT id,category,audience,body,seen,created_at FROM batata.private_news WHERE room_id=$1 ORDER BY id DESC`,id),
    postNews:(id,category,body,audience='team')=>one(`INSERT INTO batata.private_news(room_id,category,body,audience)
      VALUES($1,$2,$3,$4) RETURNING id`,id,category,body,audience),
    readNews:(id,through)=>rows(`UPDATE batata.private_news SET seen=true WHERE room_id=$1 AND id<=$2 AND NOT seen`,id,through)
  };
}
