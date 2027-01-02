export function coverUrl(e){
  if(e.has_banner)return '/api/v1/events/'+e.id+'/banner?v='+e.revision;
  const art=e.media==='padrao'?(e.cover||'comunidade'):e.media;
  return '/assets/'+art+'.'+(['comunidade','producao','encontro','orbita','mare','luzes'].includes(art)?'webp':'png');
}
