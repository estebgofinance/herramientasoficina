/* v2.20 · Una cuota comprometida con parte en pesos y parte en dólares (mismo "grp"): lo que entra del cliente va primero ahí,
   cada abono a su moneda primero; Planes la muestra en una sola fila con los dos montos; fecha, Correr y Quitar mueven las dos partes;
   el paso "compromiso" de la actualización preparada la arma y no se repite.
   Esteban (1-dic-2026): "pega las dos cuentas (la de dólares y pesos) y vuélvela una sola cuota comprometida".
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
  ok('versión v2.22 arriba',await p.evaluate(()=>document.getElementById('verTag').textContent.trim()==='v2.22'));
  await p.evaluate(s=>{applyState(JSON.parse(s));refreshAll();},fs.readFileSync(__dirname+'/RESP.json','utf8'));
  await p.evaluate(()=>navTo('config')); await p.waitForTimeout(100);
  await p.setInputFiles('#pkFile','DATOS.json'); await p.waitForFunction(()=>PKPREV&&PKPREV.res,null,{timeout:10000}); await p.evaluate(()=>pkAplicar());
  await p.setInputFiles('#v2File',['DET23.xlsx','OR23.xlsx']);
  await p.waitForFunction(()=>WIZ&&WIZ.loaded,null,{timeout:30000});
  await p.evaluate(()=>{ WIZ.work.forEach(w=>{ if(!(''+w.proj).trim()) w.proj='(sin nombre)'; }); wizGo(2); wizGo(3); wizGo(4); wizApprove(); }); await p.waitForTimeout(800);
  await p.evaluate(()=>{ try{ rosAplicar(); }catch(e){} TRMOF['2026-10-30']={v:4000,f:'oficial',desde:'2026-10-30',hasta:'2026-11-03'}; CONFIG.monedas={}; });
  const llaves0=await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','));


  /* un acuerdo de prueba: parte en dólares 5,000 + túnel 2,000 (misma fecha) + trackers 3,000; cuenta abonos desde el 31-oct */
  const A=await p.evaluate(()=>{ const c=_v3Cp('cobro:Solenium'), pe=_v3PlanDe(c);
    pe.versiones=pe.versiones||[]; pe.versiones.forEach(v=>{ if(v.estado==='activo') v.estado='reemplazado'; });
    pe.versiones.push({id:'zg',nombre:'Prueba',fecha:'2026-10-28',origen:'Acordado',estado:'activo',desde:'2026-10-31',lineas:[
      {id:'zg-1',sem:'2026-10-26',fecha:'2026-10-28',monto:5000,dest:'Vencido comprometido'},{id:'zg-2',sem:'2026-10-26',fecha:'2026-10-28',monto:2000,dest:'Túnel del viento'},
      {id:'zg-3',sem:'2026-11-02',fecha:'2026-11-05',monto:3000,dest:'Trackers'}]});
    pe.activa='zg'; pe.enCaja=true; ZA.cache=null;
    const paso={tipo:'compromiso',nombre:'prueba',cp:'cobro:Solenium',f:'2026-10-28',dest:'Vencido comprometido',cop:8000000,grp:'g1'};
    const r1=_ztpCompromiso(paso), r2=_ztpCompromiso(paso); ZA.cache=null;
    const L=_v3Lin(_v3Cp('cobro:Solenium'),'zg'), g=L.filter(l=>l.grp==='g1');
    return {r1,r2,n:L.length,g:g.map(l=>(l.mon==='COP'?'COP '+l.cop:'USD '+l.m)).sort().join(' + '),m:Math.round(g.reduce((a,l)=>a+l.m,0))}; });
  ok('el paso "compromiso" agrega la parte en pesos y las une ('+A.g+'); no se repite',A.r1===true&&A.r2===false&&A.n===4&&A.g==='COP 8000000 + USD 5000'&&A.m===7000);

  /* Planes: una sola fila con los dos montos */
  await p.evaluate(()=>{ navTo('planes'); Z213.vista='cuotas'; Z213.cp='cobro:Solenium'; renderPlanes(); }); await p.waitForTimeout(200);
  const B=await p.evaluate(()=>{ const v=document.getElementById('v-planes'), f=[...v.querySelectorAll('tr.z220')];
    return {n:f.length,m:f[0]?f[0].querySelectorAll('input[data-h="m"]').length:0,sola:!v.querySelector('tr[data-id="zg-1"]:not(.z220)'),txt:f[0]?f[0].textContent:''}; });
  ok('Planes la muestra en una sola fila con la parte en pesos y la de dólares',B.n===1&&B.m===2&&B.sola&&/Una sola cuota/.test(B.txt));

  /* fecha y Correr mueven las dos partes */
  const D=await p.evaluate(()=>{ const i=document.querySelector('#v-planes tr.z220 input[data-h="f"]'); i.value='2026-11-02'; i.dispatchEvent(new Event('change',{bubbles:true}));
    const f1=_v3Lin(_v3Cp('cobro:Solenium'),'zg').filter(l=>l.grp==='g1').map(l=>l.f).join(',');
    document.querySelector('#v-planes tr.z220 [data-h="correr"]').click();
    const f2=_v3Lin(_v3Cp('cobro:Solenium'),'zg').filter(l=>l.grp==='g1').map(l=>l.f).join(',');
    const j=document.querySelector('#v-planes tr.z220 input[data-h="f"]'); j.value='2026-10-28'; j.dispatchEvent(new Event('change',{bubbles:true})); return {f1,f2}; });
  ok('cambiar la fecha mueve las dos partes ('+D.f1+')',D.f1==='2026-11-02,2026-11-02');
  ok('Correr corre las dos partes una semana ('+D.f2+')',D.f2==='2026-11-09,2026-11-09');

  /* lo que entra va primero a esa cuota, cada moneda a su parte */
  const C=await p.evaluate(()=>{ const c=_v3Cp('cobro:Solenium'), cov=()=>{ const k=_z2132Cobro(_v3Cp('cobro:Solenium')), L=_v3Lin(_v3Cp('cobro:Solenium'),'zg'), x=n=>L.find(l=>n(l));
      const cp=x(l=>l.grp==='g1'&&l.mon==='COP'), us=x(l=>l.grp==='g1'&&l.mon!=='COP'), tu=x(l=>/T[uú]nel/.test(l.c||'')), tr=x(l=>l.c==='Trackers');
      return {cop:Math.round(k.cov[cp.id].cop),us:k.cov[us.id].usd,tu:k.cov[tu.id].usd,tr:k.cov[tr.id].usd}; };
    z27Cobrar(c.id,{m:1000,cop:4000000,trm:4000,f:'2026-10-31',nota:'prueba pesos'}); ZA.cache=null; const a=cov();
    z27Cobrar(c.id,{m:6000,f:'2026-10-31',nota:'prueba dólares'}); ZA.cache=null; const b=cov();
    z27Cobrar(c.id,{m:2500,f:'2026-10-31',nota:'prueba sobra'}); ZA.cache=null; const d=cov();
    return {a,b,d}; });
  ok('un abono en pesos (COP 4 M) cubre la parte en pesos, no la de dólares ni el túnel ('+JSON.stringify(C.a)+')',C.a.cop===4000000&&C.a.us===0&&C.a.tu===0&&C.a.tr===0);
  ok('uno en dólares (6,000) llena la parte en dólares y lo que sobra completa la de pesos; el túnel de la misma fecha espera ('+JSON.stringify(C.b)+')',C.b.us===5000&&C.b.cop===8000000&&C.b.tu===0);
  ok('ya cubierta la cuota comprometida, lo siguiente va al túnel y luego a la siguiente cuota ('+JSON.stringify(C.d)+')',C.d.tu===2000&&C.d.tr===500);

  /* "Cobrado" en la fila: el abono queda amarrado a toda la cuota y cada moneda va a su parte */
  const G=await p.evaluate(()=>{ ECA=ECA.filter(a=>!/^prueba/.test(a.nota||'')); ZA.cache=null; renderPlanes();
    const fila=document.querySelector('#v-planes tr.z220'), btn=fila&&fila.querySelector('[data-h="cob"]'); if(!btn) return {btn:false};
    const L=_v3Lin(_v3Cp('cobro:Solenium'),'zg'), cp=L.find(l=>l.grp==='g1'&&l.mon==='COP'), us=L.find(l=>l.grp==='g1'&&l.mon!=='COP');
    Z2132.cuota=cp.id; const a=z27Cobrar('cobro:Solenium',{m:3000,f:'2026-10-31',nota:'prueba amarrada'}); Z2132.cuota=null; ZA.cache=null;
    const k=_z2132Cobro(_v3Cp('cobro:Solenium')); return {btn:true,amarrado:a.cuota===cp.id,us:k.cov[us.id].usd,cop:Math.round(k.cov[cp.id].cop)}; });
  ok('la fila tiene "Cobrado"; un abono en dólares amarrado a la cuota va a la parte en dólares ('+JSON.stringify(G)+')',G.btn&&G.amarrado&&G.us===3000&&G.cop===0);

  ok('no hay llaves nuevas en el estado',await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','))===llaves0);
  ok('sin errores de página'+(errs.length?': '+errs.slice(0,2).join(' | '):''),errs.length===0);
  console.log('\n'+n+' OK · '+f+' fallas'); await b.close(); process.exit(f?1:0);
})();
