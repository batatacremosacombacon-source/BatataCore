// O armazenamento contém apenas a credencial da portaria e informações públicas.
const storeName='passes';
const preference='preference';
const fingerprint=async ticket=>{
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ticket));
  return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
};

async function localPass(t){
  const id=await fingerprint(t.ticket);
  const expires=Date.parse(t.starts_at)+Number(t.duration)*60000+7200000;
  if(t.isDemo!==false||t.state!=='confirmed'||t.checked_at||t.cancelled_at||
    !(expires>Date.now())||!/^BC3:S1\.[\w-]{22}\.[\w-]{43}$/.test(t.entryCode)||
    !/^data:image\/png;base64,[\w+/]+=*$/.test(t.qr))return {id};
  const {title,city,venue,starts_at,qr,entryCode}=t;
  return {id,title,city,venue,starts_at,qr,entryCode,expires};
}

// Leitura, expiração, preferência e atualização na mesma transação.
export async function offlineWallet({tickets=[],clear=false,enabled}={}){
  const updates=await Promise.all(tickets.filter(t=>t?.ticket).map(localPass));
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open('batatacore-wallet',1);
    open.onupgradeneeded=()=>open.result.createObjectStore(storeName,{keyPath:'id'});
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result;
      const tx=db.transaction(storeName,'readwrite');
      const store=tx.objectStore(storeName);
      const query=store.getAll();
      let result;
      tx.onabort=()=>{db.close();reject(tx.error);};
      tx.oncomplete=()=>{db.close();resolve(result);};
      query.onsuccess=()=>{
        const items=new Map(query.result.map(row=>[row.id,row]));
        const active=enabled??items.get(preference)?.enabled??true;
        items.delete(preference);
        if(enabled!==undefined)store.put({id:preference,enabled:active});
        for(const [id,item] of items){
          if(clear||!active||!(item.expires>Date.now())){
            items.delete(id);
            store.delete(id);
          }
        }
        if(active&&!clear)for(const pass of updates){
          if(pass.qr){store.put(pass);items.set(pass.id,pass);}
          else {store.delete(pass.id);items.delete(pass.id);}
        }
        result={enabled:active,passes:[...items.values()].sort((a,b)=>Date.parse(a.starts_at)-Date.parse(b.starts_at))};
      };
    };
  });
}

export async function offlineControls(root,tickets){
  if(!root)return;
  const feedback=document.createElement('p'),button=document.createElement('button');
  button.className='textBtn';
  button.type='button';
  feedback.setAttribute('role','status');
  root.replaceChildren(feedback,button);
  async function show(enabled){
    button.disabled=true;
    try{
      const state=await offlineWallet({tickets,enabled});
      if(!root.isConnected)return;
      const ready='serviceWorker' in navigator&&await navigator.serviceWorker.getRegistration('/');
      feedback.textContent=!state.enabled?'Cópias offline desativadas neste aparelho.':
        !ready?.active?'A carteira offline ainda não está pronta. Guarde o PDF.':
        state.passes.length?'QR salvo neste aparelho. Quem tiver acesso a ele poderá ver o ingresso sem internet.':
        'Nenhum ingresso disponível offline.';
      button.textContent=state.enabled?'Apagar cópias e desativar neste aparelho':'Salvar ingressos neste aparelho';
      button.onclick=()=>show(!state.enabled);
      button.disabled=false;
    }catch{
      feedback.textContent='Não foi possível acessar a carteira offline. Guarde o PDF.';
      button.hidden=true;
    }
  }
  await show();
}
