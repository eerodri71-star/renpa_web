const CACHE='renpa-movil-ais20-20261218-mpn-fix1';
const CORE=["js/mpn-core.js?v=14", "js/mpn.js?v=20261218-mpn", "css/mpn.css?v=20261218-mpn", "data/mpn.json?v=20261214T145131Z", "data/mpn-municipios.json?v=20261214T145131Z", "index.html", "js/punto-original.js?v=20261214T145131Z", "css/styles.css?v=ais14r1", "js/public.js?v=20261218-mpn", "js/tutorial.js?v=313", "manifest.webmanifest", "manifest.webmanifest?v=ais14r1", "assets/cabecera.png", "assets/logo-marca-parque-natural.png", "icon-180.png", "icon-192.png", "icon-512.png", "miniatura-ais-andalucia-13.png", "data/estadisticas.js?v=20261214T145131Z", "data/RENPA_datos.js?v=20261214T145131Z", "data/RENPA_geo.js?v=20261214T145131Z", "data/RENPA_espacios_completos.js?v=20261214T145131Z", "config-publicacion.js", "correcciones-iniciales.js?v=20261214T145131Z", "cargar-correcciones.js?v=20261214T145131Z-ui1", "data/punto-indice.json?v=20261214T145131Z", "data/punto-original.bin?v=20261214T145131Z"];
const REQUIRED={"js/mpn.js?v=20261218-mpn": "d6745cbde0c2d32abffa3a32472ce80b809feb07b86512e7c88eaf0ca0d888ef", "css/mpn.css?v=20261218-mpn": "a1481201e8862ed6cd2af7f4e5c3ad575c08a0f275da0e3616fa07e1508bc0fd", "assets/logo-marca-parque-natural.png": "dea2e306f18292c2f6b0a86ab8a8be9d7937307328b36ee53907454f7af817b7", "index.html": "f7b14c474a277095eb31de488413194240215981f6fc4cf591e2c2bbc4d4da5b"};
const REUSABLE={"js/mpn-core.js?v=14": "bac89a6ea02ae26404a07b8b5e4f196603c0956a9bcc0a64014ed7415bc90252", "data/mpn-municipios.json?v=20261214T145131Z": "b1d5b1a3351ae1f882b6d974b7ce923c0a9f61f88c17df43fb0c19812cc5f2bd", "js/punto-original.js?v=20261214T145131Z": "40b9817ff06b622db2f25a914e714abfb01bd6fc57a230a63050df0ffbd16730", "css/styles.css?v=ais14r1": "93dec6c1b61701836a02090c8bb0bf589fb474a35ae8b5fd2418d237418cc6b1", "js/public.js?v=20261218-mpn": "67558cbfd272b456b86c9205f9725bd98d5efb072cd2e185e3511599252c544a", "js/tutorial.js?v=313": "df99083891ab85347f4b4476a8bc9d397bdfcd7a006aadf11eb9c66e2d4c927e", "assets/cabecera.png": "ec16cd9ffc369496a48979fd1746c71d3e6f1fc8a3462020d69d33375c6f4ace", "icon-180.png": "d246fba01f7962aae868090fc19371f02f6c2bcb0ba752c8fec6007f793c3d6d", "icon-192.png": "40f3fd4089f1a6f722830f753ec5d409f440bc876bab95a115ca46f4c51214b9", "icon-512.png": "7af79067174a5d96c226c49c2b8d740278975eef5bf10133403dd292e95b3f48", "miniatura-ais-andalucia-13.png": "4212d9765c42a964d9eccb67b3115ac36651bfb35059f972cf36e06dd271cffa", "data/estadisticas.js?v=20261214T145131Z": "24d9934a2bcf3080cf32b5e3446f6b770e2636016ea789c47824e4a15b66d8c4", "data/RENPA_datos.js?v=20261214T145131Z": "e55414dc1a9114883267b520e9888dde7b9041599bce6cab2790cacfb8db1a12", "data/RENPA_geo.js?v=20261214T145131Z": "611c7ec5c6463aa45f9a3bbf3fdfe06d8d175ab18774f0877aadfa8713f9325d", "data/RENPA_espacios_completos.js?v=20261214T145131Z": "b756885a1a0a3673171e7e0a18ff95782164c6903dc40edb22e8426c75424d48", "config-publicacion.js": "b8f13cf17912d621db760a3ff5f2d1179ae292887e19740b62dc1d414907c408", "correcciones-iniciales.js?v=20261214T145131Z": "fbf2e33c50d2efcc191ff754ef1088a1a62a58cd10c7ddea6da269a75e60737e", "cargar-correcciones.js?v=20261214T145131Z-ui1": "09fc75c7d4404515a7e11118b2a4ac065ec047042447effae2be0af5ca76887c", "data/punto-indice.json?v=20261214T145131Z": "cdc1b0dcb6f700b321190329ce0a66747942a32727dc360e0ec4c58fa046ba9d", "data/punto-original.bin?v=20261214T145131Z": "ebd5a97a1a3a88d5e72e68517560e33ea96b550c14628115ef2b83c45d8e8032"};
const absolute=p=>new URL(p,self.registration.scope).href;
// Preparar una versión completa, con reintentos y sin tocar la anterior.
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function notify(message){
 try{for(const client of await self.clients.matchAll({type:'window',includeUncontrolled:true}))client.postMessage({kind:'AIS_UPDATE',...message});}catch(_){}
}
async function digest(bytes){
 const value=await crypto.subtle.digest('SHA-256',bytes);
 return Array.from(new Uint8Array(value),b=>b.toString(16).padStart(2,'0')).join('');
}
async function matches(response,path,hash){
 const bytes=await response.clone().arrayBuffer();
 if(await digest(bytes)===hash)return true;
 // A text file can have different line endings after upload, without changing its content.
 if(/\.(js|json|css|html)(?:\?|$)/i.test(path)){
  const text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);
  return await digest(new TextEncoder().encode(text.replace(/\r\n/g,'\n')))===hash;
 }
 return false;
}
async function reuseVerified(c,path){
 const expected=REUSABLE[path];if(!expected)return false;
 for(const name of await caches.keys()){
  if(name===CACHE||!name.startsWith('renpa-movil-'))continue;
  try{
   const old=await caches.open(name);
   const keys=await old.keys();
   const target=new URL(absolute(path));
   const candidates=keys.filter(k=>{const u=new URL(k.url);return u.origin===target.origin&&u.pathname===target.pathname;});
   candidates.sort((a,b)=>Number(b.url===target.href)-Number(a.url===target.href));
   for(const key of candidates){
    const response=await old.match(key);
    if(response&&response.ok&&await matches(response,path,expected)){
     await c.put(absolute(path),response);return true;
    }
   }
  }catch(error){if(error.name==='QuotaExceededError')throw error;console.warn('AIS: recurso guardado no reutilizable',path,error);}
 }
 return false;
}
async function download(c,path){
 if(await reuseVerified(c,path))return;
 let failure;
 const target=absolute(path), bare=absolute(path.split('?')[0]);
 const urls=path==='index.html'?[absolute('index.html?ais-release=2.0.2-mpn-fix1'),target]:[target,...(bare===target?[]:[bare])];
 for(let attempt=1;attempt<=3;attempt++){
  for(const url of urls){
   const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),45000);
   try{
    const response=await fetch(new Request(url,{cache:'reload',signal:controller.signal}));
    if(!response.ok)throw Error('HTTP '+response.status);
    if(path!=='index.html' && /text\/html/i.test(response.headers.get('content-type')||''))throw Error('el servidor devolvió HTML en lugar del archivo');
    if(path==='index.html'){const html=await response.clone().text();if(!html.includes('name="ais-release" content="2.0.2"')||!html.includes('js/mpn.js?v=20261218-mpn')||!html.includes('css/mpn.css?v=20261218-mpn'))throw Error('la nueva interfaz aún no está publicada');}
    const expected=REQUIRED[path]||REUSABLE[path];
    if(expected&&!(await matches(response,path,expected)))throw Error('el archivo no corresponde a esta edición');
    await c.put(target,response);return;
   }catch(error){failure=error;if(error.name==='QuotaExceededError')throw error;}
   finally{clearTimeout(timeout);}
  }
  if(attempt<3)await pause(attempt*700);
 }
 throw Error(path.split('?')[0]+': '+(failure?.message||String(failure))+' (sin copia compatible disponible)');
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 try{
  const c=await caches.open(CACHE);let done=0;
  await notify({phase:'progress',done,total:CORE.length});
  // Limitar las descargas simultáneas evita saturar dispositivos móviles.
  for(let i=0;i<CORE.length;i+=3){
   const results=await Promise.allSettled(CORE.slice(i,i+3).map(async path=>{await download(c,path);await notify({phase:'progress',done:++done,total:CORE.length});}));
   const failed=results.find(r=>r.status==='rejected');if(failed)throw failed.reason;
  }
  for(const path of CORE)if(!await c.match(absolute(path)))throw Error('Falta '+path);
  await self.skipWaiting();
 }catch(error){
  await notify({phase:'error',detail:error.message||String(error)});
  console.error('AIS: no se pudo preparar la actualización',error);
  try{await caches.delete(CACHE);}catch(_){}
  throw error;
 }
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await Promise.all((await caches.keys()).filter(k=>k.startsWith('renpa-movil-')&&k!==CACHE).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);if(r.method!=='GET'||!u.href.startsWith(self.registration.scope))return;
 const path=u.pathname.slice(new URL(self.registration.scope).pathname.length)+u.search;
 if(u.pathname.endsWith('/manifest.webmanifest')){e.respondWith((async()=>{try{const v=await fetch(r,{cache:'no-cache'});if(v.ok)return v;}catch(e){}const c=await caches.open(CACHE);return (await c.match(absolute(path)))||(await c.match(absolute('manifest.webmanifest?v=ais14r1')))||Response.error();})());return;}
 if(r.mode==='navigate'){e.respondWith(caches.open(CACHE).then(c=>c.match(absolute('index.html'))).then(v=>v||fetch(r)));return;}
 if(CORE.includes(path))e.respondWith(caches.open(CACHE).then(c=>c.match(absolute(path))).then(v=>v||fetch(r)));
});
