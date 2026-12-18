(function(){'use strict';
const C=window.MPNCore, $=id=>document.getElementById(id), E=(tag,text,cls)=>{let e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}, S=(tag,attrs={})=>{let e=document.createElementNS('http://www.w3.org/2000/svg',tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v));return e;};
const colors={PN:'#257344',PA:'#b26a24',TN:'#286aa1'};
const familyCatalog={PA:['Panes y pasteles','Embutidos y chacinas','Quesos y derivados lácteos','Vinos y licores','Productos cosméticos naturales','Artículos de corcho','Muebles y objetos de madera','Tejidos','Artículos de cuero','Objetos de cuerno y hueso','Objetos de piedra','Objetos de cerámica','Objetos metálicos','Conservas de verduras y frutas','Conservas de carnes y pescados','Miel','Sal'],PN:['Corcho','Madera','Hierbas','Legumbres y frutos secos','Aceite','Setas','Frutas y hortalizas','Huevos','Carnes y Pescados'],TN:['Alojamiento','Restauración','Turismo ecológico','Turismo activo','Intermediación turística']};
let dataset,geo,loading,rows=[],selected='',baseView=[0,0,530,320],view=[...baseView],markerLayer,geoLayer,outlineLayer,svg,prodIndex=new Map(),catalogRows=[];
const panel=$('mpnPanel'),f={prov:$('mpnProv'),mun:$('mpnMun'),space:$('mpnSpace'),type:$('mpnType'),family:$('mpnFamily'),q:$('mpnSearch')};

// Símbolos SVG propios: misma simbología en mapa, leyenda, tarjetas y etiquetas.
function badgeShape(type,fill,outline,approx=false){
 const attrs={fill,stroke:outline,'stroke-width':approx?1.8:1.1,'stroke-linejoin':'round'};
 if(approx)attrs['stroke-dasharray']='3 2';
 return type==='PN'?S('circle',{cx:0,cy:0,r:13,...attrs}):type==='PA'?S('rect',{x:-12.5,y:-12.5,width:25,height:25,rx:6,...attrs}):S('path',{d:'M-6.5-12H6.5L13-5V5L6.5 12H-6.5L-13 5V-5Z',...attrs});
}
function addGlyph(parent,type,color){
 const g=S('g',{fill:'none',stroke:color,'stroke-width':'1.65','stroke-linecap':'round','stroke-linejoin':'round','pointer-events':'none'});
 const p=d=>S('path',{d}); const dot=(cx,cy,r)=>S('circle',{cx,cy,r,fill:color,stroke:'none'});
 if(type==='PN'){
  // Rama con dos hojas: producto de origen natural.
  g.append(p('M-7 8Q0 3 6-7'),p('M-1 3C-8 3-10-2-8-7C-2-7 1-3-1 3Z'),p('M1 0C0-7 5-10 10-9C10-3 7 0 1 0Z'));
 }else if(type==='PA'){
  // Cuña de queso, con corteza y agujeros; botella de vino.
  g.append(p('M-10 1L-4-4L1 1L-10 1V8H1V1'),dot(-7,4.5,1.05),dot(-2,5.5,.9),dot(-4.5,-.4,.65));
  g.append(p('M6-9H8V-4L10-1V7Q10 8 9 8H5Q4 8 4 7V-1L6-4Z'),p('M4 1H10M4 5H10'),p('M5.5-9H8.5'));
 }else if(type==='TN'){
  // Silueta de montaña al fondo y senderista con mochila y bastón.
  g.append(S('path',{d:'M-10 0L-4-8L0-3L3-6L10 2M-6-5L-4-3L-2-5', 'stroke-width':1.3,opacity:'.85'}));
  // Fondo del pictograma despejado alrededor del caminante.
  g.append(dot(-1,-1.7,1.7),p('M-2 1L1 3L4 2M-2 1L-3.5 5L-6.5 8M-3.5 5L1 8M-3 1L-5 1L-6 4L-4 5M4 1V9'));
 }
 parent.append(g);
}
function typeIcon(type){
 const svg=S('svg',{viewBox:'-14 -14 28 28','aria-hidden':'true',focusable:'false',class:'mpnTypeIcon'});
 svg.append(badgeShape(type,colors[type],colors[type]));addGlyph(svg,type,'#fff');return svg;
}
function renderLegend(){
 const legend=panel.querySelector('.mpnLegend');if(!legend)return;
 const items=Object.keys(C.types).map(type=>{const span=E('span');span.append(typeIcon(type),document.createTextNode(C.types[type]));return span;});
 legend.replaceChildren(...items);
 for(const type of Object.keys(C.types)){
  const card=$('mpnCount'+type)?.parentElement;if(card&&!card.querySelector('.mpnTypeIcon'))card.prepend(typeIcon(type));
 }
}

function options(el,values,label,old=el.value){el.replaceChildren(new Option(label,''));for(const v of values){let [key,name]=Array.isArray(v)?v:[v,v];el.add(new Option(name,key));}if([...el.options].some(o=>o.value===old))el.value=old;}
const stamp=d=>String(d.fecha||'')+'|'+String(d.revision||'');
const order=a=>[...new Set(a.filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));function uniqueNorm(a){const m=new Map();for(let x of a)if(x&&!m.has(C.norm(x)))m.set(C.norm(x),x);return order([...m.values()]);}
function path(rings){return rings.map(p=>p.map(r=>r.map(([x,y],i)=>(i?'L':'M')+x+','+y).join('')+'Z').join('')).join('');}
function initialise(){svg=$('mpnMap');outlineLayer=S('g');geoLayer=S('g');markerLayer=S('g');svg.append(outlineLayer,geoLayer,markerLayer);svg.setAttribute('viewBox',view.join(' '));svg.setAttribute('preserveAspectRatio','xMidYMid meet');
 const border=S('path',{d:path(geo.outline),fill:'#edf4e9',stroke:'#77988a','stroke-width':'.9','fill-rule':'evenodd','vector-effect':'non-scaling-stroke'});outlineLayer.append(border);
 for(const m of geo.municipios){let p=S('path',{d:path(m.rings),fill:'transparent',stroke:'#c3d5c9','stroke-width':'.35','fill-rule':'evenodd','vector-effect':'non-scaling-stroke','data-cod':m.cod});geoLayer.append(p);}
 let loX=Infinity,loY=Infinity,hiX=-Infinity,hiY=-Infinity;for(const m of geo.municipios)for(const p of m.rings)for(const [x,y] of p[0]){loX=Math.min(loX,x);loY=Math.min(loY,y);hiX=Math.max(hiX,x);hiY=Math.max(hiY,y);}baseView=[loX-12,loY-12,hiX-loX+24,hiY-loY+24];view=[...baseView];
 // Gestos sobre el SVG estable, no sobre los marcadores que se regeneran.
 const pointers=new Map();let gesture=null,hadMotion=false,tapMarker=null,frame=0;
 const point=e=>({x:e.clientX,y:e.clientY});
 const world=(p,m)=>{let q=svg.createSVGPoint();q.x=p.x;q.y=p.y;return q.matrixTransform(m);};
 const pos=e=>world(point(e),svg.getScreenCTM().inverse());
 const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const flush=()=>{if(frame){cancelAnimationFrame(frame);frame=0;drawView();}};
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;drawView();});};
 function begin(){
  flush();const a=[...pointers.values()];if(!a.length){gesture=null;return;}
  const m=svg.getScreenCTM();if(!m){gesture=null;return;}
  const inv=m.inverse(),v=[...view],center=a.length>=2?mid(a[0],a[1]):a[0];
  gesture={v,inv,center,anchor:world(center,inv),d:a.length>=2?Math.max(1,distance(a[0],a[1])):0};
 }
 svg.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'&&e.button!==0)return;
  if(!pointers.size){hadMotion=false;tapMarker=e.target.closest('[data-marker]');}
  pointers.set(e.pointerId,point(e));
  // Capturar ambos dedos, incluso si empiezan sobre una empresa.
  try{svg.setPointerCapture(e.pointerId);}catch(_){}
  if(pointers.size>=2){hadMotion=true;tapMarker=null;}
  begin();
 });
 svg.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId))return;
  pointers.set(e.pointerId,point(e));if(!gesture)return;
  const a=[...pointers.values()],g=gesture,v=g.v;
  if(a.length>=2&&g.d){
   const factor=Math.max(1/v[2],Math.min(baseView[2]*3/v[2],g.d/Math.max(1,distance(a[0],a[1]))));
   const p=world(mid(a[0],a[1]),g.inv);
   view=[g.anchor.x-(p.x-v[0])*factor,g.anchor.y-(p.y-v[1])*factor,v[2]*factor,v[3]*factor];
  }else{
   if(!hadMotion&&distance(a[0],g.center)<5)return;
   const p=world(a[0],g.inv);view=[v[0]+g.anchor.x-p.x,v[1]+g.anchor.y-p.y,v[2],v[3]];
  }
  hadMotion=true;tapMarker=null;schedule();
 });
 function end(e){
  if(!pointers.has(e.pointerId))return;
  pointers.delete(e.pointerId);flush();
  if(pointers.size){hadMotion=true;tapMarker=null;begin();return;}
  gesture=null;
  if(e.type==='pointerup'&&!hadMotion&&tapMarker?.isConnected)tapMarker.dispatchEvent(new Event('mpnactivate'));
  tapMarker=null;
 }
 for(const name of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(name,end);
 svg.addEventListener('wheel',e=>{e.preventDefault();if(pointers.size)return;flush();zoom(Math.exp(Math.max(-1,Math.min(1,e.deltaY*(e.deltaMode===1?.035:e.deltaMode===2?.7:.0025)))),pos(e));},{passive:false});
 $('mpnZoomIn').onclick=()=>zoom(.7);$('mpnZoomOut').onclick=()=>zoom(1.43);$('mpnResetMap').onclick=()=>{view=[...baseView];drawView();};$('mpnFit').onclick=fit;
 for(const [k,el] of Object.entries(f)){el.addEventListener(k==='q'?'input':'change',()=>{selected='';if(k==='mun')syncMunicipio();if(k==='type'){setFamilies();if(f.family.value&&!catalogRows.some(r=>matches(r,'family',C.norm(f.q.value),'')&&matchingProducts(r,f.family.value).length))f.family.value='';}render();if(k==='prov'||k==='mun'||k==='space')fit();});}
 renderLegend();initMunicipio();
 $('mpnReset').onclick=()=>{Object.values(f).forEach(el=>el.value='');syncMunicipio();setFamilies();selected='';render();view=[...baseView];drawView();};
 $('mpnCloseDetail').onclick=()=>{$('mpnDetail').hidden=true;selected='';drawMarkers();};window.addEventListener('resize',()=>{if(!panel.hidden&&dataset)drawMarkers();});
}
function drawView(){svg.setAttribute('viewBox',view.join(' '));drawMarkers();}
function zoom(factor,p={x:view[0]+view[2]/2,y:view[1]+view[3]/2}){if(view[2]*factor<1||view[2]*factor>baseView[2]*3)return;view=[p.x+(view[0]-p.x)*factor,p.y+(view[1]-p.y)*factor,view[2]*factor,view[3]*factor];drawView();}
const hasMapPoint=r=>r.precision!=='municipio'&&Number.isFinite(r.x)&&Number.isFinite(r.y);
function fit(){let rs=rows.filter(hasMapPoint);if(!rs.length){view=[...baseView];drawView();return;}let xs=rs.map(r=>r.x),ys=rs.map(r=>r.y),lo=Math.min(...xs),hi=Math.max(...xs),bo=Math.min(...ys),to=Math.max(...ys);let w=Math.max(12,hi-lo+18),h=Math.max(12,to-bo+18),ratio=baseView[2]/baseView[3];w=Math.max(w,h*ratio);h=w/ratio;view=[(lo+hi-w)/2,(bo+to-h)/2,w,h];drawView();}
// Canonicalizar las variantes también cuando el catálogo se actualiza en línea.
function familyName(x){return /^(otros )?plantas (de )?vivero$/.test(C.norm(x))?'Otros (Plantas de vivero)':String(x||'').trim();}
const familyKey=x=>C.norm(familyName(x));
function products(r){return r._products||(prodIndex.get(r.reg+'|'+r.tipo)||[]).filter(p=>C.spaceMatch(r.espacio,p.espacio));}
function familyMatches(r,v){return !v||products(r).some(p=>p.familias.some(x=>familyKey(x)===familyKey(v)));}
function setMunicipios(){options(f.mun,geo.municipios.slice().sort((a,b)=>a.name.localeCompare(b.name,'es')).map(m=>[m.cod,m.name+' · '+m.prov]),'Todos los municipios');syncMunicipio();}
function rowText(r){return C.norm([r.nombre,r.reg,r.municipio,r.espacio].join(' '));}
function productText(p){return C.norm([p.nombre,...p.familias.map(familyName)].join(' '));}
function matches(r,skip='',q=C.norm(f.q.value),family=skip==='family'?'':f.family.value){
 if(!((skip==='prov'||!f.prov.value||r.provincia===f.prov.value)&&(skip==='mun'||!f.mun.value||r.cod===f.mun.value)&&(skip==='space'||matchesSpace(r,f.space.value))&&(skip==='type'||!f.type.value||r.tipo===f.type.value)&&familyMatches(r,family)))return false;
 if(family)return matchingProducts(r,family,q).length>0;
 return !q||r._text.includes(q)||r._familyText.includes(q)||products(r).some(p=>productText(p).includes(q));
}
function matchingProducts(r,family=f.family.value,q=C.norm(f.q.value)){return products(r).filter(p=>(!family||p.familias.some(x=>familyKey(x)===familyKey(family)))&&(!q||r._text.includes(q)||productText(p).includes(q)));}
function selectedProducts(rs){return [...new Set(rs.flatMap(r=>matchingProducts(r)))];}
// Facetas: cada opción se evalúa con los otros filtros, nunca consigo misma.
function refreshAvailability(){
 const q=C.norm(f.q.value),fields={prov:r=>[r.provincia],mun:r=>[r.cod],space:r=>[C.norm(r.espacio)],type:r=>[r.tipo]};
 for(const [k,keys] of Object.entries(fields)){const valid=new Set(catalogRows.filter(r=>matches(r,k,q,k==='type'?'':f.family.value)).flatMap(keys));for(const opt of f[k].options){const key=k==='space'?C.norm(opt.value):opt.value;opt.disabled=!!opt.value&&!valid.has(key);}}
 const eligible=catalogRows.filter(r=>matches(r,'family',q,''));
 const available=new Set(eligible.flatMap(r=>matchingProducts(r,'',q).flatMap(p=>p.familias.map(familyKey))));
 for(const opt of f.family.options)opt.disabled=!!opt.value&&!available.has(familyKey(opt.value));
}

let munActive=-1;
function syncMunicipio(){const input=$('mpnMunSearch');input.value=f.mun.value?f.mun.selectedOptions[0].textContent:'';closeMunicipios();}
function closeMunicipios(){const list=$('mpnMunOptions');list.hidden=true;$('mpnMunSearch').setAttribute('aria-expanded','false');$('mpnMunSearch').removeAttribute('aria-activedescendant');$('mpnMunToggle').setAttribute('aria-expanded','false');munActive=-1;}
function chooseMunicipio(value){if(![...f.mun.options].some(o=>o.value===value&&!o.disabled))return;f.mun.value=value;syncMunicipio();f.mun.dispatchEvent(new Event('change',{bubbles:true}));}
function showMunicipios(query=''){const list=$('mpnMunOptions'),input=$('mpnMunSearch'),q=C.norm(query);list.replaceChildren();let choices=[...f.mun.options].filter(o=>!o.value||!q||C.norm(o.textContent).includes(q));for(const [i,o] of choices.entries()){const b=E('button',o.textContent,'mpnMunOption');b.type='button';b.id='mpnMunOpt'+i;b.setAttribute('role','option');b.setAttribute('aria-selected',String(o.value===f.mun.value));b.dataset.value=o.value;b.disabled=o.disabled;b.setAttribute('aria-disabled',String(o.disabled));b.addEventListener('pointerdown',e=>e.preventDefault());b.onclick=()=>chooseMunicipio(o.value);list.append(b);}list.hidden=false;input.setAttribute('aria-expanded','true');$('mpnMunToggle').setAttribute('aria-expanded','true');munActive=-1;input.removeAttribute('aria-activedescendant');if(choices.length===1&&q)list.append(E('p','No se han encontrado municipios.','mpnMunEmpty'));}
function initMunicipio(){const input=$('mpnMunSearch'),toggle=$('mpnMunToggle'),list=$('mpnMunOptions');input.addEventListener('focus',()=>{input.select();showMunicipios('');});input.addEventListener('input',()=>{if(!input.value&&f.mun.value){f.mun.value='';f.mun.dispatchEvent(new Event('change',{bubbles:true}));}showMunicipios(input.value);});toggle.onclick=()=>{if(!list.hidden){closeMunicipios();return;}input.focus();showMunicipios('');};input.addEventListener('keydown',e=>{if(e.key==='Escape'){syncMunicipio();return;}if(!['ArrowDown','ArrowUp','Enter'].includes(e.key))return;e.preventDefault();if(list.hidden)showMunicipios(input.value);const opts=[...list.querySelectorAll('[role=option]:not(:disabled)')];if(e.key==='Enter'){const pick=opts[munActive]||(opts.length===2&&input.value?opts[1]:null);if(pick)chooseMunicipio(pick.dataset.value);return;}munActive=Math.max(0,Math.min(opts.length-1,munActive+(e.key==='ArrowDown'?1:-1)));opts.forEach((b,i)=>b.classList.toggle('active',i===munActive));if(opts[munActive]){input.setAttribute('aria-activedescendant',opts[munActive].id);opts[munActive].scrollIntoView({block:'nearest'});}});document.addEventListener('pointerdown',e=>{if(!e.target.closest('.mpnMunField'))syncMunicipio();});input.addEventListener('blur',()=>{setTimeout(()=>{if(!document.activeElement?.closest('.mpnMunField'))syncMunicipio();},0);});}


// Las opciones son las adscripciones del catálogo, no intersecciones de coordenadas.
const mpnSpaceNames=s=>String(s||'').split('/').map(x=>x.trim()).filter(Boolean);
const mpnFigureOrder=['Parque Nacional','Parque Natural','Reserva Natural','Paraje Natural','Paisaje Protegido','Monumento Natural','Reserva Natural Concertada','Parque Periurbano','ZEPA','ZEC','Reserva Biosfera','ZEPIM','LIC','Espacio Natural','Zona de protección del Parque Nacional','Zona de protección de la Reserva Natural','Zona de protección del Monumento Natural'];
const mpnFigureLabels=['Parques nacionales','Parques naturales','Reservas naturales','Parajes naturales','Paisajes protegidos','Monumentos naturales','Reservas naturales concertadas','Parques periurbanos','ZEPA','ZEC','Reservas de la biosfera','ZEPIM','LIC','Espacio natural','Zona de protección del parque nacional','Zona de protección de la reserva natural','Zona de protección del monumento natural'];
let mpnFiguresByName;
function spaceGroup(name){
 const n=C.norm(name);
 // Las figuras indicadas expresamente en el listado tienen prioridad.
 const explicit=[['parque nacional','Parque Nacional'],['parque natural','Parque Natural'],['reserva natural concertada','Reserva Natural Concertada'],['reserva natural','Reserva Natural'],['paraje natural','Paraje Natural'],['paisaje protegido','Paisaje Protegido'],['monumento natural','Monumento Natural'],['parque periurbano','Parque Periurbano'],['zepa','ZEPA'],['zec','ZEC'],['reserva de la biosfera','Reserva Biosfera'],['zepim','ZEPIM'],['lic','LIC']].find(([p])=>n===p||n.startsWith(p+' '));
 if(explicit)return mpnFigureOrder.indexOf(explicit[1]);
 if(!mpnFiguresByName){mpnFiguresByName=new Map();if(typeof DATOS!=='undefined')for(const v of Object.values(DATOS))for(const e of v.espacios||[]){const k=C.norm(e.espacio);if(!mpnFiguresByName.has(k))mpnFiguresByName.set(k,new Set());mpnFiguresByName.get(k).add(e.tipo);}}
 const figs=mpnFiguresByName.get(n)||new Set();
 const national=mpnFigureOrder.slice(0,8).filter(t=>figs.has(t));
 // Los nombres compartidos por varias figuras nacionales no se duplican ni se desdoblan artificialmente.
 if(national.length>1)return 17;
 if(national.length===1)return mpnFigureOrder.indexOf(national[0]);
 const others=mpnFigureOrder.slice(8).filter(t=>figs.has(t));
 return others.length===1?mpnFigureOrder.indexOf(others[0]):18;
}
function setSpaces(){
 const old=f.space.value,choices=uniqueNorm(dataset.rows.flatMap(r=>mpnSpaceNames(r.espacio)));
 const grouped=new Map();for(const name of choices){const k=spaceGroup(name);if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push(name);}
 f.space.replaceChildren(new Option('Todos los espacios asociados',''));
 for(const [k,names] of [...grouped].sort((a,b)=>a[0]-b[0])){let group=E('optgroup');group.label=k===17?'Parques nacionales y naturales · nombre compartido':k===18?'Otras denominaciones del listado':mpnFigureLabels[k];for(const name of names)group.append(new Option(name,name));f.space.append(group);}
 if([...f.space.options].some(o=>o.value===old))f.space.value=old;
}
function matchesSpace(r,name){return !name||mpnSpaceNames(r.espacio).some(s=>C.norm(s)===C.norm(name));}

function setFamilies(){const types=f.type.value?[f.type.value]:Object.keys(C.types);const values=types.flatMap(t=>[...familyCatalog[t],...dataset.rows.filter(r=>r.tipo===t).flatMap(r=>r.familias),...dataset.productos.filter(p=>p.tipo===t).flatMap(p=>p.familias)]).map(familyName);const old=familyKey(f.family.value),names=uniqueNorm(values);options(f.family,names,'Todas las familias',names.find(n=>familyKey(n)===old)||'');}
function refreshControls(){prodIndex=new Map();for(const p of dataset.productos){let k=p.reg+'|'+p.tipo;if(!prodIndex.has(k))prodIndex.set(k,[]);prodIndex.get(k).push(p);}options(f.prov,order(geo.municipios.map(m=>m.prov)),'Todas las provincias');setMunicipios();setSpaces();options(f.type,Object.entries(C.types),'Todos los tipos');setFamilies();catalogRows=expandedRows().map(r=>{r._products=products(r);r._families=new Set([...r.familias,...r._products.flatMap(p=>p.familias)].map(familyKey));r._text=rowText(r);r._familyText=[...r._families].join(' ');return r;});render();}
const siteId=r=>r.sedeId||C.siteKey(r);
const entryId=r=>JSON.stringify([siteId(r),C.norm(r.espacio)]);
const expandedRows=()=>dataset.rows.flatMap(r=>{const names=uniqueNorm(mpnSpaceNames(r.espacio));return (names.length?names:[r.espacio]).map(espacio=>({...r,espacio}));});
function render(){refreshAvailability();rows=catalogRows.filter(r=>matches(r));let groups=new Map();for(const r of rows){const id=entryId(r);if(!groups.has(id))groups.set(id,[]);groups.get(id).push(r);}let sorted=[...groups].sort((a,b)=>a[1][0].nombre.localeCompare(b[1][0].nombre,'es'));$('mpnTotal').textContent=groups.size+' '+(groups.size===1?'establecimiento':'establecimientos')+' por espacio';const ps=selectedProducts(rows),fmt=n=>n.toLocaleString('es-ES');$('mpnProductTotal').textContent=fmt(ps.length)+' '+(ps.length===1?'producto o servicio certificado':'productos y servicios certificados');for(let t of Object.keys(C.types)){const n=new Set(rows.filter(r=>r.tipo===t).map(entryId)).size,np=ps.filter(p=>p.tipo===t).length;$('mpnCount'+t).textContent=fmt(n);$('mpnProducts'+t).textContent=fmt(np)+' '+(t==='TN'?(np===1?'servicio':'servicios'):(np===1?'producto':'productos'));}
 $('mpnQuality').textContent=new Set(rows.map(siteId)).size+' ubicaciones · '+new Set(rows.map(r=>r.reg)).size+' empresas distintas.';$('mpnDate').textContent='Listado de referencia: '+dataset.fecha;let list=$('mpnList');list.replaceChildren();if(!sorted.length)list.append(E('p','No hay establecimientos que coincidan con los filtros.','mpnEmpty'));
 for(const [reg,rs] of sorted){let b=E('button',undefined,'mpnCompany');b.type='button';let title=E('strong',uniqueNorm(rs.map(r=>r.nombre)).join(' / '));let sub=E('small',[uniqueNorm(rs.map(r=>r.municipio)).join(' · '),uniqueNorm(rs.map(r=>r.espacio)).join(' / ')].filter(Boolean).join(' · '));let tags=E('div',undefined,'mpnTags');for(const t of order(rs.map(r=>r.tipo))){let tag=E('span');tag.style.setProperty('--mpn-color',colors[t]);tag.append(typeIcon(t),document.createTextNode(C.types[t]));tags.append(tag);}const n=selectedProducts(rs).length;b.append(title,sub,tags,E('small',n+' '+(n===1?'producto o servicio certificado':'productos y servicios certificados'),'mpnCompanyProducts'));b.onclick=()=>showDetail(reg,rs,true);b.dataset.reg=reg;list.append(b);}
 if(selected&&!groups.has(selected))selected='';$('mpnDetail').hidden=true;drawMarkers();for(const p of geoLayer.children){let active=f.mun.value===p.dataset.cod||(!f.mun.value&&f.prov.value&&geo.municipios.find(m=>m.cod===p.dataset.cod)?.prov===f.prov.value);p.setAttribute('fill',active?'#d1e4ce':'transparent');} }
function drawMarkers(){if(!markerLayer||!svg)return;markerLayer.replaceChildren();let gmap=new Map();const pointKey=r=>Number.isFinite(r.lat)&&Number.isFinite(r.lon)?r.lat.toFixed(6)+'|'+r.lon.toFixed(6):r.x.toFixed(5)+'|'+r.y.toFixed(5);for(const r of rows){if(!hasMapPoint(r))continue;const key=pointKey(r)+'|'+r.tipo;if(!gmap.has(key))gmap.set(key,[]);gmap.get(key).push(r);}let matrix=svg.getScreenCTM();let scale=matrix?Math.abs(matrix.a):1;if(!scale||!Number.isFinite(scale))scale=1;let unit=1/scale;const keys=[...gmap.keys()];
 const coords=new Map();for(const key of keys){let r=gmap.get(key)[0],p=pointKey(r);if(!coords.has(p))coords.set(p,[]);coords.get(p).push(key);}
 for(const [p,ks] of coords){ks.sort();const r=gmap.get(ks[0])[0];if(ks.length>1){let g=S('g',{transform:`translate(${r.x} ${r.y}) scale(${unit})`,'pointer-events':'none'});g.append(S('line',{x1:-(ks.length-1)*15,y1:0,x2:(ks.length-1)*15,y2:0,stroke:'#718878','stroke-width':'1.4'}),S('circle',{r:2.5,fill:'#53695a',stroke:'white','stroke-width':'.8'}));markerLayer.append(g);}}
 for(const [key,rs] of gmap){const r=rs[0],type=r.tipo,regSet=new Set(rs.map(entryId)),active=selected&&regSet.has(selected),same=coords.get(pointKey(r)),offset=(same.indexOf(key)-(same.length-1)/2)*30;let m=S('g',{transform:`translate(${r.x+offset*unit} ${r.y}) scale(${unit})`,'data-marker':'1',role:'button',tabindex:'0','aria-label':regSet.size+' '+C.types[type]});const fill=colors[type];const shape=badgeShape(type,fill,active?'#173b25':fill);if(active)shape.setAttribute('stroke-width','2.7');m.append(shape);addGlyph(m,type,'#fff');if(regSet.size>1){let badge=S('circle',{cx:12,cy:-12,r:7,fill:'#fff',stroke:fill,'stroke-width':'1'});let tx=S('text',{x:12,y:-9.3,'font-size':'8','text-anchor':'middle',fill:'#20352b','font-weight':'bold'});tx.textContent=regSet.size;m.append(badge,tx);}let title=S('title');title.textContent=uniqueNorm(rs.map(r=>r.nombre)).join(' / ');m.append(title);const activate=e=>{e.stopPropagation();if(regSet.size===1){const reg=entryId(r);showDetail(reg,rows.filter(x=>entryId(x)===reg),false);}else showGroup(rs);};m.addEventListener('mpnactivate',activate);m.addEventListener('click',e=>{if(e.detail===0)activate(e);});m.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate(e);}});markerLayer.append(m);}
}
function showGroup(rs){selected='';const d=$('mpnDetailBody');d.replaceChildren(E('h3','Establecimientos y espacios en esta ubicación'));for(const reg of new Set(rs.map(entryId))){let subset=rows.filter(r=>entryId(r)===reg);let b=E('button',subset[0].nombre+' · '+subset[0].espacio,'mpnCompany');b.onclick=()=>showDetail(reg,subset,false);d.append(b);}$('mpnDetail').hidden=false;$('mpnDetail').scrollIntoView({block:'nearest'});}
function showDetail(reg,rs,focus){selected=reg;let d=$('mpnDetailBody');d.replaceChildren(E('h3',uniqueNorm(rs.map(r=>r.nombre)).join(' / ')),E('small','Registro '+rs[0].reg));const all=expandedRows().filter(r=>entryId(r)===reg),locations=new Map();for(const r of all){let k=r.sedeId||C.siteKey(r);if(!locations.has(k))locations.set(k,[]);locations.get(k).push(r);}for(const rr of locations.values()){let r=rr[0],loc=E('section',undefined,'mpnLocation');const locationLabel=[r.municipio,r.provincia].filter(Boolean).join(' · ');if(locationLabel)loc.append(E('strong',locationLabel));if(uniqueNorm(rr.map(x=>x.nombre)).join(' / ')!==uniqueNorm(all.map(x=>x.nombre)).join(' / '))loc.append(E('small',uniqueNorm(rr.map(x=>x.nombre)).join(' / ')));loc.append(E('p',r.direccion)); let tags=E('div',undefined,'mpnTags');for(const t of order(rr.map(x=>x.tipo))){let tag=E('span');tag.style.setProperty('--mpn-color',colors[t]);tag.append(typeIcon(t),document.createTextNode(C.types[t]));tags.append(tag);}loc.append(tags,E('small','Espacios asociados: '+uniqueNorm(rr.map(x=>x.espacio)).join(' / ')));if(hasMapPoint(r)){let a=E('a','Ver coordenadas en mapa externo');const [lat,lon]=Number.isFinite(r.lat)&&Number.isFinite(r.lon)?[r.lat,r.lon]:C.latlon(r.x,r.y);a.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(lat.toFixed(6)+','+lon.toFixed(6));a.target='_blank';a.rel='noopener noreferrer';let center=E('button','Centrar establecimiento','mpnButton');center.type='button';center.onclick=()=>{let w=18,h=w*baseView[3]/baseView[2];view=[r.x-w/2,r.y-h/2,w,h];drawView();};loc.append(a,center);}d.append(loc);}
 d.append(E('h4','Productos y servicios certificados'));let ps=selectedProducts(rows.filter(r=>entryId(r)===reg));if(!ps.length)d.append(E('p','No constan productos o servicios activos en el listado para esta selección.'));for(const t of Object.keys(C.types)){let pp=ps.filter(p=>p.tipo===t);if(!pp.length)continue;let sub=E('details');sub.open=true;sub.append(E('summary',C.types[t]+' · '+pp.length));let ul=E('ul');for(const p of pp){let li=E('li',p.nombre);li.append(E('small',[uniqueNorm(p.familias.map(familyName)).join(', '),p.espacio].filter(Boolean).join(' · ')));ul.append(li);}sub.append(ul);d.append(sub);} $('mpnDetail').hidden=false;if(focus){let rp=rs.find(hasMapPoint);if(rp){let w=30,h=w*baseView[3]/baseView[2];view=[rp.x-w/2,rp.y-h/2,w,h];drawView();}}else drawMarkers();$('mpnDetail').scrollIntoView({block:'nearest'});}
async function load(){if(loading)return loading;loading=(async()=>{let [g,d]=await Promise.all([fetch('data/mpn-municipios.json?v=20261214T145131Z').then(r=>{if(!r.ok)throw Error('Mapa no disponible');return r.json();}),fetch('data/mpn.json?v=20261214T145131Z').then(r=>{if(!r.ok)throw Error('Catálogo no disponible');return r.json();})]);geo=g;dataset=d;try{for(const key of ['ais-mpna-catalogo-v1','ais-mpn-catalogo-v1']){try{const cached=JSON.parse(localStorage.getItem(key)||'null');if(C.validate(cached)&&stamp(cached)>=stamp(dataset))dataset=cached;}catch(_){}}localStorage.setItem('ais-mpn-catalogo-v1',JSON.stringify(dataset));localStorage.removeItem('ais-mpna-catalogo-v1');}catch(_){}if(!C.validate(dataset))throw Error('Catálogo inválido');initialise();refreshControls();$('mpnLoading').hidden=true;return true;})().catch(e=>{loading=null;$('mpnLoading').hidden=false;$('mpnLoading').textContent='No se ha podido cargar el catálogo. Vuelve a abrir el apartado con conexión.';console.error(e);return false;});return loading;}
async function update(){try{const r=await fetch('https://eerodri71-star.github.io/renpa_datos/mpn.json',{cache:'no-store',signal:AbortSignal.timeout(7000)});if(!r.ok)return;const d=await r.json();if(!C.validate(d)||stamp(d)<stamp(dataset))return;if(JSON.stringify(d)!==JSON.stringify(dataset)){dataset=d;try{localStorage.setItem('ais-mpn-catalogo-v1',JSON.stringify(d));}catch(_){}refreshControls();}}catch(_){} }
window.MPN={open:async()=>{panel.hidden=false;if(await load()){drawView();update();}},close:()=>{panel.hidden=true;},filter:(field,value)=>{if(!dataset||!f[field])return;if(field!=='q'&&![...f[field].options].some(o=>o.value===value&&!o.disabled))return;f[field].value=value;if(field==='mun')syncMunicipio();if(field==='type'){setFamilies();if(f.family.value&&!catalogRows.some(r=>matches(r,'family',C.norm(f.q.value),'')&&matchingProducts(r,f.family.value).length))f.family.value='';}selected='';render();fit();}};
})();
