import {walletStore} from './wallet.js';
import {createHash,timingSafeEqual} from 'node:crypto';
import {requireThat,uuid,number} from '../../domain/rules.js';
import QRCode from 'qrcode';

const schedule=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'long',timeStyle:'short'});

export async function message(row,origin){
  if(!row.published && !row.cancelled_at && row.kind==='booking')return {
    id:row.id,lease:row.lease,to:row.email,subject:'BatataCore • Teste de entrega 3.1',
    body:'Este é o teste solicitado pela equipe BatataCore. Atividade fictícia, sem inscrição real. O QR anexo não vale para entrada. Nenhuma ação é necessária.',
    qr:(await QRCode.toBuffer('BATATACORE TESTE SEM VALIDADE',{width:320})).toString('base64')
  };
  const active=row.state==='confirmed' && !row.cancelled_at;
  const title=({promotion:'Sua vaga foi liberada',change:'Alterações no evento',
    cancel:'Evento cancelado',withdraw:'Inscrição cancelada'})[row.kind] ||
    (active?'Seu ingresso':'Você entrou na lista de espera');
  const simple=value=>String(value).replace(/[\r\n\t]/g,' ');
  const details=[
    title+' • '+simple(row.title),schedule.format(new Date(row.starts_at))+' (horário de Brasília)',
    simple(row.venue)+' · '+simple(row.city),'Modalidade • '+simple(row.ticket_type||'Geral'),'',
    row.state==='cancelled'?'O ingresso perdeu a validade.':
      [active?'Apresente o QR em anexo ou o código na entrada.':'Aguarde a confirmação da vaga antes de comparecer.',
        'Código pessoal '+row.ticket,'Guarde este código em segurança. Consulte ou cancele em '+origin+'/#ingresso'].join('\n'),
    '','Equipe BatataCore'
  ];
  const qr=active?(await QRCode.toBuffer('BC3:'+row.ticket,{width:420,margin:4})).toString('base64'):null;
  return {id:row.id,lease:row.lease,to:row.email,subject:'BatataCore • '+title,body:details.join('\n'),qr};
}

export function mailQueue(db,origin,account){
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
      ) SELECT q.id,q.lease,q.kind,r.email,r.ticket,r.ticket_type,r.state,e.published,e.title,e.venue,e.city,e.starts_at,e.cancelled_at
          FROM claimed q JOIN batata.registrations r ON r.id=q.registration_id
          JOIN batata.events e ON e.id=r.event_id`,[limit-codes.length]);
      return codes.concat(await Promise.all(rows.map(row=>message(row,origin))));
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
          if(!rows.length && account && await walletStore(tx).finish(item.id,item.lease,item.ok))updated++;
          updated+=rows.length;
        }
        return {updated};
      });
    }
  };
}
