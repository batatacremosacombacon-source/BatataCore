import {accountDetails,community} from './community.js';
// Os filtros usam sempre o e-mail verificado da sessão, nunca parâmetros da carteira.
function adapter(db){
  const rows=async(sql,...params)=>(await db.query(sql,params)).rows;
  const one=async(...args)=>(await rows(...args))[0];
  return {
    ...accountDetails(one,rows),
    member:community(one,rows).member,
    profilePage:community(one,rows).profilePage,
    async request(email){
      await rows('DELETE FROM batata.login_codes WHERE requested_at<now()-interval \'1 day\'');
      await rows('DELETE FROM batata.wallet_sessions WHERE expires_at<=now()');
      await rows(`INSERT INTO batata.login_codes(email)
        SELECT $1 WHERE (SELECT count(*) FROM batata.login_codes WHERE requested_at>now()-interval '5 minutes')<30
        ON CONFLICT (email) DO UPDATE SET id=gen_random_uuid(),requested_at=now(),available_at=now(),
          retries=0,attempts=0,lease=NULL,sent_at=NULL,proof=NULL,expires_at=NULL
        WHERE login_codes.requested_at<now()-interval '5 minutes'`,email);
    },
    next:limit=>rows(`SELECT id,email FROM batata.login_codes WHERE sent_at IS NULL AND
      available_at<=now() AND retries<3 AND attempts<5 AND requested_at>now()-interval '24 minutes'
      ORDER BY requested_at LIMIT $1 FOR UPDATE SKIP LOCKED`,limit),
    issue:(id,proof)=>one(`UPDATE batata.login_codes SET proof=$2,expires_at=now()+interval '15 minutes',
      available_at=now()+interval '10 minutes',lease=gen_random_uuid(),retries=retries+1 WHERE id=$1 RETURNING lease`,id,proof),
    finish:(id,lease,ok)=>one(`UPDATE batata.login_codes SET lease=null,
      sent_at=CASE WHEN $3 THEN now() END, available_at=now()+interval '1 minute'
      WHERE id=$1 AND lease=$2 AND sent_at IS NULL RETURNING id`,id,lease,ok),
    attempt:email=>one(`UPDATE batata.login_codes SET attempts=attempts+1 WHERE email=$1 AND proof IS NOT NULL
      AND expires_at>now() AND attempts<5 RETURNING id,proof`,email),
    async create(email,digest){
      await rows('DELETE FROM batata.login_codes WHERE email=$1',email);
      await rows('INSERT INTO batata.people(email) VALUES ($1) ON CONFLICT DO NOTHING',email);
      await rows('INSERT INTO batata.wallet_sessions(email,digest) VALUES ($1,$2)',email,digest);
    },
    session:digest=>one(`SELECT p.email,p.display_name,p.seen_at FROM batata.wallet_sessions s
      JOIN batata.people p ON p.email=s.email WHERE s.digest=$1 AND s.expires_at>now()`,digest),
    logout:digest=>rows('DELETE FROM batata.wallet_sessions WHERE digest=$1',digest),
    profile:(email,name)=>one('UPDATE batata.people SET display_name=$2 WHERE email=$1 RETURNING display_name',email,name),
    seen:(email,until)=>one(`UPDATE batata.people SET seen_at=greatest(seen_at,least($2::timestamptz,now()))
      WHERE email=$1 RETURNING seen_at`,email,until),
    tickets:email=>rows(`SELECT r.id AS admission_id,e.sample,r.ticket,r.state,r.ticket_type,r.checked_at,r.cert_code,r.name,
      e.id AS event_id,e.starts_at,e.duration,e.title,e.theme,e.cancelled_at,e.city,e.venue,e.certificate,o.name AS organizer
      FROM batata.registrations r JOIN batata.events e ON e.id=r.event_id JOIN batata.organizations o ON o.id=e.org_id
      WHERE lower(r.email)=$1 ORDER BY e.starts_at DESC,r.created_at DESC`,email),
    notices:email=>rows(`SELECT n.kind,n.created_at,n.created_at::text AS cursor,e.title,r.ticket,r.state
      FROM batata.notices n JOIN batata.registrations r ON n.registration_id=r.id
      JOIN batata.events e ON r.event_id=e.id WHERE lower(r.email)=$1 ORDER BY n.created_at DESC,n.id DESC LIMIT 80`,email)
  };
}
export function walletStore(db){
  return {...adapter(db),atomic:fn=>db.transaction(tx=>fn(adapter(tx)))};
}
