import {requireThat} from '../validacao.js';

export function reservation(event, taken, now) {
  requireThat(event?.published && new Date(event.starts_at)>now, 'Inscrições encerradas ou evento indisponível.',409);
  return taken < event.capacity ? 'confirmed' : 'waiting';
}

export function allowCheckIn(row, now, rehearsal) {
  requireThat(row,'Ingresso não encontrado neste evento.',404);
  requireThat(row.state === 'confirmed','Este ingresso não tem vaga confirmada.',409);
  requireThat(!row.checked_at,'Esta presença já foi registrada.',409);
  const start = new Date(row.starts_at).getTime();
  requireThat(rehearsal || (now.getTime() >= start-7200000 && now.getTime() <= start+row.duration*60000+7200000),
    'Check-in fora do período permitido.',409);
}
