/* v2.18 · Control (breakers) en el Tablero, debajo del sankey: tarjetas Entra/Sale, totales iguales a la Caja por moneda,
   panel con franja de 6 semanas, monto encima (bajar: pasar el resto o dejar así), mover con ‹ › y arrastrando, "Llegó plata",
   "Pagada", "+ Cuota", "+ Cargo", "Cuenta en la Caja", Deshacer; y Planes › Semana ya no está (su lugar es el Control).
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
  ok('versión v2.23 arriba',await p.evaluate(()=>document.getElementById('verTag').textContent.trim()==='v2.23'));
  await p.evaluate(s=>{applyState(JSON.parse(s));refreshAll();},fs.readFileSync(__dirname+'/RESP.json','utf8'));
  await p.evaluate(()=>navTo('config')); await p.waitForTimeout(100);
  await p.setInputFiles('#pkFile','DATOS.json'); await p.waitForFunction(()=>PKPREV&&PKPREV.res,null,{timeout:10000}); await p.evaluate(()=>pkAplicar());
  await p.setInputFiles('#v2File',['DET23.xlsx','OR23.xlsx']);
  await p.waitForFunction(()=>WIZ&&WIZ.loaded,null,{timeout:30000});
  await p.evaluate(()=>{ WIZ.work.forEach(w=>{ if(!(''+w.proj).trim()) w.proj='(sin nombre)'; }); wizGo(2); wizGo(3); wizGo(4); wizApprove(); }); await p.waitForTimeout(800);
  await p.evaluate(()=>{ try{ rosAplicar(); }catch(e){} TRMOF['2026-10-30']={v:4000,f:'oficial',desde:'2026-10-30',hasta:'2026-11-03'}; });
  const llaves0=await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','));
  /* un acuerdo de prueba para Enexa y la moneda de Enexa en pesos */
  await p.evaluate(()=>{ const c=_v3Cp('cobro:Enexa S.A.S'); _z27Crear(c,[{f:'2026-11-03',m:500,c:'Trackers'},{f:'2026-11-03',m:900,c:'Shelters'},{f:'2026-11-10',m:1000,c:'Shelters'}],'Plan prueba',true);
    CONFIG.monedas=Object.assign({},CONFIG.monedas||{},{'cobro:Enexa S.A.S':'COP'}); guardar4(); navTo('hoy'); }); await p.waitForTimeout(400);

  /* 1 · dónde está y qué muestra */
  const A=await p.evaluate(()=>{ const s=document.getElementById('z218'), sk=document.getElementById('z27Sk');
    const cards=[...document.querySelectorAll('#z218 .z218-b')].map(x=>x.dataset.id);
    const Z=_z218Memo(()=>_z216Datos(0)).tot, B=_z215Bol(), dif=['COP','USD',''].every(k=>Math.abs((Z[k]?Z[k].e:0)-(B.B[k].e[0]||0))<1&&Math.abs((Z[k]?Z[k].s:0)-(B.B[k].s[0]||0))<1);
    return {hay:!!s,abajo:!!(sk&&sk.nextElementSibling===s),cards,dif,sem:/data-z216="vista"/.test(_z213Seg())}; });
  ok('Control está en el Tablero, justo debajo del sankey',A.hay&&A.abajo);
  ok('tarjetas de Entra y Sale ('+A.cards.length+'), con Solenium en sus dos cuentas y Fijos',A.cards.includes('c:cobro:Solenium:mg')&&A.cards.includes('c:cobro:Solenium:ex')&&A.cards.includes('c:cobro:Enexa S.A.S')&&A.cards.includes('c:pago:eagle')&&A.cards.includes('fijos'));
  ok('Entra y Sale de la semana son los mismos de la Caja, moneda por moneda',A.dif);
  ok('Planes › Semana ya no está (su lugar es el Control)',!A.sem);

  /* 2 · panel: franja de 6 semanas y líneas */
  await p.evaluate(()=>{ Z218.i=0; _z218Pintar(); }); await p.click('#z218 [data-z218="sel"][data-id="c:cobro:Enexa S.A.S"]'); await p.waitForTimeout(200);
  const B0=await p.evaluate(()=>({wk:document.querySelectorAll('#z218 .z218-w').length,rows:Z218.rows.map(o=>o.con+' '+o.m+' '+o.mon),v:document.querySelector('#z218 .z218-b.on .z218-v').textContent}));
  ok('al tocar Enexa se abre su panel con la franja de 6 semanas',B0.wk===6);
  await p.click('#z218 [data-z218="wk"][data-w="1"]'); await p.waitForTimeout(200);
  const B1=await p.evaluate(()=>({i:Z218.i,rows:Z218.rows.filter(o=>!o.ya).map(o=>o.con+'|'+o.m+'|'+o.mon),v:(document.querySelector('#z218 .z218-b.on .z218-v')||{}).textContent}));
  ok('la semana del 2-nov trae las cuotas de Trackers y Shelters, en pesos como la marcaste ('+B1.v+')',B1.i===1&&B1.rows.some(r=>/^Trackers\|/.test(r))&&B1.rows.some(r=>/^Shelters\|/.test(r))&&/^COP /.test(B1.v||''));

  /* 3 · bajar un monto: pasar el resto o dejar así */
  const iS=await p.evaluate(()=>Z218.rows.findIndex(o=>o.con==='Shelters'&&!o.ya));
  const m0=await p.evaluate(i=>Z218.rows[i].m,iS);
  await p.fill('#z218 input[data-z218="m"][data-r="'+iS+'"]',String(Math.round(m0/3))); await p.press('#z218 input[data-z218="m"][data-r="'+iS+'"]','Tab'); await p.waitForTimeout(200);
  const P1=await p.evaluate(()=>!!document.querySelector('#z218 .z218-q [data-z218="pasar"]')&&!!document.querySelector('#z218 .z218-q [data-z218="dejar"]'));
  ok('al bajar un monto pregunta: "Pasar a la semana siguiente" o "Dejar así"',P1);
  await p.click('#z218 [data-z218="pasar"]'); await p.waitForTimeout(400);
  const P2=await p.evaluate(()=>{ const c=_v3Cp('cobro:Enexa S.A.S'); return _v3Lin(c,c.act).filter(l=>/Shelters/.test(l.c)).map(l=>l.f+'|'+l.c+'|'+Math.round(l.m)); });
  ok('"Pasar": queda el monto nuevo y el resto pasa a la semana siguiente ('+P2.join(' / ')+')',P2.some(x=>/^2026-11-03\|Shelters\|300$/.test(x))&&P2.some(x=>/^2026-11-10\|Shelters · resto\|600$/.test(x)));
  await p.evaluate(()=>z26Deshacer()); await p.waitForTimeout(300);
  const P3=await p.evaluate(()=>{ const c=_v3Cp('cobro:Enexa S.A.S'); return _v3Lin(c,c.act).filter(l=>/Shelters/.test(l.c)).map(l=>l.f+'|'+Math.round(l.m)).join(','); });
  ok('Deshacer lo devuelve como estaba',P3==='2026-11-03|900,2026-11-10|1000');
  await p.evaluate(()=>{ Z218.sel='c:cobro:Enexa S.A.S'; Z218.i=1; _z218Pintar(); }); await p.waitForTimeout(150);
  const iT=await p.evaluate(()=>Z218.rows.findIndex(o=>o.con==='Trackers'&&!o.ya));
  await p.fill('#z218 input[data-z218="m"][data-r="'+iT+'"]','200'); await p.press('#z218 input[data-z218="m"][data-r="'+iT+'"]','Tab'); await p.waitForTimeout(200);
  await p.click('#z218 [data-z218="dejar"]'); await p.waitForTimeout(300);
  const P4=await p.evaluate(()=>{ const c=_v3Cp('cobro:Enexa S.A.S'); const l=_v3Lin(c,c.act).find(x=>x.c==='Trackers'); return l&&(l.cop?Math.round(l.cop):Math.round(l.m)); });
  ok('"Dejar así": la cuota queda en el monto nuevo, sin resto ('+P4+')',P4===200);

  /* 4 · mover con ‹ › y arrastrando */
  await p.evaluate(()=>{ Z218.sel='c:cobro:Enexa S.A.S'; Z218.i=1; _z218Pintar(); }); await p.waitForTimeout(150);
  const iS2=await p.evaluate(()=>Z218.rows.findIndex(o=>o.con==='Shelters'&&!o.ya));
  await p.click('#z218 [data-z218="mv"][data-r="'+iS2+'"][data-d="1"]'); await p.waitForTimeout(300);
  const M1=await p.evaluate(()=>{ const c=_v3Cp('cobro:Enexa S.A.S'); return _v3Lin(c,c.act).filter(l=>l.c==='Shelters').map(l=>l.f).sort().join(','); });
  ok('› pasa la cuota a la semana siguiente, el mismo día ('+M1+')',M1==='2026-11-10,2026-11-10');
  await p.evaluate(()=>{ Z218.sel='c:cobro:Enexa S.A.S'; Z218.i=2; _z218Pintar(); }); await p.waitForTimeout(150);
  const iS3=await p.evaluate(()=>Z218.rows.findIndex(o=>o.con==='Shelters'&&!o.ya));
  await p.dragAndDrop('#z218 .z218-r[data-z218r="'+iS3+'"]','#z218 [data-z218="wk"][data-w="4"]'); await p.waitForTimeout(400);
  const M2=await p.evaluate(()=>{ const c=_v3Cp('cobro:Enexa S.A.S'); return _v3Lin(c,c.act).filter(l=>l.c==='Shelters').map(l=>l.f).sort().join(','); });
  ok('arrastrar una cuota a otra semana de la franja la mueve allá ('+M2+')',/2026-11-24/.test(M2));

  /* 5 · Llegó plata, + Cuota, + Cargo, Cuenta en la Caja */
  await p.evaluate(()=>{ Z218.sel='c:cobro:Enexa S.A.S'; Z218.i=0; _z218Pintar(); }); await p.waitForTimeout(150);
  await p.click('#z218 [data-z218="cobro"]'); await p.waitForTimeout(150);
  const L0=await p.evaluate(()=>(document.querySelector('#z218 .z218-err')||{}).textContent||'');
  ok('"Llegó plata" sin monto avisa y no registra nada ('+L0+')',/monto/.test(L0));
  await p.fill('#z218m','4000000'); await p.selectOption('#z218mon','COP'); await p.click('#z218 [data-z218="cobro"]'); await p.waitForTimeout(400);
  const L1=await p.evaluate(()=>{ const a=(ECA||[]).find(x=>x.cliente==='Enexa S.A.S'&&x.nota==='Control'); return a?{usd:a.usd,cop:a.cop,trm:a.trm,ap:(a.aplicado||[]).length}:null; });
  ok('"Llegó plata": COP 4,000,000 a la TRM del día (4,000) = US$ 1,000, abonado a su estado de cuenta',L1&&L1.usd===1000&&L1.cop===4000000&&L1.trm===4000&&L1.ap>0);
  await p.fill('#z218qc','Cuota extra'); await p.fill('#z218qm','250'); await p.selectOption('#z218qmon','USD'); await p.click('#z218 [data-z218="cuota"]'); await p.waitForTimeout(300);
  const Q1=await p.evaluate(()=>{ const c=_v3Cp('cobro:Enexa S.A.S'); const l=_v3Lin(c,c.act).find(x=>x.c==='Cuota extra'); return l?l.f+'|'+l.m:null; });
  ok('"+ Cuota esta semana" agrega la cuota al acuerdo ('+Q1+')',Q1==='2026-10-30|250');
  await p.evaluate(()=>{ Z218.sel='c:cobro:Solenium:ex'; _z218Pintar(); }); await p.waitForTimeout(150);
  await p.fill('#z218cc','Préstamo de prueba'); await p.fill('#z218cm','700'); await p.click('#z218 [data-z218="cargo"]'); await p.waitForTimeout(300);
  const K1=await p.evaluate(()=>{ const x=ECX.find(r=>r.pedido==='Préstamo de prueba'); return x?[x.cliente,x.tipo,x.valor,x.cta].join('|'):null; });
  ok('"+ Cargo" en Solenium · Extras queda en su cuenta Extras ('+K1+')',K1==='Solenium|cargo|700|ex');
  await p.evaluate(()=>{ Z218.sel='c:pago:eagle'; _z218Pintar(); }); await p.waitForTimeout(150);
  const hay=await p.evaluate(()=>!!document.querySelector('#z218 input[data-z218="caja"]'));
  if(hay){ await p.click('#z218 input[data-z218="caja"]'); await p.waitForTimeout(300); }
  const S1=await p.evaluate(()=>!_v3Cp('pago:eagle').enCaja);
  await p.evaluate(()=>z26Deshacer()); await p.waitForTimeout(300);
  const S2=await p.evaluate(()=>_v3Cp('pago:eagle').enCaja);
  ok('"Cuenta en la Caja" saca el circuito de la Caja sin borrar nada, y Deshacer lo devuelve',hay&&S1&&S2);

  /* 6 · Pagada en lo que sale (cuota de Finkargo) */
  const G=await p.evaluate(()=>{ for(let i=0;i<12;i++){ Z218.sel='c:pago:otros'; Z218.i=i; _z218Pintar(); const r=[...document.querySelectorAll('#z218 [data-z218="pag"]')][0]; if(r) return {i,r:+r.dataset.r,con:Z218.rows[+r.dataset.r].con}; } return null; });
  if(G){ await p.click('#z218 [data-z218="pag"][data-r="'+G.r+'"]'); await p.waitForTimeout(300); }
  const G2=G?await p.evaluate(con=>{ const n=+((con.match(/cuota (\d+)/i)||[])[1]); const op=FINK.ops[0]; return !!(op&&op.cuotas[n-1]&&op.cuotas[n-1].pagada); },G.con):false;
  ok('"Pagada" en una cuota de Finkargo la marca pagada ('+(G?G.con:'—')+')',!!G&&G2);
  ok('no hay llaves nuevas en el estado',await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','))===llaves0);
  ok('sin errores de página'+(errs.length?': '+errs.slice(0,2).join(' | '):''),errs.length===0);
  console.log('\n'+n+' OK · '+f+' fallas'); await b.close(); process.exit(f?1:0);
})();
