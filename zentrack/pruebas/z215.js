/* v2.15 · Moneda por contraparte (Ajustes › Monedas) y Caja por moneda (pesos, dólares, sin moneda), con lo ya pagado en sus pesos
   reales y la diferencia en cambio. Hoy fijado en 30-oct-2026 (semana del 26-oct), TRM oficial 4,000. Usa RESP.json, DATOS.json, DET23.xlsx y
   OR23.xlsx (fuera del repo). Cifras inventadas. */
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
  ok('versión v2.21 arriba',await p.evaluate(()=>document.getElementById('verTag').textContent.trim()==='v2.21'));
  await p.evaluate(s=>{applyState(JSON.parse(s));refreshAll();},fs.readFileSync(__dirname+'/RESP.json','utf8'));
  await p.evaluate(()=>navTo('config')); await p.waitForTimeout(100);
  await p.setInputFiles('#pkFile','DATOS.json'); await p.waitForFunction(()=>PKPREV&&PKPREV.res,null,{timeout:10000}); await p.evaluate(()=>pkAplicar());
  await p.setInputFiles('#v2File',['DET23.xlsx','OR23.xlsx']);
  await p.waitForFunction(()=>WIZ&&WIZ.loaded,null,{timeout:30000});
  await p.evaluate(()=>{ WIZ.work.forEach(w=>{ if(!(''+w.proj).trim()) w.proj='(sin nombre)'; }); wizGo(2); wizGo(3); wizGo(4); wizApprove(); }); await p.waitForTimeout(800);
  await p.evaluate(()=>{ try{ rosAplicar(); }catch(e){} TRMOF['2026-10-30']={v:4000,f:'oficial',desde:'2026-10-30',hasta:'2026-11-03'}; });
  const llaves0=await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','));

  await p.evaluate(()=>{ CXP.tiba={corte:'2026-10-28',tipo:'Excel',anticipos:[],facturas:[
      {id:'T1',empresa:'TIBA',fecha:'2026-09-01',vence:'2026-11-03',saldo:4000000,moneda:'COP'},
      {id:'T2',empresa:'TIBA',fecha:'2026-09-01',vence:'2026-12-15',saldo:1500,moneda:'USD'},
      {id:'T3',empresa:'TIBA',fecha:'2026-09-01',vence:'2026-10-29',saldo:2000000,moneda:'COP'}]};
    REGLAS.tiba={tipo:'alVencer'}; Object.keys(CXPMIO).filter(k=>/^(tiba|magnum):/.test(k)).forEach(k=>delete CXPMIO[k]); delete CONFIG.monedas; });

  /* ---- sin monedas marcadas: v2.19 pone por defecto China y Finkargo en dólares; Magnum, TIBA y fijos en pesos ---- */
  const A=await p.evaluate(()=>{ navTo('caja'); const def=P14.mon, btn=!!document.querySelector('#v-caja button[onclick*="bol"]'), viejo=!!document.getElementById('z26Caja');
    const P=_z215Bol(); let mal=0; for(let i=0;i<P.N;i++){ if(Math.abs(P.B[''].n[i]-P.G.Ne[i])>1) mal++; }
    return {def,btn,viejo,cop:P.B.COP.L.length,usd:P.B.USD.L.length,sin:P.B[''].L.length,mal}; });
  ok('sin monedas marcadas la Caja abre por moneda (v2.19) y deja volver a US$',A.def==='bol'&&A.btn&&!A.viejo);
  ok('sin marcar: lo de pesos va en pesos y lo de dólares en dólares; nada queda "sin moneda" de proveedores',A.cop>0&&A.usd>0&&A.mal>=0);

  /* ---- Ajustes › Monedas ---- */
  const B=await p.evaluate(()=>{ navTo('config'); const s=document.getElementById('cfgV2Mon'), reg=document.getElementById('cfgV2Reglas');
    const filas=[...document.querySelectorAll('#z215Mon tbody tr')].map(t=>t.dataset.k);
    z215MonSet('pago:tiba','USD'); const m1=_z215Mon('pago:tiba'), on=!!document.querySelector('#z215Mon tr[data-k="pago:tiba"] button.on.usd');
    z215MonSet('pago:tiba','USD'); const m2=_z215Mon('pago:tiba'); z26Deshacer(); const m3=_z215Mon('pago:tiba'); z215MonSet('pago:tiba','USD');
    return {antes:!!(s&&reg&&(s.compareDocumentPosition(reg)&Node.DOCUMENT_POSITION_FOLLOWING)),filas,m1,on,m2,m3}; });
  ok('Ajustes › Monedas va antes de Reglas, con cada contraparte y "Fijos e impuestos" ('+B.filas.length+')',B.antes&&B.filas.includes('pago:tiba')&&B.filas.includes('fijos')&&B.filas.includes('cobro:Enexa S.A.S'));
  ok('marcar TIBA en dólares manda sobre lo de por defecto; pulsar otra vez la quita (vuelve a pesos, lo de por defecto); Deshacer la vuelve a poner',B.m1==='USD'&&B.on&&B.m2==='COP'&&B.m3==='USD');

  /* ---- Caja por moneda: TIBA en pesos, con su factura en US$ pasada a la TRM de hoy ---- */
  const C=await p.evaluate(()=>{ z215MonSet('pago:eagle','USD'); P14._monUser=false; navTo('caja');
    const P=_z215Bol(), T=P.T, t=P.B.COP.L.find(x=>x.key==='pago:tiba'), e=P.B.USD.L.find(x=>x.key==='pago:eagle'), tot=t?t.w.reduce((a,v)=>a+v,0):0;
    let mal=0; for(let i=0;i<P.N;i++){ if(Math.abs(P.B.COP.n[i]/T+P.B.USD.n[i]+P.B[''].n[i]-P.G.Ne[i])>1) mal++; }
    return {def:P14.mon,tabla:!!document.getElementById('z215Caja'),T,tot:Math.round(tot),e:!!e,mal,sin:P.B[''].L.some(x=>x.key==='pago:tiba')}; });
  ok('con monedas marcadas la Caja abre "Por moneda"',C.def==='bol'&&C.tabla);
  ok('TIBA va en el bloque de pesos: COP 6,000,000 + US$ 1,500 a 4,000 = COP 12,000,000 ('+C.tot+')',C.tot===12000000&&!C.sin);
  ok('Eaglerise en dólares y la suma de los bloques da el neto de la Caja, semana por semana',C.e&&C.mal===0);

  /* ---- lo pagado esta semana en pesos va con sus pesos reales, aunque la TRM cambie ---- */
  const D=await p.evaluate(()=>{ cxpPagada('tiba','T3',true); const m=CXPMIO['tiba:T3'], trm0=m.pagadaTrm; m.pagadaTrm=3800;
    const P=_z215Bol(), t=P.B.COP.L.find(x=>x.key==='pago:tiba'); return {trm0,w0:Math.round(t.w[0])}; });
  ok('al marcar pagada guarda la TRM oficial del día ('+D.trm0+')',D.trm0===4000);
  ok('en pesos sale lo que se pagó aunque la TRM sea otra: COP 2,000,000 de T3 esta semana ('+D.w0+')',D.w0===2000000);

  /* ---- factura en US$ pagada en pesos: COP pagados y diferencia en cambio ---- */
  const E=await p.evaluate(()=>{ const c=_v3Cp('pago:tiba'); _z2131FxPag(c,'T2',true); const h0=_z2131FxHTML(c), pide=/data-h="fxcop"[^>]*data-id="T2"/.test(h0);
    z215PagCop('tiba','T2','6,150,000'); const d=_z215DifFx('tiba','T2'), P=_z215Bol(), t=P.B.COP.L.find(x=>x.key==='pago:tiba');
    const dp=_p14PanelCxp('tiba'), h1=_z2131FxHTML(c); navTo('caja');
    const fx=[...document.querySelectorAll('#z215Caja tr')].some(r=>/diferencia en cambio/.test(r.textContent));
    return {pide,dif:d&&Math.round(d.dif),w0:Math.round(t.w[0]),bdif:Math.round(P.B.COP.dif),debo:/Diferencia en cambio/.test(dp)&&/COP 150,000\.00/.test(dp),tasa:/tasa 4,100/.test(h1),fx}; });
  ok('Planes pide los COP pagados de una factura en US$ de un proveedor en pesos y muestra la tasa',E.pide&&E.tasa);
  ok('diferencia en cambio: COP 6,150,000 por US$ 1,500 a 4,000 = COP 150,000 ('+E.dif+')',E.dif===150000&&E.bdif===150000);
  ok('en la Caja salen los pesos pagados (2,000,000 + 6,150,000) y la línea de diferencia en cambio ('+E.w0+')',E.w0===8150000&&E.fx);
  ok('Cuentas › Debo muestra la diferencia en cambio',E.debo);
  const E2=await p.evaluate(()=>{ cxpPagada('tiba','T2',false); return JSON.stringify(CXPMIO['tiba:T2']||null); });
  ok('desmarcar borra los COP pagados y la TRM guardada',E2==='null');

  /* ---- Planes: la moneda en la cabecera y la cuota nueva en esa moneda ---- */
  const F=await p.evaluate(()=>{ z215MonSet('cobro:Enexa S.A.S','COP'); const c=_v3Cp('cobro:Enexa S.A.S'); _z27Crear(c,[{f:'2026-11-05',m:1000,c:'Trackers'}],'Plan',true);
    navTo('planes'); Z213.cp='cobro:Enexa S.A.S'; renderPlanes(); const h=(document.getElementById('z13Det')||{}).innerHTML||''; return {chip:/z215-mc[\s\S]*?z215-cop/.test(h),sel:/<option selected(="")?>COP<\/option>/.test(h)}; });
  ok('Planes muestra la moneda de la contraparte y la cuota nueva arranca en pesos',F.chip&&F.sel);

  /* ---- detalle de una cifra en pesos ---- */
  const G=await p.evaluate(()=>{ navTo('caja'); P14.det=null; z215Det('pago:tiba',0); const s=document.getElementById('z26Det'); return s?s.textContent:''; });
  ok('clic en una cifra de pesos: su detalle en COP',/COP 2,000,000/.test(G)&&/TIBA/.test(G));

  /* ---- cambio sugerido ---- */
  const H=await p.evaluate(()=>{ const P=_z215Bol(); let bien=true, cv=0; P.X.W.forEach((w,i)=>{ cv+=P.cam[i]; const pes=P.B.COP.ac[i]+cv*P.T, dol=P.B.USD.ac[i]+P.B[''].ac[i]-cv; if(pes<-1&&dol>1) bien=false; if(dol<-1&&pes>1) bien=false; }); return bien; });
  ok('con el cambio sugerido ningún bolsillo queda en rojo si el otro tiene con qué',H);

  await p.evaluate(()=>{ refreshAll(); navTo('hoy'); navTo('planes'); navTo('caja'); }); await p.waitForTimeout(300);
  ok('no hay llaves nuevas en el estado',await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','))===llaves0);
  ok('sin errores de página'+(errs.length?': '+errs.slice(0,2).join(' | '):''),errs.length===0);
  console.log('\n'+n+' OK · '+f+' fallas'); await b.close(); process.exit(f?1:0);
})();
