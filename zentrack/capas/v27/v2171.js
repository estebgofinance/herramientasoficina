/* ===================================================================
   v2.17.1 · Libres por asignar y reasignar shelters desde una actualización preparada
   Esteban (24-nov-2026): los shelters de Enexa son La Jagua de Ibirico y Sobrante Fonseca (de CFM 2-2, ya en zona franca)
   y el de China es Catedral (pedido 18). "Esos shelter [17A, 17B y 17C] quedan libres. Abre un estado de cuenta que sea
   sin cliente, que sea de LIBRES POR ASIGNAR, para también llevar ese control."
   - Cuentas › "Libres por asignar": los equipos sin cliente (cliente "Por asignar"), con su estado, ETD y costo China, y
     un selector para asignarlos a un cliente (pcCli, la misma decisión manual de Precios: ninguna carga la pisa).
   - Pasos nuevos de la actualización preparada:
     · {tipo:'asignar', pedidos:[{k, cliente, precio?, proyecto?}]}: cliente a mano (MIO.cli) y precio (historial de Precios).
     · {tipo:'ecpCuotas', k, cuotas:[{concepto,monto,vence}]}: cuotas de un pedido en su estado de cuenta, si no tiene nada abonado.
     · {tipo:'ecpLimpiar', k}: quita las cuotas de un pedido que quedó sin nada abonado (después de pasar su abono a otro).
     · {tipo:'abonoLineas', cliente, cp, fecha, cop, trm, usd, nota, cuota:{f,dest}, aplicar:[{k,i,monto}]}: un abono repartido a
       líneas puntuales y amarrado a su cuota del plan (como "Cobrado"); no se repite (mismo cliente, fecha y valor).
     · {tipo:'credito', cliente, fecha, usd, nota, cta}: un abono que no es plata (como el capital de Finkargo), a lo más vencido.
     · "ecLinea" acepta id fijo y cuotas.
     Orden: asignar y ecpCuotas primero; luego lo demás (ecLinea, ajustePlan, reaplicar…); al final abonoLineas, credito y ecpLimpiar.
     Lo que había antes queda guardado en CONFIG.cambios['v2171:…'] para poder volver atrás.
   Estado: no agrega llaves.
   =================================================================== */
var Z2171={libres:false};
function _z2171Eq(k){ return (EQ||[]).find(e=>kOf(e)===k)||null; }
function _z2171Antes(clave,obj){ CONFIG.cambios=CONFIG.cambios||{}; const k='v2171:'+clave; if(!CONFIG.cambios[k]) CONFIG.cambios[k]=JSON.parse(JSON.stringify(obj==null?null:obj)); }
function _ztpAsignar(paso){ let n=0;
  (paso.pedidos||[]).forEach(q=>{ const e=_z2171Eq(q.k); if(!e){ _z2141Nota(paso,'no encontré '+q.k); return; }
    _z2171Antes('eq:'+q.k,{cliente:e.cliente,precio:precioVenta(e),proj:e.proj});
    if(q.cliente&&e.cliente!==q.cliente){ _pcAsignar(e,q.cliente); n++; }
    if(q.proyecto&&e.proj!==q.proyecto){ e.proj=q.proyecto; if(typeof mioNombre==='function') mioNombre(q.k,q.proyecto); n++; }
    if(q.precio!=null&&_prPoner(e,+q.precio,paso.nombre||'Actualización preparada')) n++;
    if(q.cliente&&q.cliente!=='Por asignar'&&typeof prEstado==='function'&&prEstado(e)==='standby'&&typeof prStandby==='function') prStandby(e,false); });
  if(n&&typeof _pcRecalcOrdenes==='function') _pcRecalcOrdenes(); return n>0; }
function _ztpEcpCuotas(paso){ const r=_ecReg(paso.k); if(!r) return false;
  const ya=(r.cuotas||[]).some(q=>(+q.abonado||0)>0.005)||(+r.abonado||0)>0.005;
  if(ya){ _z2141Nota(paso,'ya tenía abonos: no la toqué'); return false; }
  _z2171Antes('ecp:'+paso.k,r); r.cuotas=(paso.cuotas||[]).map(q=>({concepto:q.concepto||'',monto:_r2(+q.monto||0),vence:q.vence||'',abonado:0})); return true; }
function _ztpEcpLimpiar(paso){ const r=ECP[paso.k]; if(!r||!(r.cuotas||[]).length) return false;
  if(r.cuotas.some(q=>(+q.abonado||0)>0.005)){ _z2141Nota(paso,'todavía tiene abonos: no la toqué'); return false; }
  _z2171Antes('ecp:'+paso.k,r); delete r.cuotas; return true; }
function _ztpAbonoLineas(paso){ const cli=paso.cliente, usd=_r2(+paso.usd||((+paso.cop||0)/(+paso.trm||1)));
  if((ECA||[]).some(a=>a.cliente===cli&&a.fecha===paso.fecha&&Math.abs((+a.usd||0)-usd)<0.01)){ _z2141Nota(paso,'el abono ya estaba registrado'); return false; }
  const A=(paso.aplicar||[]).filter(p=>{ const r=_ecReg(p.k); return r&&(p.i<0||(r.cuotas&&r.cuotas[p.i])); });
  if(A.length!==(paso.aplicar||[]).length){ _z2141Nota(paso,'no encontré alguna línea: no lo registré'); return false; }
  const a={id:'eca'+((typeof _gidNuevo==='function')?_gidNuevo().replace(/^sp/,''):Date.now().toString(36)),cliente:cli,fecha:paso.fecha,usd,
    cop:paso.cop||null,trm:paso.trm||null,nota:paso.nota||'',aplicado:[]};
  let resto=usd; A.forEach(p=>{ const m=_r2(Math.min(+p.monto,resto)); if(m<=0) return; _ecSumar(p.k,+p.i,m); a.aplicado.push({k:p.k,i:+p.i,monto:m}); resto=_r2(resto-m); });
  if(resto>0.005&&a.aplicado.length){ const u=a.aplicado[a.aplicado.length-1]; _ecSumar(u.k,u.i,resto); u.monto=_r2(u.monto+resto); }
  const c=paso.cp?_v3Cp(paso.cp):null, Q=paso.cuota;
  if(c&&Q&&c.act!=='base'){ const l=_v3Lin(c,c.act).find(y=>y.f===Q.f&&(y.c||'')===Q.dest); if(l) a.cuota=l.id; }
  ECA.push(a); return true; }
function _ztpCredito(paso){ const cli=paso.cliente, usd=_r2(+paso.usd||0); if(!cli||!(usd>0)) return false;
  if((ECA||[]).some(a=>a.cliente===cli&&a.via==='credito'&&(a.nota||'')===(paso.nota||''))){ _z2141Nota(paso,'el crédito ya estaba'); return false; }
  const a={id:'eca'+((typeof _gidNuevo==='function')?_gidNuevo().replace(/^sp/,''):Date.now().toString(36)),cliente:cli,fecha:paso.fecha||_p14Iso(TODAY),usd,
    cop:null,trm:null,nota:paso.nota||'',via:'credito'}; if(paso.cta==='mg'||paso.cta==='ex') a.cta=paso.cta;
  ecAbonoAplicar(cli,a,null); ECA.push(a); return true; }
/* "ecLinea" con id fijo y cuotas */
const _ztpEcLineaAntes2171=_ztpEcLinea;
_ztpEcLinea=function(paso){ if(paso.id&&(ECX||[]).some(x=>x.id===paso.id)){ _z2141Nota(paso,'ya estaba'); return false; }
  const n0=(ECX||[]).length, r=_ztpEcLineaAntes2171.apply(this,arguments); if(!r||ECX.length<=n0) return r;
  const x=ECX[ECX.length-1]; if(paso.id&&/^ecx/.test(paso.id)) x.id=paso.id;
  if((paso.cuotas||[]).length){ x.cuotas=paso.cuotas.map(q=>({concepto:q.concepto||'',monto:_r2(+q.monto||0),vence:q.vence||'',abonado:0}));
    if(!(+paso.valor>0)) x.valor=_r2(x.cuotas.reduce((s,q)=>s+q.monto,0)); }
  return r; };
const _ztpUnoAntes2171=_ztpUno;
_ztpUno=async function(P,hecho){ const L=(P&&P.pasos)||[], PRE=['asignar','ecpCuotas'], POST=['abonoLineas','credito','ecpLimpiar'], T=PRE.concat(POST);
  if(!L.some(p=>T.includes(p.tipo))) return _ztpUnoAntes2171.apply(this,arguments);
  const F={asignar:_ztpAsignar,ecpCuotas:_ztpEcpCuotas,abonoLineas:_ztpAbonoLineas,credito:_ztpCredito,ecpLimpiar:_ztpEcpLimpiar};
  L.filter(p=>PRE.includes(p.tipo)).forEach(p=>{ F[p.tipo](p); hecho.push(p.nombre); });
  const r=await _ztpUnoAntes2171.call(this,Object.assign({},P,{pasos:L.filter(p=>!T.includes(p.tipo))}),hecho);
  L.filter(p=>POST.includes(p.tipo)).forEach(p=>{ F[p.tipo](p); hecho.push(p.nombre); });
  return r; };

/* ---- Cuentas › Libres por asignar ---- */
const _Z2171ST={prod:'En producción',shipping:'Embarcado',shipped:'Llegó',arrived:'Llegó'};
function _z2171Libres(){ return (EQ||[]).filter(e=>e.cliente==='Por asignar'); }
function _z2171HTML(){ const L=_z2171Libres().slice().sort((a,b)=>(''+(a.derrame||a.ordenId)).localeCompare(''+(b.derrame||b.ordenId),undefined,{numeric:true}));
  const cs=_ecClientes().filter(c=>c!=='Por asignar'), costo=e=>{ try{ return _r2(_pcCosto(e)); }catch(err){ return 0; } }, tot=L.reduce((s,e)=>s+costo(e),0);
  const fila=e=>'<tr><td><b>'+esc4(e.derrame||e.ordenId||'')+'</b><small>'+esc4(e.mfg==='Eaglerise'?'Shelter':(e.mfg==='Singsun'?'Tracker':(e.tipo||'')))+'</small></td>'
    +'<td>'+esc4(e.proj||'')+'</td><td>'+esc4(_Z2171ST[e.st]||e.st||'')+'</td><td>'+(e.etd?_ecFmtD(new Date(e.etd)):'<span style="color:var(--ink3)">Pendiente</span>')+'</td>'
    +'<td class="r">'+_ec2(costo(e))+'</td>'
    +'<td><select class="ec8-in" data-z2171="asig" data-k="'+esc4(kOf(e))+'"><option value="">Asignar a…</option>'+cs.map(c=>'<option>'+esc4(c)+'</option>').join('')+'</select></td></tr>';
  return '<div class="ec9-head"><div><div class="ec8-name">Libres por asignar</div><div class="ec8-meta">Equipos sin cliente · corte '+_ecFmtD(TODAY)+' · USD</div></div></div>'
    +'<div class="ec9-hero"><div class="ec9-main"><div class="l">Equipos libres</div><div class="v">'+L.length+'</div><small>sin cliente asignado</small></div>'
    +'<div class="ec8-k"><div class="l">Costo China</div><div class="v">'+_ec2(tot)+'</div><small>de los '+L.length+' equipos</small></div></div>'
    +(L.length?'<div class="ec8-wrap"><table class="ec8"><thead><tr><th>Pedido</th><th>Proyecto</th><th>Estado</th><th>ETD</th><th class="r">Costo China</th><th>Cliente</th></tr></thead><tbody>'+L.map(fila).join('')+'</tbody></table></div>'
      :'<div class="ec8-vacio">Ningún equipo libre: todos tienen cliente.</div>')
    +'<div class="ec8-pie">Al asignar un equipo a un cliente pasa a su estado de cuenta con el precio que le pongas en Precios. Ninguna carga cambia lo que asignes aquí.</div>'; }
const _renderClientesAntes2171=renderClientes;
renderClientes=function(){ const r=_renderClientesAntes2171.apply(this,arguments);
  try{ const list=document.getElementById('clList'), det=document.getElementById('clDetail'); if(!list) return r;
    const n=_z2171Libres().length; list.querySelectorAll('.cl-item.pend').forEach(x=>{ if(/Por asignar/.test(x.textContent)) x.remove(); });
    list.querySelectorAll('.z2171-it').forEach(x=>x.remove());
    if(n){ const d=document.createElement('div'); d.className='cl-item z2171-it'+(Z2171.libres?' on':''); d.setAttribute('data-z2171','abrir');
      d.innerHTML='<div class="ec9-cit"><div class="cn">Libres por asignar</div><b>'+n+'</b></div><div class="cm"><span class="ec9-mut">equipo'+(n===1?'':'s')+' sin cliente</span></div>';
      const deb=list.querySelector('.v2-cl .v2-acr'); const ult=[...list.querySelectorAll('.cl-item.ec9-ci')].pop();
      if(ult&&ult.parentNode) ult.parentNode.insertBefore(d,ult.nextSibling); else if(deb) list.insertBefore(d,deb.closest('.v2-cl')); else list.appendChild(d); }
    else Z2171.libres=false;
    if(Z2171.libres&&det){ list.querySelectorAll('.cl-item.on').forEach(x=>{ if(!x.classList.contains('z2171-it')) x.classList.remove('on'); }); det.innerHTML=_z2171HTML(); } }catch(e){ console.warn('v2.17.1 libres',e); }
  return r; };
const _selCliAntes2171=selCli;
selCli=function(){ Z2171.libres=false; return _selCliAntes2171.apply(this,arguments); };
document.addEventListener('click',e=>{ const t=e.target&&e.target.closest&&e.target.closest('[data-z2171="abrir"]'); if(!t) return; Z2171.libres=true; renderClientes(); });
document.addEventListener('change',e=>{ const t=e.target; if(!t||t.dataset.z2171!=='asig'||!t.value) return; const k=t.dataset.k, v=t.value;
  if(typeof pcCli==='function') pcCli(k,v); try{ toast(k.split('|').pop()+' asignado a '+v); }catch(err){} renderClientes(); });
