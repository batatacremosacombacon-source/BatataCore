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
    privateRoom:(email,id,lock=false)=>one(`SELECT id,revision,details,closed,budget,tasks,automations,created_at${lock?'':',banner'}
      FROM batata.private_rooms WHERE owner_email=$1 AND id=$2${lock?' FOR UPDATE':' FOR SHARE'}`,email,id),
    pulse:(email,id)=>one('SELECT revision FROM batata.private_rooms WHERE owner_email=$1 AND id=$2',email,id),
    saveAutomation:(id,data)=>one('UPDATE batata.private_rooms SET automations=$2::jsonb WHERE id=$1 RETURNING id',id,JSON.stringify(data)),
    saveTasks:(id,tasks)=>one('UPDATE batata.private_rooms SET tasks=$2::jsonb WHERE id=$1 RETURNING id',id,JSON.stringify(tasks)),
    saveBudget:(id,budget)=>one('UPDATE batata.private_rooms SET budget=$2::jsonb WHERE id=$1 RETURNING id',id,JSON.stringify(budget)),
    advanceRoom:(id,closed)=>one(`UPDATE batata.private_rooms SET revision=revision+1,closed=$2 WHERE id=$1 RETURNING revision`,id,closed),
    passes:id=>rows(`SELECT id::text AS ref,days,ticket,name,ticket_type,state,cents,seat,checked_at,score,created_at FROM batata.private_passes
      WHERE room_id=$1 ORDER BY id`,id),
    addPrivatePass:(id,name,type,state,cents,seat)=>one(`INSERT INTO batata.private_passes(room_id,name,ticket_type,state,cents,seat)
      VALUES($1,$2,$3,$4,$5,$6) RETURNING ticket`,id,name,type,state,cents,seat),
    promotePrivate:(id,ticket,seat)=>one(`UPDATE batata.private_passes SET state='confirmed',seat=$3
      WHERE room_id=$1 AND ticket=$2 AND state='waiting' RETURNING ticket`,id,ticket,seat),
    statePrivate:(id,ticket,state)=>one(`UPDATE batata.private_passes SET state=$3 WHERE room_id=$1 AND ticket=$2 RETURNING ticket`,id,ticket,state),
    admitPrivate:(id,ticket,day=1)=>one(`UPDATE batata.private_passes
      SET checked_at=coalesce(checked_at,now()),days=array_append(days,$3::smallint)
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
