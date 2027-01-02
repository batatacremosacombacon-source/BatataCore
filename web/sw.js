const cacheName='batatacore-offline-48';
const files=['/offline.html','/offline.css','/offline.js','/offline-store.js','/assets/app192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith('batatacore-offline-')&&name!==cacheName)await caches.delete(name);
  await self.clients.claim();
})()));
// Nunca gravar a agenda, o painel, links de acesso, documentos ou chamadas da API.
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==self.location.origin||u.search)return;
  const cached=path=>caches.open(cacheName).then(c=>c.match(path));
  if(r.mode==='navigate'&&(u.pathname==='/'||u.pathname==='/eventos'||/^\/evento\/[a-z0-9-]+$/i.test(u.pathname))){
    e.respondWith(fetch(r).catch(()=>cached('/offline.html')));
  }else if(files.includes(u.pathname)){
    e.respondWith(fetch(r).catch(()=>cached(u.pathname)));
  }
});
