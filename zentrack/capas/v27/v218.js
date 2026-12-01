/* ===================================================================
   v2.18 · Control: el tablero de breakers, debajo del sankey
   Esteban (24-nov-2026): "como los breakers de una casa, que ahí pasa todo el cableado y controla los flujos". Aprobó la maqueta
   ("UFFFF sí, así, me gusta") y respondió 1a (pero debajo del sankey, no en primera plana) 2a 3a 4a 5a 6a 7a 8a:
   - Tablero › Control: semana con ‹ ›; arriba Entra, Sale y Queda por moneda (pesos, dólares, sin moneda), igual que la Caja.
   - Dos columnas de circuitos (Entra: Solenium · Minigranjas, Solenium · Extras, Enexa, Ingenio Verde…; Sale: Eaglerise, Nexus,
     Componentes, Magnum, TIBA, Finkargo, Fijos e impuestos). Cada tarjeta: luz, nombre, regla y lo de la semana en SU moneda.
   - Al tocar una tarjeta se abre su panel: franja de 6 semanas (cuánto tiene ese circuito en cada una), las líneas de la semana
     con el monto editable encima (si bajas: "Pasar a la semana siguiente" o "Dejar así"), ‹ › o arrastrar a otra semana,
     "Pagada" en lo que sale, "Llegó plata" en lo que entra, "Cuenta en la Caja", "+ Cuota esta semana", "+ Cargo al estado de
     cuenta" y, en Solenium · Minigranjas, los precios de los pedidos sin factura.
   - Todo se guarda solo donde ya vive (lo mismo que Planes › Semana, que desaparece: 2a), con Deshacer.
   Estado: no agrega llaves.
   =================================================================== */
var Z218={i:0,sel:null,pend:null,drag:null,rows:[],err:''};
function _z218Memo(fn){ const P=p14Calc, B=_z215Bol, c={}; let bb;
  p14Calc=function(){ const k=JSON.stringify(Array.from(arguments)); if(!(k in c)) c[k]=P.apply(this,arguments); return c[k]; };
  _z215Bol=function(){ if(bb===undefined) bb=B.apply(this,arguments); return bb; };
  try{ return fn(); } finally{ p14Calc=P; _z215Bol=B; } }
function _z218Corto(n){ return (''+(n||'')).replace(/\s+S\.?A\.?S\.?$/i,'').replace(/\s+Ingev$/i,'').replace(/^Nexus · Singsun$/,'Nexus').replace(/^Finkargo y otros cargos$/,'Finkargo'); }
function _z218Circuitos(){ const C=[], cps=_v3Cps(), sole=cps.find(c=>c.dir==='c'&&esInterno(c.n));
  if(sole){ C.push({id:'c:'+sole.id+':mg',d:'c',c:sole,cta:'mg',n:_z218Corto(sole.n)+' · Minigranjas'}); C.push({id:'c:'+sole.id+':ex',d:'c',c:sole,cta:'ex',n:_z218Corto(sole.n)+' · Extras'}); }
  cps.filter(c=>c.dir==='c'&&c!==sole).forEach(c=>C.push({id:'c:'+c.id,d:'c',c,n:_z218Corto(c.n)}));
  ['pago:eagle','pago:nexus','pago:comp','pago:magnum','pago:tiba','pago:otros'].forEach(k=>{ const c=cps.find(x=>x.id===k); if(c) C.push({id:'c:'+k,d:'p',c,n:_z218Corto(c.n)}); });
  C.push({id:'fijos',d:'p',c:null,n:'Fijos e impuestos',bk:'fijos'});
  C.push({id:'otrosC',d:'c',c:null,n:'Otros de la Caja',extra:true}); C.push({id:'otrosP',d:'p',c:null,n:'Otros de la Caja',extra:true});
  return C; }
function _z218De(o){ if(o.key==='fijos'||o.n==='4x1000') return 'fijos';
  if(!o.key) return o.dir==='c'?'otrosC':'otrosP';
  const c=_v3Cp(o.key); if(c&&c.dir==='c'&&esInterno(c.n)) return 'c:'+c.id+':'+_z217CtaPlan(o.con);
  return 'c:'+o.key; }
const _z218Ini=i=>Math.max(0,Math.min(i-1,6));
/* los datos: 6 semanas de la franja (incluye la escogida) */
function _z218Datos(){ const i=Z218.i, w0=_z218Ini(i), W={}; let atr=[];
  _z218Memo(()=>{ for(let j=w0;j<w0+6;j++){ const D=_z216Datos(j); W[j]=D; if(j===i) atr=D.atr||[]; } });
  const C=_z218Circuitos(), ids=new Set(C.map(x=>x.id));
  const por=(j,id)=>(W[j]?W[j].out:[]).filter(o=>{ let k=_z218De(o); if(!ids.has(k)) k=o.dir==='c'?'otrosC':'otrosP'; return k===id; });
  C.forEach(x=>{ x.bol=x.bk?_z215Mon(x.bk):(x.c?_z215Mon(x.c.id):''); x.sem={}; for(let j=w0;j<w0+6;j++){ x.sem[j]=por(j,x.id); }
    x.L=x.sem[i]||[]; x.atr=atr.filter(o=>{ let k=_z218De(o); return k===x.id; });
    x.tot=x.L.reduce((s,o)=>s+(+o.v||0),0); x.pend=x.L.filter(o=>!o.ya).reduce((s,o)=>s+(+o.v||0),0);
    x.st=x.atr.length||x.L.some(o=>!o.ya&&/atrasada/.test(o.con||''))?'crit':(x.L.some(o=>!o.ya)?'warn':(x.L.length?'ok':'idle')); });
  const vis=C.filter(x=>{ if(x.extra) return x.L.length>0; if(x.d==='c'&&x.c&&!esInterno(x.c.n)){ const t=ecTotales(x.c.n); return t.saldo>0.5||Object.values(x.sem).some(L=>L.length); } return true; });
  return {i,w0,W,D:W[i],C:vis}; }
/* ---- formato ---- */
function _z218Fm(bol,v,corto){ v=+v||0; if(bol==='COP') return 'COP '+(corto&&Math.abs(v)>=1e6?(v/1e6).toLocaleString('en-US',{maximumFractionDigits:1})+' M':_z215Cop(v));
  return 'US$ '+(Math.abs(v)<0.5?'0':Math.round(v).toLocaleString('en-US')); }
/* lo de un circuito en su moneda; si trae pesos y dólares (un cliente sin moneda marcada), los dos */
function _z218Suma(L,bol,corto){ const S={}; (L||[]).forEach(o=>{ const b=o.bol==='COP'?'COP':(o.bol==='USD'?'USD':(bol==='COP'?'COP':'USD')); S[b]=(S[b]||0)+(+o.v||0); });
  const ks=['USD','COP'].filter(k=>Math.abs(S[k]||0)>0.5); return ks.length?ks.map(k=>_z218Fm(k,S[k],corto)).join(' + '):'—'; }
function _z218Regla(x){ if(x.bk) return 'Fijos'; if(!x.c) return 'Caja'; const c=x.c;
  const r=c.tipo==='Regla'?'Regla '+((REGLAS&&REGLAS[c.prov]&&REGLAS[c.prov].dias)||30)+' días':(c.act!=='base'?(c.dir==='c'?'Acuerdo':'Plan'):(c.tipo==='Contrato'?'Contrato':'Sin plan'));
  return r+(c.enCaja?'':' · fuera de la Caja'); }
const _Z218ST={crit:'Vencido',warn:'Esta semana',ok:'Hecho',idle:'Nada esta semana'};
function _z218Card(x){ return '<button type="button" class="z218-b'+(Z218.sel===x.id?' on':'')+'" data-z218="sel" data-id="'+esc4(x.id)+'"><span class="z218-led '+x.st+'" aria-hidden="true"></span>'
  +'<span class="z218-n">'+esc4(x.n)+'<span>'+esc4(_z218Regla(x))+' · '+_Z218ST[x.st]+'</span></span><span class="z218-v">'+(x.L.length?_z218Suma(x.L,x.bol,true):'—')+'</span></button>'; }
function _z218Kpi(D){ const T=D.tot||{}, P=['COP','USD',''].filter(b=>T[b]&&(Math.abs(T[b].e)>0.5||Math.abs(T[b].s)>0.5));
  const L=k=>(P.length?P:['USD']).map(b=>{ const x=T[b]||{e:0,s:0}, v=k==='e'?x.e:(k==='s'?x.s:x.e-x.s);
    return '<div class="z218-kv'+(k==='q'&&v<-0.5?' neg':'')+'"><b>'+(k==='q'&&v<-0.5?'− ':'')+_z218Fm(b==='COP'?'COP':'USD',Math.abs(v))+'</b>'+(b===''?'<small>sin moneda</small>':'')+'</div>'; }).join('');
  return '<div class="z218-top"><div class="z218-m"><small>Entra</small>'+L('e')+'</div><div class="z218-m"><small>Sale</small>'+L('s')+'</div><div class="z218-m"><small>Queda</small>'+L('q')+'</div></div>'; }
/* ---- el panel del circuito ---- */
function _z218Fila(o,r,x,i){ const ed=o.ed, cop=o.mon==='COP', ya=!!o.ya;
  const edit=!!(ed&&ed.parcial&&!ya), mover=!!(ed&&!ya&&!o.sinFecha);
  const pag=x.d==='p'&&!ya&&((ed&&(ed.tipo==='fx'||(ed.tipo==='lin'&&!ed.pc)))||(x.c&&x.c.id==='pago:otros'&&/cuota \d+/i.test(o.con||'')));
  const amt=edit?'<input class="z-in n" type="text" inputmode="decimal" data-z218="m" data-r="'+r+'" value="'+(cop?_z215Cop(o.m):_ec2(o.m))+'" aria-label="Monto">':'<b>'+(cop?_z215Cop(o.m):_ec2(o.m))+'</b>';
  return '<div class="z218-r'+(ya?' ya':'')+'"'+(mover?' draggable="true" data-z218r="'+r+'"':'')+'><span class="g" aria-hidden="true">'+(mover?'<i class="z218-grip"></i>':'')+'</span>'
    +'<span>'+(o.f&&!o.sinFecha?_z216Dia(o.f):'—')+'</span>'
    +'<span class="c">'+esc4(o.con||o.n||'')+(o.or&&!/^(Acuerdo|Plan|Regla|Fijo|Impuesto|Contrato|Automático)$/.test(o.or)?' '+_z26tag(ya?'ok':(/^(A mano|Movido|En partes)$/.test(o.or)?'warn':'idle'),o.or):'')+'</span>'
    +'<span class="n">'+amt+'</span><span class="mo">'+(cop?'COP':'US$')+'</span>'
    +'<span class="a">'+(mover?'<button type="button" class="z-btn sm" data-z218="mv" data-r="'+r+'" data-d="-1"'+(i<=0?' disabled':'')+' aria-label="Una semana antes">‹</button><button type="button" class="z-btn sm" data-z218="mv" data-r="'+r+'" data-d="1"'+(i>=11?' disabled':'')+' aria-label="Una semana después">›</button>':'')
    +(pag?'<button type="button" class="z-btn sm" data-z218="pag" data-r="'+r+'">Pagada</button>':'')+'</span></div>'; }
function _z218Panel(x,DD){ const i=DD.i, w0=DD.w0, c=x.c; Z218.rows=[];
  const chip=j=>{ const L=x.sem[j]||[];
    return '<button type="button" class="z218-w'+(j===i?' on':'')+'" data-z218="wk" data-w="'+j+'"><small>'+(j===0?'Esta semana':_z216Dia(_p14Iso(addD(_v3L0(),7*j))))+'</small><b>'+(L.length?_z218Suma(L,x.bol,true):'—')+'</b></button>'; };
  const ord=(a,b)=>(a.ya?1:0)-(b.ya?1:0)||(a.f||'9').localeCompare(b.f||'9');
  const L=x.L.slice().sort(ord), rows=L.map(o=>{ const r=Z218.rows.push(o)-1; return _z218Fila(o,r,x,i); }).join('');
  const A=x.atr.map(o=>Object.assign({},o,{ed:o.auto?null:o.ed})), atr=A.map(o=>{ const r=Z218.rows.push(o)-1; return _z218Fila(o,r,x,i); }).join('');
  const pd=Z218.pend&&Z218.pend.cid===x.id?'<div class="z218-q">Quitaste '+(Z218.pend.cop?'COP '+_z215Cop(Z218.pend.dif):'US$ '+_ec2(Z218.pend.dif))+' de “'+esc4(Z218.pend.con)+'”'
    +'<button type="button" class="z-btn sm" data-z218="pasar">Pasar a la semana siguiente</button>'+(Z218.pend.fx?'':'<button type="button" class="z-btn sm" data-z218="dejar">Dejar así</button>')
    +'<button type="button" class="z-btn q sm" data-z218="cancel">Cancelar</button></div>':'';
  const hoy=_p14Iso(TODAY), monD=x.bol==='COP'?'COP':'USD';
  const sel=(id,v)=>'<select class="z-in" id="'+id+'"><option'+(v==='COP'?' selected':'')+'>COP</option><option value="USD"'+(v!=='COP'?' selected':'')+'>US$</option></select>';
  const llego=x.d==='c'&&c?'<div class="z218-f"><b>Llegó plata</b><input class="z-in n" id="z218m" placeholder="monto" inputmode="decimal">'+sel('z218mon',monD)+'<input class="z-in" type="date" id="z218f" value="'+hoy+'"><button type="button" class="z-btn" data-z218="cobro">Guardar</button></div>':'';
  const cuota=c&&c.act!=='base'?'<div class="z218-f"><b>+ Cuota esta semana</b><input class="z-in" id="z218qc" placeholder="concepto" value="'+(x.cta==='ex'?'Extras':'')+'"><input class="z-in n" id="z218qm" placeholder="monto" inputmode="decimal">'+sel('z218qmon',monD)+'<button type="button" class="z-btn" data-z218="cuota">Agregar</button></div>':'';
  const cargo=x.d==='c'&&c?'<div class="z218-f"><b>+ Cargo al estado de cuenta</b><input class="z-in" id="z218cc" placeholder="concepto"><input class="z-in n" id="z218cm" placeholder="US$" inputmode="decimal"><input class="z-in" type="date" id="z218cv" value="'+hoy+'"><button type="button" class="z-btn" data-z218="cargo">Agregar</button></div>':'';
  const precios=x.cta==='mg'?_z218Precios(c.n):'';
  const err=Z218.err?'<div class="z218-err">'+esc4(Z218.err)+'</div>':'';
  const sw=c&&!x.extra?'<label class="z218-sw"><input type="checkbox" data-z218="caja"'+(c.enCaja?' checked':'')+'> Cuenta en la Caja'+(x.cta?' (las dos cuentas)':'')+'</label>':'';
  const links=(c&&x.d==='c'?'<a href="#" data-z218="ec">Estado de cuenta</a>':'')+(c?'<a href="#" data-z218="plan">Plan completo</a>':'')+(x.bk?'<a href="#" data-z218="fijos">Fijos e impuestos</a>':'');
  return '<div class="z218-p" id="z218p"><div class="z218-ph"><b>'+esc4(x.n)+'</b>'+_z26tag('idle',_z218Regla(x))+(x.bol?_z215Chip(x.bol):'')+'<span class="z-sp"></span>'+sw+'</div>'
    +'<div class="z218-wk">'+Array.from({length:6},(v,k)=>chip(w0+k)).join('')+'</div>'
    +(rows||'<div class="z218-vac">Nada en esta semana. Suelta aquí una cuota de otra semana.</div>')+pd
    +(atr?'<div class="z218-sub">Vencido sin programar · no cuenta en la Caja hasta que lo pases a una semana</div>'+atr:'')
    +err+llego+cuota+cargo+precios+(links?'<div class="z218-lk">'+links+'</div>':'')+'</div>'; }
function _z218Precios(cli){ const L=(EQ||[]).filter(e=>e.cliente===cli&&_z217CtaF({tipo:'eq',reg:ECP[kOf(e)]||{}})==='mg'&&typeof prEstado==='function'&&['sin','provisional'].includes(prEstado(e)));
  if(!L.length) return '';
  return '<details class="z218-pr"><summary>Precios de pedidos sin factura ('+L.length+')</summary><div class="z218-prt">'
    +L.map(e=>'<div class="z218-prr"><span><b>'+esc4(e.derrame||e.ordenId||'')+'</b> '+esc4(e.proj||'')+'</span><span class="z-mut">'+(prEstado(e)==='sin'?'sin precio':'provisional')+'</span>'
      +'<input class="z-in n" data-z218="precio" data-k="'+esc4(kOf(e))+'" value="'+(precioVenta(e)>0?_ec2(precioVenta(e)):'')+'" placeholder="US$" aria-label="Precio"></div>').join('')+'</div></details>'; }
function _z218HTML(){ let DD; try{ DD=_z218Datos(); }catch(e){ console.warn('v2.18 control',e); return ''; }
  const i=DD.i, D=DD.D, ini=addD(_v3L0(),7*i), fin=addD(ini,6), E=DD.C.filter(x=>x.d==='c'), S=DD.C.filter(x=>x.d==='p'), x=DD.C.find(y=>y.id===Z218.sel);
  return '<section class="z-box z218" id="z218"><div class="z-bh"><h3>Control</h3><span class="z218-nav"><button type="button" class="z-btn sm" data-z218="sem" data-i="'+(i-1)+'"'+(i<=0?' disabled':'')+' aria-label="Semana anterior">‹</button>'
    +'<b>'+(i===0?'Esta semana':'Semana')+' · '+_z216Dia(_p14Iso(ini))+' al '+_z216Dia(_p14Iso(fin))+'</b><button type="button" class="z-btn sm" data-z218="sem" data-i="'+(i+1)+'"'+(i>=11?' disabled':'')+' aria-label="Semana siguiente">›</button></span>'
    +'<span class="z-sp"></span><span class="z-def">cada circuito en su moneda</span></div>'
    +_z218Kpi(D)+'<div class="z218-cols"><div><div class="z218-h">Entra</div>'+E.map(_z218Card).join('')+'</div><div><div class="z218-h">Sale</div>'+S.map(_z218Card).join('')+'</div></div>'
    +(x?_z218Panel(x,DD):'')+'</section>'; }
function _z218Pintar(){ const s=document.getElementById('z218'); if(!s) return; const t=document.createElement('div'); t.innerHTML=_z218HTML(); if(t.firstElementChild) s.replaceWith(t.firstElementChild); }
/* ---- en el Tablero, debajo del sankey ---- */
const _v2TableroAntes218=_v2Tablero;
_v2Tablero=function(){ const r=_v2TableroAntes218.apply(this,arguments);
  try{ const sk=document.getElementById('z27Sk'); if(sk&&!document.getElementById('z218')){ const t=document.createElement('div'); t.innerHTML=_z218HTML(); if(t.firstElementChild) sk.after(t.firstElementChild); } }catch(e){ console.warn('v2.18 control',e); }
  return r; };
/* ---- acciones ---- */
function _z218Snap(){ return JSON.stringify({PLANES,PLANCHINA,PROM,CXPMIO,GASTOS,FINK:(typeof FINK!=='undefined'?FINK:null),ECX,ECP,ECA}); }
function _z218Hecho(msg,snap){ Z218.err=''; try{ ZA.cache=null; }catch(e){} _z27HechoFn(msg,()=>{ const o=JSON.parse(snap); PLANES=o.PLANES; PLANCHINA=o.PLANCHINA; PROM=o.PROM; CXPMIO=o.CXPMIO; GASTOS=o.GASTOS;
  if(o.FINK) FINK=o.FINK; ECX=o.ECX; ECP=o.ECP; ECA=o.ECA; try{ ZA.cache=null; }catch(e){} guardar4(); });
  try{ ZA.cache=null; }catch(e){} }
function _z218Err(t){ Z218.err=t; _z218Pintar(); }
function _z218Sel(){ return _z218Circuitos().find(y=>y.id===Z218.sel)||null; }
function _z218Iso(i){ const d=addD(_v3L0(),7*i); return _p14Iso(i===0&&d<TODAY?TODAY:d); }
function _z218Mover(r,j){ const o=Z218.rows[r]; if(!o||!o.ed||j<0||j>11) return; Z218.pend=null; Z218.err='';
  _z216Fecha(o.ed,_v3Mover(o.f||_z218Iso(Z218.i),j),'Pasa a la semana del '+_z216Dia(_p14Iso(addD(_v3L0(),7*j)))); }
function _z218Monto(r,val){ const o=Z218.rows[r]; if(!o||!o.ed) return; const v=_z27Num(val), x=_z218Sel();
  if(!isFinite(v)||v<0){ _z218Err('Escribe un monto válido'); return; } if(Math.abs(v-o.m)<0.005) return;
  if(v<o.m){ Z218.pend={cid:x&&x.id,r,v,dif:o.m-v,con:o.con||'',cop:o.mon==='COP',fx:o.ed.tipo==='fx'}; Z218.err=''; _z218Pintar(); return; }
  if(o.ed.tipo!=='lin'){ _z218Err('Una factura no puede ser mayor que su saldo'); return; }
  const c=_v3Cp(o.ed.cp); if(!c) return; const s=_z218Snap();
  _v3LinSet(c,c.act,o.ed.id,o.ed.cop?'cop':'m',o.ed.cop?Math.round(v):_z213r2(v)); _z218Hecho('Cuota en '+(o.ed.cop?'COP '+_z215Cop(v):'US$ '+_ec2(v)),s); }
function _z218Pend(acc){ const P=Z218.pend; Z218.pend=null; if(!P||acc==='cancel'){ _z218Pintar(); return; } const o=Z218.rows[P.r]; if(!o||!o.ed){ _z218Pintar(); return; }
  if(acc==='pasar') return void _z216Parcial(o.ed,o.f,String(P.v),o.m);
  if(acc==='dejar'&&o.ed.tipo==='lin'){ const c=_v3Cp(o.ed.cp); if(!c) return; const s=_z218Snap();
    if(P.v<0.005) _v3LinDel(c,c.act,o.ed.id); else _v3LinSet(c,c.act,o.ed.id,o.ed.cop?'cop':'m',o.ed.cop?Math.round(P.v):_z213r2(P.v));
    _z218Hecho(P.v<0.005?'Cuota quitada':'Cuota en '+(o.ed.cop?'COP '+_z215Cop(P.v):'US$ '+_ec2(P.v)),s); } }
function _z218Pagada(r){ const o=Z218.rows[r], x=_z218Sel(); if(!o||!x||!x.c) return; const c=x.c, hoy=_p14Iso(TODAY);
  if(o.ed&&o.ed.tipo==='fx') return void _z2131FxPag(_v3Cp('pago:'+o.ed.acre),o.ed.id,true);
  if(o.ed&&o.ed.tipo==='lin'){ const s=_z218Snap(), m=o.ed.cop?_z213r2(o.m/_z213Trm()):_z213r2(o.m);
    if(z27Pagar(c.id,o.ed.id,{m,f:hoy,medio:'banco',ref:'Control'})) _z218Hecho('Pagada: '+(o.con||'cuota')+' · sale como "Ya salió"',s); return; }
  if(c.id==='pago:otros'&&typeof FINK!=='undefined'){ const n=+((o.con||'').match(/cuota (\d+)/i)||[])[1], ord=((o.con||'').match(/(CO:[\w:]+)/)||[])[1];
    const op=(FINK.ops||[]).find(p=>!ord||p.orden===ord); if(!op||!op.cuotas||!op.cuotas[n-1]) return void _z218Err('No encontré esa cuota de Finkargo');
    const s=_z218Snap(); op.cuotas[n-1].pagada=true; fkSync(); _z218Hecho('Finkargo: cuota '+n+' pagada',s); } }
function _z218Cobro(){ const x=_z218Sel(); if(!x||!x.c) return; const g=id=>{ const n=document.getElementById(id); return n?n.value:''; };
  const m=_z27Num(g('z218m')), mon=g('z218mon')==='COP'?'COP':'USD', f=g('z218f')||_p14Iso(TODAY);
  if(!(m>0)) return void _z218Err('Escribe el monto que llegó');
  const trm=mon==='COP'?(_z2132TrmDia(f)||_p14Trm()):null, usd=mon==='COP'?_z213r2(m/trm):_z213r2(m);
  const a=z27Cobrar(x.c.id,{m:usd,f,cop:mon==='COP'?Math.round(m):null,trm:trm?Math.round(trm*100)/100:null,nota:'Control',cta:x.cta||undefined}); if(!a) return;
  Z218.err=''; _z27HechoFn('Llegó '+(mon==='COP'?'COP '+_z215Cop(m):'US$ '+_ec2(m))+' de '+x.n+' · abonado a su estado de cuenta',()=>_z27DesCobrar(a)); }
function _z218Cuota(){ const x=_z218Sel(); if(!x||!x.c||x.c.act==='base') return; const g=id=>{ const n=document.getElementById(id); return n?n.value:''; };
  const con=(g('z218qc')||'').trim(), m=_z27Num(g('z218qm')), cop=g('z218qmon')==='COP';
  if(!con) return void _z218Err('Escribe el concepto de la cuota'); if(!(m>0)) return void _z218Err('Escribe el monto de la cuota');
  const c=x.c, s=_z218Snap(), iso=_z218Iso(Z218.i), usd=cop?_z213r2(m/_z213Trm()):_z213r2(m); let id=null;
  Z213.mudo++; try{ id=_v3LinAdd(c,c.act,iso,usd,con); if(cop&&id){ const r=_z213Raw(c,c.act,id); if(r){ r.mon='COP'; r.cop=Math.round(m); } } } finally{ Z213.mudo--; }
  if(!id) return void _z218Err('No pude agregar la cuota');
  try{ _z213Log(c,{v:c.act,id,n:con,k:'add',a:{f:iso,m:usd,cop:cop?Math.round(m):null}}); }catch(e){}
  _z218Hecho('Cuota agregada: '+con+' · '+(cop?'COP '+_z215Cop(m):'US$ '+_ec2(m)),s); }
function _z218Cargo(){ const x=_z218Sel(); if(!x||!x.c) return; const g=id=>{ const n=document.getElementById(id); return n?n.value:''; };
  const con=(g('z218cc')||'').trim(), m=_z27Num(g('z218cm')), v=g('z218cv')||'';
  if(!con) return void _z218Err('Escribe el concepto del cargo'); if(!(m>0)) return void _z218Err('Escribe el valor del cargo en US$');
  const s=_z218Snap(), id='ecx'+((typeof _gidNuevo==='function')?_gidNuevo().replace(/^sp/,''):Date.now().toString(36));
  const r={id,cliente:x.c.n,tipo:'cargo',pedido:con,equipo:'',proyecto:'',etd:'',valor:_z213r2(m),abonado:0,vence:v,nota:'Control',tercero:'',pagoT:false}; if(x.cta) r.cta=x.cta;
  ECX.push(r); _z218Hecho('Cargo agregado al estado de cuenta: '+con+' · US$ '+_ec2(m),s); }
function _z218Precio(k,val){ const e=(EQ||[]).find(y=>kOf(y)===k); if(!e) return; const v=_z27Num(val); if(!isFinite(v)||v<0) return void _z218Err('Escribe un precio válido');
  const de=precioVenta(e); if(!_prPoner(e,v,'Control')) return; try{ sincronizarPrecios(); }catch(err){}
  _z27HechoFn((e.derrame||k)+': precio US$ '+_ec2(v),()=>{ _prPoner(e,de,'Deshacer'); try{ sincronizarPrecios(); }catch(err){} }); }
document.addEventListener('click',e=>{ const t=e.target&&e.target.closest&&e.target.closest('[data-z218]'); if(!t||!t.closest('#z218')) return; const a=t.dataset.z218;
  try{
    if(a==='sel'){ Z218.sel=Z218.sel===t.dataset.id?null:t.dataset.id; Z218.pend=null; Z218.err=''; _z218Pintar(); return; }
    if(a==='sem'){ Z218.i=Math.max(0,Math.min(11,+t.dataset.i)); Z218.pend=null; _z218Pintar(); return; }
    if(a==='wk'){ Z218.i=+t.dataset.w; Z218.pend=null; _z218Pintar(); return; }
    if(a==='mv'){ const o=Z218.rows[+t.dataset.r]; if(!o) return; const w=o.f?_v3Wk(o.f):Z218.i; return void _z218Mover(+t.dataset.r,Math.max(0,(w<0?Z218.i:w))+(+t.dataset.d)); }
    if(a==='pag') return void _z218Pagada(+t.dataset.r);
    if(a==='pasar'||a==='dejar'||a==='cancel') return void _z218Pend(a);
    if(a==='cobro') return void _z218Cobro();
    if(a==='cuota') return void _z218Cuota();
    if(a==='cargo') return void _z218Cargo();
    if(a==='ec'||a==='plan'||a==='fijos'){ e.preventDefault(); const x=_z218Sel(); if(!x) return;
      if(a==='ec'){ navTo('clientes'); ECSEL=x.c.n; try{ Z217.vista=x.cta==='ex'?'ex':'mg'; Z2171.libres=false; }catch(err){} renderClientes(); return; }
      if(a==='plan'){ Z213.vista='cuotas'; Z213.cp=x.c.id; Z213.marc={}; navTo('planes'); renderPlanes(); return; }
      navTo('porpagar'); return; }
  }catch(err){ console.warn('v2.18',err); } });
document.addEventListener('change',e=>{ const t=e.target; if(!t||!t.dataset||!t.dataset.z218||!t.closest('#z218')) return; const a=t.dataset.z218;
  try{
    if(a==='m') return void _z218Monto(+t.dataset.r,t.value);
    if(a==='caja'){ const x=_z218Sel(); if(!x||!x.c) return; const on=t.checked, id=x.c.id; v3EnCaja(id,on);
      return void _z27HechoFn(x.n+(on?' vuelve a la Caja':' sale de la Caja (no se borra nada)'),()=>v3EnCaja(id,!on)); }
    if(a==='precio') return void _z218Precio(t.dataset.k,t.value);
  }catch(err){ console.warn('v2.18',err); } });
document.addEventListener('keydown',e=>{ if(e.key!=='Enter') return; const t=e.target; if(!t||!t.closest||!t.closest('#z218')) return;
  if(t.id==='z218m') return void _z218Cobro(); if(t.id==='z218qm'||t.id==='z218qc') return void _z218Cuota(); if(t.id==='z218cm'||t.id==='z218cc') return void _z218Cargo(); });
document.addEventListener('dragstart',e=>{ const r=e.target&&e.target.closest&&e.target.closest('#z218 .z218-r[data-z218r]'); if(!r) return; Z218.drag=+r.dataset.z218r; try{ e.dataTransfer.setData('text/plain',r.dataset.z218r); e.dataTransfer.effectAllowed='move'; }catch(err){} });
document.addEventListener('dragover',e=>{ const w=e.target&&e.target.closest&&e.target.closest('#z218 .z218-w'); if(!w||Z218.drag==null) return; e.preventDefault();
  document.querySelectorAll('#z218 .z218-w.drop').forEach(x=>{ if(x!==w) x.classList.remove('drop'); }); w.classList.add('drop'); });
document.addEventListener('dragleave',e=>{ const w=e.target&&e.target.closest&&e.target.closest('#z218 .z218-w'); if(w&&!w.contains(e.relatedTarget)) w.classList.remove('drop'); });
document.addEventListener('drop',e=>{ const w=e.target&&e.target.closest&&e.target.closest('#z218 .z218-w'); if(!w||Z218.drag==null) return; e.preventDefault(); const r=Z218.drag; Z218.drag=null; _z218Mover(r,+w.dataset.w); });
document.addEventListener('dragend',()=>{ Z218.drag=null; document.querySelectorAll('#z218 .z218-w.drop').forEach(x=>x.classList.remove('drop')); });

/* ---- Planes › Semana desaparece (2a): su lugar es el Control ---- */
const _z213SegAntes218=_z213Seg;
_z213Seg=function(){ return _z213SegAntes218.apply(this,arguments).replace(/<button type="button" data-z216="vista"[^>]*>Semana<\/button>/,''); };
const _renderPlanesAntes218=renderPlanes;
renderPlanes=function(){ if(typeof Z213!=='undefined'&&Z213.vista==='sem') Z213.vista='cuotas'; return _renderPlanesAntes218.apply(this,arguments); };
z216Abrir=function(i){ Z218.i=Math.max(0,Math.min(11,+i||0)); navTo('hoy'); try{ _v2Tablero(); }catch(e){}
  const s=document.getElementById('z218'); if(s) try{ s.scrollIntoView({block:'start'}); }catch(e){} };
