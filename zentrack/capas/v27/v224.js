/* ===================================================================
   v2.24 · Proveedores de China nuevos, por datos (el primero: HCC)
   Esteban (4-dic-2026) confirmó dos órdenes con un proveedor nuevo de China, en dólares, y aprobó la muestra de su
   ficha: los giros programados por fecha y el último (el de llegada a Colombia) "por confirmar", sin fecha. No se le
   cobra a ningún cliente: lo que haga falta lo ve en la Caja.
   - Hasta la v2.23 los proveedores de China eran fijos en el código (Eaglerise, Nexus, Componentes). Ahora uno nuevo
     vive en los datos: PLANES.provs = {clave:{n,razon,pais,mon,desde}}. Entra con el paso preparado "provNuevo" y desde
     ahí es igual a Eaglerise y Nexus: Planes, Caja (fila propia dentro de China), Control, necesidad de efectivo,
     Proveedores › China y el Excel de trabajo. Paga en dólares, como todo lo de China.
   - Una cuota sin fecha ("por confirmar") se guarda en el plan pero no cuenta en la Caja hasta que tenga fecha.
   Estado: no agrega llaves; PLANES gana "provs" y las líneas de un plan pueden ir sin fecha.
   =================================================================== */
const _Z224BASE={eagle:1,nexus:1,comp:1};
function _z224Provs(){ return (typeof PLANES==='object'&&PLANES&&PLANES.provs&&typeof PLANES.provs==='object')?PLANES.provs:{}; }
/* deja _V3PROV, los nombres de la Caja y la lista de Proveedores › China al día con los datos */
function _z224Sync(){ const P=_z224Provs(), A=_Z221ACR.china;
  Object.keys(P).forEach(k=>{ const n=(P[k]&&P[k].n)||k; _V3PROV[k]=n; _PC_NOM[k]=n; _Z219DEF['pago:'+k]=(P[k]&&P[k].mon)||'USD'; if(A.indexOf('pago:'+k)<0) A.push('pago:'+k); });
  Object.keys(_V3PROV).forEach(k=>{ if(_Z224BASE[k]||P[k]) return; delete _V3PROV[k]; delete _PC_NOM[k]; delete _Z219DEF['pago:'+k]; const i=A.indexOf('pago:'+k); if(i>=0) A.splice(i,1); }); }
const _v3CpsAntes224=_v3Cps;
_v3Cps=function(){ _z224Sync(); const P=_z224Provs(), out=_v3CpsAntes224.apply(this,arguments);
  out.forEach(c=>{ if(c.dir==='p'&&P[c.prov]) c.baseT=''; });   /* no viene de Andrés: sin "Fechas de Andrés" */
  return out; };

/* ---- una cuota sin fecha: en el plan dice "Por confirmar"; no entra a la Caja hasta que tenga fecha ---- */
const _z27EstAntes224=_z27Est;
_z27Est=function(c,l){ const r=_z27EstAntes224.apply(this,arguments);
  return (l&&!l.f&&r&&r.pend>0.5&&r.t==='Programada')?Object.assign({},r,{k:'warn',t:'Por confirmar'}):r; };

/* ---------------- actualización preparada: proveedor de China nuevo ---------------- */
function _ztpProvNuevo(paso){ const k=(paso&&paso.k)||'';
  if(!/^[a-z][a-z0-9]{1,15}$/.test(k)||_Z224BASE[k]||['magnum','tiba','otros','fijos'].indexOf(k)>=0){ _z2141Nota(paso,'no se agregó: clave "'+k+'" no sirve'); return false; }
  _v2PlanesBase(); if(!PLANES.provs||typeof PLANES.provs!=='object') PLANES.provs={};
  if(PLANES.provs[k]){ _z2141Nota(paso,'ya estaba'); return false; }
  PLANES.provs[k]={n:paso.n||k.toUpperCase(),razon:paso.razon||'',pais:paso.pais||'China',mon:'USD',desde:paso.desde||_p14Iso(TODAY)};
  _z224Sync(); return true; }
/* una cuota sin fecha en el plan activo (los datos preparados PLANES_V solo traen cuotas con fecha) */
function _ztpCuotaSinFecha(paso){ const c=_v3Cp(paso.cp); if(!c||c.act==='base'||c.act==='a'){ _z2141Nota(paso,'no se agregó: sin plan propio'); return false; }
  const p=_v2Plan(c.id), v=p&&(p.versiones||[]).find(x=>x.id===c.act); if(!v){ _z2141Nota(paso,'no encontré el plan'); return false; }
  const m=Math.round((+paso.m||0)*100)/100; if(!(m>0)){ _z2141Nota(paso,'sin monto'); return false; }
  if((v.lineas||[]).some(l=>!l.fecha&&(l.dest||'')===(paso.dest||''))){ _z2141Nota(paso,'ya estaba'); return false; }
  (v.lineas=v.lineas||[]).push({id:_v3Nid(),sem:'',fecha:'',monto:m,dest:paso.dest||''}); return true; }
const _ztpUnoAntes224=_ztpUno;
_ztpUno=async function(P,hecho){ const L=(P&&P.pasos)||[]; if(!L.some(p=>p.tipo==='provNuevo'||p.tipo==='cuotaSinFecha')) return _ztpUnoAntes224.apply(this,arguments);
  L.filter(p=>p.tipo==='provNuevo').forEach(p=>{ _ztpProvNuevo(p); hecho.push(p.nombre); });   /* antes: el plan necesita al proveedor */
  const r=await _ztpUnoAntes224.call(this,Object.assign({},P,{pasos:L.filter(p=>p.tipo!=='provNuevo'&&p.tipo!=='cuotaSinFecha')}),hecho);
  L.filter(p=>p.tipo==='cuotaSinFecha').forEach(p=>{ _ztpCuotaSinFecha(p); hecho.push(p.nombre); });   /* después: el plan ya existe */
  const k=_ztpLlave(P); if(CONFIG.cambios&&CONFIG.cambios[k]) CONFIG.cambios[k].pasos=hecho.slice(); return r; };
