/* v2.12 · Necesidad de efectivo: pantalla para decidir qué pedirle a un cliente del grupo.
   Hoy fijado en 30-oct-2026 (viernes). Usa RESP.json, DATOS.json, DET23.xlsx y OR23.xlsx (fuera del repo). Cifras inventadas.
   - Botón en el estado de cuenta del cliente del grupo y en la Caja; abre con la misma cifra de la hoja (v2.10).
   - Desmarcar, pedir una parte y ajustar cambian la cifra y lo que ve el cliente; no se guarda nada.
   - "Otra semana" mueve el pago también en la Caja; Deshacer lo devuelve.
   - El PDF y el Excel van por rubro, sin el detalle. */
const {chromium}=require('playwright-core');const fs=require('fs');const ExcelJS=require('exceljs');const JSZip=require('jszip');
const ORDEN_HOJA=['sheetPr','dimension','sheetViews','sheetFormatPr','cols','sheetData','sheetCalcPr','sheetProtection','protectedRanges','scenarios','autoFilter','sortState','dataConsolidate','customSheetViews','mergeCells','phoneticPr','conditionalFormatting','dataValidations','hyperlinks','printOptions','pageMargins','pageSetup','headerFooter','rowBreaks','colBreaks','customProperties','cellWatches','ignoredErrors','smartTags','drawing','legacyDrawing','legacyDrawingHF','picture','oleObjects','controls','webPublishItems','tableParts','extLst'];
function hijos(xml,padre){ const out=[]; let d=0, dentro=false, m; const re=/<(\/?)([\w:]+)[^>]*?(\/?)>/g;
  while((m=re.exec(xml))){ const [,cierra,tag,sola]=m; if(!dentro){ if(tag===padre&&!cierra){ dentro=!sola; d=0; } continue; }
    if(cierra){ if(d===0) break; d--; continue; } if(d===0) out.push(tag); if(!sola) d++; } return out; }
async function malFormado(fx){ const z=await JSZip.loadAsync(fs.readFileSync(fx)), mal=[];
  for(const n of Object.keys(z.files).filter(n=>/^xl\/worksheets\/sheet\d+\.xml$/.test(n))){ const h=hijos((await z.file(n).async('string')).replace(/<sheetData>[\s\S]*<\/sheetData>/,'<sheetData/>'),'worksheet');
    if(!h.length||!h.every((t,i)=>ORDEN_HOJA.indexOf(t)>=0&&(i===0||ORDEN_HOJA.indexOf(h[i-1])<=ORDEN_HOJA.indexOf(t)))) mal.push(n+': '+h.join(' > ')); } return mal; }
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/opt/pw-browsers/chromium'}).catch(()=>chromium.launch());
  let n=0,f=0; const ok=(t,c)=>{c?n++:f++;console.log((c?'  OK   ':'  FALLA ')+t);};
  const ctx=await b.newContext({viewport:{width:1440,height:900},acceptDownloads:true}); const p=await ctx.newPage();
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
  await p.evaluate(()=>{ try{ rosAplicar(); }catch(e){} TRMOF['2026-10-30']={v:3500.25,f:'oficial',desde:'2026-10-30',hasta:'2026-11-03'}; }); await p.waitForTimeout(200);
  const est0=await p.evaluate(()=>serializeState());

  /* ---- los botones ---- */
  await p.evaluate(()=>{ navTo('clientes'); selCliData('Solenium'); }); await p.waitForTimeout(300);
  const bt=await p.evaluate(()=>{ const a=!!document.getElementById('ne2Btn'); const ext=_ecClientes().find(c=>!esInterno(c)); selCliData(ext); const bb=!!document.getElementById('ne2Btn');
    navTo('caja'); const cj=[...document.querySelectorAll('#v-caja button')].some(x=>/Necesidad de efectivo · Solenium/.test(x.textContent)); navTo('clientes'); selCliData('Solenium'); return {a,bb,cj}; });
  ok('botón "Necesidad de efectivo" en el estado de cuenta de Solenium (no en un cliente externo) y en la Caja',bt.a&&!bt.bb&&bt.cj);
  await p.click('#ne2Btn'); await p.waitForTimeout(300);
  const a0=await p.evaluate(()=>{ const d=neDatos('Solenium',0,null), X=_ne3Calc(); return {usd:X.op.usd,falta:d.falta,vis:!!document.querySelector('#neV2 .ne3-hero'),big:document.querySelector('#neV2 .ne3-hero').textContent}; });
  ok('abre con la cifra de la hoja, ahora en pesos y en dólares ('+a0.big+')',a0.vis&&Math.abs(a0.usd-a0.falta)<Math.max(5,0.005*a0.falta)&&a0.usd>0);

  /* ---- decidir: desmarcar, recortar, carrito (no se guarda nada) · v2.19 ---- */
  const dc=await p.evaluate(async()=>{ const usdIt=[]; ZNE.D.G.forEach(g=>{ if(_ne3Mon(g.k)!=='USD') return; g.items.forEach(it=>{ if(!it.pag&&!it.cuatro&&it.usd>10) usdIt.push(it); }); });
    const it=usdIt[0], it2=usdIt[1], X0=_ne3Calc(), s0=serializeState(), espera=()=>new Promise(r=>setTimeout(r,50));
    [...document.querySelectorAll('#neV2 input[data-ne3="ck"]')].find(x=>x.dataset.k===it.key).click(); await espera();
    const X1=_ne3Calc(), tachada=!!document.querySelector('#neV2 .ne3-r.off');
    const m=[...document.querySelectorAll('#neV2 input[data-ne3="m"]')].find(x=>x.dataset.k===it2.key); m.value=String(Math.round(it2.usd/2)); m.dispatchEvent(new Event('change',{bubbles:true})); await espera();
    const X2=_ne3Calc(); document.getElementById('ne3cn').value='Carrito de prueba'; document.getElementById('ne3cm').value='1000000'; document.getElementById('ne3cmo').value='COP';
    document.querySelector('#neV2 [data-ne3="cadd"]').click(); await espera(); const X3=_ne3Calc(), s1=serializeState();
    const btn=[...document.querySelectorAll('#neV2 button')].map(b=>b.textContent.trim()).filter(t=>/^(PDF|Excel|Copiar mensaje)$/.test(t)).join(',');
    return {d1:Math.round((X0.tot.USD-X1.tot.USD)*100)/100,u1:it.usd,d2:Math.round((X1.tot.USD-X2.tot.USD)*100)/100,u2:Math.round((it2.usd-Math.round(it2.usd/2))*100)/100,d3:Math.round(X3.tot.COP-X2.tot.COP),
      tachada,btn,igual:s0===s1}; });
  ok('desmarcar un pago en dólares lo quita de la cifra ('+dc.d1+') y queda tachado',Math.abs(dc.d1-dc.u1)<0.02&&dc.tachada);
  ok('pedir una parte baja la cifra en lo que no se pide ('+dc.d2+')',Math.abs(dc.d2-dc.u2)<0.02);
  ok('el carrito suma en pesos con su 4x1000 ('+dc.d3+'); solo queda el botón PDF ('+dc.btn+')',dc.d3===1004000&&dc.btn==='PDF');
  ok('decidir no guarda nada en el estado',dc.igual);

  /* ---- lo que ve el cliente: por rubro y con lo del carrito, solo en el PDF ---- */
  const hj=await p.evaluate(()=>{ const ne=neV2Hoja(), h=_ecPdfHTML('Solenium',ne), X=ne.X; const g=ZNE.D.G.find(x=>x.items.some(i=>!i.cuatro)), txt=g?g.items.find(i=>!i.cuatro).txt:'';
    const R=Object.values(X.rub).filter(r=>r.v>0.5); return {R:R.length,rubro:R.every(r=>h.indexOf(esc4(_NE3_R[r.k]))>=0),sinItem:!txt||h.indexOf(esc4(txt))<0,cart:h.indexOf('Carrito de prueba')>=0}; });
  ok('el PDF va por rubro ('+hj.R+' rubros), sin el detalle, y con lo del carrito por su nombre',hj.R>0&&hj.rubro&&hj.sinItem&&hj.cart);

  /* ---- "Otra semana": también en la Caja; Deshacer ---- */
  const mv=await p.evaluate(async()=>{ let it=null, g0=null; ZNE.D.G.forEach(g=>g.items.forEach(x=>{ if(!it&&x.mov){ it=x; g0=g.k; } })); if(!it) return {sin:true};
    const antesG=ZNE.D.G.find(x=>x.k===g0).items.reduce((s,x)=>s+x.usd,0), antes=JSON.stringify({CXPMIO,PLANES,PLANCHINA}), X0=p14Calc('pago'), w0=X0.R[g0].v[0], w1=X0.R[g0].v[1], u=it.usd;
    [...document.querySelectorAll('#neV2 button[data-ne3="mov"]')].find(x=>x.dataset.k===it.key).click(); await new Promise(r=>setTimeout(r,100));
    const sumG=()=>{ const g=ZNE.D.G.find(x=>x.k===g0); return g?g.items.reduce((s,x)=>s+x.usd,0):0; }; const X1=p14Calc('pago'), sigue=Math.abs((antesG-sumG())-u)>0.05, toast=document.getElementById('ne2Toast').textContent;
    const r={g0,u,d0:Math.round((w0-X1.R[g0].v[0])*100)/100,d1:Math.round((X1.R[g0].v[1]-w1)*100)/100,sigue,toast};
    document.querySelector('#neV2 [data-ne3="undo"]').click(); await new Promise(r=>setTimeout(r,100));
    const X2=p14Calc('pago'); r.vuelve=Math.abs(X2.R[g0].v[0]-w0)<0.02; r.igual=JSON.stringify({CXPMIO,PLANES,PLANCHINA})===antes; return r; });
  ok('"Otra semana" lo pasa a la siguiente también en la Caja ('+mv.g0+' '+mv.u+')',!mv.sin&&Math.abs(mv.d0-mv.u)<0.05&&Math.abs(mv.d1-mv.u)<0.05&&!mv.sigue&&/Caja/.test(mv.toast));
  ok('Deshacer lo devuelve a su semana y deja los planes como estaban',mv.vuelve&&mv.igual);

  /* ---- semana siguiente y cerrar ---- */
  const s1=await p.evaluate(async()=>{ document.querySelector('#neV2 [data-ne3="w"][data-w="1"]').click(); await new Promise(r=>setTimeout(r,80));
    const r={w:ZNE.w,dw:ZNE.D&&ZNE.D.w}; document.querySelector('#neV2 [data-ne3="cerrar"]').click(); await new Promise(r=>setTimeout(r,50)); r.cerrado=!document.getElementById('neV2'); return r; });
  ok('"Siguiente" arma la semana que viene; Cerrar quita la pantalla',s1.w===1&&s1.dw===1&&s1.cerrado);
  ok('sin llaves nuevas en el estado',await p.evaluate(e0=>Object.keys(JSON.parse(serializeState())).sort().join(',')===Object.keys(JSON.parse(e0)).sort().join(','),est0));
  ok('sin errores de página',errs.length===0); if(errs.length) console.log(errs.slice(0,5).join('\n'));
  console.log('\n'+n+' OK'+(f?' · '+f+' con falla':'')); await b.close(); process.exitCode=f?1:0;
})();
