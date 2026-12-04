/* v2.19.1 · Necesidad de efectivo: solo lo que falta. Lo ya pagado esta semana (un giro registrado en el plan), lo ya recibido
   de otros clientes y lo que el cliente ya giró no aparecen ni se descuentan. La Caja sigue mostrando "Ya salió".
   Esteban (25-nov-2026): "¿por qué tengo [un pago] que no puedo mover ahí? La idea es que NO APAREZCA en la necesidad de efectivo".
   Hoy fijado en 30-oct-2026, TRM oficial 4,000. Usa RESP.json, DATOS.json, DET23.xlsx y OR23.xlsx (fuera del repo). Cifras inventadas. */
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
  ok('versión v2.25 arriba',await p.evaluate(()=>document.getElementById('verTag').textContent.trim()==='v2.25'));
  await p.evaluate(s=>{applyState(JSON.parse(s));refreshAll();},fs.readFileSync(__dirname+'/RESP.json','utf8'));
  await p.evaluate(()=>navTo('config')); await p.waitForTimeout(100);
  await p.setInputFiles('#pkFile','DATOS.json'); await p.waitForFunction(()=>PKPREV&&PKPREV.res,null,{timeout:10000}); await p.evaluate(()=>pkAplicar());
  await p.setInputFiles('#v2File',['DET23.xlsx','OR23.xlsx']);
  await p.waitForFunction(()=>WIZ&&WIZ.loaded,null,{timeout:30000});
  await p.evaluate(()=>{ WIZ.work.forEach(w=>{ if(!(''+w.proj).trim()) w.proj='(sin nombre)'; }); wizGo(2); wizGo(3); wizGo(4); wizApprove(); }); await p.waitForTimeout(800);
  await p.evaluate(()=>{ try{ rosAplicar(); }catch(e){} TRMOF['2026-10-30']={v:4000,f:'oficial',desde:'2026-10-30',hasta:'2026-11-03'}; CONFIG.monedas={}; });
  const llaves0=await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','));


  /* un plan a Eaglerise con un giro de 150,000 esta semana; la necesidad antes de pagarlo */
  await p.evaluate(()=>{ const c=_v3Cp('pago:eagle'), pe=_v3PlanDe(c);
    pe.versiones=pe.versiones||[]; pe.versiones.push({id:'zp',nombre:'Prueba',fecha:'2026-10-20',origen:'Acordado',estado:'activo',lineas:[{id:'zp-0',sem:'2026-10-26',fecha:'2026-10-27',monto:150000,dest:'china'}]});
    pe.activa='zp'; pe.enCaja=true; ZA.cache=null; navTo('hoy'); neV2Abrir('Solenium',0); }); await p.waitForTimeout(300);
  const X0=await p.evaluate(()=>{ const X=_ne3Calc(); return {U:X.tot.USD,C:X.tot.COP,nU:X.nU,nC:X.nC}; });
  await p.evaluate(()=>neV2Cerrar());

  /* se pagan 100,000 el miércoles; además entra plata de otro cliente y Solenium gira esta semana */
  const A=await p.evaluate(()=>{ z27Pagar('pago:eagle','zp-0',{m:100000,f:'2026-10-28',medio:'banco'}); ZA.cache=null;
    const otro=_ecClientes().find(n=>!esInterno(n));
    ECA.push({id:'zp-a1',cliente:otro,fecha:'2026-10-27',usd:3000,nota:'prueba 2191'}); ECA.push({id:'zp-a2',cliente:'Solenium',fecha:'2026-10-28',usd:20000,nota:'prueba 2191'}); ZA.cache=null;
    const X=p14Calc('pago'), ya=X.R.china.it[0].filter(x=>/^Ya salió · Eaglerise · 28-oct/.test(x.txt)).length;
    return {otro,reg:((PLANES.reg||{})['zp-0']||[]).map(x=>+x.m).join(','),ya}; });
  ok('el giro queda registrado y la Caja lo muestra como "Ya salió" ('+A.reg+')',A.reg==='100000'&&A.ya===1);
  await p.evaluate(()=>{ neV2Abrir('Solenium',0); }); await p.waitForTimeout(300);
  const B=await p.evaluate(()=>{ const X=_ne3Calc(), txt=document.getElementById('neV2').textContent, pag=[], rec=ZNE.D.ext.filter(x=>/^Ya entró/.test(x.txt)||x.rec).length;
    ZNE.D.G.forEach(g=>g.items.forEach(x=>{ if(x.pag) pag.push(x.txt); }));
    return {pag:pag.length,rec,eag:/Eaglerise · 28-oct/.test(txt),ya:/ya girado/.test(txt),otro:/prueba 2191/.test(txt),U:X.tot.USD,yaU:X.ya.USD,nU:X.nU,nC:X.nC,
      china:(ZNE.D.G.find(g=>g.k==='china')||{items:[]}).items.map(x=>x.txt+' '+x.usd)}; });
  ok('lo ya pagado no aparece en la necesidad (ni el giro de 100,000)',B.pag===0&&!B.eag);
  ok('de ese giro solo queda lo que falta (50,000): los pagos bajan 100,000 ('+Math.round(B.U-X0.U)+')',Math.abs(B.U-X0.U+100000)<0.01&&B.china.some(t=>/Eaglerise/.test(t)&&/ 50000$/.test(t)));
  ok('lo ya recibido de otro cliente y lo ya girado por Solenium no aparecen ni se descuentan',B.rec===0&&!B.otro&&!B.ya&&B.yaU===0);
  ok('la cifra a pedir baja justo lo pagado, sin descontar lo que ya entró ('+Math.round((B.nU-X0.nU)+(B.nC-X0.nC)/4000)+')',Math.abs((B.nU-X0.nU)+(B.nC-X0.nC)/4000+100000)<1);
  const H=await p.evaluate(()=>{ const ne=neV2Hoja(), h=_ecPdfHTML('Solenium',ne); return {eag:/Eaglerise · 28-oct/.test(h),ya:/ya girado/.test(h),china:ne.X.rub.china?ne.X.rub.china.v:0,scr:_ne3Calc().rub.china.v}; });
  ok('la hoja del PDF trae lo mismo, sin lo ya pagado ni lo ya girado',!H.eag&&!H.ya&&Math.abs(H.china-H.scr)<0.01);
  ok('el registro del pago no cambia',await p.evaluate(()=>((PLANES.reg||{})['zp-0']||[]).map(x=>+x.m).join(','))==='100000');
  ok('sin errores de página'+(errs.length?': '+errs.slice(0,2).join(' | '):''),errs.length===0);
  console.log('\n'+n+' OK · '+f+' fallas'); await b.close(); process.exit(f?1:0);
})();
