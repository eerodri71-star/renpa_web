(()=>{
const key='renpa-web-tutorial-v18', steps=[
['#homeChoices','Cinco formas de explorar','Elige una modalidad de consulta desde la pantalla de inicio.'],
['#homeMunicipio','Consulta por municipio','Escribe el nombre del municipio. Verás los espacios naturales protegidos que hay en él, las hectáreas que ocupan, el porcentaje del municipio que ocupa cada espacio y el porcentaje del espacio situado dentro del municipio.'],
['#homeEspacio','Consulta por espacio natural','También puedes consultar todos los municipios que forman parte de un espacio natural protegido. Escribe su nombre y verás su perímetro completo en el mapa.'],
['#homePunto','Consulta por punto','Introduce las coordenadas (latitud, longitud) o selecciona un punto en el mapa. Comprueba si la ubicación se encuentra dentro de un espacio protegido. La consulta es informativa.'],
['#homeProvincia','Provincia','Consulta superficies y porcentajes provinciales.'],['#homeExplorar','Explorar Andalucía','Navega por el mapa y utiliza los filtros.'],['#homeGuide','Resultados','En el visor, abre Resultados para consultar la información o Capas para elegir qué se muestra en el mapa. Pulsa Inicio para volver al menú.'],
['#tutorialHelp','¡Todo listo!','Puedes volver a consultar esta guía pulsando Ayuda.']];
const overlay=document.createElement('div');overlay.id='tutorialOverlay';overlay.hidden=true;overlay.innerHTML='<div id="tutorialSpot"></div><section id="tutorialCard" role="dialog" aria-modal="true" aria-labelledby="tutorialTitle" aria-describedby="tutorialText"><div id="tutorialBody" tabindex="0"><div id="tutorialCount"></div><h2 id="tutorialTitle"></h2><p id="tutorialText"></p></div><div class="tutorialActions"><button id="tutorialSkip">Saltar tutorial</button><button id="tutorialPrev">Anterior</button><button id="tutorialNext">Siguiente</button></div></section>';document.body.append(overlay);
const $=id=>document.getElementById(id),card=$('tutorialCard'),spot=$('tutorialSpot'),help=$('tutorialHelp');let i=0,active=false,oldFocus=null,blocked=[];
const viewport=window.visualViewport;
const body=$('tutorialBody');
let frame=0;
function place(){
 if(!active)return;
 const w=viewport?viewport.width:innerWidth,h=viewport?viewport.height:innerHeight;
 const vx=viewport?viewport.offsetLeft:0,vy=viewport?viewport.offsetTop:0;
 Object.assign(overlay.style,{left:vx+'px',top:vy+'px',width:w+'px',height:h+'px'});
 const el=document.querySelector(steps[i][0]);
 const r=el?.getBoundingClientRect();
 const x=r?Math.max(3,r.left-vx-5):0,y=r?Math.max(3,r.top-vy-5):0;
 const right=r?Math.min(w-3,r.right-vx+5):0,bottom=r?Math.min(h-3,r.bottom-vy+5):0;
 const visible=!!r&&right>x&&bottom>y;
 spot.hidden=!visible;
 Object.assign(spot.style,{left:x+'px',top:y+'px',width:Math.max(0,right-x)+'px',height:Math.max(0,bottom-y)+'px'});
 overlay.classList.toggle('tutorialNoSpot',!visible);
 const ch=card.offsetHeight,margin=12,maxTop=Math.max(margin,h-ch-margin);
 const preferred=!visible?(h-ch)/2:bottom+margin+ch<=h-margin?bottom+margin:y-ch-margin>=margin?y-ch-margin:(y>h-bottom?margin:maxTop);
 card.style.top=Math.max(margin,Math.min(maxTop,preferred))+'px';
}
function schedulePlace(){if(!active||frame)return;frame=requestAnimationFrame(()=>{frame=0;place()});}
function reveal(){
 const el=document.querySelector(steps[i][0]);
 if(el){el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});}
 place();schedulePlace();
}
function render(){const s=steps[i];$('tutorialCount').textContent=`GUÍA AIS ANDALUCÍA · ${i+1} / ${steps.length}`;$('tutorialTitle').textContent=s[1];$('tutorialText').textContent=s[2];$('tutorialPrev').disabled=i===0;$('tutorialNext').textContent=i===steps.length-1?'Empezar':'Siguiente';body.scrollTop=0;reveal();}
function start(){if(active)return;oldFocus=document.activeElement;if(!document.getElementById('visor').hidden)document.getElementById('homeBack').click();active=true;i=0;overlay.hidden=false;blocked=[...document.body.children].filter(e=>e!==overlay&&!['SCRIPT','STYLE'].includes(e.tagName)&&!e.inert);blocked.forEach(e=>e.inert=true);render();$('tutorialNext').focus({preventScroll:true});}
function finish(){active=false;cancelAnimationFrame(frame);frame=0;overlay.hidden=true;blocked.forEach(e=>e.inert=false);try{localStorage.setItem(key,'1')}catch{};if(oldFocus?.isConnected&&!oldFocus.closest('[hidden]'))oldFocus.focus({preventScroll:true});else help.focus({preventScroll:true});}
help.onclick=start;$('homeGuide').onclick=start;$('tutorialSkip').onclick=finish;$('tutorialPrev').onclick=()=>{if(i>0){i--;render()}};$('tutorialNext').onclick=()=>{if(i===steps.length-1)finish();else{i++;render()}};addEventListener('resize',schedulePlace);addEventListener('scroll',schedulePlace,true);viewport?.addEventListener('resize',schedulePlace);viewport?.addEventListener('scroll',schedulePlace);if('ResizeObserver' in window)new ResizeObserver(schedulePlace).observe(card);document.addEventListener('keydown',e=>{if(!active)return;if(e.key==='Escape')finish();if(e.key==='Tab'){const b=[body,...card.querySelectorAll('button:not(:disabled)')];if(e.shiftKey&&document.activeElement===b[0]){e.preventDefault();b.at(-1).focus()}else if(!e.shiftKey&&document.activeElement===b.at(-1)){e.preventDefault();b[0].focus()}}});
let seen=false;try{seen=localStorage.getItem(key)==='1'}catch{};if(!seen)start();
})();
