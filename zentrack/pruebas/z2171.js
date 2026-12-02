/* v2.17.1 · Libres por asignar (Cuentas) y pasos nuevos de la actualización preparada: asignar, ecpCuotas, ecpLimpiar,
   abonoLineas, credito y "ecLinea" con id y cuotas; el orden dentro de un paquete (primero asignar y cuotas, al final los abonos).
   Hoy fijado en 30-oct-2026. Usa RESP.json, DATOS.json, DET23.xlsx y OR23.xlsx (fuera del repo). Cifras inventadas. */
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
  const CLI='Enexa S.A.S';

  /* 1 · asignar: un pedido sin abonos de Enexa queda libre; otro libre pasa a Enexa con precio */
  const A=await p.evaluate(CLI=>{ const sin=e=>{ const r=ECP[kOf(e)]||{}; return !((+r.abonado||0)>0.005||(r.cuotas||[]).some(q=>(+q.abonado||0)>0.005)); };
    const e1=EQ.find(e=>e.cliente===CLI&&sin(e)&&precioVenta(e)>0)||EQ.find(e=>e.cliente==='Solenium'&&sin(e)&&precioVenta(e)>0);
    const k1=kOf(e1), de=e1.cliente;
    const r1=_ztpAsignar({tipo:'asignar',nombre:'a',pedidos:[{k:k1,cliente:'Por asignar'}]});
    const libre=EQ.filter(e=>e.cliente==='Por asignar').map(kOf), sale=!ecFilas(de).filas.some(x=>x.k===k1), mio=MIO.cli[k1];
    const r2=_ztpAsignar({tipo:'asignar',nombre:'b',pedidos:[{k:k1,cliente:CLI,precio:12345.67}]});
    const e1b=EQ.find(e=>kOf(e)===k1), entra=ecFilas(CLI).filas.some(x=>x.k===k1);
    const antes=!!(CONFIG.cambios||{})['v2171:eq:'+k1];
    return {k1,de,r1,libre:libre.includes(k1),sale,mio,r2,cli:e1b.cliente,precio:precioVenta(e1b),entra,antes}; },CLI);
  ok('"asignar": el pedido queda libre ("Por asignar", a mano) y sale del estado de cuenta ('+A.k1+')',A.r1&&A.libre&&A.sale&&A.mio==='Por asignar');
  ok('"asignar": vuelve a un cliente con su precio y entra a su estado de cuenta; lo de antes queda guardado',A.r2&&A.cli===CLI&&A.precio===12345.67&&A.entra&&A.antes);

  /* 2 · Cuentas › Libres por asignar */
  await p.evaluate(k=>{ _ztpAsignar({tipo:'asignar',nombre:'c',pedidos:[{k,cliente:'Por asignar'}]}); navTo('clientes'); renderClientes(); },A.k1); await p.waitForTimeout(150);
  const B0=await p.evaluate(()=>({it:!!document.querySelector('#clList [data-z2171="abrir"]'),pend:[...document.querySelectorAll('#clList .cl-item.pend')].some(x=>/Por asignar/.test(x.textContent))}));
  await p.click('#z221L [data-z2171="abrir"]'); await p.waitForTimeout(150); /* v2.21: la lista de la izquierda se oculta; es una fila de la tabla de arriba */
  const B1=await p.evaluate(k=>({t:document.querySelector('#clDetail .ec8-name').textContent,fila:!!document.querySelector('#clDetail select[data-k="'+k+'"]')}),A.k1);
  await p.selectOption('#clDetail select[data-k="'+A.k1+'"]',CLI); await p.waitForTimeout(200);
  const B2=await p.evaluate(k=>({cli:EQ.find(e=>kOf(e)===k).cliente,mio:MIO.cli[k]}),A.k1);
  ok('Cuentas muestra "Libres por asignar" (en vez del enlace viejo "Por asignar")',B0.it&&!B0.pend);
  ok('al abrirlo lista el equipo libre con su selector ('+B1.t+')',/Libres por asignar/.test(B1.t)&&B1.fila);
  ok('"Asignar a…" lo pasa al cliente y queda como decisión manual',B2.cli===CLI&&B2.mio===CLI);

  /* 3 · un paquete completo: cuotas, línea con id, plan, abonos amarrados, limpiar y crédito, en orden */
  const C=await p.evaluate(async([CLI,k1])=>{ const e=EQ.find(x=>kOf(x)===k1); ECP[k1]={};
    if(_v3Cp('cobro:'+CLI).act==='base') _z27Crear(_v3Cp('cobro:'+CLI),[{f:'2026-12-20',m:50,c:'Base prueba'}],'Plan prueba',true);
    const k=kOf(e), cp=_v3Cp('cobro:'+CLI);
    const P={id:'prueba-2171',titulo:'Prueba v2.17.1',resumen:'x',pasos:[
      {tipo:'abonoLineas',nombre:'abono',cliente:CLI,cp:'cobro:'+CLI,fecha:'2026-10-30',cop:4000000,trm:4000,nota:'prueba',cuota:{f:'2026-11-02',dest:'Cuota prueba'},aplicar:[{k:'ecxpr2171',i:1,monto:600},{k,i:0,monto:400}]},
      {tipo:'ecpCuotas',nombre:'cuotas',k,cuotas:[{concepto:'50 %',monto:400,vence:'2026-10-20'},{concepto:'50 %',monto:precioVenta(e)-400,vence:'2026-12-20'}]},
      {tipo:'ecLinea',nombre:'linea',id:'ecxpr2171',cliente:CLI,pedido:'Prueba 2171',cuotas:[{concepto:'a',monto:100,vence:'2026-10-01'},{concepto:'b',monto:600,vence:'2026-11-02'}]},
      {tipo:'ajustePlan',nombre:'plan',cp:'cobro:'+CLI,agregar:[{f:'2026-11-02',dest:'Cuota prueba',m:1000}]},
      {tipo:'credito',nombre:'credito',cliente:'Solenium',fecha:'2026-10-29',usd:500,nota:'Crédito de prueba'},
      {tipo:'ecpLimpiar',nombre:'limpiar',k:'Eaglerise|NOEXISTE'}]};
    window.ZT_PENDIENTE=[P]; const h=await ztPendiente();
    const x=ECX.find(r=>r.id==='ecxpr2171'), a=ECA.find(r=>r.cliente===CLI&&r.fecha==='2026-10-30'&&Math.abs(r.usd-1000)<0.01);
    const lin=_v3Lin(_v3Cp(cp.id),_v3Cp(cp.id).act).find(l=>l.c==='Cuota prueba'), est=_z27Vista(_v3Cp(cp.id)).L.find(y=>y.l.c==='Cuota prueba');
    const cr=ECA.find(r=>r.via==='credito'&&r.nota==='Crédito de prueba');
    const cob=_z2132Cobro(_v3Cp('cobro:Solenium')).abonos.some(r=>r.via);
    window.ZT_PENDIENTE=[Object.assign({},P,{id:'prueba-2171b'})]; await ztPendiente();
    const dupA=ECA.filter(r=>r.cliente===CLI&&r.fecha==='2026-10-30'&&Math.abs(r.usd-1000)<0.01).length, dupC=ECA.filter(r=>r.via==='credito'&&r.nota==='Crédito de prueba').length;
    const q=(ECP[k].cuotas||[]);
    return {h:h&&h.length,xv:x&&x.valor,xab:x&&x.cuotas[1].abonado,q0:q[0]&&q[0].abonado,ap:a&&a.aplicado.map(z=>z.k+':'+z.i+':'+z.monto).join(','),cuota:a&&lin&&a.cuota===lin.id,est:est&&est.e.t,
      cr:cr&&cr.usd,crAp:cr&&cr.aplicado.length>0,cob,dupA,dupC,k}; },[CLI,A.k1]);
  ok('el paquete corre en orden: primero cuotas, línea y plan; al final el abono ('+C.ap+')',C.h===6&&C.xv===700&&C.xab===600&&C.q0===400);
  ok('"abonoLineas": el abono queda amarrado a su cuota del plan, que sale Cobrada ('+C.est+')',C.cuota&&C.est==='Cobrada');
  ok('"credito": abona sin ser plata (no cuenta como cobro del plan)',C.cr===500&&C.crAp&&!C.cob);
  ok('repetir el paquete no duplica el abono ni el crédito',C.dupA===1&&C.dupC===1);
  const D=await p.evaluate(k=>{ const r1=_ztpEcpCuotas({tipo:'ecpCuotas',nombre:'x',k,cuotas:[{concepto:'otra',monto:1,vence:'2026-12-01'}]});
    const e=EQ.find(x=>x.cliente==='Por asignar'||true), k2='Eaglerise|LIMPIAR'; ECP[k2]={cuotas:[{concepto:'a',monto:5,vence:'',abonado:0}]};
    const r2=_ztpEcpLimpiar({tipo:'ecpLimpiar',nombre:'y',k:k2}), sin=!ECP[k2].cuotas; ECP[k2]={cuotas:[{concepto:'a',monto:5,vence:'',abonado:5}]};
    const p3={tipo:'ecpLimpiar',nombre:'z',k:k2}, r3=_ztpEcpLimpiar(p3); delete ECP[k2];
    return {r1,r2,sin,r3,n3:p3.nombre}; },C.k);
  ok('"ecpCuotas" no toca un pedido que ya tiene abonos; "ecpLimpiar" solo quita cuotas sin abonos',!D.r1&&D.r2&&D.sin&&!D.r3&&/todavía tiene abonos/.test(D.n3));
  ok('no hay llaves nuevas en el estado',await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','))===llaves0);
  ok('sin errores de página'+(errs.length?': '+errs.slice(0,2).join(' | '):''),errs.length===0);
  console.log('\n'+n+' OK · '+f+' fallas'); await b.close(); process.exit(f?1:0);
})();
