/* v2.25 · Una cuenta de proveedores con pestaña propia (Electrónica): el paso "provTab" vuelve pestaña a un proveedor de
   los datos (renombrándolo: el plan, sus cuotas y lo marcado se mueven con él) y le pone proveedores y órdenes. El paso
   "cuotas" lleva de qué proveedor y orden es cada cuota, y una cuota en euros guarda los euros: vale en dólares a la tasa
   euro-dólar del día (CONFIG.eurusd) y se paga con euros y dólares que salieron. Proveedores › la pestaña, Planes (euros
   editables), Caja, Excel de trabajo, guardar y recargar, repetir sin duplicar.
   Hoy fijado en 30-oct-2026, TRM oficial 4,000. Usa RESP.json, DATOS.json, DET23.xlsx y OR23.xlsx (fuera del repo). Cifras y nombres inventados. */
const {chromium}=require('playwright-core');const fs=require('fs');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/opt/pw-browsers/chromium'}).catch(()=>chromium.launch());
  let n=0,f=0; const ok=(t,c)=>{c?n++:f++;console.log((c?'  OK   ':'  FALLA ')+t);};
  const ctx=await b.newContext({viewport:{width:1440,height:900}}); const p=await ctx.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(''+e)); p.on('dialog',d=>d.accept());
  await p.clock.setFixedTime(new Date(2026,9,30,10,0,0));
  let fxN=0;
  await ctx.route('**/*',r=>{const u=r.request().url();
    if(u.includes('frankfurter')){ fxN++; return r.fulfill({body:JSON.stringify({amount:1,base:'EUR',rates:{'2026-10-28':{USD:1.15},'2026-10-29':{USD:1.2},'2026-10-30':{USD:1.25}}}),contentType:'application/json',headers:{'access-control-allow-origin':'*'}}); }
    if(u.includes('xlsx.full.min.js'))return r.fulfill({body:fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8'),contentType:'text/javascript'});
    if(u.includes('exceljs.min.js'))return r.fulfill({body:fs.readFileSync(require.resolve('exceljs/dist/exceljs.min.js'),'utf8'),contentType:'text/javascript'});
    if(u.startsWith('http'))return r.fulfill({body:'',contentType:'text/javascript'});return r.continue();});
  await p.goto('file://'+__dirname+'/ASM4.html'); await p.waitForTimeout(400);
  ok('versión v2.25 arriba',await p.evaluate(()=>document.getElementById('verTag').textContent.trim()==='v2.25'));
  const RESP=fs.readFileSync(__dirname+'/RESP.json','utf8');
  await p.evaluate(s=>{applyState(JSON.parse(s));refreshAll();},RESP);
  await p.evaluate(()=>navTo('config')); await p.waitForTimeout(100);
  await p.setInputFiles('#pkFile','DATOS.json'); await p.waitForFunction(()=>PKPREV&&PKPREV.res,null,{timeout:10000}); await p.evaluate(()=>pkAplicar());
  await p.setInputFiles('#v2File',['DET23.xlsx','OR23.xlsx']);
  await p.waitForFunction(()=>WIZ&&WIZ.loaded,null,{timeout:30000});
  await p.evaluate(()=>{ WIZ.work.forEach(w=>{ if(!(''+w.proj).trim()) w.proj='(sin nombre)'; }); wizGo(2); wizGo(3); wizGo(4); wizApprove(); }); await p.waitForTimeout(800);
  await p.evaluate(()=>{ try{ rosAplicar(); }catch(e){} TRMOF['2026-10-30']={v:4000,f:'oficial',desde:'2026-10-30',hasta:'2026-11-03'}; CONFIG.monedas={}; delete CONFIG.eurusd; });
  const llaves0=await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','));
  const cerrar=async()=>{ for(let i=0;i<4;i++) await p.evaluate(()=>{ const b=document.querySelector('#z26Dlg button'); if(b) b.click(); }); };

  /* ---- antes: un proveedor de China de los datos (v2.24) con su plan ---- */
  const LIN=[{fecha:'2026-11-02',monto:12345.60,dest:'PO-77 · Placas x 300 · Anticipo 100 %'},{fecha:'2026-11-02',monto:1000.00,dest:'PO-78 · Sensores x 10 · Anticipo 100 %'},
             {fecha:'2026-11-16',monto:7000.40,dest:'PO-77 · Ensamble 40 %'}];
  const P1=[{tipo:'provNuevo',nombre:'Kowloon Demo: proveedor nuevo',k:'kwn',n:'Kowloon Demo',razon:'Kowloon Demo Ltd.',pais:'China',desde:'2026-10-30'},
    {tipo:'json',nombre:'Kowloon Demo: plan',obj:{tipo:'zentrack-datos',version:1,datos:{PLANES_V:[{cp:'pago:kwn',ref:'kwn-prueba',nombre:'Órdenes 30-oct',fecha:'2026-10-30',origen:'Acordado',activar:true,lineas:LIN}]}}},
    {tipo:'cuotaSinFecha',nombre:'Kowloon Demo: 10 % a la llegada',cp:'pago:kwn',m:2500,dest:'PO-77 · 10 % llegada (por confirmar)'}];
  await p.evaluate(async P=>{ window.ZT_PENDIENTE=[{id:'z225-a',titulo:'prueba',resumen:'',pasos:P}]; await ztPendiente(); },P1); await p.waitForTimeout(300); await cerrar();
  const A0=await p.evaluate(()=>{ const c=_v3Cp('pago:kwn'); return {ok:!!c,vers:c?(_v2Plan('pago:kwn').versiones||[]).length:0}; });
  ok('antes: Kowloon Demo es de China (v2.24)',A0.ok);
  await p.evaluate(()=>{ const c=_v3Cp('pago:kwn'), x=_z27Vista(c).L.find(y=>y.l.m===1000); z27Pagar(c.id,x.l.id,{m:1000,f:'2026-10-29',medio:'banco'}); z221Agregar({cp:'pago:kwn',con:'Nota crédito demo',monto:50,mon:'USD',f:'2026-10-29'}); });

  /* ---- la actualización: pestaña propia con tres proveedores, órdenes y cuotas (una en euros) ---- */
  const ORD=[{sub:'KWN',ord:'PO-77',que:'Placas y ensamble',mon:'USD',total:21846,f:'2026-10-28'},{sub:'KWN',ord:'PO-78',que:'10 sensores',mon:'USD',total:1000,f:'2026-10-28'},
    {sub:'ALFA',ord:'A-1',que:'Cables',mon:'USD',total:5000.50,f:'2026-10-20',nota:'C&F'},{sub:'BETA',ord:'B-9',que:'Medidores',mon:'EUR',total:10000,f:'2026-10-29',nota:'sin confirmar'}];
  const P2=[{tipo:'provTab',nombre:'Electro Demo: cuenta con tres proveedores',k:'elx',de:'kwn',n:'Electro Demo',subDe:'KWN',
      subs:{KWN:{razon:'Kowloon Demo Ltd.',pais:'China',term:'EXW'},ALFA:{razon:'Alfa Demo',pais:'China',term:'C&F'},BETA:{razon:'Beta Demo GmbH',pais:'Alemania',term:'en euros'}},ordenes:ORD},
    {tipo:'cuotas',nombre:'Electro Demo: cuotas de Alfa y Beta',cp:'pago:elx',lineas:[{f:'2026-11-09',m:3000.50,dest:'ALFA · PI A-1 · Anticipo 60 %',sub:'ALFA',ord:'A-1'},
      {f:'2026-11-23',m:11000,dest:'BETA · PO B-9 · 100 %',sub:'BETA',ord:'B-9',eur:10000,fx0:1.1}]}];
  await p.evaluate(async P=>{ window.ZT_PENDIENTE=[{id:'z225-b',titulo:'prueba',resumen:'',pasos:P}]; await ztPendiente(); },P2); await p.waitForTimeout(300); await cerrar();
  const A=await p.evaluate(()=>{ const c=_v3Cp('pago:elx'); if(!c) return {no:1}; const L=_v3Lin(c,c.act);
    return {n:c.n,kwn:!!_v3Cp('pago:kwn'),provs:Object.keys(PLANES.provs).join(','),tab:PLANES.provs.elx.tab,subs:Object.keys(PLANES.provs.elx.subs).join(','),ords:PLANES.provs.elx.ordenes.length,
      razon:PLANES.provs.elx.razon,vers:(_v2Plan('pago:elx').versiones||[]).length,plan:_v2Plan('pago:elx').cp,china:_Z221ACR.china.join(','),acr:(_Z221ACR.elx||[]).join(','),nom:_Z221NOM.elx,
      L:L.map(l=>[l.f||'',l.m,l.sub,l.ord||'',l.eur||0,l.c]),pagado:L.filter(l=>(+_v3Real()[l.id]||0)>0).length,cruce:_z221Cruces().filter(x=>x.cp==='pago:elx').length,usd:_z213SoloUsd(c)}; });
  ok('la cuenta se renombra: Kowloon Demo pasa a "Electro Demo" con pestaña ('+JSON.stringify({provs:A.provs,n:A.n,tab:A.tab,subs:A.subs})+')',A.n==='Electro Demo'&&!A.kwn&&A.provs==='elx'&&A.tab===true&&A.subs==='KWN,ALFA,BETA'&&A.ords===4&&A.razon==='Kowloon Demo Ltd.');
  ok('el plan se mueve con ella, sin versión nueva ('+A.vers+' · '+A.plan+')',A.vers===A0.vers&&A.plan==='Electro Demo');
  ok('lo pagado y lo marcado a favor se mueven con ella',A.pagado===1&&A.cruce===1);
  ok('sale de China y queda con su lista propia ('+A.china+' · '+A.acr+')',A.china==='pago:eagle,pago:nexus,pago:comp'&&A.acr==='pago:elx'&&A.nom==='Electro Demo'&&A.usd);
  ok('las cuotas de antes dicen de qué proveedor y orden son ('+JSON.stringify(A.L.slice(0,4))+')',A.L.filter(l=>l[2]==='KWN').length===4&&A.L.filter(l=>l[2]==='KWN').every(l=>/^KWN · PO-7/.test(l[5]))
    &&A.L.filter(l=>l[3]==='PO-77').length===3&&A.L.filter(l=>l[3]==='PO-78').length===1);
  const be=A.L.find(l=>l[2]==='BETA')||[];
  const BR=await p.evaluate(()=>{ const c=_v3Cp('pago:elx'), l=_v3Lin(c,c.act).find(x=>x.sub==='BETA'), x=_z213Raw(c,c.act,l.id); return {eur:x.eur,fx0:x.fx0,monto:x.monto,sub:x.sub,ord:x.ord}; });
  ok('entran las de Alfa y Beta; Beta guarda los euros y la tasa de cuando se cargó ('+JSON.stringify(BR)+')',A.L.length===6&&A.L.some(l=>l[2]==='ALFA'&&l[1]===3000.5&&l[3]==='A-1')&&be[4]===10000&&be[3]==='B-9'
    &&BR.eur===10000&&BR.fx0===1.1&&BR.monto===11000&&BR.sub==='BETA'&&BR.ord==='B-9');

  /* ---- la tasa del día: se trae sola y la cuota en euros cambia en dólares ---- */
  await p.waitForTimeout(300);
  const T=await p.evaluate(async()=>{ await _z225Traer(true); const c=_v3Cp('pago:elx'), l=_v3Lin(c,c.act).find(x=>x.sub==='BETA'); return {eu:JSON.stringify(CONFIG.eurusd),m:l.m,fx:l.fx}; });
  ok('trae la tasa euro-dólar y la guarda ('+T.eu+')',fxN>=1&&/"2026-10-30":1.25/.test(T.eu));
  ok('la cuota de Beta vale € 10,000 × 1.25 = US$ 12,500 ('+T.m+')',T.m===12500&&T.fx===1.25);
  ok('sin cuotas en euros no la pide',await p.evaluate(async()=>{ const s=JSON.stringify(PLANES); PLANES.planes.forEach(p=>(p.versiones||[]).forEach(v=>(v.lineas||[]).forEach(l=>{ delete l.eur; }))); const r=_z225HayEur(); PLANES=JSON.parse(s); return r===false&&_z225HayEur()===true; }));
  ok('guarda solo las últimas 220 tasas',await p.evaluate(()=>{ const s=JSON.stringify(CONFIG.eurusd), R={}; for(let i=0;i<300;i++){ R[_p14Iso(addD(new Date(2025,0,1),i))]={USD:1.1}; } _z225Llenar({rates:R}); const k=Object.keys(CONFIG.eurusd).length; CONFIG.eurusd=JSON.parse(s); return k===220; }));

  /* ---- Caja: en dólares, una fila; el grupo dice que no es solo China ---- */
  const C=await p.evaluate(()=>{ const X=p14Calc('pago'), B=_z215Bol().B, fu=B.USD.L.find(x=>x.key==='pago:elx'); return {pl:(X.chPlan.elx||[]).slice(0,6).map(v=>+v.toFixed(2)),usd:fu?fu.w.slice(0,5).map(v=>+v.toFixed(2)):null}; });
  ok('Caja: 2-nov 13,345.60 · 9-nov 3,000.50 · 16-nov 7,000.40 · 23-nov 12,500 (lo pagado y lo sin fecha no) ('+JSON.stringify(C.pl)+')',JSON.stringify(C.pl)==='[0,12345.6,3000.5,7000.4,12500,0]');
  ok('Caja por moneda: en dólares ('+JSON.stringify(C.usd)+')',!!C.usd&&C.usd[4]===12500);
  await p.evaluate(()=>{ navTo('caja'); P14._monUser=true; P14.mon='usd'; P14.abre={entra:true,sale:true,china:true}; _p14Repintar(); }); await p.waitForTimeout(300);
  const CF=await p.evaluate(()=>{ const t=document.querySelector('#z26Caja'); if(!t) return {}; const td=[...t.querySelectorAll('td.cp')].map(x=>x.textContent.replace(/\s+/g,' ').trim());
    return {g:td.find(x=>/^▾ China/.test(x))||'',f:td.find(x=>/^Electro Demo/.test(x))||''}; });
  ok('Caja › "China y electro demo" con su fila ('+JSON.stringify(CF)+')',CF.g==='▾ China y electro demo'&&!!CF.f);

  /* ---- Proveedores: su pestaña, cada proveedor, cuándo sale y las órdenes ---- */
  await p.evaluate(()=>{ P14.acre='elx'; navTo('proveedores'); }); await p.waitForTimeout(400);
  const PV=await p.evaluate(()=>{ const d=document.querySelector('#z221p'), cal=d&&d.querySelector('table.z225-cal'), od=d&&d.querySelector('table.z225-ord');
    return {lista:[...document.querySelectorAll('#z221PL tbody tr')].map(r=>r.innerText.replace(/\s+/g,' ').trim()),card:!!document.querySelector('.p14-acr a.p14-ac[onclick*="elx"]'),
      k:d?[...d.querySelectorAll('.z225-k .ec8-k')].map(x=>x.innerText.replace(/\s+/g,' ').trim()):[],calN:cal?+cal.dataset.n:-1,calU:cal?cal.dataset.usd:'',
      filas:cal?[...cal.querySelectorAll('tbody tr:not(.z221-wk)')].map(r=>[...r.children].map(c=>c.innerText.replace(/\s+/g,' ').trim())):[],
      wk:cal?[...cal.querySelectorAll('tr.z221-wk')].map(r=>r.innerText.replace(/\s+/g,' ').trim()):[],ord:od?[...od.querySelectorAll('tbody tr')].map(r=>r.innerText.replace(/\s+/g,' ').trim()):[],
      orden:d?[...d.querySelectorAll('.z221-sec h4')].map(h=>h.textContent):[]}; });
  ok('Proveedores: la pestaña y su fila en la lista ('+(PV.lista.find(x=>/^Electro Demo/.test(x))||'')+')',PV.card&&PV.lista.some(x=>/^Electro Demo 2-nov · US\$ 12,345\.60/.test(x)));
  ok('arriba: total y cada proveedor ('+JSON.stringify(PV.k)+')',PV.k.length===4&&/^Electro Demo · total US\$ 38,346\.50 pagado US\$ 1,000\.00/.test(PV.k[0])
    &&/^KWN · 2 órdenes 22,846\.00 China · EXW/.test(PV.k[1])&&/^ALFA · A-1 5,000\.50/.test(PV.k[2])&&/^BETA · B-9 € 10,000\.00 ≈ US\$ 12,500\.00 · 1 € = 1\.2500/.test(PV.k[3]));
  ok('cuándo sale: 5 cuotas, la sin fecha incluida, US$ 37,346.50 sin lo pagado ('+PV.calN+' · '+PV.calU+')',PV.calN===5&&PV.calU==='37346.50');
  ok('cada cuota dice el proveedor aparte ('+JSON.stringify(PV.filas.map(r=>r[1]))+')',JSON.stringify(PV.filas.map(r=>r[1]))==='["KWN","ALFA","KWN","BETA","KWN"]');
  const fb=PV.filas.find(r=>r[1]==='BETA')||[];
  ok('la de Beta muestra los euros y la tasa ('+JSON.stringify(fb)+')',/^PO B-9 · 100 % € 10,000\.00 · 1 € = US\$ 1\.2500$/.test(fb[2]||'')&&fb[3]==='≈ 12,500.00');
  ok('la sin fecha va aparte, "Por confirmar" ('+JSON.stringify(PV.wk)+')',PV.wk[PV.wk.length-1]==='Sin fecha 2,500.00'&&/Por confirmar/.test((PV.filas[4]||[])[4]||''));
  ok('órdenes con lo que falta, la de Beta en euros ('+JSON.stringify(PV.ord)+')',PV.ord.length===4&&/^KWN PO-77 .* US\$ 21,846\.00 US\$ 21,846\.00$/.test(PV.ord[0])&&/^KWN PO-78 .* US\$ 1,000\.00 Pagada$/.test(PV.ord[1])
    &&/^BETA B-9 .* € 10,000\.00 € 10,000\.00$/.test(PV.ord[3]));
  ok('el orden: cuándo sale, órdenes, a tu favor, lo pagado ('+PV.orden.join(' / ')+')',PV.orden.join('|')==='Cuándo sale|Órdenes|A tu favor|Lo que les has pagado');
  await p.evaluate(()=>{ P14.acre='china'; renderPorPagar(); }); await p.waitForTimeout(200);
  ok('ya no sale en Proveedores › China',await p.evaluate(()=>!/Electro Demo|KWN · PO-77/.test((document.querySelector('#z221p')||{}).innerText||'')));

  /* ---- Planes: euros editables; pagar con euros y dólares que salieron ---- */
  await p.evaluate(()=>{ navTo('planes'); Z213.cp='pago:elx'; renderPlanes(); }); await p.waitForTimeout(300);
  const be2=await p.evaluate(()=>{ const c=_v3Cp('pago:elx'); return _v3Lin(c,c.act).find(l=>l.sub==='BETA').id; });
  const q=s=>'#z13Det '+s;
  const PL=await p.evaluate(id=>{ const tr=document.querySelector('#z13Det tr[data-id="'+id+'"]'), i=tr&&tr.querySelector('input[data-z225="eur"]'); return {v:i?i.value:'',t:tr?tr.innerText.replace(/\s+/g,' '):''}; },be2);
  ok('Planes: la cuota de Beta se edita en euros, con la tasa a la vista ('+PL.v+' · '+PL.t.trim().slice(0,60)+')',PL.v==='10,000'&&/EUR/.test(PL.t)&&/1 € = US\$ 1\.2500/.test(PL.t)&&/12,500/.test(PL.t));
  await p.click(q('[data-h="pag"][data-id="'+be2+'"]')); await p.waitForTimeout(200);
  const F0=await p.evaluate(()=>{ const r=document.querySelector('#z13Det .z-reg'); return r?{z:r.dataset.z225,e:r.querySelector('[data-yr="eur"]').value,m:r.querySelector('[data-yr="m"]').value,t:r.querySelector('[data-yr="fxT"]').textContent}:{}; });
  ok('"Pagado" pide euros y dólares que salieron ('+JSON.stringify(F0)+')',F0.z==='eur'&&F0.e==='10,000'&&F0.m==='12,500'&&/1 € = US\$ 1\.2500 \(BCE\)/.test(F0.t));
  await p.fill(q('.z-reg [data-yr="f"]'),'2026-10-29'); await p.dispatchEvent(q('.z-reg [data-yr="f"]'),'change');
  await p.fill(q('.z-reg [data-yr="eur"]'),'4,000'); await p.dispatchEvent(q('.z-reg [data-yr="eur"]'),'input');
  const F1=await p.evaluate(()=>{ const r=document.querySelector('#z13Det .z-reg'); return r.querySelector('[data-yr="m"]').value+' · '+r.querySelector('[data-yr="fxT"]').textContent; });
  ok('los dólares siguen a los euros y a la tasa de esa fecha ('+F1+')',/^4,800 · 1 € = US\$ 1\.2000 \(BCE\)/.test(F1));
  await p.fill(q('.z-reg [data-yr="eur"]'),'20,000'); await p.dispatchEvent(q('.z-reg [data-yr="eur"]'),'input');
  await p.click(q('.z-reg [data-y="pgOk"][data-med="banco"]')); await p.waitForTimeout(200);
  ok('no deja pagar más euros de los que faltan',await p.evaluate(id=>!(_z27Reg()[id]||[]).length&&/Son más euros/.test((document.getElementById('z26Toast')||{}).innerText||''),be2));
  await p.fill(q('.z-reg [data-yr="eur"]'),'4,000'); await p.dispatchEvent(q('.z-reg [data-yr="eur"]'),'input');
  await p.fill(q('.z-reg [data-yr="m"]'),'4,850'); await p.dispatchEvent(q('.z-reg [data-yr="m"]'),'input');
  ok('si escribes los dólares, muestra a qué tasa pagaste',await p.evaluate(()=>/pagaste a 1\.2125/.test(document.querySelector('#z13Det .z-reg [data-yr="fxT"]').textContent)));
  await p.click(q('.z-reg [data-y="pgOk"][data-med="banco"]')); await p.waitForTimeout(300);
  const E=()=>p.evaluate(id=>{ const c=_v3Cp('pago:elx'), x=_z27Vista(c).L.find(y=>y.l.id===id); return {t:x.e.t,m:x.l.m,pend:+x.e.pend.toFixed(2),eP:x.l.eurPag,eR:x.l.eurRest,reg:(_z27Reg()[id]||[]).map(r=>[r.f,r.m,r.eur,r.fx])}; },be2);
  const E1=await E();
  ok('pago parcial: € 4,000 = US$ 4,850; faltan € 6,000 × 1.25 ('+JSON.stringify(E1)+')',E1.t==='Parcial'&&JSON.stringify(E1.reg)==='[["2026-10-29",4850,4000,1.2125]]'&&E1.eR===6000&&E1.m===12350&&E1.pend===7500);
  ok('el aviso dice euros, dólares y lo que falta',await p.evaluate(()=>/€ 4,000\.00 · US\$ 4,850\.00 · Banco · faltan € 6,000\.00/.test((document.getElementById('z26Toast')||{}).innerText||'')));
  ok('Planes: "faltan € 6,000.00" en la cuota',await p.evaluate(id=>/faltan € 6,000\.00/.test(document.querySelector('#z13Det tr[data-id="'+id+'"]').innerText),be2));
  await p.evaluate(()=>{ const b=document.querySelector('#z26Toast button'); if(b) b.click(); }); await p.waitForTimeout(300);
  const E2=await E();
  ok('Deshacer quita el pago ('+JSON.stringify(E2)+')',E2.t==='Programada'&&!E2.reg.length&&E2.m===12500);
  const E3=await p.evaluate(id=>{ const c=_v3Cp('pago:elx'); const r=z27Pagar(c.id,id,{f:'2026-10-30',medio:'banco'}); const x=_z27Vista(_v3Cp('pago:elx')).L.find(y=>y.l.id===id), g=(_z27Reg()[id]||[]).map(r=>[r.m,r.eur]);
    while((_z27Reg()[id]||[]).length) z27Quitar(id,0); return {r,t:x.e.t,g}; },be2);
  ok('pagar sin decir euros (Control, Excel) paga los euros que faltan ('+JSON.stringify(E3)+')',E3.r&&E3.t==='Pagada'&&JSON.stringify(E3.g)==='[[12500,10000]]');
  await p.evaluate(()=>renderPlanes()); await p.waitForTimeout(100);
  await p.fill(q('input[data-z225="eur"]'),'8,000'); await p.dispatchEvent(q('input[data-z225="eur"]'),'change'); await p.waitForTimeout(300);
  const ED=await p.evaluate(id=>{ const c=_v3Cp('pago:elx'), l=_v3Lin(c,c.act).find(x=>x.id===id), g=(_v2Plan('pago:elx').log||[]).slice(-1)[0]||{}; return {eur:l.eur,m:l.m,log:g.k+' '+g.de+'→'+g.a,txt:_z213Txt(g)}; },be2);
  ok('cambiar los euros en Planes cambia los dólares y queda en el historial ('+JSON.stringify(ED)+')',ED.eur===8000&&ED.m===10000&&ED.log==='eur 10000→8000'&&ED.txt==='€ 10,000.00 → € 8,000.00');
  await p.evaluate(()=>{ const b=document.querySelector('#z26Toast button'); if(b) b.click(); }); await p.waitForTimeout(300);
  ok('Deshacer vuelve a € 10,000',await p.evaluate(id=>{ const c=_v3Cp('pago:elx'); return _v3Lin(c,c.act).find(x=>x.id===id).eur===10000; },be2));

  /* ---- Excel de trabajo: la trae; la tasa que se movió no es un cambio ---- */
  ok('el Excel de trabajo la trae',await p.evaluate(()=>_z215Lista().some(o=>o.key==='pago:elx'&&o.lado==='Le pago')));
  const XN=await p.evaluate(()=>{ const wb=XLSX.read(new Uint8Array(XLSX.write(zpxLibro(),{type:'array',bookType:'xlsx'})),{type:'array'});
    const t=CONFIG.eurusd['2026-10-30']; CONFIG.eurusd['2026-10-30']=1.4; const X=zpxComparar(wb); CONFIG.eurusd['2026-10-30']=t; return {n:X.n,pl:X.planes.map(P=>P.c.id).join(',')}; });
  ok('Excel: bajarlo y subirlo con otra tasa euro-dólar no cambia nada; la cuota sin fecha no se toma como quitada ('+XN.n+' '+XN.pl+')',XN.n===0);
  const XC=await p.evaluate(()=>{ const c0=_v3Cp('pago:elx'), act0=c0.act, al=_v3Lin(c0,act0).find(l=>l.sub==='ALFA').id;
    const wb=XLSX.read(new Uint8Array(XLSX.write(zpxLibro(),{type:'array',bookType:'xlsx'})),{type:'array'});
    const Pg=XLSX.utils.sheet_to_json(wb.Sheets['Pagos'],{header:1,raw:true,defval:''}), fila=Pg.find((r,i)=>i>0&&r.some(x=>(''+x).indexOf(al)>=0)); if(!fila) return {sin:1};
    fila[2]+=7; wb.Sheets['Pagos']=XLSX.utils.aoa_to_sheet(Pg); const X=zpxComparar(wb); ZPX.prev=X; zpxAplicar();
    const c=_v3Cp('pago:elx'), L=_v3Lin(c,c.act), be=L.find(l=>l.sub==='BETA')||{};
    return {nueva:c.act!==act0,alfa:(L.find(l=>l.sub==='ALFA')||{}).f,eur:be.eur,ord:be.ord,m:be.m,kwn:L.filter(l=>l.sub==='KWN').length,sinF:L.filter(l=>!l.f).map(l=>l.m).join(),n:L.length}; });
  ok('Excel con otra cuota movida: acuerdo nuevo; la de Beta sigue en euros y la sin fecha sigue ('+JSON.stringify(XC)+')',XC.nueva&&XC.alfa==='2026-11-16'&&XC.eur===10000&&XC.ord==='B-9'&&XC.m===12500&&XC.kwn===4&&XC.sinF==='2500'&&XC.n===6);
  await p.evaluate(()=>{ z26Deshacer(); }); await p.waitForTimeout(200);
  const X4=await p.evaluate(async()=>{ const EJ=await _cargarExcelJS(), buf=await _z214Libro(EJ,_z214Datos()).xlsx.writeBuffer(), wb=XLSX.read(new Uint8Array(buf),{type:'array'});
    const t=CONFIG.eurusd['2026-10-30']; CONFIG.eurusd['2026-10-30']=1.4; const X0=zpxComparar(wb); CONFIG.eurusd['2026-10-30']=t;
    const R=XLSX.utils.sheet_to_json(wb.Sheets['Le pago'],{header:1,raw:true,defval:'',blankrows:true}), h=R.findIndex(r=>(''+r[0]).trim()==='Proveedor'), H=R[h].map(x=>(''+x).trim()), im=H.indexOf('Monto'), ic=H.indexOf('Concepto');
    const sinF=R.some(r=>/10 % llegada/.test(''+r[ic])), fb=R.find(r=>/^BETA ·/.test(''+r[ic])), fa=R.find(r=>/^ALFA ·/.test(''+r[ic])); fb[im]=+fb[im]+500; fa[im]=+fa[im]+1;
    wb.Sheets['Le pago']=XLSX.utils.aoa_to_sheet(R); const X=zpxComparar(wb);
    return {v214:!!X0.v214,n0:X0.n,sinF,n:X.n,cu:X.cuotas.map(o=>o.T.c.slice(0,6)+':'+Object.keys(o.ap).join('')),av:X.avisos.filter(s=>/euros/.test(s)).length}; });
  ok('Excel de trabajo (v2.14): trae la cuota sin fecha y otra tasa no cambia nada; el monto en dólares de la de euros no se cambia, avisa ('+JSON.stringify(X4)+')',
    X4.v214&&X4.n0===0&&X4.sinF&&X4.n===1&&JSON.stringify(X4.cu)==='["ALFA ·:m"]'&&X4.av===1);

  /* ---- repetir no duplica; una clave fija no sirve ---- */
  await p.evaluate(async P=>{ window.ZT_PENDIENTE=[{id:'z225-c',titulo:'prueba',resumen:'',pasos:P}]; await ztPendiente();
    window.ZT_PENDIENTE=[{id:'z225-d',titulo:'prueba',resumen:'',pasos:[{tipo:'provTab',nombre:'mala',k:'china',n:'X'},{tipo:'provTab',nombre:'mala 2',k:'Con Espacio',n:'X'}]}]; await ztPendiente(); },P2);
  await cerrar();
  const R=await p.evaluate(()=>{ const c=_v3Cp('pago:elx'); return {provs:Object.keys(PLANES.provs).join(','),L:_v3Lin(c,c.act).length,ords:PLANES.provs.elx.ordenes.length,subs:Object.keys(PLANES.provs.elx.subs).length,acr:Object.keys(_Z221ACR).join(',')}; });
  ok('repetir no duplica cuentas, cuotas ni órdenes ('+JSON.stringify(R)+')',R.provs==='elx'&&R.L===6&&R.ords===4&&R.subs===3);
  ok('una clave fija o mala no se usa ('+R.acr+')',R.acr==='china,magnum,tiba,finkargo,fijos,elx');

  /* ---- guardar, recargar; un estado sin ella la quita ---- */
  const G=await p.evaluate(s=>{ const st=serializeState(); applyState(JSON.parse(st)); refreshAll(); const c=_v3Cp('pago:elx'), a={n:c&&c.n,L:c?_v3Lin(c,c.act).length:0,eur:c?_v3Lin(c,c.act).find(l=>l.sub==='BETA').m:0,tasas:Object.keys(CONFIG.eurusd||{}).length};
    applyState(JSON.parse(s)); refreshAll(); P14.acre='elx'; renderPorPagar(); return Object.assign(a,{fuera:!_v3Cp('pago:elx'),acr:Object.keys(_Z221ACR).join(','),ks:Object.keys(_V3PROV).join(','),acre:P14.acre}); },RESP);
  ok('se guarda y se recarga igual ('+JSON.stringify({n:G.n,L:G.L,eur:G.eur,tasas:G.tasas})+')',G.n==='Electro Demo'&&G.L===6&&G.eur===12500&&G.tasas===3);
  ok('con un estado que no la tiene, desaparece y Proveedores vuelve a China ('+G.acr+' · '+G.acre+')',G.fuera&&G.acr==='china,magnum,tiba,finkargo,fijos'&&G.ks==='eagle,nexus,comp'&&G.acre==='china');

  const llaves1=await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','));
  ok('no agrega llaves al estado',llaves0===llaves1);
  ok('sin errores en la página'+(errs.length?' ('+errs.slice(0,3).join(' | ')+')':''),errs.length===0);
  console.log('\n'+n+' OK · '+f+' fallas'); await b.close(); process.exit(f?1:0);
})();
