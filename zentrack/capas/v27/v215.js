/* ===================================================================
   v2.15 · Moneda por contraparte y Caja por moneda
   Esteban (20 y 23-nov-2026): "que yo pueda marcar si ese sujeto de mi herramienta (cliente o proveedor) se le marca con
   dólares o pesos. No quiero que seas tú el que marque eso". Decidió 1a 2a 3a:
   1a · Todas arrancan sin marcar y funcionan como hoy (en dólares) hasta que él las marque.
   2a · Lo que venga en la otra moneda se cuenta en la moneda de su contraparte, a la TRM oficial de hoy
        (p. ej. una factura de TIBA en US$ sale del bolsillo de pesos).
   3a · La diferencia en cambio va en su propia línea.
   - Ajustes › Monedas: COP / US$ por contraparte (CONFIG.monedas = {cpId|'fijos': 'COP'|'USD'}), con Deshacer.
   - Caja › "Por moneda": la misma tabla de 12 semanas partida en Pesos (COP, millones), Dólares (US$) y Sin moneda
     (US$, como hoy); cada bloque con entra, sale, neto y acumulado; total ≈ US$ a la TRM de hoy (referencia) y
     "Cambio sugerido" (cuánto pasar de un bolsillo al otro para que ninguno quede en rojo).
     Las cifras salen de las filas de Planes › 12 semanas; lo ya cobrado o pagado esta semana en pesos va con sus pesos reales.
   - Factura en US$ de un proveedor en pesos marcada pagada: "COP pagados" (CXPMIO[k].pagadaCop) da lo que salió en pesos y la
     diferencia en cambio contra la TRM oficial del día del pago (Caja y Cuentas › Debo).
   - Planes: la contraparte muestra su moneda; la cuota nueva arranca en esa moneda.
   Estado: no agrega llaves (CONFIG.monedas y campos dentro de CXPMIO).
   =================================================================== */
var Z215={abre:{}};
function _z215Mapa(){ if(!CONFIG.monedas||typeof CONFIG.monedas!=='object'||Array.isArray(CONFIG.monedas)) CONFIG.monedas={}; return CONFIG.monedas; }
function _z215Mon(key){ const m=(CONFIG&&CONFIG.monedas)||{}, v=m[key]; return v==='COP'||v==='USD'?v:''; }
function _z215Hay(){ const m=(CONFIG&&CONFIG.monedas)||{}; return Object.keys(m).some(k=>m[k]==='COP'||m[k]==='USD'); }
const _z215Cop=v=>{ const a=Math.round(+v||0); return a.toLocaleString('en-US'); };
const _z215M=v=>{ const a=(+v||0)/1e6; return Math.abs(a)<0.05?'—':a.toLocaleString('en-US',{minimumFractionDigits:1,maximumFractionDigits:1}); };
const _z215U=v=>Math.abs(+v||0)<0.5?'—':Math.round(+v).toLocaleString('en-US');

/* ---- quién es quién: las contrapartes que se marcan ---- */
function _z215Lista(){ const C=_v3Cps(), out=[];
  const que=c=>c.dir==='c'?'Cuotas de su acuerdo y su estado de cuenta':(_V3PROV[c.prov]?'Giros a China':(c.prov==='magnum'||c.prov==='tiba'?'Facturas de su estado de cuenta':'Cuotas y cargos'));
  C.filter(c=>c.dir==='p').forEach(c=>out.push({key:c.id,n:c.n,lado:'Le pago',que:que(c)}));
  /* los proveedores de siempre salen aunque hoy no tengan nada cargado */
  [['pago:eagle',_V3PROV.eagle||'Eaglerise','eagle'],['pago:nexus',_V3PROV.nexus||'Nexus','nexus'],['pago:magnum','Magnum','magnum'],['pago:tiba','TIBA','tiba'],['pago:otros','Finkargo y otros cargos','otros']]
    .forEach(([k,n,prov],i)=>{ if(out.some(o=>o.key===k)) return; out.splice(Math.min(i,out.length),0,{key:k,n,lado:'Le pago',que:que({dir:'p',prov})}); });
  out.push({key:'fijos',n:'Fijos e impuestos',lado:'Le pago',que:'Nómina, arriendo, servicios, DIAN, ICA y 4×1000'});
  C.filter(c=>c.dir==='c').forEach(c=>out.push({key:c.id,n:c.n,lado:'Me paga',que:que(c)}));
  return out; }
function _z215Nom(key){ const x=_z215Lista().find(o=>o.key===key); return x?x.n:key.replace(/^(cobro|pago|n):/,''); }
function z215MonSet(key,m){ const M=_z215Mapa(), antes=M[key]||''; if(antes===m) delete M[key]; else M[key]=m;
  const ahora=M[key]||'', n=_z215Nom(key), t=ahora==='COP'?'en pesos':(ahora==='USD'?'en dólares':'sin moneda (como hoy)');
  _z27HechoFn(n+' queda '+t,()=>{ const N=_z215Mapa(); if(antes) N[key]=antes; else delete N[key]; guardar4(); try{ renderConfig(); }catch(e){} _p14Repintar(); });
  try{ renderConfig(); }catch(e){} _p14Repintar(); }
function _z215Chip(m){ return m==='COP'?'<span class="z-tag z215-cop">COP</span>':(m==='USD'?'<span class="z-tag z215-usd">US$</span>':'<span class="z-tag warn">sin moneda</span>'); }
function _z215MonHTML(){ const L=_z215Lista(), n=L.filter(x=>_z215Mon(x.key)).length;
  const seg=x=>{ const m=_z215Mon(x.key); return '<span class="z215-seg" role="group" aria-label="Moneda de '+esc4(x.n)+'">'
    +['COP','USD'].map(v=>'<button type="button" class="'+(m===v?'on '+(v==='COP'?'cop':'usd'):'')+'" aria-pressed="'+(m===v)+'" onclick="z215MonSet(\''+_maQ(x.key)+'\',\''+v+'\')">'+(v==='USD'?'US$':'COP')+'</button>').join('')+'</span>'; };
  return '<p class="z215-p">La moneda en que va cada cliente y proveedor. Sus cuotas, facturas y pagos se cuentan en esa moneda en la Caja (Caja › Por moneda); lo que venga en la otra se pasa a la TRM oficial de hoy. Sin marcar sigue como hoy, en dólares. Para quitar la marca, vuelve a pulsar la misma.</p>'
    +'<div class="z-wrap"><table class="z-t z215-t" id="z215Mon"><thead><tr><th>Contraparte</th><th>Lado</th><th>Moneda</th><th>Qué va en esa moneda</th></tr></thead><tbody>'
    +L.map(x=>'<tr data-k="'+esc4(x.key)+'"><td><b>'+esc4(x.n)+'</b></td><td>'+esc4(x.lado)+'</td><td>'+seg(x)+' '+(_z215Mon(x.key)?'':_z26tag('warn','sin marcar · como hoy'))+'</td><td class="z-mut">'+esc4(x.que)+'</td></tr>').join('')
    +'</tbody></table></div><p class="z215-p z-mut">'+n+' de '+L.length+' marcadas.</p>'; }
const _cfgAntes215=renderConfig;
renderConfig=function(){ const r=_cfgAntes215.apply(this,arguments);
  try{ const v=document.getElementById('v-config'); if(v){ let s=document.getElementById('cfgV2Mon');
      if(!s){ s=document.createElement('section'); s.id='cfgV2Mon'; s.className='v2-cfgb'; }
      const reg=document.getElementById('cfgV2Reglas'); if(reg&&s.nextSibling!==reg) v.insertBefore(s,reg); else if(!s.parentNode) v.appendChild(s);
      s.innerHTML='<h3>Monedas</h3>'+_z215MonHTML(); } }catch(e){ console.warn('v2.15 monedas',e); }
  return r; };

/* ---- la TRM oficial del día del pago queda guardada al marcar "Pagada" (la herramienta no guarda la de días pasados) ---- */
function _z215TrmPago(m){ return +m.pagadaTrm>1000?+m.pagadaTrm:_z2132TrmDia(m.pagadaF); }
const _z2143MarcaAntes215=_z2143Marca;
_z2143Marca=function(k,on){ const ya=!!(CXPMIO[k]&&CXPMIO[k].pagadaF), r=_z2143MarcaAntes215.apply(this,arguments);
  try{ const m=CXPMIO[k]; if(on&&m&&m.pagadaF&&!ya&&!(+m.pagadaTrm>1000)) m.pagadaTrm=_z2132TrmDia(m.pagadaF);
    if(!on&&m){ delete m.pagadaTrm; delete m.pagadaCop; if(!Object.keys(m).length) delete CXPMIO[k]; } }catch(e){ console.warn('v2.15',e); }
  return r; };
const _z2143PagadasAntes215=_z2143Pagadas;
_z2143Pagadas=function(L0){ const P=_z2143PagadasAntes215.apply(this,arguments);
  P.forEach(o=>{ const m=CXPMIO[o.acre+':'+o.id]||{}; if(o.mon==='COP'&&+m.pagadaTrm>1000) o.usd=_z213r2(o.m/(+m.pagadaTrm)); }); return P; };
_z2144Usd=function(m){ return m.pagadaMon==='USD'?+m.pagadaM:+m.pagadaM/_z215TrmPago(m); };
/* ---- COP pagados de una factura en US$ de un proveedor en pesos ---- */
function _z215DifFx(acre,id){ const m=CXPMIO[acre+':'+id]||{}; if(!m.pagada||m.pagadaMon!=='USD'||!(+m.pagadaCop>0)||!(+m.pagadaM>0)||!m.pagadaF) return null;
  const t=_z215TrmPago(m); return {cop:+m.pagadaCop,usd:+m.pagadaM,trm:t,tasa:+m.pagadaCop/(+m.pagadaM),dif:+m.pagadaCop-(+m.pagadaM)*t,f:m.pagadaF}; }
function z215PagCop(acre,id,val){ const k=acre+':'+id, m=CXPMIO[k]; if(!m||!m.pagada) return; const antes=m.pagadaCop;
  const v=Math.round(+(''+val).replace(/[^\d.]/g,'')||0); if(v>0) m.pagadaCop=v; else delete m.pagadaCop;
  _z27HechoFn('Factura '+id+': '+(v>0?'pagada con COP '+_z215Cop(v):'sin COP pagados'),()=>{ const x=CXPMIO[k]; if(!x) return; if(antes!=null) x.pagadaCop=antes; else delete x.pagadaCop; guardar4(); _p14Repintar(); }); _p14Repintar(); }
document.addEventListener('change',e=>{ const t=e.target; if(!t||!t.dataset||t.dataset.h!=='fxcop') return; try{ z215PagCop(t.dataset.acre,t.dataset.id,t.value); }catch(err){ console.warn('v2.15',err); } });
/* en Planes, la fila pagada de una factura en US$ de un proveedor en pesos pide los COP pagados */
const _z2131FxHTMLAntes215=_z2131FxHTML;
_z2131FxHTML=function(c,r){ let h=_z2131FxHTMLAntes215.apply(this,arguments); const acre=c&&c.prov;
  try{ if(_z215Mon('pago:'+acre)==='COP'){ const L0=_p14Iso(_p14Lun(TODAY));
      _z2131Fx(c).filter(x=>x.pag&&x.cop==null&&x.pagF&&x.pagF>=L0).forEach(x=>{ const m=CXPMIO[acre+':'+x.id]||{}, d=_z215DifFx(acre,x.id), id=esc4(x.id);
        const inp='<span class="z215-pc">COP pagados <input class="z-in n" type="text" inputmode="decimal" data-h="fxcop" data-acre="'+esc4(acre)+'" data-id="'+id+'" value="'+(+m.pagadaCop>0?_z215Cop(m.pagadaCop):'')+'" placeholder="opcional" aria-label="Pesos pagados por la factura '+id+'">'
          +(d?' <span class="z-mut">tasa '+fmtUSDs(d.tasa)+' · oficial '+fmtUSDs(d.trm)+' · dif. COP '+_z215Cop(d.dif)+'</span>':'')+'</span>';
        const k=h.indexOf('data-id="'+id+'"'); if(k<0) return; const j=h.indexOf('</span></td>',h.indexOf('class="z13-nota"',k)); if(j<0) return;
        h=h.slice(0,j)+inp+h.slice(j); }); } }catch(e){ console.warn('v2.15 fx',e); }
  return h; };
/* Cuentas › Debo: la diferencia en cambio de lo pagado esta semana */
const _z2144PlanHTMLAntes215=_z2144PlanHTML;
_z2144PlanHTML=function(acre){ let h=_z2144PlanHTMLAntes215.apply(this,arguments);
  try{ const L0=_p14Lun(TODAY), D=_z2143Pagadas(L0).filter(o=>o.acre===acre).map(o=>_z215DifFx(acre,o.id)).filter(Boolean);
    if(D.length){ const dif=D.reduce((a,x)=>a+x.dif,0), cop=D.reduce((a,x)=>a+x.cop,0), usd=D.reduce((a,x)=>a+x.usd,0);
      const tr='<tr class="z215-fx"><td><b>Diferencia en cambio</b></td><td class="mut">pagaste US$ '+_ec2(usd)+' con COP '+_z215Cop(cop)+' (tasa '+fmtUSDs(cop/usd)+'; TRM oficial '+D.map(x=>fmtUSDs(x.trm)).filter((v,i,a)=>a.indexOf(v)===i).join(', ')+')</td><td class="r">COP '+_ec2(dif)+'</td><td class="r"></td><td class="r"></td></tr>';
      const k=h.indexOf('<tr class="z2144-tot">'); if(k>=0) h=h.slice(0,k)+tr+h.slice(k); } }catch(e){ console.warn('v2.15 debo',e); }
  return h; };

/* ---- Planes: la moneda de la contraparte en su cabecera, y la cuota nueva arranca en ella ---- */
const _z213DetHTMLAntes215=_z213DetHTML;
_z213DetHTML=function(c,r){ let h=_z213DetHTMLAntes215.apply(this,arguments);
  try{ if(c&&c.id){ const m=_z215Mon(c.id), k=h.indexOf('</h3>');
      if(k>=0) h=h.slice(0,k+5)+'<button type="button" class="z-btn q sm z215-mc" title="Cambiar en Ajustes › Monedas" onclick="z215IrMonedas()">'+_z215Chip(m)+'</button>'+h.slice(k+5);
      if(m==='COP'&&!(Z213.monAdd&&Z213.monAdd[c.id])) h=h.replace('<select class="z-in" data-a="mon" aria-label="Moneda de la cuota nueva"><option>USD</option><option>COP</option></select>',
        '<select class="z-in" data-a="mon" aria-label="Moneda de la cuota nueva"><option>USD</option><option selected>COP</option></select>'); } }catch(e){ console.warn('v2.15 planes',e); }
  return h; };
function z215IrMonedas(){ navTo('config'); setTimeout(()=>{ const s=document.getElementById('cfgV2Mon'); if(s&&s.scrollIntoView) s.scrollIntoView({block:'start'}); },60); }

/* ---- Caja por moneda ---- */
function _z215Key(f){ if(f.c) return f.c.id; if(f.fijos) return 'fijos';
  const k=Object.keys(_V3PROV).find(x=>_V3PROV[x]===f.n); if(k) return 'pago:'+k;
  if(f.n==='magnum'||f.n==='tiba'||f.n==='otros') return 'pago:'+f.n;
  if(/Finkargo/i.test(f.n||'')) return 'pago:otros'; if(f.dir==='c') return 'cobro:'+f.n; return 'n:'+f.n; }
/* lo ya pagado o cobrado esta semana en pesos: sus pesos reales (la grilla lo trae en dólares a la TRM de ese día) */
function _z215Reales(L0,T){ const cor={}, dif={}, add=(o,k,v)=>{ o[k]=(o[k]||0)+v; };
  try{ _z2143Pagadas(L0).forEach(o=>{ const k='pago:'+o.acre; if(_z215Mon(k)!=='COP') return; const d=_z215DifFx(o.acre,o.id);
      const nat=o.mon==='COP'?o.m:(d?d.cop:o.m*_z215TrmPago(CXPMIO[o.acre+':'+o.id]||{})); add(cor,k,nat-o.usd*T); if(d) add(dif,k,d.dif); }); }catch(e){ console.warn('v2.15',e); }
  try{ const G=(PLANES&&PLANES.reg)||{}, M=Object.keys(G).length?_z291Lineas():{};
    Object.keys(G).forEach(id=>(G[id]||[]).forEach(r=>{ const d=_p14D(r.f), m=+r.m||0; if(!d||d<L0||d>TODAY||!(m>0.005)) return;
      const o=M[id]||{prov:'otros'}, k='pago:'+o.prov; if(_z215Mon(k)!=='COP') return; const t=+r.trm>1000?+r.trm:_z2132TrmDia(r.f); add(cor,k,m*t-m*T); })); }catch(e){ console.warn('v2.15',e); }
  try{ (ECA||[]).forEach(a=>{ if(a.via) return; const d=_ecFecha(a.fecha), usd=+a.usd||0; if(!d||d<L0||d>TODAY||!(usd>0.005)) return;
      const k='cobro:'+a.cliente; if(_z215Mon(k)!=='COP') return; const nat=+a.cop>0?+a.cop:usd*_z2132TrmDia(_p14Iso(d)); add(cor,k,nat-usd*T); }); }catch(e){ console.warn('v2.15',e); }
  return {cor,dif}; }
function _z215Bol(){ const G=_z26Grilla(), X=G.X, N=G.N, T=_p14Trm(), L0=X.W[0], R=_z215Reales(L0,T), Z=()=>new Array(N).fill(0);
  const filas=G.filas.map(f=>{ const key=_z215Key(f), mon=_z215Mon(key), u=X.W.map((w,i)=>+f.w[i]||0);
    const w=mon==='COP'?u.map((x,i)=>x*T+(i===0?(R.cor[key]||0):0)):u; return {key,n:f.n,dir:f.dir,mon,w,u,dif:mon==='COP'?(R.dif[key]||0):0}; })
    .filter(f=>f.w.some(v=>Math.abs(v)>0.5));
  const B={}; ['COP','USD',''].forEach(m=>{ const L=filas.filter(f=>f.mon===m), sum=d=>X.W.map((w,i)=>L.filter(f=>f.dir===d).reduce((a,f)=>a+f.w[i],0));
    const e=sum('c'), s=sum('p'), n=e.map((v,i)=>v-s[i]); let a=0; const ac=n.map(v=>(a+=v));
    B[m]={L,e,s,n,ac,dif:L.reduce((x,f)=>x+f.dif,0)}; });
  const tot=X.W.map((w,i)=>B.COP.n[i]/T+B.USD.n[i]+B[''].n[i]); let a=0; const totAc=tot.map(v=>(a+=v));
  /* cambio sugerido: lo mínimo que hay que pasar de un bolsillo al otro para que ninguno acumule en rojo (sin moneda cuenta con los dólares) */
  const cam=Z(); let cv=0;
  X.W.forEach((w,i)=>{ const pes=B.COP.ac[i]+cv*T, dol=B.USD.ac[i]+B[''].ac[i]-cv;
    if(pes<-0.5&&dol>0.5){ const x=Math.min(-pes/T,dol); cam[i]=x; cv+=x; }
    else if(dol<-0.5&&pes>0.5){ const y=Math.min(-dol,pes/T); cam[i]=-y; cv-=y; } });
  return {X,N,T,B,tot,totAc,cam,G}; }
function z215Det(key,i){ const d=P14.det; P14.det=(d&&d.bol&&d.key===key&&d.i===i)?null:{bol:1,key,i}; _p14Repintar(); }
function _z215Items(key,i,X){ const R=X.R, g=f=>((R[f]&&R[f].it[i])||[]);
  if(key==='pago:magnum') return g('mag'); if(key==='pago:tiba') return g('tiba'); if(key==='pago:otros') return g('otros').concat(g('china').filter(x=>/Finkargo/i.test(x.txt||'')));
  if(key==='fijos') return g('fij').concat(g('imp'));
  const k=key.replace(/^pago:/,''); if(_V3PROV[k]){ const n=_V3PROV[k].split(/[\s·]/)[0]; return g('china').filter(x=>(x.txt||'').indexOf(n)>=0); }
  const n=key.replace(/^(cobro|n):/,''); return g('ext').concat(g('sole')).filter(x=>(x.txt||'').indexOf(n)>=0); }
function _z215ItemCop(x,key,T){ const t=''+(x.txt||''), mf=t.match(/factura (\S+) pagada/);
  if(mf&&(key==='pago:tiba'||key==='pago:magnum')){ const acre=key.slice(5), m=CXPMIO[acre+':'+mf[1]]||{};
    if(m.pagadaMon==='COP'&&+m.pagadaM>0) return +m.pagadaM; const d=_z215DifFx(acre,mf[1]); if(d) return d.cop; if(+m.pagadaM>0) return +m.pagadaM*_z215TrmPago(m); }
  const c=t.match(/COP ([\d,]+(?:\.\d+)?)/); if(c) return +c[1].replace(/,/g,'');
  return (+x.usd||0)*T; }
function _z215CajaHTML(){ const P=_z215Bol(), X=P.X, N=P.N, T=P.T, sel=Z26.sem, det=P14.det&&P14.det.bol?P14.det:null, S=a=>a.reduce((x,y)=>x+y,0);
  const cel=(v,i,fmt,o)=>{ o=o||{}; const z=Math.abs(v)<(fmt===_z215M?50000:0.5), on=det&&o.key&&det.key===o.key&&det.i===i;
    return '<td class="n'+(i===0?' hoy':'')+(sel===i?' sel':'')+(z?' z':(v<0?' neg':''))+(o.key&&!z?' clk':'')+(on?' on':'')+'"'+(o.key&&!z?' onclick="z215Det(\''+_maQ(o.key)+'\','+i+')"':'')+'>'+(o.txt?o.txt[i]:fmt(v))+'</td>'; };
  const fila=(t,arr,fmt,o)=>{ o=o||{}; return '<tr class="'+(o.cls||'')+'"><td class="cp"'+(o.pad?' style="padding-left:'+o.pad+'px"':'')+'>'+t+'</td>'+arr.map((v,i)=>cel(v,i,fmt,o)).join('')+'<td class="n">'+(o.sinT?'':fmt(S(arr)))+'</td></tr>'; };
  const grupo=(m,t,sub)=>'<tr class="z215-g"><td class="cp" colspan="'+(N+2)+'">'+_z215Chip(m)+' <b>'+t+'</b> <span class="z-mut">'+sub+'</span></td></tr>';
  const bloque=(m,t,sub)=>{ const b=P.B[m], fmt=m==='COP'?_z215M:_z215U; if(!b.L.length) return '';
    let h=grupo(m,t,sub); const ent=b.L.filter(f=>f.dir==='c'), sal=b.L.filter(f=>f.dir==='p');
    h+=fila('Entra',b.e,fmt,{cls:'tot'})+ent.map(f=>fila(esc4(f.n),f.w,fmt,{cls:'kid',key:f.key})).join('');
    h+=fila('Sale',b.s,fmt,{cls:'tot'})+sal.map(f=>fila(esc4(f.n),f.w,fmt,{cls:'kid',key:f.key})).join('');
    if(m==='COP'&&Math.abs(b.dif)>0.5){ const d=Array(N).fill(0); d[0]=b.dif; h+=fila('de eso, diferencia en cambio',d,fmt,{cls:'kid z215-fxr',pad:32}); }
    h+=fila('Neto'+(m==='COP'?' en pesos':(m==='USD'?' en dólares':'')),b.n,fmt,{cls:'tot'})+fila('Acumulado',b.ac,fmt,{cls:'kid',sinT:1});
    return h; };
  let rows=bloque('COP','Pesos','COP en millones')+bloque('USD','Dólares','US$')+bloque('','Sin moneda','US$, como hoy · márcalas en Ajustes › Monedas');
  rows+='<tr class="z215-g"><td class="cp" colspan="'+(N+2)+'"><b>Total ≈ US$</b> <span class="z-mut">pesos a la TRM oficial de hoy ('+fmtUSDs(T)+'), solo de referencia</span></td></tr>';
  rows+=fila('Neto',P.tot,_z215U,{cls:'tot'})+fila('Acumulado',P.totAc,_z215U,{cls:'kid',sinT:1});
  if(P.cam.some(v=>Math.abs(v)>0.5)) rows+=fila('Cambio sugerido',P.cam,_z215U,{cls:'kid z215-cam',sinT:1,txt:P.cam.map(v=>Math.abs(v)<0.5?'—':(v>0?'US$→COP '+_z215U(v):'COP→US$ '+_z215U(-v)))});
  const head='<thead><tr><th>Concepto</th>'+X.W.map((w,i)=>'<th class="n'+(i===0?' hoy':'')+(sel===i?' sel':'')+'"'+(i===0?' title="esta semana"':'')+'>'+_p14F(w)+'</th>').join('')+'<th class="n">'+N+' sem</th></tr></thead>';
  const marc=_z215Lista().filter(x=>_z215Mon(x.key)).length;
  const tabla='<section class="z-box"><div class="z-wrap"><table class="z-t" id="z215Caja">'+head+'<tbody>'+rows+'</tbody></table></div>'
    +'<div class="z-bf">Por moneda: cada contraparte va en la moneda que le marcaste ('+marc+' marcadas, <button type="button" class="z-btn q sm" onclick="z215IrMonedas()">Ajustes › Monedas</button>). Lo que viene en la otra moneda se pasa a la TRM oficial de hoy; lo ya cobrado o pagado esta semana en pesos va con sus pesos reales. Clic en una cifra: su detalle.</div></section>';
  let side='';
  if(det){ const f=Object.values(P.B).reduce((a,b)=>a.concat(b.L),[]).find(x=>x.key===det.key);
    if(f){ const cop=f.mon==='COP', it=_z215Items(det.key,det.i,X).map(x=>({txt:x.txt,v:cop?_z215ItemCop(x,det.key,T):+x.usd||0})).sort((a,b)=>b.v-a.v);
      const fm=cop?(v=>'COP '+_z215Cop(v)):(v=>'US$ '+_ec2(v));
      side='<aside class="z-side" id="z26Det" aria-label="Detalle de la cifra"><div class="z-sh"><div class="rw"><h3>'+esc4(f.n)+' · semana del '+_p14F(X.W[det.i])+'</h3><span class="z-sp"></span><button type="button" class="z-btn q sm" onclick="z215Det(\''+_maQ(det.key)+'\','+det.i+')">Cerrar</button></div>'
        +'<span class="z-mut" style="font-size:13px">'+_z215Chip(f.mon)+' '+fm(f.w[det.i])+'</span></div>'
        +'<div class="z-sb"><table class="z-t"><tbody>'+(it.length?it.map(x=>'<tr><td style="white-space:normal;position:static">'+esc4(x.txt)+'</td><td class="n"><b>'+fm(x.v)+'</b></td></tr>').join(''):'<tr><td class="z-mut">Sin partidas sueltas: es el total de su fila en Planes › 12 semanas.</td></tr>')+'</tbody></table></div>'
        +'<div class="z-sf">'+(/^(cobro|pago):/.test(det.key)?'<button type="button" class="z-btn sm" onclick="Z213.cp=\''+_maQ(det.key)+'\';navTo(\'planes\')">Abrir en Planes</button>'
          :'<button type="button" class="z-btn sm" onclick="P14.acre=\'fijos\';navTo(\'proveedores\')">Ver en Proveedores</button>')+'</div></aside>'; } }
  return {tabla,side}; }
const _p14CajaAntes215=_p14Caja;
_p14Caja=function(){
  if(!P14._monUser&&_z215Hay()&&P14.mon!=='bol') P14.mon='bol';
  const bol=P14.mon==='bol', det=P14.det; let h;
  if(bol){ P14.mon='usd'; if(det&&det.bol) P14.det=null; }
  try{ h=_p14CajaAntes215.apply(this,arguments); } finally{ if(bol){ P14.mon='bol'; P14.det=det; } }
  const btn='<button type="button" class="'+(bol?'on':'')+'" onclick="p14Vista(\'mon\',\'bol\')">Por moneda</button>';
  h=h.replace('aria-label="Moneda">','aria-label="Moneda">'+btn);
  if(!bol) return h;
  h=h.replace('class="on" onclick="p14Vista(\'mon\',\'usd\')"','class="" onclick="p14Vista(\'mon\',\'usd\')"');
  try{ const a='<section class="z-box"><div class="z-wrap"><table class="z-t" id="z26Caja">', k=h.indexOf(a); if(k<0) return h;
    const j=h.indexOf('</section>',k)+10, Y=_z215CajaHTML();
    h=h.slice(0,k)+Y.tabla+Y.side+h.slice(j);
    if(Y.side) h=h.replace('<div class="z-caja">','<div class="z-caja det">'); }
  catch(e){ console.warn('v2.15 caja',e); }
  return h; };
const _p14VistaAntes215=p14Vista;
p14Vista=function(k,v){ if(k==='mon') P14._monUser=true; return _p14VistaAntes215.apply(this,arguments); };
