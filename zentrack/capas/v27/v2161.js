/* ===================================================================
   v2.16.1 · Actualización preparada: registrar un pago de un plan
   Esteban (23-nov-2026): "tengo ya pagados los [monto] de la semana pasada a Eaglerise, para que se marque".
   - {tipo:'pagoPlan', nombre, cp, f, m, fecha, medio?, ref?}: busca en el acuerdo vigente de esa contraparte la cuota con
     fecha f y monto m, y le registra el pago (z27Pagar: fecha y medio, el mismo "Pagado" de Planes).
     Si la cuota ya está pagada o no está, no hace nada y el nombre del paso lo dice.
   Estado: no agrega llaves.
   =================================================================== */
function _ztpPagoPlan(paso){ const c=_v3Cp(paso.cp);
  if(!c||c.act==='base'){ _z2141Nota(paso,'no se registró: '+(c?c.n+' no tiene acuerdo propio':'no encontré la contraparte')); return false; }
  const x=_z27Vista(c).L.find(y=>y.l.f===paso.f&&Math.abs((+y.l.m||0)-(+paso.m||0))<0.5);
  if(!x){ _z2141Nota(paso,'no se registró: no encontré la cuota del '+paso.f); return false; }
  if((+x.e.pend||0)<=0.5){ _z2141Nota(paso,'ya estaba pagada'); return false; }
  const r=z27Pagar(c.id,x.l.id,{m:Math.min(+paso.m,+x.e.pend),f:paso.fecha||paso.f,medio:paso.medio||'banco',ref:paso.ref||'Actualización preparada'});
  return !!r; }
const _ztpUnoAntes2161=_ztpUno;
_ztpUno=async function(P,hecho){ const L=(P&&P.pasos)||[]; if(!L.some(p=>p.tipo==='pagoPlan')) return _ztpUnoAntes2161.apply(this,arguments);
  L.filter(p=>p.tipo==='pagoPlan').forEach(p=>{ _ztpPagoPlan(p); hecho.push(p.nombre); });
  return _ztpUnoAntes2161.call(this,Object.assign({},P,{pasos:L.filter(p=>p.tipo!=='pagoPlan')}),hecho); };
