/* ===================================================================
   v2.14.1 · Actualización preparada: agregar cuotas a un acuerdo y reprogramar una línea del estado de cuenta
   Esteban (19-nov-2026) pidió dejar listo, al desplegar, el plan de pago de los shelters y del inversor de Enexa.
   Pasos nuevos de ZT_PENDIENTE (los dos se pueden repetir sin duplicar nada):
   - {tipo:'cuotas', nombre, cp, lineas:[{f, dest, m | cop}], renombrar?}
       agrega cuotas al acuerdo vigente de esa contraparte, igual que la fila de agregar de Planes (con su nota y,
       si viene "cop", en pesos). Una cuota con la misma fecha y concepto ya está: no se repite. Si la contraparte no
       tiene acuerdo propio (automático), no hace nada y el nombre del paso lo dice. "renombrar" cambia el nombre
       del acuerdo vigente.
   - {tipo:'ecxCuotas', nombre, cliente, pedido, esperado:{valor}, standby:false, cuotas:[{concepto,monto,vence}]}
       reprograma una línea de "otros productos" del estado de cuenta: deja las cuotas que ya tienen abonos y
       cambia las que no tienen nada abonado por las nuevas; con standby:false la vuelve al estado de cuenta.
       Si el valor no es el esperado o una cuota que se cambiaría tiene abonos, no la toca y el nombre lo dice.
   Estado: no agrega llaves.
   =================================================================== */
function _z2141Nota(paso,t){ if(paso&&!/\(no se /.test(paso.nombre||'')) paso.nombre=(paso.nombre||'Paso')+' ('+t+')'; }
function _ztpCuotas(paso){ const c=_v3Cp(paso.cp);
  if(!c){ _z2141Nota(paso,'no se agregó: no encontré a '+(paso.cp||'').replace(/^(cobro|pago):/,'')); return false; }
  if(c.act==='base'){ _z2141Nota(paso,'no se agregó: '+c.n+' no tiene acuerdo propio'); return false; }
  const pc=_z213EnPC(c,c.act), su=_z213SoloUsd(c); let n=0;
  (paso.lineas||[]).forEach(L=>{ const f=L.f, d=_p14D(f), dest=pc?'':(L.dest||''), cop=L.cop!=null&&!su?Math.round(+L.cop):null;
    const usd=cop?_z213r2(cop/_z213Trm()):_z213r2(+L.m||0); if(!d||!(usd>0)) return;
    if(_v3Lin(c,c.act).some(l=>l.f===f&&(l.c||'')===dest&&(pc?Math.abs(l.m-usd)<0.005:true))) return;
    let id=null; Z213.mudo++;
    try{ id=_v3LinAdd(c,c.act,f,usd,dest); if(cop&&id){ const x=_z213Raw(c,c.act,id); if(x){ x.mon='COP'; x.cop=cop; } } } finally{ Z213.mudo--; }
    if(id){ _z213Log(c,{v:c.act,id,n:dest,k:'add',a:{f,m:usd,cop}}); n++; } });
  if(paso.renombrar){ const p=_v2Plan(c.id), v=p&&(p.versiones||[]).find(x=>x.id===c.act); if(v) v.nombre=paso.renombrar; }
  return n>0; }
function _ztpEcxCuotas(paso){ const x=(ECX||[]).find(o=>o.cliente===paso.cliente&&(o.pedido||'')===paso.pedido);
  if(!x){ _z2141Nota(paso,'no se cambió: no encontré '+paso.pedido+' de '+paso.cliente); return false; }
  const E=paso.esperado||{};
  if(E.valor!=null&&Math.abs((+x.valor||0)-E.valor)>0.5){ _z2141Nota(paso,'no se cambió: su valor ya no es '+fmtUSDs(E.valor)); return false; }
  const Q=Array.isArray(x.cuotas)?x.cuotas:[], nueva=(paso.cuotas||[]).map(q=>({concepto:q.concepto||'',monto:_z27r2(q.monto),vence:q.vence||'',abonado:0}));
  /* las cuotas con abonos quedan donde están (los abonos las señalan por su posición); las demás se cambian */
  let k=Q.length; while(k>0&&!((+Q[k-1].abonado||0)>0.005)) k--;
  if(Q.slice(0,k).some(q=>!((+q.abonado||0)>=(+q.monto||0)-0.005))){ _z2141Nota(paso,'no se cambió: tiene una cuota con abonos que no está completa'); return false; }
  const ya=Q.slice(k), igual=ya.length===nueva.length&&ya.every((q,i)=>q.vence===nueva[i].vence&&Math.abs((+q.monto||0)-nueva[i].monto)<0.005);
  if(!igual) x.cuotas=Q.slice(0,k).concat(nueva);
  if(paso.standby===false&&x.standby) delete x.standby;
  return !igual; }
_ztpUno=async function(P,hecho){
  for(const paso of (P.pasos||[])){
    if(paso.tipo==='json'){ PKPREV=Object.assign(pkLeer(paso.obj),{archivo:paso.nombre}); pkAplicar(); hecho.push(paso.nombre); }
    else if(paso.tipo==='abono'){ _ztpAbono(paso); hecho.push(paso.nombre); }
    else if(paso.tipo==='reaplicar'){ _ztpReaplicar(paso); hecho.push(paso.nombre); }
    else if(paso.tipo==='cuotaCop'){ _ztpCuotaCop(paso); hecho.push(paso.nombre); }
    else if(paso.tipo==='cuotas'){ _ztpCuotas(paso); hecho.push(paso.nombre); }
    else if(paso.tipo==='ecxCuotas'){ _ztpEcxCuotas(paso); hecho.push(paso.nombre); }
    else if(paso.tipo==='excel'){
      const files=(paso.archivos||[]).map(a=>new File([_ztpB64(a.b64)],a.nombre,{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
      WIZ.loaded=false; WIZ.work=null; WIZ.err=null; await v2CargarArchivos({files});
      await _ztpEsperar(()=>WIZ&&(WIZ.err||(WIZ.loaded&&WIZ.work&&WIZ.work.length)),90000);
      if(WIZ.err) throw new Error(WIZ.err);
      wizGo(2); wizGo(3); wizGo(4); wizApprove(); await new Promise(r=>setTimeout(r,700)); hecho.push(paso.nombre); }
  }
  CONFIG.cambios[_ztpLlave(P)]={f:new Date().toISOString(),titulo:P.titulo||'',pasos:hecho.slice()}; };
