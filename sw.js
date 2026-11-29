const CACHE='lifts-v4';
const FILES=['./','index.html','style.css','data.js','body-art.js','figure.js','logic.js','app.js','manifest.webmanifest','icons/icon.svg','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png'];
// Always ask the server for fresh copies (cache:'reload' / 'no-cache'), so a browser's own 10-minute reuse of files
// (GitHub Pages sends max-age=600) can never hide an update.
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all(FILES.map(f=>fetch(new Request(f,{cache:'reload'})).then(r=>{if(!r.ok)throw new Error(f+' '+r.status);return c.put(f,r);})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
// Stale-while-revalidate: instant, works offline; the fresh copy is stored for the next open.
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET') return;
  e.respondWith(caches.open(CACHE).then(async c=>{
    const hit=await c.match(e.request,{ignoreSearch:true});
    const before=hit?hit.clone():null;            // a spare copy: the page consumes `hit`
    const net=fetch(e.request,{cache:'no-cache'}).then(async r=>{
      if(r&&r.ok){
        const changed=before?!(await same(before,r)):false;
        await c.put(e.request,r.clone());
        if(changed) tell();                      // the open page can now reload into the new version
      }
      return r;}).catch(()=>null);
    if(hit){e.waitUntil(net);return nc(hit);}
    const fresh=await net;
    return fresh?nc(fresh):nc(await c.match('index.html'));
  }));
});

// Did the file change? Compare the stored copy with the fresh one.
async function same(a,b){
  const [x,y]=await Promise.all([a.clone().arrayBuffer(),b.clone().arrayBuffer()]);
  if(x.byteLength!==y.byteLength) return false;
  const p=new Uint8Array(x),q=new Uint8Array(y);
  for(let i=0;i<p.length;i++) if(p[i]!==q[i]) return false;
  return true;
}
function tell(){ self.clients.matchAll({type:'window'}).then(cs=>cs.forEach(c=>c.postMessage('lifts-updated'))); }

// Hand files to the page marked "check before reusing": otherwise the browser may reuse its in-memory copy for the
// 10 minutes GitHub Pages allows, even after we have stored a newer file (a reload would still show the old one).
function nc(r){
  if(!r||r.type!=='basic'||r.status!==200) return r;
  const h=new Headers(r.headers); h.set('Cache-Control','no-cache');
  return new Response(r.body,{status:r.status,statusText:r.statusText,headers:h});
}
