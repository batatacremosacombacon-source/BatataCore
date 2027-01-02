import {readCode} from '../web/leitura.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {relocate,slots} from '../web/planta.js';
import {studioSettings,budgetSettings} from '../src/core/eventos/identidade.js';
import {simulate,reportCSV} from '../web/resultado.js';
import {guidedDraft,nextTask} from '../web/roteiro.js';
import {guidance} from '../web/tato.js';
import {required} from '../src/core/eventos/piloto.js';
import {dayKey,timeline,calendarDays} from '../web/organizador.js';
import {seal} from '../web/identidade.js';

test('planta preserva a ordem das categorias ao trocar setores e recusa posições duplicadas',()=>{
  const s=slots([{},{}],[5,1]);
  assert.deepEqual(relocate(5,1,s),[1,5]);
  assert.deepEqual(relocate(5,10,s),[10,1]);
  assert.deepEqual(relocate(5,12,s),s);
  assert.deepEqual(slots([{},{}],[1,1]),[1,0]);
  assert.throws(()=>studioSettings({positions:[1,1]},2),/espaço/);
  assert.throws(()=>studioSettings({positions:[12]},1),/espaço/);
  assert.throws(()=>studioSettings({ticket:'outro'},2),/identidade/);
  assert.doesNotMatch(seal({host:'<img>',monogram:'<a>'}),/<img>|<a>/);
});
test('assistente prepara rascunho e escolhe a próxima etapa sem publicar',()=>{
  const details=guidedDraft({genre:'talk',title:'Arte em papel',capacity:'80',duration:'60',start:'2031-09-01T19:00',
    columns:'8',venue:'Sala Azul',city:'BH',about:'Conversa sobre artes visuais.',value:'29.90',proof:'on'});
  assert.equal(details.starts_at,'2031-09-01T22:00:00.000Z');
  assert.equal(details.ticket_types[0].price,2990);
  const row={details,checks:[]};
  assert.equal(nextTask(row,0).action,'checks');
  row.checks=required(details).map(([k])=>k);
  assert.equal(nextTask(row,0).action,'run');
  row.rehearsed_at='2030-01-01';
  assert.equal(nextTask(row,0).action,'ready');
  assert.equal(nextTask(row,Date.parse('2032-01-01')).action,'edit');
  assert.equal(guidance('Criar com Tato','desk').action,'guided');
  assert.equal(guidance('Calendário','desk').action,'calendar');
  assert.equal(guidance('Despesas','room',{private:'true'}).action,'balance');
  assert.equal(guidance('Despesas','room',{private:'false'}).action,'stats');
});
test('calendário usa Brasília, ano bissexto e uma entrada por cópia da revisão',()=>{
  const starts_at='2028-03-01T01:30:00Z';
  assert.equal(dayKey(starts_at),'2028-02-29');
  const rooms=[{draft_id:'1',source_revision:2,starts_at}],d={id:'1',revision:2,details:{starts_at}};
  const events=timeline(rooms,[d,{...d,revision:3},{...d,id:'2',archived:true}]);
  assert.equal(events.length,2);
  const days=calendarDays(new Date('2028-02-01T00:00:00Z'),events);
  assert.equal(days.length,29);assert.equal(days[28].items.length,2);
});
test('resultado separa pendência, fila e cancelamento e calcula despesa fixa, variável e tarifa',()=>{
  const name='=1+1',room={details:{ticket_types:[{name,price:5000,capacity:4}]},
    passes:['confirmed','pending','cancelled','waiting'].map(state=>({ticket_type:name,state,cents:4500}))};
  const budget=budgetSettings({venue:5000,staff:2000,unit:1000,fee:250});
  const output=simulate(room,budget,100);
  assert.equal(output.actual.gross,4500);
  assert.equal(output.actual.expense,8113);
  assert.equal(output.actual.profit,-3613);
  assert.equal(output.pending,4500);
  assert.equal(output.forecast.gross,19000);
  assert.equal(output.forecast.profit,7525);
  assert.equal(simulate(room,budget,0).forecast.gross,4500);
  assert.equal(simulate({...room,passes:[]},{},0).actual.margin,null);
  assert.match(reportCSV(output,100,budget),/Lote =1\+1/);
  for(const bad of [{goal:101},{goal:1.2},{ads:-1},{unit:1.5},{fee:10001},{fee:'10'},{html:'bad'}])assert.throws(()=>budgetSettings(bad));
});

test('QR de ingresso privado permanece legível ao renderizar a página inteira em três resoluções',
  {skip:process.env.BC_RENDER_TEST!=='1'},async()=>{
    const {ticketPDF}=await import('../src/adapters/pdf/ticket.js');
    const {execFileSync}=await import('node:child_process');
    const {default:jsQR}=await import('jsqr');
    const {PNG}=await import('pngjs');
    const ticket='PRV-8f0acccb-17c1-4ae8-8272-43ba246abf9e';
    const input=await ticketPDF({ticket,ticket_type:'Livre',city:'BH',venue:'Pátio',title:'Festival de teste',
      organizer:'Central',name:'Pessoa B',starts_at:'2027-01-01T08:30:00Z',duration:90,state:'confirmed',private:true,sample:true});
    for(const dpi of [120,140,160]){
      const img=execFileSync('pdftoppm',['-singlefile','-png','-r',String(dpi),'-'],{input,windowsHide:true,maxBuffer:10000000});
      const {data,width,height}=PNG.sync.read(img);
      assert.equal(jsQR(new Uint8ClampedArray(data),width,height)?.data,'BC3:'+ticket);
    }
  });

test('leitor recupera o QR da área do ingresso quando o restante da página interfere',
  {skip:process.env.BC_RENDER_TEST!=='1'},async()=>{
    const {ticketPDF}=await import('../src/adapters/pdf/ticket.js');
    const {execFileSync}=await import('node:child_process');
    const {default:jsQR}=await import('jsqr');
    const {PNG}=await import('pngjs');
    const ticket='4d8947eb-27e8-4f99-b862-0491dfafa049';
    const input=await ticketPDF({ticket,ticket_type:'Livre',city:'BH',venue:'Pátio',title:'Festival de teste',
      organizer:'Central',name:'Pessoa B',starts_at:'2027-01-01T08:30:00Z',duration:90,state:'confirmed',private:true,sample:true});
    const img=execFileSync('pdftoppm',['-singlefile','-png','-r','160','-'],{input,windowsHide:true,maxBuffer:10000000});
    const {data,width,height}=PNG.sync.read(img);
    assert.equal(readCode(jsQR,new Uint8ClampedArray(data),width,height)?.data,'BC3:'+ticket);
    assert.equal(readCode(()=>({data:'Outro código'}),data,width,height),null);
  });
