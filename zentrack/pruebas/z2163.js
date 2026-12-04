/* v2.16.3 · Actualización preparada: paso "ajustePlan" (acuerdo de cobro al día con lo que llegó: quitar, cambiar monto/fecha/concepto,
   agregar y registrar el abono si no está). Caso real: Solenium del 19-nov. Hoy fijado en 30-oct-2026, TRM oficial 4,000. Usa RESP.json, DATOS.json,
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
    if(u.startsWith('http'))return r.fulfill({body:'',contentType:'text/javascript'});return r.continue();});
  await p.goto('file://'+__dirname+'/ASM4.html'); await p.waitForTimeout(400);
  ok('versión v2.25 arriba',await p.evaluate(()=>document.getElementById('verTag').textContent.trim()==='v2.25'));
  await p.evaluate(s=>{applyState(JSON.parse(s));refreshAll();},fs.readFileSync(__dirname+'/RESP.json','utf8'));
  await p.evaluate(()=>navTo('config')); await p.waitForTimeout(100);
  await p.setInputFiles('#pkFile','DATOS.json'); await p.waitForFunction(()=>PKPREV&&PKPREV.res,null,{timeout:10000}); await p.evaluate(()=>pkAplicar());
  await p.setInputFiles('#v2File',['DET23.xlsx','OR23.xlsx']);
  await p.waitForFunction(()=>WIZ&&WIZ.loaded,null,{timeout:30000});
  await p.evaluate(()=>{ WIZ.work.forEach(w=>{ if(!(''+w.proj).trim()) w.proj='(sin nombre)'; }); wizGo(2); wizGo(3); wizGo(4); wizApprove(); }); await p.waitForTimeout(800);
  await p.evaluate(()=>{ try{ rosAplicar(); }catch(e){} TRMOF['2026-10-30']={v:4000,f:'oficial',desde:'2026-10-30',hasta:'2026-11-03'}; });
  const llaves0=await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','));
  const CP='cobro:Enexa S.A.S';
  const A=await p.evaluate(CP=>{ let c=_v3Cp(CP); _z27Crear(c,[{f:'2026-10-20',m:300,c:'En espera'},{f:'2026-10-27',m:500,c:'Trackers'},{f:'2026-10-27',m:900,c:'Shelters'},{f:'2026-11-03',m:1000,c:'Shelters'}],'Plan prueba',true);
    _ztpCuotas({tipo:'cuotas',nombre:'x',cp:CP,lineas:[{f:'2026-10-27',dest:'Magnum y TIBA',cop:4000000}]});
    const paso={tipo:'ajustePlan',nombre:'Ajuste',cp:CP,quitar:[{f:'2026-10-20',dest:'En espera',m:300}],
      cambiar:[{f:'2026-10-27',dest:'Shelters',m:900,nuevo:{m:500}},{f:'2026-10-27',dest:'Magnum y TIBA',cop:4000000,nuevo:{f:'2026-11-03',dest:'Magnum y TIBA · de la semana pasada'}}],
      agregar:[{f:'2026-11-03',dest:'Shelters · de la semana pasada',m:400}],abono:{fecha:'2026-10-28',usd:1000,desde:'2026-10-26',hasta:'2026-10-30',nota:'prueba'}};
    const r=_ztpAjustePlan(paso); c=_v3Cp(CP);
    const V=_z27Vista(c).L.map(x=>x.l.f+' '+x.l.c+' '+(x.l.cop||Math.round(x.l.m))+' '+(x.e.pend<=0.5?'cobrada':'pend')).sort();
    const eca=(ECA||[]).filter(a=>a.cliente===c.n&&a.fecha==='2026-10-28'&&Math.abs(a.usd-1000)<0.01).length;
    const log=((_v2Plan(CP)||{}).log||[]).map(e=>e.k).join(',');
    const p2=JSON.parse(JSON.stringify(paso)); p2.nombre='otra vez'; const r2=_ztpAjustePlan(p2), eca2=(ECA||[]).filter(a=>a.cliente===c.n&&a.fecha==='2026-10-28').length, V2=_z27Vista(_v3Cp(CP)).L.length;
    return {r,V,eca,log,r2,n2:p2.nombre,eca2,V2}; },CP);
  ok('quita "En espera", deja Shelters en 500 y pasa Magnum y TIBA (en pesos) a la semana siguiente con su concepto nuevo ('+A.V.join(' / ')+')',
    A.r&&A.V.join('|')==='2026-10-27 Shelters 500 cobrada|2026-10-27 Trackers 500 cobrada|2026-11-03 Magnum y TIBA · de la semana pasada 4000000 pend|2026-11-03 Shelters 1000 pend|2026-11-03 Shelters · de la semana pasada 400 pend');
  ok('registra el abono de US$ 1,000 y con él quedan cobradas las cuotas de esa semana',A.eca===1);
  ok('cada cambio deja su nota en el historial ('+A.log+')',/del/.test(A.log)&&/m/.test(A.log)&&/f/.test(A.log)&&/add/.test(A.log));
  ok('repetirlo no registra otro abono ni duplica cuotas ('+A.n2+')',A.eca2===1&&A.V2===5&&/ya estaba registrado/.test(A.n2));
  const B=await p.evaluate(async()=>{ window.ZT_PENDIENTE=[{id:'prueba-2163',titulo:'Prueba v2.16.3',resumen:'Ajuste.',pasos:[{tipo:'ajustePlan',nombre:'Nada que cambiar',cp:'cobro:Enexa S.A.S',quitar:[{f:'2026-01-01',dest:'x',m:1}]}]}];
    const h=await ztPendiente(); const h2=await ztPendiente(); return {h:h&&h.length,h2,anot:!!(CONFIG.cambios||{})['pendiente:prueba-2163']}; });
  ok('el paquete con "ajustePlan" se aplica una vez y queda anotado',B.h===1&&B.h2===null&&B.anot);
  ok('no hay llaves nuevas en el estado',await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','))===llaves0);
  ok('sin errores de página'+(errs.length?': '+errs.slice(0,2).join(' | '):''),errs.length===0);
  console.log('\n'+n+' OK · '+f+' fallas'); await b.close(); process.exit(f?1:0);
})();
