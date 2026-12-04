/* ===================================================================
   v2.22 · Fichas de clientes y proveedores (aprobadas con muestras el 2-dic-2026)
   Esteban: "que en ese apartado [Movimientos] pueda modificar TODO lo de su estado de cuenta", "agrega que me deje
   modificar el nombre del proyecto también", "y sí, autorizo esta versión de las fichas". Y antes: "cuando se salde la
   cuenta con un cliente se oculte, no del todo que se pierda en el código". La vista de afuera es la de tarjetas que aprobó.
   - Clientes, afuera: tres cifras de todos (esta semana, 4 semanas, vencido) y una tarjeta por cliente (próximo pago,
     por cobrar, franja de 8 semanas, % cobrado, último pago). Un cliente saldado no sale; "Ver saldados" lo muestra.
   - Cliente, adentro: próximo cobro / vencido (estado de cuenta) / pagado 30 días; "A qué corresponde cada cobro"
     (cuotas del plan, abonadas a lo más vencido de su cuenta); pestañas Pedidos y facturación (ver), Plan de pagos (ver)
     y Movimientos (modificar: proyecto, cuenta, precio, vencimiento, standby, abono, producto o cargo; cada cambio queda
     en el registro con el antes y el después y el último se deshace). Lo de antes del estado de cuenta (cuotas, ETD,
     plazo, precios calculados) queda dentro de Movimientos en "Más opciones".
   - Proveedor (Magnum y TIBA), adentro: pagar esta semana / vencido / pagado 30 días; "A qué corresponde cada pago"
     (facturas y anticipos, con file, BL y ETA si la cuota los trae); Facturas (ver), Plan de pagos (ver) y Movimientos
     (A tu favor, fecha de pago, valor de una cuota en pesos, pagar, + anticipo o cargo, registro).
   - Escribe en los mismos registros de siempre: ecSet, pcProj, z217Mover, prStandby, ecAbonoAplicar, ECX, _z216Fecha,
     _v3LinSet, _v3LinAdd, z27Pagar, cxpPagada.
   - Actualización preparada, paso "docsLinea": {tipo:'docsLinea', nombre, cp, f, dest, docs:[{doc,ref,bl,eta,cop}]}.
   Estado: no agrega llaves de primer nivel (el registro va en CONFIG.ecHist; los documentos, dentro de la cuota).
   =================================================================== */
var Z222={tab:{},cob:{},previo:true,ed:null,form:null,err:'',msg:'',open:{},exp:{},fmov:{},mexp:{},verSaldados:false,cta:{},pg:{}};
const _Z222NOM={magnum:'Magnum',tiba:'TIBA'};
function _z222Iso(d){ return d?(d instanceof Date?_p14Iso(d):String(d).slice(0,10)):''; }
function _z222Hora(){ return new Date().toTimeString().slice(0,5); }
const _z222P=(t,c)=>'<span class="z222-pill '+c+'">'+esc4(t)+'</span>';
const _z222N=(v,d)=>Number(v||0).toLocaleString('en-US',{minimumFractionDigits:d==null?2:d,maximumFractionDigits:d==null?2:d});
function _z222Hist(){ CONFIG.ecHist=Array.isArray(CONFIG.ecHist)?CONFIG.ecHist:[]; return CONFIG.ecHist; }
function _z222Anotar(o){ const H=_z222Hist(); o.id='h'+Date.now().toString(36)+H.length; o.f=_z221Hoy(); o.h=_z222Hora(); H.push(o); Z222.msg=''; return o; }
function _z222DeEnt(ent){ return _z222Hist().filter(x=>x.ent===ent); }
function _z222Todo(fn){ return (typeof _z217Con==='function')?_z217Con(null,fn):fn(); }
const _z222Tot=c=>{ try{ return _z222Todo(()=>ecTotales(c))||{}; }catch(e){ return {}; } };
const _z222Mas=k=>!!((typeof Z221!=='undefined'&&Z221.mas&&Z221.mas[k]));

/* ---------------- Clientes · afuera: tarjetas ---------------- */
function _z222Estado(c,s,T){ if(!(T.saldo>0.5)) return ['Pagado 100 %','ok']; if(s.venc.cop||s.venc.usd) return ['Vencido · '+_z221Dual(s.venc,true),'mal'];
  if(!s.n) return ['Sin fecha de pago','warn']; return ['Al día','ok']; }
function _z222Tarjetas(sel){ const me=document.getElementById('ecMeDeben'), grid=me&&me.querySelector('.cl-grid'); if(!grid) return;
  let t=document.getElementById('z221L'); if(!t){ t=document.createElement('div'); t.id='z221L'; me.insertBefore(t,grid); }
  const C=_z221ClientesLista(), libres=(typeof _z2171Libres==='function')?_z2171Libres().length:0, vis=[], ocultos=[];
  C.forEach(({c})=>{ const T=_z222Tot(c); if(!(T.saldo>0.5)&&c!==sel) ocultos.push({c,T}); else vis.push({c,T}); });
  const mostrar=vis.concat(Z222.verSaldados?ocultos:[]);
  const W={w0:{cop:0,usd:0},s4:{cop:0,usd:0},v:{cop:0,usd:0}};
  const cards=mostrar.map(({c,T})=>{ const L=_z221Filas(['cobro:'+c]), s=_z221Stats(L), est=_z222Estado(c,s,T);
    const w0=_z221Suma(L.filter(r=>r.sem===0&&!r.atr)); ['cop','usd'].forEach(m=>{ W.w0[m]+=w0[m]; W.s4[m]+=s.s4[m]; W.v[m]+=s.venc[m]; });
    const sem=[{lbl:'Vencido',u:s.venc.usd,c:s.venc.cop,v:1}].concat(Array.from({length:8},(x,i)=>{ const q=_z221Suma(L.filter(r=>r.sem===i&&!r.atr)); return {lbl:_z221F(_z221Sem(i)),u:q.usd,c:q.cop,v:0}; }));
    const mU=Math.max(1,...sem.map(x=>x.u)), mC=Math.max(1,...sem.map(x=>x.c));
    const pct=T.valor>0.5?Math.round(T.abonado/T.valor*100):0, A=(ECA||[]).filter(a=>a.cliente===c&&!a.via).sort((a,b)=>(_z222Iso(_ecFecha(b.fecha))).localeCompare(_z222Iso(_ecFecha(a.fecha))))[0];
    const bars=sem.map((x,i)=>{ const hu=x.u>0.005?Math.max(6,Math.round(x.u/mU*48)):0, hc=x.c>0.5?Math.max(6,Math.round(x.c/mC*48)):0;
      return '<div class="z222-col'+(x.v&&(x.u||x.c)?' v':'')+(i===1?' hoy':'')+'"><div class="z222-bars">'+(hu?'<i class="u" style="height:'+hu+'px"></i>':'')+(hc?'<i class="c" style="height:'+hc+'px"></i>':'')+'</div>'
        +'<b>'+esc4(x.lbl)+'</b><span>'+(x.u>0.005?'US$ '+(x.u>=1e6?_z222N(x.u/1e6,1)+' M':Math.round(x.u/1e3)+'k'):(x.c>0.5?'':'—'))+'</span><span class="cc">'+(x.c>0.5?'COP '+Math.round(x.c/1e6)+' M':'')+'</span></div>'; }).join('');
    const on=c===sel&&!(typeof Z2171!=='undefined'&&Z2171.libres);
    const sl=_z221Suma(L);
    return '<article class="z222-card'+(on?' on':'')+'" data-c="'+esc4(c)+'" data-n="'+L.length+'" data-cop="'+Math.round(sl.cop)+'" data-usd="'+_z213r2(sl.usd)+'"><div class="z222-ch"><div><b class="z222-cn">'+esc4(c)+'</b><small>'+(esInterno(c)?'Cliente del grupo'+(_z217Split(c)?' · Minigranjas y Extras':''):'Cliente')+'</small></div>'+_z222P(est[0],est[1])+'</div>'
      +'<div class="z222-hero"><div><small>Próximo pago</small><div class="z222-pf"><b>'+(s.prox?esc4(_z221F(s.prox.f)):'Sin fecha')+'</b><span class="num">'+(s.prox?[s.prox.usd>0.005?_z221Usd(s.prox.usd):'',s.prox.cop>0.5?_z221Cop(s.prox.cop):''].filter(Boolean).map(x=>'<span>'+x+'</span>').join(''):'')+'</span></div><small>'+(s.prox?esc4([...new Set(L.filter(r=>r.f2===s.prox.f).map(r=>r.con||r.n).filter(Boolean))].join(' + ')):'Nada programado')+'</small></div><div class="r"><small>Por cobrar</small><span class="num">'+_z221Usd(T.saldo||0)+'</span></div></div>'
      +(L.length?'<div class="z222-strip"><div class="z222-sh"><small>Cuándo te paga · próximas 8 semanas</small><span class="z222-ley"><span><i class="u"></i>US$</span><span><i class="c"></i>COP</span><span><i class="v"></i>Vencido</span></span></div><div class="scroll"><div class="z222-cols">'+bars+'</div></div></div>':'<div class="z222-vacio">'+(T.saldo>0.5?_z221Usd(T.saldo)+' sin cuotas con fecha: no cuenta en la Caja hasta que tenga plan.':'Sin saldo pendiente.')+'</div>')
      +'<div class="z222-cob"><div><small>Cobrado '+pct+' %</small><small class="num">'+_z221Usd(T.abonado||0)+' de '+_z221Usd(T.valor||0)+'</small></div><i><i style="width:'+pct+'%"></i></i></div>'
      +'<div class="z222-cf"><small>'+(A?'Último pago '+_z221F(_z222Iso(_ecFecha(A.fecha)))+' · '+_z221Usd(A.usd):'Sin pagos registrados')+'</small><button type="button" class="z-btn sm" data-z222="cli" data-c="'+esc4(c)+'">'+(on?'Viendo abajo':'Ver cuándo paga')+'</button></div></article>'; }).join('');
  const lib=libres?'<article class="z222-card lib'+(typeof Z2171!=='undefined'&&Z2171.libres?' on':'')+'"><div class="z222-ch"><div><b class="z222-cn">Libres por asignar</b><small>'+libres+' equipo'+(libres===1?'':'s')+' sin cliente</small></div></div><div class="z222-cf"><span></span><button type="button" class="z-btn sm" data-z2171="abrir">Asignar</button></div></article>':'';
  const big=(o,cls)=>{ const u=Math.abs(o.usd)>0.005, c=Math.abs(o.cop)>0.5; return '<b class="num '+(cls||'')+'">'+(u?_z221Usd(o.usd):(c?_z221Cop(o.cop):'—'))+'</b>'+(u&&c?'<span class="num '+(cls||'')+'">+ '+_z221Cop(o.cop)+'</span>':''); };
  const tot='<div class="z222-tot"><div><small>Te pagan esta semana</small>'+big(W.w0)+'</div><div><small>Próximas 4 semanas</small>'+big(W.s4)+'</div><div><small>Vencido sin cobrar</small>'+big(W.v,'mal')+'</div></div>';
  const sal=ocultos.length?'<button type="button" class="z222-lnk" data-z222="saldados">'+(Z222.verSaldados?'Ocultar saldados':'Ver saldados ('+ocultos.length+')')+'</button>':'';
  t.innerHTML=tot+'<div class="z222-cards">'+cards+lib+'</div>'+sal; }

_z221TablaCli=_z222Tarjetas;   /* "Libres por asignar" también pinta las tarjetas */

/* ---------------- Cliente · adentro ---------------- */
function _z222Lineas(c){ const F=_z222Todo(()=>ecFilas(c).filas).map(f=>({k:f.k,tipo:f.tipo,e:f.e,x:f.x,ped:f.pedido||'',proy:f.proyecto||'',v:+f.valor||0,ab:+f.abonado||0,sal:Math.max(0,Math.round((+f.saldo||0)*100)/100),
    ve:_z222Iso(f.vence),etd:_z222Iso(f.etd),cq:(f.cuotas||[]).length,cta:(typeof _z217CtaF==='function'&&_z217Split(c))?_z217CtaF(f):'',sb:false}));
  (EQ||[]).forEach(e=>{ if(e.cliente===c&&prEstado(e)==='standby'){ const k=kOf(e); if(!F.some(f=>f.k===k)) F.push({k,tipo:'eq',e,ped:e.derrame||e.ordenId||k,proy:e.proj||'',v:precioVenta(e)||0,ab:0,sal:0,ve:'',etd:'',cq:0,cta:'',sb:true}); } });
  (ECX||[]).forEach(x=>{ if(x.cliente===c&&x.standby) F.push({k:x.id,tipo:'x',x,ped:x.pedido||'',proy:x.proyecto||'',v:+x.valor||0,ab:+x.abonado||0,sal:0,ve:x.vence||'',etd:'',cq:0,cta:x.cta||'',sb:true}); });
  return F; }
const _z222Lbl=l=>l.ped+(l.proy?' · '+l.proy:'');
function _z222Plan(c){ const cp=_v3Cp('cobro:'+c); if(!cp||cp.act==='base') return {cp,L:[]};
  let V=[]; try{ V=_z27Vista(cp).L; }catch(e){}
  return {cp,L:V.map(x=>({id:x.l.id,f:x.l.f,con:x.l.c||'Cuota',m:+x.l.m||0,cop:+x.l.cop||0,grp:x.l.grp||'',t:x.e.t||'',pend:+x.e.pend||0}))}; }
function _z222CtaDe(con){ return /finkargo|t[uú]nel|pr[eé]stamo|cruce|extra/i.test(con||'')?'ex':'mg'; }
function _z222Cobertura(c,L,P,split){ const hoy=_z221Hoy(), F=[...new Set(P.L.filter(q=>q.pend>0.005).map(q=>q.f))].sort();
  let sel=Z222.cob[c]; if(!sel||F.indexOf(sel)<0) sel=F.find(f=>f>=_z221L0())||F[0]; Z222.cob[c]=sel;
  const chips=F.map(f=>{ let u=0,cp=0; P.L.forEach(q=>{ if(q.f===f&&q.pend>0.005){ if(q.cop) cp+=q.cop*(q.pend/(q.m||1)); else u+=q.pend; } });
    return '<button type="button" role="tab" class="z222-chip f" data-z222="cob" data-f="'+f+'" aria-selected="'+(f===sel)+'"><b>'+_z221F(f)+(f<hoy?' · vencido':'')+'</b><small class="num">'+(cp?'COP '+Math.round(cp/1e6)+' M + ':'')+'US$ '+_z222N(u,0)+'</small></button>'; }).join('');
  const sl={}; L.forEach(l=>{ if(!l.sb) sl[l.k]=l.sal; });
  const orden=cta=>L.filter(l=>!l.sb&&sl[l.k]>0.005&&(!split||l.cta===cta)).slice().sort((a,b)=>(a.ve||'9999').localeCompare(b.ve||'9999'));
  const apl={},ord=[];
  F.forEach(f=>{ if(f>sel) return; if(f<sel&&!Z222.previo) return;
    P.L.filter(q=>q.f===f&&q.pend>0.005).forEach(q=>{ let rest=q.pend;
      orden(_z222CtaDe(q.con)).forEach(l=>{ if(rest<=0.005) return; const s=sl[l.k]; if(s<=0.005) return; const t=Math.min(rest,s); sl[l.k]=s-t; rest-=t;
        if(f===sel){ if(!apl[l.k]){ apl[l.k]=0; ord.push(l); } apl[l.k]+=t; } }); }); });
  let tot=0; const filas=ord.map(l=>{ const t=apl[l.k], q=sl[l.k]; tot+=t;
    return '<tr><td class="b">'+esc4(l.ped)+'</td><td>'+esc4(l.proy||'—')+'</td>'+(split?'<td class="mut">'+(l.cta==='ex'?'Extras':'Minigranjas')+'</td>':'')+'<td class="mut">'+(l.ve?(l.ve<hoy?'venció ':'')+_z221F(l.ve):'sin fecha')+'</td><td class="r num b">'+_z222N(t)+'</td><td>'+(q<=0.005?_z222P('Queda saldado','ok'):_z222P('Quedan US$ '+_z222N(q),'warn'))+'</td></tr>'; }).join('');
  const cuotas=P.L.filter(q=>q.f===sel&&q.pend>0.005).map(q=>_z222P(q.con+' · '+(q.cop?'COP '+_z222N(q.cop,0)+' ≈ ':'')+'US$ '+_z222N(q.pend),'idle')).join(' ');
  if(!F.length) return '<div class="z222-box"><h3>A qué corresponde cada cobro</h3><div class="z222-vacio">'+esc4(c)+' no tiene cuotas pendientes en su plan.</div></div>';
  return '<section class="z222-box"><div class="z222-bh"><h3>A qué corresponde cada cobro</h3><small>Lo que entra se abona a lo más vencido'+(split?' de su cuenta':'')+'</small></div>'
    +'<div class="z222-chips" role="tablist" aria-label="Cobro">'+chips+'</div>'
    +'<div class="z222-row"><div class="z222-chips">'+cuotas+'</div><label class="z222-chk"><input type="checkbox" data-z222="previo"'+(Z222.previo?' checked':'')+'> Contar como pagado lo de fechas anteriores</label></div>'
    +'<div class="scroll"><table class="z222-t"><thead><tr><th>Pedido</th><th>Proyecto</th>'+(split?'<th>Cuenta</th>':'')+'<th>Vence</th><th class="r">Se abona US$</th><th>Después del cobro</th></tr></thead><tbody>'+filas
    +'<tr class="tot"><td colspan="'+(split?4:3)+'">Total del cobro del '+_z221F(sel)+'</td><td class="r num">'+_z222N(tot)+'</td><td class="mut">'+(sel>F[0]?(Z222.previo?'supone que lo anterior ya entró':'como si fuera lo próximo que entra'):'')+'</td></tr></tbody></table></div></section>'; }

const _Z222G=[{g:'venc',t:'Vencido',f:l=>!l.sb&&l.sal>0.005&&l.ve&&l.ve<_z221Hoy(),mal:1},{g:'prox',t:'Por vencer',f:l=>!l.sb&&l.sal>0.005&&l.ve&&l.ve>=_z221Hoy()},
  {g:'sin',t:'Sin fecha · aún no zarpan',f:l=>!l.sb&&l.sal>0.005&&!l.ve,cerrado:1},{g:'sb',t:'En standby · fuera del saldo',f:l=>l.sb,cerrado:1},{g:'pag',t:'Pagados',f:l=>!l.sb&&l.sal<=0.005,cerrado:1}];
function _z222Grupo(key,g,L2,cols){ const o=Z222.open[key+g.g], ab=o!=null?o:!g.cerrado; let s=0,p=0; L2.forEach(l=>{ s+=l.sal; p+=l.ab; });
  return {ab,h:'<tr class="z222-g"><td colspan="'+cols+'"><button type="button" data-z222="grp" data-k="'+esc4(key+g.g)+'" aria-expanded="'+ab+'"><span class="'+(g.mal?'mal':'')+'">'+g.t+' · '+L2.length+'</span><span class="num">'+(g.g==='pag'?'pagado US$ '+_z222N(p):(g.g==='sb'?'fuera del saldo':'saldo US$ '+_z222N(s)))+'<i class="z222-chev" aria-hidden="true"></i></span></button></td></tr>'}; }
function _z222VenceTxt(l){ const hoy=_z221Hoy(); if(l.sb) return _z222P('standby','idle'); if(l.sal<=0.005) return _z222P('pagado','ok'); if(l.cq) return '<span class="mut">'+l.cq+' cuotas</span>'; if(!l.ve) return _z222P('sin ETD','idle'); return l.ve<hoy?_z222P('venció '+_z221F(l.ve),'mal'):_z221F(l.ve); }
function _z222CtaChips(c,L,split){ if(!split) return ''; const v=Z222.cta[c]||'all', n=k=>L.filter(l=>k==='all'||l.cta===k).length;
  return '<div class="z222-chips" role="group" aria-label="Cuenta">'+[['all','Todas'],['mg','Minigranjas'],['ex','Extras']].map(x=>'<button type="button" class="z222-chip" data-z222="cta" data-v="'+x[0]+'" aria-pressed="'+(v===x[0])+'">'+x[1]+' · '+n(x[0])+'</button>').join('')+'</div>'; }
function _z222Aplicados(c){ const lab={}; _z222Todo(()=>ecFilas(c).filas).forEach(f=>{ lab[f.k]=(f.pedido||'')+(f.proyecto?' · '+f.proyecto:''); });
  const m={}; (ECA||[]).filter(a=>a.cliente===c).forEach(a=>(a.aplicado||[]).forEach(p=>{ (m[p.k]=m[p.k]||[]).push({f:_z222Iso(_ecFecha(a.fecha)),m:+p.monto||0,via:a.via||''}); })); return {m,lab}; }
function _z222VPed(c,L,split){ const ver=Z222.cta[c]||'all', A=_z222Aplicados(c).m, cols=split?7:6;
  let h='<div class="z222-row">'+_z222CtaChips(c,L,split)+'<small class="mut">Toca un pedido para ver qué pagos se le aplicaron · para modificar, ve a <button type="button" class="z222-lnk" data-z222="tab" data-t="mov">Movimientos</button></small></div>';
  h+='<div class="scroll"><table class="z222-t"><thead><tr><th>Pedido</th><th>Proyecto</th>'+(split?'<th>Cuenta</th>':'')+'<th class="r">Facturado</th><th class="r">Pagado</th><th class="r">Saldo</th><th>Vence</th></tr></thead><tbody>';
  _Z222G.forEach(g=>{ const L2=L.filter(l=>(ver==='all'||l.cta===ver)&&g.f(l)); if(!L2.length) return; const G=_z222Grupo('p'+c,g,L2,cols); h+=G.h; if(!G.ab) return;
    L2.forEach(l=>{ const ex=!!Z222.exp[l.k], ap=A[l.k]||[], sA=ap.reduce((a,x)=>a+x.m,0), dir=Math.round((l.ab-sA)*100)/100;
      h+='<tr><td><button type="button" class="z222-lk" data-z222="exp" data-k="'+esc4(l.k)+'" aria-expanded="'+ex+'">'+esc4(l.ped)+'</button></td><td>'+esc4(l.proy||'—')+'</td>'+(split?'<td class="mut">'+(l.cta==='ex'?'Extras':'Minigranjas')+'</td>':'')
        +'<td class="r num">'+_z222N(l.v)+'</td><td class="r num ok">'+_z222N(l.ab)+'</td><td class="r num b">'+_z222N(l.sal)+'</td><td>'+_z222VenceTxt(l)+'</td></tr>';
      if(ex) h+='<tr class="z222-det"><td colspan="'+cols+'"><div>'+(l.etd?'Zarpó '+_z221F(l.etd)+' · ':'')+(l.ve?'vence '+_z221F(l.ve):'sin vencimiento')+' · facturado US$ '+_z222N(l.v)+'</div>'
        +ap.map(x=>'<div><span class="mut">'+_z221F(x.f)+'</span> '+(x.via==='credito'?_z222P('Crédito','cred'):(x.via?_z222P(x.via==='finkargo'?'Finkargo':x.via,'info'):_z222P('Abono','ok')))+' <b class="num">US$ '+_z222N(x.m)+'</b></div>').join('')
        +(dir>0.5?'<div><span class="mut">antes</span> <b class="num">US$ '+_z222N(dir)+'</b> <span class="mut">registrado directo en el estado de cuenta</span></div>':'')+(!ap.length&&dir<=0.5?'<div class="mut">Sin pagos aplicados todavía.</div>':'')+'</td></tr>'; }); });
  return h+'</tbody></table></div>'; }
function _z222VPlan(c,P){ if(!P.L.length) return '<div class="z222-vacio">Sin plan de cobro. <button type="button" class="z-btn sm" data-z222="plan" data-c="'+esc4(c)+'">Armar plan de cobro</button></div>';
  const v=_v3Vers(P.cp).find(x=>x.id===P.cp.act)||{};
  let h='<div class="z222-row"><small class="mut"><b>'+esc4(v.t||v.nombre||'Plan vigente')+'</b> · vigente</small><button type="button" class="z222-lnk" data-z222="plan" data-c="'+esc4(c)+'">Abrir en Planes</button></div>';
  h+='<div class="scroll"><table class="z222-t"><thead><tr><th>Fecha</th><th>Cuota</th><th class="r">COP</th><th class="r">US$</th><th>Estado</th></tr></thead><tbody>';
  let tc=0,tu=0; P.L.forEach(q=>{ const st=/incumplid|vencid/i.test(q.t)?'mal':(/semana/i.test(q.t)?'warn':(/cobrad|pagad|cumplid/i.test(q.t)?'ok':'idle'));
    if(q.pend>0.005){ if(q.cop) tc+=q.cop*(q.pend/(q.m||1)); else tu+=q.pend; }
    h+='<tr><td class="mut">'+_z221F(q.f)+'</td><td>'+esc4(q.con)+'</td><td class="r num">'+(q.cop?_z222N(q.cop,0):'')+'</td><td class="r num">'+(q.cop?'':_z222N(q.m))+'</td><td>'+_z222P(q.t||'Programada',st)+'</td></tr>'; });
  return h+'<tr class="tot"><td colspan="2">Por cobrar en el plan</td><td class="r num">'+(tc?_z222N(tc,0):'')+'</td><td class="r num">'+_z222N(tu)+'</td><td></td></tr></tbody></table></div>'; }

function _z222Celda(ent,l,campo,txt,cls){ const e=Z222.ed;
  if(e&&e.ent===ent&&e.k===l.k&&e.f===campo){
    if(campo==='cta') return '<td class="z222-editing"><select class="z222-ein" id="z222In" aria-label="Cuenta"><option value="mg"'+(l.cta==='mg'?' selected':'')+'>Minigranjas</option><option value="ex"'+(l.cta==='ex'?' selected':'')+'>Extras</option></select></td>';
    if(campo==='ve'||campo==='pago') return '<td class="z222-editing"><input class="z222-ein" id="z222In" type="date" value="'+esc4(campo==='pago'?l.pago:l.ve)+'" aria-label="Fecha"></td>';
    if(campo==='proy') return '<td class="z222-editing"><input class="z222-ein" id="z222In" type="text" value="'+esc4(l.proy)+'" aria-label="Proyecto"></td>';
    return '<td class="z222-editing"><input class="z222-ein r num" id="z222In" type="text" inputmode="decimal" value="'+esc4(txt)+'" aria-label="Valor"></td>'; }
  return '<td class="z222-edc '+(cls||'')+'" tabindex="0" data-ent="'+esc4(ent)+'" data-ek="'+esc4(l.k)+'" data-ef="'+campo+'" title="Clic para cambiar">'+txt+'<span class="z222-pen" aria-hidden="true">✎</span></td>'; }
function _z222Form(ent,split){ const hoy=_z221Hoy();
  if(Z222.form===ent+':abono') return '<form class="z222-form" data-z222f="abono" data-ent="'+esc4(ent)+'"><label>Monto<input id="z222fM" inputmode="decimal" placeholder="5,000,000"></label><label>Moneda<select id="z222fMon"><option>COP</option><option>USD</option></select></label><label>Fecha<input id="z222fF" type="date" value="'+hoy+'"></label>'
    +(split?'<label>Cuenta<select id="z222fC"><option value="mg">Minigranjas</option><option value="ex">Extras</option></select></label>':'')+'<label class="w">Nota<input id="z222fN" placeholder="Transferencia"></label><button type="submit" class="z-btn sm z222-pri">Aplicar abono</button><button type="button" class="z-btn q sm" data-z222="form" data-v="">Cancelar</button><small class="mut">Se aplica a lo más vencido'+(split?' de esa cuenta':'')+'. En pesos se pasa a dólares con la TRM oficial de la fecha: <span id="z222fT">'+esc4(_z223TrmTxt(hoy,0))+'</span></small></form>';
  if(Z222.form===ent+':linea') return '<form class="z222-form" data-z222f="linea" data-ent="'+esc4(ent)+'"><label class="w">Producto o cargo<input id="z222fP" placeholder="Cargo de transporte"></label>'
    +(split?'<label>Cuenta<select id="z222fC"><option value="ex">Extras</option><option value="mg">Minigranjas</option></select></label>':'')+'<label>Valor US$<input id="z222fV" inputmode="decimal" placeholder="2,500.00"></label><label>Vence<input id="z222fF" type="date" value="'+hoy+'"></label><button type="submit" class="z-btn sm z222-pri">Agregar al estado de cuenta</button><button type="button" class="z-btn q sm" data-z222="form" data-v="">Cancelar</button></form>';
  return ''; }
function _z222Avisos(){ return (Z222.err?'<p class="z222-err" role="alert">'+esc4(Z222.err)+'</p>':'')+(Z222.msg?'<p class="z222-ok" role="status">'+esc4(Z222.msg)+'</p>':''); }
function _z222VMovCli(c,L,split){ const ent='cli:'+c, ver=Z222.cta[c]||'all', cols=split?8:7;
  let h='<div class="z222-bh"><h3>Estado de cuenta</h3><small>Pasa el mouse por el proyecto, '+(split?'la cuenta, ':'')+'el precio o el vencimiento y haz clic para cambiarlo</small></div>';
  h+='<div class="z222-row"><div class="z222-chips"><button type="button" class="z-btn sm z222-pri" data-z222="form" data-v="'+esc4(ent)+':abono">Registrar abono</button><button type="button" class="z-btn sm" data-z222="form" data-v="'+esc4(ent)+':linea">+ Producto o cargo</button></div>'+_z222CtaChips(c,L,split)+'</div>';
  h+=_z222Avisos()+_z222Form(ent,split);
  h+='<div class="scroll"><table class="z222-t"><thead><tr><th>Pedido</th><th>Proyecto</th>'+(split?'<th>Cuenta</th>':'')+'<th class="r">Precio US$</th><th class="r">Pagado</th><th class="r">Saldo</th><th>Vence</th><th></th></tr></thead><tbody>';
  _Z222G.forEach(g=>{ const L2=L.filter(l=>(ver==='all'||l.cta===ver)&&g.f(l)); if(!L2.length) return; const G=_z222Grupo('m'+c,g,L2,cols); h+=G.h; if(!G.ab) return;
    L2.forEach(l=>{ h+='<tr class="'+(l.sb?'z222-sb':'')+'"><td class="b">'+esc4(l.ped)+'</td>'+_z222Celda(ent,l,'proy',esc4(l.proy||'—'))+(split?_z222Celda(ent,l,'cta',l.cta==='ex'?'Extras':'Minigranjas'):'')
      +(l.sb?'<td class="r num">'+_z222N(l.v)+'</td>':_z222Celda(ent,l,'v',_z222N(l.v),'r num'))+'<td class="r num ok">'+_z222N(l.ab)+'</td><td class="r num b">'+_z222N(l.sal)+'</td>'
      +(l.sb||l.cq||l.sal<=0.005?'<td>'+_z222VenceTxt(l)+'</td>':_z222Celda(ent,l,'ve',l.ve?_z221F(l.ve):'sin fecha'))
      +'<td class="r"><button type="button" class="z-btn q sm" data-z222="sb" data-ent="'+esc4(ent)+'" data-k="'+esc4(l.k)+'">'+(l.sb?'Activar':'Standby')+'</button></td></tr>'; }); });
  h+='</tbody></table></div>';
  return h+_z222Registro(ent,c,'cli'); }
function _z222Registro(ent,nom,tipo){ const H=_z222DeEnt(ent).slice().reverse(), f=Z222.fmov[ent]||'todo', base=[];
  if(tipo==='cli'){ const lab=_z222Aplicados(nom).lab;
    (ECA||[]).filter(a=>a.cliente===nom&&!H.some(x=>x.eca===a.id)).forEach((a,i)=>base.push({k:'a'+i,f:_z222Iso(_ecFecha(a.fecha)),cat:'pagos',tipo:a.via==='credito'?'Crédito':(a.via?(a.via==='finkargo'?'Finkargo':a.via):'Abono'),c:a.via==='credito'?'cred':(a.via?'info':'ok'),
      t:(a.nota||'Abono registrado')+(a.cop?' · COP '+_z222N(a.cop,0):''),m:'US$ '+_z222N(a.usd),ap:(a.aplicado||[]).map(p=>({n:'Aplicado a '+(lab[p.k]||p.k),m:'US$ '+_z222N(p.monto)}))})); }
  else (_z221Pagos(nom)||[]).forEach((p,i)=>{ const v=p.cop!=null?p.cop:p.usd; if(H.some(x=>x.pf&&x.pf===p.f&&Math.abs(v-x.pm)<=Math.max(1,x.pm*0.0005))) return; base.push({k:'g'+i,f:p.f,cat:'pagos',tipo:p.cruce?'Cruce':'Pago',c:p.cruce?'cred':'ok',t:p.con,m:p.cop!=null?_z221Cop(p.cop):_z221Usd(p.usd||0),ap:[]}); });
  const cp=_v3Cp((tipo==='cli'?'cobro:':'pago:')+nom), pl=cp&&_v2Plan(cp.id);
  ((pl&&pl.log)||[]).forEach((x,i)=>{ let t=x.n||'Cuota'; if(x.k==='f') t+=': '+_z221F(x.de)+' → '+_z221F(x.a); else if(x.k==='m') t+=': US$ '+_z222N(x.de)+' → US$ '+_z222N(x.a); else if(x.k==='cop') t+=': '+(x.de!=null?'COP '+_z222N(x.de,0)+' → ':'')+'COP '+_z222N(x.a,0); else if(x.k==='mon') t+=': pasa a '+(x.a==='COP'?'pesos':'dólares');
    else if(x.k==='c') t=(x.de||'')+' → '+(x.a||''); else if(x.k==='add') t='Nueva cuota '+t+(x.a&&x.a.f?' el '+_z221F(x.a.f):''); else if(x.k==='del') t='Se quita la cuota '+t; base.push({k:'l'+i,f:x.f,cat:'plan',tipo:'Plan',c:'info',t,m:'',ap:[]}); });
  const pal=tipo==='cli'?nom.split(' ')[0]:(_Z222NOM[nom]||nom);
  Object.keys(CONFIG.cambios||{}).forEach((k,i)=>{ const v=CONFIG.cambios[k]; if(k.indexOf('pendiente:')!==0||!v||!new RegExp(pal,'i').test(v.titulo||'')) return; base.push({k:'c'+i,f:String(v.f||'').slice(0,10),cat:'cargas',tipo:'Carga',c:'idle',t:v.titulo,m:'',ap:[]}); });
  base.sort((a,b)=>(b.f||'').localeCompare(a.f||''));
  const n={todo:H.length+base.length,ec:H.filter(x=>x.cat!=='pagos').length,pagos:H.filter(x=>x.cat==='pagos').length+base.filter(x=>x.cat==='pagos').length,plan:base.filter(x=>x.cat==='plan').length,cargas:base.filter(x=>x.cat==='cargas').length};
  const vr=m=>f==='todo'||m.cat===f||(f==='ec'&&!m.cat);
  let h='<div class="z222-bh" style="margin-top:18px"><h3>Registro de movimientos</h3><small>Cada cambio, con el antes y el después</small></div>';
  h+='<div class="z222-chips" role="group" aria-label="Tipo">'+[['todo','Todo'],['ec',tipo==='cli'?'Cambios al estado de cuenta':'Cambios'],['pagos',tipo==='cli'?'Abonos':'Pagos'],['plan','Cambios al plan'],['cargas','Cargas']].map(x=>'<button type="button" class="z222-chip" data-z222="fmov" data-ent="'+esc4(ent)+'" data-v="'+x[0]+'" aria-pressed="'+(f===x[0])+'">'+x[1]+' · '+n[x[0]]+'</button>').join('')+'</div><div class="z222-feed">';
  const ult=_z222DeEnt(ent).slice(-1)[0];
  H.filter(vr).forEach(x=>{ h+='<div class="z222-mv ses"><div class="z222-line"><span class="mut">'+_z221F(x.f)+' '+esc4(x.h||'')+'</span><span>'+_z222P(x.tipo,x.c||'warn')+'</span><span>'+esc4(x.lbl||'')+(x.antes!=null?': <s>'+esc4(x.antes)+'</s> → <b>'+esc4(x.desp)+'</b>':(x.desp?' · <b>'+esc4(x.desp)+'</b>':''))+'</span><span class="r">'+(x===ult?'<button type="button" class="z-btn q sm" data-z222="undo" data-ent="'+esc4(ent)+'">Deshacer</button>':'')+'</span></div>'
    +((x.ap||[]).length?'<div class="z222-ap">'+x.ap.map(a=>'<div><span>Aplicado a '+esc4(a.n)+'</span><b class="num">US$ '+_z222N(a.m)+'</b></div>').join('')+'</div>':'')+'</div>'; });
  if(f==='ec'&&!H.filter(vr).length) h+='<p class="mut" style="padding:10px 4px;margin:0">Aún no hay cambios. Lo que cambies arriba aparece aquí con el antes y el después.</p>';
  base.filter(vr).forEach(m=>{ const ex=!!Z222.mexp[ent+m.k];
    h+='<div class="z222-mv"><button type="button" class="z222-line" data-z222="mexp" data-k="'+esc4(ent+m.k)+'" aria-expanded="'+ex+'"><span class="mut">'+_z221F(m.f)+'</span><span>'+_z222P(m.tipo,m.c)+'</span><span>'+esc4(m.t)+'</span><span class="r num b">'+esc4(m.m)+'</span></button>'
      +(ex&&m.ap.length?'<div class="z222-ap">'+m.ap.map(a=>'<div><span>'+esc4(a.n)+'</span><b class="num">'+esc4(a.m)+'</b></div>').join('')+'</div>':'')+'</div>'; });
  return h+'</div>'; }

function _z222Tiles(T){ return '<div class="z222-tiles num">'+T.map(t=>'<div class="z222-tile"><small>'+esc4(t[0])+'</small><b class="'+(t[2]||'')+'">'+t[1]+'</b>'+(t[3]||[]).map(s=>'<small'+(s[1]?' class="'+s[1]+'"':'')+'>'+esc4(s[0])+'</small>').join('')+'</div>').join('')+'</div>'; }
function _z222Tabs(ent,T){ const t=Z222.tab[ent]; return '<div class="z222-tabs" role="tablist">'+T.map(x=>'<button type="button" role="tab" class="z222-tab" data-z222="tab" data-ent="'+esc4(ent)+'" data-t="'+x[0]+'" aria-selected="'+(t===x[0])+'">'+x[1]+'<span>'+x[2]+'</span></button>').join('')+'</div>'; }

const _z221CliAntes222=_z221Cli;
_z221Cli=function(c){ Z221.W=null; const v=document.getElementById('v-clientes'); if(v) v.classList.add('z221','z222');
  _z222Tarjetas(c); const det=document.getElementById('clDetail'); if(!det||!c) return;
  if(typeof Z2171!=='undefined'&&Z2171.libres) return;
  ['#z221c','#z222c'].forEach(s=>{ const o=det.querySelector(s); if(o) o.remove(); });
  const ent='cli:'+c; if(!Z222.tab[ent]) Z222.tab[ent]=_z222Mas(ent)?'mov':'ped'; if(_z222Mas(ent)) Z222.tab[ent]='mov';
  if(typeof ECSEL!=='undefined') ECSEL=c;
  const split=typeof _z217Split==='function'&&_z217Split(c), L=_z222Lineas(c), P=_z222Plan(c);
  const hoy=_z221Hoy(), L0=_z221L0(), fut=P.L.filter(q=>q.pend>0.005&&q.f>=L0).map(q=>q.f).sort(), pf=fut[0];
  const prox={cop:0,usd:0}, pv={cop:0,usd:0}; P.L.forEach(q=>{ if(q.pend<=0.005) return; const tgt=q.f===pf?prox:(q.f<L0?pv:null); if(!tgt) return; if(q.cop) tgt.cop+=q.cop*(q.pend/(q.m||1)); else tgt.usd+=q.pend; });
  const V=L.filter(l=>!l.sb&&l.sal>0.005&&l.ve&&l.ve<hoy), vs=V.reduce((a,l)=>a+l.sal,0), ds=V.map(l=>l.ve).sort();
  const d30=_p14Iso(addD(TODAY,-30)), A=(ECA||[]).filter(a=>a.cliente===c&&_z222Iso(_ecFecha(a.fecha))>=d30), ps=A.filter(a=>!a.via).reduce((s,a)=>s+(+a.usd||0),0), cr=A.filter(a=>a.via==='credito').reduce((s,a)=>s+(+a.usd||0),0);
  let h=_z222Tiles([['Próximo cobro',pf?_z221Dual(prox):'Sin fecha','',[[pf?_z221F(pf)+' · '+P.L.filter(q=>q.f===pf&&q.pend>0.005).map(q=>q.con).join(' + '):'sin cuota en el plan']]],
    ['Vencido','US$ '+_z222N(vs),vs>0.005?'mal':'',[[V.length?V.length+' factura'+(V.length===1?'':'s')+', del '+_z221F(ds[0])+' al '+_z221F(ds[ds.length-1]):'nada vencido']].concat(pv.cop||pv.usd?[['Plan: '+_z221Dual(pv,true)+' sin cobrar','mal']]:[])],
    ['Pagado','US$ '+_z222N(ps),'ok',[['últimos 30 días · '+A.filter(a=>!a.via).length+' abono'+(A.filter(a=>!a.via).length===1?'':'s')]].concat(cr?[['más un crédito de US$ '+_z222N(cr)]]:[])]]);
  h+=_z222Cobertura(c,L,P,split);
  const nh=_z222DeEnt(ent).length;
  h+=_z222Tabs(ent,[['ped','Pedidos y facturación',L.length],['plan','Plan de pagos',P.L.length],['mov','Movimientos',nh?nh+' cambios':'modificar']]);
  const t=Z222.tab[ent];
  h+='<div class="z222-panel" data-p="ped"'+(t==='ped'?'':' hidden')+'>'+(t==='ped'?_z222VPed(c,L,split):'')+'</div>';
  h+='<div class="z222-panel" data-p="plan"'+(t==='plan'?'':' hidden')+'>'+(t==='plan'?_z222VPlan(c,P):'')+'</div>';
  h+='<div class="z222-panel" data-p="mov"'+(t==='mov'?'':' hidden')+'>'+(t==='mov'?_z222VMovCli(c,L,split):'')+'<div id="z222old"></div></div>';
  const head=det.querySelector(':scope>.ec9-head'), b=document.createElement('div'); b.id='z222c'; b.className='z222'; b.innerHTML=h;
  if(head) head.insertAdjacentElement('afterend',b); else det.insertBefore(b,det.firstChild);
  const kids=[...det.children].filter(x=>x!==head&&x!==b&&!x.classList.contains('z221-mas'));
  let d=det.querySelector(':scope>details.z221-mas'); if(d){ [...d.children].forEach(x=>{ if(x.tagName!=='SUMMARY') kids.push(x); }); d.remove(); }
  const box=b.querySelector('#z222old'), fd=document.createElement('details'); fd.className='z221-mas'; fd.dataset.k=ent; if(_z222Mas(ent)) fd.open=true;
  fd.innerHTML='<summary><span>Más opciones del estado de cuenta: cuotas, ETD, plazo, precios calculados y la vista de antes</span><span class="z221-chev" aria-hidden="true"></span></summary>';
  kids.forEach(k=>fd.appendChild(k)); box.appendChild(fd); fd.addEventListener('toggle',()=>{ Z221.mas[ent]=fd.open; });
  const i=document.getElementById('z222In'); if(i){ i.focus(); if(i.select&&i.type==='text') i.select(); } };

/* ---------------- Proveedor (Magnum y TIBA) · adentro ---------------- */
function _z222Filas(acre){ const key='pago:'+acre, out=[], L0=_z221L0();
  for(let i=0;i<12;i++){ let D=null; try{ D=_z216Lineas(i); }catch(e){ continue; }
    (D.out||[]).forEach(o=>{ if(o.ya||o.key!==key||!(Math.abs(+o.m||0)>0.005)) return; const f=o.f||_z221Sem(i), mm=/(?:^|Factura )([A-Z]*\d+)/.exec(o.con||'');
      const id=mm?mm[1]:null, fac=id&&CXP[acre]?(CXP[acre].facturas||[]).find(x=>(''+x.id)===id):null; let docs=null;
      try{ if(o.ed&&o.ed.tipo==='lin'){ const c=_v3Cp(o.ed.cp), r=_z213Raw(c,c.act,o.ed.id); if(r&&Array.isArray(r.docs)) docs=r.docs; } }catch(e){}
      out.push({k:(o.ed&&o.ed.id)||('fx'+id),f,con:o.con||'',mon:o.mon==='COP'?'COP':'USD',m:+o.m,sem:i,ed:o.ed,id:fac?id:null,fac,docs,atr:!!o.f&&o.f<L0}); }); }
  return out; }
function _z222Ven(r){ return !!(r.fac&&r.fac.vence&&r.fac.vence<_z221Hoy()); }
function _z222ProvPag(acre,R){ const FS=[...new Set(R.map(r=>r.f))].sort(); let sel=Z222.pg[acre]; if(!sel||FS.indexOf(sel)<0) sel=FS[0]; Z222.pg[acre]=sel;
  const chips=FS.map(f=>{ const q=_z221Suma(R.filter(r=>r.f===f).map(r=>({mon:r.mon,m:r.m}))); return '<button type="button" role="tab" class="z222-chip f" data-z222="pg" data-a="'+acre+'" data-f="'+f+'" aria-selected="'+(f===sel)+'"><b>'+_z221F(f)+(f<_z221Hoy()?' · atrasado':'')+'</b><small class="num">'+_z221Dual(q,true)+'</small></button>'; }).join('');
  let tc=0,tu=0; const filas=R.filter(r=>r.f===sel).map(r=>{ if(r.mon==='COP') tc+=r.m; else tu+=r.m;
    if(r.docs&&r.docs.length) return '<tr><td class="b" colspan="6">'+esc4(r.con)+'</td></tr>'+r.docs.map(d=>'<tr><td>File '+esc4(d.doc)+'</td><td>'+_z222P('Anticipo','info')+' '+esc4(d.ref||'')+'</td><td class="mut">BL '+esc4(d.bl||'—')+'</td><td class="mut">ETA '+_z221F(d.eta)+'</td><td></td><td class="r num">'+_z222N(d.cop,0)+'</td></tr>').join('');
    const fac=r.fac; return '<tr><td class="b">'+(fac?'Factura '+esc4(r.id):esc4(r.con))+'</td><td>'+(fac?esc4(fac.empresa||''):_z222P('Cuota del plan','idle'))+'</td><td class="mut">'+(fac?_z221F(fac.fecha):'—')+'</td><td class="mut">'+(fac?_z221F(fac.vence):'—')+'</td><td>'+(_z222Ven(r)?_z222P(Math.round((Date.parse(_z221Hoy())-Date.parse(fac.vence))/864e5)+' días','mal'):'<span class="mut">—</span>')+'</td><td class="r num b">'+(r.mon==='COP'?_z222N(r.m,0):'US$ '+_z222N(r.m))+'</td></tr>'; }).join('');
  return '<section class="z222-box"><div class="z222-bh"><h3>A qué corresponde cada pago</h3><small>Facturas y anticipos programados para esa fecha</small></div><div class="z222-chips" role="tablist">'+chips+'</div>'
    +'<div class="scroll"><table class="z222-t"><thead><tr><th>Documento</th><th>Empresa o referencia</th><th>Fecha · BL</th><th>Vence · ETA</th><th>Mora</th><th class="r">Monto</th></tr></thead><tbody>'+(filas||'<tr><td colspan="6" class="mut">Nada pendiente.</td></tr>')
    +(sel?'<tr class="tot"><td colspan="5">Total del pago del '+_z221F(sel)+'</td><td class="r num">'+_z221Dual({cop:tc,usd:tu})+'</td></tr>':'')+'</tbody></table></div></section>'; }
function _z222VFac(acre,R){ const hoy=_z221Hoy(), F=(typeof cxpActivas==='function'?cxpActivas(acre):[]), pago={}; R.forEach(r=>{ if(r.id) pago[r.id]=r.f; });
  const grupos=[{g:'venc',t:'Vencidas',L:F.filter(f=>f.vence&&f.vence<hoy),mal:1},{g:'prox',t:'Por vencer',L:F.filter(f=>!f.vence||f.vence>=hoy)}];
  let h='<div class="z222-row"><small class="mut">Para cambiar fechas o marcar pagos, ve a <button type="button" class="z222-lnk" data-z222="tab" data-ent="prov:'+acre+'" data-t="mov">Movimientos</button></small></div><div class="scroll"><table class="z222-t"><thead><tr><th>Factura</th><th>Empresa</th><th>Fecha</th><th>Vence</th><th class="r">Saldo</th><th>Se paga</th><th>Estado</th></tr></thead><tbody>';
  grupos.forEach(g=>{ if(!g.L.length) return; const o=Z222.open['f'+acre+g.g], ab=o!=null?o:true, s=_z221Suma(g.L.map(f=>({mon:f.moneda==='USD'?'USD':'COP',m:+f.saldo||0})));
    h+='<tr class="z222-g"><td colspan="7"><button type="button" data-z222="grp" data-k="f'+acre+g.g+'" aria-expanded="'+ab+'"><span class="'+(g.mal?'mal':'')+'">'+g.t+' · '+g.L.length+'</span><span class="num">'+_z221Dual(s)+'<i class="z222-chev" aria-hidden="true"></i></span></button></td></tr>';
    if(ab) g.L.forEach(f=>{ const v=f.vence&&f.vence<hoy, p=pago[''+f.id];
      h+='<tr><td class="b">'+esc4(f.id)+'</td><td>'+esc4(f.empresa||'')+'</td><td class="mut">'+_z221F(f.fecha)+'</td><td class="mut">'+_z221F(f.vence)+'</td><td class="r num b">'+(f.moneda==='USD'?'US$ '+_z222N(f.saldo):_z222N(f.saldo,0))+'</td><td>'+(p?_z221F(p):'—')+'</td><td>'+(v?_z222P('vencida · '+Math.round((Date.parse(hoy)-Date.parse(f.vence))/864e5)+' días','mal'):(p&&p<=_p14Iso(addD(_v3L0(),6))?_z222P('esta semana','warn'):_z222P('programada','idle')))+'</td></tr>'; }); });
  const otros=R.filter(r=>!r.id); if(otros.length){ h+='<tr class="z222-g"><td colspan="7"><button type="button" disabled><span>Anticipos y otras cuotas del plan · '+otros.length+'</span><span class="num">'+_z221Dual(_z221Suma(otros))+'</span></button></td></tr>';
    otros.forEach(r=>{ h+='<tr><td class="b">'+esc4(r.con)+'</td><td>'+_z222P(r.docs?'Anticipo':'Cuota','info')+'</td><td></td><td></td><td class="r num b">'+(r.mon==='COP'?_z222N(r.m,0):'US$ '+_z222N(r.m))+'</td><td>'+_z221F(r.f)+'</td><td>'+(r.sem===0?_z222P('esta semana','warn'):_z222P('programada','idle'))+'</td></tr>';
      (r.docs||[]).forEach(d=>{ h+='<tr class="z222-det"><td>File '+esc4(d.doc)+'</td><td>'+esc4(d.ref||'')+'</td><td class="mut">BL '+esc4(d.bl||'—')+'</td><td class="mut">ETA '+_z221F(d.eta)+'</td><td class="r num">'+_z222N(d.cop,0)+'</td><td></td><td></td></tr>'; }); }); }
  const P=_z221Pagos(acre)||[], o2=Z222.open['f'+acre+'pag'], ab2=o2!=null?o2:false;
  if(P.length){ h+='<tr class="z222-g"><td colspan="7"><button type="button" data-z222="grp" data-k="f'+acre+'pag" aria-expanded="'+ab2+'"><span>Pagadas · '+P.length+'</span><span class="num">'+_z221Dual(P.reduce((a,p)=>{ if(p.cop!=null) a.cop+=p.cop; else a.usd+=p.usd||0; return a; },{cop:0,usd:0}))+'<i class="z222-chev" aria-hidden="true"></i></span></button></td></tr>';
    if(ab2) P.forEach(p=>{ h+='<tr><td class="b" colspan="2">'+esc4(p.con)+'</td><td></td><td></td><td class="r num ok">'+(p.cop!=null?_z222N(p.cop,0):'US$ '+_z222N(p.usd))+'</td><td>'+_z221F(p.f)+'</td><td>'+_z222P('pagada '+_z221F(p.f),'ok')+'</td></tr>'; }); }
  return h+'</tbody></table></div>'; }
function _z222VPlanProv(acre,R){ let h='<div class="scroll"><table class="z222-t"><thead><tr><th>Fecha</th><th>Documento</th><th>Empresa</th><th class="r">Monto</th><th>Estado</th></tr></thead><tbody>', w=null;
  R.slice().sort((a,b)=>a.f.localeCompare(b.f)).forEach(r=>{ const k=r.sem; if(k!==w){ w=k; const q=_z221Suma(R.filter(x=>x.sem===k)); h+='<tr class="z222-g"><td colspan="3" class="b">'+(k===0?'Esta semana':'Semana del '+_z221F(_z221Sem(k)))+'</td><td class="r num b">'+_z221Dual(q)+'</td><td></td></tr>'; }
    h+='<tr><td class="mut">'+_z221F(r.f)+'</td><td>'+(r.id?'Factura '+esc4(r.id):esc4(r.con))+'</td><td class="mut">'+(r.fac?esc4(r.fac.empresa||''):'')+'</td><td class="r num">'+(r.mon==='COP'?_z222N(r.m,0):'US$ '+_z222N(r.m))+'</td><td>'+(_z222Ven(r)?_z222P('vencida','mal'):(r.sem===0?_z222P('esta semana','warn'):_z222P('programada','idle')))+'</td></tr>'; });
  return h+'<tr class="tot"><td colspan="3">Por pagar en 12 semanas</td><td class="r num">'+_z221Dual(_z221Suma(R))+'</td><td></td></tr></tbody></table></div>'; }
function _z222FormProv(acre,R){ const ent='prov:'+acre, hoy=_z221Hoy();
  if(Z222.form===ent+':pago'){ const opts=R.map(r=>'<option value="'+esc4(r.k)+'"'+(Z222.formDoc===r.k?' selected':'')+'>'+(r.id?'Factura '+esc4(r.id):esc4(r.con))+' · '+_z221F(r.f)+' · '+(r.mon==='COP'?_z221Cop(r.m):_z221Usd(r.m))+'</option>').join('');
    return '<form class="z222-form" data-z222f="pago" data-ent="'+ent+'"><label class="w">Documento<select id="z222fD">'+opts+'</select></label><label>Fecha del pago<input id="z222fF" type="date" value="'+hoy+'"></label><label>Monto<input id="z222fM" inputmode="decimal" placeholder="lo que falta"></label><button type="submit" class="z-btn sm z222-pri">Marcar pagado</button><button type="button" class="z-btn q sm" data-z222="form" data-v="">Cancelar</button><small class="mut">Sin monto, se paga completo. Un monto menor queda como pago parcial (solo en cuotas del plan).</small></form>'; }
  if(Z222.form===ent+':cuota') return '<form class="z222-form" data-z222f="cuota" data-ent="'+ent+'"><label class="w">Anticipo o cargo<input id="z222fP" placeholder="Anticipos aduana: Mariangola 3"></label><label>Valor COP<input id="z222fV" inputmode="numeric" placeholder="6,500,000"></label><label>Se paga<input id="z222fF" type="date" value="'+hoy+'"></label><button type="submit" class="z-btn sm z222-pri">Agregar al plan</button><button type="button" class="z-btn q sm" data-z222="form" data-v="">Cancelar</button></form>';
  return ''; }
function _z222VMovProv(acre,R){ const ent='prov:'+acre, c=_v3Cp('pago:'+acre), propio=c&&c.act!=='base';
  let h=_z221FavHTML(acre);
  h+='<div class="z222-bh" style="margin-top:10px"><h3>Por pagar</h3><small>Pasa el mouse por la fecha de pago'+(propio?' o el valor de una cuota en pesos':'')+' y haz clic para cambiarla · el saldo de cada factura viene del estado de cuenta</small></div>';
  h+='<div class="z222-row"><div class="z222-chips"><button type="button" class="z-btn sm z222-pri" data-z222="form" data-v="'+ent+':pago">Registrar pago</button>'+(propio?'<button type="button" class="z-btn sm" data-z222="form" data-v="'+ent+':cuota">+ Anticipo o cargo</button>':'')+'</div></div>';
  h+=_z222Avisos()+_z222FormProv(acre,R);
  h+='<div class="scroll"><table class="z222-t"><thead><tr><th>Documento</th><th>Empresa o concepto</th><th>Vence</th><th>Mora</th><th class="r">Monto</th><th>Se paga</th><th></th></tr></thead><tbody>';
  R.slice().sort((a,b)=>a.f.localeCompare(b.f)).forEach(r=>{ const l={k:r.k,pago:r.f}, cop=r.mon==='COP';
    const val=(!r.id&&r.ed&&r.ed.tipo==='lin'&&cop)?_z222Celda(ent,l,'val',_z222N(r.m,0),'r num b'):'<td class="r num b">'+(cop?_z222N(r.m,0):'US$ '+_z222N(r.m))+'</td>';
    h+='<tr><td class="b">'+(r.id?'Factura '+esc4(r.id):esc4(r.con))+'</td><td>'+(r.fac?esc4(r.fac.empresa||''):_z222P(r.docs?'Anticipo':'Cuota','info'))+'</td><td class="mut">'+(r.fac?_z221F(r.fac.vence):'—')+'</td><td>'+(_z222Ven(r)?_z222P(Math.round((Date.parse(_z221Hoy())-Date.parse(r.fac.vence))/864e5)+' días','mal'):'<span class="mut">—</span>')+'</td>'
      +val+(r.ed?_z222Celda(ent,l,'pago',_z221F(r.f)):'<td>'+_z221F(r.f)+'</td>')+'<td class="r"><button type="button" class="z-btn q sm" data-z222="pagar" data-ent="'+ent+'" data-k="'+esc4(r.k)+'">Pagar</button></td></tr>'; });
  h+='</tbody></table></div>';
  return h+_z222Registro(ent,acre,'prov')+'<div id="z222old"></div>'; }
const _z221ProvAntes222=_z221Prov;
_z221Prov=function(){ const acre=P14.acre; if(acre!=='magnum'&&acre!=='tiba') return _z221ProvAntes222.apply(this,arguments);
  Z221.W=null; const vp=document.getElementById('v-porpagar'), pp=vp&&vp.querySelector('.p14-pp'); if(!pp) return; vp.classList.add('z221','z222');
  _z221TablaProv(pp,acre); const panel=pp.querySelector('.p14-panel'); if(!panel) return;
  ['#z221p','#z222p'].forEach(s=>{ const o=panel.querySelector(s); if(o) o.remove(); });
  const ent='prov:'+acre; if(!Z222.tab[ent]) Z222.tab[ent]='fac';
  const R=_z222Filas(acre), w0=_z221Suma(R.filter(r=>r.sem===0)), F=(typeof cxpActivas==='function'?cxpActivas(acre):[]), hoy=_z221Hoy();
  const V=F.filter(f=>f.vence&&f.vence<hoy), vs=_z221Suma(V.map(f=>({mon:f.moneda==='USD'?'USD':'COP',m:+f.saldo||0}))), vm=V.map(f=>f.vence).sort(), G=_z221Ult30(_z221Pagos(acre)||[]);
  const nG=(_z221Pagos(acre)||[]).filter(p=>p.f>=_p14Iso(addD(TODAY,-30))&&!p.cruce).length, C0=CXP[acre]||{};
  const tot=_z221Suma(R), fac=_z221Suma(F.map(f=>({mon:f.moneda==='USD'?'USD':'COP',m:+f.saldo||0})));
  let h='<div class="p14-card"><div class="z222-ph"><div><h3>'+esc4(_Z222NOM[acre])+'</h3><small class="mut">'+(C0.corte?'estado de cuenta del '+_z221F(C0.corte)+(C0.tipo?' ('+esc4(C0.tipo)+')':''):'sin estado de cuenta')+' · facturas '+_z221Dual(fac)+' · por pagar en el plan '+_z221Dual(tot)+'</small></div>'
    +(document.getElementById('cxpFile-'+acre)?'<button type="button" class="z-btn sm" data-z221="cargar" data-a="'+acre+'">Cargar estado de cuenta</button>':'')+'</div>';
  if(C0.cupo){ const deb=C0.sobrecupo!=null?C0.sobrecupo+C0.cupo:C0.totalArchivo; h+='<div class="p14-alert">Cupo '+_z221Cop(C0.cupo)+' · le debes '+_z221Cop(deb)+' en facturas ('+_z222N((deb-C0.cupo)/C0.cupo*100,0)+' % sobre el cupo). Si se cansan, frenan despachos.</div>'; }
  h+=_z222Tiles([['Pagar esta semana',_z221Dual(w0),'',[[R.filter(r=>r.sem===0).length+' documentos']]],['Vencido',_z221Dual(vs),(vs.cop||vs.usd)?'mal':'',[[V.length?V.length+' factura'+(V.length===1?'':'s')+' · la más vieja venció el '+_z221F(vm[0]):'nada vencido']]],['Pagado',_z221Dual(G),'ok',[['últimos 30 días · '+nG+' pago'+(nG===1?'':'s')]]]]);
  h+=_z222ProvPag(acre,R);
  const nh=_z222DeEnt(ent).length;
  h+=_z222Tabs(ent,[['fac','Facturas',F.length],['plan','Plan de pagos',R.length],['mov','Movimientos',nh?nh+' cambios':'modificar']]);
  const t=Z222.tab[ent];
  h+='<div class="z222-panel" data-p="fac"'+(t==='fac'?'':' hidden')+'>'+(t==='fac'?_z222VFac(acre,R):'')+'</div><div class="z222-panel" data-p="plan"'+(t==='plan'?'':' hidden')+'>'+(t==='plan'?_z222VPlanProv(acre,R):'')+'</div>'
    +'<div class="z222-panel" data-p="mov"'+(t==='mov'?'':' hidden')+'>'+(t==='mov'?_z222VMovProv(acre,R):'<div id="z222old"></div>')+'</div></div>';
  const b=document.createElement('div'); b.id='z222p'; b.className='z222'; b.innerHTML=h; b.dataset.n=R.length; b.dataset.cop=Math.round(tot.cop); b.dataset.usd=_z213r2(tot.usd); panel.insertBefore(b,panel.firstChild);
  const kids=[...panel.children].filter(x=>x!==b&&!x.classList.contains('z221-mas')); let d=panel.querySelector(':scope>details.z221-mas'); if(d){ [...d.children].forEach(x=>{ if(x.tagName!=='SUMMARY') kids.push(x); }); d.remove(); }
  const fd=document.createElement('details'); fd.className='z221-mas'; fd.dataset.k='acr:'+acre; if(_z222Mas('acr:'+acre)) fd.open=true;
  fd.innerHTML='<summary><span>Más opciones: estado de cuenta, regla de pago y la vista de antes</span><span class="z221-chev" aria-hidden="true"></span></summary>';
  kids.forEach(k=>fd.appendChild(k)); b.querySelector('#z222old').appendChild(fd); fd.addEventListener('toggle',()=>{ Z221.mas['acr:'+acre]=fd.open; });
  const i=document.getElementById('z222In'); if(i){ i.focus(); if(i.select&&i.type==='text') i.select(); } };

/* ---------------- cambios: escriben en los registros de siempre y quedan anotados ---------------- */
function _z222Pintar(ent){ if(ent.indexOf('prov:')===0) renderPorPagar(); else { try{ selCliData(ent.slice(4)); }catch(e){ console.warn(e); } } }
function _z222Linea(c,k){ return _z222Lineas(c).find(l=>l.k===k); }
function _z222RawVence(k){ const r=/^ecx/.test(k||'')?((ECX||[]).find(x=>x.id===k)||{}):(ECP[k]||{}); return r.vence||''; }
function _z222Precio(c,k,v){ if(/^ecx/.test(k||'')){ if(typeof ECSEL!=='undefined') ECSEL=c; ecSet(k,'valor',String(v)); return ''; }
  const e=(EQ||[]).find(y=>kOf(y)===k); if(!e) return 'No encontré ese pedido.';
  if(typeof gpDeEq==='function'&&gpDeEq(e)) return (e.derrame||k)+' está en un grupo de precio: su precio se cambia en Precios (Más opciones).';
  _prPoner(e,v,'Ficha'); try{ sincronizarPrecios(); }catch(err){} _ecListo(); return ''; }
function _z222Proy(c,k,v){ if(/^ecx/.test(k||'')){ if(typeof ECSEL!=='undefined') ECSEL=c; ecSet(k,'proyecto',v); } else pcProj(k,v); }
function _z222CliSet(c,l,campo,val,anota){ if(typeof ECSEL!=='undefined') ECSEL=c; const ent='cli:'+c;
  if(campo==='v'){ const v=_z27Num(val); if(!isFinite(v)||v<0) return 'Escribe el precio en dólares, por ejemplo 80,000.00.'; if(v<l.ab-0.005) return l.ped+': el precio no puede quedar por debajo de lo pagado (US$ '+_z222N(l.ab)+').';
    if(Math.abs(v-l.v)<0.005) return ''; const er=_z222Precio(c,l.k,v); if(er) return er;
    if(anota) _z222Anotar({ent,cat:'ec',tipo:'Precio',c:'warn',k:l.k,campo,lbl:l.ped,antes:'US$ '+_z222N(l.v),desp:'US$ '+_z222N(v),old:l.v}); return ''; }
  if(campo==='ve'){ if((val||'')===(l.ve||'')) return ''; const old=_z222RawVence(l.k); ecSet(l.k,'vence',val||'');
    if(anota) _z222Anotar({ent,cat:'ec',tipo:'Vence',c:'warn',k:l.k,campo,lbl:l.ped,antes:l.ve?_z221F(l.ve):'sin fecha',desp:val?_z221F(val):'sin fecha',old}); return ''; }
  if(campo==='proy'){ const v=(''+val).trim(); if(v===(l.proy||'')) return ''; _z222Proy(c,l.k,v);
    if(anota) _z222Anotar({ent,cat:'ec',tipo:'Proyecto',c:'warn',k:l.k,campo,lbl:l.ped,antes:l.proy||'—',desp:v||'—',old:l.proy||''}); return ''; }
  if(campo==='cta'){ if(val===l.cta) return ''; z217Mover(l.k,val);
    if(anota) _z222Anotar({ent,cat:'ec',tipo:'Cuenta',c:'warn',k:l.k,campo,lbl:l.ped,antes:l.cta==='ex'?'Extras':'Minigranjas',desp:val==='ex'?'Extras':'Minigranjas',old:l.cta}); return ''; }
  if(campo==='sb'){ const on=!!val;
    if(l.tipo==='eq'){ if(!l.e) return 'No encontré ese pedido.'; prStandby(l.e,on); _ecListo(); } else { const x=(ECX||[]).find(y=>y.id===l.k); if(!x) return 'No encontré esa línea.'; if(on) x.standby=true; else delete x.standby; _ecListo(); }
    if(anota) _z222Anotar({ent,cat:'ec',tipo:'Standby',c:'idle',k:l.k,campo,lbl:l.ped,antes:on?'en el estado de cuenta':'standby',desp:on?'standby (sale del saldo)':'vuelve al estado de cuenta',old:!on}); return ''; }
  return ''; }
function _z222ProvSet(acre,r,campo,val,anota){ const ent='prov:'+acre;
  if(campo==='pago'){ if(!val||val===r.f) return ''; if(!_z216Fecha(r.ed,val,'Pasa al '+_z221F(val))) return 'No pude mover esa fecha.';
    if(anota) _z222Anotar({ent,cat:'ec',tipo:'Fecha de pago',c:'warn',k:r.k,campo,lbl:r.id?'Factura '+r.id:r.con,antes:_z221F(r.f),desp:_z221F(val),old:r.f,ed:r.ed}); return ''; }
  if(campo==='val'){ const v=Math.round(_z27Num(val)); if(!(v>0)) return 'Escribe el valor en pesos, por ejemplo 12,500,000.'; if(v===Math.round(r.m)) return '';
    const c=_v3Cp(r.ed.cp); if(!c) return 'No encontré el plan.'; _v3LinSet(c,c.act,r.ed.id,'cop',v); guardar4();
    if(anota) _z222Anotar({ent,cat:'ec',tipo:'Valor',c:'warn',k:r.k,campo,lbl:r.con,antes:_z221Cop(r.m),desp:_z221Cop(v),old:Math.round(r.m),ed:r.ed}); return ''; }
  return ''; }
function _z222Commit(val){ const e=Z222.ed; if(!e) return; Z222.ed=null; Z222.err='';
  let err='';
  try{
    if(e.ent.indexOf('cli:')===0){ const c=e.ent.slice(4), l=_z222Linea(c,e.k); err=l?_z222CliSet(c,l,e.f,val,true):'No encontré esa línea.'; }
    else { const acre=e.ent.slice(5), r=_z222Filas(acre).find(x=>x.k===e.k); err=r?_z222ProvSet(acre,r,e.f,val,true):'No encontré esa cuota.'; }
  }catch(x){ console.warn('v2.22',x); err='No se pudo guardar el cambio.'; }
  Z222.err=err||''; _z222Pintar(e.ent); }
function _z222Undo(ent){ const H=_z222Hist(); let i=-1; for(let j=H.length-1;j>=0;j--){ if(H[j].ent===ent){ i=j; break; } } if(i<0) return; const x=H[i];
  try{
    if(ent.indexOf('cli:')===0){ const c=ent.slice(4); if(typeof ECSEL!=='undefined') ECSEL=c;
      if(x.campo==='abono'){ const a=(ECA||[]).find(y=>y.id===x.eca); if(a){ (a.aplicado||[]).forEach(p=>_ecSumar(p.k,p.i,-p.monto)); ECA=ECA.filter(y=>y.id!==x.eca); } _ecListo(); }
      else if(x.campo==='nuevo'){ const ix=(ECX||[]).findIndex(y=>y.id===x.k); if(ix>=0){ if(+ECX[ix].abonado>0.005){ Z222.err='Esa línea ya tiene abonos: primero deshaz el abono.'; return void _z222Pintar(ent); } ECX.splice(ix,1); } _ecListo(); }
      else if(x.campo==='v'){ const er=_z222Precio(c,x.k,x.old); if(er){ Z222.err=er; return void _z222Pintar(ent); } }
      else if(x.campo==='ve') ecSet(x.k,'vence',x.old||'');
      else if(x.campo==='proy') _z222Proy(c,x.k,x.old||'');
      else if(x.campo==='cta') z217Mover(x.k,x.old);
      else if(x.campo==='sb'){ const l=_z222Linea(c,x.k)||{k:x.k,tipo:/^ecx/.test(x.k)?'x':'eq',e:(EQ||[]).find(y=>kOf(y)===x.k)}; _z222CliSet(c,l,'sb',x.old,false); } }
    else { const acre=ent.slice(5);
      if(x.campo==='pago'&&x.ed) _z216Fecha(x.ed,x.old,'Vuelve al '+_z221F(x.old));
      else if(x.campo==='val'&&x.ed){ const c=_v3Cp(x.ed.cp); if(c) _v3LinSet(c,c.act,x.ed.id,'cop',x.old); }
      else if(x.campo==='pago-reg'){ const L=_z27Reg()[x.lin]||[], k=L.findIndex(r=>r.ts===x.ts); if(k>=0) z27Quitar(x.lin,k); }
      else if(x.campo==='pago-fx') cxpPagada(acre,x.id,false);
      else if(x.campo==='cuota'){ const c=_v3Cp('pago:'+acre); if(c) _v3LinDel(c,c.act,x.lin); }
      guardar4(); } }catch(err){ console.warn('v2.22 deshacer',err); Z222.err='No se pudo deshacer.'; return void _z222Pintar(ent); }
  H.splice(i,1); Z222.err=''; Z222.msg='Cambio deshecho: '+(x.lbl||x.tipo)+'.'; _z222Pintar(ent); }

/* clic afuera de la celda que se edita: guarda primero y luego hace lo del clic (sin perder el clic) */
function _z222Flush(){ const p=Z222.pend; if(!p) return false; Z222.pend=null; clearTimeout(p.t); if(Z222.ed===p.ed) _z222Commit(p.v); return true; }
document.addEventListener('pointerdown',e=>{ if(!Z222.ed||Z222.pend) return; const inp=document.getElementById('z222In'); if(!inp||(e.target.closest&&e.target.closest('td.z222-editing'))) return;
  Z222.pend={ed:Z222.ed,v:inp.value,t:setTimeout(_z222Flush,350)}; },true);
document.addEventListener('click',e=>{ const td=e.target.closest&&e.target.closest('td.z222-edc');
  const nuevo=td?{ent:td.dataset.ent,k:td.dataset.ek,f:td.dataset.ef}:null, t=!td&&e.target.closest&&e.target.closest('[data-z222]');
  const ent=t?(t.dataset.ent||(t.closest('#z222p')?'prov:'+P14.acre:'cli:'+(typeof ECSEL!=='undefined'?ECSEL:''))):'';
  _z222Flush();
  if(nuevo){ Z222.ed=nuevo; Z222.err=''; Z222.msg=''; _z222Pintar(nuevo.ent); const i=document.getElementById('z222In'); if(i){ i.focus(); if(i.select&&i.type==='text') i.select(); } return; }
  if(!t) return; const a=t.dataset.z222, d=t.dataset;
  if(a==='previo') return;
  if(a==='cli'){ const it=_z221ClientesLista().find(x=>x.c===d.c); selCli(d.c,it?it.el:null); setTimeout(()=>{ const b=document.getElementById('z222c'); if(b&&b.scrollIntoView) b.scrollIntoView({block:'start',behavior:'smooth'}); },0); return; }
  if(a==='saldados'){ Z222.verSaldados=!Z222.verSaldados; _z222Tarjetas(typeof ECSEL!=='undefined'?ECSEL:null); return; }
  if(a==='tab'){ Z222.tab[ent]=d.t; Z222.ed=null; Z222.form=null; if(ent.indexOf('cli:')===0&&d.t!=='mov'&&typeof Z221!=='undefined') Z221.mas[ent]=false; _z222Pintar(ent); return; }
  if(a==='cob'){ Z222.cob[ent.slice(4)]=d.f; _z222Pintar(ent); return; }
  if(a==='pg'){ Z222.pg[d.a]=d.f; renderPorPagar(); return; }
  if(a==='grp'){ Z222.open[d.k]=!(t.getAttribute('aria-expanded')==='true'); _z222Pintar(ent); return; }
  if(a==='exp'){ Z222.exp[d.k]=!Z222.exp[d.k]; _z222Pintar(ent); return; }
  if(a==='cta'){ Z222.cta[ent.slice(4)]=d.v; _z222Pintar(ent); return; }
  if(a==='fmov'){ Z222.fmov[ent]=d.v; _z222Pintar(ent); return; }
  if(a==='mexp'){ Z222.mexp[d.k]=!Z222.mexp[d.k]; _z222Pintar(ent); return; }
  if(a==='form'){ Z222.form=d.v||null; Z222.formDoc=null; Z222.err=''; if(Z222.form) Z222.tab[ent]='mov'; _z222Pintar(ent); const f=document.querySelector('.z222-form input,.z222-form select'); if(f) f.focus(); return; }
  if(a==='pagar'){ Z222.form=ent+':pago'; Z222.formDoc=d.k; Z222.err=''; _z222Pintar(ent); const m=document.getElementById('z222fM'); if(m) m.focus(); return; }
  if(a==='sb'){ const c=ent.slice(4), l=_z222Linea(c,d.k); Z222.err=l?(_z222CliSet(c,l,'sb',!l.sb,true)||''):'No encontré esa línea.'; _z222Pintar(ent); return; }
  if(a==='undo'){ _z222Undo(ent); return; }
  if(a==='plan'){ const cp=_v3Cp('cobro:'+d.c); if(cp) z26Abrir(cp.id); return; } });
document.addEventListener('change',e=>{ const t=e.target; if(t&&t.dataset&&t.dataset.z222==='previo'){ Z222.previo=t.checked; _z222Pintar('cli:'+(typeof ECSEL!=='undefined'?ECSEL:'')); }
  if(t&&t.id==='z222In'&&t.tagName==='SELECT') _z222Commit(t.value); });
document.addEventListener('keydown',e=>{ const t=e.target; if(!t) return;
  if(t.id==='z222In'){ if(e.key==='Enter'){ e.preventDefault(); _z222Commit(t.value); } else if(e.key==='Escape'){ const ent=Z222.ed&&Z222.ed.ent; Z222.ed=null; if(ent) _z222Pintar(ent); } return; }
  if(e.key==='Enter'&&t.classList&&t.classList.contains('z222-edc')){ e.preventDefault(); t.click(); } });
document.addEventListener('submit',e=>{ const f=e.target; if(!f||!f.dataset||!f.dataset.z222f) return; e.preventDefault(); Z222.err='';
  const ent=f.dataset.ent, g=id=>{ const n=document.getElementById(id); return n?n.value:''; }, num=v=>parseFloat(String(v||'').replace(/,/g,'')), hoy=_z221Hoy();
  if(f.dataset.z222f==='abono'){ const c=ent.slice(4), m=num(g('z222fM')), fe=g('z222fF')||hoy, cta=g('z222fC'), nota=g('z222fN').trim();
    const mon=g('z222fMon')==='COP'?'COP':'USD', trm=mon==='COP'?Math.round(_z223TrmInfo(fe).v*100)/100:null;
    if(!(m>0)){ Z222.err='Escribe el monto del abono en '+(mon==='COP'?'pesos.':'dólares.'); return void _z222Pintar(ent); }
    const a={id:'eca'+((typeof _gidNuevo==='function')?_gidNuevo().replace(/^sp/,''):Date.now().toString(36)),cliente:c,fecha:fe,usd:Math.round((mon==='COP'?m/trm:m)*100)/100,cop:mon==='COP'?Math.round(m):null,trm,nota:nota||'Abono registrado'};
    if(cta) a.cta=cta; ecAbonoAplicar(c,a,null); ECA.push(a);
    const lab=_z222Aplicados(c).lab; _z222Anotar({ent,cat:'pagos',tipo:'Abono',c:'ok',campo:'abono',eca:a.id,lbl:(a.nota)+(cta?' · '+(cta==='ex'?'Extras':'Minigranjas'):''),desp:(a.cop?'COP '+_z222N(a.cop,0)+' · ':'')+'US$ '+_z222N(a.usd),ap:(a.aplicado||[]).map(p=>({n:lab[p.k]||p.k,m:p.monto}))});
    Z222.form=null; _ecListo(); return; }
  if(f.dataset.z222f==='linea'){ const c=ent.slice(4), p=g('z222fP').trim(), v=num(g('z222fV')), fe=g('z222fF'), cta=g('z222fC');
    if(!p){ Z222.err='Escribe qué producto o cargo es.'; return void _z222Pintar(ent); } if(!(v>0)){ Z222.err='Escribe el valor en dólares.'; return void _z222Pintar(ent); }
    const x={id:'ecx'+((typeof _gidNuevo==='function')?_gidNuevo().replace(/^sp/,''):Date.now().toString(36)),cliente:c,tipo:'cargo',pedido:p,equipo:'',proyecto:'',etd:'',valor:Math.round(v*100)/100,abonado:0,vence:fe||'',nota:'Ficha',tercero:'',pagoT:false};
    if(cta) x.cta=cta; ECX.push(x); _z222Anotar({ent,cat:'ec',tipo:'Nuevo',c:'info',campo:'nuevo',k:x.id,lbl:p+(cta?' · '+(cta==='ex'?'Extras':'Minigranjas'):''),desp:'US$ '+_z222N(x.valor)+(fe?' · vence '+_z221F(fe):'')});
    Z222.form=null; _ecListo(); return; }
  if(f.dataset.z222f==='pago'){ const acre=ent.slice(5), r=_z222Filas(acre).find(x=>x.k===g('z222fD')), fe=g('z222fF')||hoy, mv=g('z222fM').trim();
    if(!r){ Z222.err='Escoge el documento.'; return void _z222Pintar(ent); }
    const tot=r.m, m=mv?num(mv):tot; if(!(m>0)){ Z222.err='Escribe el monto o déjalo vacío para pagarlo completo.'; return void _z222Pintar(ent); }
    if(m>tot+0.5){ Z222.err='El pago no puede ser mayor que lo que falta ('+(r.mon==='COP'?_z221Cop(tot):_z221Usd(tot))+').'; return void _z222Pintar(ent); }
    const nom=r.id?'Factura '+r.id:r.con;
    if(r.ed&&r.ed.tipo==='lin'){ const trm=r.mon==='COP'?(_z2132TrmDia(fe)||_p14Trm()):1, usd=_z213r2(r.mon==='COP'?m/trm:m);
      if(z27Pagar(r.ed.cp,r.ed.id,r.mon==='COP'?{f:fe,medio:'banco',ref:'Ficha',cop:mv?Math.round(m):null}:{m:usd,f:fe,medio:'banco',ref:'Ficha'})){ const L=_z27Reg()[r.ed.id]||[], x=L[L.length-1]||{};
        _z222Anotar({ent,cat:'pagos',tipo:m>=tot-0.5?'Pago':'Pago parcial',c:'ok',campo:'pago-reg',lin:r.ed.id,ts:x.ts,pf:fe,pm:m,lbl:nom+' · '+_z221F(fe),desp:r.mon==='COP'?_z221Cop(m):_z221Usd(m)}); } }
    else if(r.ed&&r.ed.tipo==='fx'){ if(m<tot-0.5){ Z222.err='Una factura de la regla se paga completa; para pagos parciales usa el plan propio.'; return void _z222Pintar(ent); }
      const c=_v3Cp('pago:'+acre); _z2131FxPag(c,r.id,true); const k=acre+':'+r.id; CXPMIO[k]=CXPMIO[k]||{}; CXPMIO[k].pagadaF=fe; CXPMIO[k].pagadaM=Math.round(m); CXPMIO[k].pagadaMon=r.mon;
      _z222Anotar({ent,cat:'pagos',tipo:'Pago',c:'ok',campo:'pago-fx',id:r.id,pf:fe,pm:m,lbl:nom+' · '+_z221F(fe),desp:r.mon==='COP'?_z221Cop(m):_z221Usd(m)}); }
    Z222.form=null; guardar4(); renderPorPagar(); return; }
  if(f.dataset.z222f==='cuota'){ const acre=ent.slice(5), c=_v3Cp('pago:'+acre), p=g('z222fP').trim(), v=Math.round(num(g('z222fV'))), fe=g('z222fF');
    if(!c||c.act==='base'){ Z222.err=_Z222NOM[acre]+' no tiene plan propio: las cuotas nuevas van en un plan propio.'; return void _z222Pintar(ent); }
    if(!p){ Z222.err='Escribe qué anticipo o cargo es.'; return void _z222Pintar(ent); } if(!(v>0)){ Z222.err='Escribe el valor en pesos.'; return void _z222Pintar(ent); } if(!fe){ Z222.err='Escribe cuándo se paga.'; return void _z222Pintar(ent); }
    let id=null; Z213.mudo++; try{ id=_v3LinAdd(c,c.act,fe,_z213r2(v/_z213Trm()),p); if(id){ const x=_z213Raw(c,c.act,id); if(x){ x.mon='COP'; x.cop=v; } } } finally{ Z213.mudo--; }
    if(!id){ Z222.err='No pude agregar la cuota.'; return void _z222Pintar(ent); }
    try{ _z213Log(c,{v:c.act,id,n:p,k:'add',a:{f:fe,m:_z213r2(v/_z213Trm()),cop:v}}); }catch(err){}
    _z222Anotar({ent,cat:'ec',tipo:'Nuevo',c:'info',campo:'cuota',lin:id,lbl:p,desp:_z221Cop(v)+' · se paga '+_z221F(fe)});
    Z222.form=null; guardar4(); renderPorPagar(); return; } });

/* ---------------- actualización preparada: documentos de una cuota (anticipos con file, BL y ETA) ---------------- */
function _ztpDocsLinea(paso){ const c=_v3Cp(paso.cp); if(!c||c.act==='base'){ _z2141Nota(paso,'no se agregó: sin plan propio'); return false; }
  const l=_v3Lin(c,c.act).find(y=>y.f===paso.f&&(y.c||'')===paso.dest); if(!l){ _z2141Nota(paso,'no encontré la cuota del '+paso.f); return false; }
  const r=_z213Raw(c,c.act,l.id); if(!r){ _z2141Nota(paso,'no encontré la cuota guardada'); return false; }
  if(Array.isArray(r.docs)&&r.docs.length){ _z2141Nota(paso,'ya estaba'); return false; } r.docs=(paso.docs||[]).map(d=>Object.assign({},d)); return true; }
const _ztpUnoAntes222=_ztpUno;
_ztpUno=async function(P,hecho){ const L=(P&&P.pasos)||[]; if(!L.some(p=>p.tipo==='docsLinea')) return _ztpUnoAntes222.apply(this,arguments);
  const r=await _ztpUnoAntes222.call(this,Object.assign({},P,{pasos:L.filter(p=>p.tipo!=='docsLinea')}),hecho);   /* después: la cuota ya existe */
  L.filter(p=>p.tipo==='docsLinea').forEach(p=>{ _ztpDocsLinea(p); hecho.push(p.nombre); });
  const k=_ztpLlave(P); if(CONFIG.cambios&&CONFIG.cambios[k]) CONFIG.cambios[k].pasos=hecho.slice(); return r; };
