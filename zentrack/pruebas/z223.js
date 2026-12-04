/* v2.23 · Pagos en pesos y TRM oficial de cada día. La TRM oficial se trae sola y llena todos los días (fin de semana:
   la vigente; si el navegador no puede, el servidor con trmOficial(n)). Una cuota en pesos se paga en pesos en el plan,
   la ficha, el Control y las actualizaciones: el registro guarda pesos, la TRM oficial de la fecha del pago y los dólares
   exactos; pagar lo que falta la salda sin pesos de más ni de menos. Los cobros abren en pesos. Los abonos de la ficha
   del cliente van en pesos con la TRM oficial de su fecha.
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
  ok('versión v2.23 arriba',await p.evaluate(()=>document.getElementById('verTag').textContent.trim()==='v2.23'));
  await p.evaluate(s=>{applyState(JSON.parse(s));refreshAll();},fs.readFileSync(__dirname+'/RESP.json','utf8'));
  await p.evaluate(()=>navTo('config')); await p.waitForTimeout(100);
  await p.setInputFiles('#pkFile','DATOS.json'); await p.waitForFunction(()=>PKPREV&&PKPREV.res,null,{timeout:10000}); await p.evaluate(()=>pkAplicar());
  await p.setInputFiles('#v2File',['DET23.xlsx','OR23.xlsx']);
  await p.waitForFunction(()=>WIZ&&WIZ.loaded,null,{timeout:30000});
  await p.evaluate(()=>{ WIZ.work.forEach(w=>{ if(!(''+w.proj).trim()) w.proj='(sin nombre)'; }); wizGo(2); wizGo(3); wizGo(4); wizApprove(); }); await p.waitForTimeout(800);
  await p.evaluate(()=>{ try{ rosAplicar(); }catch(e){} TRMOF['2026-10-30']={v:4000,f:'oficial',desde:'2026-10-30',hasta:'2026-11-03'}; CONFIG.monedas={};
    window._q=id=>'[data-id="'+CSS.escape(id)+'"]'; });
  const llaves0=await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','));

  /* ---- la TRM oficial de cada día, sola ---- */
  const FILAS=[['2026-10-31','2026-11-03','4000'],['2026-10-30','2026-10-30','4000'],['2026-10-29','2026-10-29','3950.5'],['2026-10-28','2026-10-28','3925.75'],['2026-10-24','2026-10-27','3900']]
    .map(([a,z,v])=>({vigenciadesde:a+'T00:00:00.000',vigenciahasta:z+'T00:00:00.000',valor:v,unidad:'COP'}));
  const T1=await p.evaluate(async L=>{ window._fx=[]; const f0=window.fetch; window.fetch=u=>{ window._fx.push(''+u); return Promise.resolve({json:()=>Promise.resolve(L)}); };
    const nn=await _z223Relleno(true); window.fetch=f0; const g=d=>TRMOF[d]&&TRMOF[d].v;
    return {nn,url:window._fx[0]||'',d24:g('2026-10-24'),d26:g('2026-10-26'),d27:g('2026-10-27'),d28:g('2026-10-28'),d29:g('2026-10-29'),d30:g('2026-10-30'),d01:g('2026-11-01'),
      dia:_z2132TrmDia('2026-10-25'),info:_z223TrmInfo('2026-10-26'),txt:_z223TrmTxt('2026-10-28',1000000)}; },FILAS);
  ok('trae las publicadas (unos 4 meses) y llena cada día de cada vigencia ('+JSON.stringify(T1)+')',/limit=100$/.test(T1.url)&&T1.nn>=10&&T1.d24===3900&&T1.d26===3900&&T1.d27===3900&&T1.d28===3925.75&&T1.d29===3950.5&&T1.d30===4000&&T1.d01===4000);
  ok('fin de semana: la vigente ese día; la herramienta la usa para esa fecha ('+T1.dia+', '+T1.txt+')',T1.dia===3900&&T1.info.ofi&&T1.info.v===3900&&/^TRM oficial del .*: 3,925\.75 · US\$ 254\.73$/.test(T1.txt));
  const T2=await p.evaluate(async()=>{ const f0=window.fetch; window.fetch=()=>Promise.reject(new Error('bloqueado'));
    window.google={script:{run:{_s:null,withSuccessHandler(fn){ this._s=fn; return this; },withFailureHandler(){ return this; },
      trmOficial(nn){ window._srv=nn; this._s(JSON.stringify([{vigenciadesde:'2026-10-20T00:00:00.000',vigenciahasta:'2026-10-20T00:00:00.000',valor:'3850.1'}])); },saveState(){} }}};
    let nn=0; try{ nn=await _z223Relleno(true); } finally { delete window.google; window.fetch=f0; }
    return {nn,srv:window._srv,v:TRMOF['2026-10-20']&&TRMOF['2026-10-20'].v}; });
  ok('si el navegador no puede, la pide al servidor (trmOficial con 100) ('+JSON.stringify(T2)+')',T2.srv===100&&T2.v===3850.1&&T2.nn===1);
  const T3=await p.evaluate(()=>{ const s=serializeState(); applyState(JSON.parse(s)); return TRMOF['2026-10-26']&&TRMOF['2026-10-26'].v; });
  ok('los días quedan guardados con el estado ('+T3+')',T3===3900);

  /* ---- Magnum: plan propio con cuotas en pesos ---- */
  await p.evaluate(()=>{ CXP.magnum=Object.assign({},CXP.magnum||{},{corte:'2026-10-30',facturas:[{id:'M101',empresa:'Magnum',fecha:'2026-10-01',vence:'2026-10-20',saldo:3500000,moneda:'COP'}]}); ZA.cache=null;
    PKPREV=Object.assign(pkLeer({tipo:'zentrack-datos',version:1,datos:{PLANES_V:[{cp:'pago:magnum',ref:'prueba-z223',nombre:'Plan prueba',fecha:'2026-10-30',origen:'Acordado',activar:true,lineas:[]}]}}),{archivo:'prueba'}); pkAplicar(); ZA.cache=null; });
  await p.evaluate(async()=>{ window.ZT_PENDIENTE=[{id:'z223-a',titulo:'prueba',resumen:'',pasos:[{tipo:'ajustePlan',nombre:'Magnum: cuotas de prueba',cp:'pago:magnum',
    agregar:[{f:'2026-10-27',dest:'Cuota A',cop:1200000},{f:'2026-10-30',dest:'Cuota B',cop:3000000},{f:'2026-11-06',dest:'Cuota C',cop:2000000}]}]}]; await ztPendiente(); });
  await p.waitForTimeout(300); for(let i=0;i<3;i++) await p.evaluate(()=>{ const b=document.querySelector('#z26Dlg button'); if(b) b.click(); });
  const ID=await p.evaluate(()=>{ const c=_v3Cp('pago:magnum'), o={}; _v3Lin(c,c.act).forEach(l=>{ const m=/Cuota ([ABC])/.exec(l.c||''); if(m) o[m[1]]=l.id; }); return o; });
  ok('las tres cuotas en pesos quedan en el plan de Magnum ('+Object.keys(ID).join('')+')',ID.A&&ID.B&&ID.C);
  const est=id=>p.evaluate(id=>{ const c=_v3Cp('pago:magnum'), x=_z27Vista(c).L.find(y=>y.l.id===id), l=_v3Lin(c,c.act).find(y=>y.id===id);
    return {t:x&&x.e.t,pend:x&&Math.round(x.e.pend*100)/100,falta:_z223Falta(c,l).cop,reg:(_z27Reg()[id]||[]).map(r=>({f:r.f,cop:r.cop,trm:r.trm,m:r.m,medio:r.medio,ok:Math.abs(r.m*r.trm-r.cop)<0.01}))}; },id);

  /* "Pagado" en el plan: en pesos, con la TRM oficial de la fecha */
  await p.evaluate(()=>{ navTo('planes'); Z213.cp='pago:magnum'; renderPlanes(); }); await p.waitForTimeout(200);
  await p.click('#z13Det [data-h="pag"]'+(await p.evaluate(id=>_q(id),ID.A))); await p.waitForTimeout(150);
  const F1=await p.evaluate(()=>{ const r=document.querySelector('#z13Det .z-reg'); return r?{pesos:r.dataset.z223==='pago',m:r.querySelector('[data-yr="m"]').value,lab:r.textContent,trm:(r.querySelector('[data-yr="trmT"]')||{}).textContent||''}:null; });
  ok('"Pagado" de una cuota en pesos abre en pesos, con lo que falta ('+(F1&&F1.m)+')',F1&&F1.pesos&&F1.m==='1,200,000'&&/Monto en pesos/.test(F1.lab));
  ok('y muestra la TRM oficial de la fecha del pago ('+(F1&&F1.trm)+')',F1&&/TRM oficial del .*: 4,000\.00 · US\$ 300\.00/.test(F1.trm));
  await p.fill('#z13Det .z-reg [data-yr="f"]','2026-10-28'); await p.dispatchEvent('#z13Det .z-reg [data-yr="f"]','change'); await p.waitForTimeout(80);
  const F2=await p.evaluate(()=>(document.querySelector('#z13Det .z-reg [data-yr="trmT"]')||{}).textContent||'');
  ok('al cambiar la fecha, la TRM pasa a la oficial de ese día ('+F2+')',/3,925\.75/.test(F2));
  await p.click('#z13Det .z-reg [data-y="pgOk"][data-med="banco"]'); await p.waitForTimeout(200);
  const A1=await est(ID.A);
  ok('el pago queda en pesos, con la TRM de su fecha y los dólares exactos ('+JSON.stringify(A1.reg)+')',A1.reg.length===1&&A1.reg[0].cop===1200000&&A1.reg[0].trm===3925.75&&A1.reg[0].f==='2026-10-28'&&A1.reg[0].medio==='banco'&&A1.reg[0].ok);
  ok('la cuota queda pagada exacta, sin pesos pendientes ('+JSON.stringify({t:A1.t,pend:A1.pend,falta:A1.falta})+')',A1.t==='Pagada'&&A1.pend<=0.005&&A1.falta===0);
  const R1=await p.evaluate(id=>{ const tr=document.querySelector('#z13Det tr'+_q(id)); return tr?tr.textContent:''; },ID.A);
  ok('la fila muestra la TRM con que se pagó ('+R1.replace(/\s+/g,' ').slice(0,90)+')',/TRM 3,925\.75/.test(R1));
  await p.evaluate(()=>z26Abrir('pago:magnum')); await p.waitForTimeout(200);
  const D1=await p.evaluate(()=>{ const d=document.getElementById('z26Dr'); return d?d.textContent.replace(/\s+/g,' '):''; });
  ok('"Pagos registrados" dice los pesos y la TRM',/COP 1,200,000/.test(D1)&&/TRM 3,925\.75/.test(D1));
  await p.evaluate(()=>{ try{ z26CerrarPop(); z26Cerrar(); }catch(e){} navTo('planes'); Z213.cp='pago:magnum'; renderPlanes(); }); await p.waitForTimeout(150);

  /* parcial en pesos con una TRM y el resto con otra: queda exacto */
  await p.evaluate(id=>z27Pagar('pago:magnum',id,{f:'2026-10-29',cop:1000000,medio:'banco',ref:'prueba'}),ID.B); await p.evaluate(()=>renderPlanes()); await p.waitForTimeout(150);
  const B1=await est(ID.B), RB=await p.evaluate(id=>{ const tr=document.querySelector('#z13Det tr'+_q(id)); return tr?tr.textContent.replace(/\s+/g,' '):''; },ID.B);
  ok('un pago parcial en pesos deja lo que falta exacto ('+B1.falta+') y la fila dice lo pagado en pesos',B1.falta===2000000&&B1.t!=='Pagada'&&/pagado COP 1,000,000/.test(RB));
  await p.click('#z13Det [data-h="pag"]'+(await p.evaluate(id=>_q(id),ID.B))); await p.waitForTimeout(150);
  const FB=await p.evaluate(()=>document.querySelector('#z13Det .z-reg [data-yr="m"]').value);
  await p.click('#z13Det .z-reg [data-y="pgOk"][data-med="finkargo"]'); await p.waitForTimeout(200);
  const B2=await est(ID.B);
  ok('el resto ('+FB+') a la TRM de hoy salda la cuota: COP 3,000,000 pagados en dos TRM distintas ('+JSON.stringify(B2.reg.map(r=>[r.cop,r.trm]))+')',FB==='2,000,000'&&B2.t==='Pagada'&&B2.falta===0&&B2.reg.length===2&&B2.reg[1].cop===2000000&&B2.reg[1].trm===4000&&B2.reg.every(r=>r.ok));
  /* no deja pagar de más */
  await p.click('#z13Det [data-h="pag"]'+(await p.evaluate(id=>_q(id),ID.C))); await p.waitForTimeout(150);
  await p.fill('#z13Det .z-reg [data-yr="m"]','2,500,000'); await p.click('#z13Det .z-reg [data-y="pgOk"][data-med="banco"]'); await p.waitForTimeout(150);
  const C0=await est(ID.C);
  ok('no deja pagar más de lo que falta',C0.reg.length===0);
  await p.evaluate(()=>{ Z27.pg=null; renderPlanes(); });

  /* el Control (y las actualizaciones) mandan dólares: si es todo lo que falta, son los pesos exactos */
  const C1=await p.evaluate(id=>{ const usd=_z213r2(2000000/_z213Trm()); const ok=z27Pagar('pago:magnum',id,{m:usd,f:_p14Iso(TODAY),medio:'banco',ref:'Control'}); const L=_z27Reg()[id]||[], r=L[L.length-1]||{};
    const out={ok,cop:r.cop,trm:r.trm}; z27Quitar(id,L.length-1); return out; },ID.C);
  ok('pagar desde el Control (en dólares) guarda los pesos exactos de la cuota ('+JSON.stringify(C1)+')',C1.ok&&C1.cop===2000000&&C1.trm===4000);

  /* ficha de Magnum: pago parcial en pesos con fecha de otro día */
  await p.evaluate(()=>document.querySelector('nav.tabs button[data-v="proveedores"]').click()); await p.waitForTimeout(300);
  await p.evaluate(()=>{ P14.acre='magnum'; renderPorPagar(); }); await p.waitForTimeout(200);
  await p.evaluate(()=>document.querySelector('#z222p [data-z222="tab"][data-t="mov"]').click()); await p.waitForTimeout(150);
  await p.evaluate(id=>{ const b=[...document.querySelectorAll('#z222p [data-z222="pagar"]')].find(x=>x.dataset.k===id); if(b) b.click(); },ID.C); await p.waitForTimeout(100);
  await p.fill('#z222fF','2026-10-29'); await p.fill('#z222fM','700,000'); await p.click('#z222p form[data-z222f="pago"] button[type="submit"]'); await p.waitForTimeout(200);
  const C2=await est(ID.C);
  ok('Registrar pago en la ficha guarda los pesos y la TRM de esa fecha ('+JSON.stringify(C2.reg)+', falta '+C2.falta+')',C2.reg.length===1&&C2.reg[0].cop===700000&&C2.reg[0].trm===3950.5&&C2.reg[0].ok&&C2.falta===1300000);

  /* ---- clientes ---- */
  const C=await p.evaluate(()=>_ecClientes().find(x=>esInterno(x)));
  await p.evaluate(()=>navTo('clientes')); await p.waitForTimeout(150);
  await p.evaluate(c=>selCliData(c),C); await p.waitForTimeout(200);
  await p.evaluate(()=>document.querySelector('#z222c [data-z222="tab"][data-t="mov"]').click()); await p.waitForTimeout(150);
  await p.evaluate(()=>document.querySelector('#z222c [data-z222="form"][data-v$=":abono"]').click()); await p.waitForTimeout(100);
  const AF=await p.evaluate(()=>({mon:(document.getElementById('z222fMon')||{}).value,t:(document.getElementById('z222fT')||{}).textContent||''}));
  ok('el abono de la ficha abre en pesos y dice la TRM oficial ('+JSON.stringify(AF)+')',AF.mon==='COP'&&/TRM oficial del .*4,000\.00/.test(AF.t));
  await p.fill('#z222fF','2026-10-29'); await p.dispatchEvent('#z222fF','change'); await p.waitForTimeout(60);
  const AT=await p.evaluate(()=>(document.getElementById('z222fT')||{}).textContent||'');
  await p.fill('#z222fM','3,950,500'); await p.fill('#z222fN','Abono en pesos'); await p.click('#z222c form[data-z222f="abono"] button[type="submit"]'); await p.waitForTimeout(200);
  const AB=await p.evaluate(()=>{ const a=ECA[ECA.length-1]; return {nota:a.nota,cop:a.cop,trm:a.trm,usd:a.usd,f:a.fecha,ap:Math.round((a.aplicado||[]).reduce((s,x)=>s+x.monto,0)*100)/100,reg:(CONFIG.ecHist||[]).slice(-1)[0].desp}; });
  ok('el abono en pesos queda con la TRM oficial de su fecha: COP 3,950,500 = US$ 1,000 ('+JSON.stringify(AB)+')',/3,950\.50/.test(AT)&&AB.nota==='Abono en pesos'&&AB.cop===3950500&&AB.trm===3950.5&&AB.usd===1000&&AB.f==='2026-10-29'&&Math.abs(AB.ap-1000)<0.01&&/COP 3,950,500/.test(AB.reg));
  await p.evaluate(()=>{ const b=document.querySelector('#z222c [data-z222="undo"]'); if(b) b.click(); }); await p.waitForTimeout(150);
  ok('y se deshace',await p.evaluate(()=>!ECA.some(a=>a.nota==='Abono en pesos')));

  /* "Cobrado" de una cuota en dólares abre en pesos; "USD" lo vuelve dólares */
  await p.evaluate(()=>{ navTo('planes'); Z213.cp='cobro:Solenium'; renderPlanes(); }); await p.waitForTimeout(200);
  const CU=await p.evaluate(()=>{ const c=_v3Cp('cobro:Solenium'), x=_z27Vista(c).L.filter(y=>y.e.pend>0.5&&!_z2132EsCop(y.l)).sort((a,b)=>_v3PorF(a.l,b.l))[0];
    return x?{id:x.l.id,pend:Math.round(x.e.pend*100)/100}:null; });
  if(CU){ await p.click('#z13Det [data-h="cob"]'+(await p.evaluate(id=>_q(id),CU.id))); await p.waitForTimeout(150);
    const K1=await p.evaluate(()=>{ const r=document.querySelector('#z13Det .z-reg'); return {mon:r.querySelector('[data-yr="mon"]').value,m:r.querySelector('[data-yr="m"]').value,trm:r.querySelector('[data-yr="trm"]').value}; });
    const esp=Math.round(CU.pend*4000).toLocaleString('en-US');
    ok('"Cobrado" de una cuota en dólares abre en pesos: lo que falta × TRM de hoy ('+JSON.stringify(K1)+' · '+esp+')',K1.mon==='COP'&&K1.m===esp&&+K1.trm===4000);
    await p.selectOption('#z13Det .z-reg [data-yr="mon"]','USD'); await p.waitForTimeout(60);
    const K2=await p.evaluate(()=>document.querySelector('#z13Det .z-reg [data-yr="m"]').value);
    await p.selectOption('#z13Det .z-reg [data-yr="mon"]','COP'); await p.waitForTimeout(60);
    const K3=await p.evaluate(()=>document.querySelector('#z13Det .z-reg [data-yr="m"]').value);
    ok('cambiar a USD vuelve el monto dólares y de nuevo a pesos ('+K2+' · '+K3+')',Math.abs(parseFloat(K2.replace(/,/g,''))-CU.pend)<0.01&&K3===esp);
    await p.click('#z13Det .z-reg [data-y="cbOk"]'); await p.waitForTimeout(200);
    const K4=await p.evaluate(()=>{ const a=ECA[ECA.length-1]; return {cop:a.cop,trm:a.trm,usd:a.usd}; });
    ok('el cobro queda en pesos con su TRM ('+JSON.stringify(K4)+')',K4.cop===Math.round(CU.pend*4000)&&K4.trm===4000&&Math.abs(K4.usd-CU.pend)<0.01); }
  else ok('hay una cuota en dólares de Solenium para cobrar',false);

  /* lo de antes sigue igual: un pago de China (en dólares) no se vuelve pesos */
  const CH=await p.evaluate(()=>{ const c=_v3Cp('pago:eagle'); if(!c) return {skip:true}; const x=_z27Vista(c).L.find(y=>y.e.pend>0.5); if(!x) return {skip:true};
    const r=z27Pagar(c.id,x.l.id,{m:10,f:_p14Iso(TODAY),medio:'banco'}); const L=_z27Reg()[x.l.id]||[], g=L[L.length-1]||{}; const o={r,m:g.m,cop:g.cop}; if(r) z27Quitar(x.l.id,L.length-1); return o; });
  ok('China sigue en dólares ('+JSON.stringify(CH)+')',CH.skip||(CH.r&&CH.m===10&&!CH.cop));
  const llaves1=await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','));
  ok('no agrega llaves al estado',llaves0===llaves1);
  ok('sin errores en la página'+(errs.length?' ('+errs.slice(0,3).join(' | ')+')':''),errs.length===0);
  console.log('\n'+n+' OK · '+f+' fallas'); await b.close(); process.exit(f?1:0);
})();
