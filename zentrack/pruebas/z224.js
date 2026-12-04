/* v2.24 · Proveedores de China nuevos, por datos. Un paso preparado "provNuevo" agrega un proveedor de China (en dólares)
   que desde ahí vive en PLANES.provs y sale igual que Eaglerise y Nexus: Planes, Caja (por semana y por moneda),
   Proveedores › China, Excel de trabajo. Su plan entra con PLANES_V y una cuota sin fecha ("cuotaSinFecha") queda
   "Por confirmar" y no cuenta en la Caja. Repetir la actualización no duplica nada; un estado sin el proveedor lo quita.
   Hoy fijado en 30-oct-2026, TRM oficial 4,000. Usa RESP.json, DATOS.json, DET23.xlsx y OR23.xlsx (fuera del repo). Cifras y nombres inventados. */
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
  const RESP=fs.readFileSync(__dirname+'/RESP.json','utf8');
  await p.evaluate(s=>{applyState(JSON.parse(s));refreshAll();},RESP);
  await p.evaluate(()=>navTo('config')); await p.waitForTimeout(100);
  await p.setInputFiles('#pkFile','DATOS.json'); await p.waitForFunction(()=>PKPREV&&PKPREV.res,null,{timeout:10000}); await p.evaluate(()=>pkAplicar());
  await p.setInputFiles('#v2File',['DET23.xlsx','OR23.xlsx']);
  await p.waitForFunction(()=>WIZ&&WIZ.loaded,null,{timeout:30000});
  await p.evaluate(()=>{ WIZ.work.forEach(w=>{ if(!(''+w.proj).trim()) w.proj='(sin nombre)'; }); wizGo(2); wizGo(3); wizGo(4); wizApprove(); }); await p.waitForTimeout(800);
  await p.evaluate(()=>{ try{ rosAplicar(); }catch(e){} TRMOF['2026-10-30']={v:4000,f:'oficial',desde:'2026-10-30',hasta:'2026-11-03'}; CONFIG.monedas={}; });
  const llaves0=await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','));
  const A0=await p.evaluate(()=>{ const X=p14Calc('pago'); return {ks:Object.keys(_V3PROV).join(','),cp:!!_v3Cp('pago:kwn'),c1:X.R.china.v[1],c3:X.R.china.v[3],usd1:(_z215Bol().B.USD.s||[])[1]||0}; });
  ok('antes: solo Eaglerise, Nexus y Componentes ('+A0.ks+')',A0.ks==='eagle,nexus,comp'&&!A0.cp);

  /* ---- la actualización preparada: proveedor nuevo, su plan y una cuota sin fecha ---- */
  const LIN=[{fecha:'2026-11-02',monto:12345.60,dest:'PO-77 · Placas x 300 · Anticipo 100 %'},{fecha:'2026-11-02',monto:1000.00,dest:'PO-78 · Sensores x 10 · Anticipo 100 %'},
             {fecha:'2026-11-16',monto:7000.40,dest:'PO-77 · Ensamble 40 %'}];
  const PASOS=[{tipo:'provNuevo',nombre:'Kowloon Demo: proveedor nuevo',k:'kwn',n:'Kowloon Demo',razon:'Kowloon Demo Ltd.',pais:'China',desde:'2026-10-30'},
    {tipo:'json',nombre:'Kowloon Demo: plan',obj:{tipo:'zentrack-datos',version:1,datos:{PLANES_V:[{cp:'pago:kwn',ref:'kwn-prueba',nombre:'Órdenes 30-oct',fecha:'2026-10-30',origen:'Acordado',activar:true,lineas:LIN}]}}},
    {tipo:'cuotaSinFecha',nombre:'Kowloon Demo: 10 % a la llegada',cp:'pago:kwn',m:2500,dest:'PO-77 · 10 % llegada (por confirmar)'}];
  await p.evaluate(async P=>{ window.ZT_PENDIENTE=[{id:'z224-a',titulo:'prueba',resumen:'',pasos:P}]; await ztPendiente(); },PASOS); await p.waitForTimeout(300);
  for(let i=0;i<3;i++) await p.evaluate(()=>{ const b=document.querySelector('#z26Dlg button'); if(b) b.click(); });
  const A=await p.evaluate(()=>{ const c=_v3Cp('pago:kwn'); if(!c) return {no:1}; const L=_v3Lin(c,c.act);
    return {n:c.n,act:c.act,enCaja:c.enCaja,dir:c.dir,baseT:c.baseT,prov:PLANES.provs.kwn,L:L.map(l=>[l.f||'',l.m,l.c]),acr:_Z221ACR.china.indexOf('pago:kwn')>=0,mon:_z215Mon('pago:kwn'),usd:_z213SoloUsd(c),
      vers:(_v2Plan('pago:kwn').versiones||[]).length}; });
  ok('el proveedor nuevo queda como uno de China, en dólares ('+JSON.stringify({n:A.n,prov:A.prov,mon:A.mon})+')',A.n==='Kowloon Demo'&&A.dir==='p'&&A.prov&&A.prov.razon==='Kowloon Demo Ltd.'&&A.prov.mon==='USD'&&A.mon==='USD'&&A.usd&&A.acr);
  ok('su plan entra activo con las 3 cuotas con fecha y la sin fecha ('+JSON.stringify(A.L)+')',A.enCaja&&A.act!=='base'&&A.act!=='a'&&A.L.length===4
    &&A.L.filter(l=>l[0]).map(l=>l[1]).join()==='12345.6,1000,7000.4'&&A.L.some(l=>!l[0]&&l[1]===2500&&/llegada/.test(l[2])));
  ok('no dice "Fechas de Andrés": no viene de Andrés',A.baseT==='');

  /* ---- la Caja: suma lo programado; lo sin fecha no cuenta ---- */
  const C=await p.evaluate(()=>{ const X=p14Calc('pago'), B=_z215Bol().B, fu=B.USD.L.find(x=>x.key==='pago:kwn'), fs=B[''].L.find(x=>x.key==='pago:kwn');
    return {c1:X.R.china.v[1],c3:X.R.china.v[3],pl:(X.chPlan.kwn||[]).slice(0,4),it:X.R.china.it[1].filter(x=>/Kowloon/.test(x.txt)).map(x=>[x.txt,x.usd]),tot:(X.chPlan.kwn||[]).reduce((a,v)=>a+v,0),
      usdFila:fu?fu.w.slice(0,4):null,sinMon:!!fs,usd1:B.USD.s[1]}; });
  ok('Caja: la semana del 2-nov sale US$ 13,345.60 más a China, la del 16-nov 7,000.40 ('+JSON.stringify(C.pl)+')',Math.abs(C.c1-A0.c1-13345.6)<0.01&&Math.abs(C.c3-A0.c3-7000.4)<0.01
    &&Math.abs(C.pl[1]-13345.6)<0.01&&Math.abs(C.pl[3]-7000.4)<0.01);
  ok('el detalle dice a quién va ('+JSON.stringify(C.it)+')',C.it.length===1&&C.it[0][0]==='Tu giro a Kowloon Demo (plan)');
  ok('la cuota sin fecha no cuenta en la Caja (total '+C.tot+')',Math.abs(C.tot-20346)<0.01);
  ok('Caja por moneda: va en dólares, no en "sin moneda" ('+JSON.stringify(C.usdFila)+')',!!C.usdFila&&Math.abs(C.usdFila[1]-13345.6)<0.01&&!C.sinMon&&Math.abs(C.usd1-A0.usd1-13345.6)<0.01);
  await p.evaluate(()=>{ navTo('caja'); P14._monUser=true; P14.mon='usd'; P14.abre={entra:true,sale:true,china:true}; _p14Repintar(); }); await p.waitForTimeout(300);
  const CF=await p.evaluate(()=>{ const t=document.querySelector('#z26Caja'); if(!t) return null; const r=[...t.querySelectorAll('tr')].find(x=>/^Kowloon Demo/.test(x.querySelector('td.cp')?x.querySelector('td.cp').textContent.trim():''));
    return r?r.textContent.replace(/\s+/g,' ').trim().slice(0,90):''; });
  ok('Caja › China tiene su fila ('+CF+')',!!CF&&/13,346|13,345/.test(CF));

  /* ---- Planes: encabezado en US$, sin "según Andrés"; la sin fecha dice "Por confirmar" ---- */
  await p.evaluate(()=>{ navTo('planes'); Z213.cp='pago:kwn'; renderPlanes(); }); await p.waitForTimeout(300);
  const PL=await p.evaluate(()=>{ const d=document.querySelector('#z13Det'); return d?d.innerText.replace(/\s+/g,' '):''; });
  ok('Planes: el proveedor en US$ y sin "según Andrés"',/^Kowloon Demo US\$ Le pago/.test(PL)&&!/según Andrés/.test(PL)&&!/sin moneda/.test(PL));
  ok('Planes: la cuota sin fecha va aparte y dice "Por confirmar"',/Sin fecha 2,500 USD 2,500 Por confirmar/.test(PL));
  ok('Planes: las con fecha siguen "Programada"',(PL.match(/Programada/g)||[]).length===3);

  /* ---- Proveedores › China y el Excel de trabajo ---- */
  await p.evaluate(()=>{ P14.acre='china'; navTo('proveedores'); }); await p.waitForTimeout(400);
  const PV=await p.evaluate(()=>document.body.innerText.replace(/\s+/g,' '));
  ok('Proveedores › China lo muestra con sus giros',/Kowloon Demo · PO-77 · Placas x 300 · Anticipo 100 % 12,345\.60/.test(PV));
  ok('el Excel de trabajo lo trae',await p.evaluate(()=>_z215Lista().some(o=>o.key==='pago:kwn'&&o.lado==='Le pago'&&o.que==='Giros a China')));

  /* ---- pagar: en dólares, como todo lo de China ---- */
  const PG=await p.evaluate(()=>{ const c=_v3Cp('pago:kwn'), x=_z27Vista(c).L.find(y=>y.l.m===1000); const r=z27Pagar(c.id,x.l.id,{m:1000,f:'2026-10-30',medio:'banco'});
    const g=(_z27Reg()[x.l.id]||[])[0]||{}, e=_z27Vista(_v3Cp('pago:kwn')).L.find(y=>y.l.id===x.l.id).e; return {r:!!r,m:g.m,cop:g.cop||null,t:e.t}; });
  ok('pagar una cuota la deja Pagada en dólares ('+JSON.stringify(PG)+')',PG.r&&PG.m===1000&&!PG.cop&&PG.t==='Pagada');

  /* ---- repetir no duplica; una clave que ya existe no sirve ---- */
  await p.evaluate(async P=>{ window.ZT_PENDIENTE=[{id:'z224-b',titulo:'prueba',resumen:'',pasos:P}]; await ztPendiente();
    window.ZT_PENDIENTE=[{id:'z224-c',titulo:'prueba',resumen:'',pasos:[{tipo:'provNuevo',nombre:'mala',k:'eagle',n:'Otro'},{tipo:'provNuevo',nombre:'mala 2',k:'Con Espacio',n:'X'}]}]; await ztPendiente(); },PASOS);
  for(let i=0;i<3;i++) await p.evaluate(()=>{ const b=document.querySelector('#z26Dlg button'); if(b) b.click(); });
  const R=await p.evaluate(()=>{ const c=_v3Cp('pago:kwn'); return {provs:Object.keys(PLANES.provs).join(','),vers:(_v2Plan('pago:kwn').versiones||[]).length,L:_v3Lin(c,c.act).length,eagle:_V3PROV.eagle,ks:Object.keys(_V3PROV).join(',')}; });
  ok('repetir la actualización no duplica ni el proveedor, ni el plan, ni la cuota sin fecha ('+JSON.stringify(R)+')',R.provs==='kwn'&&R.vers===A.vers&&R.L===4);
  ok('una clave que ya existe o no sirve no se agrega',R.eagle==='Eaglerise'&&R.ks==='eagle,nexus,comp,kwn');

  /* ---- se guarda, se recarga, y un estado sin él lo quita ---- */
  const G=await p.evaluate(s=>{ const st=serializeState(); applyState(JSON.parse(st)); refreshAll(); const c=_v3Cp('pago:kwn'), a={n:c&&c.n,L:c?_v3Lin(c,c.act).length:0};
    applyState(JSON.parse(s)); refreshAll(); const X=p14Calc('pago'); return Object.assign(a,{fuera:!_v3Cp('pago:kwn'),ks:Object.keys(_V3PROV).join(','),acr:_Z221ACR.china.join(','),nom:!_PC_NOM.kwn,ch:!X.chPlan.kwn}); },RESP);
  ok('se guarda y se recarga igual ('+G.n+', '+G.L+' cuotas)',G.n==='Kowloon Demo'&&G.L===4);
  ok('con un estado que no lo tiene, desaparece de todas las vistas ('+G.ks+' · '+G.acr+')',G.fuera&&G.ks==='eagle,nexus,comp'&&G.acr==='pago:eagle,pago:nexus,pago:comp'&&G.nom&&G.ch);

  const llaves1=await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','));
  ok('no agrega llaves al estado',llaves0===llaves1);
  ok('sin errores en la página'+(errs.length?' ('+errs.slice(0,3).join(' | ')+')':''),errs.length===0);
  console.log('\n'+n+' OK · '+f+' fallas'); await b.close(); process.exit(f?1:0);
})();
