import {admissionCodes} from '../security/admission.js';
import {walletStore} from './wallet.js';
import {createHash,timingSafeEqual} from 'node:crypto';
import {requireThat,uuid,number} from '../../core/validacao.js';
import QRCode from 'qrcode';

const schedule=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'long',timeStyle:'short'});

export async function message(row,origin,admission){
  if(!row.published && !row.cancelled_at && row.kind==='booking')return {
    id:row.id,lease:row.lease,to:row.email,subject:'BatataCore • Teste de entrega 3.1',
    body:'Este é o teste solicitado pela equipe BatataCore. Atividade fictícia, sem inscrição real. O QR anexo não vale para entrada. Nenhuma ação é necessária.',
    qr:(await QRCode.toBuffer('BATATACORE TESTE SEM VALIDADE',{width:320})).toString('base64')
  };
  const active=row.state==='confirmed' && !row.cancelled_at;
  const title=({reminder:'Seu evento está chegando',promotion:'Sua vaga foi liberada',change:'Alterações no evento',
    cancel:'Evento cancelado',withdraw:'Inscrição cancelada'})[row.kind] ||
    (active?'Seu ingresso':'Você entrou na lista de espera');
  const simple=value=>String(value).replace(/[\r\n\t]/g,' ');
  const details=[
    title+' • '+simple(row.title),schedule.format(new Date(row.starts_at))+' (horário de Brasília)',
    simple(row.venue)+' · '+simple(row.city),'Modalidade • '+simple(row.ticket_type||'Geral'),'',
    row.state==='cancelled'?'O ingresso perdeu a validade.':
      [active?'Apresente apenas o QR em anexo na entrada.':'Aguarde a confirmação da vaga antes de comparecer.',
        'Código privado de consulta '+row.ticket,'Guarde este código em segurança. Consulte ou cancele em '+origin+'/#ingresso'].join('\n'),
    '','Equipe BatataCore'
  ];
  const qr=active?(await QRCode.toBuffer(admission.sign(row),{width:420,margin:4})).toString('base64'):null;
  return {id:row.id,lease:row.lease,to:row.email,subject:'BatataCore • '+title,body:details.join('\n'),qr};
}

export function mailQueue(db,origin,account,admission=admissionCodes("local")){
  async function authorize(token){
    requireThat(typeof token==='string' && token.length>=50,'Acesso restrito.',401);
    const {rows}=await db.query('SELECT fingerprint FROM batata.mailer WHERE singleton');
    const stored=Buffer.from(rows[0]?.fingerprint||'','hex');
    const check=createHash('sha256').update(token).digest();
    requireThat(stored.length===check.length && timingSafeEqual(stored,check),'Acesso restrito.',401);
  }
  return {
    async status(){
      const {rows}=await db.query("SELECT last_poll>now()-interval '16 minutes' as ready FROM batata.mailer WHERE singleton");
      return rows[0]?.ready===true;
    },
    async claim(token,limit){
      await authorize(token);
      number(limit,10);
      await db.query('UPDATE batata.mailer SET last_poll=now() WHERE singleton');
      const codes=account?await account.mail(Math.min(4,Math.ceil(limit/2))):[];
      if(codes.length===limit)return codes;
      const {rows}=await db.query(`WITH batch AS (
        SELECT q.id FROM batata.outbox q JOIN batata.registrations r ON r.id=q.registration_id
        JOIN batata.events e ON e.id=r.event_id
        WHERE q.sent_at IS NULL AND q.available_at<=now() AND q.attempts<8 AND NOT e.sample
          AND (e.starts_at>now() OR q.kind IN ('cancel','withdraw'))
        ORDER BY q.available_at,q.id LIMIT $1 FOR UPDATE OF q SKIP LOCKED
      ), claimed AS (
        UPDATE batata.outbox q SET attempts=q.attempts+1,lease=gen_random_uuid(),
          available_at=now()+interval '12 minutes'
        FROM batch b WHERE q.id=b.id RETURNING q.*
      ) SELECT q.id,q.lease,q.kind,r.id AS admission_id,r.event_id,e.sample,r.email,r.ticket,r.ticket_type,r.state,e.published,e.title,e.venue,e.city,e.starts_at,e.cancelled_at
          FROM claimed q JOIN batata.registrations r ON r.id=q.registration_id
          JOIN batata.events e ON e.id=r.event_id`,[limit-codes.length]);
      // Prioridade para acessos e avisos. Reservas nas últimas 24 h já recebem a confirmação.
      const remaining=limit-codes.length-rows.length;
      if(remaining>0){
        const due=await db.query(`WITH batch AS (
          SELECT m.id FROM batata.reminders m JOIN batata.registrations r ON r.id=m.registration_id
          JOIN batata.events e ON e.id=r.event_id
          WHERE m.disabled_at IS NULL AND m.sent_at IS NULL AND m.available_at<=now() AND m.attempts<4
            AND r.state='confirmed' AND r.checked_at IS NULL AND e.published AND NOT e.sample AND e.cancelled_at IS NULL
            AND e.starts_at>now() AND e.starts_at<=now()+interval '24 hours'
            AND m.opted_at<=e.starts_at-interval '24 hours'
            AND NOT EXISTS (SELECT FROM batata.outbox q WHERE q.registration_id=r.id
              AND (q.sent_at IS NULL OR q.sent_at>now()-interval '2 hours'))
          ORDER BY e.starts_at,m.id LIMIT $1 FOR UPDATE OF m SKIP LOCKED
        ), claimed AS (
          UPDATE batata.reminders m SET attempts=m.attempts+1,lease=gen_random_uuid(),
            available_at=now()+interval '12 minutes' FROM batch b WHERE m.id=b.id RETURNING m.*
        ) SELECT m.id,m.lease,'reminder' AS kind,r.id AS admission_id,r.event_id,e.sample,r.email,r.ticket,r.ticket_type,r.state,e.published,
          e.title,e.venue,e.city,e.starts_at,e.cancelled_at FROM claimed m JOIN batata.registrations r
          ON r.id=m.registration_id JOIN batata.events e ON r.event_id=e.id`,[remaining]);
        rows.push(...due.rows);
      }
      return codes.concat(await Promise.all(rows.map(row=>message(row,origin,admission))));
    },
    async finish(token,results){
      await authorize(token);
      requireThat(Array.isArray(results) && results.length<=10,'Lote inválido.');
      return db.transaction(async tx=>{
        let updated=0;
        for(const item of results) {
          requireThat(typeof item?.ok==='boolean','Resultado inválido.');
          const {rows}=await tx.query(`UPDATE batata.outbox SET lease=null,
            sent_at=CASE WHEN $3 THEN now() END, available_at=now()+interval '5 minutes'*attempts
            WHERE id=$1 AND lease=$2 AND sent_at IS NULL RETURNING id`,[uuid(item.id),uuid(item.lease),item.ok]);
          if(rows.length || (account && await walletStore(tx).finish(item.id,item.lease,item.ok))){updated++;continue;}
          const reminders=await tx.query(`UPDATE batata.reminders SET lease=NULL,
            sent_at=CASE WHEN $3 THEN now() END,available_at=now()+interval '10 minutes'
            WHERE id=$1 AND lease=$2 AND sent_at IS NULL RETURNING id`,[item.id,item.lease,item.ok]);
          updated+=reminders.rows.length;
        }
        return {updated};
      });
    }
  };
}
