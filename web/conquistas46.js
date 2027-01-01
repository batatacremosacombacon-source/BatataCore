const cityKey=v=>v.trim().replace(/\s+/g,' ').toLocaleLowerCase('pt-BR');
export function achievements(trips){
  const visits=trips.filter(t=>t.state==='confirmed'&&t.checked_at);
  const cities=[...new Map(visits.map(t=>[cityKey(t.city),t.city])).values()];
  const certificates=visits.filter(t=>t.certificate);
  const memories=visits.filter(t=>t.keepsake||t.has_photo);
  const weekend=visits.some(t=>t.festival==='sol43'&&[1,2,3].every(n=>t.days?.includes(n)));
  const medals=[
    ['Primeira fila','Entrar em um evento',visits.length,1],
    ['Diário de bordo','Guardar uma memória',memories.length,1],
    ['De cidade em cidade','Conhecer duas cidades',cities.length,2],
    ['Colecionador','Participar de três eventos',visits.length,3],
    ['Maratona','Entrar nos três dias do festival',Number(weekend),1],
    ['Aprendiz','Conquistar um certificado',certificates.length,1]
  ].map(([title,hint,n,goal])=>({title,hint,n:Math.min(goal,n),goal,earned:n>=goal}));
  const earned=medals.filter(m=>m.earned).length;
  const outfits={classic:'Clássico'},colors={midnight:'Noite',coral:'Coral',jade:'Jade'};
  if(visits.length)outfits.explorer='Explorador';
  if(memories.length)colors.aurora='Aurora';
  if(weekend||cities.length>=2)outfits.maestro='Maestro';
  if(earned>=4)outfits.royal='Majestade';
  return {cities,visits,certificates,memories,medals,earned,outfits,colors};
}
