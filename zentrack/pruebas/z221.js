/* v2.21 · Clientes y Proveedores abren en lo que entra o sale y cuándo (las mismas cuotas del Control), lo ya cobrado o pagado,
   y lo de antes plegado abajo. "A tu favor · por cruzar": no toca la Caja; "Aceptaron" lo descuenta del plan del proveedor
   como pago con medio "Cruce" a la TRM del día, sin contar como "Ya salió"; Deshacer cruce y Quitar; paso "aFavor".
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
  ok('versión v2.21 arriba',await p.evaluate(()=>document.getElementById('verTag').textContent.trim()==='v2.21'));
  await p.evaluate(s=>{applyState(JSON.parse(s));refreshAll();},fs.readFileSync(__dirname+'/RESP.json','utf8'));
  await p.evaluate(()=>navTo('config')); await p.waitForTimeout(100);
  await p.setInputFiles('#pkFile','DATOS.json'); await p.waitForFunction(()=>PKPREV&&PKPREV.res,null,{timeout:10000}); await p.evaluate(()=>pkAplicar());
  await p.setInputFiles('#v2File',['DET23.xlsx','OR23.xlsx']);
  await p.waitForFunction(()=>WIZ&&WIZ.loaded,null,{timeout:30000});
  await p.evaluate(()=>{ WIZ.work.forEach(w=>{ if(!(''+w.proj).trim()) w.proj='(sin nombre)'; }); wizGo(2); wizGo(3); wizGo(4); wizApprove(); }); await p.waitForTimeout(800);
  await p.evaluate(()=>{ try{ rosAplicar(); }catch(e){} TRMOF['2026-10-30']={v:4000,f:'oficial',desde:'2026-10-30',hasta:'2026-11-03'}; CONFIG.monedas={}; });
  const llaves0=await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','));

  /* suma independiente: las cuotas del Control (12 semanas + lo atrasado de clientes) */
  const sumaControl=keys=>p.evaluate(keys=>{ const K=new Set(keys); let cop=0,usd=0,nf=0;
    for(let i=0;i<12;i++){ const D=_z216Lineas(i); const L=(D.out||[]).concat(i===0?(D.atr||[]):[]);
      L.forEach(o=>{ if(o.ya||!K.has(o.key)||!(Math.abs(+o.m||0)>0.005)) return; nf++; if(o.mon==='COP') cop+=+o.m; else usd+=+o.m; }); }
    return {cop:Math.round(cop),usd:Math.round(usd*100)/100,n:nf}; },keys);

  /* ---- Clientes ---- */
  await p.evaluate(()=>document.querySelector('nav.tabs button[data-v="clientes"]').click()); await p.waitForTimeout(400);
  const C1=await p.evaluate(()=>({filas:document.querySelectorAll('#z221L tr.z221-sel[data-z221="cli"]').length,lista:getComputedStyle(document.getElementById('clList')).display,
    cli:(document.querySelector('#z221L tr.on[data-c]')||{dataset:{}}).dataset.c,det:!!document.querySelector('#clDetail>#z221c'),despuesDeHead:(document.querySelector('#clDetail>#z221c')||{}).previousElementSibling?.classList.contains('ec9-head'),
    mas:(()=>{ const d=document.querySelector('#clDetail>details.z221-mas'); return d?{abierto:d.open,abono:!!d.querySelector('.ec8-abono'),hijos:d.children.length}:null; })()}));
  ok('Clientes abre en la tabla de todos ('+C1.filas+') y la lista de la izquierda queda oculta',C1.filas>=1&&C1.lista==='none');
  ok('el detalle abre en lo nuevo, justo debajo del nombre del cliente',C1.det&&C1.despuesDeHead);
  ok('lo de antes queda plegado, con el formulario de abono adentro ('+JSON.stringify(C1.mas)+')',!!C1.mas&&!C1.mas.abierto&&C1.mas.abono&&C1.mas.hijos>3);
const Z17=await p.evaluate(()=>{ selCliData('Solenium'); const z=document.getElementById('z217'); return z?{fuera:!z.closest('details.z221-mas'),visible:z.offsetParent!==null}:null; });  ok('el selector Minigranjas/Extras de Solenium queda a la vista, fuera de lo plegado ('+JSON.stringify(Z17)+')',!Z17||(Z17.fuera&&Z17.visible));
  const T1=await p.evaluate(()=>{ const t=document.querySelector('#z221c .z221-tab'); return t?{cop:+t.dataset.cop,usd:+t.dataset.usd,n:+t.dataset.n}:null; });
  const S1=await sumaControl(['cobro:'+C1.cli]);
  ok('"Cuándo entra" trae las mismas cuotas que el Control ('+JSON.stringify(T1)+' = '+JSON.stringify(S1)+')',!T1?S1.n===0:(T1.n===S1.n&&T1.cop===S1.cop&&Math.abs(T1.usd-S1.usd)<0.02));
  const A1=await p.evaluate(c=>({filas:document.querySelectorAll('#z221c .z221-hech tbody tr').length,eca:(ECA||[]).filter(a=>a.cliente===c&&!a.via&&(+a.usd||0)>0.005).length}),C1.cli);
  ok('"Lo que han pagado" trae sus abonos ('+A1.filas+' de '+A1.eca+')',A1.filas===Math.min(6,A1.eca));
  const M1=await p.evaluate(c=>{ const d=document.querySelector('#clDetail>details.z221-mas'); d.open=true; d.dispatchEvent(new Event('toggle')); selCliData(c);
    const d2=document.querySelector('#clDetail>details.z221-mas'); return d2&&d2.open; },C1.cli);
  ok('abierto se queda abierto al volver a pintar',M1);
  const R1=await p.evaluate(c=>{ selCliData(c); const d=document.querySelector('#clDetail>details.z221-mas'); d.open=false; d.dispatchEvent(new Event('toggle'));
    document.querySelector('#z221c [data-z221="abono"]').click(); return document.querySelector('#clDetail>details.z221-mas').open; },C1.cli);
  ok('"Registrar abono" abre lo plegado y lleva al formulario',R1);
  const otro=await p.evaluate(c=>{ const r=[...document.querySelectorAll('#z221L tr[data-z221="cli"]')].find(x=>x.dataset.c!==c); if(!r) return null; r.click();
    return {sel:(document.querySelector('#clDetail .ec9-head')||{}).textContent.indexOf(r.dataset.c)>=0?r.dataset.c:null,c:r.dataset.c,on:document.querySelector('#z221L tr.on')&&document.querySelector('#z221L tr.on').dataset.c}; },C1.cli);
  ok('un clic en otra fila escoge ese cliente ('+JSON.stringify(otro)+')',!otro||(otro.sel===otro.c&&otro.on===otro.c));

  /* ---- Proveedores ---- */
  await p.evaluate(()=>document.querySelector('nav.tabs button[data-v="proveedores"]').click()); await p.waitForTimeout(400);
  await p.evaluate(()=>{ P14.acre='magnum'; renderPorPagar(); }); await p.waitForTimeout(200);
  const P1=await p.evaluate(()=>({filas:document.querySelectorAll('#z221PL tr[data-z221="acr"]').length,aside:getComputedStyle(document.querySelector('#v-porpagar .p14-acr')).display,
    blk:!!document.querySelector('#v-porpagar .p14-panel>#z221p'),mas:(()=>{ const d=document.querySelector('#v-porpagar .p14-panel>details.z221-mas'); return d?d.querySelectorAll('.p14-card').length:0; })(),
    on:(document.querySelector('#z221PL tr.on')||{dataset:{}}).dataset.a,tab:(()=>{ const t=document.querySelector('#z221p .z221-tab'); return t?{cop:+t.dataset.cop,usd:+t.dataset.usd,n:+t.dataset.n}:null; })()}));
  ok('Proveedores abre en la tabla de todos ('+P1.filas+'), sin la lista de la izquierda, con Magnum escogido',P1.filas>=3&&P1.aside==='none'&&P1.on==='magnum');
  ok('el panel abre en lo nuevo y las tarjetas de antes quedan plegadas ('+P1.mas+')',P1.blk&&P1.mas>0);
  const S2=await sumaControl(['pago:magnum']);
  ok('"Cuándo sale" de Magnum = sus cuotas del Control ('+JSON.stringify(P1.tab)+' = '+JSON.stringify(S2)+')',!P1.tab?S2.n===0:(P1.tab.n===S2.n&&P1.tab.cop===S2.cop&&Math.abs(P1.tab.usd-S2.usd)<0.02));
  await p.evaluate(()=>document.querySelector('#z221PL tr[data-a="china"]').click()); await p.waitForTimeout(200);
  ok('un clic en China la escoge',await p.evaluate(()=>P14.acre==='china'&&!!document.querySelector('#z221p')));

  /* ---- A tu favor ---- */
  await p.evaluate(()=>{ PKPREV=Object.assign(pkLeer({tipo:'zentrack-datos',version:1,datos:{PLANES_V:[{cp:'pago:eagle',ref:'prueba-z221',nombre:'Prueba z221',fecha:'2026-10-30',origen:'Acordado',activar:true,
    lineas:[{fecha:'2026-10-30',monto:10000,dest:'china'},{fecha:'2026-11-06',monto:5000,dest:'china'}]}]}}),{archivo:'prueba'}); pkAplicar(); ZA.cache=null; renderPorPagar(); });
  const caja=()=>p.evaluate(()=>{ ZA.cache=null; const X=p14Calc('pago'); return {c0:Math.round(X.R.china.v[0]*100)/100,c1:Math.round(X.R.china.v[1]*100)/100,ya:Math.round(((X.ya&&X.ya.sale)||0)*100)/100}; });
  const K0=await caja();
  const PASO={tipo:'aFavor',nombre:'Eaglerise: cargo de prueba',id:'prueba-fav-1',cp:'pago:eagle',con:'Cargo de prueba',mon:'COP',monto:4000000,f:'2026-09-08',ref:'Cotización de prueba'};
  await p.evaluate(async P=>{ window.ZT_PENDIENTE=[{id:'z221-a',titulo:'prueba',resumen:'',pasos:[P]}]; await ztPendiente(); window.ZT_PENDIENTE=[{id:'z221-b',titulo:'prueba',resumen:'',pasos:[P]}]; await ztPendiente(); },PASO);
  await p.waitForTimeout(300); await p.evaluate(()=>{ ZA.cache=null; renderPorPagar(); });
  const F1=await p.evaluate(()=>({n:(PLANES.cruces||[]).length,est:(PLANES.cruces[0]||{}).estado,fila:!!document.querySelector('#z221p .z221-fav tr[data-fav="prueba-fav-1"]'),
    nota:(CONFIG.cambios['pendiente:z221-b']||{pasos:[]}).pasos.join(' ')}));
  ok('el paso "aFavor" lo agrega una sola vez y sale en China ('+JSON.stringify(F1)+')',F1.n===1&&F1.est==='pendiente'&&F1.fila&&/ya estaba/.test(F1.nota));
  const K1=await caja();
  ok('por cruzar no toca la Caja ('+JSON.stringify(K0)+' = '+JSON.stringify(K1)+')',JSON.stringify(K0)===JSON.stringify(K1));
  await p.evaluate(()=>document.querySelector('#z221p tr[data-fav="prueba-fav-1"] [data-z221="acept"]').click()); await p.waitForTimeout(200);
  const usd=Math.round(4000000/4000*100)/100, K2=await caja();
  const X2=await p.evaluate(()=>{ const x=PLANES.cruces[0]; const regs=Object.values(PLANES.reg||{}).flat().filter(r=>r.medio==='cruce'); return {est:x.estado,usd:x.cruce&&x.cruce.usd,trm:x.cruce&&x.cruce.trm,regs:regs.map(r=>r.m)}; });
  ok('"Aceptaron" lo cruza a la TRM del día como pago "Cruce" ('+JSON.stringify(X2)+')',X2.est==='cruzado'&&X2.usd===usd&&X2.trm===4000&&X2.regs.length===1&&X2.regs[0]===usd);
  ok('la cuota de Eaglerise baja en lo cruzado y no cuenta como "Ya salió" ('+JSON.stringify(K2)+')',Math.abs((K1.c0-K2.c0)-usd)<0.02&&K2.ya===K1.ya);
  await p.evaluate(()=>document.querySelector('#z221p tr[data-fav="prueba-fav-1"] [data-z221="deshacer"]').click()); await p.waitForTimeout(200);
  const K3=await caja();
  ok('"Deshacer cruce" lo deja por cruzar y la Caja como antes',JSON.stringify(K3)===JSON.stringify(K1)&&await p.evaluate(()=>PLANES.cruces[0].estado==='pendiente'&&!Object.values(PLANES.reg||{}).flat().some(r=>r.medio==='cruce')));
  await p.evaluate(()=>document.querySelector('#z221p tr[data-fav="prueba-fav-1"] [data-z221="quitar"]').click()); await p.waitForTimeout(200);
  const Q1=await p.evaluate(()=>(PLANES.cruces||[]).length);
  await p.evaluate(()=>{ Z27.undoFn(); }); await p.waitForTimeout(200);
  ok('"Quitar" lo quita y Deshacer lo trae de vuelta',Q1===0&&await p.evaluate(()=>PLANES.cruces.length===1&&PLANES.cruces[0].id==='prueba-fav-1'));
  /* más grande que lo pendiente: no cruza y lo dice */
  const E1=await p.evaluate(()=>{ z221Agregar({id:'prueba-grande',cp:'pago:eagle',con:'Grande',mon:'USD',monto:999999}); renderPorPagar();
    document.querySelector('#z221p tr[data-fav="prueba-grande"] [data-z221="acept"]').click();
    const x=PLANES.cruces.find(y=>y.id==='prueba-grande'); const e=document.querySelector('#z221p .z221-err'); return {est:x.estado,err:e?e.textContent:''}; });
  ok('si el cruce es mayor que lo pendiente, no cruza y lo dice ('+E1.err+')',E1.est==='pendiente'&&/mayor que lo pendiente/.test(E1.err));
  /* formulario: valida y agrega */
  const G1=await p.evaluate(()=>{ const n0=PLANES.cruces.length; document.getElementById('z221fc').value=''; document.getElementById('z221fm').value='500';
    document.querySelector('#z221p [data-z221="add"]').click(); const e1=(document.querySelector('#z221p .z221-err')||{}).textContent||'', n1=PLANES.cruces.length;
    document.getElementById('z221fc').value='Repuesto que nos deben'; document.getElementById('z221fm').value='1,250.50'; document.getElementById('z221fmon').value='USD';
    document.querySelector('#z221p [data-z221="add"]').click(); const x=PLANES.cruces[PLANES.cruces.length-1];
    return {e1,n0,n1,n2:PLANES.cruces.length,x:{con:x.con,mon:x.mon,monto:x.monto,est:x.estado}}; });
  ok('el formulario pide el concepto y luego agrega ('+JSON.stringify(G1)+')',/concepto/i.test(G1.e1)&&G1.n1===G1.n0&&G1.n2===G1.n0+1&&G1.x.mon==='USD'&&G1.x.monto===1250.5&&G1.x.est==='pendiente');
  /* el estado guarda y vuelve */
  const V1=await p.evaluate(()=>{ const s=serializeState(), n=PLANES.cruces.length; applyState(JSON.parse(s)); return {n,m:(PLANES.cruces||[]).length}; });
  ok('lo de "A tu favor" se guarda y vuelve igual ('+JSON.stringify(V1)+')',V1.n===V1.m&&V1.n>=2);

  ok('no hay llaves nuevas en el estado',await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','))===llaves0);
  ok('sin errores de página'+(errs.length?': '+errs.slice(0,2).join(' | '):''),errs.length===0);
  console.log('\n'+n+' OK · '+f+' fallas'); await b.close(); process.exit(f?1:0);
})();
