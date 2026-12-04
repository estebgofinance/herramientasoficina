/* ===================================================================
   v2.7 · Planes: un acuerdo vigente por contraparte (las demás versiones son historial),
   cuotas con estado (pagada con fecha y medio; cobrada según los abonos, lo más viejo primero),
   pendientes arriba de la tabla, armar acuerdo con 4 datos o pegando, cobertura y efecto en la Caja
   antes de guardar. Tablero: el sankey de la plata (semana, 4 o 12 semanas) en lugar de "Requiere atención".
   Estado: solo agrega PLANES.reg (pagos con fecha y medio) y PLANES.planes[].cambios. Nada se borra.
   =================================================================== */
var Z27={sk:{m:'s',i:0},gen:null,pg:null,undoFn:null,tGen:null};
const _Z27MED=[['banco','Banco'],['finkargo','Finkargo'],['cruce','Cruce']];
const _z27r2=v=>Math.round((+v||0)*100)/100;
function _z27Med(k){ const o=_Z27MED.find(x=>x[0]===k); return o?o[1]:(k||'—'); }
function _z27Reg(){ if(!PLANES.reg||typeof PLANES.reg!=='object'||Array.isArray(PLANES.reg)) PLANES.reg={}; return PLANES.reg; }
function _z27RegSum(id){ return (_z27Reg()[id]||[]).reduce((a,r)=>a+(+r.m||0),0); }
/* números escritos a la colombiana o a la gringa: 85.357 · 85,357 · 85.357,50 · 85,357.50 */
function _z27Num(s){ s=(''+(s==null?'':s)).replace(/[^\d.,-]/g,''); if(!s) return NaN;
  const lc=s.lastIndexOf(','), ld=s.lastIndexOf('.');
  if(lc>=0&&ld>=0){ const dec=lc>ld?',':'.', th=dec===','?'.':','; s=s.split(th).join('').replace(dec,'.'); }
  else if(lc>=0||ld>=0){ const sep=lc>=0?',':'.', pa=s.split(sep); s=(pa.length>2||(pa.length===2&&pa[1].length===3))?pa.join(''):pa.join('.'); }
  return parseFloat(s); }

/* ---- pagos registrados: fecha, monto, medio y referencia (PLANES.reg); PLANES.real queda como la suma ---- */
function z27Pagar(cpId,id,o){
  const c=_v3Cp(cpId); if(!c) return false; const l=_v3Lin(c,c.act).find(x=>x.id===id); if(!l) return false;
  const R=_v3Real(), G=_z27Reg(), ya=+R[id]||0; o=o||{};
  if(ya>0.005&&!(G[id]&&G[id].length)) G[id]=[{f:'',m:_z27r2(ya),medio:'',ref:'registrado antes de la v2.7'}];
  const m=o.m!=null?+o.m:Math.max(0,l.m-ya); if(!(m>0.005)) return false;
  (G[id]=G[id]||[]).push({f:o.f||_p14Iso(TODAY),m:_z27r2(m),medio:o.medio||'banco',ref:o.ref||'',ts:Date.now()});
  R[id]=_z27r2(_z27RegSum(id)); return true; }
function z27Quitar(id,k){ const G=_z27Reg(), L=G[id]; if(!L||!L[k]) return; L.splice(k,1); if(!L.length) delete G[id];
  const s=_z27RegSum(id), R=_v3Real(); if(s>0.005) R[id]=_z27r2(s); else delete R[id]; }
/* al mover un giro del plan "a" de China cambia su llave: los pagos registrados se mueven con él */
const _v3LinSetAntes27=_v3LinSet;
_v3LinSet=function(c,vid,id,campo,val){ let mov=null; const G=_z27Reg();
  if(campo==='f'&&vid==='a'&&c&&c.tipo==='Negociado'&&c.dir==='p'&&G[id]){ const ps=(''+id).split('|'); if(val&&val!==ps[1]) mov={de:id,a:'pc|'+val+'|'+ps[2]}; }
  const r=_v3LinSetAntes27.apply(this,arguments);
  if(mov&&G[mov.de]){ G[mov.a]=(G[mov.a]||[]).concat(G[mov.de]); delete G[mov.de]; }
  return r; };
const _v3LinDelAntes27=_v3LinDel;
_v3LinDel=function(c,vid,id){ const r=_v3LinDelAntes27.apply(this,arguments); delete _z27Reg()[id]; return r; };

/* ---- cobros: los abonos del cliente pagan las cuotas del acuerdo, lo más viejo primero ---- */
function _z27Cob(c){ const vacio={map:{},ab:0,desde:null,abonos:[],sobra:0};
  if(!c||c.dir!=='c'||c.act==='base') return vacio;
  const L=_v3Lin(c,c.act).filter(l=>!l.cump&&!l.sint&&l.m>0.005&&l.f).sort(_v3PorF); if(!L.length) return vacio;
  const desde=_p14Lun(_p14D(L[0].f)), abonos=(ECA||[]).filter(a=>a.cliente===c.n&&!a.via).filter(a=>{ const d=_ecFecha(a.fecha); return d&&d>=desde; });
  let ab=abonos.reduce((s,a)=>s+(+a.usd||0),0); const tot=ab, map={};
  L.forEach(l=>{ const t=Math.min(l.m,ab); map[l.id]=t; ab-=t; });
  return {map,ab:tot,desde,abonos,sobra:ab}; }
/* lo que cuenta en la Caja es lo pendiente: cuotas de cobro menos lo abonado; pagos (fuera de China) menos lo pagado */
const _v3ActAntes27=_v3Act;
_v3Act=function(c){ const L=_v3ActAntes27.apply(this,arguments);
  if(!c||c.act==='base'||!L.length) return L;
  if(c.dir==='c'){ const k=_z27Cob(c); return L.map(l=>Object.assign({},l,{m:_z27r2(l.m-(k.map[l.id]||0))})).filter(l=>l.m>0.005); }
  if(c.dir==='p'&&!_V3PROV[c.prov]){ const R=_v3Real(); return L.map(l=>Object.assign({},l,{m:_z27r2(l.m-(+R[l.id]||0))})).filter(l=>l.m>0.005); }
  return L; };
/* la Caja ya no resta "lo recibido esta semana" aparte: viene descontado en cada cuota */
const _p14CalcAntes27=p14Calc;
p14Calc=function(){ const s=_v3RecSem; _v3RecSem=function(){ return 0; };
  try{ return _p14CalcAntes27.apply(this,arguments); } finally { _v3RecSem=s; } };
_z26Prom=function(c){ const k=_z27Cob(c), L=_v3Lin(c,c.act).filter(l=>!l.cump&&l.m>0.005&&l.f).sort(_v3PorF);
  const P=L.filter(l=>{ const d=_p14D(l.f); return d&&d<TODAY; }).map(l=>({l,p:l.m-(k.map[l.id]||0)})).filter(x=>x.p>0.5);
  if(!P.length) return {sin:0,n:0,desde:null,primera:null,plan:0,rec:0};
  const primera=_p14D(P[0].l.f);
  return {sin:P.reduce((a,x)=>a+x.p,0),n:P.length,desde:_p14Lun(primera),primera,plan:P.reduce((a,x)=>a+x.l.m,0),rec:P.reduce((a,x)=>a+(k.map[x.l.id]||0),0)}; };
function z27Cobrar(cpId,o){ const c=_v3Cp(cpId); if(!c||c.dir!=='c') return null;
  const a={id:'eca'+((typeof _gidNuevo==='function')?_gidNuevo().replace(/^sp/,''):Date.now().toString(36)),cliente:c.n,fecha:o.f||_p14Iso(TODAY),usd:_z27r2(o.m),
    cop:o.cop||null,trm:o.trm||null,nota:o.nota||''};
  ecAbonoAplicar(c.n,a,null); ECA.push(a); return a; }
function _z27DesCobrar(a){ if(!a) return; (a.aplicado||[]).forEach(p=>_ecSumar(p.k,p.i,-p.monto)); ECA=ECA.filter(x=>x.id!==a.id); }

/* ---- estado de cada cuota ---- */
function _z27Est(c,l,k,edit){ const d=_p14D(l.f), past=!!(d&&d<TODAY), w=l.f?_v3Wk(l.f):null;
  if(!edit) return {k:past?'crit':'idle',t:past?'Vencida':'Automática',pag:0,pend:l.m,past,w};
  if(c.dir==='c'){ const r=(k&&k.map[l.id])||0;
    if(l.cump||(l.m>0.005&&r>=l.m-0.5)) return {k:'ok',t:'Cobrada',pag:l.m,pend:0,past,w};
    if(past) return {k:r>0.5?'warn':'crit',t:r>0.5?'Parcial · incumplida':'Incumplida',pag:r,pend:l.m-r,past,w};
    return {k:r>0.5?'warn':'info',t:r>0.5?'Parcial':(w===0?'Esta semana':'Programada'),pag:r,pend:l.m-r,past,w}; }
  const rv=+_v3Real()[l.id]||0;
  if(l.m>0.005&&rv>=l.m-0.5) return {k:'ok',t:'Pagada',pag:rv,pend:0,past,w};
  if(past) return {k:'crit',t:rv>0.5?'Parcial · vencida':'Sin registrar',pag:rv,pend:Math.max(0,l.m-rv),past,w};
  return {k:rv>0.5?'warn':'info',t:rv>0.5?'Parcial':(w===0?'Esta semana':'Programada'),pag:rv,pend:Math.max(0,l.m-rv),past,w}; }
function _z27Vista(c){ const edit=c.act!=='base', k=c.dir==='c'&&edit?_z27Cob(c):null;
  const L=_v3Lin(c,c.act).filter(l=>!l.sint&&!(edit&&l.cump&&c.dir==='p')).sort(_v3PorF).map(l=>({l,e:_z27Est(c,l,k,edit)}));
  return {edit,k,L,pend:L.reduce((a,x)=>a+Math.max(0,x.e.pend),0),tot:L.reduce((a,x)=>a+x.l.m,0)}; }

/* ---- cobertura: qué parte de la deuda cubre un acuerdo ---- */
function _z27Cobertura(c,L){ const tot=L.reduce((a,l)=>a+(+l.m||0),0);
  if(c.dir==='p'&&_V3PROV[c.prov]){ const D=c.deudas||[], v=D.filter(x=>x.venc).reduce((a,x)=>a+x.m,0);
    const F=_v3Fifo(D,L.filter(l=>l.m>0.005&&l.f).map((l,i)=>({id:'q'+i,f:l.f,m:+l.m})).sort(_v3PorF)); let cv=0, ad=0;
    F.R.forEach(r=>{ const u=r.d.m-r.rest; if(r.d.venc) cv+=u; else ad+=u; });
    return {lab:'Vencido',base:v,cub:cv,ad,sobra:Math.max(0,tot-cv-ad),tot}; }
  if(c.dir==='c'){ const t=ecTotales(c.n)||{}, v=+t.vencido||0, sa=+t.saldo||0, cv=Math.min(tot,v), ad=Math.min(tot-cv,Math.max(0,sa-v));
    return {lab:'Vencido',base:v,cub:cv,ad,sobra:Math.max(0,tot-cv-ad),tot}; }
  const tb=(c.base||[]).reduce((a,l)=>a+l.m,0); return {lab:'Deuda',base:tb,cub:Math.min(tot,tb),ad:0,sobra:Math.max(0,tot-tb),tot}; }
function _z27CovHTML(k){ if(!k||(k.base<0.5&&k.tot<0.5)) return ''; const falta=Math.max(0,k.base-k.cub), S=Math.max(1,k.cub+falta+k.ad+k.sobra);
  const seg=(v,col)=>v>0.5?'<i style="width:'+(v/S*100).toFixed(2)+'%;background:'+col+'"></i>':'';
  const pct=k.base>0.5?Math.round(k.cub/k.base*100):100;
  return '<div class="z-cov"><div class="bar" aria-hidden="true">'+seg(k.cub,'var(--z-ok)')+seg(falta,'var(--z-crit)')+seg(k.ad,'var(--z-info)')+seg(k.sobra,'#A0A7AE')+'</div>'
    +'<div class="lg"><span>'+k.lab+' '+_z26m(k.base)+' · cubierto '+pct+' %'+(falta>0.5?' · <b style="color:var(--z-crit)">sin cubrir '+_z26m(falta)+'</b>':'')+'</span>'
    +'<span>'+(k.ad>0.5?'Adelanto '+_z26m(k.ad):'')+(k.sobra>0.5?(k.ad>0.5?' · ':'')+'Por encima de la deuda '+_z26m(k.sobra):'')+'</span></div></div>'; }

/* ---- acuerdos: crear (borrador o vigente), activar, correr, ajustar ---- */
function _z27Crear(c,L,nombre,activar){ const p=_v3PlanDe(c), vid=_v3SigId(p), china=c.dir==='p'&&!!_V3PROV[c.prov];
  const v={id:vid,nombre:nombre||'Acuerdo '+_p14F(TODAY),fecha:_p14Iso(TODAY),origen:'Zentrack',estado:activar?'activo':'borrador',
    lineas:L.filter(l=>+l.m>0.005&&l.f).sort(_v3PorF).map(l=>{ const d=_p14D(l.f); return {id:_v3Nid(),sem:d?_p14Iso(_p14Lun(d)):l.f,fecha:l.f,monto:_z27r2(l.m),dest:l.c||(china?'china':'')}; })};
  p.versiones=p.versiones||[]; p.versiones.push(v); if(activar) _z27Activar(c,vid); return v; }
function _z27Activar(c,vid){ const p=_v3PlanDe(c), prev=p.activa||c.act; p.activa=vid;
  (p.versiones||[]).forEach(v=>{ if(v.id===vid) v.estado='activo'; else if(v.estado==='activo') v.estado='reemplazado'; });
  p.enCaja=true; if(c.exK&&PLANES.excl) delete PLANES.excl[c.exK];
  if(prev!==vid) (p.cambios=p.cambios||[]).push({f:_p14Iso(TODAY),de:prev,a:vid}); }
function _z27Correr(c,id,dias){ const l=_v3Lin(c,c.act).find(x=>x.id===id); if(!l||!l.f) return null;
  const d0=_p14D(l.f), iso=_p14Iso(addD(d0<TODAY?TODAY:d0,dias)); _v3LinSet(c,c.act,id,'f',iso); return iso; }
function _z27AjLab(c){ return c.dir==='c'?'Ajustar al saldo':(_V3PROV[c.prov]?'Ajustar al vencido':'Ajustar a la deuda'); }
function _z27Ajustar(c){ const V=_z27Vista(c); if(!V.edit) return null; let meta;
  if(c.dir==='c') meta=+(ecTotales(c.n)||{}).saldo||0; else if(_V3PROV[c.prov]) meta=(c.deudas||[]).filter(x=>x.venc).reduce((a,x)=>a+x.m,0); else meta=(c.base||[]).reduce((a,l)=>a+l.m,0);
  const dif=_z27r2(meta-V.pend); if(Math.abs(dif)<0.5) return null;
  const P=V.L.filter(x=>x.e.pend>0.5&&x.l.f).sort((a,b)=>_v3PorF(a.l,b.l));
  if(dif>0){ if(!P.length){ _v3LinAdd(c,c.act,_p14Iso(addD(TODAY,7)),dif,''); return 'Cuota nueva de '+_z26m(dif); }
    const x=P[P.length-1]; _v3LinSet(c,c.act,x.l.id,'m',_z27r2(x.l.m+dif)); return 'La última cuota sube '+_z26m(dif); }
  let r=-dif; for(let j=P.length-1;j>=0&&r>0.005;j--){ const x=P[j], t=Math.min(x.e.pend,r), nm=_z27r2(x.l.m-t);
    if(nm<0.5&&x.e.pag<0.5) _v3LinDel(c,c.act,x.l.id); else _v3LinSet(c,c.act,x.l.id,'m',nm); r-=t; }
  return 'El acuerdo baja '+_z26m(-dif); }
function _z27Min(X){ const C=X.cierre; let mi=0; C.forEach((v,i)=>{ if(v<C[mi]) mi=i; }); return {v:C[mi],i:mi,W:X.W}; }
function _z27Sim(fn){ const s=_z26Snap(); try{ fn(); return _z27Min(p14Calc('pago')); } finally { const o=JSON.parse(s); PLANES=o.PLANES; PLANCHINA=o.PLANCHINA; PROM=o.PROM; } }

/* ---- armar acuerdo: con 4 datos o pegando fechas y montos ---- */
const _Z27MES={ene:0,jan:0,feb:1,mar:2,abr:3,apr:3,may:4,jun:5,jul:6,ago:7,aug:7,sep:8,set:8,oct:9,nov:10,dic:11,dec:11};
function _z27Anio(d,mo,y){ if(y){ y=+y; if(y<100) y+=2000; return new Date(y,mo,d); } let r=new Date(TODAY.getFullYear(),mo,d); if(r<addD(TODAY,-180)) r=new Date(TODAY.getFullYear()+1,mo,d); return r; }
function _z27Fecha(s){ let m=s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/); if(m) return {d:new Date(+m[1],+m[2]-1,+m[3]),t:m[0]};
  m=s.match(/(^|[^\d.,])(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{2,4}))?(?![\d])/); if(m&&+m[3]>=1&&+m[3]<=12) return {d:_z27Anio(+m[2],+m[3]-1,m[4]),t:m[0].slice(m[1].length)};
  m=s.match(/(^|[^\d])(\d{1,2})[\s\-\/.]*(?:de\s+)?([a-zA-Záéíóú]{3})[a-zA-Záéíóú]*\.?(?:[\s\-\/.]*(?:de\s+)?(20\d{2})(?![\d.,]))?/);
  if(m&&_Z27MES[m[3].toLowerCase()]!=null) return {d:_z27Anio(+m[2],_Z27MES[m[3].toLowerCase()],m[4]),t:m[0].slice(m[1].length)};
  return null; }
function _z27Pegar(txt){ const out=[], mal=[];
  (''+(txt||'')).split(/\r?\n/).forEach(raw=>{ const s=raw.trim(); if(!s) return; const F=_z27Fecha(s); if(!F||isNaN(F.d)){ mal.push(s); return; }
    const r=s.replace(F.t,' '), nums=(r.match(/\d[\d.,]*/g)||[]).map(_z27Num).filter(x=>isFinite(x)&&x>0);
    if(!nums.length){ mal.push(s); return; } out.push({f:_p14Iso(F.d),m:_z27r2(Math.max(...nums))}); });
  out.sort(_v3PorF); out.mal=mal; return out; }
function _z27Cuotas(g){ const n=Math.max(1,Math.min(60,Math.round(+g.n||1))), T=+g.total||0, d0=_p14D(g.desde)||addD(TODAY,7), k=+g.cada||7, out=[];
  if(!(T>0.005)) return out; const q=n>1?Math.round(T/n):T;
  for(let i=0;i<n;i++){ let d; if(k===30){ d=new Date(d0.getFullYear(),d0.getMonth()+i,d0.getDate()); } else d=addD(d0,k*i);
    out.push({f:_p14Iso(d),m:_z27r2(i===n-1?T-q*(n-1):q)}); }
  return out.filter(x=>x.m>0.005); }
function _z27GenAbrir(c,tipo){ const V=_z27Vista(c), edit=V.edit;
  const fut=edit?V.L.filter(x=>!x.e.past&&x.e.pend>0.5).map(x=>({f:x.l.f,m:_z27r2(x.e.pend),c:x.l.c})):[];
  const venc=edit?V.L.filter(x=>x.e.past&&x.e.pend>0.5).reduce((a,x)=>a+x.e.pend,0):0;
  let sin=0; if(c.dir==='p'&&_V3PROV[c.prov]){ const y=_v3Fichas().C.find(z=>z.id===c.id); sin=y?(y.sinPlan||0):0; }
  const baseP=(!edit&&c.tipo!=='Negociado')?V.L.filter(x=>x.l.m>0.005).reduce((a,x)=>a+x.l.m,0):0;
  const g={cp:c.id,tipo,modo:'cuotas',fut,futN:fut.length,futM:fut.reduce((a,x)=>a+x.m,0),venc,sin,baseP,keep:tipo!=='armar'&&fut.length>0,
    n:'4',desde:_p14Iso(addD(TODAY,7)),cada:'7',txt:'',nombre:({armar:'Acuerdo',reneg:'Renegociado',reprog:'Reprogramado'}[tipo]||'Acuerdo')+' '+_p14F(TODAY)};
  g.total=_z27GenTotal(g); if(g.total<1000) g.n='1'; Z27.gen=g; Z27.pg=null; }
function _z27GenTotal(g){ return _z27r2((g.keep?0:g.futM)+g.venc+g.sin+g.baseP); }
function _z27GenLin(c,g){ const nu=g.modo==='pegar'?_z27Pegar(g.txt):_z27Cuotas(g), keep=g.keep?g.fut:[];
  const L=keep.map(x=>Object.assign({},x,{ya:1})).concat(nu.map(x=>({f:x.f,m:x.m}))).sort(_v3PorF); L.mal=nu.mal||[]; return L; }
function _z27GenPrevHTML(c,g){ const L=_z27GenLin(c,g), mal=L.mal.length?'<p class="z-warn-t">No entendí '+L.mal.length+' línea'+(L.mal.length===1?'':'s')+': '+esc4(L.mal.slice(0,3).join(' · '))+'</p>':'';
  if(!L.length) return '<p class="z-mut">'+(g.modo==='pegar'?'Pega una línea por pago: fecha y monto.':'Escribe el total y las cuotas.')+'</p>'+mal;
  const tot=L.reduce((a,x)=>a+x.m,0);
  const t='<div class="z-wrap"><table class="z-t"><thead><tr><th>#</th><th>Fecha</th><th class="n">US$</th><th></th></tr></thead><tbody>'
    +L.map((x,i)=>'<tr><td>'+(i+1)+'</td><td>'+_p14F(_p14D(x.f))+'</td><td class="n">'+_z26m(x.m)+'</td><td>'+(x.ya?_z26tag('idle','Se conserva'):_z26tag('info','Nueva'))+'</td></tr>').join('')
    +'<tr class="tot"><td>Total</td><td>'+L.length+' cuota'+(L.length===1?'':'s')+'</td><td class="n">'+_z26m(tot)+'</td><td></td></tr></tbody></table></div>';
  let caja='';
  try{ const a=_z27Min(p14Calc('pago')), b=_z27Sim(()=>_z27Crear(c,L,g.nombre,true));
    caja='<div class="z-delta"><span class="h">Caja · 12 semanas</span><span class="h r">Hoy</span><span class="h r">Con este acuerdo</span>'
      +'<span>Saldo más bajo</span><span class="r'+(a.v<0?' neg':'')+'">'+_z26m(a.v)+'</span><span class="r'+(b.v<0?' neg':'')+'">'+_z26m(b.v)+'</span>'
      +'<span>Semana del saldo más bajo</span><span class="r">'+_p14F(a.W[a.i])+'</span><span class="r">'+_p14F(b.W[b.i])+'</span></div>'; }catch(e){ console.warn(e); }
  return t+mal+_z27CovHTML(_z27Cobertura(c,L))+caja; }
function _z27GenHTML(c,g){ const tit={armar:'Armar acuerdo',reneg:'Renegociar',reprog:'Reprogramar'}[g.tipo]||'Armar acuerdo', cid=esc4(c.id);
  let h='<div class="z-gen"><div class="z-gh"><b>'+tit+'</b><div class="z-seg" role="group" aria-label="Cómo armarlo">'
    +[['cuotas','Cuotas iguales'],['pegar','Pegar fechas y montos']].map(([k,t])=>'<button type="button" data-y="gModo" data-cp="'+cid+'" data-m="'+k+'" class="'+(g.modo===k?'on':'')+'" aria-pressed="'+(g.modo===k)+'">'+t+'</button>').join('')+'</div></div>';
  if(g.futN) h+='<label class="z-chk"><input type="checkbox" data-yg="keep"'+(g.keep?' checked':'')+'> Conservar las '+g.futN+' cuota'+(g.futN===1?'':'s')+' que aún no vence'+(g.futN===1?'':'n')+' ('+_z26m(g.futM)+')</label>';
  if(g.modo==='cuotas') h+='<div class="flds"><label>Total US$<input class="z-in n" data-yg="total" value="'+fmtUSDs(g.total)+'" inputmode="decimal"></label>'
    +'<label>Cuotas<input class="z-in n" data-yg="n" value="'+esc4(g.n)+'" inputmode="numeric"></label>'
    +'<label>Desde<input class="z-in" type="date" data-yg="desde" value="'+esc4(g.desde)+'"></label>'
    +'<label>Cada<select class="z-in" data-yg="cada">'+[['7','semana'],['14','2 semanas'],['30','mes']].map(([v,t])=>'<option value="'+v+'"'+(g.cada===v?' selected':'')+'>'+t+'</option>').join('')+'</select></label></div>';
  else h+='<label class="z-lbl">Una línea por pago: fecha y monto<textarea class="z-in" data-yg="txt" placeholder="18/11  85.357&#10;25-nov  85,357&#10;2026-12-02  85357">'+esc4(g.txt)+'</textarea></label>';
  h+='<label class="z-lbl">Nombre<input class="z-in" data-yg="nombre" value="'+esc4(g.nombre)+'"></label>';
  return h+'<div id="z27GenPrev">'+_z27GenPrevHTML(c,g)+'</div></div>'; }
function _z27GenPrevPintar(){ const b=document.getElementById('z27GenPrev'), c=Z27.gen&&_v3Cp(Z27.gen.cp); if(b&&c) b.innerHTML=_z27GenPrevHTML(c,Z27.gen); }

/* ---- formulario corto para registrar un pago o un cobro ---- */
function _z27RegHTML(c,l,e){ const cobro=c.dir==='c', m=e?Math.max(0,e.pend):(+Z27.pg.m||0);
  return '<div class="z-reg" data-cp="'+esc4(c.id)+'" data-id="'+esc4(l?l.id:'*')+'">'
    +'<label>Fecha<input class="z-in" type="date" data-yr="f" value="'+_p14Iso(TODAY)+'"></label>'
    +'<label>Monto<input class="z-in n" data-yr="m" value="'+fmtUSDs(m)+'" inputmode="decimal"></label>'
    +(cobro?'<label>Moneda<select class="z-in" data-yr="mon"><option>USD</option><option>COP</option></select></label><label>TRM<input class="z-in n" style="width:80px" data-yr="trm" value="'+_p14Trm()+'" inputmode="decimal"></label>'
      :'<label>Referencia<input class="z-in" style="width:120px" data-yr="ref" placeholder="opcional"></label>')
    +'<div class="z-reg-b">'+(cobro?'<button type="button" class="z-btn sm pri" data-y="cbOk" data-cp="'+esc4(c.id)+'">Registrar cobro</button>'
      :'<span class="z-mut3">Pagado por</span>'+_Z27MED.map(([k,t])=>'<button type="button" class="z-btn sm pri" data-y="pgOk" data-cp="'+esc4(c.id)+'" data-med="'+k+'">'+t+'</button>').join(''))
    +'<button type="button" class="z-btn sm q" data-y="pgX">Cancelar</button></div></div>'; }

/* ---- el panel del acuerdo ---- */
_z26DrHTML=function(c){
  const cobro=c.dir==='c', china=!!_V3PROV[c.prov], V=_z27Vista(c), edit=V.edit, g=Z27.gen&&Z27.gen.cp===c.id?Z27.gen:null, cid=esc4(c.id), dr=Z26.dr||{};
  const vers=_v3Vers(c), vAct=vers.find(v=>v.id===c.act)||{t:c.act}, p=c.p||_v2Plan(c.id), pv=p&&(p.versiones||[]).find(v=>v.id===c.act);
  let est;
  if(!c.enCaja) est=_z26tag('idle','Fuera de la Caja');
  else if(!edit) est=_z26tag(c.tipo==='Negociado'?'crit':'idle',c.tipo==='Negociado'?'Sin acuerdo · fechas de Andrés':'Automático · '+(c.baseT||''));
  else if(china&&!V.L.length) est=_z26tag('crit','Sin acuerdo');
  else est=_z26tag('ok','Vigente · '+vAct.t);
  let res, cov='';
  if(cobro){ const t=ecTotales(c.n)||{}; res='Te debe '+_z26m(t.saldo||0)+' · vencido '+_z26m(t.vencido||0)+' · pendiente en el acuerdo '+_z26m(V.pend);
    if(edit) cov=_z27CovHTML(_z27Cobertura(c,V.L.filter(x=>x.e.pend>0.5).map(x=>({f:x.l.f,m:x.e.pend})))); }
  else if(china){ const D=c.deudas||[]; res='Le debes '+_z26m(D.reduce((a,x)=>a+x.m,0))+' según Andrés · vencido '+_z26m(D.filter(x=>x.venc).reduce((a,x)=>a+x.m,0))+' · pendiente en el acuerdo '+_z26m(V.pend);
    cov=_z27CovHTML(_z27Cobertura(c,edit?V.L.map(x=>({f:x.l.f,m:x.l.m})):[])); }
  else res=(c.baseT||'')+' · pendiente '+_z26m(V.pend);
  const ren=edit&&pv&&dr.ren?'<label class="z-mut" style="display:flex;gap:8px;align-items:center;font-size:13px">Nombre<input class="z-in" data-z="vnom" value="'+esc4(pv.nombre||'')+'"></label>':'';
  const head='<div class="dh"><div class="rw"><h3>'+esc4(c.n)+'</h3>'+_z26tag(cobro?'ok':'idle',cobro?'Me paga':'Le pago')+est+'<span class="z-sp"></span><button type="button" class="z-btn q sm" data-z="drx">Cerrar</button></div>'
    +'<span class="z-mut" style="font-size:13px">'+esc4(res)+'</span>'+cov+ren+'</div>';
  if(g) return head+'<div class="db">'+_z27GenHTML(c,g)+'</div><div class="df"><button type="button" class="z-btn q" data-y="genX" data-cp="'+cid+'">Cancelar</button><span class="z-sp"></span>'
    +'<button type="button" class="z-btn" data-y="genBorr" data-cp="'+cid+'">Guardar borrador</button><button type="button" class="z-btn pri" data-y="genAct" data-cp="'+cid+'">Activar acuerdo</button></div>';
  /* cuotas */
  const fila=x=>{ const l=x.l, e=x.e, d=_p14D(l.f), id=esc4(l.id);
    const acc=edit&&e.pend>0.5?'<button type="button" class="z-btn sm" data-y="'+(cobro?'cbAbrir':'pgAbrir')+'" data-cp="'+cid+'" data-id="'+id+'">'+(cobro?'Cobrado':'Pagado')+'</button>'
      +'<button type="button" class="z-btn sm q" data-y="correr" data-cp="'+cid+'" data-id="'+id+'" title="Una semana más tarde">Correr</button>':'';
    let h='<tr><td>'+(edit?'<input class="z-in" type="date" data-z="f" data-id="'+id+'" value="'+esc4(l.f)+'" aria-label="Fecha">':(d?_p14F(d):'—'))+'</td>'
      +'<td class="n">'+(edit?'<input class="z-in n" data-z="m" data-id="'+id+'" value="'+fmtUSDs(l.m)+'" inputmode="decimal" aria-label="Monto">':_z26m(l.m))+'</td>'
      +'<td style="white-space:normal">'+_z26tag(e.k,e.t)+(e.pag>0.5&&e.pend>0.5?' <span class="z-mut3">'+(cobro?'abonado ':'pagado ')+_z26m(e.pag)+'</span>':'')+'</td>'
      +'<td class="n"><span class="z-acc">'+acc+'</span></td>'
      +'<td>'+(edit?'<button type="button" class="z-btn q sm" data-z="del" data-id="'+id+'" aria-label="Borrar cuota">✕</button>':'')+'</td></tr>';
    if(Z27.pg&&Z27.pg.cp===c.id&&Z27.pg.id===l.id) h+='<tr class="z-regr"><td colspan="5">'+_z27RegHTML(c,l,e)+'</td></tr>';
    return h; };
  let body=(Z27.pg&&Z27.pg.cp===c.id&&Z27.pg.id==='*')?_z27RegHTML(c,null,null):'';
  body+='<div class="z-wrap"><table class="z-t"><thead><tr><th>Fecha</th><th class="n">US$</th><th>Estado</th><th></th><th></th></tr></thead><tbody>'
    +(V.L.map(fila).join('')||'<tr><td colspan="5" class="z">'+(edit?'Sin cuotas. Usa Armar acuerdo o + Cuota.':'Nada programado.')+'</td></tr>')
    +'<tr class="tot"><td>Total</td><td class="n">'+_z26m(V.tot)+'</td><td colspan="3">pendiente '+_z26m(V.pend)+'</td></tr></tbody></table></div>';
  /* qué pedidos paga cada giro */
  if(china&&edit){ const Fi=_v3Fifo(c.deudas||[],V.L.map(x=>x.l).filter(l=>l.m>0.005&&l.f)); if(Fi&&Fi.R.length) body+='<details><summary>Qué pedidos paga cada giro</summary><div class="z-wrap" style="margin-top:8px"><table class="z-t"><thead><tr><th>Pedido</th><th class="n">US$</th><th>Fecha límite</th><th>Lo paga</th></tr></thead><tbody>'
    +Fi.R.map(r=>'<tr><td><b>'+esc4(r.d.ped)+'</b> <span class="z-mut3">'+esc4(r.d.tipo||'')+'</span></td><td class="n">'+_z26m(r.d.m)+'</td><td>'+(r.d.f?_p14F(_p14D(r.d.f)):(r.d.venc?'pagar ya':'sin BL'))+'</td><td>'+_z26tag(r.rest<0.5?'ok':(r.por.length?'warn':'crit'),r.rest<0.5?r.por.join(' + '):(r.por.length?'parcial · falta '+_z26m(r.rest):'sin cubrir'))+'</td></tr>').join('')+'</tbody></table></div></details>'; }
  /* pagos registrados (de todas las versiones) o abonos que cuentan */
  if(!cobro){ const Rg=_z27Reg(), R=_v3Real(), vis={}, regs=[];
    vers.filter(v=>v.id!=='base').forEach(v=>{ _v3Lin(c,v.id).forEach(l=>{ if(vis[l.id]) return; vis[l.id]=1; const L=Rg[l.id]||[];
      L.forEach((r,k)=>regs.push({l,v,r,k})); if(!L.length&&(+R[l.id]||0)>0.5) regs.push({l,v,r:{f:'',m:+R[l.id],medio:'',ref:''},k:-1}); }); });
    if(regs.length) body+='<details'+(regs.length<=4?' open':'')+'><summary>Pagos registrados ('+regs.length+')</summary><div class="z-wrap" style="margin-top:8px"><table class="z-t"><thead><tr><th>Fecha</th><th class="n">Monto</th><th>Medio</th><th>Cuota</th><th></th></tr></thead><tbody>'
      +regs.sort((a,b)=>(''+(b.r.f||'')).localeCompare(''+(a.r.f||''))).map(x=>'<tr><td>'+(x.r.f?_p14F(_p14D(x.r.f)):'sin fecha')+'</td><td class="n">'+(+x.r.cop>0?'COP '+_z213Cop(x.r.cop)+' <span class="z-mut3">'+_z26m(x.r.m)+' · TRM '+_ec2(+x.r.trm)+'</span>':_z26m(x.r.m))+'</td><td>'+esc4(_z27Med(x.r.medio))+(x.r.ref?' <span class="z-mut3">'+esc4(x.r.ref)+'</span>':'')+'</td>'
        +'<td>'+(x.l.f?_p14F(_p14D(x.l.f)):'—')+(x.v.id!==c.act?' <span class="z-mut3">'+esc4(x.v.t)+'</span>':'')+'</td><td>'+(x.k>=0?'<button type="button" class="z-btn q sm" data-y="regDel" data-cp="'+cid+'" data-id="'+esc4(x.l.id)+'" data-k="'+x.k+'" aria-label="Quitar pago">✕</button>':'')+'</td></tr>').join('')+'</tbody></table></div></details>'; }
  else if(V.k&&V.k.abonos.length) body+='<details><summary>Abonos que cuentan desde el '+_p14F(V.k.desde)+' ('+V.k.abonos.length+' · '+_z26m(V.k.ab)+')</summary><div class="z-wrap" style="margin-top:8px"><table class="z-t"><thead><tr><th>Fecha</th><th class="n">US$</th><th>Nota</th></tr></thead><tbody>'
    +V.k.abonos.slice().sort((a,b)=>(''+b.fecha).localeCompare(''+a.fecha)).map(a=>'<tr><td>'+_p14F(_ecFecha(a.fecha))+'</td><td class="n">'+_z26m(+a.usd||0)+'</td><td style="white-space:normal">'+esc4(a.nota||'')+'</td></tr>').join('')+'</tbody></table></div></details>';
  /* historial: las otras versiones */
  const otras=vers.filter(v=>v.id!==c.act||!c.enCaja);
  if(otras.length){ const cam=(p&&p.cambios)||[];
    const estH=v=>{ if(v.id==='base') return c.tipo==='Negociado'?'Sin acuerdo':'Automático'; if(v.id===c.act) return 'Fuera de la Caja';
      const x=(p&&(p.versiones||[]).find(y=>y.id===v.id)), ult=cam.filter(y=>y.de===v.id).pop();
      if(x&&x.estado==='borrador') return 'Borrador'; return 'Reemplazado'+(ult?' '+_p14F(_p14D(ult.f)):''); };
    body+='<details><summary>Historial ('+otras.length+')</summary><div class="z-wrap" style="margin-top:8px"><table class="z-t z-hist"><tbody>'
      +otras.map(v=>{ const L=_v3Lin(c,v.id).filter(l=>!l.sint), t=L.reduce((a,l)=>a+l.m,0), x=p&&(p.versiones||[]).find(y=>y.id===v.id), bor=!!x&&x.estado!=='activo';
        return '<tr><td><b>'+esc4(v.t)+'</b><small class="z-mut3" style="display:block">'+esc4(estH(v))+'</small></td><td class="n">'+L.length+' cuota'+(L.length===1?'':'s')+' · '+_z26m(t)+'</td>'
          +'<td class="n"><span class="z-acc"><button type="button" class="z-btn sm" data-y="hAct" data-cp="'+cid+'" data-v="'+esc4(v.id)+'">'+(v.id==='base'?'Usar':'Activar')+'</button>'
          +(bor?'<button type="button" class="z-btn sm q" data-y="hDel" data-cp="'+cid+'" data-v="'+esc4(v.id)+'">Borrar</button>':'')+'</span></td></tr>'; }).join('')+'</tbody></table></div></details>'; }
  const ir=cobro?'<button type="button" data-z="ec">Ver estado de cuenta</button>':(c.tipo==='Regla'||c.prov==='otros'?'<button type="button" data-z="fxf">'+(c.tipo==='Regla'?'Factura por factura':'Ver en Proveedores')+'</button>':'');
  const mas='<details class="z-menu"><summary class="z-btn">Más ▾</summary><div class="z-mn">'+(pv?'<button type="button" data-z="ren">Renombrar</button>':'')
    +'<button type="button" data-y="enCaja" data-cp="'+cid+'">'+(c.enCaja?'Sacar de la Caja':'Volver a la Caja')+'</button>'+ir+'</div></details>';
  const foot=edit?'<button type="button" class="z-btn" data-z="padd">+ Cuota</button><button type="button" class="z-btn" data-y="correrTodo" data-cp="'+cid+'">Correr todo</button>'
      +'<button type="button" class="z-btn" data-y="ajustar" data-cp="'+cid+'">'+_z27AjLab(c)+'</button><button type="button" class="z-btn" data-y="gen" data-cp="'+cid+'" data-m="'+(cobro&&V.L.some(x=>x.e.past&&x.e.pend>0.5)?'reprog':'reneg')+'">'+(cobro?'Reprogramar':'Renegociar')+'</button>'+mas
    :'<button type="button" class="z-btn pri" data-y="gen" data-cp="'+cid+'" data-m="armar">Armar acuerdo</button>'+(cobro?'<button type="button" class="z-btn" data-y="cbAbrir" data-cp="'+cid+'" data-id="*">Registrar cobro</button>':'')+mas;
  return head+'<div class="db">'+body+'</div><div class="df">'+foot+'<span class="z-sp"></span><span>Se guarda solo · todo tiene Deshacer</span></div>'; };
const _z26CerrarAntes27=z26Cerrar;
z26Cerrar=function(){ Z27.gen=null; Z27.pg=null; return _z26CerrarAntes27.apply(this,arguments); };

/* ---- Planes: pendientes arriba de la tabla ---- */
function _z27Pend(){ const M=_v3Fichas(), out=[], sum=a=>a.reduce((s,x)=>s+(x.e?x.e.pend:x.l.m),0);
  const rango=a=>{ const d=a.map(x=>_p14D(x.l.f)).filter(Boolean).sort((p,q)=>p-q); return !d.length?'—':(d.length===1||+d[0]===+d[d.length-1]?_p14F(d[0]):_p14F(d[0])+' a '+_p14F(d[d.length-1])); };
  M.C.forEach(c=>{ if(!c.enCaja) return; const china=c.dir==='p'&&!!_V3PROV[c.prov];
    if(china&&(c.sinPlan||0)>0.5) out.push({g:3,c,t:'Vencido sin acuerdo',k:'crit',m:c.sinPlan,q:'ya',acc:[['Armar acuerdo','gen','armar',1]]});
    const V=_z27Vista(c);
    if(V.edit){ const venc=V.L.filter(x=>x.e.past&&x.e.pend>0.5), sem=V.L.filter(x=>!x.e.past&&x.e.w===0&&x.e.pend>0.5);
      if(c.dir==='p'){
        if(venc.length===1){ const x=venc[0]; out.push({g:2,c,t:x.e.t,k:'crit',m:x.e.pend,q:_p14F(_p14D(x.l.f)),acc:[['Pagado','pgAbrir',x.l.id,1],['Correr','correr',x.l.id]]}); }
        else if(venc.length) out.push({g:2,c,t:'Vencidas sin registrar ('+venc.length+')',k:'crit',m:sum(venc),q:rango(venc),acc:[['Registrar','abrir',null,1],['Correr todo','correrTodo']]});
        sem.forEach(x=>out.push({g:1,c,t:x.e.t,k:x.e.k,m:x.e.pend,q:_p14F(_p14D(x.l.f)),d:x.l.f,acc:[['Pagado','pgAbrir',x.l.id,1],['Correr','correr',x.l.id]]}));
      } else {
        if(venc.length) out.push({g:2,c,t:venc.length===1?'Incumplida':'Incumplidas ('+venc.length+')',k:'warn',m:sum(venc),q:rango(venc),acc:[['Reprogramar','gen','reprog',1]]});
        sem.forEach(x=>out.push({g:1,c,t:x.e.t,k:x.e.k,m:x.e.pend,q:_p14F(_p14D(x.l.f)),d:x.l.f,acc:[['Cobrado','cbAbrir',x.l.id,1],['Correr','correr',x.l.id]]}));
      } return; }
    if(c.tipo==='Negociado') return;
    const L=V.L.filter(x=>x.e.w!=null&&x.e.w<=0&&x.l.m>0.5); if(!L.length) return;
    const venc=L.filter(x=>x.e.past), sem=L.filter(x=>!x.e.past);
    if(c.dir==='c'){ if(venc.length) out.push({g:2,c,t:'Vencido · contrato',k:'crit',m:sum(venc),q:rango(venc),acc:[['Cobrado','cbAbrir','*',1],['Armar acuerdo','gen','armar']]});
      if(sem.length) out.push({g:1,c,t:'Esta semana · contrato',k:'info',m:sum(sem),q:rango(sem),d:sem[0].l.f,acc:[['Cobrado','cbAbrir','*',1]]}); }
    else out.push({g:1,c,t:(c.tipo==='Regla'?'Regla':'Contrato')+' · esta semana',k:'idle',m:sum(L),q:rango(L),d:L[0].l.f,acc:[['Ver','abrir']]}); });
  return out.sort((a,b)=>(b.g-a.g)||(b.g>=2?(b.m-a.m):((a.d||'')<(b.d||'')?-1:((a.d||'')>(b.d||'')?1:b.m-a.m)))); }
function _z27PendHTML(){ let P; try{ P=_z27Pend(); }catch(e){ console.warn('v2.7 pendientes',e); return ''; } if(!P.length) return '';
  const S=f=>P.filter(f).reduce((a,x)=>a+x.m,0);
  const kp=[['Sin acuerdo',S(x=>x.g===3)],['Vencido sin registrar',S(x=>x.c.dir==='p'&&x.g===2)],['Incumplido',S(x=>x.c.dir==='c'&&x.g===2)],['Sale esta semana',S(x=>x.c.dir==='p'&&x.g===1)],['Entra esta semana',S(x=>x.c.dir==='c'&&x.g===1)]].filter(k=>k[1]>0.5);
  const bt=(x,a)=>'<button type="button" class="z-btn sm'+(a[3]?' pri':'')+'" data-y="'+a[1]+'" data-cp="'+esc4(x.c.id)+'"'+(a[2]!=null?(a[1]==='gen'?' data-m="'+esc4(a[2])+'"':' data-id="'+esc4(a[2])+'"'):'')+'>'+esc4(a[0])+'</button>';
  const fila=x=>'<tr><td class="cp"><button type="button" class="z-nm" data-y="abrir" data-cp="'+esc4(x.c.id)+'"><b>'+esc4(x.c.n)+'</b><small>'+(x.c.dir==='c'?'Me paga':'Le pago')+'</small></button></td>'
    +'<td>'+_z26tag(x.k,x.t)+'</td><td>'+esc4(x.q||'—')+'</td><td class="n">'+_z26m(x.m)+'</td><td class="n"><span class="z-acc">'+x.acc.map(a=>bt(x,a)).join('')+'</span></td></tr>';
  return '<section class="z-box" id="z27Pend"><div class="z-bh"><h3>Pendientes</h3><span class="z-def">US$ · '+kp.map(k=>k[0]+' '+_z26m(k[1])).join(' · ')+'</span></div>'
    +'<div class="z-wrap"><table class="z-t z-atn"><thead><tr><th>Contraparte</th><th>Estado</th><th>Cuándo</th><th class="n">US$</th><th></th></tr></thead><tbody>'+P.map(fila).join('')+'</tbody></table></div></section>'; }
const _z26PlHTMLAntes27=_z26PlHTML;
_z26PlHTML=function(){ const h=_z26PlHTMLAntes27.apply(this,arguments), k=h.indexOf('<section class="z-box">'); return k<0?h:h.slice(0,k)+_z27PendHTML()+h.slice(k); };
/* la ventanita de una cifra: "Registrar pago" abre el formulario con fecha y medio */
const _z26PopHTMLAntes27=_z26PopHTML;
_z26PopHTML=function(f,i){ let h=_z26PopHTMLAntes27.apply(this,arguments); const cid=f&&f.c&&f.c.id?esc4(f.c.id):'';
  h=h.replace(/<label>Pagado<input[^>]*data-z="pg"[^>]*><\/label>/g,'');
  return h.replace(/<button type="button" class="z-btn sm pri" data-z="mp" data-id="([^"]*)" data-m="[^"]*">Marcar pagado<\/button>/g,(s,id)=>'<button type="button" class="z-btn sm pri" data-y="pgAbrir" data-cp="'+cid+'" data-id="'+id+'">Registrar pago</button>'); };

/* ---- Tablero: el sankey de la plata ---- */
function _z27SkCalc(){
  const G=_z26Grilla(), X=G.X, N=G.N, md=Z27.sk.m;
  const i0=md==='s'?Math.max(0,Math.min(N-1,Z27.sk.i|0)):0, i1=md==='s'?i0:Math.min(N-1,md==='4'?3:N-1);
  const s0=0 /* v2.9.1: sin saldo de bancos; cada periodo se lee solo */, cli=G.filas.slice(0,G.nC), prv=G.filas.slice(G.nC), ent={}, sal={};
  const nodo=(o,k,n,c,kind)=>o[k]||(o[k]={k,n,c,kind,m:0,cub:0,tarde:0,sin:0});
  let S=s0, q=[];
  if(S<-0.5){ const a=nodo(sal,'__ant','Faltante que viene de antes',null,'ant'); a.m=-S; q.push({o:a,m:-S}); S=0; }
  for(let i=i0;i<=i1;i++){ let inn=0; const outs=[];
    cli.forEach((f,j)=>{ const v=+f.w[i]||0; if(v>0.005){ nodo(ent,'c'+j,f.n,f.c,'cob').m+=v; inn+=v; } else if(v<-0.005){ const o=nodo(sal,'nc'+j,f.n,f.c,'pag'); o.m+=-v; outs.push({o,m:-v}); } });
    /* v2.7.1: lo que Finkargo le paga directo a China (fila negativa) no es una entrada: se resta del pago a China */
    const pv=prv.map((f,j)=>({f,j,v:+f.w[i]||0})); let neg=pv.filter(x=>x.v<-0.005).reduce((a,x)=>a-x.v,0);
    if(neg>0.005){ [x=>x.v>0.005&&x.f.c&&_V3PROV[x.f.c.prov],x=>x.v>0.005].forEach(sel=>{ const L=pv.filter(sel), s=L.reduce((a,x)=>a+x.v,0); if(neg<0.005||s<0.005) return;
        const t=Math.min(1,neg/s); L.forEach(x=>{ x.v-=x.v*t; }); neg-=Math.min(neg,s); });
      if(neg>0.005){ nodo(ent,'fk','Lo paga Finkargo',null,'fin').m+=neg; inn+=neg; } }
    pv.forEach(({f,j,v})=>{ if(v>0.005){ const o=nodo(sal,'p'+j,f.n,f.c,f.fijos?'fij':'pag'); o.m+=v; outs.push({o,m:v}); } });
    let av=S+inn;
    q.forEach(x=>{ const t=Math.min(x.m,av); if(t>0.005){ x.o[x.o.kind==='ant'?'cub':'tarde']+=t; x.m-=t; av-=t; } }); q=q.filter(x=>x.m>0.005);
    const O=outs.reduce((a,x)=>a+x.m,0), fr=O>0.005?Math.min(1,Math.max(0,av)/O):1;
    outs.forEach(x=>{ const c=x.m*fr; x.o.cub+=c; if(x.m-c>0.005) q.push({o:x.o,m:x.m-c}); });
    S=av-O*fr; }
  q.forEach(x=>{ x.o.sin+=x.m; });
  const E=Object.values(ent), Sa=Object.values(sal);
  return {X,N,i0,i1,s0,ent:E,sal:Sa,falta:Sa.reduce((a,o)=>a+o.sin,0),queda:Math.max(0,S),entra:E.reduce((a,o)=>a+o.m,0),sale:Sa.reduce((a,o)=>a+o.m,0)}; }
function _z27Agrupar(a,max,n){ a=a.slice().sort((p,q)=>q.m-p.m); if(a.length<=max) return a;
  const r=a.slice(max-1), o={k:'otros',n:n+' ('+r.length+')',c:null,kind:r[0].kind,m:0,cub:0,tarde:0,sin:0};
  r.forEach(x=>{ o.m+=x.m; o.cub+=x.cub; o.tarde+=x.tarde; o.sin+=x.sin; }); return a.slice(0,max-1).concat([o]); }
function _z27SkSVG(D){
  const L=[], R=[]; if(D.s0>0.5) L.push({n:D.i0===0?'Plata en bancos':'Saldo al empezar la semana',m:D.s0,kind:'caja'});
  _z27Agrupar(D.ent,7,'Otros cobros').forEach(x=>L.push(x)); if(D.falta>0.5) L.push({n:'De tu saldo',m:D.falta,kind:'sin'});
  const ant=D.sal.filter(x=>x.kind==='ant'); ant.concat(_z27Agrupar(D.sal.filter(x=>x.kind!=='ant'),9,'Otros pagos')).forEach(x=>R.push(x));
  if(D.queda>0.5) R.push({n:'Sobra',m:D.queda,kind:'libre'});
  const T=Math.max(L.reduce((a,x)=>a+x.m,0),R.reduce((a,x)=>a+x.m,0));
  if(T<0.5) return '<p class="z-mut" style="padding:24px 4px">Nada entra ni sale en este periodo.</p>';
  const W=1180, nw=12, n=Math.max(L.length,R.length,2), top=30, gap=12, H=Math.max(280,Math.min(720,n*46+top+16)), avail=H-top-16;
  const xL=262, xP=Math.round(W/2-nw/2), xR=W-300, k=(avail-gap*(n-1))/T;
  const place=(col,x)=>{ let y=top+(avail-(col.reduce((a,d)=>a+d.m*k,0)+gap*(col.length-1)))/2; col.forEach(d=>{ d.x=x; d.y=y; d.h=Math.max(2,d.m*k); y+=d.m*k+gap; }); };
  place(L,xL); place(R,xR); const P={y:top+(avail-T*k)/2,h:T*k};
  const COL={caja:'#2E6E5A',cob:'#2B5C9E',fin:'#1F7A8C',sin:'#B3261E',pag:'#565B61',fij:'#7D838A',libre:'#A0A7AE',ant:'#B3261E'};
  const fil={caja:'fill:#2E6E5A;fill-opacity:.42',cob:'fill:#2B5C9E;fill-opacity:.38',fin:'fill:#1F7A8C;fill-opacity:.4',sin:'fill:url(#z27-sin)',cub:'fill:#2B5C9E;fill-opacity:.38',tarde:'fill:url(#z27-tarde)',libre:'fill:#A0A7AE;fill-opacity:.4'};
  const cpA=d=>d.c&&d.c.id?' data-y="abrir" data-cp="'+esc4(d.c.id)+'"':(d.kind==='fij'?' data-y="irCaja"':'');
  const band=(x0,y0,x1,y1,w,st,tt,at)=>{ const xm=(x0+x1)/2; return '<path class="lk"'+(at||'')+' d="M'+x0+','+y0.toFixed(1)+'C'+xm+','+y0.toFixed(1)+' '+xm+','+y1.toFixed(1)+' '+x1+','+y1.toFixed(1)+'L'+x1+','+(y1+w).toFixed(1)+'C'+xm+','+(y1+w).toFixed(1)+' '+xm+','+(y0+w).toFixed(1)+' '+x0+','+(y0+w).toFixed(1)+'Z" style="'+fil[st]+'"><title>'+esc4(tt)+'</title></path>'; };
  let h='<defs><pattern id="z27-sin" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(-45)"><rect width="6" height="6" fill="#B3261E" fill-opacity=".75"/><rect width="2.4" height="6" fill="#fff" fill-opacity=".55"/></pattern>'
    +'<pattern id="z27-tarde" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)"><rect width="6" height="6" fill="#C87A00" fill-opacity=".7"/><rect width="2.4" height="6" fill="#fff" fill-opacity=".55"/></pattern></defs>';
  let py=P.y; L.forEach(d=>{ const w=d.m*k; h+=band(d.x+nw,d.y,xP,py,w,fil[d.kind]?d.kind:'cob',d.n+' · '+_z26m(d.m),cpA(d)); py+=w; });
  let qy=P.y; R.forEach(d=>{ let ty=d.y; const parts=d.kind==='libre'?[['libre',d.m]]:[['cub',d.cub],['tarde',d.tarde],['sin',d.sin]];
    const tt=d.n+' · '+_z26m(d.m)+(d.kind==='libre'?'':' · cubierto '+_z26m(d.cub)+(d.tarde>0.5?' · se cubre después '+_z26m(d.tarde):'')+(d.sin>0.5?' · de tu saldo '+_z26m(d.sin):''));
    parts.forEach(([st,m])=>{ const w=m*k; if(w<0.05) return; h+=band(xP+nw,qy,d.x,ty,w,st,tt,cpA(d)); qy+=w; ty+=w; }); });
  L.concat(R).forEach(d=>{ h+='<rect class="nd"'+cpA(d)+' x="'+d.x+'" y="'+d.y.toFixed(1)+'" width="'+nw+'" height="'+d.h.toFixed(1)+'" rx="2" fill="'+(COL[d.kind]||COL.pag)+'"><title>'+esc4(d.n+' · '+_z26m(d.m))+'</title></rect>'; });
  h+='<rect x="'+xP+'" y="'+P.y.toFixed(1)+'" width="'+nw+'" height="'+P.h.toFixed(1)+'" rx="2" fill="#17181A"/><text x="'+(xP+nw/2)+'" y="'+(P.y-10).toFixed(1)+'" text-anchor="middle" font-size="13" font-weight="700" fill="#17181A">Caja · '+_z26m(T)+'</text>';
  const corta=(s,mx)=>s.length>mx?s.slice(0,mx-1)+'…':s;
  const etq=(col,lado)=>{ const it=col.map(d=>({d,y:d.y+d.h/2})); for(let i=1;i<it.length;i++){ const need=it[i-1].y+32; if(it[i].y<need) it[i].y=need; }
    const ult=it[it.length-1]; if(ult&&ult.y+16>H-2){ ult.y=H-18; for(let j=it.length-2;j>=0;j--){ const mx=it[j+1].y-32; if(it[j].y>mx) it[j].y=mx; } }
    let o=''; it.forEach(q=>{ const d=q.d, cy=d.y+d.h/2, tx=lado==='L'?d.x-8:d.x+nw+8, an=lado==='L'?'end':'start';
      if(Math.abs(q.y-cy)>3){ const ex=lado==='L'?d.x-2:d.x+nw+2, lx=lado==='L'?tx+3:tx-3; o+='<path d="M'+ex+','+cy.toFixed(1)+'L'+lx+','+q.y.toFixed(1)+'" stroke="#A0A7AE" stroke-width=".8" fill="none"/>'; }
      const sub=_z26m(d.m)+(d.sin>0.5?' · de tu saldo '+_z26m(d.sin):(d.tarde>0.5?' · tarde '+_z26m(d.tarde):''));
      o+='<g'+cpA(d)+' class="et"><text x="'+tx+'" y="'+(q.y-3).toFixed(1)+'" text-anchor="'+an+'" font-size="13" font-weight="600" fill="'+(d.kind==='sin'||d.kind==='ant'?'#B3261E':'#17181A')+'">'+esc4(corta(d.n,32))+(d.n.length>32?'<title>'+esc4(d.n)+'</title>':'')+'</text>'
        +'<text x="'+tx+'" y="'+(q.y+13).toFixed(1)+'" text-anchor="'+an+'" font-size="13" fill="'+(d.sin>0.5?'#B3261E':'#565B61')+'">'+esc4(sub)+'</text></g>'; });
    return o; };
  h+=etq(L,'L')+etq(R,'R');
  return '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Sankey: de dónde sale y a dónde va la plata">'+h+'</svg>'; }
function _z27SkHTML(){ let D; try{ D=_z27SkCalc(); }catch(e){ console.warn('v2.7 sankey',e); return ''; }
  const md=Z27.sk.m, X=D.X, lab=md==='s'?(D.i0===0?'Esta semana · ':'Semana del ')+_p14F(X.W[D.i0]):(md==='4'?'Próximas 4 semanas':'Próximas 12 semanas');
  const seg='<div class="z-seg" role="group" aria-label="Periodo">'+[['s','Semana'],['4','4 semanas'],['12','12 semanas']].map(([k,t])=>'<button type="button" data-y="skM" data-m="'+k+'" class="'+(md===k?'on':'')+'" aria-pressed="'+(md===k)+'">'+t+'</button>').join('')+'</div>';
  const nav='<span class="z-wk">'+(md==='s'?'<button type="button" class="z-btn sm" data-y="skI" data-d="-1"'+(D.i0<=0?' disabled':'')+' aria-label="Semana anterior">‹</button>':'')
    +'<span>'+esc4(lab)+'</span>'+(md==='s'?'<button type="button" class="z-btn sm" data-y="skI" data-d="1"'+(D.i0>=D.N-1?' disabled':'')+' aria-label="Semana siguiente">›</button>':'')+'</span>';
  const res='Entra '+_z26m(D.entra)+' · sale '+_z26m(D.sale)+' · '+(D.falta>0.5?'<b style="color:var(--z-crit)">sale más de lo que entra: '+_z26m(D.falta)+'</b>':'sobra '+_z26m(D.queda));
  const lg=(c,t)=>'<span class="z-lg"><i style="'+c+'"></i>'+t+'</span>';
  return '<section class="z-box" id="z27Sk"><div class="z-bh"><h3>Destino de la plata</h3>'+seg+nav+'<span class="z-sp"></span><span class="z-def">US$ · '+res+'</span></div>'
    +'<div class="z-skw">'+_z27SkSVG(D)+'</div>'
    +'<div class="z-bf z-lgs">'+lg('background:#2B5C9E','Cobros y pagos cubiertos')+(D.ent.some(x=>x.kind==='fin')?lg('background:#1F7A8C','Lo paga Finkargo'):'')+(md!=='s'?lg('background:repeating-linear-gradient(45deg,#C87A00 0 3px,#F2D9B0 3px 6px)','Se cubre en una semana posterior'):'')
    +lg('background:repeating-linear-gradient(-45deg,#B3261E 0 3px,#EBC0BC 3px 6px)','Lo pones de tu saldo')+'<span class="z-sp"></span><span>Mismas cifras de la Caja · clic en un nombre abre su acuerdo</span></div></section>'; }
function _z27SkPintar(){ const s=document.getElementById('z27Sk'); if(!s) return; const t=document.createElement('div'); t.innerHTML=_z27SkHTML(); if(t.firstElementChild) s.replaceWith(t.firstElementChild); }
_v2Tablero=function(){
  const v=document.getElementById('v-hoy'); if(!v) return;
  let c=document.getElementById('tb2'); if(!c){ c=document.createElement('div'); c.id='tb2'; v.insertBefore(c,v.firstChild); }
  v.classList.add('v2-tb');
  const top='<div class="z-ph"><h2>Tablero</h2><span class="z-mut">'+_p14F(TODAY)+'-'+TODAY.getFullYear()+'</span><span class="z-sp"></span><div class="z-src">'+_z26Fuentes()+'</div></div>';
  if(!(EQ.length||_ecClientes().length)){ c.innerHTML=top+'<div class="ec8-vacio">Carga el detailed y el order report con <b>Cargar archivo</b>.</div>'; return; }
  const X=p14Calc('pago');
  c.innerHTML=top+_z26Tira()+(Z26.bancos?_z26BancosHTML():'')+'<div class="z-stack">'+_z27SkHTML()+_z26GrafHTML(X)+'</div>'; };
const _z26RepintarAntes27=_z26Repintar;
_z26Repintar=function(){ _z26RepintarAntes27.apply(this,arguments); try{ const v=document.getElementById('v-hoy'); if(v&&v.classList.contains('on')) _v2Tablero(); }catch(e){ console.warn(e); } };

/* ---- deshacer también los cobros (que viven en el estado de cuenta) ---- */
const _z26HechoAntes27=_z26Hecho;
_z26Hecho=function(msg,snap){ Z27.undoFn=null; return _z26HechoAntes27.apply(this,arguments); };
function _z27HechoFn(msg,fn){ Z26.undo=null; Z27.undoFn=fn; guardar4(); _z26Repintar(); z26Aviso(msg,true); }
const _z26DeshacerAntes27=z26Deshacer;
z26Deshacer=function(){ if(Z27.undoFn){ const f=Z27.undoFn; Z27.undoFn=null; try{ f(); }catch(e){ console.warn(e); } return _z26Hecho('Cambio deshecho'); } return _z26DeshacerAntes27.apply(this,arguments); };

/* ---- acciones (un solo escucha para pendientes, panel y sankey) ---- */
function _z27Click(y,D,t){
  if(y==='skM'){ Z27.sk.m=D.m; _z27SkPintar(); return; }
  if(y==='skI'){ Z27.sk.i=Math.max(0,Math.min(11,(Z27.sk.i|0)+(+D.d||0))); _z27SkPintar(); return; }
  if(y==='irCaja'){ navTo('caja'); return; }
  if(y==='pgX'){ Z27.pg=null; _z26DrPintar(); return; }
  const c=_v3Cp(D.cp||(Z26.dr&&Z26.dr.cp)); if(!c) return;
  const abrir=()=>{ if(!Z26.dr||Z26.dr.cp!==c.id) z26Abrir(c.id); else _z26DrPintar(); };
  if(y==='abrir'){ Z27.gen=null; Z27.pg=null; z26CerrarPop(); z26Abrir(c.id); return; }
  if(y==='pgAbrir'||y==='cbAbrir'){ z26CerrarPop(); Z27.gen=null; Z27.pg={cp:c.id,id:D.id||'*'}; abrir(); const i=document.querySelector('#z26Dr .z-reg input[data-yr="m"]'); if(i){ i.focus(); i.select(); } return; }
  if(y==='pgOk'){ const b=t.closest('.z-reg'); if(!b) return; const v=k=>{ const n=b.querySelector('[data-yr="'+k+'"]'); return n?n.value:''; }, m=_z27Num(v('m'));
    if(!(m>0)){ z26Aviso('Escribe el monto'); return; } const s=_z26Snap(); if(!z27Pagar(c.id,b.dataset.id,{f:v('f')||_p14Iso(TODAY),m,medio:D.med,ref:v('ref').trim()})) return;
    Z27.pg=null; return _z26Hecho('Pago registrado: '+_z26m(m)+' · '+_z27Med(D.med),s); }
  if(y==='cbOk'){ const b=t.closest('.z-reg'); if(!b) return; const v=k=>{ const n=b.querySelector('[data-yr="'+k+'"]'); return n?n.value:''; }, m=_z27Num(v('m')), cop=v('mon')==='COP', trm=_z27Num(v('trm'));
    if(!(m>0)){ z26Aviso('Escribe el monto'); return; } if(cop&&!(trm>1000)){ z26Aviso('Escribe la TRM'); return; }
    const usd=cop?_z27r2(m/trm):m, lin=b.dataset.id&&b.dataset.id!=='*'?_v3Lin(c,c.act).find(x=>x.id===b.dataset.id):null;
    const a=z27Cobrar(c.id,{m:usd,f:v('f')||_p14Iso(TODAY),cop:cop?m:null,trm:cop?trm:null,nota:'Cobro del plan'+(lin&&lin.f?' · cuota del '+_p14F(_p14D(lin.f)):'')}); if(!a) return;
    Z27.pg=null; return _z27HechoFn('Cobro registrado: '+_z26m(usd),()=>_z27DesCobrar(a)); }
  if(y==='correr'){ const s=_z26Snap(), iso=_z27Correr(c,D.id,7); if(!iso) return; return _z26Hecho('Cuota corrida al '+_p14F(_p14D(iso)),s); }
  if(y==='correrTodo'){ const L=_z27Vista(c).L.filter(x=>x.e.pend>0.5&&x.l.f).sort((a,b)=>_v3PorF(b.l,a.l)); if(!L.length){ z26Aviso('No hay cuotas pendientes'); return; }
    const s=_z26Snap(); L.forEach(x=>_z27Correr(c,x.l.id,7)); return _z26Hecho(L.length+' cuota'+(L.length===1?'':'s')+' corrida'+(L.length===1?'':'s')+' una semana',s); }
  if(y==='ajustar'){ const s=_z26Snap(), r=_z27Ajustar(c); if(r==null){ z26Aviso('Ya está ajustado'); return; } return _z26Hecho(r,s); }
  if(y==='gen'){ z26CerrarPop(); _z27GenAbrir(c,D.m||'armar'); abrir(); return; }
  if(y==='gModo'){ if(Z27.gen){ Z27.gen.modo=D.m; _z26DrPintar(); } return; }
  if(y==='genX'){ Z27.gen=null; _z26DrPintar(); return; }
  if(y==='genAct'||y==='genBorr'){ const g=Z27.gen; if(!g) return; const L=_z27GenLin(c,g); if(!L.length){ z26Aviso('No hay cuotas'); return; }
    const s=_z26Snap(); _z27Crear(c,L,g.nombre,y==='genAct'); Z27.gen=null;
    return _z26Hecho((y==='genAct'?'Acuerdo vigente: ':'Borrador guardado: ')+L.length+' cuota'+(L.length===1?'':'s')+' · '+_z26m(L.reduce((a,x)=>a+x.m,0)),s); }
  if(y==='hAct'){ const s=_z26Snap(); _z27Activar(c,D.v); return _z26Hecho('Vigente: '+((_v3Vers(c).find(x=>x.id===D.v)||{t:D.v}).t),s); }
  if(y==='hDel'){ const p=_v2Plan(c.id), v=p&&(p.versiones||[]).find(x=>x.id===D.v); if(!v) return;
    z26Dialogo({t:'¿Borrar '+v.id+' · '+(v.nombre||'')+'?',x:'Sale del historial. Puedes deshacerlo justo después.',ok:'Borrar',peligro:true}).then(ok=>{ if(!ok) return; const s=_z26Snap(), pp=_v2Plan(c.id); if(!pp) return; pp.versiones=(pp.versiones||[]).filter(x=>x.id!==D.v); _z26Hecho('Borrado del historial',s); }); return; }
  if(y==='regDel'){ const s=_z26Snap(); z27Quitar(D.id,+D.k); return _z26Hecho('Pago quitado',s); }
  if(y==='enCaja'){ const m=t.closest('details'); if(m) m.open=false; const s=_z26Snap(), on=!c.enCaja; v3EnCaja(c.id,on); return _z26Hecho(on?c.n+' vuelve a la Caja':c.n+' sale de la Caja',s); }
}
document.addEventListener('click',e=>{ const t=e.target.closest('[data-y]'); if(!t||t.disabled) return; e.preventDefault(); try{ _z27Click(t.dataset.y,t.dataset,t); }catch(err){ console.warn('v2.7',err); } });
document.addEventListener('input',e=>{ const t=e.target; if(!t||!t.dataset||!t.dataset.yg||!Z27.gen||t.dataset.yg==='keep') return;
  Z27.gen[t.dataset.yg]=t.dataset.yg==='total'?(_z27Num(t.value)||0):t.value; clearTimeout(Z27.tGen); Z27.tGen=setTimeout(_z27GenPrevPintar,220); });
document.addEventListener('change',e=>{ const t=e.target; if(!t||!t.dataset||!Z27.gen) return;
  if(t.dataset.yg==='keep'){ Z27.gen.keep=!!t.checked; Z27.gen.total=_z27GenTotal(Z27.gen); _z26DrPintar(); }
  else if(t.dataset.yg){ clearTimeout(Z27.tGen); Z27.gen[t.dataset.yg]=t.dataset.yg==='total'?(_z27Num(t.value)||0):t.value; _z27GenPrevPintar(); } });
document.addEventListener('keydown',e=>{ const t=e.target; if(e.key==='Enter'&&t&&t.dataset&&t.dataset.yr){ const b=t.closest('.z-reg'); const ok=b&&b.querySelector('[data-y="pgOk"],[data-y="cbOk"]'); if(ok){ e.preventDefault(); ok.click(); } } });
