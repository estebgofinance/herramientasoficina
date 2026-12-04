/* v2.16 → v2.18 · Los ajustes de Planes › Semana (otra semana, mover a una semana escogida, monto parcial, pagada, traer lo
   vencido, fijos) siguen igual, ahora desde el Control del Tablero (Planes › Semana desapareció: 2a del 24-nov), y cuadran con la Caja.
   Hoy fijado en 30-oct-2026 (semana del 26-oct), TRM oficial 4,000. Usa RESP.json, DATOS.json, DET23.xlsx y OR23.xlsx (fuera del repo). Cifras inventadas. */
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
  await p.evaluate(()=>{ try{ rosAplicar(); }catch(e){} TRMOF['2026-10-30']={v:4000,f:'oficial',desde:'2026-10-30',hasta:'2026-11-03'}; });
  const llaves0=await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','));
  const CP='cobro:Enexa S.A.S';
  await p.evaluate(CP=>{ CXP.tiba={corte:'2026-10-28',tipo:'Excel',anticipos:[],facturas:[
      {id:'T1',empresa:'TIBA',fecha:'2026-09-01',vence:'2026-11-03',saldo:4000000,moneda:'COP'},
      {id:'T2',empresa:'TIBA',fecha:'2026-09-01',vence:'2026-12-15',saldo:1500,moneda:'USD'}]};
    REGLAS.tiba={tipo:'alVencer'}; Object.keys(CXPMIO).filter(k=>/^(tiba|magnum):/.test(k)).forEach(k=>delete CXPMIO[k]);
    CONFIG.monedas={'pago:tiba':'COP','fijos':'COP'};
    GASTOS=(GASTOS||[]).filter(g=>g.id!=='gprueba'); GASTOS.push({id:'gprueba',rubro:'Arriendo prueba',grupo:'Oficina',monto:2000000,moneda:'COP',periodicidad:'mensual',dia:4,desde:'2026-11-04',hasta:'',nota:'',porIdentificar:false});
    let c=_v3Cp(CP); _z27Crear(c,[{f:'2026-11-05',m:1000,c:'Trackers'},{f:'2026-10-20',m:500,c:'Vieja'}],'Plan prueba',true); c=_v3Cp(CP);
    _ztpCuotas({tipo:'cuotas',nombre:'x',cp:CP,lineas:[{f:'2026-11-04',dest:'Shelters',cop:8000000}]}); },CP);
  /* helpers en la página: el Control abierto en un circuito y una semana */
  await p.evaluate(()=>{ window._ver=(cid,i)=>{ navTo('hoy'); Z218.sel=cid; Z218.i=i; Z218.pend=null; _z218Pintar(); };
    window._r=t=>Z218.rows.findIndex(o=>(o.con||'').indexOf(t)>=0);
    window._en=(cid,i,t)=>{ _ver(cid,i); return _r(t)>=0; };
    window._chg=(el,v)=>{ el.value=v; el.dispatchEvent(new Event('change',{bubbles:true})); };
    window._monto=(t,v)=>{ const r=_r(t); _chg(document.querySelector('#z218 input[data-z218="m"][data-r="'+r+'"]'),v); };
    window._cuadra=i=>{ const D=_z216Datos(i); let mal=[]; ['COP','USD',''].forEach(b=>['c','p'].forEach(d=>{ const s=D.out.filter(o=>o.bol===b&&o.dir===d).reduce((a,o)=>a+o.v,0), t=d==='c'?D.tot[b].e:D.tot[b].s; if(Math.abs(s-t)>1) mal.push(b+d+': '+Math.round(s)+' vs '+Math.round(t)); })); return mal; }; });

  /* ---- el Control en la semana siguiente ---- */
  const A=await p.evaluate(()=>({t1:_en('c:pago:tiba',1,'Factura T1'),tr:_en('c:cobro:Enexa S.A.S',1,'Trackers'),sh:_r('Shelters')>=0,sem:/data-z216="vista"/.test(_z213Seg())}));
  ok('Planes › Semana ya no está: su lugar es el Control del Tablero',!A.sem);
  ok('la semana trae la factura de TIBA (regla) y las cuotas del acuerdo de Enexa, en pesos y en dólares',A.t1&&A.tr&&A.sh);
  const A2=await p.evaluate(()=>[0,1,2,3].map(i=>_cuadra(i)));
  ok('cada semana suma lo mismo que la Caja por moneda'+(A2.flat().length?' · '+A2.flat().slice(0,3).join(' · '):''),A2.every(x=>x.length===0));

  /* ---- › en una factura: fecha a mano +7, con Deshacer ---- */
  const B=await p.evaluate(()=>{ _ver('c:pago:tiba',1); document.querySelector('#z218 [data-z218="mv"][data-r="'+_r('Factura T1')+'"][data-d="1"]').click();
    const pf=(CXPMIO['tiba:T1']||{}).planFecha, sigue=_en('c:pago:tiba',1,'Factura T1'), alla=_en('c:pago:tiba',2,'Factura T1');
    z26Deshacer(); const vuelve=!(CXPMIO['tiba:T1']||{}).planFecha; return {pf,sigue,alla,vuelve,aqui:_en('c:pago:tiba',1,'Factura T1')}; });
  ok('› en la factura la pone a mano el 10-nov y sale de esta semana ('+B.pf+')',B.pf==='2026-11-10'&&!B.sigue&&B.alla);
  ok('Deshacer la devuelve',B.vuelve&&B.aqui);

  /* ---- arrastrar a la semana que escojas (cuota del acuerdo) ---- */
  await p.evaluate(()=>_ver('c:cobro:Enexa S.A.S',1));
  const rT=await p.evaluate(()=>_r('Trackers'));
  await p.dragAndDrop('#z218 .z218-r[data-z218r="'+rT+'"]','#z218 [data-z218="wk"][data-w="4"]'); await p.waitForTimeout(300);
  const C=await p.evaluate(CP=>{ const c=_v3Cp(CP), l=_v3Lin(c,c.act).find(x=>x.c==='Trackers');
    const log=(_v2Plan(CP).log||[]).some(e=>e.k==='f'); return {f:l&&l.f,log,fuera:!_en('c:cobro:Enexa S.A.S',1,'Trackers')}; },CP);
  ok('arrastrar la cuota del jueves 5-nov a la semana del 23-nov la deja el jueves 26-nov, con su nota ('+C.f+')',C.f==='2026-11-26'&&C.log&&C.fuera);
  await p.evaluate(()=>z26Deshacer());

  /* ---- monto parcial: pasar el resto a la semana siguiente ---- */
  const D=await p.evaluate(CP=>{ _ver('c:cobro:Enexa S.A.S',1); _monto('Trackers','400'); document.querySelector('#z218 [data-z218="pasar"]').click();
    const c=_v3Cp(CP), L=_v3Lin(c,c.act).filter(x=>/^Trackers/.test(x.c||'')).map(l=>l.f+' '+l.c+' '+Math.round(l.m)).sort(); z26Deshacer();
    _ver('c:cobro:Enexa S.A.S',1); _monto('Shelters','3,000,000'); document.querySelector('#z218 [data-z218="pasar"]').click();
    const c2=_v3Cp(CP), L2=_v3Lin(c2,c2.act).filter(x=>/^Shelters/.test(x.c||'')).map(l=>l.f+' '+(l.mon||'')+' '+(l.cop||'')).sort(); z26Deshacer();
    return {L,L2}; },CP);
  ok('monto parcial en dólares: US$ 400 esta semana y US$ 600 la siguiente ('+D.L.join(' / ')+')',D.L.join('|')==='2026-11-05 Trackers 400|2026-11-12 Trackers · resto 600');
  ok('monto parcial en pesos: COP 3,000,000 y COP 5,000,000 la siguiente, en pesos ('+D.L2.join(' / ')+')',D.L2.join('|')==='2026-11-04 COP 3000000|2026-11-11 COP 5000000');

  /* ---- factura: parcial y pagada ---- */
  const E=await p.evaluate(()=>{ _ver('c:pago:tiba',1); _monto('Factura T1','1,500,000'); const solo=!document.querySelector('#z218 [data-z218="dejar"]'); document.querySelector('#z218 [data-z218="pasar"]').click(); const m=CXPMIO['tiba:T1']||{};
    const P=_z215Bol(), t=P.B.COP.L.find(x=>x.key==='pago:tiba'); const r={solo,partes:JSON.stringify(m.partes),pf:m.planFecha,w1:Math.round(t.w[1]),w2:Math.round(t.w[2])}; z26Deshacer();
    _ver('c:pago:tiba',1); document.querySelector('#z218 [data-z218="pag"][data-r="'+_r('Factura T1')+'"]').click(); const q=CXPMIO['tiba:T1']||{}; r.pag=!!q.pagada&&!!q.pagadaF;
    _ver('c:pago:tiba',1); r.fuera=!Z218.rows.some(o=>(o.con||'').indexOf('Factura T1')>=0&&!o.ya); z26Deshacer(); return r; });
  ok('factura en partes: COP 1,500,000 esta semana y COP 2,500,000 la siguiente ('+E.w1+' / '+E.w2+'); en una factura no hay "Dejar así"',E.w1===1500000&&E.w2===2500000&&E.pf==='2026-11-10'&&E.solo);
  ok('"Pagada" desde el Control la marca pagada con su fecha',E.pag&&E.fuera);

  /* ---- un fijo a otra semana, sin cambiar el fijo ---- */
  const F=await p.evaluate(()=>{ _ver('fijos',1); const r=_r('Oficina'), o=Z218.rows[r]; if(!o||!o.ed) return {sin:true};
    const occ=o.ed.occ, gid=o.ed.gid, m=o.m, w0=_z215Bol().B.COP.s[1]; document.querySelector('#z218 [data-z218="mv"][data-r="'+r+'"][data-d="1"]').click();
    const G=(GASTOS||[]).find(x=>x.id===gid), mv=G&&G.mover&&G.mover[occ]; _ver('fijos',2); const nota=Z218.rows.some(x=>/era el/.test(x.con||''));
    const w1=_z215Bol().B.COP.s[1]; z26Deshacer(); const G2=(GASTOS||[]).find(x=>x.id===gid); return {mv,nota,baja:Math.round(w0-w1),m:Math.round(m*1.004),limpio:!(G2&&G2.mover)}; });
  ok('un fijo pasa a la semana siguiente solo esa vez y la Caja baja lo mismo ('+(F.sin?'no encontré el fijo':F.mv+' · baja '+F.baja)+')',!F.sin&&F.mv==='2026-11-11'&&F.nota&&Math.abs(F.baja-F.m)<=2&&F.limpio);

  /* ---- traer lo vencido de un cliente: soltarlo en una semana ---- */
  await p.evaluate(()=>_ver('c:cobro:Enexa S.A.S',1));
  const rV=await p.evaluate(()=>_r('Vieja')), caja0=await p.evaluate(()=>_z215Bol().B.USD.e[1]);   /* v2.19: un cliente sin moneda va cuota por cuota (esta, en dólares) */
  if(rV>=0) await p.dragAndDrop('#z218 .z218-r[data-z218r="'+rV+'"]','#z218 [data-z218="wk"][data-w="1"]');
  await p.waitForTimeout(300);
  const G=await p.evaluate(([CP,c0])=>{ const c=_v3Cp(CP), l=_v3Lin(c,c.act).find(x=>x.c==='Vieja'); return {f:l&&l.f,sube:Math.round(_z215Bol().B.USD.e[1]-c0)}; },[CP,caja0]);
  ok('lo vencido de un cliente sale en su panel y, al soltarlo en una semana, la Caja lo cuenta ('+JSON.stringify(G)+')',rV>=0&&G.f==='2026-11-03'&&G.sube===500);

  /* ---- desde la Caja ---- */
  const H=await p.evaluate(()=>{ navTo('caja'); const th=document.querySelectorAll('#v-caja .z216-th'); if(th[3]) th[3].click(); return {n:th.length,i:Z218.i,on:document.getElementById('v-hoy').classList.contains('on'),hay:!!document.getElementById('z218')}; });
  ok('clic en una semana de la Caja abre el Control del Tablero en esa semana ('+H.n+' semanas)',H.n===12&&H.i===3&&H.on&&H.hay);
  ok('no hay llaves nuevas en el estado',await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','))===llaves0);
  ok('sin errores de página'+(errs.length?': '+errs.slice(0,2).join(' | '):''),errs.length===0);
  console.log('\n'+n+' OK · '+f+' fallas'); await b.close(); process.exit(f?1:0);
})();
