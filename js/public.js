(function(){
 const $q=document.getElementById('q'),$sug=document.getElementById('sugerencias'),$res=document.getElementById('resultado'),$mapaCont=document.getElementById('mapaCont'),$mapa=document.getElementById('mapa'),$tiles=document.getElementById('teselas'),$svg=document.getElementById('overlay'),$popup=document.getElementById('popupMapa'),$leyenda=document.getElementById('leyenda'),$panel=document.getElementById('capasPanel'),$fondo=document.getElementById('mapaFondo'),$estado=document.getElementById('mapaEstado');
 const $tabMunicipio=document.getElementById('tabMunicipio'),$tabEspacio=document.getElementById('tabEspacio'),$busquedaMunicipio=document.getElementById('busquedaMunicipio'),$busquedaEspacio=document.getElementById('busquedaEspacio'),$qEspacio=document.getElementById('qEspacio'),$sugEspacio=document.getElementById('sugerenciasEspacio');

 if(typeof DATOS==='undefined'){
   $res.innerHTML='<div class="vacio">No se han podido cargar los datos. Inténtalo de nuevo más tarde.</div>';
   return;
 }

 const norm=s=>(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 // Clasificación operativa: SOLO porcentaje del municipio ocupado.
 // La clasificación de origen se conserva para consulta y trazabilidad.
 const clasificarPorMunicipio = e => {
   const pct = Number(e.pct_municipio);
   if (!Number.isFinite(pct)) return e.clasificacion || e.clasif || 'REVISAR';
   if (pct <= 0.01) return 'RUIDO';
   if (pct <= 0.10) return 'REVISAR';
   return 'CLARO';
 };
 Object.values(DATOS).forEach(m => (m.espacios || []).forEach(e => {
   e.clasificacion_original = e.clasificacion;
   e.clasificacion = clasificarPorMunicipio(e);
 }));
 if (typeof GEO !== 'undefined') Object.values(GEO).forEach(g => (g.esp || []).forEach(e => {
   e.clasif_original = e.clasif;
   e.clasif = clasificarPorMunicipio(e);
 }));

 const catalogoEspacios=new Map();

 if(typeof GEO!=='undefined')Object.entries(GEO).forEach(([cod,g])=>(g.esp||[]).forEach(e=>{
   const key=norm(e.figura)+'||'+norm(e.espacio)+'||'+norm(e.tipo||'');
   if(!catalogoEspacios.has(key))catalogoEspacios.set(key,{key,figura:e.figura,espacio:e.espacio,tipo:e.tipo||'',registros:[]});
   catalogoEspacios.get(key).registros.push({cod,e});
 }));

 Object.keys(window.RENPA_ESPACIOS_COMPLETOS||{}).forEach(key=>{if(!catalogoEspacios.has(key)){const [figura,espacio,tipo]=key.split('||');catalogoEspacios.set(key,{key,figura,espacio,tipo,registros:[]});}});
 const listaEspacios=[...catalogoEspacios.values()].sort((a,b)=>a.espacio.localeCompare(b.espacio,'es')||a.figura.localeCompare(b.figura,'es'));
 const lista=Object.entries(DATOS).map(([cod,m])=>({cod,nombre:m.nombre,provincia:m.provincia,n:norm(m.nombre),ruido:m.espacios.some(e=>e.clasificacion==='RUIDO')})).sort((a,b)=>a.nombre.localeCompare(b.nombre,'es'));
 const grupos32=[["Legislación nacional y autonómica", [["Parque Nacional", "Parques Nacionales", "#174b32"], ["Parque Natural", "Parques Naturales", "#43864b"], ["Reserva Natural", "Reservas Naturales", "#86b85b"], ["Paraje Natural", "Parajes Naturales", "#a5aa42"], ["Paisaje Protegido", "Paisajes Protegidos", "#c4a35a"], ["Monumento Natural", "Monumentos Naturales", "#bd7841"], ["Reserva Natural Concertada", "Reservas Naturales Concertadas", "#648b78"], ["Parque Periurbano", "Parques Periurbanos", "#8dba96"]]], ["Red Natura 2000", [["ZEPA", "ZEPA", "#5287c5"], ["ZEC", "ZEC", "#319dba"]]], ["Instrumentos y acuerdos internacionales", [["Reserva Biosfera", "Reservas de la Biosfera", "#9876bd"], ["ZEPIM", "ZEPIM", "#435caa"]]], ["Otras delimitaciones cartográficas", [["LIC", "LIC", "#687b9c"], ["Espacio Natural", "Espacio Natural", "#64748b"], ["Zona de protección del Parque Nacional", "Zona de protección del Parque Nacional", "#a0a0a0"], ["Zona de protección de la Reserva Natural", "Zona de protección de la Reserva Natural", "#8b9299"], ["Zona de protección del Monumento Natural", "Zona de protección del Monumento Natural", "#a38e80"]]]];
 const tipos32=grupos32.flatMap(g=>g[1]); const tipo32=t=>tipos32.find(x=>norm(x[0])===norm(t||"")); const colorDe=t=>tipo32(t)?.[2]||"#777777"; const etiqueta32=t=>tipo32(t)?.[1]||t;
 const grupo39=t=>grupos32.find(g=>g[1].some(x=>norm(x[0])===norm(t||'')))?.[0]||'Otras delimitaciones cartográficas';
 const figura39=e=>(etiqueta32(e.tipo)||'Otra delimitación cartográfica')+(norm(e.tipo)==='zec'&&norm(e.espacio)==='despenaperros'?' (delimitación provisional)':'');
 const clasificacion39=e=>grupo39(e.tipo)+' · '+figura39(e);

 let encuadre=null, punto=null, consultaId=0, precisionGPS37=null;
 let actual=null,idxActivo=-1,visibles=[],entradas=[],capaMun=null,zoom=7,centro={x:0,y:0},arrastre=null,ancho=0,alto=0,fondo='satellite';
 let modo='municipio',idxEspacio=-1,visiblesEspacio=[],espacioActual=null,limitesExtra=[],municipiosEspacio=[];
 // Lectura de los registros publicados. La edición no existe en la versión pública.
 const incidencias=Array.isArray(window.INCIDENCIAS_RENPA)?window.INCIDENCIAS_RENPA:[];
 const confirmaciones=Array.isArray(window.SOLAPES_CONFIRMADOS_RENPA)?window.SOLAPES_CONFIRMADOS_RENPA:[];
 function claveRelacion(cod,e){return [cod,norm(e.figura),norm(e.espacio),norm(e.tipo||'')].join('||')}
 function ultimaAccion(clave,registro=incidencias){for(let i=registro.length-1;i>=0;i--){if(registro[i].clave===clave)return registro[i].accion}return 'ACTIVA'}
 function ultimaAccionConfirmacion(clave){for(let i=confirmaciones.length-1;i>=0;i--){if(confirmaciones[i].clave===clave)return confirmaciones[i].accion}return 'SIN_CONFIRMAR'}
 function estaExcluida(cod,e){return ultimaAccion(claveRelacion(cod,e))==='EXCLUIR'}
 function estaConfirmado(cod,e){return ultimaAccionConfirmacion(claveRelacion(cod,e))==='CONFIRMAR'}
 function visiblePublico(cod,e){return !estaExcluida(cod,e)&&(estaConfirmado(cod,e)||(e.clasificacion||e.clasif)==='CLARO')}
 function esRuido(cod,e){return (e.clasificacion==='RUIDO'||e.clasif==='RUIDO')&&!estaConfirmado(cod,e)}

 const el=(tag,cls,txt)=>{
   const e=document.createElement(tag);
   if(cls)e.className=cls;
   if(txt!==undefined)e.textContent=txt;
   return e;
 };
 const fmt=(n,d=2)=>Number(n).toLocaleString('es-ES',{minimumFractionDigits:d,maximumFractionDigits:d});

 function limpiarBusqueda36(){
   $q.value='';$qEspacio.value='';document.getElementById('qPunto').value='';
   const prov=extra20.querySelector('.prov33 input');if(prov)prov.value='';
   $sug.replaceChildren();$sugEspacio.replaceChildren();$sug.style.display='none';$sugEspacio.style.display='none';
   const ul=extra20.querySelector('.provSug33');if(ul){ul.replaceChildren();ul.hidden=true;}
   idxActivo=idxEspacio=-1;visibles=[];visiblesEspacio=[];provincia20='';error.textContent='';
 }
 function limpiarResultado36(){
   actual=null;espacioActual=null;punto=null;precisionGPS37=null;provincia20='';consultaId++;
   entradas=[];capaMun=null;limitesExtra=[];municipiosEspacio=[];
   $res.replaceChildren();$panel.replaceChildren();$leyenda.replaceChildren();cerrarPopup();
   vistaInicial();
 }
 function cambiarModo(nuevo, filtroInicial=''){
   if(nuevo==='mpna'){document.activeElement.blur();limpiarBusqueda36();limpiarResultado36();registrarModo36(nuevo);modo=nuevo;document.getElementById('inicio').hidden=true;document.getElementById('visor').hidden=true;document.getElementById('homeBack').hidden=false;window.MPNA.open();return;}
   window.MPNA?.close();
   document.activeElement.blur();limpiarBusqueda36();filtro20=filtroInicial;registrarModo36(nuevo);
   document.getElementById('inicio').hidden=true;document.getElementById('visor').hidden=false;document.getElementById('homeBack').hidden=false;

   modo=nuevo; seleccionar39(0,false); $mapa.classList.toggle('modo-punto', nuevo==='punto'); punto=null; consultaId++; document.getElementById('busquedaPunto').hidden=nuevo!=='punto'; document.getElementById('tabPunto').classList.toggle('activo',nuevo==='punto');
   actual=null;
   espacioActual=null;
   entradas=[];
   capaMun=null;
   limitesExtra=[];
   municipiosEspacio=[];
   $res.innerHTML='';
   $mapaCont.style.display='block';
   $popup.style.display='none';
   const esMun=nuevo==='municipio';
   $busquedaMunicipio.style.display=esMun?'block':'none';
   $busquedaEspacio.style.display=nuevo==='espacio'?'block':'none';
   $tabMunicipio.classList.toggle('activo',esMun);
   $tabEspacio.classList.toggle('activo',nuevo==='espacio');

 vistaInicial();
 configurar20(nuevo);
 }

 function sugerirEspacios(){
   const t=norm($qEspacio.value);
   $sugEspacio.innerHTML='';
   idxEspacio=-1;
   if(!t){$sugEspacio.style.display='none';visiblesEspacio=[];return}
   visiblesEspacio=listaEspacios.filter(x=>acepta20(x)&&(norm(x.espacio).includes(t)||norm(x.figura).includes(t)||norm(x.tipo).includes(t))).sort((a,b)=>(norm(a.espacio).startsWith(t)?0:1)-(norm(b.espacio).startsWith(t)?0:1)||a.espacio.localeCompare(b.espacio,'es')).slice(0,20);
   visiblesEspacio.forEach(x=>{
     const li=el('li');
     li.appendChild(el('span',null,x.espacio));
     li.appendChild(el('small',null,clasificacion39(x)));
     li.addEventListener('pointerdown',ev=>{if(ev.pointerType==='mouse')ev.preventDefault();});li.addEventListener('click',()=>elegirEspacio(x));
     $sugEspacio.appendChild(li);
   });
   $sugEspacio.style.display=visiblesEspacio.length?'block':'none';
 }

 function elegirEspacio(x){
   seleccionar39(0);
   espacioActual=x;
   $qEspacio.blur();$qEspacio.value=x.espacio+' · '+clasificacion39(x);
   $sugEspacio.style.display='none';
   mostrarEspacio();
 }

 function mostrarEspacio(){
   if(!espacioActual)return;
   $res.innerHTML='';
   const registros=espacioActual.registros.filter(r=>r.e.geom);
   const codigos=[...new Set(registros.map(r=>r.cod))];
   const muniValidos=new Map();

   codigos.forEach(cod=>{
     const m=DATOS[cod];
     if(!m)return;
     const relaciones=registros.filter(r=>r.cod===cod).map(r=>r.e).filter(e=>visiblePublico(cod,e));
     if(relaciones.length)muniValidos.set(cod,{cod,nombre:m.nombre,provincia:m.provincia,relaciones});
   });

   municipiosEspacio=[...muniValidos.values()].sort((a,b)=>a.nombre.localeCompare(b.nombre,'es'));

   // En busqueda inversa se representa el POLIGONO COMPLETO del espacio, incluso fuera de municipios y en el mar.
   // Los perímetros ya han sido recortados por el actualizador; no se modifican los originales oficiales.
   const geometriaCompleta=(window.RENPA_ESPACIOS_COMPLETOS||{})[espacioActual.key];
   entradas=geometriaCompleta?[{e:{geom:geometriaCompleta,espacio:espacioActual.espacio,figura:espacioActual.figura,tipo:espacioActual.tipo},activa:true,ruido:false,color:colorDe(espacioActual.tipo),key:'espacio-completo'}]:registros.map((r,i)=>({e:r.e,activa:true,ruido:false,color:colorDe(espacioActual.tipo),key:'espacio||'+r.cod+'||'+i,cod:r.cod,municipio:DATOS[r.cod]?.nombre||r.cod}));
   limitesExtra=municipiosEspacio.map(m=>({cod:m.cod,geom:GEO[m.cod]?.mun,nombre:m.nombre})).filter(x=>x.geom);
   capaMun=null;

   const cab=el('div','municipio');
   cab.appendChild(el('h2',null,espacioActual.espacio));
   cab.appendChild(el('span',null,clasificacion39(espacioActual)));
   $res.appendChild(cab);
   $res.appendChild(el('p','resumen',municipiosEspacio.length+' municipios relacionados con este espacio natural.'));

   if(!municipiosEspacio.length)$res.appendChild(el('div','aviso','No se han encontrado municipios asociados a este espacio.'));

   const titulo=el('h3',null,'Municipios incluidos');
   titulo.style.margin='18px 0 8px';
   $res.appendChild(titulo);

   const listaM=el('div','municipiosEspacio');
   municipiosEspacio.forEach(m=>{
     const card=el('div','municipioEspacio');
     const btn=el('button',null,m.nombre);
     btn.type='button';
     card.addEventListener('click',()=>{
       cambiarModo('municipio');
       elegir({cod:m.cod,nombre:m.nombre,provincia:m.provincia,n:norm(m.nombre)});
     });
     card.appendChild(btn);
     card.appendChild(el('small',null,m.provincia||''));
     listaM.appendChild(card);
   });
   $res.appendChild(listaM);

   $mapaCont.style.display='block';
   $panel.innerHTML='';
   const pg=el('div','pgrupo');
   pg.appendChild(el('strong',null,'Capas visibles'));
   const visible39=el('label','pitem'),chk39=el('input');chk39.type='checkbox';chk39.checked=true;chk39.onchange=()=>{entradas.forEach(en=>en.activa=chk39.checked);dibujarGeometrias();};visible39.append(chk39,document.createTextNode(espacioActual.espacio));pg.appendChild(visible39);
   pg.appendChild(el('div','detalle',municipiosEspacio.length+' límites municipales resaltados'));
   $panel.appendChild(pg);

   $leyenda.innerHTML='';
   const it=el('span'),sw=el('i');
   sw.style.background=colorDe(espacioActual.tipo);
   it.appendChild(sw);
   it.appendChild(document.createTextNode(espacioActual.espacio));
   $leyenda.appendChild(it);

   const it2=el('span'),sw2=el('i');
   sw2.style.background='transparent';
   sw2.style.border='2px solid #111';
   it2.appendChild(sw2);
   it2.appendChild(document.createTextNode('Límites municipales'));
   $leyenda.appendChild(it2);

   requestAnimationFrame(()=>{
     ancho=$mapa.clientWidth;
     alto=$mapa.clientHeight;
     const fc={type:'FeatureCollection',features:entradas.map(en=>({type:'Feature',geometry:en.e.geom,properties:{}}))};
     ajustarBounds(fc,19,.08);
     dibujarGeometrias();
   });
 }

 const escala=()=>256*Math.pow(2,zoom);

 function merc(lon,lat,z=zoom){
   const s=256*Math.pow(2,z),la=Math.max(-85.05112878,Math.min(85.05112878,lat))*Math.PI/180;
   return{x:(lon+180)/360*s,y:(1-Math.log(Math.tan(la)+1/Math.cos(la))/Math.PI)/2*s};
 }

 function inv(p,z=zoom){
   const s=256*Math.pow(2,z),lon=p.x/s*360-180,n=Math.PI-2*Math.PI*p.y/s,lat=180/Math.PI*Math.atan(Math.sinh(n));
   return[lon,lat];
 }

 function screen(lon,lat){
   const p=merc(lon,lat);
   return[p.x-centro.x+ancho/2,p.y-centro.y+alto/2];
 }

 function geoBounds(g,b){
   if(!g)return;
   if(g.type==='Feature'){geoBounds(g.geometry,b);return}
   if(g.type==='FeatureCollection'){(g.features||[]).forEach(f=>geoBounds(f,b));return}
   const addRing=r=>r.forEach(p=>{
     b.minX=Math.min(b.minX,p[0]);
     b.maxX=Math.max(b.maxX,p[0]);
     b.minY=Math.min(b.minY,p[1]);
     b.maxY=Math.max(b.maxY,p[1]);
   });
   if(g.type==='Polygon')g.coordinates.forEach(addRing);
   else if(g.type==='MultiPolygon')g.coordinates.forEach(p=>p.forEach(addRing));
   else if(g.type==='GeometryCollection')g.geometries.forEach(x=>geoBounds(x,b));
 }

 function geometriaPath(g){
   if(!g)return'';
   if(g.type==='Feature')return geometriaPath(g.geometry);
   if(g.type==='FeatureCollection')return(g.features||[]).map(geometriaPath).join(' ');
   const ringPath=r=>r.map((p,i)=>{
     const s=screen(p[0],p[1]);
     return(i?'L':'M')+s[0].toFixed(1)+','+s[1].toFixed(1);
   }).join(' ')+' Z';
   if(g.type==='Polygon')return g.coordinates.map(ringPath).join(' ');
   if(g.type==='MultiPolygon')return g.coordinates.map(p=>p.map(ringPath).join(' ')).join(' ');
   if(g.type==='GeometryCollection')return g.geometries.map(geometriaPath).join(' ');
   return'';
 }

 function tileUrl(z,x,y){
   const n=Math.pow(2,z);
   if(y<0||y>=n)return'';
   x=((x%n)+n)%n;
   if(fondo==='satellite')return`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;
   if(fondo==='topo')return`https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/${z}/${y}/${x}`;
   if(fondo==='normal')return`https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
   return'';
 }

 function renderTiles(){
   ancho=$mapa.clientWidth;
   alto=$mapa.clientHeight;
   if(!ancho||!alto)return;
   $tiles.innerHTML='';
   if(fondo!=='none'){
     const z=Math.floor(zoom),size=256*Math.pow(2,zoom-z),n=Math.pow(2,z),left=centro.x-ancho/2,top=centro.y-alto/2,x0=Math.floor(left/size),x1=Math.floor((left+ancho)/size),y0=Math.floor(top/size),y1=Math.floor((top+alto)/size);
     for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){
       if(y<0||y>=n)continue;
       const im=document.createElement('img');
       im.alt='';
       im.draggable=false;
       im.src=tileUrl(z,x,y);
       im.style.width=im.style.height=size+'px';
       im.style.left=(x*size-left)+'px';
       im.style.top=(y*size-top)+'px';
       im.onerror=()=>{im.style.display='none'};
       $tiles.appendChild(im);
     }
   }
   $estado.textContent=(fondo==='satellite'?'Satélite: Esri':fondo==='normal'?'© OpenStreetMap contributors':fondo==='topo'?'Topográfico: Esri y colaboradores':'Sin mapa base');
   $svg.setAttribute('viewBox',`0 0 ${ancho} ${alto}`);
 }

 function popupAt(x,y,content){
   $popup.innerHTML='';
   $popup.appendChild(content);
   $popup.style.left=Math.max(125,Math.min(ancho-125,x))+'px';
   $popup.style.top=Math.max(12,y)+'px';
   $popup.style.display='block';
 }

 function cerrarPopup(){$popup.style.display='none'}

 function lineasPopup(e,cont){
   const t=el('div');
   t.style.marginBottom='6px';
   t.appendChild(el('strong',null,e.espacio));
   t.appendChild(el('br'));
   t.appendChild(document.createTextNode(clasificacion39(e)));
   if(modo==='municipio' && e.pct_municipio!=null && Number.isFinite(Number(e.pct_municipio))){t.appendChild(el('br'));t.appendChild(document.createTextNode(fmt(e.pct_municipio)+' % del municipio · '+fmt(e.solape_ha)+' ha'));}
   cont.appendChild(t);
 }

 function dentroAnillo(pt,ring){
   let d=false;
   for(let i=0,j=ring.length-1;i<ring.length;j=i++){
     const xi=ring[i][0],yi=ring[i][1],xj=ring[j][0],yj=ring[j][1];
     if((yi>pt[1])!==(yj>pt[1])&&pt[0]<(xj-xi)*(pt[1]-yi)/(yj-yi)+xi)d=!d;
   }
   return d;
 }

 function dentroPoligono(pt,poly){
   if(!dentroAnillo(pt,poly[0]))return false;
   for(let k=1;k<poly.length;k++)if(dentroAnillo(pt,poly[k]))return false;
   return true;
 }

 function contiene(g,pt){
   if(!g)return false;
   if(g.type==='Feature')return contiene(g.geometry,pt);
   if(g.type==='FeatureCollection')return(g.features||[]).some(f=>contiene(f,pt));
   if(g.type==='Polygon')return dentroPoligono(pt,g.coordinates);
   if(g.type==='MultiPolygon')return g.coordinates.some(p=>dentroPoligono(pt,p));
   if(g.type==='GeometryCollection')return g.geometries.some(x=>contiene(x,pt));
   return false;
 }

 // Popup sencillo para el mapa de búsqueda por espacio natural.
 // Muestra únicamente el municipio, la provincia, el porcentaje municipal y las hectáreas.
 function clicMapa(ev){
 if(modo==='punto'){const r=$mapa.getBoundingClientRect(); const p=inv({x:centro.x+ev.clientX-r.left-ancho/2,y:centro.y+ev.clientY-r.top-alto/2}); consultarPunto(p.lon??p[0],p.lat??p[1]);return;}
   const r=$mapa.getBoundingClientRect();
   const x=ev.clientX-r.left;
   const y=ev.clientY-r.top;
   const p=inv({
     x:centro.x+x-ancho/2,
     y:centro.y+y-alto/2
   });

   if(modo==='espacio'){
     const hits=municipiosEspacio.filter(m=>
       GEO[m.cod]?.mun&&contiene(GEO[m.cod].mun,p)
     );

     if(!hits.length){
       cerrarPopup();
       return;
     }

     const cont=el('div');

     hits.forEach((m,i)=>{
       if(i>0){
         const separador=el('hr');
         separador.style.border='0';
         separador.style.borderTop='1px solid #ddd';
         separador.style.margin='7px 0';
         cont.appendChild(separador);
       }

       cont.appendChild(el('strong',null,m.nombre));

       if(m.provincia){
         cont.appendChild(el('div','detalle',m.provincia));
       }

       m.relaciones.forEach(e=>{
         cont.appendChild(el(
           'div',
           'detalle',
           fmt(e.pct_municipio)+' % del municipio · '+fmt(e.solape_ha)+' ha'
         ));
       });
     });

     popupAt(x,y,cont);
     return;
   }

   const hits=entradas.filter(en=>
     en.activa&&acepta20(en.e)&&contiene(en.e.geom,p)
   );

   if(!hits.length){
     cerrarPopup();
     return;
   }

   const cont=el('div');
   hits.forEach(en=>lineasPopup(en.e,cont));
   popupAt(x,y,cont);
 }

 function dibujarGeometrias(){
   renderTiles();
   $svg.innerHTML='';
   const ns='http://www.w3.org/2000/svg';

   if(capaMun){
     const path=document.createElementNS(ns,'path');
     path.setAttribute('d',geometriaPath(capaMun));
     path.setAttribute('fill','none');
     path.setAttribute('stroke','#111');
     path.setAttribute('stroke-width','3');
     path.setAttribute('vector-effect','non-scaling-stroke');
     path.style.pointerEvents='none';
     $svg.appendChild(path);
   }

   limitesExtra.forEach(lm=>{
     const path=document.createElementNS(ns,'path');
     path.setAttribute('d',geometriaPath(lm.geom));
     path.setAttribute('fill','none');
     path.setAttribute('stroke','#111');
     path.setAttribute('stroke-width','1.2');
     path.setAttribute('vector-effect','non-scaling-stroke');
     path.style.pointerEvents='none';
     $svg.appendChild(path);
   });

   entradas.forEach(en=>{
     if(!en.activa||!acepta20(en.e))return;

     const p=document.createElementNS(ns,'path');
     p.setAttribute('d',geometriaPath(en.e.geom));
     p.setAttribute('fill',en.color);
     p.setAttribute('fill-opacity',String(opacidad20));
     p.setAttribute('stroke',en.color);
     p.setAttribute('stroke-width',en.ruido?'2':'1.5');
     p.setAttribute('vector-effect','non-scaling-stroke');
     p.setAttribute('fill-rule','evenodd');

     if(en.ruido)p.setAttribute('stroke-dasharray','5 4');

     p.style.cursor='pointer';

     p.addEventListener('click',ev=>{
       ev.stopPropagation();

       // En la búsqueda por espacio, el clic lo gestiona el pointerup global.
       // Así se evita abrir el popup dos veces.
       if(modo!=='municipio')return;

       enfocar(en.key);
     });

     p.addEventListener('pointermove',ev=>{
       if(arrastre&&arrastre.moved)return;
       p.setAttribute('opacity','.85');
     });

     p.addEventListener('pointerleave',()=>{
       p.setAttribute('opacity','1');
     });

     $svg.appendChild(p);
   });
   if(punto){const pos=screen(punto[0],punto[1]),c=document.createElementNS(ns,'circle');c.setAttribute('cx',pos[0]);c.setAttribute('cy',pos[1]);c.setAttribute('r',8);c.setAttribute('fill','#d62828');c.setAttribute('stroke','white');c.setAttribute('stroke-width',3);$svg.appendChild(c);}
 }

 function ajustarBounds(g,maxZoom=19,pad=.10){
   const b={minX:180,minY:90,maxX:-180,maxY:-90};
   geoBounds(g,b);
   if(b.minX>b.maxX||!Number.isFinite(b.minX))return false;
   const w=Math.max(100,ancho*(1-pad*2)),h=Math.max(100,alto*(1-pad*2));
   let z=maxZoom;
   for(;z>2;z--){
     const a=merc(b.minX,b.maxY,z),c=merc(b.maxX,b.minY,z);
     if(c.x-a.x<=w&&c.y-a.y<=h)break;
   }
   zoom=Math.max(2,Math.min(maxZoom,z));
   const a=merc(b.minX,b.maxY,zoom),c=merc(b.maxX,b.minY,zoom);
   centro={x:(a.x+c.x)/2,y:(a.y+c.y)/2};
   encuadre={zoom,centro:{...centro}};
   return true;
 }

 function construirPanel(){
   $panel.innerHTML='';
   const grupos={};
   entradas.forEach(en=>{
     const n=en.ruido?'Delimitaciones pendientes de revisión':etiqueta32(en.e.tipo);
     (grupos[n]=grupos[n]||[]).push(en);
   });

   Object.keys(grupos).sort().forEach(n=>{
     const bloque=el('div','pgrupo'),cab=el('label','pcab'),chkG=el('input');
     chkG.type='checkbox';
     chkG.checked=true;
     cab.appendChild(chkG);
     cab.appendChild(document.createTextNode(' '+n));
     bloque.appendChild(cab);
     const hijos=[];

     chkG.addEventListener('change',()=>{
       hijos.forEach(h=>{
         h.checked=chkG.checked;h.c.checked=chkG.checked;
         h.en.activa=chkG.checked;
       });
       dibujarGeometrias();
     });

     grupos[n].sort((a,b)=>b.e.pct_municipio-a.e.pct_municipio).forEach(en=>{
       const fila=el('label','pitem'),c=el('input');
       c.type='checkbox';
       c.checked=true;
       c.addEventListener('change',()=>{
         en.activa=c.checked;hijos.find(h=>h.en===en).checked=c.checked;
         chkG.checked=hijos.every(h=>h.checked);
         dibujarGeometrias();
       });
       fila.addEventListener('click',ev=>{
         if(ev.target===c)return;
         ev.preventDefault();
         enfocar(en.key);
       });
       const sw=el('i');
       sw.style.background=en.color;
       fila.appendChild(c);
       fila.appendChild(sw);
       fila.appendChild(document.createTextNode(en.e.espacio));
       if(modo==='municipio' && en.e.pct_municipio!=null && Number.isFinite(Number(en.e.pct_municipio))) fila.appendChild(el('small',null,fmt(en.e.pct_municipio)+' %'));
       bloque.appendChild(fila);
       hijos.push({checked:true,en,c});
     });

     $panel.appendChild(bloque);
   });
 }

 function dibujarMapa(){
   if(!actual||typeof GEO==='undefined'||!GEO[actual]||!GEO[actual].mun){
     $mapaCont.style.display='block';
     return;
   }

   $mapaCont.style.display='block';
   const g=GEO[actual];
   capaMun=g.mun;
   entradas=[];
   $leyenda.innerHTML='';
   const figuras=new Set();
   let hayRuido=false;

   g.esp.forEach(e=>{
     if(!e.geom)return;
     if(!visiblePublico(actual,e)||!acepta20(e))return;
     const ruido=false;
     const col=ruido?'#d62828':colorDe(e.tipo);
     entradas.push({e,activa:true,ruido,color:col,key:e.figura+'||'+e.espacio+'||'+(e.tipo||'')});
     if(ruido)hayRuido=true;
     else figuras.add(e.tipo);
   });

   requestAnimationFrame(()=>{
     ancho=$mapa.clientWidth;
     alto=$mapa.clientHeight;
     ajustarBounds(capaMun,19,.08);
     dibujarGeometrias();
   });

   construirPanel();

   const item=(color,txt,borde)=>{
     const s=el('span'),i=el('i');
     i.style.background=borde?'transparent':color;
     i.style.border='2px '+(borde||'solid')+' '+color;
     s.appendChild(i);
     s.appendChild(document.createTextNode(txt));
     $leyenda.appendChild(s);
   };

   item('#111','Límite municipal','solid');
   [...figuras].sort().forEach(f=>item(colorDe(f),etiqueta32(f)));
   if(hayRuido)item('#d62828','Delimitación pendiente de revisión','dashed');
   cerrarPopup();
   dibujarGeometrias();
 }

 function enfocar(key){
   const en=entradas.find(x=>x.key===key);
   if(!en)return;
   en.activa=true;
   const fila=[...$panel.querySelectorAll('.pitem')].find(f=>f.textContent.includes(en.e.espacio));
   if(fila){
     const chk=fila.querySelector('input[type=checkbox]');
     if(chk)chk.checked=true;
   }
   ajustarBounds(en.e.geom,19,.12);
   dibujarGeometrias();
   
   const c=el('div');
   lineasPopup(en.e,c);
   popupAt(ancho/2,alto/2,c);
 }

 function sugerir(){
   const t=norm($q.value);
   $sug.innerHTML='';
   idxActivo=-1;
   if(!t){$sug.style.display='none';visibles=[];return}
   visibles=lista.filter(m=>m.n.includes(t)).sort((a,b)=>(b.n.startsWith(t))-(a.n.startsWith(t))||a.nombre.localeCompare(b.nombre,'es')).slice(0,12);
   visibles.forEach((m,i)=>{
     const li=el('li');
     li.appendChild(el('span',null,m.nombre));
     li.appendChild(el('small',null,m.provincia));
     li.addEventListener('pointerdown',ev=>{if(ev.pointerType==='mouse')ev.preventDefault();});li.addEventListener('click',()=>elegir(m));
     $sug.appendChild(li);
   });
   $sug.style.display=visibles.length?'block':'none';
 }

 function elegir(m){
   seleccionar39(0);
   $q.blur();$q.value=m.nombre;
   $sug.style.display='none';
   actual=m.cod;
   mostrar();
 }

 function mostrar(){
   $res.innerHTML='';
   if(!actual)return;

   const m=DATOS[actual],
   espacios=m.espacios.filter(e=>visiblePublico(actual,e)&&acepta20(e)),
   nReales=espacios.length;

   const cab=el('div','municipio');
   cab.appendChild(el('h2',null,m.nombre));
   if(m.provincia)cab.appendChild(el('span',null,m.provincia));
   $res.appendChild(cab);


   resumen3();
   try{dibujarMapa()}catch(e){console.error("RENPA: mapa municipal",e)}
 if(!espacios.length){
     $res.appendChild(el('div','vacio','Este municipio no tiene espacios protegidos de la RENPA registrados.'));
     return;
   }

   let txt=nReales+(nReales===1?' espacio protegido':' espacios protegidos');
   

   const grupos={};
   espacios.forEach(e=>{const grupo=grupo39(e.tipo);(grupos[grupo]=grupos[grupo]||[]).push(e);});

   grupos32.map(g=>g[0]).filter(g=>grupos[g]).forEach(fig=>{
     const g=el('div','grupo');
     g.appendChild(el('h3',null,fig));

     grupos[fig].sort((a,b)=>(a.clasificacion==='RUIDO')-(b.clasificacion==='RUIDO')||b.pct_municipio-a.pct_municipio).forEach(e=>{
       const ruidoActual=esRuido(actual,e),confirmado=estaConfirmado(actual,e);
       const card=el('div','espacio clic'+(ruidoActual?' ruido':''));
       card.title='Ver en el mapa';
       card.addEventListener('click',()=>enfocar(e.figura+'||'+e.espacio+'||'+(e.tipo||'')));

       const fila=el('div','fila'),izq=el('div');
       izq.appendChild(el('span','nombre',e.espacio));
       if(e.tipo)izq.appendChild(el('span','tipo',figura39(e)));
       fila.appendChild(izq);
       fila.appendChild(el('span','pct',fmt(e.pct_municipio)+' % del municipio'));
       card.appendChild(fila);

       const barra=el('div','barra'),rel=el('div');
       rel.style.width=Math.max(1,Math.min(100,e.pct_municipio))+'%';
       barra.appendChild(rel);
       card.appendChild(barra);

       const det=el('div','detalle',fmt(e.solape_ha)+' ha dentro del municipio · '+fmt(e.pct_espacio)+' % del espacio');
       card.appendChild(det);

       g.appendChild(card);
     });

     $res.appendChild(g);
   });
 }

 $fondo.addEventListener('change',()=>{
   fondo=$fondo.value;
   dibujarGeometrias();
 });

 let gesto=null, ultimoToque=null, frame=0;
 const dedos=new Map();
 function pintar(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;dibujarGeometrias()});}
 function local(e){const r=$mapa.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};}
 function medidas(){const a=[...dedos.values()];return a.length===1?{x:a[0].x,y:a[0].y,d:1}:{x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2,d:Math.max(1,Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y))};}
 function iniciar(moved=false){const m=medidas();gesto={...m,z:zoom,cx:centro.x,cy:centro.y,moved,multi:dedos.size>1};}
 function acercar(z,x=ancho/2,y=alto/2){const next=Math.max(2,Math.min(19,z)),ratio=Math.pow(2,next-zoom);centro.x=(centro.x+x-ancho/2)*ratio-x+ancho/2;centro.y=(centro.y+y-alto/2)*ratio-y+alto/2;zoom=next;cerrarPopup();pintar();}
 $mapa.addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest('#mapaBotones,#popupMapa'))return;e.preventDefault();dedos.set(e.pointerId,local(e));$mapa.setPointerCapture(e.pointerId);iniciar(dedos.size>1||!!gesto?.moved);if(dedos.size>1){ultimoToque=null;cerrarPopup();}});
 $mapa.addEventListener('pointermove',e=>{if(!dedos.has(e.pointerId))return;dedos.set(e.pointerId,local(e));const m=medidas(),g=gesto;if(!g)return;if(Math.hypot(m.x-g.x,m.y-g.y)>4||g.multi)g.moved=true;if(!g.moved)return;const z=Math.max(2,Math.min(19,g.z+(g.multi?Math.log2(m.d/g.d):0))),r=Math.pow(2,z-g.z);zoom=z;centro.x=(g.cx+g.x-ancho/2)*r-m.x+ancho/2;centro.y=(g.cy+g.y-alto/2)*r-m.y+alto/2;cerrarPopup();pintar();});
 function terminar(e,cancel=false){if(!dedos.has(e.pointerId))return;const tap=!cancel&&dedos.size===1&&!gesto.moved&&!gesto.multi;dedos.delete(e.pointerId);if(dedos.size){iniciar(true);return;}gesto=null;if(tap){const p=local(e),t=performance.now();if(ultimoToque&&t-ultimoToque.t<320&&Math.hypot(p.x-ultimoToque.x,p.y-ultimoToque.y)<30){ultimoToque=null;acercar(zoom+1,p.x,p.y);}else{ultimoToque={...p,t};clicMapa(e);}}else ultimoToque=null;}
 $mapa.addEventListener('pointerup',e=>terminar(e));$mapa.addEventListener('pointercancel',e=>terminar(e,true));$mapa.addEventListener('lostpointercapture',e=>terminar(e,true));
 $mapa.addEventListener('wheel',e=>{e.preventDefault();const p=local(e);acercar(zoom+(e.deltaY<0?1:-1),p.x,p.y);},{passive:false});
 document.getElementById('zoomMas').onclick=()=>acercar(zoom+1);
 document.getElementById('zoomMenos').onclick=()=>acercar(zoom-1);
 document.getElementById('zoomInicio').onclick=()=>{if(encuadre){zoom=encuadre.zoom;centro={...encuadre.centro};cerrarPopup();pintar();}};

 window.addEventListener('resize',()=>{
   ancho=$mapa.clientWidth;alto=$mapa.clientHeight;dibujarGeometrias();
 });

 $tabMunicipio.addEventListener('click',()=>cambiarModo('municipio'));
 $tabEspacio.addEventListener('click',()=>cambiarModo('espacio'));

 $qEspacio.addEventListener('input',()=>{
   espacioActual=null;
   $res.innerHTML='';
   $mapaCont.style.display='block';
   sugerirEspacios();
 });
 $qEspacio.addEventListener('focus',()=>{$qEspacio.value='';limpiarResultado36();sugerirEspacios();});
 $qEspacio.addEventListener('click',()=>{if(espacioActual){$qEspacio.value='';limpiarResultado36();sugerirEspacios();}});
 $qEspacio.addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==$qEspacio)$sugEspacio.style.display='none';},350));
 $qEspacio.addEventListener('keydown',e=>{
   const items=$sugEspacio.children;
   if(e.key==='ArrowDown'&&items.length)idxEspacio=(idxEspacio+1)%items.length;
   else if(e.key==='ArrowUp'&&items.length)idxEspacio=(idxEspacio-1+items.length)%items.length;
   else if(e.key==='Enter'){
     const x=visiblesEspacio[idxEspacio>=0?idxEspacio:0];
     if(x)elegirEspacio(x);
     return;
   }else return;
   e.preventDefault();
   [...items].forEach((li,i)=>li.classList.toggle('activo',i===idxEspacio));
 });

 $q.addEventListener('input',()=>{
   actual=null;
   $res.innerHTML='';
   $mapaCont.style.display='block';
   sugerir();
 });
 $q.addEventListener('focus',()=>{$q.value='';limpiarResultado36();sugerir();});
 $q.addEventListener('click',()=>{if(actual){$q.value='';limpiarResultado36();sugerir();}});
 $q.addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==$q)$sug.style.display='none';},350));
 $q.addEventListener('keydown',e=>{
   const items=$sug.children;
   if(e.key==='ArrowDown'&&items.length)idxActivo=(idxActivo+1)%items.length;
   else if(e.key==='ArrowUp'&&items.length)idxActivo=(idxActivo-1+items.length)%items.length;
   else if(e.key==='Enter'){
     const m=visibles[idxActivo>=0?idxActivo:0];
     if(m)elegir(m);
     return;
   }else return;
   e.preventDefault();
   [...items].forEach((li,i)=>li.classList.toggle('activo',i===idxActivo));
 });


 function vistaInicial(){ $mapaCont.style.display='block'; $panel.innerHTML='';$leyenda.innerHTML=''; requestAnimationFrame(()=>{if(actual||espacioActual||punto||modo==='explorar'||(modo==='provincia'&&provincia20))return;ancho=$mapa.clientWidth;alto=$mapa.clientHeight;zoom=7;centro=merc(-4.6,37.5);encuadre={zoom,centro:{...centro}};dibujarGeometrias();}); }
 const ficha=document.getElementById('ficha'), abrir=document.getElementById('abrirFicha'), contenido=document.getElementById('contenidoFicha');
 const capas39=document.getElementById('capas39'), ajustes39=document.getElementById('ajustesMapa39'), tabs39=[document.getElementById('tabResultados39'),document.getElementById('tabCapas39')];
 const mapaControles39=document.querySelector('.mapaControles');ajustes39.append(mapaControles39);capas39.append($panel,$leyenda);
 document.getElementById('leyenda39').textContent='Puedes usar el filtro de figuras situado junto al buscador.';
 let pestana39=0;
 function desplegar(on){ficha.classList.toggle('abierta',on);abrir.setAttribute('aria-expanded',String(on));abrir.setAttribute('aria-label',on?'Cerrar panel':'Abrir panel');abrir.title=on?'Recoger panel':'Desplegar panel';if(!on){ficha.scrollTop=0;contenido.scrollTop=0;}}
 function seleccionar39(i,abrirPanel=true){pestana39=i;$res.hidden=i!==0;capas39.hidden=i!==1;tabs39.forEach((b,j)=>{b.setAttribute('aria-selected',String(j===i));b.tabIndex=j===i?0:-1;});if(abrirPanel)desplegar(true);ficha.scrollTop=0;contenido.scrollTop=0;}
 tabs39.forEach((b,i)=>{b.onclick=()=>seleccionar39(i);b.onkeydown=e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const j=e.key==='Home'?0:e.key==='End'?1:1-i;seleccionar39(j);tabs39[j].focus();}};});
 abrir.onclick=()=>desplegar(!ficha.classList.contains('abierta'));
 new MutationObserver(()=>{if(pestana39===1)return;if(modo==='explorar')desplegar(!!filtro20);else if(modo==='provincia'&&!provincia20)desplegar(false);else desplegar(!!$res.children.length);}).observe($res,{childList:true});

 document.getElementById('tabPunto').onclick=()=>cambiarModo('punto');
 function parsePunto(t){t=t.trim();let m; m=t.match(/^\s*(-?\d+(?:\.\d+)?)\s*[,; ]\s*(-?\d+(?:\.\d+)?)\s*$/)||t.match(/^\s*(-?\d+,\d+)\s*;\s*(-?\d+,\d+)\s*$/);if(!m)throw Error('Introduce latitud, longitud en grados decimales.');let lat=Number(m[1].replace(',','.')),lon=Number(m[2].replace(',','.'));if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)throw Error('Coordenadas fuera de rango.');return [lon,lat];}
 const error=document.getElementById('errorPunto');
 const qPunto36=document.getElementById('qPunto');
 qPunto36.addEventListener('focus',()=>{qPunto36.value='';limpiarResultado36();});
 qPunto36.addEventListener('click',()=>{if(punto){qPunto36.value='';limpiarResultado36();}});
 document.getElementById('formPunto').onsubmit=e=>{e.preventDefault();try{consultarPunto(...parsePunto(document.getElementById('qPunto').value));}catch(e){error.textContent=e.message;}};
 async function consultarPunto(lon,lat,precision=null){if(!Number.isFinite(lon)||!Number.isFinite(lat))return;const id=++consultaId;error.textContent='Buscando espacios protegidos…';try{const motor=await window.RENPA_PUNTO_ORIGINAL.load();if(id!==consultaId||modo!=='punto')return;punto=[lon,lat];precisionGPS37=Number.isFinite(precision)?precision:null;entradas=[];capaMun=null;limitesExtra=[];$panel.innerHTML='';$leyenda.innerHTML='';$res.innerHTML='';const hits=motor.query(lon,lat).filter(k=>catalogoEspacios.has(k)&&acepta20(catalogoEspacios.get(k)));$res.append(el('h2',null,hits.length?'Figuras de protección en el punto':'Sin coincidencias en las capas consultadas'),el('p',null,lat.toFixed(6)+', '+lon.toFixed(6)));for(const key of hits){const x=catalogoEspacios.get(key);const card=el('div','espacio');card.append(el('strong',null,x.espacio),el('p',null,clasificacion39(x)));const b=el('button',null,'Ver espacio completo');b.onclick=()=>{cambiarModo('espacio');elegirEspacio(x);};card.append(b);$res.append(card);entradas.push({e:{geom:window.RENPA_ESPACIOS_COMPLETOS[key],espacio:x.espacio,figura:x.figura,tipo:x.tipo},activa:true,color:colorDe(x.tipo),key});}$res.append(el('p','detalle','Consulta cartográfica orientativa.'));if(precisionGPS37!==null)$res.append(el('p','detalle','Precisión aproximada de tu ubicación: '+fmt(precisionGPS37,1)+' m. Si estás cerca de un límite, verifica la ubicación.'));construirPanel();error.textContent='';document.activeElement.blur();ancho=$mapa.clientWidth;alto=$mapa.clientHeight;zoom=13;centro=merc(lon,lat);encuadre={zoom,centro:{...centro}};dibujarGeometrias();}catch(e){if(id===consultaId)error.textContent='No se ha podido consultar esta ubicación. Comprueba tu conexión e inténtalo de nuevo.';}}
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>{if(ancho&&alto)dibujarGeometrias();}).observe($mapa);
 const areasProvincia21=Object.entries(DATOS).reduce((a,[cod,m])=>{a[m.provincia]=(a[m.provincia]||0)+(window.RENPA_ATOMOS.municipios[cod]?.[0]||0);return a;},{});
 function nombreCSV21(){const n=modo==='municipio'?DATOS[actual]?.nombre:modo==='espacio'? [espacioActual?.espacio,espacioActual?.tipo].filter(Boolean).join('_'):modo==='provincia'?provincia20:modo==='punto'&&punto?punto.slice().reverse().map(v=>Number(v).toFixed(6)).join('_'):'Andalucia';return ['RENPA',modo,n||'consulta',filtro20].filter(Boolean).map(v=>norm(v).replace(/[^a-z0-9.-]+/g,'_')).join('_')+'.csv'}
 let opacidad20=.4, filtro20='', provincia20='';
 const extra20=document.getElementById('extra20');
 function acepta20(e){return e&&(!filtro20||norm(e.tipo)===norm(filtro20))}
 function filas20(){return Object.entries(DATOS).flatMap(([cod,m])=>m.espacios.filter(e=>visiblePublico(cod,e)&&acepta20(e)).map(e=>({cod,m,e}))).filter(r=>modo==='municipio'?r.cod===actual:modo==='espacio'?espacioActual&&claveRelacion(r.cod,r.e).slice(r.cod.length+2)===espacioActual.key:modo==='provincia'?r.m.provincia===provincia20:modo==='punto'?false:true)}
 function exportar20(){let rows=[['Provincia','Municipio','Código','Espacio','Grupo','Figura','Hectáreas','% municipio','% espacio'],...filas20().map(({cod,m,e})=>[m.provincia,m.nombre,cod,e.espacio,grupo39(e.tipo),figura39(e),e.solape_ha,e.pct_municipio,e.pct_espacio])];if(modo==='punto')rows=[['Latitud','Longitud','Espacio','Figura'],...entradas.filter(x=>acepta20(x.e)).map(x=>[punto[1],punto[0],x.e.espacio,figura39(x.e)])];if(modo==='provincia'){rows[0].push('% provincia (relación municipal)');for(let i=1;i<rows.length;i++)rows[i].push(100*Number(rows[i][6])/areasProvincia21[provincia20]);}const b=new Blob(['\ufeff'+rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""').replace(/^(?=[=+@-][^0-9])/g,"'")+'"').join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});const a=el('a');a.href=URL.createObjectURL(b);a.download=nombreCSV21();a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
 function consulta20(){return {modo,cod:actual,key:espacioActual?.key,punto,provincia:provincia20,filtro:filtro20}}
 function abrir20(q){cambiarModo(q.modo,q.filtro||'');if(q.modo==='municipio'&&DATOS[q.cod])elegir({cod:q.cod,nombre:DATOS[q.cod].nombre});if(q.modo==='espacio'&&catalogoEspacios.has(q.key))elegirEspacio(catalogoEspacios.get(q.key));if(q.modo==='punto'&&q.punto)consultarPunto(...q.punto);if(q.modo==='provincia'){provincia20=q.provincia;const p=extra20.querySelector('.prov33 input');if(p)p.value=provincia20;territorio20()}}
 function favoritos20(){try{return JSON.parse(localStorage.getItem('renpa_favoritos20')||'[]')}catch(e){return []}}
 function pintarFav20(){const box=document.getElementById('favoritos20');if(!box)return;box.replaceChildren(el('strong',null,'Mis favoritos'));favoritos20().forEach((q,i)=>{const b=el('button',null,q.nombre);b.onclick=()=>abrir20(q);const x=el('button',null,'×');x.setAttribute('aria-label','Eliminar '+q.nombre);x.onclick=()=>{const a=favoritos20();a.splice(i,1);localStorage.setItem('renpa_favoritos20',JSON.stringify(a));pintarFav20()};box.append(b,x)})}
 function territorio20(){const rows=filas20(), keys=new Set(rows.map(r=>claveRelacion(r.cod,r.e).slice(r.cod.length+2)));if(modo==='explorar')for(const k of catalogoEspacios.keys())keys.add(k);entradas=[...keys].map(key=>{const x=catalogoEspacios.get(key);return {key,e:{...x,geom:window.RENPA_ESPACIOS_COMPLETOS[key]},activa:true,color:colorDe(x.tipo)}}).filter(x=>x.e.geom&&acepta20(x.e));$res.replaceChildren(el('h2',null,modo==='provincia'?provincia20:'Explorar Andalucía'));if(modo==='provincia')$res.append(el('p','detalle','Superficie provincial: '+areasProvincia21[provincia20].toLocaleString('es-ES',{maximumFractionDigits:2})+' ha.'));if(modo==='explorar')$res.append(el('p','detalle','Selecciona una figura de protección para filtrar el mapa. Pulsa sobre un espacio para identificarlo.'));if(modo==='provincia'||(modo==='explorar'&&filtro20))for(const en of entradas){const b=el('button',null,en.e.espacio+' · '+figura39(en.e));b.onclick=()=>{cambiarModo('espacio');elegirEspacio(catalogoEspacios.get(en.key))};const c=el('div','espacio');c.append(b,el('div','detalle',grupo39(en.e.tipo)));if(modo==='provincia'){const rr=rows.filter(r=>claveRelacion(r.cod,r.e).slice(r.cod.length+2)===en.key);const ha=rr.reduce((a,r)=>a+Number(r.e.solape_ha||0),0),pe=rr.reduce((a,r)=>a+Number(r.e.pct_espacio||0),0),pp=100*ha/areasProvincia21[provincia20];const fmt=v=>v.toLocaleString('es-ES',{maximumFractionDigits:2});c.append(el('div','detalle',fmt(ha)+' ha · '+fmt(pp)+' % de la provincia · '+fmt(pe)+' % del espacio'));} $res.append(c)}if(modo==='provincia'){resumen3();construirPanel();}else{if(filtro20)construirPanel();else $panel.replaceChildren();$leyenda.replaceChildren();}requestAnimationFrame(()=>{ancho=$mapa.clientWidth;alto=$mapa.clientHeight;zoom=7;centro=merc(-4.6,37.5);encuadre={zoom,centro:{...centro}};dibujarGeometrias()})}
function resumen3(){
 const ids=modo==='municipio'&&actual?[actual]:modo==='provincia'?Object.keys(DATOS).filter(k=>DATOS[k].provincia===provincia20):[];
 if(!ids.length)return;
 const box=el('section','stats3');box.setAttribute('aria-label','Resumen territorial');box.append(el('h3',null,'Resumen territorial'));
 // Insertar después del encabezado de la consulta, antes de los resultados individuales.
 const cab=$res.firstElementChild;if(cab)cab.after(box);else $res.append(box);
 try{
  const {total,protegida:ha,porcentaje:pct,figuras:fig}=window.RENPA_CALCULAR_ESTADISTICAS(ids,DATOS,visiblePublico,filtro20);
  const datos=el('div','stats34datos');const a=el('div'),b=el('div');a.append(el('small',null,'Superficie territorial'),el('strong',null,fmt(total)+' ha'));b.append(el('small',null,filtro20?'Superficie de la figura seleccionada':'Superficie protegida'),el('strong',null,fmt(ha)+' ha'));datos.append(a,b);box.append(datos);
  const graph=el('div','stats34graph'),ring=el('div','ring3',fmt(pct)+' %');ring.style.background=`conic-gradient(#2f6b3a ${Math.max(0,Math.min(100,pct))}%,#dce5dc 0)`;ring.setAttribute('aria-label',fmt(pct)+' % del territorio');graph.append(ring,el('div','detalle',filtro20?'Porcentaje del territorio ocupado por '+etiqueta32(filtro20)+'.':'Porcentaje del territorio que se encuentra dentro de espacios protegidos.'));box.append(graph);
  const rows=[['Concepto','Hectáreas','% territorio'],['Superficie territorial',total,100],['Superficie protegida',ha,pct]];
  if(Object.keys(fig).length){box.append(el('h4',null,'Superficie por figura de protección'));for(const [f,n] of Object.entries(fig).sort((a,b)=>b[1]-a[1])){const p=total?100*n/total:0;const item=el('div','stats34figure'),line=el('div','stats34line'),label=el('span',null,etiqueta32(f)),val=el('span',null,fmt(p)+' %');line.append(label,val);const track=el('div','barra'),bar=el('div');bar.style.width=Math.max(0,Math.min(100,p))+'%';bar.style.background=colorDe(f);track.append(bar);item.append(line,track,el('small',null,fmt(n)+' ha'));box.append(item);rows.push([etiqueta32(f),n,p]);}}
  box.append(el('small','stats34nota','Un mismo lugar puede pertenecer a varias figuras de protección. Su superficie se cuenta una sola vez en el total.'));
  const btn=el('button',null,'CSV estadísticas');btn.type='button';btn.onclick=()=>descargar3('\ufeff'+rows.map((r,i)=>r.map(v=>typeof v==='number'?v.toFixed(6).replace('.',','):'"'+String(v).replace(/"/g,'""')+'"').join(';')).join('\r\n'),nombreCSV21().replace('.csv','_estadisticas.csv'),'text/csv;charset=utf-8');box.append(btn);
 }catch(e){console.error('RENPA: estadísticas',e);box.append(el('p','aviso','No se ha podido mostrar el resumen territorial. Inténtalo de nuevo más tarde.'));}
}
function descargar3(data,name,type){const a=el('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}

 function configurar20(n){extra20.hidden=false;extra20.replaceChildren();const sel=el('select');sel.setAttribute('aria-label','Figura de protección');sel.append(new Option('Todas las figuras',''));const disponibles=[...new Set(listaEspacios.map(x=>x.tipo))]; for(const [nombre,tipos] of grupos32){const grupo=el('optgroup');grupo.label=nombre;for(const [tipo,label] of tipos){const real=disponibles.find(t=>norm(t)===norm(tipo));if(real)grupo.append(new Option(label,real));}if(grupo.children.length)sel.append(grupo);}const otros=disponibles.filter(t=>!tipo32(t));if(otros.length){const g=el('optgroup');g.label='Otras delimitaciones cartográficas';otros.forEach(t=>g.append(new Option(t,t)));sel.append(g);}sel.value=filtro20;sel.onchange=()=>{filtro20=sel.value;if(actual)mostrar();else if(punto)consultarPunto(...punto,precisionGPS37);else if((n==='provincia'&&provincia20)||n==='explorar')territorio20();else if(n==='espacio'){if(espacioActual&&!acepta20(espacioActual)){espacioActual=null;entradas=[];limitesExtra=[];capaMun=null;$res.replaceChildren();$panel.replaceChildren();$leyenda.replaceChildren();$qEspacio.value='';dibujarGeometrias();}else if(espacioActual)mostrarEspacio();sugerirEspacios();}else dibujarGeometrias()};sel.className='figura33';extra20.append(sel);const op=el('input');op.type='range';op.min=0;op.max=100;op.value=opacidad20*100;op.setAttribute('aria-label','Transparencia');op.oninput=()=>{opacidad20=op.value/100;dibujarGeometrias()};ajustes39.querySelector('.opacidad39')?.remove();const opWrap=el('label','opacidad39','Opacidad de los espacios');opWrap.append(op);ajustes39.append(opWrap);function boton(t,f){const b=el('button',null,t);b.onclick=f;extra20.append(b)}boton('CSV',exportar20);boton('Compartir',async()=>{const u=new URL(location.href);u.searchParams.set('consulta',JSON.stringify(consulta20()));try{if(navigator.share)await navigator.share({title:"AIS Andalucía",text:"AIS Andalucía — Consulta, análisis y gestión de información territorial de las Áreas de Influencia Socioeconómica de Espacios Naturales Protegidos de Andalucía.",url:u.href});else if(navigator.clipboard)await navigator.clipboard.writeText(u.href);else prompt('Copia el enlace',u.href)}catch(e){}});boton('☆ Guardar',()=>{const q=consulta20();q.nombre=DATOS[actual]?.nombre||espacioActual?.espacio||provincia20||(punto?punto.slice().reverse().join(', '):'Explorar Andalucía');const a=favoritos20();a.push(q);localStorage.setItem('renpa_favoritos20',JSON.stringify(a));pintarFav20()});if(n==='provincia'){const nombres=[...new Set(lista.map(x=>x.provincia))].sort();const wrap=el('div','prov33');const p=el('input');p.placeholder='Escribe el nombre de una provincia…';p.setAttribute('aria-label','Buscar provincia');p.autocomplete='off';p.value=provincia20;const ul=el('ul','provSug33');ul.hidden=true;const elegirP=v=>{provincia20=v;p.value=v;ul.hidden=true;p.blur();territorio20()};const sugerirP=()=>{ul.replaceChildren();nombres.filter(v=>norm(v).includes(norm(p.value))).forEach(v=>{const li=el('li',null,v);li.onmousedown=e=>{e.preventDefault();elegirP(v)};ul.append(li)});ul.hidden=!ul.children.length};p.oninput=sugerirP;p.onfocus=()=>{p.value='';limpiarResultado36();sugerirP()};p.onclick=()=>{if(provincia20){p.value='';limpiarResultado36();sugerirP()}};p.onblur=()=>setTimeout(()=>ul.hidden=true,150);p.onkeydown=e=>{if(e.key==='Enter'&&ul.firstChild){e.preventDefault();elegirP(ul.firstChild.textContent)}if(e.key==='Escape')ul.hidden=true};wrap.append(p,ul);extra20.prepend(wrap);if(provincia20)territorio20();else $res.append(el('p','detalle','Selecciona una provincia para consultar su territorio.'))}if(n==='explorar')territorio20()}
 document.getElementById('gps20').onclick=()=>{if(!navigator.geolocation){error.textContent='GPS no disponible';return}const gpsId=++consultaId;error.textContent='Buscando ubicación…';navigator.geolocation.getCurrentPosition(p=>{if(modo==='punto'&&gpsId===consultaId){document.getElementById('qPunto').value=p.coords.latitude+', '+p.coords.longitude;consultarPunto(p.coords.longitude,p.coords.latitude,p.coords.accuracy)}},e=>{if(gpsId===consultaId)error.textContent='No se pudo obtener la ubicación: '+e.message},{enableHighAccuracy:true,timeout:15000})};pintarFav20();

 document.querySelectorAll('#homeChoices button').forEach(b=>{b.disabled=false;b.onclick=()=>cambiarModo(b.dataset.mode)});
 document.getElementById('homeLoading').hidden=true;
 // Una entrada de historial para el visor: Atrás vuelve al menú, no sale de la app.
 let restaurando36=false, volviendo36=false;
 const modos36=['municipio','espacio','punto','provincia','explorar','mpna'];
 function urlInicio36(){const u=new URL(location.href);u.searchParams.delete('consulta');return u.href;}
 function registrarModo36(nuevo){
   if(restaurando36)return;
   try{const estado={renpa36:'visor',modo:nuevo};if(history.state?.renpa36==='visor')history.replaceState(estado,'',urlInicio36());else history.pushState(estado,'',urlInicio36());}catch(e){console.warn('RENPA: historial',e);}
 }
 function volverInicio36(){window.MPNA?.close();document.activeElement.blur();limpiarBusqueda36();limpiarResultado36();document.getElementById('visor').hidden=true;document.getElementById('inicio').hidden=false;document.getElementById('homeBack').hidden=true;document.getElementById('inicio').scrollTop=0;}
 document.getElementById('homeBack').onclick=()=>{volverInicio36();if(history.state?.renpa36==='visor'&&!volviendo36){volviendo36=true;history.back();}};
 window.addEventListener('popstate',ev=>{volviendo36=false;if(ev.state?.renpa36==='visor'&&modos36.includes(ev.state.modo)){restaurando36=true;try{cambiarModo(ev.state.modo);}finally{restaurando36=false;}}else volverInicio36();});
 const estadoInicial36=history.state, consultaInicial36=new URLSearchParams(location.search).get('consulta');
 try{
   if(consultaInicial36){const q=JSON.parse(consultaInicial36);history.replaceState({renpa36:'inicio'},'',urlInicio36());if(modos36.includes(q.modo))abrir20(q);}
   else if(estadoInicial36?.renpa36==='visor'&&modos36.includes(estadoInicial36.modo)){restaurando36=true;try{cambiarModo(estadoInicial36.modo);}finally{restaurando36=false;}}
   else history.replaceState({renpa36:'inicio'},'',urlInicio36());
 }catch(e){console.warn('RENPA: consulta inicial',e);}


 let actualizando34=false,ultimaComprobacion34=Date.now();
 const firmaCorrecciones34=()=>JSON.stringify([incidencias.map(x=>x.clave).sort(),confirmaciones.map(x=>x.clave).sort()]);
 async function actualizarCorrecciones34(forzar=false){
   if(actualizando34||!navigator.onLine||(!forzar&&Date.now()-ultimaComprobacion34<60000))return;
   actualizando34=true;ultimaComprobacion34=Date.now();const antes=firmaCorrecciones34();
   try{await window.RENPA_CARGAR_CORRECCIONES();if(antes!==firmaCorrecciones34()&&!document.getElementById('visor').hidden){if(modo==='municipio'&&actual)mostrar();else if(modo==='provincia'&&provincia20)territorio20();else if(modo==='espacio'&&espacioActual)mostrarEspacio();}}
   catch(e){console.warn('RENPA: actualización de correcciones',e)}finally{actualizando34=false;}
 }
 window.addEventListener('online',()=>actualizarCorrecciones34(true));
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)actualizarCorrecciones34()});
 window.addEventListener('focus',()=>actualizarCorrecciones34());
 setInterval(()=>{if(!document.hidden)actualizarCorrecciones34()},300000);
})();
