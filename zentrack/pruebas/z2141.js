/* v2.14.1 · Actualización preparada: pasos "cuotas" (agrega cuotas al acuerdo vigente, también en pesos) y
   "ecxCuotas" (reprograma una línea de otros productos del estado de cuenta y la saca de standby).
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
  ok('versión v2.25 arriba',await p.evaluate(()=>document.getElementById('verTag').textContent.trim()==='v2.25'));
  await p.evaluate(s=>{applyState(JSON.parse(s));refreshAll();},fs.readFileSync(__dirname+'/RESP.json','utf8'));
  await p.evaluate(()=>navTo('config')); await p.waitForTimeout(100);
  await p.setInputFiles('#pkFile','DATOS.json'); await p.waitForFunction(()=>PKPREV&&PKPREV.res,null,{timeout:10000}); await p.evaluate(()=>pkAplicar());
  await p.setInputFiles('#v2File',['DET23.xlsx','OR23.xlsx']);
  await p.waitForFunction(()=>WIZ&&WIZ.loaded,null,{timeout:30000});
  await p.evaluate(()=>{ WIZ.work.forEach(w=>{ if(!(''+w.proj).trim()) w.proj='(sin nombre)'; }); wizGo(2); wizGo(3); wizGo(4); wizApprove(); }); await p.waitForTimeout(800);
  await p.evaluate(()=>{ try{ rosAplicar(); }catch(e){} TRMOF['2026-10-30']={v:4000,f:'oficial',desde:'2026-10-30',hasta:'2026-11-03'}; });
  const llaves0=await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','));
  const E='Enexa S.A.S', CP='cobro:Enexa S.A.S';

  /* ---- "cuotas" en un cliente sin acuerdo propio: no hace nada y lo dice ---- */
  const A=await p.evaluate(CP=>{ const c=_v3Cp(CP), paso={tipo:'cuotas',nombre:'Enexa: cuotas',cp:CP,lineas:[{f:'2026-11-27',dest:'Shelters',cop:4000000}]};
    const r=_ztpCuotas(paso); return {act:c.act,r,nom:paso.nombre}; },CP);
  ok('sin acuerdo propio no agrega nada y el paso lo dice ('+A.nom+')',A.act==='base'&&A.r===false&&/no tiene acuerdo propio/.test(A.nom));

  /* ---- con acuerdo vigente: agrega en pesos y en dólares, con nota, y renombra ---- */
  const B=await p.evaluate(CP=>{ let c=_v3Cp(CP); _z27Crear(c,[{f:'2026-11-05',m:1000,c:'Trackers'}],'Plan trackers',true); c=_v3Cp(CP);
    const paso={tipo:'cuotas',nombre:'Enexa: shelters e inversor',cp:CP,renombrar:'Plan trackers, shelters e inversor',lineas:[
      {f:'2026-11-27',dest:'Shelters ZF · 80 % a la firma',cop:8000000},{f:'2026-12-27',dest:'Shelter China · 40 %',cop:2000000},
      {f:'2026-12-10',dest:'Inversor · 50 %',m:475},{f:'2026-12-24',dest:'Inversor · 50 %',m:475}]};
    const r1=_ztpCuotas(paso); c=_v3Cp(CP); const L=_v3Lin(c,c.act), raw=id=>_z213Raw(c,c.act,id);
    const s=L.find(l=>l.f==='2026-11-27'), i1=L.find(l=>l.f==='2026-12-10');
    const v=(_v2Plan(CP).versiones||[]).find(x=>x.id===c.act), log=(_v2Plan(CP).log||[]).filter(e=>e.k==='add').length;
    const r2=_ztpCuotas(JSON.parse(JSON.stringify(paso))); const L2=_v3Lin(_v3Cp(CP),c.act);
    return {r1,n:L.length,cop:s&&s.mon==='COP'&&s.cop===8000000&&Math.abs(s.m-2000)<0.01&&raw(s.id).dest==='Shelters ZF · 80 % a la firma',usd:i1&&!i1.mon&&Math.abs(i1.m-475)<0.01,
      nom:v&&v.nombre,log,r2,n2:L2.length}; },CP);
  ok('agrega 4 cuotas al acuerdo vigente: las de pesos quedan en pesos (COP 8,000,000 = US$ 2,000 a 4,000) y las de dólares en dólares',B.r1&&B.n===5&&B.cop&&B.usd);
  ok('cada cuota nueva deja su nota y el acuerdo queda con el nombre nuevo',B.log===4&&B.nom==='Plan trackers, shelters e inversor');
  ok('repetir el paso no duplica nada',B.r2===false&&B.n2===5);
  const Cj=await p.evaluate(()=>{ const X=p14Calc('pago'); const i=X.W.findIndex(w=>_p14Iso(w)<='2026-11-27'&&_p14Iso(addD(w,7))>'2026-11-27'); return {v:X.R.ext.v[i]}; });
  ok('la Caja cuenta la cuota de los shelters en su semana ('+Math.round(Cj.v)+')',Cj.v>=2000-0.5);

  /* ---- "ecxCuotas": reprograma la línea y la vuelve al estado de cuenta ---- */
  const D=await p.evaluate(E=>{ ECX=ECX||[]; ECX.push({id:'ecxprueba-1',cliente:E,pedido:'Inversor prueba',equipo:'Inversor',valor:1000,etd:'2026-10-20',standby:true,
      cuotas:[{concepto:'5 %',monto:50,vence:'2026-10-16',abonado:50},{concepto:'45 %',monto:450,vence:'2026-11-20',abonado:0},{concepto:'50 %',monto:500,vence:'2026-12-20',abonado:0}]});
    const enEC=()=>ecFilas(E).filas.some(f=>f.k==='ecxprueba-1');
    const antes=enEC(), mal={tipo:'ecxCuotas',nombre:'Inversor',cliente:E,pedido:'Inversor prueba',esperado:{valor:2000},standby:false,cuotas:[{concepto:'50 %',monto:475,vence:'2026-12-10'}]};
    const rMal=_ztpEcxCuotas(mal), x=ECX.find(o=>o.id==='ecxprueba-1'), igualMal=x.cuotas.length===3&&x.standby===true;
    const paso={tipo:'ecxCuotas',nombre:'Inversor',cliente:E,pedido:'Inversor prueba',esperado:{valor:1000},standby:false,
      cuotas:[{concepto:'50 % · semana del 10-dic',monto:475,vence:'2026-12-10'},{concepto:'50 % · 24-dic',monto:475,vence:'2026-12-24'}]};
    const r=_ztpEcxCuotas(paso), y=ECX.find(o=>o.id==='ecxprueba-1'), fila=ecFilas(E).filas.find(f=>f.k==='ecxprueba-1');
    const r2=_ztpEcxCuotas(JSON.parse(JSON.stringify(paso)));
    /* una cuota a medio abonar no se toca */
    ECX.push({id:'ecxprueba-2',cliente:E,pedido:'Otro',valor:100,cuotas:[{concepto:'a',monto:60,vence:'2026-10-16',abonado:30},{concepto:'b',monto:40,vence:'2026-11-16',abonado:0}]});
    const p3={tipo:'ecxCuotas',nombre:'Otro',cliente:E,pedido:'Otro',esperado:{valor:100},cuotas:[{concepto:'c',monto:70,vence:'2026-12-16'}]}, r3=_ztpEcxCuotas(p3);
    return {antes,rMal,igualMal,nomMal:mal.nombre,r,cu:y.cuotas.map(q=>q.monto+'@'+q.vence+'·'+q.abonado).join(' '),sb:!!y.standby,despues:!!fila,saldo:fila&&Math.round(fila.saldo),r2,r3,nom3:p3.nombre,
      cu3:ECX.find(o=>o.id==='ecxprueba-2').cuotas.length}; },E);
  ok('si el valor no es el esperado no toca la línea y el paso lo dice',D.rMal===false&&D.igualMal&&/no se cambió/.test(D.nomMal));
  ok('deja la cuota ya abonada y cambia las demás por 50 % y 50 % ('+D.cu+')',D.r&&D.cu==='50@2026-10-16·50 475@2026-12-10·0 475@2026-12-24·0');
  ok('sale de standby y vuelve al estado de cuenta (saldo '+D.saldo+')',!D.antes&&!D.sb&&D.despues&&D.saldo===950);
  ok('repetir el paso no cambia nada',D.r2===false);
  ok('una línea con una cuota a medio abonar no se toca',D.r3===false&&D.cu3===2&&/medio|abonos/.test(D.nom3));

  /* ---- el paquete completo: se aplica una vez, queda anotado y no se repite ---- */
  const P=await p.evaluate(async CP=>{ ECX=ECX.filter(o=>!/^ecxprueba/.test(o.id));
    window.ZT_PENDIENTE=[{id:'prueba-2141',titulo:'Prueba v2.14.1',resumen:'Cuotas nuevas.',pasos:[{tipo:'cuotas',nombre:'Cuota de prueba',cp:CP,lineas:[{f:'2027-01-27',dest:'Shelters ZF · 20 %',cop:4000000}]}]}];
    const h=await ztPendiente(); const c=_v3Cp(CP), hay=_v3Lin(c,c.act).filter(l=>l.f==='2027-01-27').length;
    const h2=await ztPendiente(); return {h,hay,anot:!!(CONFIG.cambios||{})['pendiente:prueba-2141'],h2,dlg:(document.querySelector('#z26Dlg')||{}).textContent||''}; },CP);
  ok('el paquete con "cuotas" se aplica al abrir, queda anotado y no se repite',P.h&&P.h.length===1&&P.hay===1&&P.anot&&P.h2===null&&/Prueba v2\.14\.1/.test(P.dlg));

  ok('no hay llaves nuevas en el estado',await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','))===llaves0);
  ok('sin errores de página'+(errs.length?': '+errs.slice(0,2).join(' | '):''),errs.length===0);
  console.log('\n'+n+' OK · '+f+' fallas'); await b.close(); process.exit(f?1:0);
})();
