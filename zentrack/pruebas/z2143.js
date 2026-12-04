/* v2.14.3 · Facturas de Magnum y TIBA marcadas "Pagada": salen en la Caja de esta semana como "Ya salió"
   (con fecha, monto y moneda guardados en CXPMIO), y el Excel de trabajo sigue dando lo mismo que la Caja.
   Hoy fijado en 30-oct-2026 (semana del 26-oct), TRM oficial 4,000. Usa RESP.json, DATOS.json, DET23.xlsx y OR23.xlsx (fuera del repo). Cifras inventadas. */
const {chromium}=require('playwright-core');const fs=require('fs');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/opt/pw-browsers/chromium'}).catch(()=>chromium.launch());
  let n=0,f=0; const ok=(t,c)=>{c?n++:f++;console.log((c?'  OK   ':'  FALLA ')+t);};
  const ctx=await b.newContext({viewport:{width:1440,height:900}}); const p=await ctx.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(''+e)); p.on('dialog',d=>d.accept());
  await p.clock.setFixedTime(new Date(2026,9,30,10,0,0));
  await ctx.route('**/*',r=>{const u=r.request().url();
    if(u.includes('xlsx.full.min.js'))return r.fulfill({body:fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8'),contentType:'text/javascript'});
    if(u.includes('exceljs.min.js'))return r.fulfill({body:fs.readFileSync(require.resolve('exceljs/dist/exceljs.min.js'),'utf8'),contentType:'text/javascript'});
    if(u.startsWith('http'))return r.fulfill({body:'',contentType:'text/javascript'});return r.continue();});
  await p.goto('file://'+__dirname+'/ASM4.html'); await p.waitForTimeout(400);
  ok('versión v2.23 arriba',await p.evaluate(()=>document.getElementById('verTag').textContent.trim()==='v2.23'));
  await p.evaluate(s=>{applyState(JSON.parse(s));refreshAll();},fs.readFileSync(__dirname+'/RESP.json','utf8'));
  await p.evaluate(()=>navTo('config')); await p.waitForTimeout(100);
  await p.setInputFiles('#pkFile','DATOS.json'); await p.waitForFunction(()=>PKPREV&&PKPREV.res,null,{timeout:10000}); await p.evaluate(()=>pkAplicar());
  await p.setInputFiles('#v2File',['DET23.xlsx','OR23.xlsx']);
  await p.waitForFunction(()=>WIZ&&WIZ.loaded,null,{timeout:30000});
  await p.evaluate(()=>{ WIZ.work.forEach(w=>{ if(!(''+w.proj).trim()) w.proj='(sin nombre)'; }); wizGo(2); wizGo(3); wizGo(4); wizApprove(); }); await p.waitForTimeout(800);
  await p.evaluate(()=>{ try{ rosAplicar(); }catch(e){} TRMOF['2026-10-30']={v:4000,f:'oficial',desde:'2026-10-30',hasta:'2026-11-03'}; });
  const llaves0=await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','));

  /* un estado de cuenta de TIBA inventado: una factura en pesos y dos en dólares, ninguna marcada */
  const A=await p.evaluate(()=>{ CXP.tiba={corte:'2026-10-28',tipo:'Excel',anticipos:[],facturas:[
      {id:'T1',empresa:'TIBA',fecha:'2026-09-01',vence:'2026-11-20',saldo:4000000,moneda:'COP'},
      {id:'T2',empresa:'TIBA',fecha:'2026-09-01',vence:'2026-12-15',saldo:1500,moneda:'USD'},
      {id:'T3',empresa:'TIBA',fecha:'2026-09-01',vence:'2026-12-20',saldo:700,moneda:'USD'}]};
    Object.keys(CXPMIO).filter(k=>/^(tiba|magnum):/.test(k)).forEach(k=>delete CXPMIO[k]);
    const X=p14Calc('pago'); window._T0={t:X.R.tiba.v.slice(),ya:X.ya.sale,fin:X.cierre[X.cierre.length-1],m:X.R.mag.v[0]};
    const c=_v3Cp('pago:tiba'); return {auto:!!c&&c.act==='base',t0:X.R.tiba.v[0],it:X.R.tiba.it[0].filter(x=>/^Ya salió/.test(x.txt)).length}; });
  ok('TIBA automática y sin "Ya salió" antes de marcar nada',A.auto&&A.it===0);

  /* ---- marcar en Planes (factura por factura): guarda fecha, monto y moneda, y sale como "Ya salió" esta semana ---- */
  const B=await p.evaluate(()=>{ const c=_v3Cp('pago:tiba'); _z2131FxPag(c,'T2',true);
    const m=CXPMIO['tiba:T2']||{}, X=p14Calc('pago'), it=X.R.tiba.it[0].filter(x=>/^Ya salió · TIBA · factura T2/.test(x.txt));
    const N=X.W.length, neto=X.neto.every((v,i)=>Math.abs(v-(X.R.ext.v[i]+X.R.sole.v[i]-X.R.china.v[i]-X.R.mag.v[i]-X.R.tiba.v[i]-X.R.otros.v[i]-X.R.fij.v[i]-X.R.imp.v[i]))<0.01);
    const G=_z26Grilla(), g=G.filas.find(x=>x.c&&x.c.id==='pago:tiba');
    return {m,d0:X.R.tiba.v[0]-_T0.t[0],it:it.length,usd:it[0]&&it[0].usd,ya:X.ya.sale-_T0.ya,fin:X.cierre[N-1]-_T0.fin,neto,
      sem:X.R.tiba.v.map((v,i)=>Math.round(v-_T0.t[i])).join(' '),g0:g&&Math.round(g.w[0]-_T0.t[0])}; });
  ok('al marcarla pagada guarda la fecha de hoy, el monto y la moneda ('+JSON.stringify(B.m)+')',B.m.pagada&&B.m.pagadaF==='2026-10-30'&&B.m.pagadaM===1500&&B.m.pagadaMon==='USD');
  ok('la Caja la suma esta semana como "Ya salió · TIBA · factura T2" ('+B.sem+')',Math.abs(B.d0-1500)<0.01&&B.it===1&&B.usd===1500&&Math.abs(B.ya-1500)<0.01);
  ok('sale de su semana de diciembre y el acumulado de las 12 semanas no cambia',/-1500/.test(B.sem)&&Math.abs(B.fin)<0.01&&B.neto);
  ok('Planes › 12 semanas la muestra en la fila de TIBA esta semana',B.g0===1500);

  /* ---- marcar en Proveedores una en pesos: a la TRM oficial del día ---- */
  const C=await p.evaluate(()=>{ cxpPagada('tiba','T1',true); const m=CXPMIO['tiba:T1']||{}, X=p14Calc('pago'), it=X.R.tiba.it[0].find(x=>/factura T1/.test(x.txt));
    return {m,d0:X.R.tiba.v[0]-_T0.t[0],txt:it&&it.txt,usd:it&&it.usd}; });
  ok('una en pesos cuenta a la TRM del día: COP 4,000,000 = US$ 1,000 ('+(C.txt||'')+')',C.m.pagadaMon==='COP'&&C.m.pagadaM===4000000&&C.usd===1000&&Math.abs(C.d0-2500)<0.01&&/COP 4,000,000/.test(C.txt||''));

  /* ---- Excel de trabajo: "Ya salió esta semana" y el Resumen sigue igual a la Caja ---- */
  const D=await p.evaluate(async()=>{ const D=_z214Datos(), G=_z26Grilla(); let mal=[];
    D.bloques.filter(B=>B.c.enCaja).forEach(B=>{ const S=_z214Sem(B.F,B.c.dir,D), g=G.filas.find(x=>x.c&&x.c.id===B.c.id); if(!g) return;
      for(let i=0;i<12;i++){ const v=S.w[i]+(i===0&&B.c.dir==='p'?S.atr:0)+(i===0?(D.ya[B.c.id]||0):0); if(Math.abs(v-g.w[i])>1) mal.push(B.c.n+' sem '+(i+1)); } });
    const E=new Array(12).fill(0), Sa=new Array(12).fill(0);
    D.bloques.filter(B=>B.c.enCaja).forEach(B=>{ const S=_z214Sem(B.F,B.c.dir,D); for(let i=0;i<12;i++){ (B.c.dir==='c'?E:Sa)[i]+=S.w[i]+(i===0&&B.c.dir==='p'?S.atr:0); } });
    D.extra.c.forEach(x=>x.w.forEach((v,i)=>{ E[i]+=v; })); D.extra.p.forEach(x=>x.w.forEach((v,i)=>{ Sa[i]+=v; }));
    const dn=E.map((v,i)=>Math.abs(v-Sa[i]-G.Ne[i])).reduce((a,b)=>Math.max(a,b),0), fila=D.extra.p.find(x=>x.n==='Ya salió esta semana');
    const EJ=await _cargarExcelJS(), wb=_z214Libro(EJ,D), ws=wb.getWorksheet('Resumen'); let enXl=false;
    ws.eachRow(r=>{ if(r.getCell(1).value==='Ya salió esta semana · de la Caja') enXl=true; });
    const yaP=D.bloques.filter(B=>B.c.dir==='p').reduce((a,B)=>a+(D.ya[B.c.id]||0),0);
    return {ya:D.ya['pago:tiba'],yaP,fila:fila&&fila.w[0],mal,dn,enXl}; });
  ok('Excel de trabajo: TIBA trae US$ 2,500 ya pagados esta semana ('+D.ya+')',Math.abs(D.ya-2500)<0.01);
  ok('el Resumen tiene la fila "Ya salió esta semana" y el neto sigue igual al de la Caja (dif. '+Math.round(D.dn)+')',D.enXl&&Math.abs(D.fila-D.yaP)<0.01&&D.yaP>=2500-0.01&&D.dn<=1&&D.mal.length===0);

  /* ---- la factura pagada ya no viene en el estado de cuenta: sigue contando esta semana ---- */
  const E2=await p.evaluate(()=>{ const ant=JSON.stringify(CXP.tiba); CXP.tiba.facturas=CXP.tiba.facturas.filter(x=>x.id!=='T2');
    const X=p14Calc('pago'), r={d0:X.R.tiba.v[0]-_T0.t[0],t2:X.R.tiba.it[0].some(x=>/factura T2/.test(x.txt))}; CXP.tiba=JSON.parse(ant); return r; });
  ok('si la factura pagada ya no viene en el estado de cuenta, sigue en "Ya salió" con su monto guardado',E2.t2&&Math.abs(E2.d0-2500)<0.01);

  /* ---- marcas viejas sin fecha y pagos de la semana pasada no cuentan ---- */
  const F=await p.evaluate(()=>{ CXPMIO['tiba:T3']={pagada:true}; const X1=p14Calc('pago'), sinFecha=X1.R.tiba.v[0]-_T0.t[0], t3=X1.R.tiba.it[0].some(x=>/factura T3/.test(x.txt));
    const g=CXPMIO['tiba:T2'].pagadaF; CXPMIO['tiba:T2'].pagadaF='2026-10-23'; const X2=p14Calc('pago'), pasada=X2.R.tiba.v[0]-_T0.t[0]; CXPMIO['tiba:T2'].pagadaF=g;
    delete CXPMIO['tiba:T3']; return {sinFecha,t3,pasada}; });
  ok('una marca vieja sin fecha no entra en "Ya salió"',!F.t3&&Math.abs(F.sinFecha-2500)<0.01);
  ok('una pagada la semana pasada no entra en esta semana',Math.abs(F.pasada-1000)<0.01);

  /* ---- desmarcar borra la fecha; Deshacer la vuelve a poner ---- */
  const G=await p.evaluate(()=>{ const c=_v3Cp('pago:tiba'); _z2131FxPag(c,'T1',false); const m1=JSON.stringify(CXPMIO['tiba:T1']||null), X=p14Calc('pago');
    const r={m1,d0:X.R.tiba.v[0]-_T0.t[0],t1:X.R.tiba.it[0].some(x=>/factura T1/.test(x.txt))}; z26Deshacer(); r.m2=CXPMIO['tiba:T1']||{}; return r; });
  ok('Desmarcar la vuelve a por pagar y la quita de "Ya salió" ('+G.m1+')',!/pagada/.test(G.m1)&&Math.abs(G.d0-1500)<0.01&&!G.t1);
  ok('Deshacer la deja pagada otra vez con la fecha de hoy',G.m2.pagada&&G.m2.pagadaF==='2026-10-30'&&G.m2.pagadaM===4000000);

  /* ---- desde el Excel de trabajo ("Pagada: sí"): también guarda la fecha; Deshacer la quita ---- */
  const H=await p.evaluate(()=>{ _z214Aplicar({quitar:[],cuotas:[],nuevas:[],pagos:[],cobros:[],fx:[{acre:'tiba',id:'T3',pag:true}],precios:[]});
    const m=CXPMIO['tiba:T3']||{}, d0=p14Calc('pago').R.tiba.v[0]-_T0.t[0]; z26Deshacer(); return {m,d0,m2:JSON.stringify(CXPMIO['tiba:T3']||null)}; });
  ok('"Pagada: sí" en el Excel guarda la fecha y cuenta esta semana',H.m.pagada&&H.m.pagadaF==='2026-10-30'&&H.m.pagadaM===700&&Math.abs(H.d0-3200)<0.01);
  ok('Deshacer del Excel la deja como estaba',H.m2==='null');

  /* ---- un paquete de datos preparados con la fecha del pago, y Magnum ---- */
  const I=await p.evaluate(()=>{ PKPREV=Object.assign(pkLeer({tipo:'zentrack-datos',version:1,datos:{CXPMIO:{'tiba:T9':{pagada:true,pagadaF:'2026-10-29',pagadaM:250,pagadaMon:'USD'},
      'magnum:M1':{pagada:true,pagadaF:'2026-10-30',pagadaM:2000000,pagadaMon:'COP'}}}}),{archivo:'prueba.json'}); pkAplicar();
    const X=p14Calc('pago'); return {t:X.R.tiba.v[0]-_T0.t[0],m:X.R.mag.v[0]-_T0.m,mi:X.R.mag.it[0].some(x=>/^Ya salió · Magnum · factura M1/.test(x.txt))}; });
  ok('un paquete con la fecha del pago entra en "Ya salió" aunque la factura no esté en el estado de cuenta',Math.abs(I.t-2750)<0.01);
  ok('Magnum funciona igual (COP 2,000,000 de hoy = US$ 500)',I.mi&&Math.abs(I.m-500)<0.01);

  /* ---- las pantallas pintan ---- */
  await p.evaluate(()=>{ refreshAll(); navTo('caja'); navTo('hoy'); navTo('planes'); }); await p.waitForTimeout(300);
  ok('no hay llaves nuevas en el estado',await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','))===llaves0);
  ok('sin errores de página'+(errs.length?': '+errs.slice(0,2).join(' | '):''),errs.length===0);
  console.log('\n'+n+' OK · '+f+' fallas'); await b.close(); process.exit(f?1:0);
})();
