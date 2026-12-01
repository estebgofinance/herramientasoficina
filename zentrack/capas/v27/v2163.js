/* ===================================================================
   v2.16.3 · Actualización preparada: ajustar un acuerdo de cobro con lo que de verdad llegó
   Esteban (23-nov-2026): "toda esa proyección [su tabla de Solenium]; déjame en limpio el de la semana pasada (19-nov):
   de la semana pasada me dieron solo [monto]. Actualiza el plan de pagos" — y lo que quedaron debiendo pasa a esta semana.
   - {tipo:'ajustePlan', nombre, cp, quitar:[{f,dest,m}], cambiar:[{f,dest,m|cop, nuevo:{m?, f?, dest?}}], agregar:[{f,dest,m|cop}],
      abono:{fecha, usd, desde, hasta, nota}}
     · quitar: borra esa cuota (fecha, concepto y monto exactos), con su nota "quitada".
     · cambiar: a esa cuota le cambia monto, fecha o concepto (mismo acuerdo, con nota).
     · agregar: cuotas nuevas (no repite una con la misma fecha y concepto).
     · abono: lo registra (como "Registrar abono") solo si ese cliente no tiene ya un abono de ese valor (±2 %) entre "desde" y "hasta".
     Lo que no encuentra lo deja como está.
   Estado: no agrega llaves.
   =================================================================== */
function _z2163Busca(c,Q){ return _v3Lin(c,c.act).find(y=>y.f===Q.f&&(y.c||'')===Q.dest&&(Q.cop!=null?Math.round(+y.cop||0)===Math.round(+Q.cop):Math.abs((+y.m||0)-(+Q.m||0))<0.005)); }
function _ztpAjustePlan(paso){ const c0=_v3Cp(paso.cp); if(!c0||c0.act==='base'){ _z2141Nota(paso,'no se ajustó: '+(c0?c0.n+' no tiene acuerdo propio':'no encontré la contraparte')); return false; }
  let n=0;
  (paso.quitar||[]).forEach(Q=>{ const c=_v3Cp(paso.cp), l=_z2163Busca(c,Q); if(!l) return; _v3LinDel(c,c.act,l.id); n++; });
  (paso.cambiar||[]).forEach(Q=>{ const c=_v3Cp(paso.cp), l=_z2163Busca(c,Q), N=Q.nuevo||{}; if(!l) return;
    if(N.m!=null){ if(_z2132EsCop(l)) _v3LinSet(c,c.act,l.id,'cop',Math.round(+N.m)); else _v3LinSet(c,c.act,l.id,'m',_z213r2(+N.m)); }
    if(N.dest!=null) _v3LinSet(c,c.act,l.id,'c',N.dest);
    if(N.f) _v3LinSet(c,c.act,l.id,'f',N.f); n++; });
  if((paso.agregar||[]).length){ const p={tipo:'cuotas',nombre:paso.nombre,cp:paso.cp,lineas:(paso.agregar||[]).map(a=>({f:a.f,dest:a.dest,m:a.m,cop:a.cop}))}; if(_ztpCuotas(p)) n++; }
  const A=paso.abono; if(A&&+A.usd>0){ const c=_v3Cp(paso.cp);
    const ya=(ECA||[]).some(a=>a.cliente===c.n&&!a.via&&(_ecFecha(a.fecha)||0)>=_p14D(A.desde)&&(_ecFecha(a.fecha)||0)<=_p14D(A.hasta)&&Math.abs((+a.usd||0)-(+A.usd))<=0.02*(+A.usd));
    if(ya) _z2141Nota(paso,'el abono ya estaba registrado'); else if(z27Cobrar(c.id,{m:+A.usd,f:A.fecha,nota:A.nota||''})) n++; }
  return n>0; }
const _ztpUnoAntes2163=_ztpUno;
_ztpUno=async function(P,hecho){ const L=(P&&P.pasos)||[]; if(!L.some(p=>p.tipo==='ajustePlan')) return _ztpUnoAntes2163.apply(this,arguments);
  L.filter(p=>p.tipo==='ajustePlan').forEach(p=>{ _ztpAjustePlan(p); hecho.push(p.nombre); });
  return _ztpUnoAntes2163.call(this,Object.assign({},P,{pasos:L.filter(p=>p.tipo!=='ajustePlan')}),hecho); };
