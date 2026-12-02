/* ===================================================================
   v2.21 · Clientes y Proveedores abren en lo que entra o sale y cuándo; "A tu favor · por cruzar"
   Esteban (1-dic-2026): "cambia el orden de lo que veo cuando entro a mirar a mis clientes o proveedores, quiero que lo
   que salga en la vista inicialmente sea cuánto me va a entrar y cuándo y lo que llevan pagado, y lo mismo pero en
   sentido contrario para mis proveedores". Aprobó la muestra (1a). Y: "agrégame esta factura [una cotización de un proveedor local]
   para cobrársela y cruzar a Eaglerise. Déjalo pendiente por cruzar, en el momento que acepten pagar eso" (2a: con IVA).
   - Arriba, una tabla con todos (clientes en Me deben, acreedores en Debo): próximo cobro/pago, próximas 4 semanas,
     vencido y cobrado/pagado. Un clic escoge. Las listas de la izquierda quedan ocultas (la tabla las reemplaza).
   - El detalle abre en: indicadores, "Cuándo entra"/"Cuándo sale" (las mismas cuotas que el Control y la Caja, por
     semana, cada una en su moneda), "A tu favor" (proveedores) y "Lo que han pagado"/"Lo que les has pagado".
     Todo lo de antes (estado de cuenta, abonos, precios, facturas, regla) queda debajo, plegado, sin cambios.
   - A tu favor: lo que un proveedor te debe y se cruza contra lo que le pagas (PLANES.cruces). Mientras está "por
     cruzar" no toca la Caja. "Aceptaron" lo descuenta de las cuotas pendientes de su plan (la más vieja primero)
     como pago con medio "Cruce", a la TRM oficial de ese día si está en pesos. Un cruce no es plata que sale del
     banco: no cuenta como "Ya salió" en la Caja. Todo con Deshacer.
   - Actualización preparada, paso "aFavor": {tipo:'aFavor', nombre, id, cp, con, mon, monto, f, ref}. No se repite.
   Estado: no agrega llaves de primer nivel (PLANES.cruces va dentro de PLANES).
   =================================================================== */
var Z221={W:null,mas:{},err:'',errAcre:null};
const _Z221ACR={china:['pago:eagle','pago:nexus','pago:comp'],magnum:['pago:magnum'],tiba:['pago:tiba'],finkargo:['pago:otros'],fijos:['fijos']};
function _z221Cruces(){ if(!PLANES) return []; if(!Array.isArray(PLANES.cruces)) PLANES.cruces=[]; return PLANES.cruces; }
const _z221Hoy=()=>_p14Iso(TODAY);
const _z221L0=()=>_p14Iso(_v3L0());
const _z221Sem=i=>_p14Iso(addD(_v3L0(),7*i));
const _z221F=iso=>iso?_z216Dia(iso):'—';
const _z221Cop=v=>'COP '+_cop(Math.round(+v||0));
const _z221Usd=v=>'US$ '+_ec2(+v||0);
function _z221Dual(o,corto){ const a=[]; if(Math.abs(o.cop||0)>0.5) a.push(corto?'COP '+_copM(o.cop):_z221Cop(o.cop)); if(Math.abs(o.usd||0)>0.005) a.push(_z221Usd(o.usd)); return a.join(' + ')||'—'; }

/* ---- las cuotas de las próximas 12 semanas, las mismas del Control y la Caja ---- */
function _z221W(){ if(Z221.W) return Z221.W; const out=[], L0=_z221L0();
  for(let i=0;i<12;i++){ let D=null; try{ D=_z216Lineas(i); }catch(e){ console.warn('v2.21',e); continue; }
    (D.out||[]).forEach(o=>{ const r=_z221Fila(o,i,false,L0); if(r) out.push(r); });
    if(i===0) (D.atr||[]).forEach(o=>{ const r=_z221Fila(o,0,true,L0); if(r) out.push(r); }); }
  return Z221.W=out; }
function _z221Fila(o,i,atr,L0){ if(!o||o.ya||!o.key) return null; const m=+o.m||0; if(!(Math.abs(m)>0.005)) return null;
  const f=o.f||'', f2=f||_z221Sem(i);
  return {key:o.key,dir:o.dir,n:o.n||'',con:o.con||'',or:o.or||'',f,f2,mon:o.mon==='COP'?'COP':'USD',m,sem:i,atr:!!atr||(o.dir==='p'&&!!f&&f<L0)}; }
function _z221FacVence(key,con){ const acre=(key||'').replace(/^pago:/,''); if(acre!=='magnum'&&acre!=='tiba') return null;
  const x=/(?:^|Factura )([A-Z]*\d+)/.exec(con||''); const C=CXP&&CXP[acre]; if(!x||!C) return null;
  const f=(C.facturas||[]).find(y=>(''+y.id)===x[1]); return f&&f.vence?f.vence:null; }
function _z221Venc(r){ if(r.atr) return true; const v=_z221FacVence(r.key,r.con); return !!(v&&v<_z221Hoy()); }
function _z221Filas(keys){ const K=new Set(keys); return _z221W().filter(r=>K.has(r.key)); }
function _z221Suma(L){ const s={cop:0,usd:0}; L.forEach(r=>{ if(r.mon==='COP') s.cop+=r.m; else s.usd+=r.m; }); return s; }
function _z221Stats(L){ const L0=_z221L0(), fin=_p14Iso(addD(_v3L0(),27));
  const venc=L.filter(_z221Venc), fut=L.filter(r=>r.f2>=L0), s4=fut.filter(r=>r.f2<=fin);
  let prox=null; if(fut.length){ const f=fut.map(r=>r.f2).sort()[0]; prox=Object.assign({f},_z221Suma(fut.filter(r=>r.f2===f))); }
  return {venc:_z221Suma(venc),s4:_z221Suma(s4),prox,tot:_z221Suma(L),n:L.length}; }

/* ---- lo ya cobrado y lo ya pagado ---- */
function _z221Abonos(c){ return (ECA||[]).filter(a=>a.cliente===c&&!a.via&&(+a.usd||0)>0.005)
  .map(a=>{ const d=_ecFecha(a.fecha); return {f:d?_p14Iso(d):'',con:(a.nota||'Abono')+(a.cta==='ex'?' · Extras':(a.cta==='mg'?' · Minigranjas':'')),cop:+a.cop>0?+a.cop:null,usd:+a.usd||0}; })
  .sort((a,b)=>(b.f||'').localeCompare(a.f||'')); }
function _z221Pagos(acre){ const keys=_Z221ACR[acre]||[], M={}, out=[], multi=keys.length>1;
  keys.forEach(k=>{ const c=_v3Cp(k); if(!c) return; try{ _v3Vers(c).forEach(v=>{ if(v.id==='base') return; _v3Lin(c,v.id).forEach(l=>{ if(!M[l.id]) M[l.id]={c,l}; }); }); }catch(e){ console.warn('v2.21',e); } });
  const fac=new Set();
  if(acre==='magnum'||acre==='tiba') Object.keys(CXPMIO||{}).forEach(k=>{ if(k.indexOf(acre+':')!==0) return; const m=CXPMIO[k]; if(!m||!m.pagada||!m.pagadaF||!(+m.pagadaM>0)) return;
    const id=k.slice(acre.length+1); fac.add(id); const cop=m.pagadaMon==='COP';
    out.push({f:m.pagadaF,con:'Factura '+id,cop:cop?+m.pagadaM:null,usd:cop?null:+m.pagadaM}); });
  const G=(PLANES&&PLANES.reg)||{};
  Object.keys(G).forEach(id=>{ const x=M[id]; if(!x) return; const dest=(x.l.c||'');
    (G[id]||[]).forEach(r=>{ if(!r.f||!(+r.m>0.005)) return; if(fac.has(dest)&&r.medio!=='cruce') return;
      let cop=null; try{ if(_z2132EsCop(x.l)){ const t=+r.trm>1000?+r.trm:_z2132TrmDia(r.f); if(t) cop=Math.round(+r.m*t); } }catch(e){}
      const con=(multi?x.c.n+' · ':'')+((typeof _z213Con==='function'&&_z213Con(x.l))||dest||'Cuota')+' · '+_z27Med(r.medio||'banco');
      out.push({f:r.f,con,cop,usd:+r.m,cruce:r.medio==='cruce'}); }); });
  return out.sort((a,b)=>(b.f||'').localeCompare(a.f||'')); }
function _z221Ult30(L){ const d=_p14Iso(addD(TODAY,-30)), s={cop:0,usd:0}; L.filter(x=>x.f>=d&&!x.cruce).forEach(x=>{ if(x.cop!=null) s.cop+=x.cop; else s.usd+=x.usd||0; }); return s; }

/* ---- piezas de la vista ---- */
const _z221K=(l,v,sub,cls)=>'<div class="ec8-k"><div class="l">'+esc4(l)+'</div><div class="v '+(cls||'')+'">'+v+'</div><small>'+esc4(sub)+'</small></div>';
function _z221Estado(r){ if(_z221Venc(r)){ const v=_z221FacVence(r.key,r.con); return _z26tag('crit',v&&!r.atr?'Vencida '+_z216Dia(v):'Vencida'); }
  if(r.or==='Andrés') return _z26tag('info','Según Andrés · sin plan');
  if(r.sem===0) return _z26tag('warn','Esta semana');
  return _z26tag('idle','Programada'); }
function _z221Cal(L,multi){ if(!L.length) return '';
  const L0=_z221L0(), grp=r=>r.f2<L0?'v':'s'+r.sem, orden=r=>(r.f2<L0?'0':'1')+(r.f2<L0?r.f2:String(100+r.sem))+r.f2;
  const S=L.slice().sort((a,b)=>orden(a).localeCompare(orden(b))); let h='', g=null;
  S.forEach(r=>{ const k=grp(r); if(k!==g){ g=k; const s=_z221Suma(S.filter(x=>grp(x)===k));
      h+='<tr class="z221-wk"><td colspan="2">'+(k==='v'?'Vencido':(r.sem===0?'Esta semana':'Semana del '+_z216Dia(_z221Sem(r.sem))))+'</td><td class="r">'+(s.cop?_cop(Math.round(s.cop)):'')+'</td><td class="r">'+(s.usd?_ec2(s.usd):'')+'</td><td></td></tr>'; }
    h+='<tr><td>'+esc4(_z221F(r.f))+'</td><td>'+esc4((multi&&r.n?r.n+' · ':'')+r.con)+'</td><td class="r">'+(r.mon==='COP'?_cop(Math.round(r.m)):'')+'</td><td class="r">'+(r.mon==='COP'?'':_ec2(r.m))+'</td><td>'+_z221Estado(r)+'</td></tr>'; });
  const t=_z221Suma(L);
  return '<div class="ec8-wrap"><table class="z221-tab" data-cop="'+Math.round(t.cop)+'" data-usd="'+t.usd.toFixed(2)+'" data-n="'+L.length+'"><colgroup><col style="width:12%"><col><col style="width:17%"><col style="width:14%"><col style="width:17%"></colgroup>'
    +'<thead><tr><th>Fecha</th><th>Concepto</th><th class="r">COP</th><th class="r">US$</th><th>Estado</th></tr></thead><tbody>'+h+'</tbody></table></div>'; }
function _z221Hechos(L,vacio){ if(!L.length) return '<div class="ec8-vacio">'+esc4(vacio)+'</div>';
  return '<div class="ec8-wrap"><table class="z221-tab z221-hech" data-n="'+L.length+'"><colgroup><col style="width:12%"><col><col style="width:19%"><col style="width:15%"></colgroup><thead><tr><th>Fecha</th><th>Concepto</th><th class="r">COP</th><th class="r">US$</th></tr></thead><tbody>'
    +L.map(x=>'<tr><td>'+esc4(_z221F(x.f))+'</td><td>'+esc4(x.con)+'</td><td class="r">'+(x.cop!=null?_cop(Math.round(x.cop)):'')+'</td><td class="r">'+(x.usd!=null?_ec2(x.usd):'')+'</td></tr>').join('')+'</tbody></table></div>'; }
const _z221Sec=(t,sub,acc)=>'<div class="z221-sec"><h4>'+esc4(t)+'</h4>'+(sub?'<small>'+esc4(sub)+'</small>':'')+'<span class="z-sp"></span>'+(acc||'')+'</div>';
function _z221Plegar(cont,quedan,key,label){ if(!cont) return;
  const kids=[...cont.children].filter(x=>!quedan.includes(x)&&!x.classList.contains('z221-mas'));
  if(!kids.length) return; const d=document.createElement('details'); d.className='z221-mas'; d.dataset.k=key; if(Z221.mas[key]) d.open=true;
  d.innerHTML='<summary><span>'+esc4(label)+'</span><span class="z221-chev" aria-hidden="true"></span></summary>';
  kids.forEach(k=>d.appendChild(k)); cont.appendChild(d); d.addEventListener('toggle',()=>{ Z221.mas[key]=d.open; }); }

/* ---- Me deben ---- */
function _z221ClientesLista(){ const list=document.getElementById('clList'); if(!list) return [];
  return [...list.querySelectorAll('.cl-item.ec9-ci')].map(el=>{ const m=/selCli\('((?:[^'\\]|\\.)*)'/.exec(el.getAttribute('onclick')||''); return m?{c:m[1].replace(/\\'/g,"'"),el}:null; }).filter(Boolean); }
function _z221TablaCli(sel){ const me=document.getElementById('ecMeDeben'), grid=me&&me.querySelector('.cl-grid'); if(!grid) return;
  let t=document.getElementById('z221L'); if(!t){ t=document.createElement('div'); t.id='z221L'; me.insertBefore(t,grid); }
  const C=_z221ClientesLista(), libres=(typeof _z2171Libres==='function')?_z2171Libres().length:0;
  const filas=C.map(({c})=>{ const s=_z221Stats(_z221Filas(['cobro:'+c])); let T={}; try{ T=ecTotales(c)||{}; }catch(e){}
    const pct=T.valor>0.5?Math.round(T.abonado/T.valor*100):null;
    return '<tr class="z221-sel'+(c===sel&&!(typeof Z2171!=='undefined'&&Z2171.libres)?' on':'')+'" data-z221="cli" data-c="'+esc4(c)+'"><td><b>'+esc4(c)+'</b></td><td>'+(s.prox?esc4(_z221F(s.prox.f))+' · '+_z221Dual(s.prox,true):'<span class="z221-mut">Sin fecha</span>')+'</td>'
      +'<td class="r">'+_z221Dual(s.s4,true)+'</td><td class="r'+((s.venc.cop||s.venc.usd)?' mal':'')+'">'+_z221Dual(s.venc,true)+'</td>'
      +'<td class="r">'+(T.abonado!=null?_z221Usd(T.abonado)+(pct!=null?' <span class="z221-mut">'+pct+' %</span>':''):'—')+'</td></tr>'; }).join('');
  const lib=libres?'<tr class="z221-sel'+(typeof Z2171!=='undefined'&&Z2171.libres?' on':'')+'" data-z2171="abrir"><td><b>Libres por asignar</b></td><td colspan="4"><span class="z221-mut">'+libres+' equipo'+(libres===1?'':'s')+' sin cliente</span></td></tr>':'';
  t.innerHTML='<div class="ec8-wrap"><table class="z221-tab z221-lista"><colgroup><col style="width:24%"><col style="width:24%"><col style="width:19%"><col style="width:16%"><col style="width:17%"></colgroup>'
    +'<thead><tr><th>Cliente</th><th>Próximo cobro</th><th class="r">Próximas 4 semanas</th><th class="r">Vencido</th><th class="r">Cobrado</th></tr></thead><tbody>'+filas+lib+'</tbody></table></div>'; }
function _z221Cli(c){ Z221.W=null; const v=document.getElementById('v-clientes'); if(v) v.classList.add('z221');
  _z221TablaCli(c); const det=document.getElementById('clDetail'); if(!det||!c) return;
  if(typeof Z2171!=='undefined'&&Z2171.libres) return;
  const old=det.querySelector('#z221c'); if(old) old.remove();
  const L=_z221Filas(['cobro:'+c]), s=_z221Stats(L); let T={}; try{ T=ecTotales(c)||{}; }catch(e){}
  const pct=T.valor>0.5?Math.round(T.abonado/T.valor*100):null, A=_z221Abonos(c);
  let h='<div class="ma-kpis z221-k">'
    +_z221K('Próximo cobro',s.prox?_z221Dual(s.prox,true):'Sin fecha',s.prox?_z221F(s.prox.f):'sin cuota acordada')
    +_z221K('Próximas 4 semanas',_z221Dual(s.s4,true),_z221F(_z221L0())+' al '+_z221F(_p14Iso(addD(_v3L0(),27))))
    +_z221K('Vencido',_z221Dual(s.venc,true),(s.venc.cop||s.venc.usd)?'cuotas que debieron entrar':'nada vencido',(s.venc.cop||s.venc.usd)?'mal':'')
    +_z221K('Cobrado',T.abonado!=null?_z221Usd(T.abonado):'—',pct!=null?pct+' % de '+_z221Usd(T.valor):'sin estado de cuenta','ok')+'</div>';
  h+=_z221Sec('Cuándo entra',L.length?'Pendiente: '+_z221Dual(s.tot):'');
  h+=L.length?_z221Cal(L,false):'<div class="ec8-vacio">Saldo '+(T.saldo!=null?_z221Usd(T.saldo):'')+' sin cuotas con fecha: no cuenta en la Caja hasta que tenga plan. <button type="button" class="z-btn sm" data-z221="plan" data-c="'+esc4(c)+'">Armar plan de cobro</button></div>';
  h+=_z221Sec('Lo que han pagado',A.length?'Abonos al estado de cuenta · '+A.length+' en total':'','<button type="button" class="z-btn sm" data-z221="abono">Registrar abono</button>');
  h+=_z221Hechos(A.slice(0,6),'Sin abonos registrados.');
  const head=det.querySelector(':scope>.ec9-head'), b=document.createElement('div'); b.id='z221c'; b.className='z221'; b.innerHTML=h;
  if(head) head.insertAdjacentElement('afterend',b); else det.insertBefore(b,det.firstChild);
  _z221Plegar(det,[head,b,det.querySelector(':scope>#z217')].filter(Boolean),'cli:'+c,'Estado de cuenta completo, abonos y precios'+(T.n?' · '+T.n+' líneas':'')); }
const _selCliDataAntes221=selCliData;
selCliData=function(c){ const r=_selCliDataAntes221.apply(this,arguments); try{ _z221Cli(c); }catch(e){ console.warn('v2.21 cliente',e); } return r; };
const _renderClientesAntes221=renderClientes;
renderClientes=function(){ const r=_renderClientesAntes221.apply(this,arguments); try{ if(typeof Z2171!=='undefined'&&Z2171.libres){ Z221.W=null; _z221TablaCli(null); } }catch(e){ console.warn('v2.21',e); } return r; };

/* ---- Debo ---- */
const _Z221NOM={china:'China',magnum:'Magnum',tiba:'TIBA',finkargo:'Finkargo',fijos:'Fijos e impuestos'};
function _z221Acres(pp){ return [...pp.querySelectorAll('.p14-acr a.p14-ac')].map(a=>{ const m=/P14\.acre='([a-z]+)'/.exec(a.getAttribute('onclick')||''); if(!m) return null;
  const t=a.querySelector('.t'), tx=t?[...t.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim():'';
  return {a:m[1],n:_Z221NOM[m[1]]||tx||m[1]}; }).filter(Boolean); }
function _z221TablaProv(pp,acre){ let t=pp.querySelector(':scope>#z221PL'); if(!t){ t=document.createElement('div'); t.id='z221PL'; } pp.insertBefore(t,pp.firstChild);
  const filas=_z221Acres(pp).map(({a,n})=>{ const s=_z221Stats(_z221Filas(_Z221ACR[a]||[])), g=_z221Ult30(_z221Pagos(a));
    return '<tr class="z221-sel'+(a===acre?' on':'')+'" data-z221="acr" data-a="'+esc4(a)+'"><td><b>'+esc4(n)+'</b></td><td>'+(s.prox?esc4(_z221F(s.prox.f))+' · '+_z221Dual(s.prox,true):'<span class="z221-mut">Sin fecha</span>')+'</td>'
      +'<td class="r">'+_z221Dual(s.s4,true)+'</td><td class="r'+((s.venc.cop||s.venc.usd)?' mal':'')+'">'+_z221Dual(s.venc,true)+'</td><td class="r">'+_z221Dual(g,true)+'</td></tr>'; }).join('');
  t.innerHTML='<div class="ec8-wrap"><table class="z221-tab z221-lista"><colgroup><col style="width:22%"><col style="width:26%"><col style="width:19%"><col style="width:16%"><col style="width:17%"></colgroup>'
    +'<thead><tr><th>Proveedor</th><th>Próximo pago</th><th class="r">Próximas 4 semanas</th><th class="r">Vencido</th><th class="r">Pagado 30 días</th></tr></thead><tbody>'+filas+'</tbody></table></div>'; }
function _z221FavHTML(acre){ const keys=_Z221ACR[acre]; if(!keys||acre==='fijos') return ''; const cps=keys.map(k=>_v3Cp(k)).filter(Boolean); if(!cps.length) return '';
  const lim=_p14Iso(addD(TODAY,-60)), L=_z221Cruces().filter(x=>keys.includes(x.cp)&&(x.estado!=='cruzado'||!x.cruce||x.cruce.f>=lim));
  const nom=k=>{ const c=_v3Cp(k); return c?c.n:k; };
  const fila=x=>{ const pend=x.estado!=='cruzado', mon=x.mon==='USD'?_z221Usd(x.monto):_z221Cop(x.monto);
    const est=pend?_z26tag('info','Por cruzar · falta que acepten'):_z26tag('ok','Cruzado '+_z216Dia(x.cruce.f)+' · '+_z221Usd(x.cruce.usd)+(x.cruce.trm?' · TRM '+_ec2(x.cruce.trm):''));
    const acc=pend?'<button type="button" class="z-btn sm" data-z221="acept" data-id="'+esc4(x.id)+'">Aceptaron</button><button type="button" class="z-btn q sm" data-z221="quitar" data-id="'+esc4(x.id)+'">Quitar</button>'
      :'<button type="button" class="z-btn q sm" data-z221="deshacer" data-id="'+esc4(x.id)+'">Deshacer cruce</button>';
    return '<tr data-fav="'+esc4(x.id)+'"><td>'+esc4(_z221F(x.f))+'</td><td>'+esc4((cps.length>1?nom(x.cp)+' · ':'')+x.con)+(x.ref?'<div class="z221-mut">'+esc4(x.ref)+'</div>':'')+'</td><td class="r">'+mon+'</td><td>'+est+'</td><td class="z221-acc">'+acc+'</td></tr>'; };
  const sel=cps.length>1?'<select class="z-in" id="z221fp" aria-label="Proveedor">'+cps.map(c=>'<option value="'+esc4(c.id)+'">'+esc4(c.n)+'</option>').join('')+'</select>':'';
  const form='<div class="z221-form">'+sel+'<input class="z-in" id="z221fc" placeholder="Concepto · factura que les cobras" aria-label="Concepto"><input class="z-in n" id="z221fm" placeholder="Monto" inputmode="decimal" aria-label="Monto">'
    +'<select class="z-in" id="z221fmon" aria-label="Moneda"><option>COP</option><option value="USD">US$</option></select><input class="z-in" type="date" id="z221ff" value="'+_z221Hoy()+'" aria-label="Fecha de la factura">'
    +'<button type="button" class="z-btn sm" data-z221="add">Agregar a tu favor</button></div>';
  const err=Z221.err&&Z221.errAcre===acre?'<div class="z221-err" role="alert">'+esc4(Z221.err)+'</div>':'';
  return _z221Sec('A tu favor','No cuenta en la Caja hasta que acepten')+err
    +(L.length?'<div class="ec8-wrap"><table class="z221-tab z221-fav" data-n="'+L.length+'"><colgroup><col style="width:11%"><col><col style="width:16%"><col style="width:26%"><col style="width:21%"></colgroup><thead><tr><th>Fecha</th><th>Concepto</th><th class="r">Monto</th><th>Estado</th><th></th></tr></thead><tbody>'+L.map(fila).join('')+'</tbody></table></div>':'')+form; }
function _z221Prov(){ Z221.W=null; const vp=document.getElementById('v-porpagar'), pp=vp&&vp.querySelector('.p14-pp'); if(!pp) return;
  vp.classList.add('z221'); const acre=P14.acre; _z221TablaProv(pp,acre);
  const panel=pp.querySelector('.p14-panel'); const keys=_Z221ACR[acre]; if(!panel||!keys) return;
  const old=panel.querySelector('#z221p'); if(old) old.remove();
  const L=_z221Filas(keys), s=_z221Stats(L), P=_z221Pagos(acre), g=_z221Ult30(P), multi=keys.length>1;
  const nom=(_z221Acres(pp).find(x=>x.a===acre)||{}).n||acre;
  const carga=(acre==='magnum'||acre==='tiba')&&document.getElementById('cxpFile-'+acre)?'<button type="button" class="z-btn sm" data-z221="cargar" data-a="'+acre+'">Cargar estado de cuenta</button>':'';
  let h='<div class="p14-card"><div class="z221-tit"><h3>'+esc4(nom)+'</h3><span class="z-sp"></span>'+carga+'</div><div class="ma-kpis z221-k">'
    +_z221K('Próximo pago',s.prox?_z221Dual(s.prox,true):'Sin fecha',s.prox?_z221F(s.prox.f):'nada programado')
    +_z221K('Próximas 4 semanas',_z221Dual(s.s4,true),_z221F(_z221L0())+' al '+_z221F(_p14Iso(addD(_v3L0(),27))))
    +_z221K('Vencido',_z221Dual(s.venc,true),(s.venc.cop||s.venc.usd)?'facturas o giros ya vencidos':'nada vencido',(s.venc.cop||s.venc.usd)?'mal':'')
    +_z221K('Pagado',_z221Dual(g,true),P.length?'últimos 30 días':'sin pagos registrados','ok')+'</div>';
  h+=_z221Sec('Cuándo sale',L.length?'Pendiente: '+_z221Dual(s.tot):'');
  h+=L.length?_z221Cal(L,multi):'<div class="ec8-vacio">Nada programado en las próximas 12 semanas.</div>';
  h+=_z221FavHTML(acre);
  h+=_z221Sec('Lo que les has pagado',P.length?'Pagos registrados · '+P.length+' en total':'');
  h+=_z221Hechos(P.slice(0,8),'Sin pagos registrados en la herramienta.')+'</div>';
  const b=document.createElement('div'); b.id='z221p'; b.className='z221'; b.innerHTML=h; panel.insertBefore(b,panel.firstChild);
  _z221Plegar(panel,[b],'acr:'+acre,acre==='china'?'Pedidos, giros y plan de pagos':(acre==='fijos'?'Fijos e impuestos: detalle':(acre==='finkargo'?'Crédito y cuotas: detalle':'Estado de cuenta, facturas y cómo le pagas'))); }
const _renderPorPagarAntes221=renderPorPagar;
renderPorPagar=function(){ const r=_renderPorPagarAntes221.apply(this,arguments); try{ _z221Prov(); }catch(e){ console.warn('v2.21 proveedores',e); } return r; };

/* ---- A tu favor: agregar, aceptar (cruzar), deshacer, quitar ---- */
function _z221Err(acre,t){ Z221.err=t; Z221.errAcre=acre; renderPorPagar(); }
function _z221Snap(){ return JSON.stringify(PLANES); }
function _z221Volver(s){ return ()=>{ PLANES=JSON.parse(s); try{ ZA.cache=null; }catch(e){} guardar4(); try{ renderPorPagar(); }catch(e){} }; }
function _z221Listo(msg,s){ Z221.err=''; _z27HechoFn(msg,_z221Volver(s)); try{ if(ECLADO==='debo') renderPorPagar(); }catch(e){ console.warn(e); } }
function z221Agregar(o){ const c=_v3Cp(o.cp); if(!c) return null; const m=+o.monto; if(!(m>0)) return null;
  const x={id:o.id||('fav'+Date.now().toString(36)),cp:c.id,con:(o.con||'').trim(),mon:o.mon==='USD'?'USD':'COP',monto:o.mon==='USD'?_z213r2(m):Math.round(m),f:o.f||_z221Hoy(),ref:o.ref||'',estado:'pendiente',creado:_z221Hoy()};
  if(!x.con) return null; _z221Cruces().push(x); return x; }
function z221Cruzar(id){ const x=_z221Cruces().find(y=>y.id===id); if(!x) return {err:'No encontré ese registro.'}; if(x.estado==='cruzado') return {err:'Ya estaba cruzado.'};
  const c=_v3Cp(x.cp); if(!c) return {err:'No encontré al proveedor.'};
  if(c.act==='base') return {err:c.n+' no tiene plan de pagos propio: el cruce se descuenta de un giro de su plan. Arma el plan y vuelve a dar Aceptaron.'};
  const f=_z221Hoy(), trm=x.mon==='COP'?(_z2132TrmDia(f)||_p14Trm()):null, usd=x.mon==='COP'?_z213r2(x.monto/trm):_z213r2(x.monto);
  const V=_z27Vista(c).L.filter(y=>(+y.e.pend||0)>0.005&&y.l.f).sort((a,b)=>a.l.f.localeCompare(b.l.f)), disp=_z213r2(V.reduce((s,y)=>s+(+y.e.pend||0),0));
  if(disp+0.005<usd) return {err:'El cruce ('+_z221Usd(usd)+') es mayor que lo pendiente en el plan de '+c.n+' ('+_z221Usd(disp)+').'};
  let rest=usd; const apl=[];
  for(const y of V){ if(rest<=0.005) break; const m=_z213r2(Math.min(rest,+y.e.pend)); if(!(m>0.005)) continue;
    if(z27Pagar(c.id,y.l.id,{m,f,medio:'cruce',ref:'Cruce · '+x.con})){ const G=_z27Reg(), L=G[y.l.id]||[], r=L[L.length-1]||{}; apl.push({lin:y.l.id,ts:r.ts,m}); rest=_z213r2(rest-m); } }
  if(!apl.length) return {err:'No pude registrar el cruce en el plan de '+c.n+'.'};
  x.estado='cruzado'; x.cruce={f,trm:trm?Math.round(trm*100)/100:null,usd,apl}; return {ok:true,usd,trm,c}; }
function z221Descruzar(id){ const x=_z221Cruces().find(y=>y.id===id); if(!x||x.estado!=='cruzado') return false;
  ((x.cruce&&x.cruce.apl)||[]).forEach(a=>{ const L=_z27Reg()[a.lin]||[], k=L.findIndex(r=>r.ts===a.ts&&r.medio==='cruce'); if(k>=0) z27Quitar(a.lin,k); });
  x.estado='pendiente'; delete x.cruce; return true; }
document.addEventListener('click',e=>{ const t=e.target&&e.target.closest&&e.target.closest('[data-z221]'); if(!t) return; const a=t.dataset.z221;
  try{
    if(a==='cli'){ const c=t.dataset.c, it=_z221ClientesLista().find(x=>x.c===c); selCli(c,it?it.el:null); return; }
    if(a==='acr'){ Z221.err=''; P14.acre=t.dataset.a; renderPorPagar(); return; }
    if(a==='abono'){ const d=document.querySelector('#clDetail details.z221-mas'); if(d){ d.open=true; Z221.mas[d.dataset.k]=true; } const f=document.querySelector('#clDetail .ec8-abono'); if(f){ f.scrollIntoView({block:'center'}); const i=f.querySelector('input,select'); if(i) i.focus(); } return; }
    if(a==='plan'){ const cp=_v3Cp('cobro:'+t.dataset.c); if(cp) z26Abrir(cp.id); return; }
    if(a==='cargar'){ const i=document.getElementById('cxpFile-'+t.dataset.a); if(i) i.click(); return; }
    const acre=P14.acre;
    if(a==='add'){ const g=id=>{ const n=document.getElementById(id); return n?n.value:''; }; const keys=_Z221ACR[acre]||[];
      const cp=g('z221fp')||keys.find(k=>_v3Cp(k)), con=g('z221fc').trim(), m=_z27Num(g('z221fm')), mon=g('z221fmon')==='USD'?'USD':'COP', f=g('z221ff');
      if(!con) return void _z221Err(acre,'Escribe el concepto: qué les cobras.'); if(!(m>0)) return void _z221Err(acre,'Escribe el monto.'); if(!f) return void _z221Err(acre,'Escribe la fecha de la factura.');
      const s=_z221Snap(), x=z221Agregar({cp,con,monto:m,mon,f}); if(!x) return void _z221Err(acre,'No pude agregarlo.');
      return void _z221Listo('A tu favor: '+con+' · '+(mon==='USD'?_z221Usd(m):_z221Cop(m))+' · por cruzar',s); }
    const id=t.dataset.id;
    if(a==='acept'){ const s=_z221Snap(), r=z221Cruzar(id); if(r.err){ PLANES=JSON.parse(s); return void _z221Err(acre,r.err); }
      const x=_z221Cruces().find(y=>y.id===id);
      return void _z221Listo('Cruzado con '+r.c.n+': '+_z221Usd(r.usd)+(r.trm?' (COP '+_cop(x.monto)+' a la TRM '+_ec2(r.trm)+')':'')+' descontado de su plan',s); }
    if(a==='deshacer'){ const s=_z221Snap(); if(z221Descruzar(id)) _z221Listo('Cruce deshecho: vuelve a "por cruzar"',s); return; }
    if(a==='quitar'){ const s=_z221Snap(), L=_z221Cruces(), k=L.findIndex(y=>y.id===id); if(k<0) return; const x=L[k]; L.splice(k,1);
      return void _z221Listo('Quitado de "A tu favor": '+x.con,s); }
  }catch(err){ console.warn('v2.21',err); } });
document.addEventListener('input',e=>{ const t=e.target; if(t&&/^z221f/.test(t.id||'')&&Z221.err){ Z221.err=''; const n=document.querySelector('#z221p .z221-err'); if(n) n.remove(); } });

/* ---- un cruce no es plata que sale del banco: fuera de "Ya salió" ---- */
function _z221SinCruce(fn){ return function(){ const G=PLANES&&PLANES.reg; if(!G) return fn.apply(this,arguments);
  const F={}; let hay=false; Object.keys(G).forEach(k=>{ const L=(G[k]||[]).filter(r=>r.medio!=='cruce'); if(L.length!==(G[k]||[]).length) hay=true; if(L.length) F[k]=L; });
  if(!hay) return fn.apply(this,arguments); PLANES.reg=F; try{ return fn.apply(this,arguments); } finally { PLANES.reg=G; } }; }
_z291Flujo=_z221SinCruce(_z291Flujo);
_z215Reales=_z221SinCruce(_z215Reales);

/* ---- actualización preparada: paso "aFavor" ---- */
function _ztpAFavor(paso){ if(_z221Cruces().some(x=>x.id===paso.id)){ _z2141Nota(paso,'ya estaba'); return false; }
  const x=z221Agregar({id:paso.id,cp:paso.cp,con:paso.con,monto:paso.monto,mon:paso.mon,f:paso.f,ref:paso.ref});
  if(!x){ _z2141Nota(paso,'no se agregó: revisa proveedor, concepto y monto'); return false; } return true; }
const _ztpUnoAntes221=_ztpUno;
_ztpUno=async function(P,hecho){ const L=(P&&P.pasos)||[]; if(!L.some(p=>p.tipo==='aFavor')) return _ztpUnoAntes221.apply(this,arguments);
  L.filter(p=>p.tipo==='aFavor').forEach(p=>{ _ztpAFavor(p); hecho.push(p.nombre); });
  return _ztpUnoAntes221.call(this,Object.assign({},P,{pasos:L.filter(p=>p.tipo!=='aFavor')}),hecho); };
