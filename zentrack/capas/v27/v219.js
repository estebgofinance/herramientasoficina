/* ===================================================================
   v2.19 · Cada cosa en su moneda y la necesidad de efectivo en pesos y en dólares
   Esteban (25-nov-2026): "solo a China y cosas de electrónica se pagan en dólares, el resto de mis proveedores se pagan EN PESOS.
   Las cuentas mías que sean en pesos muéstralas en pesos, y al final del EC, con esta sección, que se muestren las diferentes
   opciones usando la TRM del día: desagregado, todo en pesos, todo en dólares. Que se entienda a un solo vistazo."
   Respondió: 1b (Finkargo en dólares) 2b (el carrito solo se pide esa vez) 3a (Sole ve el nombre de cada cosa del carrito)
   4 (sin botones nuevos: solo la diferencia con su plan) 5a (Finkargo y lo marcado como Extras se abona a Extras)
   6 (quita el mensaje y el Excel: solo el PDF) 7 (al generar el estado de cuenta de Sole, escoger si va o no la necesidad).
   - Monedas: si no está marcada en Ajustes › Monedas, China (Eaglerise, Nexus, componentes) y Finkargo van en dólares;
     Magnum, TIBA, fijos e impuestos en pesos. Un cliente sin moneda marcada va cuota por cuota en su moneda (las cuotas en
     pesos de Solenium en pesos; las demás en dólares). La Caja por moneda, el Control y la necesidad usan lo mismo.
   - Necesidad de efectivo: lo que se paga en pesos (en pesos) y lo que se paga en dólares (en dólares), el carrito (concepto,
     monto, moneda y cuenta, solo para esa solicitud), entradas de otros clientes y lo ya girado en su moneda, las tres formas de
     girar a la TRM del día (desagregado, todo en pesos, todo en dólares), barras contra su plan de la semana por moneda y cómo
     se abona por cuenta (Minigranjas / Extras). Solo PDF.
   - v2.19.1 (25-nov): "¿por qué tengo [un pago] que no puedo mover ahí? La idea es que NO APAREZCA en la necesidad de efectivo".
     La necesidad solo mira lo que falta: lo que falta pagar menos lo que falta entrar de otros clientes. Lo ya pagado esta
     semana (giros registrados, facturas marcadas pagadas), lo que ya entró de otros clientes y lo que el cliente ya giró
     no aparecen ni se descuentan (eso ya está en el banco). La Caja y el Control siguen mostrando "Ya salió" / "Ya entró".
   - PDF del estado de cuenta de un cliente del grupo: primero pregunta si va con la necesidad (esta semana, la siguiente o no).
     El Excel sale sin la necesidad.
   Estado: no agrega llaves (el carrito vive solo en la pantalla).
   =================================================================== */
var _Z219DEF={'pago:eagle':'USD','pago:nexus':'USD','pago:comp':'USD','pago:otros':'USD','pago:magnum':'COP','pago:tiba':'COP','fijos':'COP'};
const _z215MonAntes219=_z215Mon;
_z215Mon=function(key){ const v=_z215MonAntes219.apply(this,arguments); return v||_Z219DEF[key]||''; };
_z215Hay=function(){ return true; };
/* ---- un cliente sin moneda: su parte en pesos (cuotas en pesos y abonos en pesos de esta semana) ---- */
function _z219CliCop(f,X){ const c=f.c; if(!c) return null; const N=X.W.length, cop=new Array(N).fill(0), ueq=new Array(N).fill(0); let hay=false;
  if(c.act!=='base'){ _z27Vista(c).L.forEach(x=>{ const l=x.l, pend=+x.e.pend||0; if(pend<=0.5||!l.f||!_z2132EsCop(l)) return; const w=_v3Wk(l.f); if(w==null||w<0||w>=N) return;
      const cub=pend<(+l.m||0)-0.5; cop[w]+=cub?Math.min(+l.cop,Math.round(pend*_z213Trm())):Math.round(+l.cop); ueq[w]+=pend; hay=true; }); }
  const L0=X.W[0]; (ECA||[]).forEach(a=>{ if(a.via||a.cliente!==c.n||!(+a.cop>0)) return; const d=_ecFecha(a.fecha); if(!d||d<L0||d>TODAY) return; cop[0]+=+a.cop; ueq[0]+=+a.usd||0; hay=true; });
  return hay?{cop,ueq}:null; }
_z215Bol=function(){ const G=_z26Grilla(), X=G.X, N=G.N, T=_p14Trm(), L0=X.W[0], R=_z215Reales(L0,T), Z=()=>new Array(N).fill(0), filas=[];
  G.filas.forEach(f=>{ const key=_z215Key(f), mon=_z215Mon(key), u=X.W.map((w,i)=>+f.w[i]||0);
    if(!mon&&f.dir==='c'){ const S=_z219CliCop(f,X);
      if(S){ const ue=u.map((x,i)=>Math.min(Math.max(0,x),S.ueq[i])), k=ue.map((x,i)=>S.ueq[i]>0.005?x/S.ueq[i]:0);
        filas.push({key,n:f.n,dir:f.dir,mon:'COP',w:S.cop.map((v,i)=>v*k[i]),u:ue,dif:0,parte:'COP'}); filas.push({key,n:f.n,dir:f.dir,mon:'USD',w:u.map((x,i)=>x-ue[i]),u:u.map((x,i)=>x-ue[i]),dif:0,parte:'USD'}); return; }
      filas.push({key,n:f.n,dir:f.dir,mon:'USD',w:u,u,dif:0}); return; }
    const w=mon==='COP'?u.map((x,i)=>x*T+(i===0?(R.cor[key]||0):0)):u; filas.push({key,n:f.n,dir:f.dir,mon,w,u,dif:mon==='COP'?(R.dif[key]||0):0}); });
  const F=filas.filter(f=>f.w.some(v=>Math.abs(v)>0.5));
  const B={}; ['COP','USD',''].forEach(m=>{ const L=F.filter(f=>f.mon===m), sum=d=>X.W.map((w,i)=>L.filter(f=>f.dir===d).reduce((a,f)=>a+f.w[i],0));
    const e=sum('c'), s=sum('p'), n=e.map((v,i)=>v-s[i]); let a=0; const ac=n.map(v=>(a+=v));
    B[m]={L,e,s,n,ac,dif:L.reduce((x,f)=>x+f.dif,0)}; });
  const tot=X.W.map((w,i)=>B.COP.n[i]/T+B.USD.n[i]+B[''].n[i]); let a=0; const totAc=tot.map(v=>(a+=v));
  const cam=Z(); let cv=0;
  X.W.forEach((w,i)=>{ const pes=B.COP.ac[i]+cv*T, dol=B.USD.ac[i]+B[''].ac[i]-cv;
    if(pes<-0.5&&dol>0.5){ const x=Math.min(-pes/T,dol); cam[i]=x; cv+=x; }
    else if(dol<-0.5&&pes>0.5){ const y=Math.min(-dol,pes/T); cam[i]=-y; cv-=y; } });
  return {X,N,T,B,tot,totAc,cam,G}; };
/* las líneas de la semana (Control): las de un cliente sin moneda, cada una en la suya */
const _z216DatosAntes219=_z216Datos;
_z216Datos=function(i){ const D=_z216DatosAntes219.apply(this,arguments);
  try{ D.out=D.out.filter(o=>!(o.n==='Otros de la Caja'&&o.or==='Caja'));
    D.out.concat(D.atr||[]).forEach(o=>{ if(o.bol===''&&o.dir==='c'&&!_z215Mon(o.key)){ o.bol=o.mon==='COP'?'COP':'USD'; o.v=o.m; } });
    ['COP','USD',''].forEach(b=>['c','p'].forEach(d=>{ const suma=D.out.filter(o=>o.bol===b&&o.dir===d).reduce((a,o)=>a+o.v,0), caja=d==='c'?D.tot[b].e:D.tot[b].s, dif=caja-suma;
      if(Math.abs(dif)>(b==='COP'?5000:1)) D.out.push({dir:d,key:'',bol:b,n:'Otros de la Caja',con:'sin línea propia (ver Caja)',or:'Caja',f:'',mon:b==='COP'?'COP':'USD',m:dif,v:dif,ed:null,ya:true}); })); }
  catch(e){ console.warn('v2.19 semana',e); }
  return D; };

/* ===== Necesidad de efectivo en pesos y en dólares ===== */
const _NE3_R={china:'Proveedores en China',mag:'Magnum · logística y aduana',tiba:'TIBA · transporte',otros:'Finkargo y otros cargos',fij:'Nómina y gastos fijos',imp:'Impuestos'};
const _NE3_K={china:'pago:eagle',mag:'pago:magnum',tiba:'pago:tiba',otros:'pago:otros',fij:'fijos',imp:'fijos'};
function _ne3Mon(k){ return _z215Mon(_NE3_K[k])==='COP'?'COP':'USD'; }
/* el monto de cada pago en la moneda en que se paga; en pesos, los pesos de la factura cuando se conocen */
function _ne3Nat(g,it,T){ const mon=_ne3Mon(g.k); if(mon==='USD') return {mon,v:_neR2(it.usd)};
  let v=null; if(g.k==='mag'||g.k==='tiba'){ const acre=g.k==='mag'?'magnum':'tiba', m=/(?:^|factura )([A-Z]*\d+)/.exec(it.txt||''), id=m&&m[1];
    if(id){ const mi=CXPMIO[acre+':'+id]||{}, f=((CXP[acre]&&CXP[acre].facturas)||[]).find(x=>''+x.id===id);
      if(it.pag&&mi.pagadaMon==='COP'&&+mi.pagadaM>0) v=+mi.pagadaM; else if(it.pag&&+mi.pagadaCop>0) v=+mi.pagadaCop;
      else if(!it.pag&&f&&f.moneda==='COP'&&!((mi.partes||[]).length)) v=+f.saldo; } }
  if(v==null||Math.abs(v/T-(+it.usd||0))>Math.max(2,0.06*(+it.usd||0))) v=it.cop!=null?it.cop:(+it.usd||0)*T;
  return {mon,v:Math.round(v)}; }
/* v2.19.1: lo ya pagado ("Ya salió") y lo ya recibido de otros clientes ("Ya entró") no entran en la necesidad */
const _ne2DatosAntes2191=_ne2Datos;
_ne2Datos=function(){ const d=_ne2DatosAntes2191.apply(this,arguments);
  d.G.forEach(g=>{ g.items=g.items.filter(it=>!it.pag); }); d.G=d.G.filter(g=>g.items.some(it=>!it.cuatro));
  d.ext=(d.ext||[]).filter(x=>!x.rec); return d; };
function _ne3Calc(){ const D=ZNE.D; if(!D) return null; const w=ZNE.w, T=D.trm.v, P=k=>w+'|'+k, par=ZNE.parc3||{};
  const tot={COP:0,USD:0}, rub={}; let copSale=0;
  D.G.forEach(g=>{ const mon=_ne3Mon(g.k); g.items.forEach(it=>{ if(it.cuatro) return; const n=_ne3Nat(g,it,T); it.nat=n; const on=it.pag||!ZNE.excl[P(it.key)];
      const v=it.pag?n.v:Math.min(n.v,par[P(it.key)]!=null?par[P(it.key)]:n.v); it.on=on; it.nv=on?v:0; if(!on) return;
      tot[mon]+=v; const r=(rub[g.k]=rub[g.k]||{k:g.k,mon,v:0}); r.v+=v; if(mon==='COP') copSale+=v; }); });
  const cart=(ZNE.cart||[]).map(x=>Object.assign({},x)); cart.forEach(x=>{ tot[x.mon]+=x.v; if(x.mon==='COP') copSale+=x.v; });
  const cuatro=copSale>0.5?Math.round(copSale*0.004):0;
  if(cuatro){ tot.COP+=cuatro; const r=(rub.imp=rub.imp||{k:'imp',mon:'COP',v:0}); if(r.mon==='COP') r.v+=cuatro; else r.v+=cuatro/T; }
  const ent={COP:0,USD:0,L:[]}; D.ext.forEach((x,i)=>{ const off=!!ZNE.entx[P('e'+i)], m=/COP ([\d,]+)/.exec(x.txt||''), mon=m?'COP':'USD', v=m?+m[1].replace(/,/g,''):_neR2(x.usd);
    ent.L.push({i,txt:x.txt,mon,v,off}); if(!off) ent[mon]+=v; });
  const ya={COP:0,USD:0};   /* v2.19.1: lo que el cliente ya giró esta semana no se descuenta: la necesidad solo mira lo que falta */
  let nC=tot.COP-ent.COP-ya.COP, nU=tot.USD-ent.USD-ya.USD;
  if(nC<0){ nU+=nC/T; nC=0; } if(nU<0){ nC+=nU*T; nU=0; } if(nC<0) nC=0;
  nC=Math.round(nC); nU=_neR2(nU);
  const op={cop:Math.round(nC+nU*T),usd:_neR2(nU+nC/T)};
  const plan={COP:0,USD:0}; try{ const c=_v3Cp('cobro:'+D.c), fin=_p14Iso(D.fin); if(c&&c.act!=='base') _z27Vista(c).L.forEach(x=>{ const l=x.l, pend=+x.e.pend||0; if(pend<=0.5||!l.f||l.f>fin) return;
      if(_z2132EsCop(l)){ const cub=pend<(+l.m||0)-0.5; plan.COP+=cub?Math.min(+l.cop,Math.round(pend*_z213Trm())):Math.round(+l.cop); } else plan.USD+=pend; }); }catch(e){}
  plan.COP=Math.round(plan.COP); plan.USD=_neR2(plan.USD);
  const eq=(mon,v)=>mon==='COP'?v/T:v; let ex=0; Object.keys(rub).forEach(k=>{ if(k==='otros') ex+=eq(rub[k].mon,rub[k].v); }); cart.forEach(x=>{ if(x.cta==='ex') ex+=eq(x.mon,x.v); });
  const total=op.usd; ex=_neR2(Math.max(0,Math.min(ex,total)));
  return {tot,rub,cart,cuatro,ent,ya,nC,nU,op,plan,T,ab:_ne3Abono(D.c,_neR2(total-ex),ex,D.fin)}; }
function _ne3Abono(c,mg,ex,fin){ const sp=typeof _z217Split==='function'&&_z217Split(c);
  const parte=(s,m)=>{ const run=fn=>sp?_z217Con(s,fn):fn(), t=run(()=>ecTotales(c)); let S=0;
    run(()=>ecFilas(c).filas).forEach(f=>{ (f.cuotas||[{saldo:f.saldo,vence:f.vence}]).forEach(q=>{ if(q.saldo>0.005&&q.vence&&q.vence>=TODAY&&q.vence<=fin) S+=q.saldo; }); });
    const aV=Math.min(m,t.vencido), aS=Math.min(m-aV,S); return {m:_neR2(m),aV:_neR2(aV),aS:_neR2(aS),fav:_neR2(Math.max(0,m-aV-aS))}; };
  return sp?{mg:parte('mg',mg),ex:parte('ex',ex)}:{mg:parte(null,mg+ex),ex:{m:0,aV:0,aS:0,fav:0}}; }
const _ne3C=v=>'COP '+Math.round(+v||0).toLocaleString('en-US'), _ne3U=v=>'US$ '+(+v||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const _ne3F=(mon,v)=>mon==='COP'?_ne3C(v):_ne3U(v);
/* ---- la pantalla ---- */
function _ne3Cuenta(c){ return typeof _z217Nom==='function'&&typeof _z217Split==='function'&&_z217Split(c); }
_ne2Pintar=function(){ let s=document.getElementById('neV2'); const foco=document.activeElement&&document.activeElement.id;
  ZNE.cart=ZNE.cart||[]; ZNE.parc3=ZNE.parc3||{};
  ZNE.D=_ne2Datos(ZNE.c,ZNE.w); const X=_ne3Calc(), D=ZNE.D, w=ZNE.w, P=k=>w+'|'+k, H=_ne2Q, T=X.T;
  const tf=D.trm, trmT='TRM '+_ec2(tf.v)+' · '+(tf.f==='oficial'?'oficial '+_p14F(_p14D(tf.fecha)):(_p16TrmFuente().de||''));
  const col=mon=>{ let h=''; D.G.filter(g=>_ne3Mon(g.k)===mon).forEach(g=>{ const r=X.rub[g.k]; h+='<div class="ne3-g"><span>'+H(_NE3_R[g.k]||g.nom)+'</span><b>'+(r?_ne3F(mon,r.v):'—')+'</b></div>';
      g.items.forEach(it=>{ if(it.cuatro){ if(X.cuatro) h+='<div class="ne3-r"><span></span><span>4x1000 sobre lo que sale en pesos<small>automático</small></span><span class="n">'+_ne3C(X.cuatro)+'</span><span></span></div>'; return; }
        const q=H(it.key), n=it.nat||{v:0}, parc=ZNE.parc3[P(it.key)]!=null&&Math.abs(ZNE.parc3[P(it.key)]-n.v)>0.5;
        h+='<div class="ne3-r'+(it.on?'':' off')+'">'+(it.pag?'<span></span>':'<input type="checkbox" data-ne3="ck" data-k="'+q+'" '+(it.on?'checked':'')+' aria-label="Pedir">')
          +'<span>'+H(it.txt)+'<small>'+(it.pag?'ya pagado':(it.dia?_p14F(it.dia):''))+'</small></span>'
          +'<span class="n">'+(it.pag?_ne3F(mon,n.v):'<input class="z-in n'+(parc?' ed':'')+'" data-ne3="m" data-k="'+q+'" value="'+(mon==='COP'?_z215Cop(it.on?it.nv:n.v):_ec2(it.on?it.nv:n.v))+'" inputmode="decimal" aria-label="Monto">')+'</span>'
          +'<span>'+(it.mov?'<button type="button" class="z-btn q sm" data-ne3="mov" data-k="'+q+'" title="Pasar a la otra semana: también se mueve en la Caja">Otra semana</button>':'')+'</span></div>'; }); });
    if(mon==='COP'&&X.cuatro&&!D.G.some(g=>g.items.some(it=>it.cuatro))) h+='<div class="ne3-g"><span>Impuestos</span><b>'+_ne3C(X.cuatro)+'</b></div><div class="ne3-r"><span></span><span>4x1000 sobre lo que sale en pesos<small>automático</small></span><span class="n">'+_ne3C(X.cuatro)+'</span><span></span></div>';
    X.cart.forEach((x,i)=>{ if(x.mon!==mon) return; h+='<div class="ne3-r"><span></span><span>'+H(x.n)+'<small>carrito'+(_ne3Cuenta(D.c)?' · '+(x.cta==='ex'?'Extras':'Minigranjas'):'')+'</small></span><span class="n">'+_ne3F(mon,x.v)+'</span><span><button type="button" class="z-btn q sm" data-ne3="cdel" data-i="'+i+'" aria-label="Quitar">Quitar</button></span></div>'; });
    X.ent.L.filter(x=>x.mon===mon).forEach(x=>{ h+='<div class="ne3-r'+(x.off?' off':'')+'"><input type="checkbox" data-ne3="ent" data-i="'+x.i+'" '+(x.off?'':'checked')+' aria-label="Descontar"><span>Menos: '+H(x.txt)+'<small>entrada de otro cliente</small></span><span class="n">−'+_ne3F(mon,x.v)+'</span><span></span></div>'; });
    if(X.ya[mon]>0.5) h+='<div class="ne3-r"><span></span><span>Menos: ya girado por '+H(D.c)+' esta semana</span><span class="n">−'+_ne3F(mon,X.ya[mon])+'</span><span></span></div>';
    return h||'<div class="ne3-vac">Nada en '+(mon==='COP'?'pesos':'dólares')+' esta semana.</div>'; };
  const bar=(mon,need,plan)=>{ const mx=Math.max(need,plan,1)*1.05, df=plan-need;
    return '<div class="ne3-bar"><span>'+(mon==='COP'?'Pesos':'Dólares')+'</span><div class="ne3-tr"><i style="width:'+(need/mx*100).toFixed(1)+'%"></i><em style="left:'+(plan/mx*100).toFixed(1)+'%"></em></div>'
      +'<span class="n"><b>'+_ne3F(mon,need)+'</b> · plan '+_ne3F(mon,plan)+'<small class="'+(df>=0?'ok':'mal')+'">'+(Math.abs(df)<(mon==='COP'?1000:1)?'igual a su plan':(df>0?'su plan trae '+_ne3F(mon,df)+' más':'faltan '+_ne3F(mon,-df)+' en su plan'))+'</small></span></div>'; };
  const ab=X.ab, abL=(t,o)=>o.m>0.005?'<div class="ne3-ab"><b>'+t+' · '+_ne3U(o.m)+'</b><span>'+[['vencido',o.aV],['vence esta semana',o.aS],['a su favor',o.fav]].filter(z=>z[1]>0.005).map(z=>z[0]+' '+_ne3U(z[1])).join(' · ')+'</span></div>':'';
  const html='<div class="z-dlg ne2 ne3" role="dialog" aria-modal="true" aria-labelledby="ne3T">'
    +'<div class="ne2-top"><h3 id="ne3T">Necesidad de efectivo · '+H(D.c)+'</h3>'
    +'<div class="z-seg" role="group" aria-label="Semana"><button type="button" class="'+(w===0?'on':'')+'" data-ne3="w" data-w="0">Esta semana · '+H(_neCorto(addD(_v3L0(),0),addD(_v3L0(),6)).replace('–',' al '))+'</button><button type="button" class="'+(w===1?'on':'')+'" data-ne3="w" data-w="1">Semana siguiente · '+H(_neCorto(addD(_v3L0(),7),addD(_v3L0(),13)).replace('–',' al '))+'</button></div>'
    +'<span class="z-sp"></span><span class="zd-trm'+(tf.f==='oficial'?'':' warn')+'">'+H(trmT)+'</span><button type="button" class="z-btn" data-ne3="cerrar">Cerrar</button></div>'
    +'<div class="ne3-hero"><div><small>Necesitamos en pesos</small><b>'+_ne3C(X.nC)+'</b></div><div><small>Necesitamos en dólares</small><b>'+_ne3U(X.nU)+'</b></div></div>'
    +'<div class="ne3-cols"><div class="z-box"><div class="ne3-h"><span>Se paga en pesos</span><b>'+_ne3C(X.tot.COP)+'</b></div>'+col('COP')+'</div>'
    +'<div class="z-box"><div class="ne3-h"><span>Se paga en dólares</span><b>'+_ne3U(X.tot.USD)+'</b></div>'+col('USD')+'</div></div>'
    +'<div class="z-box ne3-cart"><div class="ne3-h"><span>Último en el carrito · lo que no está en la herramienta (solo para esta solicitud; '+H(D.c)+' ve el nombre)</span></div>'
    +'<div class="ne3-add"><input class="z-in" id="ne3cn" placeholder="concepto"><input class="z-in n" id="ne3cm" placeholder="monto" inputmode="decimal"><select class="z-in" id="ne3cmo"><option>COP</option><option value="USD">US$</option></select>'
    +(_ne3Cuenta(D.c)?'<select class="z-in" id="ne3cta"><option value="mg">Minigranjas</option><option value="ex">Extras</option></select>':'')
    +'<button type="button" class="z-btn" data-ne3="cadd">Agregar</button><span class="ne3-err" id="ne3Err"></span></div></div>'
    +'<div class="ne3-sec">Cómo nos pueden girar · '+H(trmT)+'</div>'
    +'<div class="ne3-ops"><div><small>1 · Desagregado</small><b>'+_ne3U(X.nU)+'</b><b>+ '+_ne3C(X.nC)+'</b></div><div><small>2 · Todo en pesos</small><b>'+_ne3C(X.op.cop)+'</b></div><div><small>3 · Todo en dólares</small><b>'+_ne3U(X.op.usd)+'</b></div></div>'
    +'<div class="ne3-sec">Frente a lo que '+H(D.c)+' proyectó para esta semana <span>barra = necesidad · línea = su plan</span></div>'
    +'<div class="z-box">'+bar('COP',X.nC,X.plan.COP)+bar('USD',X.nU,X.plan.USD)+'</div>'
    +'<div class="ne3-sec">Cómo se abona en su estado de cuenta si gira esto</div><div class="z-box">'+(abL(_ne3Cuenta(D.c)?'Minigranjas':'Estado de cuenta',ab.mg)+abL('Extras',ab.ex)||'<div class="ne3-vac">Nada que abonar.</div>')+'</div>'
    +'<div class="ne3-acts">'+(ZNE.undo.length?'<button type="button" class="z-btn" data-ne3="undo">Deshacer</button>':'')+'<button type="button" class="z-btn q" data-ne3="reset">Como está en la Caja</button><span class="z-sp"></span><button type="button" class="z-btn pri" data-ne3="pdf">PDF</button></div>'
    +'<span class="ne2-toast" id="ne2Toast" role="status"></span></div>';
  if(!s){ s=document.createElement('div'); s.id='neV2'; s.className='z-scrim ne2-scrim'; s.addEventListener('click',_ne3Click); s.addEventListener('change',_ne3Change);
    s.addEventListener('keydown',e=>{ if(e.key==='Escape') neV2Cerrar(); if(e.key==='Enter'&&e.target&&(e.target.id==='ne3cn'||e.target.id==='ne3cm')) _ne3Cart(); }); document.body.appendChild(s); }
  const sd=(s.querySelector('.z-dlg')||{}).scrollTop||0; s.innerHTML=html; const dl=s.querySelector('.z-dlg'); if(dl) dl.scrollTop=sd;
  if(foco){ const f=document.getElementById(foco); if(f&&f.tagName==='INPUT') f.focus(); } };
function _ne3Cart(){ const g=id=>{ const n=document.getElementById(id); return n?n.value:''; }, err=document.getElementById('ne3Err');
  const n=(g('ne3cn')||'').trim(), v=_z27Num(g('ne3cm')), mon=g('ne3cmo')==='USD'?'USD':'COP', cta=g('ne3cta')==='ex'?'ex':'mg';
  if(!n){ if(err) err.textContent='Escribe el concepto'; return; } if(!(v>0)){ if(err) err.textContent='Escribe el monto'; return; }
  ZNE.cart=ZNE.cart||[]; ZNE.cart.push({n,v:mon==='COP'?Math.round(v):_neR2(v),mon,cta}); _ne2Pintar(); }
function _ne3Click(e){ const b=e.target.closest('[data-ne3]'); if(!b||b.tagName==='INPUT'||b.tagName==='SELECT') return; const a=b.dataset.ne3;
  if(a==='cerrar') return neV2Cerrar();
  if(a==='w') return neV2Semana(+b.dataset.w);
  if(a==='reset'){ ZNE.excl={}; ZNE.parc3={}; ZNE.entx={}; ZNE.cart=[]; _ne2Pintar(); return _ne2Toast('Todo como está en la Caja.'); }
  if(a==='mov'){ const it=_ne2Item(b.dataset.k); if(it&&neV2Mover(it)){ _ne2Pintar(); _ne2Toast('Pasado a la semana siguiente. También quedó así en la Caja.'); } return; }
  if(a==='undo') return neV2Deshacer();
  if(a==='cadd') return _ne3Cart();
  if(a==='cdel'){ (ZNE.cart||[]).splice(+b.dataset.i,1); return _ne2Pintar(); }
  if(a==='pdf'){ const ne=neV2Hoja(); if(ne) ecPDF(ZNE.c,ne); } }
function _ne3Change(e){ const t=e.target, a=t.dataset&&t.dataset.ne3; if(!a) return; const P=k=>ZNE.w+'|'+k;
  if(a==='ck'){ if(t.checked) delete ZNE.excl[P(t.dataset.k)]; else ZNE.excl[P(t.dataset.k)]=true; }
  else if(a==='m'){ const it=_ne2Item(t.dataset.k), v=_z27Num(t.value); if(it&&it.nat){ ZNE.parc3=ZNE.parc3||{}; if(isFinite(v)&&v>=0){ ZNE.parc3[P(it.key)]=Math.min(v,it.nat.v); if(v<0.5) ZNE.excl[P(it.key)]=true; else delete ZNE.excl[P(it.key)]; } else delete ZNE.parc3[P(it.key)]; } }
  else if(a==='ent'){ if(t.checked) delete ZNE.entx[P('e'+t.dataset.i)]; else ZNE.entx[P('e'+t.dataset.i)]=true; }
  else return;
  _ne2Pintar(); }
/* ---- lo que va en el PDF ---- */
neV2Hoja=function(){ const D=ZNE.D, X=_ne3Calc(); if(!D||!X) return null; return {v3:true,c:D.c,w:D.w,L:D.L,fin:D.fin,trm:D.trm,X,G:D.G}; };
const _NE3_CSS='.ne3 h2{font-size:11pt;margin:16px 0 6px}.ne3-hero{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0}.ne3-hero div{background:#F4F5F6;border-radius:6px;padding:10px 14px}'
  +'.ne3-hero small,.ne3-op small{display:block;font-size:8pt;color:#565B61}.ne3-hero b{font-size:17pt;font-weight:700}.ne3-cols{display:grid;grid-template-columns:1fr 1fr;gap:14px}'
  +'.ne3-cols table td{padding:4px 6px}.ne3-cols tr.tt td{font-weight:700;border-top:1.5px solid #17181A}.ne3-cols tr.me td{color:#565B61}.ne3-ops{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}'
  +'.ne3-op{border:1px solid #CDD1D6;border-radius:6px;padding:8px 12px}.ne3-op b{display:block;font-size:12pt;font-weight:700}.ne3-bar{display:grid;grid-template-columns:60px 1fr 230px;gap:10px;align-items:center;margin:6px 0;font-size:9pt}'
  +'.ne3-tr{position:relative;height:9px;background:#EEF0F2;border-radius:4px}.ne3-tr i{position:absolute;left:0;top:0;bottom:0;background:#565B61;border-radius:4px}.ne3-tr em{position:absolute;top:-3px;width:2px;height:15px;background:#17181A}'
  +'.ne3-bar small{display:block;font-size:8pt}.ne3-bar .ok{color:#2E6E5A}.ne3-bar .mal{color:#B3261E}.ne3-ab{font-size:9pt;margin:3px 0}.ne3-ab span{color:#565B61;margin-left:8px}';
function _ne3HTML(ne){ const X=ne.X, H=x=>esc4(x==null?'':x), c=ne.c;
  const tabla=mon=>{ const R=Object.values(X.rub).filter(r=>r.mon===mon&&r.v>0.5), C=X.cart.filter(x=>x.mon===mon), E=X.ent.L.filter(x=>x.mon===mon&&!x.off);
    const filas=R.map(r=>'<tr><td>'+H(_NE3_R[r.k]||r.k)+'</td><td class="r">'+_ne3F(mon,r.v)+'</td></tr>').join('')+C.map(x=>'<tr><td>'+H(x.n)+'</td><td class="r">'+_ne3F(mon,x.v)+'</td></tr>').join('')
      +E.map(x=>'<tr class="me"><td>Menos: '+H(x.txt)+'</td><td class="r">−'+_ne3F(mon,x.v)+'</td></tr>').join('')+(X.ya[mon]>0.5?'<tr class="me"><td>Menos: ya girado esta semana</td><td class="r">−'+_ne3F(mon,X.ya[mon])+'</td></tr>':'');
    return '<table><thead><tr><th>Se paga en '+(mon==='COP'?'pesos':'dólares')+'</th><th class="r">'+(mon==='COP'?'COP':'US$')+'</th></tr></thead><tbody>'
      +(filas||'<tr><td colspan="2">Nada en '+(mon==='COP'?'pesos':'dólares')+'.</td></tr>')+'<tr class="tt"><td>Total</td><td class="r">'+_ne3F(mon,mon==='COP'?X.nC:X.nU)+'</td></tr></tbody></table>'; };
  const bar=(mon,need,plan)=>{ const mx=Math.max(need,plan,1)*1.05, df=plan-need;
    return '<div class="ne3-bar"><span>'+(mon==='COP'?'Pesos':'Dólares')+'</span><div class="ne3-tr"><i style="width:'+(need/mx*100).toFixed(1)+'%"></i><em style="left:'+(plan/mx*100).toFixed(1)+'%"></em></div>'
      +'<span><b>'+_ne3F(mon,need)+'</b> · su plan '+_ne3F(mon,plan)+'<small class="'+(df>=0?'ok':'mal')+'">'+(Math.abs(df)<(mon==='COP'?1000:1)?'igual a su plan':(df>0?'su plan trae '+_ne3F(mon,df)+' más':'faltan '+_ne3F(mon,-df)))+'</small></span></div>'; };
  const ab=X.ab, abL=(t,o)=>o.m>0.005?'<div class="ne3-ab"><b>'+t+' · '+_ne3U(o.m)+'</b><span>'+[['vencido',o.aV],['vence esta semana',o.aS],['a su favor',o.fav]].filter(z=>z[1]>0.005).map(z=>z[0]+' '+_ne3U(z[1])).join(' · ')+'</span></div>':'';
  return '<style>'+_NE3_CSS+'</style><section class="ne ne3"><div class="cab"><div class="marca"><i></i>ZENTRACK S.A.S</div><div class="der"><h1>Necesidad de efectivo</h1><div class="cli">'+H(c)+'</div><small>'+H(_neSemTxt(ne.L,ne.fin))+' · '+H(_neTrmTxt(ne.trm))+'</small></div></div>'
    +'<div class="ne3-hero"><div><small>Necesitamos en pesos</small><b>'+_ne3C(X.nC)+'</b></div><div><small>Necesitamos en dólares</small><b>'+_ne3U(X.nU)+'</b></div></div>'
    +'<div class="ne3-cols">'+tabla('COP')+tabla('USD')+'</div>'
    +'<h2>Cómo nos pueden girar · '+H(_neTrmTxt(ne.trm))+'</h2><div class="ne3-ops"><div class="ne3-op"><small>1 · Desagregado</small><b>'+_ne3U(X.nU)+'</b><b>+ '+_ne3C(X.nC)+'</b></div>'
    +'<div class="ne3-op"><small>2 · Todo en pesos</small><b>'+_ne3C(X.op.cop)+'</b></div><div class="ne3-op"><small>3 · Todo en dólares</small><b>'+_ne3U(X.op.usd)+'</b></div></div>'
    +'<h2>Frente a su plan de esta semana</h2>'+bar('COP',X.nC,X.plan.COP)+bar('USD',X.nU,X.plan.USD)
    +'<h2>Cómo se abona en su estado de cuenta</h2>'+(abL(_ne3Cuenta(c)?'Minigranjas':'Estado de cuenta',ab.mg)+abL('Extras',ab.ex)||'<div class="ne3-ab">Nada que abonar.</div>')
    +'</section>'; }
const _neHTMLAntes219=_neHTML; _neHTML=function(ne){ return ne&&ne.v3?_ne3HTML(ne):_neHTMLAntes219.apply(this,arguments); };
/* ---- PDF del estado de cuenta: ¿con la necesidad o sin ella? (el Excel sale sin ella) ---- */
_neDialogo=function(c,tipo){ if(tipo!=='pdf') return ecExcel(c,null);
  let s=document.getElementById('neDlg'); if(s) s.remove();
  const dow=TODAY.getDay(), w0=(dow===0||dow>=4)?1:0, L0=_v3L0(), hoy=_p14Iso(TODAY), t=_neTrmDe(hoy), tOk=t&&t.fecha===hoy;
  let w=(typeof NE!=='undefined'&&NE.w!=null)?NE.w:w0;
  const op=(v,a,b)=>'<button type="button" data-w="'+v+'"><b>'+a+'</b><small>'+b+'</small></button>';
  s=document.createElement('div'); s.id='neDlg'; s.className='z-scrim';
  s.innerHTML='<div class="z-dlg ne-dlg" role="dialog" aria-modal="true" aria-labelledby="neDlgT"><h3 id="neDlgT">Estado de cuenta de '+esc4(c)+' · PDF</h3>'
    +'<div class="ne-f"><label>¿Agregar la necesidad de efectivo?</label><div class="z-seg ne-seg">'
    +op(0,'Sí · esta semana',_neCorto(L0,addD(L0,6)))+op(1,'Sí · semana siguiente',_neCorto(addD(L0,7),addD(L0,13)))+op(-1,'No','solo el estado de cuenta')+'</div></div>'
    +'<div class="ne-f ne-trm"><label for="neTrm">TRM del día</label><div class="ne-trmr"><input id="neTrm" class="z-in" inputmode="decimal" value="'+(t?_ec2(t.v):'')+'"><span id="neTrmF" class="z-mut3">'
    +(t?esc4((t.f==='oficial'?'Oficial':'Escrita a mano')+(tOk?'':' · del '+_neFc(_p14D(t.fecha)))):'')+(tOk&&t.f==='oficial'?'':' · buscando la oficial…')+'</span></div></div>'
    +'<div id="neRes" class="ne-res"></div><p id="neErr" class="ne-err" hidden></p>'
    +'<div class="z-dlg-f"><button type="button" class="z-btn" data-r="0">Cancelar</button><button type="button" class="z-btn pri" data-r="1">Descargar PDF</button></div></div>';
  document.body.appendChild(s);
  const inp=s.querySelector('#neTrm'), F=s.querySelector('#neTrmF'), res=s.querySelector('#neRes'), err=s.querySelector('#neErr'); let tocado=false;
  const trm=()=>{ const v=+(''+inp.value).replace(/[^\d.]/g,''); return v>1000&&v<20000?Math.round(v*100)/100:null; };
  const prep=()=>{ if(ZNE.c!==c){ ZNE.excl={}; ZNE.parc={}; ZNE.parc3={}; ZNE.entx={}; ZNE.cart=[]; ZNE.undo=[]; } ZNE.c=c; ZNE.w=w; ZNE.D=_ne2Datos(c,w); return _ne3Calc(); };
  const pinta=()=>{ s.querySelectorAll('[data-w]').forEach(b=>b.classList.toggle('on',+b.dataset.w===w)); s.querySelector('.ne-trm').hidden=w<0;
    if(w<0){ res.innerHTML=''; return; }
    try{ const X=prep(); res.innerHTML='<div><span>Necesitamos en pesos</span><b>'+_ne3C(X.nC)+'</b></div><div><span>Necesitamos en dólares</span><b>'+_ne3U(X.nU)+'</b></div>'+(ZNE.cart.length?'<div><span>En el carrito</span><b>'+ZNE.cart.length+'</b></div>':''); }
    catch(e){ console.warn(e); res.innerHTML=''; } };
  if(!(tOk&&t.f==='oficial')) _neTrmTraer().then(o=>{ if(!document.body.contains(s)) return; if(!tocado) inp.value=_ec2(o.v); F.textContent='Oficial · vigente '+(o.desde===o.hasta?_neFc(_p14D(o.desde)):_neFc(_p14D(o.desde))+' al '+_neFc(_p14D(o.hasta))); pinta(); })
    .catch(()=>{ if(!document.body.contains(s)) return; F.textContent=t?'No pude traer la oficial: revisa la de arriba o escríbela':'No pude traer la oficial: escríbela'; });
  inp.addEventListener('input',()=>{ tocado=true; F.textContent='Escrita a mano'; err.hidden=true; });
  inp.addEventListener('change',()=>{ const v=trm(); if(v){ const cur=TRMOF[hoy]; if(!cur||Math.abs(cur.v-v)>=0.005){ TRMOF[hoy]={v,f:'mano'}; guardar4(); } pinta(); } });
  const kd=e=>{ if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); fin(); } };
  const fin=()=>{ s.remove(); document.removeEventListener('keydown',kd,true); };
  s.addEventListener('click',e=>{ const b=e.target.closest('[data-w]'); if(b){ w=+b.dataset.w; if(typeof NE!=='undefined') NE.w=w; err.hidden=true; pinta(); return; }
    const r=e.target.closest('[data-r]'); if(!r){ if(e.target===s) fin(); return; }
    if(r.dataset.r!=='1'){ fin(); return; }
    if(w<0){ fin(); return ecPDF(c,null); }
    const v=trm(); if(!v){ err.textContent='Escribe la TRM del día (por ejemplo 3,316.70).'; err.hidden=false; inp.focus(); return; }
    const cur=TRMOF[hoy]; if(!cur||Math.abs(cur.v-v)>=0.005){ TRMOF[hoy]={v,f:'mano'}; guardar4(); }
    prep(); const ne=neV2Hoja(); fin(); return ecPDF(c,ne); });
  document.addEventListener('keydown',kd,true); pinta(); const f=s.querySelector('[data-r="1"]'); if(f) f.focus();
  return s; };
