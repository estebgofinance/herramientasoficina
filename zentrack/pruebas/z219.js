/* v2.19 · Cada cosa en su moneda (China y Finkargo en dólares; Magnum, TIBA, fijos e impuestos en pesos; un cliente sin moneda,
   cuota por cuota) y la necesidad de efectivo en pesos y en dólares: carrito, tres formas de girar, su plan por moneda, cómo se abona
   por cuenta, solo PDF; el PDF del estado de cuenta pregunta si va con la necesidad y el Excel sale sin ella.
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

  /* 1 · monedas por defecto */
  const A=await p.evaluate(()=>{ const m=k=>_z215Mon(k); const d={eagle:m('pago:eagle'),nexus:m('pago:nexus'),comp:m('pago:comp'),otros:m('pago:otros'),mag:m('pago:magnum'),tiba:m('pago:tiba'),fij:m('fijos'),cli:m('cobro:Solenium')};
    CONFIG.monedas={'pago:magnum':'USD'}; const marca=m('pago:magnum'); CONFIG.monedas={}; return Object.assign(d,{marca}); });
  ok('sin marcar: China y Finkargo en dólares; Magnum, TIBA y fijos en pesos; el cliente sin moneda ('+JSON.stringify(A)+')',
    A.eagle==='USD'&&A.nexus==='USD'&&A.comp==='USD'&&A.otros==='USD'&&A.mag==='COP'&&A.tiba==='COP'&&A.fij==='COP'&&A.cli==='');
  ok('lo que marques en Ajustes › Monedas manda sobre lo de por defecto',A.marca==='USD');

  /* 2 · un cliente sin moneda va cuota por cuota: las cuotas en pesos al bolsillo de pesos, y todo cuadra con la Caja */
  const B=await p.evaluate(()=>{ const c=_v3Cp('cobro:Solenium'); _z27Crear(c,[{f:'2026-11-04',m:1000,c:'Trackers'}],'Plan prueba',true);
    _ztpCuotas({tipo:'cuotas',nombre:'x',cp:'cobro:Solenium',lineas:[{f:'2026-11-04',dest:'Magnum y TIBA',cop:8000000}]});
    const P=_z215Bol(), G=_z26Grilla(), T=P.T, cop=P.B.COP.L.find(x=>x.key==='cobro:Solenium'&&x.parte==='COP'), usd=P.B.USD.L.find(x=>x.key==='cobro:Solenium'&&x.parte==='USD');
    const D=_z218Memo(()=>_z216Datos(1)), otros=D.out.filter(o=>o.n==='Otros de la Caja').length, lin=D.out.find(o=>o.key==='cobro:Solenium'&&o.mon==='COP'&&!o.ya);
    return {cop:cop&&Math.round(cop.w[1]),usd:usd&&Math.round(usd.w[1]),sin:P.B[''].L.filter(x=>x.dir==='c').length,cuadra:G.Ne.every((v,i)=>Math.abs(v-P.tot[i])<1),otros,lin:lin&&[lin.bol,Math.round(lin.v)].join('|')}; });
  ok('Solenium sin moneda: su cuota en pesos va al bolsillo de pesos (COP '+B.cop+') y la de dólares al de dólares (US$ '+B.usd+')',B.cop===8000000&&B.usd===1000&&B.sin===0);
  ok('la Caja por moneda suma lo mismo que la Caja, semana por semana',B.cuadra);
  ok('en el Control la cuota en pesos sale en pesos y no hay "Otros de la Caja" ('+B.lin+')',B.lin==='COP|8000000'&&B.otros===0);

  /* 3 · necesidad de efectivo */
  await p.evaluate(()=>{ navTo('hoy'); neV2Abrir('Solenium',1); }); await p.waitForTimeout(300);
  const C0=await p.evaluate(()=>{ const X=_ne3Calc(), rC=Object.values(X.rub).filter(r=>r.mon==='COP').reduce((s,r)=>s+r.v,0), rU=Object.values(X.rub).filter(r=>r.mon==='USD').reduce((s,r)=>s+r.v,0);
    return {X,rC:Math.round(rC),rU:Math.round(rU*100)/100,btn:[...document.querySelectorAll('#neV2 button')].map(b=>b.textContent.trim()).filter(t=>/^(PDF|Excel|Copiar mensaje)$/.test(t)),hero:!!document.querySelector('#neV2 .ne3-hero')}; });
  ok('la necesidad separa lo que se paga en pesos (COP '+C0.rC+') y en dólares (US$ '+C0.rU+')',C0.hero&&Math.round(C0.X.tot.COP)===C0.rC&&Math.abs(C0.X.tot.USD-C0.rU)<0.01);
  ok('solo queda el botón PDF (sin Excel ni mensaje) · '+C0.btn.join(','),C0.btn.join(',')==='PDF');
  await p.fill('#ne3cn','Bodegaje de prueba'); await p.fill('#ne3cm','1000000'); await p.selectOption('#ne3cmo','COP'); await p.click('#neV2 [data-ne3="cadd"]'); await p.waitForTimeout(200);
  const C1=await p.evaluate(()=>{ const X=_ne3Calc(); return {X,T:X.T}; });
  const dC=Math.round(C1.X.tot.COP-C0.X.tot.COP);
  ok('el carrito suma en su moneda: COP 1,000,000 más su 4x1000 ('+dC+')',dC===1004000&&C1.X.cart.length===1);
  const o=C1.X;
  ok('tres formas de girar a la TRM del día: desagregado, todo en pesos, todo en dólares',Math.abs(o.op.cop-Math.round(o.nC+o.nU*C1.T))<=1&&Math.abs(o.op.usd-(o.nU+o.nC/C1.T))<0.02);
  ok('su plan de la semana, cada cuota en su moneda (COP '+o.plan.COP+' · US$ '+o.plan.USD+')',o.plan.COP===8000000&&Math.abs(o.plan.USD-1000)<0.01);
  await p.fill('#ne3cn','Préstamo de prueba'); await p.fill('#ne3cm','500'); await p.selectOption('#ne3cmo','USD'); await p.selectOption('#ne3cta','ex'); await p.click('#neV2 [data-ne3="cadd"]'); await p.waitForTimeout(200);
  const E=await p.evaluate(()=>{ const X=_ne3Calc(); return {ex:X.ab.ex.m,mg:X.ab.mg.m,tot:X.op.usd}; });
  ok('lo marcado como Extras se abona a Extras; el resto a Minigranjas ('+E.ex+' / '+E.mg+')',E.ex>=500-0.01&&Math.abs(E.ex+E.mg-E.tot)<0.02);
  const H=await p.evaluate(()=>{ const ne=neV2Hoja(), h=_ecPdfHTML('Solenium',ne); return {v3:ne&&ne.v3,h:['Necesitamos en pesos','Necesitamos en dólares','Cómo nos pueden girar','Todo en pesos','Todo en dólares','Frente a su plan','Bodegaje de prueba','Préstamo de prueba'].filter(t=>h.indexOf(t)<0),n:(h.match(/<\/html>/g)||[]).length}; });
  ok('el PDF lleva al final la necesidad en pesos y en dólares, las tres formas de girar, su plan y lo del carrito con su nombre'+(H.h.length?' · falta: '+H.h.join(', '):''),H.v3&&!H.h.length&&H.n===1);

  /* 4 · al generar el estado de cuenta */
  await p.evaluate(()=>{ neV2Cerrar(); ecPDF('Solenium'); }); await p.waitForTimeout(200);
  const G1=await p.evaluate(()=>({dlg:!!document.getElementById('neDlg'),ops:[...document.querySelectorAll('#neDlg [data-w]')].map(b=>b.dataset.w).join(',')}));
  ok('el PDF del estado de cuenta pregunta si va con la necesidad (esta semana, la siguiente o no)',G1.dlg&&G1.ops==='0,1,-1');
  await p.evaluate(()=>{ const d=document.getElementById('neDlg'); if(d) d.remove(); ecExcel('Solenium'); }); await p.waitForTimeout(200);
  ok('el Excel sale sin preguntar y sin la necesidad',await p.evaluate(()=>!document.getElementById('neDlg')));
  ok('no hay llaves nuevas en el estado',await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','))===llaves0);
  ok('sin errores de página'+(errs.length?': '+errs.slice(0,2).join(' | '):''),errs.length===0);
  console.log('\n'+n+' OK · '+f+' fallas'); await b.close(); process.exit(f?1:0);
})();
