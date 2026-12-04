/* v2.14.5 · Actualización preparada: el paso "cuotas" con "quitar" cambia cuotas del acuerdo vigente (proyección nueva de los
   shelters de Enexa). Hoy fijado en 30-oct-2026, TRM oficial 4,000. Usa RESP.json, DATOS.json, DET23.xlsx y OR23.xlsx (fuera del repo). Cifras inventadas. */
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
  ok('versión v2.24 arriba',await p.evaluate(()=>document.getElementById('verTag').textContent.trim()==='v2.24'));
  await p.evaluate(s=>{applyState(JSON.parse(s));refreshAll();},fs.readFileSync(__dirname+'/RESP.json','utf8'));
  await p.evaluate(()=>navTo('config')); await p.waitForTimeout(100);
  await p.setInputFiles('#pkFile','DATOS.json'); await p.waitForFunction(()=>PKPREV&&PKPREV.res,null,{timeout:10000}); await p.evaluate(()=>pkAplicar());
  await p.setInputFiles('#v2File',['DET23.xlsx','OR23.xlsx']);
  await p.waitForFunction(()=>WIZ&&WIZ.loaded,null,{timeout:30000});
  await p.evaluate(()=>{ WIZ.work.forEach(w=>{ if(!(''+w.proj).trim()) w.proj='(sin nombre)'; }); wizGo(2); wizGo(3); wizGo(4); wizApprove(); }); await p.waitForTimeout(800);
  await p.evaluate(()=>{ try{ rosAplicar(); }catch(e){} TRMOF['2026-10-30']={v:4000,f:'oficial',desde:'2026-10-30',hasta:'2026-11-03'}; });
  const llaves0=await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','));
  const CP='cobro:Enexa S.A.S';
  /* acuerdo con cuotas viejas: dos en pesos sin cobrar, una ya cobrada y una que se cambió a mano */
  const A=await p.evaluate(CP=>{ let c=_v3Cp(CP); _z27Crear(c,[{f:'2026-11-05',m:1000,c:'Trackers'}],'Plan trackers',true); c=_v3Cp(CP);
    _ztpCuotas({tipo:'cuotas',nombre:'viejas',cp:CP,lineas:[{f:'2026-11-27',dest:'Shelters · 80 %',cop:8000000},{f:'2026-12-27',dest:'China · 40 %',cop:2000000},
      {f:'2026-10-29',dest:'Cobrada · 10 %',cop:400000},{f:'2027-01-27',dest:'A mano · 5 %',cop:100000}]});
    z27Cobrar(CP,{m:100,f:'2026-10-30',nota:''});
    c=_v3Cp(CP); return {n:_v3Lin(c,c.act).length,cob:_z27Vista(c).L.find(x=>x.l.c==='Cobrada · 10 %').e.pend}; },CP);
  ok('acuerdo de prueba con 5 cuotas y la del 29-oct cobrada (falta '+Math.round(A.cob)+')',A.n===5&&A.cob<=0.5);
  const B=await p.evaluate(CP=>{ const paso={tipo:'cuotas',nombre:'Enexa: shelters con la proyección nueva',cp:CP,
      quitar:[{dest:'Shelters · 80 %',cop:8000000},{dest:'China · 40 %',cop:2000000},{dest:'Cobrada · 10 %',cop:400000},{dest:'A mano · 5 %',cop:999}],
      lineas:[{f:'2026-11-20',dest:'Shelters · 60 %',cop:6000000},{f:'2026-12-15',dest:'China · 30 %',cop:1500000}]};
    const r=_ztpCuotas(paso), c=_v3Cp(CP), L=_v3Lin(c,c.act).map(l=>l.f+' '+l.c+' '+(l.cop||'')).sort(), log=(_v2Plan(CP).log||[]).filter(e=>e.k==='del').map(e=>e.n);
    const r2=_ztpCuotas(JSON.parse(JSON.stringify(Object.assign({},paso,{nombre:'otra vez'})))), n2=_v3Lin(_v3Cp(CP),c.act).length;
    return {r,L,log,nom:paso.nombre,r2,n2}; },CP);
  ok('quita las 2 cuotas viejas sin cobrar y deja la nota "quitada" ('+B.log.join(', ')+')',B.r&&B.log.length===2&&B.log.includes('Shelters · 80 %')&&B.log.includes('China · 40 %'));
  ok('agrega las nuevas en pesos ('+B.L.join(' / ')+')',B.L.length===5&&B.L.includes('2026-11-20 Shelters · 60 % 6000000')&&B.L.includes('2026-12-15 China · 30 % 1500000'));
  ok('la cobrada no se quita y el paso lo dice ('+B.nom+')',B.L.includes('2026-10-29 Cobrada · 10 % 400000')&&/no se quitó porque ya tiene cobros: Cobrada · 10 %/.test(B.nom));
  ok('la que cambiaste a mano (otro monto) no se toca',B.L.includes('2027-01-27 A mano · 5 % 100000'));
  ok('repetir el paso no cambia nada',B.r2===false&&B.n2===5);
  ok('no hay llaves nuevas en el estado',await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','))===llaves0);
  ok('sin errores de página'+(errs.length?': '+errs.slice(0,2).join(' | '):''),errs.length===0);
  console.log('\n'+n+' OK · '+f+' fallas'); await b.close(); process.exit(f?1:0);
})();
