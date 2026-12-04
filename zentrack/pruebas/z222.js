/* v2.22 · Fichas de clientes y proveedores. Afuera: tarjetas por cliente, los saldados se ocultan (sin borrarse) y "Ver saldados"
   los muestra. Adentro: tres cifras, "A qué corresponde cada cobro" (cuotas del plan abonadas a lo más vencido de su cuenta),
   Pedidos y facturación (ver), Plan de pagos (ver) y Movimientos (modificar proyecto, cuenta, precio, vencimiento, standby, abono,
   producto o cargo; cada cambio queda en el registro con el antes y el después, y el último se deshace). Magnum y TIBA: pagar esta
   semana, a qué corresponde cada pago, fecha de pago, valor en pesos, pagar (completo o parcial), + anticipo, deshacer; paso "docsLinea".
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
  ok('versión v2.24 arriba',await p.evaluate(()=>document.getElementById('verTag').textContent.trim()==='v2.24'));
  await p.evaluate(s=>{applyState(JSON.parse(s));refreshAll();},fs.readFileSync(__dirname+'/RESP.json','utf8'));
  await p.evaluate(()=>navTo('config')); await p.waitForTimeout(100);
  await p.setInputFiles('#pkFile','DATOS.json'); await p.waitForFunction(()=>PKPREV&&PKPREV.res,null,{timeout:10000}); await p.evaluate(()=>pkAplicar());
  await p.setInputFiles('#v2File',['DET23.xlsx','OR23.xlsx']);
  await p.waitForFunction(()=>WIZ&&WIZ.loaded,null,{timeout:30000});
  await p.evaluate(()=>{ WIZ.work.forEach(w=>{ if(!(''+w.proj).trim()) w.proj='(sin nombre)'; }); wizGo(2); wizGo(3); wizGo(4); wizApprove(); }); await p.waitForTimeout(800);
  await p.evaluate(()=>{ try{ rosAplicar(); }catch(e){} TRMOF['2026-10-30']={v:4000,f:'oficial',desde:'2026-10-30',hasta:'2026-11-03'}; CONFIG.monedas={}; });
  const llaves0=await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','));
  const C=await p.evaluate(()=>_ecClientes().find(x=>esInterno(x)));
  /* un plan de cobro de prueba para el cliente del grupo: una cuota vencida y dos por venir */
  await p.evaluate(c=>{ PKPREV=Object.assign(pkLeer({tipo:'zentrack-datos',version:1,datos:{PLANES_V:[{cp:'cobro:'+c,ref:'prueba-z222',nombre:'Prueba z222',fecha:'2026-10-20',origen:'Acordado',activar:true,
    lineas:[{fecha:'2026-10-20',monto:1000,dest:'Cuota 1'},{fecha:'2026-11-06',monto:2000,dest:'Cuota 2'},{fecha:'2026-11-13',monto:3000,dest:'Cuota 3'}]}]}}),{archivo:'prueba'}); pkAplicar(); ZA.cache=null; },C);
  const sumaControl=keys=>p.evaluate(keys=>{ const K=new Set(keys); let cop=0,usd=0,nf=0;
    for(let i=0;i<12;i++){ const D=_z216Lineas(i); const L=(D.out||[]).concat(i===0?(D.atr||[]):[]);
      L.forEach(o=>{ if(o.ya||!K.has(o.key)||!(Math.abs(+o.m||0)>0.005)) return; nf++; if(o.mon==='COP') cop+=+o.m; else usd+=+o.m; }); }
    return {cop:Math.round(cop),usd:Math.round(usd*100)/100,n:nf}; },keys);

  /* ---- afuera: tarjetas ---- */
  await p.evaluate(()=>document.querySelector('nav.tabs button[data-v="clientes"]').click()); await p.waitForTimeout(400);
  const A1=await p.evaluate(c=>{ const k=document.querySelector('#z221L .z222-card[data-c="'+c+'"]');
    return {cards:document.querySelectorAll('#z221L .z222-card[data-c]').length,tot:document.querySelectorAll('#z221L .z222-tot>div').length,lista:getComputedStyle(document.getElementById('clList')).display,
      k:k?{n:+k.dataset.n,cop:+k.dataset.cop,usd:+k.dataset.usd,cols:k.querySelectorAll('.z222-col').length,prox:(k.querySelector('.z222-pf b')||{}).textContent}:null}; },C);
  ok('Clientes abre en tarjetas ('+A1.cards+') con las tres cifras de todos arriba y sin la lista de la izquierda',A1.cards>=2&&A1.tot===3&&A1.lista==='none');
  const S1=await sumaControl(['cobro:'+C]);
  ok('la tarjeta de '+C+' trae las mismas cuotas que el Control ('+JSON.stringify(A1.k)+' = '+JSON.stringify(S1)+')',!!A1.k&&A1.k.n===S1.n&&A1.k.cop===S1.cop&&Math.abs(A1.k.usd-S1.usd)<0.02&&A1.k.cols===9&&A1.k.prox==='6-nov');
  /* un cliente saldado se oculta, sin perderse */
  const otro=await p.evaluate(c=>_ecClientes().filter(x=>x!==c&&ecTotales(x).saldo>0.5)[0],C);
  const H1=await p.evaluate(([c,o])=>{ const T=ecTotales(o); const a={id:'ecaz222s',cliente:o,fecha:'2026-10-30',usd:Math.round(T.saldo*100)/100,cop:null,trm:null,nota:'salda'}; ecAbonoAplicar(o,a,null); ECA.push(a);
    selCliData(c); const vis=()=>[...document.querySelectorAll('#z221L .z222-card[data-c]')].map(x=>x.dataset.c);
    const v0=vis(), btn=document.querySelector('#z221L [data-z222="saldados"]'), t0=btn?btn.textContent:''; if(btn) btn.click(); const v1=vis();
    const btn2=document.querySelector('#z221L [data-z222="saldados"]'); if(btn2) btn2.click(); const v2=vis();
    return {o,oculto:v0.indexOf(o)<0,t0,muestra:v1.indexOf(o)>=0,vuelve:v2.indexOf(o)<0,sigue:_ecClientes().indexOf(o)>=0}; },[C,otro]);
  ok('un cliente saldado ('+H1.o+') no sale en las tarjetas, sigue en los datos y "'+H1.t0+'" lo muestra y lo vuelve a ocultar',H1.oculto&&/Ver saldados \(\d+\)/.test(H1.t0)&&H1.muestra&&H1.vuelve&&H1.sigue);
  await p.evaluate(o=>{ const a=ECA.find(x=>x.id==='ecaz222s'); (a.aplicado||[]).forEach(q=>_ecSumar(q.k,q.i,-q.monto)); ECA=ECA.filter(x=>x.id!=='ecaz222s'); },otro);

  /* ---- adentro: cifras, a qué corresponde cada cobro, pestañas ---- */
  await p.evaluate(c=>{ const b=[...document.querySelectorAll('#z221L [data-z222="cli"]')].find(x=>x.dataset.c===c); b.click(); },C); await p.waitForTimeout(300);
  const B1=await p.evaluate(c=>{ const z=document.querySelector('#clDetail>#z222c'); return {z:!!z,head:z&&z.previousElementSibling&&z.previousElementSibling.classList.contains('ec9-head'),on:!!document.querySelector('#z221L .z222-card.on[data-c="'+c+'"]'),
    tiles:[...document.querySelectorAll('#z222c .z222-tile')].map(t=>t.querySelector('small').textContent),chips:[...document.querySelectorAll('#z222c [data-z222="cob"]')].map(x=>x.dataset.f),
    sel:(document.querySelector('#z222c [data-z222="cob"][aria-selected="true"]')||{dataset:{}}).dataset.f,tabs:[...document.querySelectorAll('#z222c .z222-tab')].map(x=>x.dataset.t+':'+x.getAttribute('aria-selected')),
    old:(()=>{ const d=document.querySelector('#z222c #z222old>details.z221-mas'); return d?{abono:!!d.querySelector('.ec8-abono'),z217:!!d.querySelector('#z217'),open:d.open}:null; })()}; },C);
  ok('la ficha abre debajo del nombre, con la tarjeta marcada',B1.z&&B1.head&&B1.on);
  ok('tres cifras: próximo cobro, vencido y pagado ('+B1.tiles.join(', ')+')',B1.tiles.join('|')==='Próximo cobro|Vencido|Pagado');
  ok('"A qué corresponde cada cobro" tiene una fecha por cuota pendiente y escoge la próxima ('+B1.chips.join(',')+' · '+B1.sel+')',B1.chips.join(',')==='2026-10-20,2026-11-06,2026-11-13'&&B1.sel==='2026-11-06');
  ok('tres pestañas, abre en Pedidos y facturación ('+B1.tabs.join(' ')+')',B1.tabs.join(' ')==='ped:true plan:false mov:false');
  ok('lo de antes (abono, cuentas, cuotas) queda plegado dentro de Movimientos',!!B1.old&&B1.old.abono&&B1.old.z217&&!B1.old.open);
  const cobT=()=>p.evaluate(()=>{ const t=[...document.querySelectorAll('#z222c .z222-box tr.tot td')].map(x=>x.textContent); return t[t.length-2]; });
  const T1=await cobT();
  await p.evaluate(()=>document.querySelector('#z222c [data-z222="previo"]').click()); await p.waitForTimeout(150);
  const T2=await cobT();
  ok('el cobro del 6-nov se abona en 2,000.00 a lo más vencido ('+T1+'), igual sin contar lo anterior ('+T2+')',T1==='2,000.00'&&T2==='2,000.00');
  await p.evaluate(()=>document.querySelector('#z222c [data-z222="previo"]').click()); await p.waitForTimeout(100);
  const Ap=await p.evaluate(()=>{ const r=[...document.querySelectorAll('#z222c .z222-box tbody tr:not(.tot)')]; return r.length; });
  ok('y dice a qué pedidos va ('+Ap+' filas)',Ap>=1);
  await p.evaluate(()=>document.querySelector('#z222c [data-z222="tab"][data-t="plan"]').click()); await p.waitForTimeout(150);
  const P1=await p.evaluate(()=>({filas:document.querySelectorAll('#z222c .z222-panel[data-p="plan"] tbody tr:not(.tot)').length,vis:!document.querySelector('#z222c .z222-panel[data-p="plan"]').hidden,ped:document.querySelector('#z222c .z222-panel[data-p="ped"]').hidden}));
  ok('Plan de pagos muestra las 3 cuotas ('+JSON.stringify(P1)+')',P1.filas===3&&P1.vis&&P1.ped);

  /* ---- Movimientos: modificar y registrar ---- */
  await p.evaluate(()=>document.querySelector('#z222c [data-z222="tab"][data-t="mov"]').click()); await p.waitForTimeout(150);
  const clic=(ef,k)=>p.evaluate(([ef,k])=>{ const td=[...document.querySelectorAll('#z222c td.z222-edc[data-ef="'+ef+'"]')].find(x=>!k||x.dataset.ek===k); if(!td) return null; td.click(); return td.dataset.ek; },[ef,k]);
  const lin=k=>p.evaluate(([c,k])=>{ const l=_z222Linea(c,k); return l?{proy:l.proy,v:l.v,ve:l.ve,cta:l.cta,sb:l.sb,sal:l.sal}:null; },[C,k]);
  const sal=()=>p.evaluate(c=>Math.round(_z222Todo(()=>ecTotales(c)).saldo*100)/100,C);
  const hist=()=>p.evaluate(()=>(CONFIG.ecHist||[]).length);
  const S0=await sal();
  /* proyecto */
  const kq=await p.evaluate(()=>{ const td=[...document.querySelectorAll('#z222c td.z222-edc[data-ef="proy"]')].find(x=>!/^ecx/.test(x.dataset.ek)); return td?td.dataset.ek:null; });
  const L0=await lin(kq); await clic('proy',kq); await p.waitForTimeout(100);
  await p.fill('#z222In','Parque de prueba'); await p.press('#z222In','Enter'); await p.waitForTimeout(150);
  const Q1=await p.evaluate(k=>({e:(EQ.find(x=>kOf(x)===k)||{}).proj,mio:MIO.proj[k],h:CONFIG.ecHist[CONFIG.ecHist.length-1]}),kq);
  ok('el proyecto se cambia con clic, escribir y Enter (queda en el pedido y en MIO.proj)',Q1.e==='Parque de prueba'&&Q1.mio==='Parque de prueba');
  ok('y queda en el registro con el antes y el después ('+Q1.h.antes+' → '+Q1.h.desp+')',Q1.h.tipo==='Proyecto'&&Q1.h.antes===(L0.proy||'—')&&Q1.h.desp==='Parque de prueba'&&await p.evaluate(()=>/Parque de prueba/.test(document.querySelector('#z222c .z222-mv.ses').textContent)));
  /* precio: se guarda al hacer clic afuera */
  const kv=await p.evaluate(k=>{ const td=[...document.querySelectorAll('#z222c td.z222-edc[data-ef="v"]')].find(x=>!/^ecx/.test(x.dataset.ek)); return td?td.dataset.ek:null; });
  const V0=await lin(kv); await clic('v',kv); await p.waitForTimeout(100);
  await p.fill('#z222In',(V0.v+500).toFixed(2)); await p.click('#z222c .z222-panel[data-p="mov"] .z222-bh h3'); await p.waitForTimeout(500);
  const V1=await lin(kv), S2=await sal(), PH=await p.evaluate(k=>{ const r=PRECIO[k]; return r&&r.hist&&r.hist[r.hist.length-1]; },kv);
  ok('el precio se cambia y se guarda al hacer clic afuera ('+V0.v+' → '+V1.v+', saldo +'+(S2-S0).toFixed(2)+')',Math.abs(V1.v-V0.v-500)<0.01&&Math.abs(S2-S0-500)<0.02&&!await p.evaluate(()=>!!document.getElementById('z222In')));
  ok('el cambio de precio queda en la historia del precio ("Ficha")',!!PH&&PH.por==='Ficha'&&Math.abs(PH.a-V1.v)<0.01);
  /* precio por debajo de lo pagado: no deja y lo dice */
  const kab=await p.evaluate(c=>{ const l=_z222Lineas(c).find(x=>!x.sb&&x.ab>1&&x.tipo==='eq'); return l?l.k:null; },C);
  if(kab){ const L1=await lin(kab); await clic('v',kab); await p.waitForTimeout(100); await p.fill('#z222In','1'); await p.press('#z222In','Enter'); await p.waitForTimeout(150);
    const E1=await p.evaluate(()=>(document.querySelector('#z222c .z222-err')||{}).textContent||'');
    ok('un precio por debajo de lo pagado no se guarda y lo dice ('+E1+')',/por debajo de lo pagado/.test(E1)&&Math.abs((await lin(kab)).v-L1.v)<0.01); }
  /* vencimiento */
  const kd=await p.evaluate(()=>{ const td=document.querySelector('#z222c td.z222-edc[data-ef="ve"]'); return td?td.dataset.ek:null; });
  const D0=await p.evaluate(k=>(/^ecx/.test(k)?(ECX.find(x=>x.id===k)||{}):(ECP[k]||{})).vence||'',kd);
  await clic('ve',kd); await p.waitForTimeout(100); await p.fill('#z222In','2027-01-15'); await p.press('#z222In','Enter'); await p.waitForTimeout(150);
  ok('el vencimiento se cambia ('+(await lin(kd)).ve+')',(await lin(kd)).ve==='2027-01-15');
  /* cuenta (el cliente del grupo tiene Minigranjas y Extras) */
  const kc=await p.evaluate(()=>{ const td=[...document.querySelectorAll('#z222c td.z222-edc[data-ef="cta"]')].find(x=>/Minigranjas/.test(x.textContent)); return td?td.dataset.ek:null; });
  await clic('cta',kc); await p.waitForTimeout(100); await p.selectOption('#z222In','ex'); await p.waitForTimeout(200);
  ok('la cuenta se cambia de Minigranjas a Extras',(await lin(kc)).cta==='ex');
  /* standby */
  const ks=await p.evaluate(()=>{ const b=document.querySelector('#z222c [data-z222="sb"]'); return b?b.dataset.k:null; });
  const SS0=await sal(), LS=await lin(ks);
  await p.evaluate(k=>[...document.querySelectorAll('#z222c [data-z222="sb"]')].find(x=>x.dataset.k===k).click(),ks); await p.waitForTimeout(200);
  const SS1=await sal(), LS1=await lin(ks);
  ok('Standby saca la línea del saldo ('+LS.sal+')',LS1&&LS1.sb&&Math.abs((SS0-SS1)-LS.sal)<0.02);
  /* abono */
  const AB0=await sal();
  await p.evaluate(()=>document.querySelector('#z222c [data-z222="form"][data-v$=":abono"]').click()); await p.waitForTimeout(100);
  await p.selectOption('#z222fMon','USD'); await p.fill('#z222fM','1,500.00'); await p.fill('#z222fN','Abono de prueba'); await p.click('#z222c form[data-z222f="abono"] button[type="submit"]'); await p.waitForTimeout(200);
  const AB=await p.evaluate(()=>{ const a=ECA[ECA.length-1]; return {nota:a.nota,usd:a.usd,ap:(a.aplicado||[]).reduce((s,x)=>s+x.monto,0),cta:a.cta}; }), AB1=await sal();
  ok('Registrar abono lo aplica a lo más vencido de la cuenta ('+JSON.stringify(AB)+')',AB.nota==='Abono de prueba'&&AB.usd===1500&&Math.abs(AB.ap-1500)<0.01&&AB.cta==='mg'&&Math.abs((AB0-AB1)-1500)<0.02);
  /* producto o cargo */
  await p.evaluate(()=>document.querySelector('#z222c [data-z222="form"][data-v$=":linea"]').click()); await p.waitForTimeout(100);
  const E2=await p.evaluate(()=>{ document.querySelector('#z222c form[data-z222f="linea"] button[type="submit"]').click(); return (document.querySelector('#z222c .z222-err')||{}).textContent||''; });
  await p.fill('#z222fP','Cargo de prueba'); await p.fill('#z222fV','2,500'); await p.click('#z222c form[data-z222f="linea"] button[type="submit"]'); await p.waitForTimeout(200);
  const CG=await p.evaluate(()=>{ const x=ECX[ECX.length-1]; return {p:x.pedido,v:x.valor,cta:x.cta,cli:x.cliente}; });
  ok('+ Producto o cargo pide el concepto ('+E2+') y luego lo agrega ('+JSON.stringify(CG)+')',/qué producto/.test(E2)&&CG.p==='Cargo de prueba'&&CG.v===2500&&CG.cta==='ex'&&CG.cli===C);
  const NH=await hist();
  ok('el registro lleva los 7 cambios, con Deshacer solo en el último',NH===7&&await p.evaluate(()=>document.querySelectorAll('#z222c [data-z222="undo"]').length===1));
  /* se guarda y vuelve */
  const G1=await p.evaluate(()=>{ const s=serializeState(); applyState(JSON.parse(s)); return (CONFIG.ecHist||[]).length; });
  ok('el registro se guarda y vuelve ('+G1+')',G1===7);
  await p.evaluate(c=>selCliData(c),C); await p.waitForTimeout(100);
  /* deshacer uno por uno */
  for(let i=0;i<7;i++){ await p.evaluate(()=>{ const b=document.querySelector('#z222c [data-z222="undo"]'); if(b) b.click(); }); await p.waitForTimeout(120); }
  const U=await p.evaluate(([c,kq,kv,kd,kc,ks,d0])=>{ const L=k=>_z222Linea(c,k)||{}; return {h:(CONFIG.ecHist||[]).length,proy:L(kq).proy,v:L(kv).v,ve:(/^ecx/.test(kd)?(ECX.find(x=>x.id===kd)||{}):(ECP[kd]||{})).vence||'',cta:L(kc).cta,sb:L(ks).sb,
    eca:ECA.some(a=>a.nota==='Abono de prueba'),ecx:ECX.some(x=>x.pedido==='Cargo de prueba')}; },[C,kq,kv,kd,kc,ks,D0]);
  const S9=await sal();
  ok('Deshacer, uno por uno, deja todo como estaba ('+JSON.stringify(U)+', saldo '+S9+' = '+S0+')',U.h===0&&U.proy===L0.proy&&Math.abs(U.v-V0.v)<0.01&&U.ve===D0&&U.cta==='mg'&&!U.sb&&!U.eca&&!U.ecx&&Math.abs(S9-S0)<0.02);

  /* ---- proveedores: Magnum con plan propio ---- */
  await p.evaluate(()=>{ CXP.magnum=Object.assign({},CXP.magnum||{},{corte:'2026-10-30',facturas:[{id:'M101',empresa:'Magnum',fecha:'2026-10-01',vence:'2026-10-20',saldo:3500000,moneda:'COP'},{id:'M102',empresa:'Magnum',fecha:'2026-10-05',vence:'2026-11-25',saldo:7000000,moneda:'COP'}]}); ZA.cache=null; });
  await p.evaluate(()=>{ PKPREV=Object.assign(pkLeer({tipo:'zentrack-datos',version:1,datos:{PLANES_V:[{cp:'pago:magnum',ref:'prueba-z222m',nombre:'Plan prueba',fecha:'2026-10-30',origen:'Acordado',activar:true,lineas:[]}]}}),{archivo:'prueba'}); pkAplicar(); ZA.cache=null; });
  const PASO=[{tipo:'ajustePlan',nombre:'Magnum: anticipos de prueba',cp:'pago:magnum',agregar:[{f:'2026-10-30',dest:'Anticipos aduana: A y B',cop:3000000},{f:'2026-11-06',dest:'Anticipos aduana: C',cop:2000000}]},
    {tipo:'docsLinea',nombre:'Magnum: documentos',cp:'pago:magnum',f:'2026-10-30',dest:'Anticipos aduana: A y B',docs:[{doc:'F1',ref:'A',bl:'BL1',eta:'2026-09-01',cop:1000000},{doc:'F2',ref:'B',bl:'BL2',eta:'2026-09-02',cop:2000000}]}];
  await p.evaluate(async P=>{ window.ZT_PENDIENTE=[{id:'z222-a',titulo:'prueba',resumen:'',pasos:P}]; await ztPendiente(); window.ZT_PENDIENTE=[{id:'z222-b',titulo:'prueba',resumen:'',pasos:[P[1]]}]; await ztPendiente(); },PASO);
  await p.waitForTimeout(300); for(let i=0;i<3;i++) await p.evaluate(()=>{ const b=document.querySelector('#z26Dlg button'); if(b) b.click(); });
  await p.evaluate(()=>document.querySelector('nav.tabs button[data-v="proveedores"]').click()); await p.waitForTimeout(300);
  await p.evaluate(()=>{ P14.acre='magnum'; renderPorPagar(); }); await p.waitForTimeout(200);
  const M1=await p.evaluate(()=>{ const z=document.querySelector('#v-porpagar .p14-panel>#z222p'); return {z:!!z,n:z&&+z.dataset.n,cop:z&&+z.dataset.cop,usd:z&&+z.dataset.usd,tiles:[...document.querySelectorAll('#z222p .z222-tile')].map(t=>t.querySelector('small').textContent),
    docs:_z222Filas('magnum').filter(r=>r.docs).map(r=>r.docs.length),file:/File F1/.test((document.querySelector('#z222p .z222-box')||{}).textContent||''),nota:(CONFIG.cambios['pendiente:z222-b']||{pasos:[]}).pasos.join(' '),
    old:!!document.querySelector('#z222p #z222old>details.z221-mas .p14-card')}; });
  const S3=await sumaControl(['pago:magnum']);
  ok('Magnum abre en su ficha, con las mismas cuotas del Control ('+JSON.stringify({n:M1.n,cop:M1.cop,usd:M1.usd})+' = '+JSON.stringify(S3)+')',M1.z&&M1.n===S3.n&&M1.cop===S3.cop&&Math.abs(M1.usd-S3.usd)<0.02);
  ok('tres cifras: pagar esta semana, vencido y pagado ('+M1.tiles.join(', ')+'), y lo de antes plegado',M1.tiles.join('|')==='Pagar esta semana|Vencido|Pagado'&&M1.old);
  ok('el paso "docsLinea" pone los documentos una sola vez y "a qué corresponde" muestra el file ('+M1.nota+')',M1.docs.join(',')==='2'&&M1.file&&/ya estaba/.test(M1.nota));
  await p.evaluate(()=>document.querySelector('#z222p [data-z222="tab"][data-t="mov"]').click()); await p.waitForTimeout(150);
  const fila=k=>p.evaluate(k=>{ const r=_z222Filas('magnum').find(x=>x.k===k); return r?{f:r.f,m:r.m}:null; },k);
  const kf=await p.evaluate(()=>{ const r=_z222Filas('magnum').find(x=>/A y B/.test(x.con)); return r.k; });
  await p.evaluate(k=>[...document.querySelectorAll('#z222p td.z222-edc[data-ef="pago"]')].find(x=>x.dataset.ek===k).click(),kf); await p.waitForTimeout(100);
  await p.fill('#z222In','2026-11-20'); await p.press('#z222In','Enter'); await p.waitForTimeout(200);
  ok('la fecha de pago se cambia ('+JSON.stringify(await fila(kf))+')',(await fila(kf)).f==='2026-11-20');
  await p.evaluate(k=>[...document.querySelectorAll('#z222p td.z222-edc[data-ef="val"]')].find(x=>x.dataset.ek===k).click(),kf); await p.waitForTimeout(100);
  await p.fill('#z222In','3,250,000'); await p.press('#z222In','Enter'); await p.waitForTimeout(200);
  ok('el valor en pesos de la cuota se cambia',Math.round((await fila(kf)).m)===3250000);
  await p.evaluate(k=>[...document.querySelectorAll('#z222p [data-z222="pagar"]')].find(x=>x.dataset.k===k).click(),kf); await p.waitForTimeout(100);
  await p.fill('#z222fM','1,000,000'); await p.click('#z222p form[data-z222f="pago"] button[type="submit"]'); await p.waitForTimeout(200);
  const PG=await p.evaluate(k=>({reg:(_z27Reg()[k]||[]).length,m:(_z222Filas('magnum').find(x=>x.k===k)||{}).m}),kf);
  ok('Registrar pago parcial deja lo que falta ('+Math.round(PG.m)+')',PG.reg===1&&Math.abs(PG.m-2250000)<20);
  await p.evaluate(()=>document.querySelector('#z222p [data-z222="form"][data-v$=":cuota"]').click()); await p.waitForTimeout(100);
  await p.fill('#z222fP','Anticipo de prueba'); await p.fill('#z222fV','6,500,000'); await p.fill('#z222fF','2026-11-27'); await p.click('#z222p form[data-z222f="cuota"] button[type="submit"]'); await p.waitForTimeout(200);
  const NV=await p.evaluate(()=>_z222Filas('magnum').filter(r=>r.con==='Anticipo de prueba').map(r=>[r.f,r.mon,Math.round(r.m)]));
  ok('+ Anticipo o cargo agrega la cuota en pesos ('+JSON.stringify(NV)+')',JSON.stringify(NV)==='[["2026-11-27","COP",6500000]]');
  const RG=await p.evaluate(()=>({h:CONFIG.ecHist.filter(x=>x.ent==='prov:magnum').length,ses:document.querySelectorAll('#z222p .z222-mv.ses').length}));
  ok('los 4 cambios de Magnum quedan en su registro',RG.h===4&&RG.ses===4);
  for(let i=0;i<4;i++){ await p.evaluate(()=>{ const b=document.querySelector('#z222p [data-z222="undo"]'); if(b) b.click(); }); await p.waitForTimeout(150); }
  const MU=await p.evaluate(k=>({h:CONFIG.ecHist.length,reg:(_z27Reg()[k]||[]).length,r:(()=>{ const r=_z222Filas('magnum').find(x=>/A y B/.test(x.con)); return r?[r.f,Math.round(r.m)]:null; })(),nv:_z222Filas('magnum').some(r=>r.con==='Anticipo de prueba')}),kf);
  ok('Deshacer, uno por uno, deja Magnum como estaba ('+JSON.stringify(MU)+')',MU.h===0&&MU.reg===0&&JSON.stringify(MU.r)==='["2026-10-30",3000000]'&&!MU.nv);
  await p.evaluate(()=>{ P14.acre='china'; renderPorPagar(); }); await p.waitForTimeout(150);
  ok('China sigue con la vista de la v2.21',await p.evaluate(()=>!!document.querySelector('#z221p')&&!document.querySelector('#z222p')));

  ok('no hay llaves nuevas en el estado',await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','))===llaves0);
  ok('sin errores de página'+(errs.length?': '+errs.slice(0,2).join(' | '):''),errs.length===0);
  console.log('\n'+n+' OK · '+f+' fallas'); await b.close(); process.exit(f?1:0);
})();
