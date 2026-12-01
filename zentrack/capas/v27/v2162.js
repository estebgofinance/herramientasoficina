/* ===================================================================
   v2.16.2 · Actualización preparada: mover cuotas de fecha
   Esteban (23-nov-2026): "los shelters de Enexa proyecta pago 1 este viernes" (27-nov, no el 20-nov).
   - {tipo:'mover', nombre, cp, lineas:[{dest, cop | m, de, a}]}: en el acuerdo vigente, la cuota con ese concepto, ese monto y
     fecha "de" pasa a la fecha "a" (_v3LinSet: el mismo acuerdo, con su nota en el historial, como "Mover" en Planes).
     Si no la encuentra (ya se movió, o la cambiaste a mano), no hace nada.
   Estado: no agrega llaves.
   =================================================================== */
function _ztpMover(paso){ const c=_v3Cp(paso.cp); if(!c||c.act==='base'){ _z2141Nota(paso,'no se movió: '+(c?c.n+' no tiene acuerdo propio':'no encontré la contraparte')); return false; }
  let n=0;
  (paso.lineas||[]).forEach(Q=>{ const l=_v3Lin(c,c.act).find(y=>y.f===Q.de&&(y.c||'')===Q.dest&&(Q.cop!=null?Math.round(+y.cop||0)===Math.round(+Q.cop):Math.abs((+y.m||0)-(+Q.m||0))<0.005));
    if(!l||!Q.a) return; _v3LinSet(c,c.act,l.id,'f',Q.a); n++; });
  return n>0; }
const _ztpUnoAntes2162=_ztpUno;
_ztpUno=async function(P,hecho){ const L=(P&&P.pasos)||[]; if(!L.some(p=>p.tipo==='mover')) return _ztpUnoAntes2162.apply(this,arguments);
  L.filter(p=>p.tipo==='mover').forEach(p=>{ _ztpMover(p); hecho.push(p.nombre); });
  return _ztpUnoAntes2162.call(this,Object.assign({},P,{pasos:L.filter(p=>p.tipo!=='mover')}),hecho); };
