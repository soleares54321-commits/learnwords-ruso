// офлайн: оболочка приложения + скачанные темы. VER, MEDIA подставляет собрать_github.py
const VER='5613192b',COVERS=["img/food_000.jpg?v=0aa4012d", "img/animals_000.jpg?v=350a5700", "img/clothing_000.jpg?v=2c3da679", "img/transport_000.jpg?v=44dc6fbd", "img/body_000.jpg?v=643112a1", "img/city_000.jpg?v=7608ef48", "img/home_000.jpg?v=014d4e6e", "img/kitchen_000.jpg?v=0487ef40", "img/adjectives_000.jpg?v=ed347781", "img/appliances_000.jpg?v=36c45646", "img/basics_000.jpg?v=8542e89d", "img/bathroom_000.jpg?v=394ede20", "img/colors_000.jpg?v=be6e0531", "img/cosmetics_000.jpg?v=a6727c4e", "img/phrasal_000.jpg?v=0e89a75c", "img/verbs_000.jpg?v=c484cca8"];
const SHELL='rw-shell-'+VER,MEDIA='rw-media';
const FILES=['./','data.js','media.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','ru/','ru/manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(SHELL);await c.addAll(FILES.map(u=>new Request(u,{cache:'reload'})));
  const m=await caches.open(MEDIA);
  await Promise.all(COVERS.map(async u=>{if(!await m.match(u))await m.add(new Request(u,{cache:'reload'})).catch(()=>{})}));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('rw-shell-')&&k!==SHELL)await caches.delete(k);
  await self.clients.claim();
})()));
// Safari просит звук кусками (Range) — из сохранённого отдаём нужный кусок
async function part(req,res){
  const r=/bytes=(\d*)-(\d*)/.exec(req.headers.get('range')||'');if(!r)return res;
  const b=await res.arrayBuffer(),n=b.byteLength;
  let a=r[1]?+r[1]:n-+r[2],z=r[1]&&r[2]?Math.min(+r[2],n-1):n-1;
  return new Response(b.slice(a,z+1),{status:206,headers:{'Content-Type':res.headers.get('Content-Type')||'audio/mpeg','Content-Range':'bytes '+a+'-'+z+'/'+n,'Content-Length':String(z-a+1),'Accept-Ranges':'bytes'}});
}
async function media(req){
  const m=await caches.open(MEDIA);let r=await m.match(req.url);
  if(r)return part(req,r);
  try{return await fetch(req)}catch(e){r=await m.match(req.url,{ignoreSearch:true});if(r)return part(req,r);throw e}
}
// оболочка: сначала свежая из сети (не дольше 3 с), без сети — сохранённая
async function shell(req){
  const c=await caches.open(SHELL),key=req.mode==='navigate'?new URL(req.url).pathname.replace(/index\.html$/,''):req.url;
  const saved=await c.match(key,{ignoreSearch:true});
  const net=fetch(req.url,{cache:'no-cache'}).then(r=>{if(r.ok&&saved)c.put(key,r.clone());return r});
  if(!saved)return net;
  return Promise.race([net.then(r=>r.ok?r:saved),new Promise(ok=>setTimeout(()=>ok(saved),3000))]).catch(()=>saved);
}
self.addEventListener('fetch',e=>{
  const q=e.request,u=new URL(q.url);
  if(q.method!=='GET'||u.origin!==location.origin||q.cache==='reload')return;
  e.respondWith(/\/(img|audio)\//.test(u.pathname)?media(q):shell(q));
});
