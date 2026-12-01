/* ===================================================================
   v2.20 · Una cuota comprometida con una parte en pesos y otra en dólares
   Esteban (1-dic-2026): "pega las dos cuentas (la de dólares y pesos) y vuélvela una sola cuota comprometida,
   para que cuando registre ingresos de Solenium, se vayan a esa cuota".
   - Dos cuotas de un acuerdo de cobro con el mismo "grp" son una sola cuota comprometida. Cada parte sigue en su
     moneda, así que la Caja por moneda, el Control y la necesidad de efectivo no cambian.
   - Lo que entra del cliente va primero a esa cuota, antes que cualquier otra de la misma fecha. Un abono en pesos
     cubre primero la parte en pesos y lo que sobre, la de dólares; uno en dólares, al revés. Los abonos amarrados a
     una cuota (a.cuota) siguen yendo a esa cuota.
   - Planes la muestra en una sola fila, con los dos montos (cada uno se puede cambiar), el total en US$ y un solo
     estado. Cambiar la fecha o el concepto, Correr o Quitar cambia las dos partes.
   - Actualización preparada, paso "compromiso": {tipo:'compromiso', nombre, cp, f, dest, cop, grp}. Busca la cuota
     en dólares de esa fecha y concepto en el acuerdo activo, le agrega la parte en pesos y las marca con grp.
     No se repite.
   Estado: no agrega llaves ("grp" va dentro de la cuota guardada).
   =================================================================== */
function _z220Raws(c,vid){ if(!c||!vid||vid==='base'||(vid==='a'&&c.tipo==='Negociado')) return [];
  const p=c.p||_v2Plan(c.id), v=p&&(p.versiones||[]).find(x=>x.id===vid); return v?(v.lineas||[]):[]; }
function _z220Grp(c,vid){ const G={}; _z220Raws(c,vid).forEach(x=>{ if(x.grp) G[x.id]=x.grp; }); return G; }

/* cada cuota lleva su grp */
const _v3LinAntes220=_v3Lin;
_v3Lin=function(c,vid){ const L=_v3LinAntes220.apply(this,arguments);
  if(!c||!L||!L.length||!vid||vid==='base') return L;
  const G=_z220Grp(c,vid); if(Object.keys(G).length) L.forEach(l=>{ if(G[l.id]) l.grp=G[l.id]; });
  return L; };

/* ---- qué abono cubre qué cuota: la cuota comprometida primero, cada abono a su moneda primero ---- */
const _z2132CobroAntes220=_z2132Cobro;
_z2132Cobro=function(c){ const vacio={map:{},ab:0,desde:null,abonos:[],sobra:0,m:{},cov:{},de:{}};
  if(!c||c.dir!=='c'||!c.act||c.act==='base') return vacio;
  const G0=_z220Grp(c,c.act); if(!Object.keys(G0).length) return _z2132CobroAntes220.apply(this,arguments);
  const L=_v3LinAntes2132(c,c.act).filter(l=>!l.cump&&!l.sint&&l.m>0.005&&l.f).sort(_v3PorF); if(!L.length) return vacio;
  const v=_z293Ver(c); let desde=_p14Lun(_p14D(L[0].f));
  const fa=v&&v.fecha?_p14D(v.fecha):null; if(fa&&fa<desde) desde=fa;
  const d2=v&&v.desde?_p14D(v.desde):null; if(d2&&d2>desde) desde=d2;
  const abonos=(ECA||[]).filter(a=>a.cliente===c.n&&!a.via).filter(a=>{ const d=_ecFecha(a.fecha); return d&&d>=desde; });
  const Q=abonos.map((a,i)=>({a,i,d:_ecFecha(a.fecha),r:_z213r2(+a.usd||0),trm:_z2132TrmAb(a)})).sort((x,y)=>(x.d-y.d)||(x.i-y.i));
  const t=_z213Trm(), cov={}, de={}, porId={};
  L.forEach(l=>{ cov[l.id]={usd:0,cop:0}; de[l.id]=[]; porId[l.id]=l; });
  const falta=l=>_z2132EsCop(l)?Math.max(0,l.cop-cov[l.id].cop):Math.max(0,l.m-cov[l.id].usd);
  const lleno=l=>_z2132EsCop(l)?falta(l)<_Z2132TOL:falta(l)<0.005;
  const tomar=(l,q)=>{ if(q.r<=0.005||lleno(l)) return; const k=cov[l.id]; let u;
    if(_z2132EsCop(l)){ const disp=q.r*q.trm, fp=falta(l), tc=Math.min(fp,disp); u=tc>=disp-0.5?q.r:tc/q.trm; k.cop=fp-tc<_Z2132TOL?+l.cop:k.cop+tc; }
    else u=Math.min(falta(l),q.r);
    u=_z213r2(u); if(u<=0) return; k.usd=_z213r2(k.usd+u); q.r=_z213r2(q.r-u); de[l.id].push({id:q.a.id,usd:u}); };
  const grupo=(LL,q)=>{ const enPesos=+q.a.cop>0; LL.slice().sort((a,b)=>(_z2132EsCop(b)===enPesos?1:0)-(_z2132EsCop(a)===enPesos?1:0)).forEach(y=>tomar(y,q)); };
  /* un abono amarrado a una parte de la cuota comprometida queda amarrado a toda la cuota */
  Q.forEach(q=>{ const l=q.a.cuota&&porId[q.a.cuota]; if(!l) return; const g=G0[l.id]; if(g) grupo(L.filter(y=>G0[y.id]===g),q); else tomar(l,q); });
  const slots=[], visto={};
  L.forEach(l=>{ const g=G0[l.id]; if(!g){ slots.push({f:l.f,g:0,L:[l]}); return; } if(visto[g]) return; visto[g]=1;
    const LL=L.filter(y=>G0[y.id]===g); slots.push({f:LL.map(y=>y.f).sort()[0],g:1,L:LL}); });
  slots.sort((a,b)=>(a.f<b.f?-1:(a.f>b.f?1:0))||(b.g-a.g));
  slots.forEach(s=>{
    if(s.L.length===1){ const l=s.L[0]; for(const q of Q){ if(lleno(l)) break; tomar(l,q); } return; }
    for(const q of Q){ if(s.L.every(lleno)) break; if(q.r<=0.005) continue; grupo(s.L,q); } });
  const m={}, map={}; L.forEach(l=>{ const k=cov[l.id]; m[l.id]=_z2132EsCop(l)?_z213r2(k.usd+Math.max(0,l.cop-k.cop)/t):l.m; map[l.id]=k.usd; });
  return {map,ab:_z213r2(abonos.reduce((s,a)=>s+(+a.usd||0),0)),desde,abonos,sobra:_z213r2(Q.reduce((s,q)=>s+q.r,0)),m,cov,de}; };

/* ---- Planes: la cuota comprometida en una sola fila ---- */
function _z220Fila(c,LL,cls){ const cobro=c.dir==='c', cid=esc4(c.id), V=_z27Vista(c), E={}; V.L.forEach(x=>{ E[x.l.id]=x.e; });
  const cp=LL.find(l=>l.mon==='COP')||LL[0], us=LL.find(l=>l!==cp), g=esc4(cp.grp), id=esc4(cp.id);
  const es=LL.map(l=>E[l.id]||{pend:l.m,pag:0,past:false,w:null}), pend=es.reduce((a,e)=>a+(+e.pend||0),0), pag=es.reduce((a,e)=>a+(+e.pag||0),0), past=es.some(e=>e.past), w=es[0].w;
  const done=pend<=0.5, tag=done?_z26tag('ok',cobro?'Cobrada':'Pagada'):(past?_z26tag(pag>0.5?'warn':'crit',pag>0.5?'Parcial · incumplida':'Incumplida'):_z26tag(pag>0.5?'warn':'info',pag>0.5?'Parcial':(w===0?'Esta semana':'Programada')));
  const tot=LL.reduce((a,l)=>a+(+l.m||0),0);
  let tied=null; try{ tied=cobro?LL.find(l=>_z2131Abonos(c,l.id).length>0||_z2132Cubre(c,l.id).length>0)||null:null; }catch(e){}
  const parte=l=>{ const enP=l.mon==='COP'; return '<span class="z13-mon"><span class="z13-usd">'+(enP?'COP':'USD')+'</span><input class="z-in n z13-mo" type="text" data-h="m" data-id="'+esc4(l.id)+'" value="'+(enP?_z213Cop(l.cop):_z213Usd(l.m))+'" inputmode="decimal" aria-label="Parte en '+(enP?'pesos':'dólares')+'"></span>'; };
  return '<tr class="'+(cls||'')+(done?' done':'')+' z220" data-id="'+id+'" data-grp="'+g+'">'
    +'<td class="ck"></td>'
    +'<td><input class="z-in" type="date" data-h="f" data-id="'+id+'" data-grp="'+g+'" value="'+esc4(cp.f)+'" aria-label="Fecha"></td>'
    +'<td class="z13-c"><input class="z-in z13-con" type="text" data-h="c" data-id="'+id+'" data-grp="'+g+'" value="'+esc4(_z213Con(cp))+'" placeholder="Concepto" aria-label="Concepto">'
      +'<span class="z13-nota">Una sola cuota: lo que entra va primero aquí, cada moneda a su parte</span></td>'
    +'<td class="n"><div class="z220-m">'+LL.slice().sort((a,b)=>(a.mon==='COP'?0:1)-(b.mon==='COP'?0:1)).map(parte).join('')+'</div></td>'
    +'<td class="n"><b>'+_z26m(tot)+'</b>'+(cp.mon==='COP'?'<span class="z13-nota">TRM '+_z213Usd(cp.trm)+'</span>':'')+'</td>'
    +'<td class="z13-e">'+tag+(pag>0.5&&!done?'<span class="z13-nota">'+(cobro?'abonado ':'pagado ')+_z26m(pag)+'</span>':'')+'</td>'
    +'<td class="n"><span class="z-acc">'+(!done&&cobro?'<button type="button" class="z-btn sm" data-h="cob" data-id="'+id+'">Cobrado</button>':'')
      +(tied?'<button type="button" class="z-btn sm q" data-h="desm" data-id="'+esc4(tied.id)+'">Desmarcar</button>':'')
      +(!done?'<button type="button" class="z-btn sm q" data-h="correr" data-id="'+id+'" data-grp="'+g+'" title="Una semana más tarde">Correr</button>':'')
      +'<button type="button" class="z-btn sm q z13-x" data-h="del" data-id="'+id+'" data-grp="'+g+'" aria-label="Quitar la cuota comprometida">✕</button></span></td></tr>'; }
const _z213DetHTMLAntes220=_z213DetHTML;
_z213DetHTML=function(c,r){ let h=_z213DetHTMLAntes220.apply(this,arguments);
  try{ if(!c||!r||!r.V||!r.V.edit) return h; const L=_v3Lin(c,c.act), G={};
    L.forEach(l=>{ if(l.grp) (G[l.grp]=G[l.grp]||[]).push(l); });
    Object.keys(G).forEach(g=>{ const LL=G[g]; if(LL.length<2) return;
      const rx=id=>new RegExp('<tr class="([^"]*)" data-id="'+esc4(id).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'">[\\s\\S]*?</tr>');
      let primera=true;
      LL.slice().sort((a,b)=>h.search(rx(a.id))-h.search(rx(b.id))).forEach(l=>{ const m=rx(l.id).exec(h); if(!m) return;
        const cls=(m[1]||'').replace(/\bdone\b/,'').trim();
        h=h.replace(m[0],primera?_z220Fila(c,LL,cls):''); primera=false; }); }); }
  catch(e){ console.warn('v2.20 fila',e); }
  return h; };
function _z220DelGrupo(c,g){ return _v3Lin(c,c.act).filter(l=>l.grp===g); }
const _z213ClickAntes220=_z213Click;
_z213Click=function(e,v){ const t=e.target.closest('[data-h]'); const g=t&&t.dataset&&t.dataset.grp, h=t&&t.dataset.h;
  if(g&&(h==='correr'||h==='del')&&v.contains(t)){ const c=_z213C(); if(!c) return; const LL=_z220DelGrupo(c,g); if(!LL.length) return; const s=_z26Snap();
    if(h==='correr'){ let iso=null; LL.forEach(l=>{ iso=_z27Correr(c,l.id,7)||iso; }); return _z26Hecho('Cuota comprometida corrida al '+_z213Fd(iso),s); }
    LL.forEach(l=>_v3LinDel(c,c.act,l.id)); return _z26Hecho('Cuota comprometida quitada',s); }
  return _z213ClickAntes220.apply(this,arguments); };
const _z213ChangeAntes220=_z213Change;
_z213Change=function(e,v){ const t=e.target, g=t&&t.dataset&&t.dataset.grp, h=t&&t.dataset&&t.dataset.h;
  if(g&&(h==='f'||h==='c')&&v.contains(t)){ const c=_z213C(); if(!c) return; const LL=_z220DelGrupo(c,g); if(!LL.length) return;
    if(h==='f'){ if(!t.value||LL.every(l=>l.f===t.value)){ renderPlanes(); return; } const s=_z26Snap(); LL.forEach(l=>_v3LinSet(c,c.act,l.id,'f',t.value)); return _z26Hecho('Cuota comprometida movida al '+_z213Fd(t.value),s); }
    const val=t.value.trim(); if(LL.every(l=>_z213Con(l)===val)) return; const s=_z26Snap(); LL.forEach(l=>_v3LinSet(c,c.act,l.id,'c',val)); return _z26Hecho('Concepto cambiado',s); }
  return _z213ChangeAntes220.apply(this,arguments); };

/* ---- actualización preparada: paso "compromiso" ---- */
function _ztpCompromiso(paso){ const c=_v3Cp(paso.cp); if(!c||c.act==='base'){ _z2141Nota(paso,'no se armó: no encontré el acuerdo de '+((paso.cp||'').replace(/^(cobro|pago):/,''))); return false; }
  const R=_z220Raws(c,c.act), us=R.find(x=>x.fecha===paso.f&&(x.dest||'')===paso.dest&&!_z213EsCop(x));
  if(!us){ _z2141Nota(paso,'no se armó: no encontré la parte en dólares'); return false; }
  if(R.some(x=>x.grp===paso.grp&&_z213EsCop(x))){ us.grp=paso.grp; return false; }
  const cop=Math.round(+paso.cop||0); if(!(cop>0)) return false; let id=null;
  Z213.mudo++; try{ id=_v3LinAdd(c,c.act,paso.f,_z213r2(cop/_z213Trm()),paso.dest); if(id){ const x=_z213Raw(c,c.act,id); if(x){ x.mon='COP'; x.cop=cop; x.grp=paso.grp; } } } finally{ Z213.mudo--; }
  if(!id) return false; us.grp=paso.grp; return true; }
const _ztpUnoAntes220=_ztpUno;
_ztpUno=async function(P,hecho){ const L=(P&&P.pasos)||[]; if(!L.some(p=>p.tipo==='compromiso')) return _ztpUnoAntes220.apply(this,arguments);
  const otros=L.filter(p=>p.tipo!=='compromiso'), K=L.filter(p=>p.tipo==='compromiso'), llave=_ztpLlave(P);
  await _ztpUnoAntes220.call(this,Object.assign({},P,{pasos:otros}),hecho);
  K.forEach(p=>{ _ztpCompromiso(p); hecho.push(p.nombre); });
  CONFIG.cambios[llave]={f:new Date().toISOString(),titulo:P.titulo||'',pasos:hecho.slice()}; };
