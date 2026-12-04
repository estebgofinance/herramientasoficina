/* ===================================================================
   v2.23 · Pagos en pesos y TRM oficial de cada día
   Esteban (3-dic-2026): "cuando estoy marcando las cosas que se pagan, tenga esto en pesos". Al marcar "Pagado" en una
   cuota en pesos el cuadro pedía el monto en dólares; a la TRM de otro día eso no da los mismos pesos y la cuota quedaba
   con plata pendiente que nadie debe. Lo que pidió (respuestas 1-4 del 3-dic, punto 2 = A):
   - La TRM oficial vive en la herramienta y se actualiza sola: al abrir y al cambiar de día trae las publicadas por la
     Superfinanciera (datos.gov.co; si el navegador no puede, el servidor) y llena TODOS los días que falten, no solo hoy.
     Fin de semana y festivos: la vigente ese día.
   - Lo pagado o cobrado usa la TRM oficial del día del pago (la fecha que se le pone al pago, no el día del clic) y ya
     no cambia. Lo pendiente se pasa a dólares con la de hoy.
   - Lo que es en pesos se registra en pesos, en todos lados: es una sola tabla (PLANES.reg) con varias vistas (plan,
     Control, ficha, Excel de trabajo, actualizaciones preparadas). Un pago de una cuota en pesos guarda los pesos (cop),
     la TRM oficial de su fecha (trm) y los dólares = pesos / TRM (m, con 6 decimales para que m × trm dé los pesos
     exactos). Pagar lo que falta salda la cuota exacta en pesos.
   - Los cobros de clientes abren en pesos (la mayoría llega en pesos); se puede cambiar a dólares.
   - Lo que es en dólares sigue en dólares: China (giros), Finkargo, electrónica.
   - Los pagos ya registrados no se tocan.
   Estado: no agrega llaves; usa TRMOF (más días) y PLANES.reg[] (cop).
   =================================================================== */
var Z223={relleno:'',vivo:null};
const _Z223FILAS=100;   /* publicaciones que se piden (cada una vale de 1 a 4 días): unos 4 meses */
const _Z223URL='https://www.datos.gov.co/resource/32sa-8pi3.json?$order=vigenciadesde%20DESC&$limit=';

/* ---- TRM oficial de un día: la vigente ese día; futuro: la de hoy ---- */
function _z223TrmInfo(iso){ const hoy=_p14Iso(TODAY), d=(!iso||iso>hoy)?hoy:iso; let x=null; try{ x=_neTrmDe(d); }catch(e){}
  if(x&&+x.v>1000) return {v:+x.v,ofi:x.f==='oficial'&&x.fecha===d,fecha:x.fecha,d};
  return {v:_z213Trm(),ofi:false,fecha:'',d}; }
function _z223TrmTxt(iso,cop){ const t=_z223TrmInfo(iso), u=cop>0?' · US$ '+_ec2(cop/t.v):'';
  return t.ofi?'TRM oficial del '+_p14F(_p14D(t.d))+': '+_ec2(t.v)+u
    :'TRM '+_ec2(t.v)+' · aún no tengo la oficial del '+_p14F(_p14D(t.d))+(t.fecha?' (uso la del '+_p14F(_p14D(t.fecha))+')':'')+u; }

/* ---- llenar TRMOF con lo publicado: cada día de cada vigencia ---- */
function _z223Llenar(L){ let n=0;
  (Array.isArray(L)?L:[]).forEach(y=>{ const v=Math.round(+y.valor*100)/100, d0=(''+(y.vigenciadesde||'')).slice(0,10), d1=(''+(y.vigenciahasta||'')).slice(0,10);
    if(!(v>1000)||!/^\d{4}-\d{2}-\d{2}$/.test(d0)||!/^\d{4}-\d{2}-\d{2}$/.test(d1)||d1<d0) return;
    let d=_p14D(d0), k=0;
    while(d&&k++<10){ const iso=_p14Iso(d); if(iso>d1) break; const ya=TRMOF[iso];
      if(!(ya&&ya.f==='oficial'&&+ya.v===v&&ya.desde===d0&&ya.hasta===d1)){ TRMOF[iso]={v,f:'oficial',desde:d0,hasta:d1}; n++; }
      d=addD(d,1); } });
  return n; }
/* ¿faltan días? de hoy hacia atrás 60 días */
function _z223Faltan(){ const T=TRMOF||{}; let d=TODAY; for(let i=0;i<60;i++){ const x=T[_p14Iso(d)]; if(!(x&&x.f==='oficial')) return true; d=addD(d,-1); } return false; }
function _z223Navegador(){ if(typeof fetch!=='function') return Promise.reject(new Error('sin conexión'));
  const ctl=typeof AbortController==='function'?new AbortController():null, to=setTimeout(()=>{ if(ctl) ctl.abort(); },8000);
  return fetch(_Z223URL+_Z223FILAS,ctl?{signal:ctl.signal}:{}).then(r=>r.json()).then(L=>{ clearTimeout(to); if(!Array.isArray(L)||!L.length) throw new Error('vacío'); return L; },e=>{ clearTimeout(to); throw e; }); }
function _z223Servidor(){ return new Promise((res,rej)=>{ try{
    if(!(typeof google!=='undefined'&&google.script&&google.script.run)) return rej(new Error('sin servidor'));
    const r=google.script.run.withSuccessHandler(t=>{ try{ res(JSON.parse(t||'[]')); }catch(e){ rej(e); } }).withFailureHandler(e=>rej(e));
    if(typeof r.trmOficial!=='function') return rej(new Error('el servidor no tiene trmOficial')); r.trmOficial(_Z223FILAS); }catch(e){ rej(e); } }); }
/* trae y guarda; una vez por día (o cuando falten días) */
function _z223Relleno(forzar){ const hoy=_p14Iso(TODAY);
  if(!forzar&&Z223.relleno===hoy&&!_z223Faltan()) return Promise.resolve(0);
  if(Z223.vivo) return Z223.vivo;
  Z223.vivo=_z223Navegador().catch(()=>_z223Servidor()).then(L=>{ Z223.relleno=hoy; const n=_z223Llenar(L);
      if(n){ try{ guardar4(); }catch(e){} try{ if(!(typeof _zdOcupado==='function'&&_zdOcupado())) _neRepintar(); }catch(e){} } return n; })
    .finally(()=>{ Z223.vivo=null; });
  return Z223.vivo; }
/* se engancha donde la herramienta ya traía la de hoy: al abrir y al cambiar de día */
const _neTrmTraerAntes223=_neTrmTraer;
_neTrmTraer=function(){ const p=_neTrmTraerAntes223.apply(this,arguments);
  setTimeout(()=>{ _z223Relleno().catch(e=>console.warn('v2.23 TRM',e)); },300);
  return p; };

/* ---- pesos de un pago registrado ---- */
function _z223CopDe(r){ if(+r.cop>0) return +r.cop; const t=+r.trm>1000?+r.trm:_z2132TrmDia(r.f); return (+r.m||0)*t; }
/* lo que falta de una cuota en pesos de un proveedor: en pesos (exacto) y en dólares a la TRM de hoy */
function _z223Falta(c,l){ const G=_z27Reg()[l.id]||[], pag=+_v3Real()[l.id]||0, t=_z213Trm(); let usd=0, cp=0;
  G.forEach(r=>{ usd+=+r.m||0; cp+=_z223CopDe(r); }); if(pag>usd+0.005) cp+=(pag-usd)*t;
  const cop=Math.max(0,Math.round(+l.cop-cp)); return cop<_Z2132TOL?{cop:0,usd:0,pag:cp}:{cop,usd:cop/t,pag:cp}; }
function _z223EsCopProv(c,l){ return !!(c&&c.dir==='p'&&l&&!_z213SoloUsd(c)&&_z2132EsCop(l)); }

/* ---- el registro de pagos: una cuota en pesos se paga en pesos ----
   o.cop = pesos (lo normal). Si llega solo o.m en dólares (Control, actualizaciones, Excel viejo): si es lo que falta,
   son los pesos que faltan exactos; si no, esos dólares a la TRM oficial de la fecha del pago. */
const _z27PagarAntes223=z27Pagar;
z27Pagar=function(cpId,id,o){ const c=_v3Cp(cpId); let l=null;
  try{ l=c&&c.dir==='p'&&!_z213SoloUsd(c)&&c.act&&c.act!=='base'?_v3Lin(c,c.act).find(x=>x.id===id):null; }catch(e){}
  if(!_z223EsCopProv(c,l)) return _z27PagarAntes223.apply(this,arguments);
  o=Object.assign({},o||{}); const f=o.f||_p14Iso(TODAY), trm=Math.round((+o.trm>1000?+o.trm:_z223TrmInfo(f).v)*100)/100, F=_z223Falta(c,l);
  let cop=o.cop!=null&&+o.cop>0?Math.round(+o.cop):null;
  if(cop==null){ if(o.m==null||Math.abs(+o.m-F.usd)<0.011) cop=F.cop; else cop=Math.round(+o.m*trm); }
  if(!(cop>0)||!(trm>1000)) return false;
  const r=_z27PagarAntes223.call(this,cpId,id,Object.assign(o,{f,m:cop/trm,cop,trm}));
  if(r){ const L=_z27Reg()[id], x=L&&L[L.length-1]; if(x){ x.cop=cop; x.trm=trm; x.m=Math.round(cop/trm*1e6)/1e6; _v3Real()[id]=_z27r2(_z27RegSum(id)); } }
  return r; };

/* ---- en el plan: lo pagado de una cuota en pesos (pesos) y, si está pagada, la TRM con que se pagó ---- */
const _v3LinAntes223=_v3Lin;
_v3Lin=function(c,vid){ const L=_v3LinAntes223.apply(this,arguments);
  try{ if(c&&c.dir==='p'&&L&&L.length&&vid&&vid===c.act&&vid!=='base'&&!_z213SoloUsd(c)){ const G=_z27Reg();
      L.forEach(l=>{ if(!_z2132EsCop(l)) return; const P=G[l.id]; if(!P||!P.length) return; let u=0, p=0;
        P.forEach(r=>{ u+=+r.m||0; p+=_z223CopDe(r); }); l.copPag=Math.round(p); if(u>0.005&&+l.cop-p<_Z2132TOL) l.trm=_z213r2(p/u); }); } }
  catch(e){ console.warn('v2.23 cuota',e); }
  return L; };

/* ---- formulario "Pagado" de una cuota en pesos: en pesos, con la TRM oficial de la fecha a la vista ---- */
function _z223FormPago(c,l){ const F=_z223Falta(c,l), hoy=_p14Iso(TODAY);
  return '<div class="z-reg" data-cp="'+esc4(c.id)+'" data-id="'+esc4(l.id)+'" data-z223="pago">'
    +'<label>Fecha<input class="z-in" type="date" data-yr="f" value="'+hoy+'"></label>'
    +'<label>Monto en pesos<input class="z-in n" data-yr="m" value="'+_z213Cop(F.cop)+'" inputmode="decimal"></label>'
    +'<label>Referencia<input class="z-in" style="width:120px" data-yr="ref" placeholder="opcional"></label>'
    +'<span class="z-mut3" data-yr="trmT" style="align-self:center">'+esc4(_z223TrmTxt(hoy,F.cop))+'</span>'
    +'<div class="z-reg-b"><span class="z-mut3">Pagado por</span>'+_Z27MED.map(([k,t])=>'<button type="button" class="z-btn sm pri" data-y="pgOk" data-cp="'+esc4(c.id)+'" data-med="'+k+'">'+t+'</button>').join('')
    +'<button type="button" class="z-btn sm q" data-y="pgX">Cancelar</button></div></div>'; }
const _z27RegHTMLAntes223=_z27RegHTML;
_z27RegHTML=function(c,l,e){
  if(_z223EsCopProv(c,l)) return _z223FormPago(c,l);
  let h=_z27RegHTMLAntes223.apply(this,arguments);
  /* cobro de una cuota en dólares: abre en pesos (lo que falta × TRM oficial de hoy); "USD" lo vuelve dólares */
  try{ if(c&&c.dir==='c'&&h.indexOf('data-yr="mon"')>=0){ h=h.replace('class="z-reg"','class="z-reg" data-z223mon="COP"');
    if(!(l&&_z2132EsCop(l))){ const t=_z223TrmInfo(_p14Iso(TODAY)).v, m=e?Math.max(0,e.pend):(+(Z27.pg&&Z27.pg.m)||0);
      h=h.replace(/data-yr="m" value="[^"]*"/,'data-yr="m" value="'+_z213Cop(Math.round(m*t))+'"')
        .replace('<option>USD</option><option>COP</option>','<option>USD</option><option selected>COP</option>')
        .replace(/data-yr="trm" value="[^"]*"/,'data-yr="trm" value="'+t+'"'); } } }catch(err){ console.warn('v2.23 cobro',err); }
  return h; };
/* registrar el pago en pesos (antes que el botón de la v2.7, que lo tomaba en dólares) */
document.addEventListener('click',e=>{ const t=e.target&&e.target.closest&&e.target.closest('[data-y="pgOk"]'); if(!t) return;
  const b=t.closest('.z-reg[data-z223="pago"]'); if(!b) return; e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
  const c=_v3Cp(b.dataset.cp), id=b.dataset.id; if(!c) return; const v=k=>{ const n=b.querySelector('[data-yr="'+k+'"]'); return n?n.value:''; };
  const l=_v3Lin(c,c.act).find(x=>x.id===id); if(!l) return; const F=_z223Falta(c,l), cop=Math.round(_z27Num(v('m'))), f=v('f')||_p14Iso(TODAY);
  if(!(cop>0)){ z26Aviso('Escribe el monto en pesos'); return; }
  if(cop>F.cop+_Z2132TOL){ z26Aviso('El pago no puede ser mayor que lo que falta: COP '+_z213Cop(F.cop)); return; }
  const s=_z26Snap(); if(!z27Pagar(c.id,id,{f,cop,medio:t.dataset.med,ref:v('ref').trim()})) return;
  Z27.pg=null; const resta=Math.max(0,F.cop-cop);
  _z26Hecho('Pago registrado: COP '+_z213Cop(cop)+' · '+_z27Med(t.dataset.med)+(resta>=_Z2132TOL?' · faltan COP '+_z213Cop(resta):' · cuota pagada'),s); },true);
/* la TRM a la vista sigue a la fecha y al monto; en el cobro, cambiar la moneda convierte el monto */
function _z223Vivo(b){ const s=b.querySelector('[data-yr="trmT"]'); if(!s) return; const f=b.querySelector('[data-yr="f"]'), m=b.querySelector('[data-yr="m"]');
  s.textContent=_z223TrmTxt(f&&f.value,Math.round(_z27Num(m&&m.value))||0); }
document.addEventListener('input',e=>{ const t=e.target, b=t&&t.closest&&t.closest('.z-reg[data-z223="pago"]'); if(b) _z223Vivo(b); });
document.addEventListener('change',e=>{ const t=e.target; if(!t||!t.dataset||!t.closest) return; const b=t.closest('.z-reg'); if(!b) return;
  if(b.dataset.z223==='pago'&&t.dataset.yr==='f') return void _z223Vivo(b);
  if(t.dataset.yr==='mon'){ const ant=b.dataset.z223mon||'USD', ya=t.value; if(ant===ya) return; b.dataset.z223mon=ya;
    const m=b.querySelector('[data-yr="m"]'), tr=b.querySelector('[data-yr="trm"]'), f=b.querySelector('[data-yr="f"]');
    const trm=(tr&&_z27Num(tr.value)>1000)?_z27Num(tr.value):_z223TrmInfo(f&&f.value).v, v=_z27Num(m&&m.value);
    if(m&&v>0) m.value=ya==='COP'?_z213Cop(Math.round(v*trm)):_z213Usd(_z213r2(v/trm)); } });
/* ficha del cliente: la TRM del abono sigue a la fecha */
document.addEventListener('change',e=>{ const t=e.target; if(!t||t.id!=='z222fF'||!t.closest||!t.closest('form[data-z222f="abono"]')) return;
  const s=document.getElementById('z222fT'); if(s) s.textContent=_z223TrmTxt(t.value,0); });
