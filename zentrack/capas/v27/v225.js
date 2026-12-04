/* ===================================================================
   v2.25 · Electrónica: una cuenta de proveedores de electrónica con su propia pestaña (HCC, RIKA y OTT)
   Esteban (4-dic-2026): "modifica el estado de cuenta de HCC, quiero que ese se vuelva el estado de cuenta de
   electronica, para que ahi manejemos HCC, RIKA y OTT". Aprobó la muestra y respondió 1a, 2 y 3:
   1a. OTT factura en euros: va en dólares a la tasa del día, con los euros a la vista. Al pagar se registran los
       euros y los dólares que salieron.
   2.  OTT: la PO se envió el 2-dic y no está confirmada; se programa el total para la segunda semana de enero.
   3.  RIKA: el 60 % la semana del 7-dic y el 40 % de 21 a 25 días después.
   - Un proveedor de los datos (PLANES.provs, v2.24) con "tab" tiene pestaña propia en Proveedores (no va dentro de
     China) y "subs" (los proveedores de esa cuenta) y "ordenes" (lo que se compró). Cada cuota dice de qué proveedor es
     (sub) y de qué orden (ord). En la Caja sigue en la parte de dólares, en una sola fila.
   - Una cuota en euros guarda los euros (eur). Vale en dólares: lo ya pagado (los dólares que salieron) + los euros que
     faltan × la tasa euro-dólar de hoy (BCE, frankfurter.dev; si el navegador no puede, el servidor). Las tasas viven en
     CONFIG.eurusd y se traen solas una vez al día, solo si hay cuotas en euros. Sin tasa, la de cuando se cargó.
   - Pagar una cuota en euros pide la fecha, los euros y los dólares que salieron (propone euros × tasa de esa fecha).
   - Excel: en el de trabajo (v2.14) una cuota en euros no cambia de monto en dólares (avisa). En el de planes viejo (v2.9)
     una cuota sin fecha ("por confirmar", v2.24) no va en el Excel: al subirlo ya no se toma como quitada.
   - Actualización preparada, paso "provTab": vuelve pestaña a un proveedor (o renombra uno: el plan, sus pagos y lo
     marcado se mueven con él) y le pone proveedores y órdenes. El paso "cuotas" ahora también lleva sub, ord y eur.
   Estado: no agrega llaves de primer nivel (CONFIG.eurusd; PLANES.provs gana tab, subs y ordenes; las cuotas, eur).
   =================================================================== */
var Z225={pide:'',vivo:null};
const _Z225FIJ={china:1,magnum:1,tiba:1,finkargo:1,fijos:1};
const _Z225URL='https://api.frankfurter.dev/v1/';
function _z225Tabs(){ const P=_z224Provs(); return Object.keys(P).filter(k=>P[k]&&P[k].tab); }
function _z225EsTab(k){ const P=_z224Provs()[k]; return !!(P&&P.tab); }

/* ---- la pestaña: fuera de China, con su propia lista en Proveedores ---- */
const _z224SyncAntes225=_z224Sync;
_z224Sync=function(){ _z224SyncAntes225.apply(this,arguments); const P=_z224Provs(), A=_Z221ACR.china;
  Object.keys(P).forEach(k=>{ if(!(P[k]&&P[k].tab)) return; const i=A.indexOf('pago:'+k); if(i>=0) A.splice(i,1); _Z221ACR[k]=['pago:'+k]; _Z221NOM[k]=P[k].n||k; });
  Object.keys(_Z221ACR).forEach(k=>{ if(_Z225FIJ[k]||(P[k]&&P[k].tab)) return; delete _Z221ACR[k]; delete _Z221NOM[k]; }); };

/* ---- tasa euro-dólar: la de esa fecha o la anterior más cercana ---- */
function _z225Tasas(){ if(!CONFIG.eurusd||typeof CONFIG.eurusd!=='object'||Array.isArray(CONFIG.eurusd)) CONFIG.eurusd={}; return CONFIG.eurusd; }
function _z225Tasa(iso){ const T=_z225Tasas(), hoy=_p14Iso(TODAY), d=(!iso||iso>hoy)?hoy:iso; let b=null;
  Object.keys(T).forEach(k=>{ if(k<=d&&(!b||k>b)) b=k; }); return b?{v:+T[b],fecha:b}:null; }
/* la de la cuota: la del BCE o, sin ella, la de cuando se cargó */
function _z225Fx(x,iso){ const t=_z225Tasa(iso); if(t&&t.v>0.5&&t.v<3) return t;
  const f=+(x&&x.fx0)||((x&&+x.monto>0&&+x.eur>0)?x.monto/x.eur:0); return f?{v:f,fecha:'',ref:true}:null; }
function _z225FxTxt(x,iso,eur){ const t=_z225Fx(x,iso); if(!t) return 'Sin tasa euro-dólar';
  const u=eur>0?' · € '+_ec2(eur)+' ≈ US$ '+_ec2(eur*t.v):'';
  return '1 € = US$ '+t.v.toFixed(4)+(t.ref?' (la de cuando se cargó)':(t.fecha&&t.fecha!==iso?' (BCE del '+_p14F(_p14D(t.fecha))+')':' (BCE)'))+u; }
function _z225HayEur(){ return ((PLANES&&PLANES.planes)||[]).some(p=>(p.versiones||[]).some(v=>(v.lineas||[]).some(l=>+l.eur>0))); }
function _z225Llenar(o){ const R=o&&o.rates; if(!R||typeof R!=='object') return 0; const T=_z225Tasas(); let n=0;
  Object.keys(R).forEach(d=>{ const v=Math.round(+((R[d]||{}).USD)*1e4)/1e4; if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||!(v>0.5&&v<3)) return; if(+T[d]!==v){ T[d]=v; n++; } });
  const K=Object.keys(T).sort(); if(K.length>220) K.slice(0,K.length-220).forEach(k=>{ delete T[k]; }); return n; }
function _z225Navegador(desde){ if(typeof fetch!=='function') return Promise.reject(new Error('sin conexión'));
  const ctl=typeof AbortController==='function'?new AbortController():null, to=setTimeout(()=>{ if(ctl) ctl.abort(); },8000);
  return fetch(_Z225URL+desde+'..?base=EUR&symbols=USD',ctl?{signal:ctl.signal}:{}).then(r=>r.json())
    .then(o=>{ clearTimeout(to); if(!o||!o.rates||!Object.keys(o.rates).length) throw new Error('vacío'); return o; },e=>{ clearTimeout(to); throw e; }); }
function _z225Servidor(desde){ return new Promise((res,rej)=>{ try{
    if(!(typeof google!=='undefined'&&google.script&&google.script.run)) return rej(new Error('sin servidor'));
    const r=google.script.run.withSuccessHandler(t=>{ try{ res(JSON.parse(t||'{}')); }catch(e){ rej(e); } }).withFailureHandler(e=>rej(e));
    if(typeof r.tasaEurUsd!=='function') return rej(new Error('el servidor no tiene tasaEurUsd')); r.tasaEurUsd(desde); }catch(e){ rej(e); } }); }
/* una vez por día y solo si hay cuotas en euros */
function _z225Traer(forzar){ const hoy=_p14Iso(TODAY);
  if(!_z225HayEur()) return Promise.resolve(0); if(!forzar&&Z225.pide===hoy) return Promise.resolve(0); if(Z225.vivo) return Z225.vivo;
  const K=Object.keys(_z225Tasas()).sort(), ult=K[K.length-1], lim=_p14Iso(addD(TODAY,-120));
  const desde=ult&&ult>lim?_p14Iso(addD(_p14D(ult),-7)):lim;
  Z225.vivo=_z225Navegador(desde).catch(()=>_z225Servidor(desde)).then(o=>{ Z225.pide=hoy; const n=_z225Llenar(o);
      if(n){ try{ guardar4(); }catch(e){} try{ if(!(typeof _zdOcupado==='function'&&_zdOcupado())) _neRepintar(); }catch(e){} } return n; })
    .catch(e=>{ console.warn('v2.25 tasa euro',e); return 0; }).finally(()=>{ Z225.vivo=null; });
  return Z225.vivo; }
const _neTrmTraerAntes225=_neTrmTraer;
_neTrmTraer=function(){ const p=_neTrmTraerAntes225.apply(this,arguments); setTimeout(()=>{ _z225Traer(); },600); return p; };

/* ---- cada cuota de un proveedor de los datos: de qué proveedor y orden; en euros, lo que vale hoy ---- */
function _z225SubDe(con,S){ const k=(''+(con||'')).split(' · ')[0].trim(); if(!k) return ''; if(S[k]) return k;
  return Object.keys(S).find(s=>s.toUpperCase()===k.toUpperCase())||''; }
function _z225EurPag(id,fxF){ let e=0, u=0; (_z27Reg()[id]||[]).forEach(r=>{ const m=+r.m||0; u+=m; if(+r.eur>0) e+=+r.eur; else { const t=fxF(r.f); if(t) e+=m/t; } }); return {e,u}; }
const _v3LinAntes225=_v3Lin;
_v3Lin=function(c,vid){ const L=_v3LinAntes225.apply(this,arguments);
  if(!c||c.dir!=='p'||!vid||vid==='base'||vid==='a'||!L||!L.length) return L;
  const P=_z224Provs()[c.prov]; if(!P) return L;
  try{ const p=c.p||_v2Plan(c.id), v=p&&(p.versiones||[]).find(x=>x.id===vid), M={}, S=P.subs||{}; ((v&&v.lineas)||[]).forEach(x=>{ M[x.id]=x; });
    const hoy=_p14Iso(TODAY);
    L.forEach(l=>{ const x=M[l.id]; if(!x) return; const sub=x.sub||_z225SubDe(l.c,S); if(sub) l.sub=sub; if(x.ord) l.ord=x.ord;
      if(!(+x.eur>0)) return; const eur=_z27r2(x.eur), R=_z225EurPag(l.id,f=>{ const t=_z225Fx(x,f); return t&&t.v; }), t=_z225Fx(x,hoy), rest=Math.max(0,eur-R.e);
      l.eur=eur; l.eurPag=_z27r2(R.e); l.eurRest=rest<0.01?0:_z27r2(rest); l.fx=t?t.v:0; l.fxF=t?t.fecha:''; l.fxRef=!!(t&&t.ref);
      if(t) l.m=_z27r2(R.u+l.eurRest*t.v); }); }catch(e){ console.warn('v2.25 cuota',e); }
  return L; };

/* ---- pagar una cuota en euros: euros y dólares que salieron ---- */
const _z27PagarAntes225=z27Pagar;
z27Pagar=function(cpId,id,o){ const c=_v3Cp(cpId); let l=null;
  try{ l=c&&c.dir==='p'&&c.act&&c.act!=='base'&&_z224Provs()[c.prov]?_v3Lin(c,c.act).find(x=>x.id===id):null; }catch(e){}
  if(!(l&&+l.eur>0)) return _z27PagarAntes225.apply(this,arguments);
  o=Object.assign({},o||{}); const f=o.f||_p14Iso(TODAY), raw=_z213Raw(c,c.act,id)||{}, t=_z225Fx(raw,f), fx=t?t.v:(+l.fx||0);
  let eur=o.eur!=null&&+o.eur>0?+o.eur:null, m=o.m!=null&&+o.m>0?+o.m:null;
  if(eur==null){ const pend=Math.max(0,l.m-(+_v3Real()[id]||0)); eur=(m==null||Math.abs(m-pend)<0.011)?l.eurRest:(fx?m/fx:0); }
  eur=Math.min(eur,l.eurRest); if(!(eur>0.005)) return false;
  if(m==null) m=_z27r2(eur*fx); if(!(m>0.005)) return false;
  const r=_z27PagarAntes225.call(this,cpId,id,Object.assign(o,{f,m}));
  if(r){ const G=_z27Reg()[id], x=G&&G[G.length-1]; if(x){ x.eur=_z27r2(eur); x.fx=Math.round(x.m/eur*1e6)/1e6; } }
  return r; };
const _z27RegHTMLAntes225=_z27RegHTML;
_z27RegHTML=function(c,l,e){ if(!(c&&c.dir==='p'&&l&&+l.eur>0)) return _z27RegHTMLAntes225.apply(this,arguments);
  const hoy=_p14Iso(TODAY), raw=_z213Raw(c,c.act,l.id)||{}, t=_z225Fx(raw,hoy), eur=+l.eurRest||0;
  return '<div class="z-reg" data-cp="'+esc4(c.id)+'" data-id="'+esc4(l.id)+'" data-z225="eur">'
    +'<label>Fecha<input class="z-in" type="date" data-yr="f" value="'+hoy+'"></label>'
    +'<label>Euros<input class="z-in n" data-yr="eur" value="'+_z213Usd(eur)+'" inputmode="decimal"></label>'
    +'<label>Dólares que salieron<input class="z-in n" data-yr="m" value="'+_z213Usd(_z27r2(eur*(t?t.v:0)))+'" inputmode="decimal"></label>'
    +'<label>Referencia<input class="z-in" style="width:120px" data-yr="ref" placeholder="opcional"></label>'
    +'<span class="z-mut3" data-yr="fxT" style="align-self:center">'+esc4(_z225FxTxt(raw,hoy,0))+'</span>'
    +'<div class="z-reg-b"><span class="z-mut3">Pagado por</span>'+_Z27MED.map(([k,tt])=>'<button type="button" class="z-btn sm pri" data-y="pgOk" data-cp="'+esc4(c.id)+'" data-med="'+k+'">'+tt+'</button>').join('')
    +'<button type="button" class="z-btn sm q" data-y="pgX">Cancelar</button></div></div>'; };
document.addEventListener('click',e=>{ const t=e.target&&e.target.closest&&e.target.closest('[data-y="pgOk"]'); if(!t) return;
  const b=t.closest('.z-reg[data-z225="eur"]'); if(!b) return; e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
  const c=_v3Cp(b.dataset.cp), id=b.dataset.id; if(!c) return; const v=k=>{ const n=b.querySelector('[data-yr="'+k+'"]'); return n?n.value:''; };
  const l=_v3Lin(c,c.act).find(x=>x.id===id); if(!l) return;
  const eur=_z27r2(_z27Num(v('eur'))), m=_z27r2(_z27Num(v('m'))), f=v('f')||_p14Iso(TODAY);
  if(!(eur>0)) return void z26Aviso('Escribe los euros que pagaste');
  if(eur>(+l.eurRest||0)+0.01) return void z26Aviso('Son más euros de los que faltan: € '+_ec2(l.eurRest));
  if(!(m>0)) return void z26Aviso('Escribe los dólares que salieron');
  const s=_z26Snap(); if(!z27Pagar(c.id,id,{f,m,eur:Math.min(eur,+l.eurRest||0),medio:t.dataset.med,ref:v('ref').trim()})) return;
  Z27.pg=null; const resta=_z27r2((+l.eurRest||0)-eur);
  _z26Hecho('Pago registrado: € '+_ec2(eur)+' · US$ '+_ec2(m)+' · '+_z27Med(t.dataset.med)+(resta>0.01?' · faltan € '+_ec2(resta):' · cuota pagada'),s); },true);
/* los dólares siguen a los euros y a la fecha (si no los escribiste tú) */
function _z225Vivo(b,tocoM){ const c=_v3Cp(b.dataset.cp); if(!c) return; const raw=_z213Raw(c,c.act,b.dataset.id)||{};
  const f=b.querySelector('[data-yr="f"]'), e=b.querySelector('[data-yr="eur"]'), m=b.querySelector('[data-yr="m"]'), s=b.querySelector('[data-yr="fxT"]');
  const iso=(f&&f.value)||_p14Iso(TODAY), eur=_z27Num(e&&e.value)||0, t=_z225Fx(raw,iso);
  if(tocoM) b.dataset.z225m='1'; else if(m&&t&&b.dataset.z225m!=='1') m.value=_z213Usd(_z27r2(eur*t.v));
  const usd=_z27Num(m&&m.value)||0; if(s) s.textContent=_z225FxTxt(raw,iso,0)+(eur>0&&usd>0&&b.dataset.z225m==='1'?' · pagaste a '+(usd/eur).toFixed(4):''); }
document.addEventListener('input',e=>{ const t=e.target, b=t&&t.closest&&t.closest('.z-reg[data-z225="eur"]'); if(b&&t.dataset) _z225Vivo(b,t.dataset.yr==='m'); });
document.addEventListener('change',e=>{ const t=e.target, b=t&&t.closest&&t.closest('.z-reg[data-z225="eur"]'); if(b&&t.dataset&&t.dataset.yr==='f') _z225Vivo(b,false); });

/* ---- Planes: una cuota en euros se edita en euros; los dólares a la tasa de hoy ---- */
function _z225Planes(){ const det=document.getElementById('z13Det'); if(!det) return; const c=_v3Cp(Z213.cp);
  if(!c||c.dir!=='p'||!_z224Provs()[c.prov]||c.act==='base') return;
  _v3Lin(c,c.act).filter(l=>+l.eur>0).forEach(l=>{ const tr=det.querySelector('tr[data-id="'+CSS.escape(l.id)+'"]'); if(!tr) return; const td=tr.children;
    if(td[3]) td[3].innerHTML='<span class="z13-mon"><span class="z13-usd">EUR</span><input class="z-in n z13-mo" type="text" data-z225="eur" data-id="'+esc4(l.id)+'" value="'+_z213Usd(l.eur)+'" inputmode="decimal" aria-label="Monto en euros"></span>';
    if(td[4]) td[4].insertAdjacentHTML('beforeend','<span class="z13-nota">1 € = US$ '+(+l.fx||0).toFixed(4)+(l.fxRef?' (de cuando se cargó)':'')+'</span>');
    if(td[5]&&l.eurPag>0.005&&l.eurRest>0.005) td[5].insertAdjacentHTML('beforeend','<span class="z13-nota">faltan € '+_ec2(l.eurRest)+'</span>'); }); }
const _renderPlanesAntes225=renderPlanes;
renderPlanes=function(){ const r=_renderPlanesAntes225.apply(this,arguments); try{ _z225Planes(); }catch(e){ console.warn('v2.25 planes',e); } return r; };
document.addEventListener('change',e=>{ const t=e.target; if(!t||!t.matches||!t.matches('#z13Det input[data-z225="eur"]')) return;
  const c=_v3Cp(Z213.cp); if(!c) return; const x=_z213Raw(c,c.act,t.dataset.id); if(!x) return;
  const v=_z27r2(_z27Num(t.value)), de=_z27r2(x.eur); if(!(v>0)){ renderPlanes(); return; } if(Math.abs(v-de)<0.005) return;
  const s=_z26Snap(); x.eur=v; const fx=_z225Fx(x,_p14Iso(TODAY)); if(fx) x.monto=_z27r2(v*fx.v);
  _z213Log(c,{v:c.act,id:x.id,n:x.dest||'',k:'eur',de,a:v}); _z26Hecho('Euros: € '+_ec2(de)+' → € '+_ec2(v),s); });
const _z213TxtAntes225=_z213Txt;
_z213Txt=function(e){ if(e&&e.k==='eur') return '€ '+_ec2(+e.de||0)+' → € '+_ec2(+e.a||0); return _z213TxtAntes225.apply(this,arguments); };

/* ---- Proveedores: la pestaña ---- */
const _p14AcreAntes225=_p14Acre;
_p14Acre=function(){ let h=_p14AcreAntes225.apply(this,arguments);
  try{ _z224Sync(); const P=_z224Provs();
    const cards=_z225Tabs().map(k=>{ const c=_v3Cp('pago:'+k); if(!c) return ''; const V=_z27Vista(c), prox=V.L.filter(x=>x.e.pend>0.5&&x.l.f).sort((a,b)=>_v3PorF(a.l,b.l))[0];
      return '<a href="#" class="p14-ac'+(P14.acre===k?' on':'')+'" onclick="P14.acre=\''+k+'\';renderPorPagar();return false"><div class="t"><b>'+esc4(P[k].n||k)+'</b><b>US$ '+fmtUSDs(V.pend)+'</b></div>'
        +'<div class="s"><span>'+(prox?'próximo '+_p14F(_p14D(prox.l.f))+' · '+fmtUSDs(prox.e.pend):'nada programado')+'</span><span class="mut">'+esc4(Object.keys(P[k].subs||{}).join(' · '))+'</span></div></a>'; }).join('');
    if(!cards) return h; const i=h.indexOf('<a href="#" class="p14-ac'+(P14.acre==='magnum'?' on':'')+'" onclick="P14.acre=\'magnum\'');
    return i>=0?h.slice(0,i)+cards+h.slice(i):h+cards; }catch(e){ console.warn('v2.25 pestaña',e); return h; } };
const _p14PanelCxpAntes225=_p14PanelCxp;
_p14PanelCxp=function(acre){ if(_z225EsTab(acre)) return ''; return _p14PanelCxpAntes225.apply(this,arguments); };
const _renderPorPagarAntes225=renderPorPagar;
renderPorPagar=function(){ try{ _z224Sync(); if(P14.acre&&!_Z225FIJ[P14.acre]&&!_Z221ACR[P14.acre]) P14.acre='china'; }catch(e){}
  const r=_renderPorPagarAntes225.apply(this,arguments); try{ if(_z225EsTab(P14.acre)) _z225Panel(P14.acre); }catch(e){ console.warn('v2.25 proveedores',e); } return r; };

/* el panel: total y cada proveedor, cuándo sale (con lo que no tiene fecha) y las órdenes */
function _z225Ords(k,L){ const P=_z224Provs()[k]||{}, O=Array.isArray(P.ordenes)?P.ordenes:[];
  return O.map(o=>{ const Ls=L.filter(x=>x.l.ord&&x.l.ord===o.ord), eur=o.mon==='EUR';
    const pag=Ls.reduce((a,x)=>a+(eur?(+x.l.eurPag||0):(+x.e.pag||0)),0);
    return Object.assign({},o,{pag,falta:Math.max(0,(+o.total||0)-pag)}); }); }
function _z225Monto(mon,v){ return mon==='EUR'?'€ '+_ec2(v):'US$ '+_ec2(v); }
function _z225Panel(k){ const box=document.getElementById('z221p'), c=_v3Cp('pago:'+k); if(!box||!c) return;
  const P=_z224Provs()[k]||{}, S=P.subs||{}, V=_z27Vista(c), O=_z225Ords(k,V.L), subs=Object.keys(S);
  const tit=box.querySelector('.z221-tit h3'); if(tit&&subs.length) tit.insertAdjacentHTML('afterend','<span class="z221-mut" style="align-self:center;margin-left:10px">'+esc4(subs.join(' · '))+'</span>');
  /* total y cada proveedor */
  const pag=V.L.reduce((a,x)=>a+(+x.e.pag||0),0);
  let kp=_z221K(P.n+' · total','US$ '+_ec2(V.tot),pag>0.5?'pagado US$ '+_ec2(pag):'pagado 0');
  subs.forEach(s=>{ const os=O.filter(o=>o.sub===s), mon=os.length&&os.every(o=>o.mon==='EUR')?'EUR':'USD', tot=os.reduce((a,o)=>a+(+o.total||0),0);
    const Le=V.L.filter(x=>x.l.sub===s&&+x.l.eur>0), fx=Le.length?+Le[0].l.fx:0;
    const lab=s+(os.length===1?' · '+(os[0].ord||''):(os.length?' · '+os.length+' órdenes':''));
    const sub=mon==='EUR'&&fx?'≈ US$ '+_ec2(tot*fx)+' · 1 € = '+fx.toFixed(4):[S[s].pais,S[s].term].filter(Boolean).join(' · ');
    kp+=_z221K(lab,os.length?(mon==='EUR'?'€ ':'')+_ec2(tot):'—',sub); });
  const kd=box.querySelector('.ma-kpis.z221-k'); if(kd){ kd.classList.add('z225-k'); kd.innerHTML=kp; }
  /* cuándo sale: proveedor aparte, solo US$, y lo que no tiene fecha */
  const filas=_z221Filas(['pago:'+k]), porC={}; V.L.forEach(x=>{ porC[(x.l.c||'')+'|'+(x.l.f||'')]=x.l; });
  const sinF=V.L.filter(x=>!x.l.f&&x.e.pend>0.5);
  const cal=box.querySelector('table.z221-tab:not(.z221-fav):not(.z221-hech)'), wrap=cal?cal.closest('.ec8-wrap'):null, vac=box.querySelector('.z221-sec + .ec8-vacio');
  const html=_z225Cal(filas,sinF,porC,S); if(wrap) wrap.outerHTML=html; else if(vac&&html) vac.outerHTML=html;
  /* las órdenes, debajo de cuándo sale */
  if(O.length){ const fav=[...box.querySelectorAll('.z221-sec')].find(x=>/A tu favor/.test(x.textContent)), h=_z221Sec('Órdenes','lo que se compró y cuánto falta')+_z225OrdHTML(O);
    if(fav) fav.insertAdjacentHTML('beforebegin',h); else box.querySelector('.p14-card').insertAdjacentHTML('beforeend',h); } }
function _z225Prov(con,S){ const sub=_z225SubDe(con,S); return {sub,txt:sub?(''+con).slice((''+con).indexOf(' · ')+3):con}; }
function _z225Cal(L,sinF,porC,S){ if(!L.length&&!sinF.length) return '';
  const L0=_z221L0(), grp=r=>r.f2<L0?'v':'s'+r.sem, orden=r=>(r.f2<L0?'0':'1')+(r.f2<L0?r.f2:String(100+r.sem))+r.f2;
  const R=L.slice().sort((a,b)=>orden(a).localeCompare(orden(b))); let h='', g=null, tot=0;
  const nota=l=>l&&+l.eur>0?'<div class="z221-mut">€ '+_ec2(l.eurRest!=null?l.eurRest:l.eur)+' · 1 € = US$ '+(+l.fx||0).toFixed(4)+'</div>':'';
  R.forEach(r=>{ const k=grp(r); if(k!==g){ g=k; const s=R.filter(x=>grp(x)===k).reduce((a,x)=>a+x.m,0);
      h+='<tr class="z221-wk"><td colspan="3">'+(k==='v'?'Vencido':(r.sem===0?'Esta semana':'Semana del '+_z216Dia(_z221Sem(r.sem))))+'</td><td class="r">'+_ec2(s)+'</td><td></td></tr>'; }
    const p=_z225Prov(r.con,S), l=porC[r.con.replace(/ · atrasada, del .*$/,'').replace(/ · lo que falta$/,'')+'|'+r.f]; tot+=r.m;
    h+='<tr><td>'+esc4(_z221F(r.f))+'</td><td><b>'+esc4(p.sub||'—')+'</b></td><td>'+esc4(p.txt)+nota(l)+'</td><td class="r">'+(l&&+l.eur>0?'≈ ':'')+_ec2(r.m)+'</td><td>'+_z221Estado(r)+'</td></tr>'; });
  if(sinF.length){ const s=sinF.reduce((a,x)=>a+x.e.pend,0); tot+=s;
    h+='<tr class="z221-wk"><td colspan="3">Sin fecha</td><td class="r">'+_ec2(s)+'</td><td></td></tr>';
    sinF.forEach(x=>{ const p=_z225Prov(x.l.c,S); h+='<tr data-z225="sinf"><td>—</td><td><b>'+esc4(p.sub||'—')+'</b></td><td>'+esc4(p.txt)+nota(x.l)+'</td><td class="r">'+(+x.l.eur>0?'≈ ':'')+_ec2(x.e.pend)+'</td><td>'+_z26tag('warn','Por confirmar')+'</td></tr>'; }); }
  return '<div class="ec8-wrap"><table class="z221-tab z225-cal" data-usd="'+tot.toFixed(2)+'" data-n="'+(L.length+sinF.length)+'"><colgroup><col style="width:11%"><col style="width:9%"><col><col style="width:15%"><col style="width:17%"></colgroup>'
    +'<thead><tr><th>Fecha</th><th>Prov.</th><th>Concepto</th><th class="r">US$</th><th>Estado</th></tr></thead><tbody>'+h+'</tbody></table></div>'; }
function _z225OrdHTML(O){ return '<div class="ec8-wrap"><table class="z221-tab z225-ord" data-n="'+O.length+'"><colgroup><col style="width:9%"><col style="width:15%"><col><col style="width:15%"><col style="width:15%"></colgroup>'
  +'<thead><tr><th>Prov.</th><th>Orden</th><th>Qué</th><th class="r">Total</th><th class="r">Falta</th></tr></thead><tbody>'
  +O.map(o=>'<tr data-ord="'+esc4(o.ord||'')+'"><td><b>'+esc4(o.sub||'')+'</b></td><td>'+esc4(o.ord||'')+(o.f?'<div class="z221-mut">'+esc4(_z221F(o.f))+'</div>':'')+'</td><td>'+esc4(o.que||'')+(o.nota?'<div class="z221-mut">'+esc4(o.nota)+'</div>':'')+'</td>'
    +'<td class="r">'+_z225Monto(o.mon,+o.total||0)+'</td><td class="r'+(o.falta<0.5?' z221-mut':'')+'">'+(o.falta<0.5?'Pagada':_z225Monto(o.mon,o.falta))+'</td></tr>').join('')+'</tbody></table></div>'; }

/* ---- Caja: la fila va dentro de los giros en dólares; el grupo dice que no es solo China ---- */
const _p14CajaAntes225=_p14Caja;
_p14Caja=function(){ let h=_p14CajaAntes225.apply(this,arguments);
  try{ const T=_z225Tabs().filter(k=>{ const c=_v3Cp('pago:'+k); return c&&_v3Act(c).some(l=>l.f&&l.m>0.5); });
    if(T.length&&typeof h==='string') h=h.replace(/(v3CajaTg\('china'\)"[^>]*>(?:▾ |▸ ))China</,'$1China y '+esc4(T.map(k=>(_z224Provs()[k].n||k).toLowerCase()).join(', '))+'<'); }catch(e){ console.warn('v2.25 caja',e); }
  return h; };

/* ---- Excel de trabajo: la tasa que se movió no es un cambio; los euros se conservan; una cuota sin fecha (no va en
   el Excel) no se quita al subirlo y pasa al acuerdo nuevo ---- */
const _zpxCompararAntes225=zpxComparar;
zpxComparar=function(wb){ const X=_zpxCompararAntes225.apply(this,arguments); if(!X||X.v214) return X;   /* el Excel de trabajo (v2.14) cambia las cuotas en su sitio */
  try{ X.planes=X.planes.filter(P=>{ const raw={}; try{ _v3Lin(P.c,P.c.act).forEach(l=>{ raw[l.id]=l; }); }catch(e){}
      P.mov=P.mov.filter(({o,x})=>{ const r=raw[o.id]; if(!r||!(+r.eur>0)) return true; x.m=o.m; return o.f!==x.f; });
      P.bor=(P.bor||[]).filter(o=>o.f);
      return P.mov.length||P.nue.length||P.bor.length; });
    X.n=X.planes.length+X.pagos.length+X.cobros.length+X.precios.length; }catch(e){ console.warn('v2.25 excel',e); }
  return X; };
/* Excel de trabajo (v2.14): el monto de una cuota en euros no se cambia en dólares desde el Excel; se avisa */
const _z214CompararAntes225=_z214Comparar;
_z214Comparar=function(wb){ const X=_z214CompararAntes225.apply(this,arguments);
  try{ let k=0; X.cuotas=X.cuotas.filter(o=>{ if(o.ap.m==null&&!o.ap.mon) return true; const c=_v3Cp(o.c.id), l=c&&_v3Lin(c,c.act).find(y=>y.id===o.id); if(!(l&&+l.eur>0)) return true;
      delete o.ap.m; delete o.ap.mon; X.avisos.push(o.donde+': la cuota '+(o.T.c||'')+' va en euros (€ '+_ec2(l.eur)+'); los euros se cambian en Planes. El monto no se cambió.');
      o.conf=(o.conf||[]).filter(q=>q!=='m'&&q!=='mon'); if(Object.keys(o.ap).length) return true; k++; return false; });
    X.n-=k; }catch(e){ console.warn('v2.25 excel',e); }
  return X; };
const _zpxCrearAntes225=_zpxCrear;
_zpxCrear=function(c,P){ const viejo={}; try{ const p=_v2Plan(c.id), v=p&&(p.versiones||[]).find(x=>x.id===c.act); ((v&&v.lineas)||[]).forEach(x=>{ viejo[x.id]=x; }); }catch(e){}
  const v=_zpxCrearAntes225.apply(this,arguments);
  try{ (v&&v.lineas||[]).forEach(nl=>{ const x=P.filas.find(y=>y.nid===nl.id), o=x&&x.lid?viejo[x.lid]:null; if(!o) return;
    ['sub','ord','eur','fx0'].forEach(k=>{ if(o[k]!=null&&nl[k]==null) nl[k]=o[k]; }); });
    if(v&&Array.isArray(v.lineas)){ const ids=new Set(v.lineas.map(x=>x.id)); Object.keys(viejo).forEach(id=>{ const o=viejo[id]; if(o.fecha||o.sem||ids.has(id)) return; v.lineas.push(Object.assign({},o)); }); } }catch(e){ console.warn('v2.25 excel',e); }
  return v; };

/* ---------------- actualizaciones preparadas ---------------- */
/* "provTab": {tipo:'provTab', nombre, k, de?, n, subDe?, subs:{SUB:{razon,pais,term}}, ordenes:[{sub,ord,que,mon,total,f,nota}]} */
function _ztpProvTab(paso){ const k=(paso&&paso.k)||'', de=(paso&&paso.de)||'';
  if(!/^[a-z][a-z0-9]{1,15}$/.test(k)||_Z224BASE[k]||_Z225FIJ[k]||['magnum','tiba','otros'].indexOf(k)>=0){ _z2141Nota(paso,'no se hizo: clave "'+k+'" no sirve'); return false; }
  _v2PlanesBase(); if(!PLANES.provs||typeof PLANES.provs!=='object') PLANES.provs={}; const P=PLANES.provs; let hizo=false;
  if(!P[k]&&de&&P[de]){ P[k]=Object.assign({},P[de]); delete P[de]; hizo=true;
    const vie='pago:'+de, nue='pago:'+k;
    (PLANES.planes||[]).forEach(p=>{ if(p.id!==vie) return; p.id=nue; p.cp=paso.n||k; p.prov=k;
      if(paso.subDe) (p.versiones||[]).forEach(v=>(v.lineas||[]).forEach(l=>{ if(l.sub) return; const d=l.dest||'';
        if(d.indexOf(paso.subDe+' · ')!==0) l.dest=paso.subDe+' · '+d; l.sub=paso.subDe;
        const o=((paso.ordenes||[]).find(x=>x.sub===paso.subDe&&d.indexOf(x.ord)===0)); if(o&&!l.ord) l.ord=o.ord; })); });
    _z221Cruces().forEach(x=>{ if(x.cp===vie) x.cp=nue; });
    if(PLANES.excl&&PLANES.excl[vie]){ PLANES.excl[nue]=PLANES.excl[vie]; delete PLANES.excl[vie]; }
    if(CONFIG.monedas&&CONFIG.monedas[vie]){ CONFIG.monedas[nue]=CONFIG.monedas[vie]; delete CONFIG.monedas[vie]; }
    try{ if(Z213.cp===vie) Z213.cp=nue; }catch(e){} }
  if(!P[k]){ P[k]={n:paso.n||k,razon:'',pais:'',mon:'USD',desde:_p14Iso(TODAY)}; hizo=true; }
  const x=P[k]; if(paso.n&&x.n!==paso.n){ x.n=paso.n; hizo=true; } if(!x.tab){ x.tab=true; hizo=true; }
  x.subs=x.subs&&typeof x.subs==='object'?x.subs:{}; Object.keys(paso.subs||{}).forEach(s=>{ if(!x.subs[s]){ x.subs[s]=Object.assign({},paso.subs[s]); hizo=true; } });
  x.ordenes=Array.isArray(x.ordenes)?x.ordenes:[]; (paso.ordenes||[]).forEach(o=>{ if(x.ordenes.some(y=>y.sub===o.sub&&y.ord===o.ord)) return; x.ordenes.push(Object.assign({},o)); hizo=true; });
  (PLANES.planes||[]).forEach(p=>{ if(p.id==='pago:'+k&&p.cp!==x.n){ p.cp=x.n; } });
  _z224Sync(); if(!hizo) _z2141Nota(paso,'ya estaba'); return hizo; }
/* "cuotas" (v2.14.1) ahora lleva sub, ord y eur (con fx0, la tasa de cuando se cargó) */
const _ztpCuotasAntes225=_ztpCuotas;
_ztpCuotas=function(paso){ const c=_v3Cp(paso&&paso.cp); let antes=new Set();
  try{ if(c&&c.act!=='base') antes=new Set(_v3Lin(c,c.act).map(l=>l.id)); }catch(e){}
  const r=_ztpCuotasAntes225.apply(this,arguments);
  try{ if(c&&c.act!=='base') _v3Lin(c,c.act).forEach(l=>{ if(antes.has(l.id)) return; const L=(paso.lineas||[]).find(y=>y.f===l.f&&(y.dest||'')===(l.c||'')), x=L&&_z213Raw(c,c.act,l.id); if(!x) return;
      ['sub','ord'].forEach(q=>{ if(L[q]) x[q]=L[q]; }); if(+L.eur>0){ x.eur=_z27r2(L.eur); x.fx0=+L.fx0||_z27r2(+L.m/ +L.eur); } }); }catch(e){ console.warn('v2.25 cuotas',e); }
  return r; };
const _ztpUnoAntes225=_ztpUno;
_ztpUno=async function(P,hecho){ const L=(P&&P.pasos)||[]; if(!L.some(p=>p.tipo==='provTab')) return _ztpUnoAntes225.apply(this,arguments);
  L.filter(p=>p.tipo==='provTab').forEach(p=>{ _ztpProvTab(p); hecho.push(p.nombre); });   /* antes: las cuotas necesitan la cuenta */
  const r=await _ztpUnoAntes225.call(this,Object.assign({},P,{pasos:L.filter(p=>p.tipo!=='provTab')}),hecho);
  const k=_ztpLlave(P); if(CONFIG.cambios&&CONFIG.cambios[k]) CONFIG.cambios[k].pasos=hecho.slice();
  setTimeout(()=>{ _z225Traer(true); },0); return r; };
