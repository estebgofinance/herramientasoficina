/* v2.14.4 · Plan de pagos de Magnum y TIBA por semana (Cuentas › Debo y Planes), con lo pagado esta semana aunque la factura
   ya no venga en el estado de cuenta. Hoy fijado en 30-oct-2026 (semana del 26-oct), TRM oficial 4,000. Usa RESP.json, DATOS.json,
   DET23.xlsx y OR23.xlsx (fuera del repo). Cifras inventadas. */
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
  ok('versión v2.24 arriba',await p.evaluate(()=>document.getElementById('verTag').textContent.trim()==='v2.24'));
  await p.evaluate(s=>{applyState(JSON.parse(s));refreshAll();},fs.readFileSync(__dirname+'/RESP.json','utf8'));
  await p.evaluate(()=>navTo('config')); await p.waitForTimeout(100);
  await p.setInputFiles('#pkFile','DATOS.json'); await p.waitForFunction(()=>PKPREV&&PKPREV.res,null,{timeout:10000}); await p.evaluate(()=>pkAplicar());
  await p.setInputFiles('#v2File',['DET23.xlsx','OR23.xlsx']);
  await p.waitForFunction(()=>WIZ&&WIZ.loaded,null,{timeout:30000});
  await p.evaluate(()=>{ WIZ.work.forEach(w=>{ if(!(''+w.proj).trim()) w.proj='(sin nombre)'; }); wizGo(2); wizGo(3); wizGo(4); wizApprove(); }); await p.waitForTimeout(800);

  await p.evaluate(()=>{ try{ rosAplicar(); }catch(e){} TRMOF['2026-10-30']={v:4000,f:'oficial',desde:'2026-10-30',hasta:'2026-11-03'}; });
  const llaves0=await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','));

  /* TIBA inventada: T1 en pesos para la semana del 2-nov, T2 y T3 en dólares, T4 fuera de la Caja; T9 pagada esta semana y ya no viene */
  await p.evaluate(()=>{ CXP.tiba={corte:'2026-10-28',tipo:'Excel',anticipos:[],facturas:[
      {id:'T1',empresa:'TIBA',fecha:'2026-09-01',vence:'2026-11-03',saldo:4000000,moneda:'COP'},
      {id:'T5',empresa:'TIBA',fecha:'2026-09-01',vence:'2026-11-04',saldo:2000000,moneda:'COP'},
      {id:'T2',empresa:'TIBA',fecha:'2026-09-01',vence:'2026-12-15',saldo:1500,moneda:'USD'},
      {id:'T4',empresa:'TIBA',fecha:'2026-09-01',vence:'2026-12-20',saldo:700,moneda:'USD'}]};
    REGLAS.tiba={tipo:'alVencer'}; Object.keys(CXPMIO).filter(k=>/^(tiba|magnum):/.test(k)).forEach(k=>delete CXPMIO[k]);
    CXPMIO['tiba:T9']={planFecha:'2026-10-26',pagada:true,pagadaF:'2026-10-28',pagadaM:900,pagadaMon:'USD'};
    CXPMIO['tiba:T4']={fuera:true}; CXPMIO['tiba:T5']={planFecha:'2026-11-04'}; });
  const A=await p.evaluate(()=>{ const P=_z2144Plan('tiba'), f=P.filas.map(x=>[x.k,x.t,x.ids.join(','),Math.round(x.cop),Math.round(x.usd*100)/100,Math.round(x.eq*100)/100].join('|'));
    const h=_p14PanelCxp('tiba'); return {f,tot:[Math.round(P.tot.cop),P.tot.usd,Math.round(P.tot.eq*100)/100],plan:h.indexOf('Plan de pagos por semana')>=0&&h.indexOf('Plan de pagos por semana')<h.indexOf('Cómo le pagas'),viejo:/no salen en la Caja/.test(h)}; });
  ok('Debo › TIBA: "Plan de pagos por semana" arriba de "Cómo le pagas"',A.plan&&!A.viejo);
  ok('primero lo pagado esta semana, aunque la factura ya no venga ('+A.f[0]+')',A.f[0]==='pag|Esta semana · ya pagado|T9 (28-oct)|0|900|900');
  ok('luego cada semana con sus facturas y el total en pesos: T1 y T5 en la del 2-nov = COP 6,000,000 ≈ US$ 1,500 ('+A.f[1]+')',A.f[1]==='sem|Semana del 2-nov|T1,T5|6000000|0|1500');
  ok('las de dólares en su semana y la que está fuera de la Caja aparte ('+A.f.slice(2).join(' / ')+')',A.f[2]==='sem|Semana del 14-dic|T2|0|1500|1500'&&A.f[3]==='fuera|Fuera de la Caja (la sigues debiendo)|T4|0|700|700'&&A.f.length===4);
  ok('"Le debes" suma todo lo que falta, sin lo pagado ('+A.tot.join(' · ')+')',A.tot[0]===6000000&&A.tot[1]===2200&&A.tot[2]===3700);

  /* Planes › TIBA factura por factura */
  const B=await p.evaluate(()=>{ const c=_v3Cp('pago:tiba'), X=_z2131Fx(c), t9=X.find(x=>x.id==='T9'), h=_z2131FxHTML(c);
    const d=document.createElement('div'); d.innerHTML=h; const wk=[...d.querySelectorAll('tr.wk')].map(r=>r.textContent.replace(/\s+/g,' ').trim());
    return {t9:t9&&[t9.pag,t9.ido,t9.iso,t9.usd].join('|'),wk,fila:!!d.querySelector('tr[data-id="T9"] [data-h="fxp"][data-on="0"]'),nota:/ya no viene en el estado de cuenta/.test(h),kp:/Pagado esta semana/.test(h)}; });
  ok('Planes: la pagada esta semana que ya no viene sale con la fecha del pago y "Desmarcar" ('+B.t9+')',B.t9==='true|true|2026-10-28|900'&&B.fila&&B.nota&&B.kp);
  ok('Planes: cada semana dice su total en pesos ('+B.wk.join(' / ')+')',/^Esta semana · ya pagado.*US\$ 900/.test(B.wk[0])&&/^Semana del 2-nov.*COP 6,000,000/.test(B.wk[1])&&B.wk.length===3);

  /* Desmarcar y Deshacer una que ya no viene: vuelve con su fecha y monto */
  const C=await p.evaluate(()=>{ const c=_v3Cp('pago:tiba'), y0=p14Calc('pago').R.tiba.v[0]; _z2131FxPag(c,'T9',false);
    const sin=!CXPMIO['tiba:T9']||!CXPMIO['tiba:T9'].pagada, y1=p14Calc('pago').R.tiba.v[0]; z26Deshacer(); const m=CXPMIO['tiba:T9']||{}, y2=p14Calc('pago').R.tiba.v[0];
    return {sin,baja:Math.round(y0-y1),m,igual:Math.abs(y2-y0)<0.01}; });
  ok('Desmarcar la saca de "Ya salió" ('+C.baja+') y Deshacer la trae con su fecha y monto',C.sin&&C.baja===900&&C.m.pagadaF==='2026-10-28'&&C.m.pagadaM===900&&C.igual);
  const E=await p.evaluate(()=>{ cxpPagada('tiba','T2',true); cxpPagada('tiba','T2',false); return 'tiba:T2' in CXPMIO; });
  ok('marcar y desmarcar no deja una marca vacía',E===false);

  await p.evaluate(()=>{ refreshAll(); navTo('clientes'); navTo('planes'); }); await p.waitForTimeout(300);
  ok('no hay llaves nuevas en el estado',await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','))===llaves0);
  ok('sin errores de página'+(errs.length?': '+errs.slice(0,2).join(' | '):''),errs.length===0);
  console.log('\n'+n+' OK · '+f+' fallas'); await b.close(); process.exit(f?1:0);
})();
