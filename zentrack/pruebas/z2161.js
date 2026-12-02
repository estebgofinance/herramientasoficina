/* v2.16.1 · Actualización preparada: paso "pagoPlan" (registra el pago de una cuota del acuerdo vigente: Eaglerise del 19-nov).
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
    if(u.startsWith('http'))return r.fulfill({body:'',contentType:'text/javascript'});return r.continue();});
  await p.goto('file://'+__dirname+'/ASM4.html'); await p.waitForTimeout(400);
  ok('versión v2.22 arriba',await p.evaluate(()=>document.getElementById('verTag').textContent.trim()==='v2.22'));
  await p.evaluate(s=>{applyState(JSON.parse(s));refreshAll();},fs.readFileSync(__dirname+'/RESP.json','utf8'));
  await p.evaluate(()=>navTo('config')); await p.waitForTimeout(100);
  await p.setInputFiles('#pkFile','DATOS.json'); await p.waitForFunction(()=>PKPREV&&PKPREV.res,null,{timeout:10000}); await p.evaluate(()=>pkAplicar());
  await p.setInputFiles('#v2File',['DET23.xlsx','OR23.xlsx']);
  await p.waitForFunction(()=>WIZ&&WIZ.loaded,null,{timeout:30000});
  await p.evaluate(()=>{ WIZ.work.forEach(w=>{ if(!(''+w.proj).trim()) w.proj='(sin nombre)'; }); wizGo(2); wizGo(3); wizGo(4); wizApprove(); }); await p.waitForTimeout(800);
  await p.evaluate(()=>{ try{ rosAplicar(); }catch(e){} TRMOF['2026-10-30']={v:4000,f:'oficial',desde:'2026-10-30',hasta:'2026-11-03'}; });
  const llaves0=await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','));
  const A=await p.evaluate(()=>{ _pk24PlanAplicar({cp:'pago:eagle',nombre:'Plan prueba',fecha:'2026-10-30',origen:'Acordado',ref:'t2161',activar:true,lineas:[{fecha:'2026-11-05',monto:1000,dest:'china'},{fecha:'2026-11-12',monto:500,dest:'china'}]});
    const c=_v3Cp('pago:eagle'), paso={tipo:'pagoPlan',nombre:'Eaglerise: pago',cp:'pago:eagle',f:'2026-11-05',m:1000,fecha:'2026-10-30',medio:'banco',ref:'prueba'};
    const r=_ztpPagoPlan(paso), x=_z27Vista(_v3Cp('pago:eagle')).L.find(y=>y.l.f==='2026-11-05'), reg=(PLANES.reg||{})[x.l.id]||[];
    const p2={tipo:'pagoPlan',nombre:'otra vez',cp:'pago:eagle',f:'2026-11-05',m:1000,fecha:'2026-10-30'}, r2=_ztpPagoPlan(p2);
    const p3={tipo:'pagoPlan',nombre:'mal',cp:'pago:eagle',f:'2026-11-06',m:1000,fecha:'2026-10-30'}, r3=_ztpPagoPlan(p3);
    const X=p14Calc('pago'), ya=X.R.china.it[0].some(t=>/^Ya salió/.test(t.txt||''));
    return {r,pend:x.e.pend,reg:reg.length===1&&reg[0].f==='2026-10-30'&&reg[0].m===1000&&reg[0].medio==='banco',r2,n2:p2.nombre,r3,n3:p3.nombre,ya}; });
  ok('registra el pago de la cuota con su fecha y medio, y queda pagada',A.r&&A.pend<=0.5&&A.reg);
  ok('lo pagado esta semana sale en la Caja como "Ya salió"',A.ya);
  ok('repetirlo no paga dos veces y lo dice ('+A.n2+')',A.r2===false&&/ya estaba pagada/.test(A.n2));
  ok('si no encuentra la cuota no hace nada y lo dice ('+A.n3+')',A.r3===false&&/no encontré la cuota/.test(A.n3));
  const B=await p.evaluate(async()=>{ window.ZT_PENDIENTE=[{id:'prueba-2161',titulo:'Prueba v2.16.1',resumen:'Pago y plan.',pasos:[
      {tipo:'pagoPlan',nombre:'Pago de la cuota del 12-nov',cp:'pago:eagle',f:'2026-11-12',m:500,fecha:'2026-10-30'},
      {tipo:'json',nombre:'Plan de Nexus',obj:{tipo:'zentrack-datos',version:1,datos:{PLANES_V:[{cp:'pago:nexus',nombre:'Plan prueba Nexus',fecha:'2026-10-30',origen:'Acordado',ref:'t2161n',activar:true,lineas:[{fecha:'2026-11-02',monto:700,dest:'china'}]}]}}}]}];
    const h=await ztPendiente(); const e=_z27Vista(_v3Cp('pago:eagle')).L.find(y=>y.l.f==='2026-11-12'), nx=_v3Cp('pago:nexus');
    const h2=await ztPendiente(); const reg=CONFIG.cambios['pendiente:prueba-2161'];
    return {h:h&&h.length,pag:e&&e.e.pend<=0.5,nx:_v3Lin(nx,nx.act).some(l=>l.f==='2026-11-02'&&Math.abs(l.m-700)<0.01),h2,pasos:reg&&reg.pasos.length}; });
  ok('el paquete con "pagoPlan" y un plan nuevo se aplica una vez y queda anotado con sus 2 pasos',B.h===2&&B.pag&&B.nx&&B.h2===null&&B.pasos===2);
  ok('no hay llaves nuevas en el estado',await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','))===llaves0);
  ok('sin errores de página'+(errs.length?': '+errs.slice(0,2).join(' | '):''),errs.length===0);
  console.log('\n'+n+' OK · '+f+' fallas'); await b.close(); process.exit(f?1:0);
})();
