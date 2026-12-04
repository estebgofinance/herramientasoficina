/* v2.17 · El cliente del grupo en dos cuentas: Minigranjas (pedidos y estaciones) y Extras (Finkargo, túnel, préstamos).
   Cada cuenta con sus líneas y sus abonos; "Registrar abono" y "Cobrado" van a una sola; PDF y Excel con las dos.
   Finkargo con el fondo de garantías en la cuota del capital. Pasos "fink" y "ecLinea" de la actualización preparada.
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
  await p.evaluate(()=>{ try{ rosAplicar(); }catch(e){} TRMOF['2026-10-30']={v:4000,f:'oficial',desde:'2026-10-30',hasta:'2026-11-03'}; });
  const llaves0=await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','));

  /* 1 · cada línea a su cuenta */
  const A=await p.evaluate(()=>{ const c=_ecClientes().find(x=>esInterno(x)), T0=ecTotales(c);
    ECX.push({id:'ecxpr1',cliente:c,pedido:'Pedido 9 Cox',equipo:'Estación',proyecto:'PRUEBA',etd:'',valor:1000,abonado:0,vence:'',nota:''});
    ECX.push({id:'ecxpr2',cliente:c,tipo:'cargo',pedido:'Préstamo prueba',equipo:'',proyecto:'',etd:'',valor:2000,abonado:0,vence:'2026-10-01',nota:'',tercero:'',pagoT:false});
    fkSync(); const R=_z217Res(c);
    const mg=_z217Con('mg',()=>ecFilas(c).filas), ex=_z217Con('ex',()=>ecFilas(c).filas);
    return {c,eqMg:mg.filter(x=>x.tipo==='eq').length,eqTot:ecFilas(c).filas.filter(x=>x.tipo==='eq').length,cox:mg.some(x=>x.k==='ecxpr1'),pre:ex.some(x=>x.k==='ecxpr2'),
      fk:ex.some(x=>x.x&&x.x.fink),suma:Math.abs(R.mg.valor+R.ex.valor-R.tot.valor)<0.01&&Math.abs(R.mg.saldo+R.ex.saldo-R.tot.saldo)<0.01,
      otro:_z217Con('ex',()=>ecFilas('Enexa S.A.S').filas.length)===ecFilas('Enexa S.A.S').filas.length,t0:T0.valor+3000-R.tot.valor}; });
  ok('el cliente del grupo es '+A.c+'; sus pedidos y la estación Cox van a Minigranjas ('+A.eqMg+' de '+A.eqTot+' pedidos)',A.c&&A.eqMg===A.eqTot&&A.eqMg>0&&A.cox);
  ok('el préstamo y el cargo de Finkargo van a Extras',A.pre&&A.fk);
  ok('las dos cuentas suman el total del cliente, y los demás clientes no se parten',A.suma&&A.otro&&Math.abs(A.t0)<0.01);

  /* 2 · Finkargo: fondo con el capital y cuota 1 pagada (paso "fink") */
  const B=await p.evaluate(()=>{ const op=FINK.ops.find(o=>o.asume), t0=fkTotal(op), c1=fkCuotas(op)[0].total;
    const r=_ztpFink({tipo:'fink',nombre:'x',op:op.id,fondoEn:'capital',pagadas:[1]}); const Q=fkCuotas(op), u=Q[Q.length-1];
    const x=ECX.find(r=>r.fink===op.id); const p2={tipo:'fink',nombre:'otra',op:op.id,fondoEn:'capital',pagadas:[1]}; const r2=_ztpFink(p2);
    return {r,r2,n2:p2.nombre,igual:Math.abs(fkTotal(op)-t0)<0.01,c1:Q[0].total,c1a:c1,fondo:op.fondo,giro:op.giroFee,int1:op.cuotas[0].interes,pag:Q[0].pagada,
      ult:u.total,ultC:_fkConcepto(u),c1C:_fkConcepto(Q[0]),ecx:x.cuotas.map(q=>q.monto).join('|'),qs:Q.map(q=>q.total).join('|')}; });
  ok('el fondo de garantías pasa de la cuota 1 a la del capital, sin cambiar el total ('+B.c1a+' → '+B.c1+')',B.r&&B.igual&&Math.abs(B.c1-(B.int1+B.giro))<0.01&&/fondo de garantías/.test(B.ultC)&&/giro/.test(B.c1C)&&!/fondo/.test(B.c1C));
  ok('la cuota 1 queda pagada y el estado de cuenta del cliente muestra las mismas cuotas',B.pag&&B.ecx===B.qs);
  ok('repetir el paso no cambia nada ('+B.n2+')',!B.r2&&/ya estaba así/.test(B.n2));

  /* 3 · abonos: cada uno se queda en su cuenta */
  const C=await p.evaluate(()=>{ const c=_ecClientes().find(x=>esInterno(x));
    const a1={id:'ecapr1',cliente:c,fecha:'2026-10-29',usd:2500,cta:'ex',nota:'prueba'}; ecAbonoAplicar(c,a1,null); ECA.push(a1);
    const a2={id:'ecapr2',cliente:c,fecha:'2026-10-29',usd:777,nota:'prueba'}; ecAbonoAplicar(c,a2,null); ECA.push(a2);
    const k=a=>a.aplicado.map(x=>_z217CtaK(x.k)).join(',');
    const pre=ecFilas(c).filas.find(x=>x.k==='ecxpr2');
    return {k1:k(a1),k2:k(a2),c2:a2.cta,pre:pre.abonado,ex:_z217Eca(c,'ex').filter(a=>a.cliente===c).map(a=>a.id).join(','),mg:_z217Eca(c,'mg').some(a=>a.id==='ecapr1')}; });
  ok('un abono a Extras solo paga líneas de Extras (lo más vencido: el préstamo, '+C.pre+')',/^(ex,?)+$/.test(C.k1)&&C.pre===2000);
  ok('un abono sin cuenta va a Minigranjas',/^(mg,?)+$/.test(C.k2)&&C.c2==='mg');
  ok('cada cuenta lista solo sus abonos ('+C.ex+')',/ecapr1/.test(C.ex)&&!/ecapr2/.test(C.ex)&&!C.mg);
  /* "Registrar abono" en pantalla, mirando Extras */
  await p.evaluate(()=>{ navTo('clientes'); ECSEL=_ecClientes().find(x=>esInterno(x)); Z217.vista='mg'; if(typeof Z221!=='undefined') Z221.mas['cli:'+ECSEL]=true; renderClientes(); }); await p.waitForTimeout(150); /* v2.22: lo de antes va en Movimientos › Más opciones */
  const D0=await p.evaluate(()=>({bar:!!document.getElementById('z217'),tabs:document.querySelectorAll('[data-z217="vista"]').length,pr:!!document.querySelector('#clDetail details.pr28'),
    nom:document.querySelector('#clDetail .ec8-name').textContent}));
  await p.click('[data-z217="vista"][data-v="ex"]'); await p.waitForTimeout(150);
  const D1=await p.evaluate(()=>({nom:document.querySelector('#clDetail .ec8-name').textContent,pr:!!document.querySelector('#clDetail details.pr28'),
    ab:(document.querySelector('#clDetail .ec8-abono b')||{}).textContent||'',eq:/Ningún pedido de China/.test(document.getElementById('clDetail').innerHTML)}));
  ok('pantalla: arriba las dos cuentas; Minigranjas con sus precios ('+D0.nom+')',D0.bar&&D0.tabs===2&&D0.pr&&/Minigranjas/.test(D0.nom));
  ok('pantalla: Extras sin precios de pedidos ni equipos vacíos ('+D1.nom+' · '+D1.ab+')',/Extras/.test(D1.nom)&&!D1.pr&&!D1.eq&&/Extras/.test(D1.ab));
  if(await p.$('#z221c [data-z221="abono"]')){ await p.click('#z221c [data-z221="abono"]'); await p.waitForTimeout(100); } /* v2.21: el formulario va plegado; "Registrar abono" lo abre */
  await p.fill('#ecaMonto','150'); await p.fill('#ecaNota','prueba pantalla');
  await p.evaluate(()=>{ const b=[...document.querySelectorAll('#clDetail .ec8-abono button')].find(x=>/Aplicar/.test(x.textContent)); b.click(); }); await p.waitForTimeout(200);
  const D2=await p.evaluate(()=>{ const a=ECA.find(x=>x.nota==='prueba pantalla'); return a?{cta:a.cta,k:a.aplicado.map(x=>_z217CtaK(x.k)).join(',')}:null; });
  ok('"Registrar abono" mirando Extras queda en Extras',D2&&D2.cta==='ex'&&/^(ex,?)+$/.test(D2.k));

  /* 4 · "Cobrado" en una cuota del plan: a la cuenta de su concepto */
  const E=await p.evaluate(()=>{ const c=_ecClientes().find(x=>esInterno(x)), cp=_v3Cp('cobro:'+c);
    _z27Crear(cp,[{f:'2026-11-05',m:333,c:'Finkargo'},{f:'2026-11-05',m:444,c:'Trackers'}],'Plan prueba v2.17',true);
    const L=_v3Lin(_v3Cp(cp.id),_v3Cp(cp.id).act), fk=L.find(l=>l.c==='Finkargo'), tr=L.find(l=>l.c==='Trackers');
    Z2132.cuota=fk.id; const a=z27Cobrar(cp.id,{m:333,f:'2026-10-30',nota:'x'}); Z2132.cuota=tr.id; const b2=z27Cobrar(cp.id,{m:444,f:'2026-10-30',nota:'y'}); Z2132.cuota=null;
    return {a:a&&a.cta,b:b2&&b2.cta,ak:a?a.aplicado.map(x=>_z217CtaK(x.k)).join(','):''}; });
  ok('"Cobrado" en la cuota de Finkargo va a Extras; la de Trackers, a Minigranjas',E.a==='ex'&&E.b==='mg'&&/^(ex,?)+$/.test(E.ak));

  /* 5 · pasar una línea, línea nueva, paso "ecLinea" */
  const F=await p.evaluate(()=>{ const c=_ecClientes().find(x=>esInterno(x)), en=s=>_z217Con(s,()=>ecFilas(c).filas.some(x=>x.k==='ecxpr1'));
    z217Mover('ecxpr1','ex'); const a=en('ex')&&!en('mg'); z217Mover('ecxpr1','mg'); const b2=en('mg');
    const k0=ecFilas(c).filas.find(x=>x.tipo==='eq').k; z217Mover(k0,'ex'); const c1=_z217CtaK(k0); z217Mover(k0,'mg'); const c2=_z217CtaK(k0);
    Z217.vista='ex'; ecCargoAdd(c); const nx=ECX[ECX.length-1]; Z217.vista='mg'; ecLineaAdd(c); const nm=ECX[ECX.length-1];
    const p1={tipo:'ecLinea',nombre:'t',cliente:c,pedido:'Túnel de viento prueba',valor:4900,vence:'2026-11-26',cargo:true,cta:'ex',dup:'t[uú]nel'}, r1=_ztpEcLinea(p1), p2=Object.assign({},p1,{nombre:'otra'}), r2=_ztpEcLinea(p2);
    const t=ECX.find(x=>x.pedido==='Túnel de viento prueba');
    return {a,b:b2,c1,c2,nx:nx.cta+'/'+nx.tipo,nm:nm.cta,r1,r2,n2:p2.nombre,t:t&&_z217CtaX(t)+'/'+t.valor+'/'+t.tipo}; });
  ok('"Pasar una línea" la cambia de cuenta y la devuelve (también un pedido)',F.a&&F.b&&F.c1==='ex'&&F.c2==='mg');
  ok('"+ cargo" mirando Extras y "+ producto" mirando Minigranjas quedan en esa cuenta ('+F.nx+', '+F.nm+')',F.nx==='ex/cargo'&&F.nm==='mg');
  ok('paso "ecLinea": agrega el túnel a Extras una sola vez ('+F.t+' · '+F.n2+')',F.r1&&!F.r2&&F.t==='ex/4900/cargo'&&/ya estaba/.test(F.n2));

  /* 6 · PDF y Excel con las dos cuentas */
  const G=await p.evaluate(async()=>{ const c=_ecClientes().find(x=>esInterno(x)), h=_ecPdfHTML(c), h2=_ecPdfHTML('Enexa S.A.S');
    const X=await _cargarExcelJS(); const wb=_ecLibro(c,X), wb2=_ecLibro('Enexa S.A.S',X); await wb.xlsx.writeBuffer();
    const R=_z217Res(c), res=wb.getWorksheet('Resumen');
    return {secs:(h.match(/class="z217s/g)||[]).length,dos:/Dos cuentas/.test(h)&&/Cuenta 2/.test(h)&&/Extras /.test(h)&&/Minigranjas/.test(h),
      cierre:(h.match(/<\/html>/g)||[]).length,body:(h.match(/<body>/g)||[]).length,fondo:/se paga con el capital/.test(h),otro:!/z217/.test(h2),
      hojas:wb.worksheets.map(w=>w.name).join(' | '),hojas2:wb2.worksheets.map(w=>w.name).join(' | '),res:res&&Math.abs(res.getCell('D6').value-Math.round(R.mg.saldo*100)/100)<0.01}; });
  ok('PDF: resumen de las dos y cada cuenta completa, en un solo documento',G.secs===2&&G.dos&&G.cierre===1&&G.body===1&&G.fondo);
  ok('PDF de otro cliente sin cambios',G.otro);
  ok('Excel: hoja Resumen y las hojas de cada cuenta ('+G.hojas+')',/^Resumen \| Minigranjas \| Minigranjas · fecha a fecha \| Minigranjas · abonos \| Extras .+ \| Extras .+ · fecha a fecha \| Extras .+ · abonos$/.test(G.hojas)&&G.res);
  ok('Excel de otro cliente sin cambios ('+G.hojas2+')',/^Estado de cuenta \| Fecha a fecha \| Abonos$/.test(G.hojas2));

  /* 7 · paquete y estado */
  const H=await p.evaluate(async()=>{ window.ZT_PENDIENTE=[{id:'prueba-217',titulo:'Prueba v2.17',resumen:'x',pasos:[{tipo:'ecLinea',nombre:'Línea',cliente:'Enexa S.A.S',pedido:'Prueba 217',valor:10}]}];
    const h=await ztPendiente(); const h2=await ztPendiente(); return {h:h&&h.length,h2,anot:!!(CONFIG.cambios||{})['pendiente:prueba-217'],x:ECX.filter(x=>x.pedido==='Prueba 217').length}; });
  ok('el paquete con "ecLinea" se aplica una vez y queda anotado',H.h===1&&H.h2===null&&H.anot&&H.x===1);
  const I=await p.evaluate(()=>{ const s=serializeState(); applyState(JSON.parse(s)); refreshAll(); const c=_ecClientes().find(x=>esInterno(x));
    return {keys:Object.keys(JSON.parse(serializeState())).sort().join(','),ex:_z217Con('ex',()=>ecFilas(c).filas.some(x=>x.k==='ecxpr2'))}; });
  ok('no hay llaves nuevas y las cuentas sobreviven guardar y abrir',I.keys===llaves0&&I.ex);
  ok('sin errores de página'+(errs.length?': '+errs.slice(0,2).join(' | '):''),errs.length===0);
  console.log('\n'+n+' OK · '+f+' fallas'); await b.close(); process.exit(f?1:0);
})();
