/* ===================================================================
   v2.16 · Planes › Semana: ajustar fino lo que sale y entra en una semana
   Esteban (20-nov-2026): "un espacio donde pueda ver las cosas de la otra semana, que se paga según las reglas que tengo
   colocadas y los planes, y que pueda poner todo ahí para hacer los ajustes pequeños, igual que con los ingresos".
   Decidió (23-nov) 4a: va dentro de Planes; 5a: lo que no se paga esa semana pasa a la siguiente, y puede escoger otra semana.
   - Planes › Semana (Z213.vista='sem'): abre en la semana siguiente; ‹ › para moverse entre las 12 semanas.
   - Arriba, por moneda (v2.15): lo que entra, sale y el neto de la semana en pesos, en dólares y sin moneda.
   - Sale y Entra, línea por línea: cuotas de los planes y acuerdos, facturas de Magnum y TIBA (regla o fecha a mano),
     fijos e impuestos, lo que vence según Andrés sin plan, lo automático (contratos, Finkargo) y lo ya pagado o cobrado.
   - En cada línea que se puede cambiar: fecha, "Otra semana" (+7 días), "Mover a" una semana que escoja, monto parcial
     (lo que falta pasa a la semana siguiente) y, en las facturas, "Pagada". Lo vencido de clientes que no cuenta se trae con "Traer".
     Todo se guarda donde ya vive (cuota del acuerdo, fecha a mano o partes de la factura, fecha del fijo), con Deshacer.
   - Si algo de la Caja no tiene línea, sale como "Otros de la Caja" para que la semana sume lo mismo que la Caja.
   Estado: no agrega llaves (GASTOS[i].mover = {fecha original: fecha nueva}).
   =================================================================== */
var Z216={i:1};
/* fijos movidos de semana: la fecha de esa vez, sin cambiar el fijo */
const _gastoFechasAntes216=gastoFechas;
gastoFechas=function(g,hasta){ const D=_gastoFechasAntes216.apply(this,arguments), mv=(g&&g.mover&&typeof g.mover==='object')?g.mover:null; if(!mv) return D;
  return D.map(d=>{ const k=_p14Iso(d), n=mv[k]?_p14D(mv[k]):null; if(!n) return d; const x=new Date(n.getTime()); x._occ=k; return x; }).sort((a,b)=>a-b); };
function _z216Snap(){ return JSON.stringify({PLANES,PLANCHINA,PROM,CXPMIO,GASTOS}); }
function _z216Hecho(msg,snap){ _z27HechoFn(msg,()=>{ const o=JSON.parse(snap); PLANES=o.PLANES; PLANCHINA=o.PLANCHINA; PROM=o.PROM; CXPMIO=o.CXPMIO; GASTOS=o.GASTOS; try{ ZA.cache=null; }catch(e){} guardar4(); _p14Repintar(); renderPlanes(); });
  try{ ZA.cache=null; }catch(e){} renderPlanes(); }
const _z216Dia=iso=>{ const d=_p14D(iso); return d?_p14F(d):''; };
const _z216Mas=(iso,n)=>{ const d=_p14D(iso)||TODAY; let x=addD(d,n); if(x<TODAY) x=TODAY; return _p14Iso(x); };
/* ---- las líneas de la semana i ---- */
function _z216Lineas(i){ const L0=_v3L0(), ini=addD(L0,7*i), fin=addD(ini,6), T=_p14Trm(), out=[], atr=[];
  const wk=iso=>{ const w=_v3Wk(iso); return w==null?null:w; };
  const push=(o)=>{ o.key=o.key||''; o.mon=o.mon||'USD'; out.push(o); };
  _v3Cps().forEach(c=>{
    if(c.act!=='base'){ const V=_z27Vista(c), pc=_z213EnPC(c,c.act);
      V.L.forEach(x=>{ const l=x.l, pend=+x.e.pend||0; if(pend<=0.5||!l.f) return; const w=wk(l.f), cop=_z2132EsCop(l), cub=pend<(+l.m||0)-0.5;
        const m=cop?(cub?Math.min(+l.cop,Math.round(pend*_z213Trm())):Math.round(+l.cop)):_z213r2(pend);
        const o={dir:c.dir,key:c.id,c,n:c.n,con:(pc?'Giro a China':(_z213Con(l)||'Cuota'))+(c.dir==='p'&&w<0?' · atrasada, del '+_z216Dia(l.f):'')+(cub?' · lo que falta':''),or:c.dir==='c'?'Acuerdo':'Plan',f:l.f,mon:cop?'COP':'USD',m,ed:{tipo:'lin',cp:c.id,id:l.id,cop,parcial:!cub&&!pc,pc},est:x.e.t};
        if(c.dir==='c'&&w<0){ atr.push(o); return; }
        if((w<0?0:w)===i) push(o); }); return; }
    if(c.tipo==='Regla'&&(c.prov==='magnum'||c.prov==='tiba')){
      _z2131Fx(c).forEach(x=>{ if(x.pag||x.fuera) return; if(wk(x.iso)!==i) return;
        push({dir:'p',key:c.id,c,n:c.n,con:'Factura '+x.id+(x.vence?' · vence '+_z216Dia(x.vence):''),or:x.plan?'A mano':(x.partes?'En partes':'Regla'),f:x.iso,mon:x.cop!=null?'COP':'USD',m:x.cop!=null?x.cop:+x.f.saldo,
          ed:x.partes?null:{tipo:'fx',acre:c.prov,id:x.id,parcial:true}}); });
      return; }
    if(c.dir==='p'&&_V3PROV[c.prov]) return;   /* China sin plan: abajo, con lo de Andrés */
    _v3Act(c).forEach(l=>{ if(!(l.m>0.005)||!l.f) return; const w=wk(l.f);
      const o={dir:c.dir,key:c.id,c,n:c.n,con:l.c||'Automático',or:c.tipo==='Contrato'?'Contrato':'Automático',f:l.f,mon:'USD',m:_z213r2(l.m),ed:null};
      if(c.dir==='c'&&w<0){ o.auto=true; atr.push(o); return; } if((w<0?0:w)===i) push(o); }); });
  /* China: lo que vence según Andrés y el plan no cubre (lo mismo que cuenta la Caja; sin lo que está en standby) */
  try{ const X=p14Calc('pago'), NP=X.natProv||{};
    ['eagle','nexus','comp'].forEach(k=>{ const v=+((NP[k]||[])[i])||0; if(v<0.5) return; const c=_v3Cp('pago:'+k);
      push({dir:'p',key:'pago:'+k,c,n:c?c.n:_V3PROV[k],con:'Vence según Andrés, sin plan',or:'Andrés',f:'',mon:'USD',m:_z213r2(v),ed:null,sinFecha:true}); }); }catch(e){ console.warn('v2.16',e); }
  /* fijos e impuestos */
  (GASTOS||[]).forEach(g=>{ const c=_gCOP(g); if(c==null) return;
    gastoFechas(g,fin).forEach(d=>{ const dd=d<TODAY?TODAY:d; if(dd<ini||dd>fin) return; const occ=d._occ||_p14Iso(d);
      push({dir:'p',key:'fijos',n:g.rubro,con:(g.grupo||'Fijo')+(d._occ?' · era el '+_z216Dia(d._occ):''),or:d._occ?'Movido':(_gSeccion(g)==='fijos'?'Fijo':'Impuesto'),f:_p14Iso(dd),mon:g.moneda==='USD'?'USD':'COP',m:g.moneda==='USD'?+g.monto:c,ed:{tipo:'gasto',gid:g.id,occ}}); }); });
  return {out,atr,ini,fin,T}; }
/* lo de la Caja que no tiene línea (4x1000, ya pagado o cobrado, cargos sueltos…) */
function _z216Caja(i){ const X=p14Calc('pago'), R=X.R, it=[];
  ['imp','ext','sole','china','mag','tiba','otros','fij'].forEach(k=>((R[k]&&R[k].it[i])||[]).forEach(x=>{ const t=''+(x.txt||''); if(/^4x1000|^Ya (salió|entró) · /.test(t)) it.push({k,txt:t,usd:+x.usd||0}); })); return it; }
function _z216Datos(i){ const D=_z216Lineas(i), T=D.T, P=_z215Bol(), bol=k=>_z215Mon(k);
  /* lo ya pagado o cobrado y el 4x1000 entran como líneas fijas */
  const cps=_v3Cps();
  _z216Caja(i).forEach(x=>{ const ent=/^Ya entró/.test(x.txt)||x.k==='ext'||x.k==='sole', sg=x.txt.split(' · '), cp=cps.find(c=>c.n===sg[1]&&c.dir===(ent?'c':'p'));
    const key=x.k==='imp'?'fijos':(cp?cp.id:(x.k==='mag'?'pago:magnum':(x.k==='tiba'?'pago:tiba':(x.k==='otros'?'pago:otros':(ent?'cobro:'+(sg[1]||''):'')))));
    const cm=x.txt.match(/COP ([\d,]+)/), copv=cm?+cm[1].replace(/,/g,''):null;
    D.out.push({dir:ent?'c':'p',key,n:x.k==='imp'?'4x1000':(sg[1]||''),con:x.k==='imp'?x.txt:sg.slice(2).join(' · '),or:x.k==='imp'?'Automático':(ent?'Ya entró':'Ya salió'),f:'',mon:x.k==='imp'||copv?'COP':'USD',m:x.k==='imp'?Math.round(x.usd*T):(copv||x.usd),ed:null,ya:true}); });
  /* a la moneda de su contraparte */
  const enBol=o=>{ const b=bol(o.key)||''; o.bol=b; o.v=b==='COP'?(o.mon==='COP'?o.m:o.m*T):(o.mon==='COP'?o.m/T:o.m); return o; };
  D.out.forEach(enBol); D.atr.forEach(enBol);
  /* cuadre contra la Caja de esa semana */
  const tot={}; ['COP','USD',''].forEach(b=>{ const B=P.B[b]; tot[b]={e:B.e[i]||0,s:B.s[i]||0};
    ['c','p'].forEach(d=>{ const suma=D.out.filter(o=>o.bol===b&&o.dir===d).reduce((a,o)=>a+o.v,0), caja=d==='c'?tot[b].e:tot[b].s, dif=caja-suma;
      if(Math.abs(dif)>(b==='COP'?5000:1)) D.out.push({dir:d,key:'',bol:b,n:'Otros de la Caja',con:'sin línea propia (ver Caja)',or:'Caja',f:'',mon:b==='COP'?'COP':'USD',m:dif,v:dif,ed:null,ya:true}); }); });
  D.P=P; D.tot=tot; D.i=i; return D; }
/* ---- pintar ---- */
function _z216Fmt(mon,v){ return mon==='COP'?'COP '+_z215Cop(v):'US$ '+_ec2(v); }
function _z216Fila(o,i,N){ const ed=o.ed, id=esc4(JSON.stringify(ed||{})), sel=ed?'<select class="z-in" data-z216="mover" data-ed="'+id+'" data-f="'+esc4(o.f)+'" aria-label="Mover a otra semana"><option value="">Mover a…</option>'
    +Array.from({length:12},(x,j)=>j).filter(j=>j!==i).map(j=>'<option value="'+j+'">'+_v3Lab(j)+'</option>').join('')+'</select>':'';
  const ch=o.bol==='COP'?_z215Chip('COP'):(o.bol==='USD'?_z215Chip('USD'):'<span class="z-tag idle">sin moneda</span>');
  const ori={Plan:'idle',Acuerdo:'idle',Regla:'idle','A mano':'warn',Movido:'warn','En partes':'warn',Fijo:'idle',Impuesto:'idle',Andrés:'info',Contrato:'idle',Automático:'idle','Ya salió':'ok','Ya entró':'ok',Caja:'idle'}[o.or]||'idle';
  const otra=o.bol&&((o.bol==='COP')!==(o.mon==='COP'))?'<span class="z13-nota">en '+(o.bol==='COP'?'pesos':'dólares')+' a la TRM de hoy: '+_z216Fmt(o.bol,o.v)+'</span>':'';
  return '<tr'+(o.ya?' class="z216-ya"':'')+'><td><b>'+esc4(o.n)+'</b><span class="z13-nota">'+esc4(o.con)+'</span></td><td>'+_z26tag(ori,o.or)+' '+ch+'</td>'
    +'<td>'+(ed&&!o.sinFecha?'<input class="z-in" type="date" data-z216="f" data-ed="'+id+'" value="'+esc4(o.f)+'" aria-label="Fecha">':(o.f&&!o.sinFecha?_z216Dia(o.f):'—'))+'</td>'
    +'<td class="n">'+(ed&&ed.parcial?'<span class="z13-mon"><span class="z13-usd">'+(o.mon==='COP'?'COP':'US$')+'</span><input class="z-in n" type="text" inputmode="decimal" data-z216="m" data-ed="'+id+'" data-f="'+esc4(o.f)+'" data-tot="'+o.m+'" value="'+(o.mon==='COP'?_z215Cop(o.m):_ec2(o.m))+'" aria-label="Monto de esta semana"></span>'
      :'<b>'+_z216Fmt(o.mon,o.m)+'</b>')+otra+'</td>'
    +'<td class="n"><span class="z-acc">'+(ed?'<button type="button" class="z-btn sm" data-z216="otra" data-ed="'+id+'" data-f="'+esc4(o.f)+'">Otra semana</button>'+sel:'')
      +(ed&&ed.tipo==='fx'?'<button type="button" class="z-btn sm" data-z216="pag" data-ed="'+id+'">Pagada</button>':'')
      +(o.traer?'<button type="button" class="z-btn sm" data-z216="traer" data-ed="'+esc4(JSON.stringify(o.traer))+'" data-f="'+esc4(o.f)+'">Traer a esta semana</button>':'')
      +(!ed&&o.c&&o.c.id&&!o.ya&&!o.traer?'<button type="button" class="z-btn q sm" data-z216="ir" data-cp="'+esc4(o.c.id)+'">Abrir en Planes</button>':'')+'</span></td></tr>'; }
function _z216HTML(){ const N=12; let i=Z216.i; if(!(i>=0&&i<N)) i=Z216.i=1;
  const D=_z216Datos(i), P=D.P, T=D.T, H=i=>_v3Lab(i);
  const kp=(b,t)=>{ const x=D.tot[b], n=x.e-x.s, fm=b==='COP'?(v=>'COP '+_z215Cop(v)):(v=>'US$ '+_z215U(v));
    if(Math.abs(x.e)<0.5&&Math.abs(x.s)<0.5) return '';
    return '<div class="z216-k '+(b==='COP'?'cop':(b==='USD'?'usd':'sin'))+'"><span class="lb">'+t+' · neto</span><b class="'+(n<0?'neg':'')+'">'+(n<0?'−':'+')+fm(Math.abs(n)).replace(/^(COP|US\$) /,'$1 ')+'</b><span class="s">entra '+fm(x.e)+' · sale '+fm(x.s)+'</span></div>'; };
  const totU=D.tot.COP.e/T-D.tot.COP.s/T+(D.tot.USD.e-D.tot.USD.s)+(D.tot[''].e-D.tot[''].s);
  const ord=(a,b)=>(a.ya?1:0)-(b.ya?1:0)||(a.f||'9').localeCompare(b.f||'9')||(''+a.n).localeCompare(''+b.n);
  const sale=D.out.filter(o=>o.dir==='p').sort(ord), ent=D.out.filter(o=>o.dir==='c').sort(ord), atr=D.atr.map(o=>Object.assign({},o,{traer:o.auto?null:o.ed,ed:null})).sort(ord);
  const tabla=(t,L,vac)=>'<section class="z-box z216-b"><div class="z-wrap"><table class="z-t z216-t"><thead><tr><th>'+t+'</th><th>Origen</th><th>Fecha</th><th class="n">Monto</th><th></th></tr></thead><tbody>'
    +(L.length?L.map(o=>_z216Fila(o,i,N)).join(''):'<tr><td colspan="5" class="z-mut">'+vac+'</td></tr>')+'</tbody></table></div></section>';
  const atrT=atr.length?'<section class="z-box z216-b"><div class="z-wrap"><table class="z-t z216-t"><thead><tr><th>Vencido de clientes que no cuenta</th><th>Origen</th><th>Fecha</th><th class="n">Monto</th><th></th></tr></thead><tbody>'
    +atr.map(o=>_z216Fila(o,i,N)).join('')+'</tbody></table></div>'
    +'<div class="z-bf">No cuentan en la Caja hasta que los programes. "Traer" los pone en esta semana.</div></section>':'';
  const head='<div class="z-ph"><h2>Planes</h2>'+_z213Seg()+'<span class="z-sp"></span><span class="z216-nav"><button type="button" class="z-btn sm" data-z216="sem" data-i="'+(i-1)+'"'+(i<=0?' disabled':'')+' aria-label="Semana anterior">‹</button>'
    +'<b>Semana del '+_z216Dia(_p14Iso(D.ini))+' al '+_z216Dia(_p14Iso(D.fin))+(i===0?' · esta semana':(i===1?' · la próxima':''))+'</b><button type="button" class="z-btn sm" data-z216="sem" data-i="'+(i+1)+'"'+(i>=N-1?' disabled':'')+' aria-label="Semana siguiente">›</button></span></div>';
  return head+'<div class="z216-ks">'+kp('COP','Pesos')+kp('USD','Dólares')+kp('','Sin moneda')
    +'<div class="z216-k tot"><span class="lb">Total ≈ US$ · neto</span><b class="'+(totU<0?'neg':'')+'">'+(totU<0?'−':'+')+'US$ '+_z215U(Math.abs(totU))+'</b><span class="s">pesos a la TRM de hoy ('+fmtUSDs(T)+')</span></div></div>'
    +tabla('Sale',sale,'Nada sale esta semana.')+tabla('Entra',ent,'Nada entra esta semana.')+atrT
    +'<div class="z-bf z216-f">Lo que cambias aquí se guarda donde ya vive: la cuota del acuerdo, la fecha a mano o las partes de la factura, la fecha del fijo. La Caja, Planes y el Excel de trabajo dicen lo mismo. Todo tiene Deshacer.</div>'; }
/* ---- acciones ---- */
function _z216Fecha(ed,iso,msg){ if(!ed||!iso) return false; const s=_z216Snap(); let ok=false;
  if(ed.tipo==='lin'){ const c=_v3Cp(ed.cp); if(c&&_v3Lin(c,c.act).some(l=>l.id===ed.id)){ _v3LinSet(c,c.act,ed.id,'f',iso); ok=true; } }
  else if(ed.tipo==='fx'){ cxpPlan(ed.acre,ed.id,iso); ok=true; }
  else if(ed.tipo==='gasto'){ const g=(GASTOS||[]).find(x=>x.id===ed.gid); if(g){ g.mover=(g.mover&&typeof g.mover==='object')?g.mover:{}; if(iso===ed.occ) delete g.mover[ed.occ]; else g.mover[ed.occ]=iso; if(!Object.keys(g.mover).length) delete g.mover; ok=true; } }
  if(ok) _z216Hecho(msg||('Pasa al '+_z216Dia(iso)),s); return ok; }
function _z216Parcial(ed,f,val,tot){ const v=_z27Num(val); if(!isFinite(v)||v<0||Math.abs(v-tot)<0.005) return; if(v>tot+0.005){ z26Aviso('Ese monto es mayor que lo que hay esta semana'); renderPlanes(); return; }
  const s=_z216Snap(), sig=_z216Mas(f,7), resto=tot-v;
  if(ed.tipo==='lin'){ const c=_v3Cp(ed.cp); if(!c) return; const l=_v3Lin(c,c.act).find(x=>x.id===ed.id); if(!l) return;
    if(ed.cop){ _v3LinSet(c,c.act,ed.id,'cop',Math.round(v)); const nid=_v3LinAdd(c,c.act,sig,_z213r2(resto/_z213Trm()),(l.c||'')+' · resto'); if(nid){ const x=_z213Raw(c,c.act,nid); if(x){ x.mon='COP'; x.cop=Math.round(resto); } } }
    else { _v3LinSet(c,c.act,ed.id,'m',_z213r2(v)); _v3LinAdd(c,c.act,sig,_z213r2(resto),(l.c||'')+' · resto'); }
    if(v<0.005) _v3LinDel(c,c.act,ed.id); }
  else if(ed.tipo==='fx'){ const k=ed.acre+':'+ed.id; CXPMIO[k]=CXPMIO[k]||{}; if(v>0.005) CXPMIO[k].partes=[{fecha:f,monto:_z213r2(v)}]; CXPMIO[k].planFecha=sig; }
  else return;
  _z216Hecho('Esta semana '+(ed.cop||ed.tipo==='fx'&&tot>1e5?_z215Cop(v):_ec2(v))+'; el resto pasa al '+_z216Dia(sig),s); }
function _z216Ed(t){ try{ return JSON.parse(t.dataset.ed||'null'); }catch(e){ return null; } }
document.addEventListener('click',e=>{ const t=e.target.closest&&e.target.closest('[data-z216]'); if(!t||!t.closest('#v-planes')) return; const a=t.dataset.z216;
  try{
    if(a==='vista'){ Z213.vista='sem'; Z26.pop=null; renderPlanes(); return; }
    if(a==='sem'){ Z216.i=Math.max(0,Math.min(11,+t.dataset.i)); renderPlanes(); return; }
    if(a==='ir'){ Z213.vista='cuotas'; Z213.cp=t.dataset.cp; Z213.marc={}; renderPlanes(); return; }
    const ed=_z216Ed(t); if(!ed) return;
    if(a==='otra') return void _z216Fecha(ed,_z216Mas(t.dataset.f,7));
    if(a==='traer') return void _z216Fecha(ed,_v3Mover(t.dataset.f,Z216.i),'Queda en la semana del '+_z216Dia(_p14Iso(addD(_v3L0(),7*Z216.i))));
    if(a==='pag'&&ed.tipo==='fx'){ const c=_v3Cp('pago:'+ed.acre); if(c){ _z2131FxPag(c,ed.id,true); renderPlanes(); } return; }
  }catch(err){ console.warn('v2.16',err); } });
document.addEventListener('change',e=>{ const t=e.target; if(!t||!t.dataset||!t.dataset.z216||!t.closest('#v-planes')) return; const a=t.dataset.z216, ed=_z216Ed(t); if(!ed) return;
  try{
    if(a==='f'&&t.value) return void _z216Fecha(ed,t.value);
    if(a==='mover'&&t.value!=='') return void _z216Fecha(ed,_v3Mover(t.dataset.f,+t.value),'Pasa a la semana del '+_z216Dia(_p14Iso(addD(_v3L0(),7*(+t.value)))));
    if(a==='m') return void _z216Parcial(ed,t.dataset.f,t.value,+t.dataset.tot);
  }catch(err){ console.warn('v2.16',err); } });
/* el botón "Semana" junto a Cuotas y 12 semanas */
const _z213SegAntes216=_z213Seg;
_z213Seg=function(){ const h=_z213SegAntes216.apply(this,arguments), on=Z213.vista==='sem';
  let x=on?h.replace(/ class="on" aria-pressed="true"/g,' aria-pressed="false"'):h;
  return x.replace(/<\/div>$/,'<button type="button" data-z216="vista"'+(on?' class="on" aria-pressed="true"':' aria-pressed="false"')+'>Semana</button></div>'); };
const _renderPlanesAntes216=renderPlanes;
renderPlanes=function(){ const v=document.getElementById('v-planes'); if(!v) return; if(Z213.vista!=='sem') return _renderPlanesAntes216.apply(this,arguments);
  try{ _z213Eventos(v); }catch(e){}
  try{ v.innerHTML=_z216HTML(); }catch(e){ console.warn('v2.16 semana',e); Z213.vista='cuotas'; return _renderPlanesAntes216.apply(this,arguments); } };
/* desde la Caja: clic en el encabezado de una semana abre Planes › Semana en esa semana */
function z216Abrir(i){ Z216.i=i; Z213.vista='sem'; navTo('planes'); renderPlanes(); try{ window.scrollTo(0,0); }catch(e){} }
const _p14CajaAntes216=_p14Caja;
_p14Caja=function(){ let h=_p14CajaAntes216.apply(this,arguments);
  try{ h=h.replace(/(<table class="z-t" id="z2(?:6|15)Caja"><thead><tr><th>Concepto<\/th>)([\s\S]*?)(<\/tr><\/thead>)/,(m,a,b,c)=>{ let j=0;
      return a+b.replace(/<th class="n([^"]*)"([^>]*)>([^<]*)<\/th>/g,(mm,cl,at,tx)=>{ const k=j++; if(k>=12) return mm; return '<th class="n'+cl+'"'+at+'><button type="button" class="z216-th" onclick="z216Abrir('+k+')" title="Abrir esta semana en Planes › Semana">'+tx+'</button></th>'; })+c; }); }
  catch(e){ console.warn('v2.16 caja',e); }
  return h; };
