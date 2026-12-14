/* Edición cartográfica coherente. No mezclar correcciones de otra edición con geometrías ya recortadas. */
(function(){
 const d=window.RENPA_CORRECCIONES_INICIALES;
 window.RENPA_CARGAR_CORRECCIONES=async function(){
  if(!d||d.version!==1)throw Error('Faltan correcciones de esta edición');
  const ex=d.exclusiones.map(clave=>({clave,accion:'EXCLUIR'})),co=d.confirmaciones.map(clave=>({clave,accion:'CONFIRMAR'}));
  if(Array.isArray(window.INCIDENCIAS_RENPA))window.INCIDENCIAS_RENPA.splice(0,window.INCIDENCIAS_RENPA.length,...ex);else window.INCIDENCIAS_RENPA=ex;
  if(Array.isArray(window.SOLAPES_CONFIRMADOS_RENPA))window.SOLAPES_CONFIRMADOS_RENPA.splice(0,window.SOLAPES_CONFIRMADOS_RENPA.length,...co);else window.SOLAPES_CONFIRMADOS_RENPA=co;
  const el=document.getElementById('estadoSincronizacion');if(el)el.textContent='Cartografía de consulta · edición 2026-12-14.';
  return d;
 };
})();
