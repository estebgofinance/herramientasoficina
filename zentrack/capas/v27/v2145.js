/* ===================================================================
   v2.14.5 · Actualización preparada: el paso "cuotas" también quita cuotas
   Esteban (19-nov-2026) mandó la proyección nueva de los shelters de Enexa (20-nov, 15-dic y 15-ene). Las 4 cuotas
   que puso la actualización del 19-nov (27-nov, 27-dic, 27-ene y 27-feb) se cambian por las nuevas.
   - {tipo:'cuotas', cp, quitar:[{dest, cop | m}], lineas:[…]}: antes de agregar, quita del acuerdo vigente cada cuota
     con ese concepto y ese monto (en cualquier fecha), con su nota "quitada" en el historial.
     Una cuota que ya tiene cobros o pagos no se quita: el nombre del paso lo dice. Si ya no está, no pasa nada.
   Estado: no agrega llaves.
   =================================================================== */
function _z2145Quitar(paso){ const c=_v3Cp(paso.cp); if(!c||c.act==='base') return {n:0,no:[]};
  let n=0; const no=[];
  (paso.quitar||[]).forEach(Q=>{ const V=_z27Vista(c);
    const x=V.L.find(y=>(y.l.c||'')===Q.dest&&(Q.cop!=null?Math.round(+y.l.cop||0)===Math.round(+Q.cop):Math.abs((+y.l.m||0)-(+Q.m||0))<0.005));
    if(!x) return;
    if(x.e.pend<x.l.m-0.5){ no.push(Q.dest); return; }
    _v3LinDel(c,c.act,x.l.id); n++; });
  return {n,no}; }
const _ztpCuotasAntes2145=_ztpCuotas;
_ztpCuotas=function(paso){ const q=(paso&&Array.isArray(paso.quitar)&&paso.quitar.length)?_z2145Quitar(paso):{n:0,no:[]};
  if(q.no.length) _z2141Nota(paso,'no se quitó porque ya tiene cobros: '+q.no.join(', '));
  const r=_ztpCuotasAntes2145.apply(this,arguments); return !!r||q.n>0; };
