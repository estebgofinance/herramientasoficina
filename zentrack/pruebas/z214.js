/* v2.14 · Excel de trabajo: Resumen, Me pagan, Le pago, Precios; al subir solo cuenta lo que se cambió en el Excel.
   Hoy fijado en 30-oct-2026, TRM oficial 4,000. Usa RESP.json, DATOS.json, DET23.xlsx, OR23.xlsx y MAG.xlsx (fuera del repo). Cifras inventadas.
   - Descargar: 7 hojas (Listas escondida, Base muy escondida), bloques por contraparte, códigos únicos, Magnum factura por factura.
   - El Resumen da lo mismo que la tabla de 12 semanas de Planes (y el neto, lo mismo que la Caja).
   - Subir sin tocar: nada. Con cambios: el mismo acuerdo con su nota, cuotas nuevas (también en pesos), quitar,
     cobros y pagos nuevos, facturas, precios. Lo que la herramienta cambió después y el Excel no tocó, no se pisa.
   - Subirlo otra vez no repite nada. No se quita ni cambia lo pagado. Deshacer. El Excel viejo sigue sirviendo. */
const {chromium}=require('playwright-core');const fs=require('fs');const JSZip=require('jszip');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/opt/pw-browsers/chromium'}).catch(()=>chromium.launch());
  let n=0,f=0; const ok=(t,c)=>{c?n++:f++;console.log((c?'  OK   ':'  FALLA ')+t);};
  const ctx=await b.newContext({viewport:{width:1440,height:900},acceptDownloads:true}); const p=await ctx.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(''+e)); p.on('dialog',d=>d.accept());
  let sinExcelJS=false;
  await p.clock.setFixedTime(new Date(2026,9,30,10,0,0));
  await ctx.route('**/*',r=>{const u=r.request().url();
    if(u.includes('xlsx.full.min.js'))return r.fulfill({body:fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8'),contentType:'text/javascript'});
    if(u.includes('exceljs.min.js'))return sinExcelJS?r.fulfill({status:404,body:''}):r.fulfill({body:fs.readFileSync(require.resolve('exceljs/dist/exceljs.min.js'),'utf8'),contentType:'text/javascript'});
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
  /* Magnum, para ver sus facturas una por una */
  await p.evaluate(()=>{ navTo('porpagar'); P14.acre='magnum'; renderPorPagar(); }); await p.setInputFiles('#cxpFile-magnum','MAG.xlsx');
  await p.waitForFunction(()=>P14.prev,null,{timeout:20000}); await p.evaluate(()=>cxpAprobar()); await p.waitForTimeout(200);
  await p.evaluate(()=>{
    window._baja=async()=>{ const EJ=await _cargarExcelJS(); return await _z214Libro(EJ,_z214Datos()).xlsx.writeBuffer(); };
    window._ed=async(buf,fn)=>{ const wb=new ExcelJS.Workbook(); await wb.xlsx.load(buf); await fn(wb); return await wb.xlsx.writeBuffer(); };
    window._lee=buf=>XLSX.read(new Uint8Array(buf),{type:'array'});
    window._fila=(ws,code)=>{ const nc=ws.name==='Me pagan'?12:(ws.name==='Le pago'?13:17); for(let r=5;r<=ws.rowCount;r++){ if(''+ws.getCell(r,nc).value===code) return r; } return -1; };
    window._ser=iso=>_zpxSerial(iso);
    window._mas=(iso,d)=>_p14Iso(addD(_p14D(iso),d));
    window._lin=(cp,id)=>{ const c=_v3Cp(cp); return _v3Lin(c,c.act).find(l=>l.id===id)||null; };
    window._est=()=>JSON.stringify({PLANES,PLANCHINA,PROM,ECA,PRECIO,CXPMIO,ECP}); });
  const llaves0=await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','));

  /* ---- descargar ---- */
  await p.evaluate(()=>{ navTo('planes'); Z213.vista='cuotas'; renderPlanes(); }); await p.waitForTimeout(150);
  const [dl]=await Promise.all([p.waitForEvent('download',{timeout:20000}),p.evaluate(()=>{ const bt=[...document.querySelectorAll('#v-planes .z-ph .z-btn')].find(x=>/Descargar Excel/.test(x.textContent)); bt.click(); })]);
  ok('"Descargar Excel" baja el Excel de trabajo ('+dl.suggestedFilename()+')',dl.suggestedFilename()==='Zentrack_trabajo_30-oct.xlsx');
  const xbuf=fs.readFileSync(await dl.path()), Z=await JSZip.loadAsync(xbuf), wbx=await Z.file('xl/workbook.xml').async('string');
  const hojas=[...wbx.matchAll(/<sheet [^>]*name="([^"]+)"[^>]*state="(\w+)"/g)].map(m=>m[1]+':'+m[2]).join(' ');
  ok('hojas: Resumen, Me pagan, Le pago, Precios, Cómo se usa; Listas escondida y Base muy escondida',hojas==='Resumen:visible Me pagan:visible Le pago:visible Precios:visible Cómo se usa:visible Listas:hidden Base:veryHidden');
  let ordenOk=true; for(const k of Object.keys(Z.files).filter(k=>/worksheets\/sheet\d+\.xml$/.test(k))){ const x=await Z.file(k).async('string'), m=x.match(/<sheetPr>([\s\S]*?)<\/sheetPr>/);
    if(m){ const t=[...m[1].matchAll(/<(\w+)/g)].map(y=>y[1]), ord=['tabColor','outlinePr','pageSetUpPr']; if(t.some((y,i)=>i&&ord.indexOf(y)<ord.indexOf(t[i-1]))) ordenOk=false; } }
  ok('las piezas de cada hoja van en el orden que Excel exige (sheetPr)',ordenOk);

  const D=await p.evaluate(async()=>{ const buf=await _baja(), wb=_lee(buf), J=n=>XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:'',blankrows:true});
    const M=J('Me pagan'), L=J('Le pago'), D=_z214Datos();
    const cods=[...M,...L].slice(0).map(r=>r[r.length-1]).filter(x=>/^[cpaf]\|/.test(''+x));
    const esp=D.bloques.reduce((a,B)=>a+B.F.length,0);
    const mag=D.bloques.find(B=>B.c.prov==='magnum'), fac=mag?mag.F.filter(x=>x.kind==='fx').length:0, facT=_z2131Fx(_v3Cp('pago:magnum')).length;
    const g=[...M,...L].filter(r=>/^▾ /.test(''+r[0])).length;
    return {cods:cods.length,unicos:new Set(cods).size===cods.length,esp,bloques:D.bloques.length,g,fac,facT,
      libres:[...M,...L].filter(r=>/^n\|/.test(''+r[r.length-1])).length,edit:D.bloques.filter(B=>B.edit).length,
      cfecha:wb.Sheets['Me pagan']['B6']&&wb.Sheets['Me pagan']['B6'].t==='n'}; });
  ok('Me pagan y Le pago: un bloque por contraparte ('+D.g+') y una fila por cuota con código único ('+D.cods+')',D.g===D.bloques&&D.cods===D.esp&&D.unicos&&D.cfecha);
  ok('dos filas libres en cada bloque que se puede cambiar ('+D.libres+')',D.libres===2*D.edit);
  ok('Magnum va factura por factura ('+D.fac+')',D.fac>5&&D.fac===D.facT);

  /* ---- el Resumen: lo mismo que la tabla de 12 semanas ---- */
  const R=await p.evaluate(()=>{ const D=_z214Datos(), G=_z26Grilla(); let mal=[];
    D.bloques.filter(B=>B.c.enCaja).forEach(B=>{ const S=_z214Sem(B.F,B.c.dir,D), g=G.filas.find(x=>x.c&&x.c.id===B.c.id); if(!g) return;
      for(let i=0;i<12;i++){ const v=S.w[i]+(i===0&&B.c.dir==='p'?S.atr:0); if(Math.abs(v-g.w[i])>1) mal.push(B.c.n+' sem '+(i+1)+': '+Math.round(v)+' vs '+Math.round(g.w[i])); } });
    const E=new Array(12).fill(0), Sa=new Array(12).fill(0);
    D.bloques.filter(B=>B.c.enCaja).forEach(B=>{ const S=_z214Sem(B.F,B.c.dir,D); for(let i=0;i<12;i++){ (B.c.dir==='c'?E:Sa)[i]+=S.w[i]+(i===0&&B.c.dir==='p'?S.atr:0); } });
    D.extra.c.forEach(x=>x.w.forEach((v,i)=>{ E[i]+=v; })); D.extra.p.forEach(x=>x.w.forEach((v,i)=>{ Sa[i]+=v; }));
    const net=E.map((v,i)=>v-Sa[i]), dn=net.map((v,i)=>Math.abs(v-G.Ne[i])).reduce((a,b)=>Math.max(a,b),0);
    return {mal,dn}; });
  ok('Resumen: cada contraparte, semana por semana, igual que Planes › 12 semanas'+(R.mal.length?' · '+R.mal.slice(0,3).join(' · '):''),R.mal.length===0);
  ok('Resumen: el neto de cada semana es el de la Caja (dif. máx. '+Math.round(R.dn)+')',R.dn<=1);
  const F=await p.evaluate(async()=>{ const wb=new ExcelJS.Workbook(); await wb.xlsx.load(await _baja()); const r=wb.getWorksheet('Resumen'), m=wb.getWorksheet('Me pagan');
    let sumifs=0; r.eachRow(row=>row.eachCell(c=>{ if(c.formula&&/^SUMIFS\('Me pagan'!\$H:\$H,'Me pagan'!\$A:\$A,\$A\d+/.test(c.formula)) sumifs++; }));
    const f6=m.getCell('F6').formula||'', h6=m.getCell('H6').formula||'', b2=r.getCell('B2').value;
    return {sumifs,f6,h6,b2,trm:_z213Trm(),fill:(m.getCell('E6').fill||{}).fgColor}; });
  ok('Resumen con fórmulas (SUMAR.SI.CONJUNTO sobre Falta US$) y TRM del día en B2',F.sumifs>=14*3&&F.b2===F.trm&&/Resumen!\$B\$2/.test(F.f6)&&/MAX\(0,E6-N\(I6\)-N\(K6\)\)/.test(F.h6));

  /* ---- subir sin tocar: nada ---- */
  const rt=await p.evaluate(async()=>{ const X=zpxComparar(_lee(await _baja())); return {n:X.n,v:!!X.v214,a:X.avisos,e:X.errores}; });
  ok('subirlo sin tocarlo: nada que aprobar, ni avisos'+(rt.a.length?' · '+rt.a[0]:'')+(rt.e.length?' · '+rt.e[0]:''),rt.v&&rt.n===0&&!rt.a.length&&!rt.e.length);

  /* ---- un Excel con cambios ---- */
  const P=await p.evaluate(async()=>{ const D=_z214Datos(), hoy=_p14Iso(TODAY), B=n=>D.bloques.find(x=>x.c.n===n);
    const fut=(n,k)=>B(n).F.filter(x=>x.kind===(k||'q')&&!x.done&&x.f>hoy);
    const so=fut('Solenium'), eg=fut('Eaglerise').filter(x=>x.pc), nx=fut('Nexus · Singsun'), en=B('Enexa S.A.S').F.filter(x=>x.kind==='a'), mg=fut('Magnum','fx');
    const I={so:so.slice(0,5).map(x=>({code:x.code,id:x.code.split('|').slice(2).join('|'),f:x.f,m:x.m})),eg:eg.slice(0,3).map(x=>({code:x.code,id:x.code.split('|').slice(2).join('|'),f:x.f,m:x.m})),
      nx:nx.find(x=>x.cub<0.005), en:en[0], mg:mg.slice(0,3).map(x=>({code:x.code,id:x.code.split('|')[2],f:x.f}))};
    const egF=new Set(B('Eaglerise').F.map(x=>x.f)); let nf=_mas(I.eg[0].f,14); while(egF.has(nf)) nf=_mas(nf,1); I.egNueva=nf;
    const pre=_z214Pedidos(); I.pr1=pre.find(e=>prEstado(e)==='provisional'); I.pr2=pre.find(e=>prEstado(e)!=='standby'&&e!==I.pr1&&prEstado(e)!=='facturado');
    I.pr1={k:kOf(I.pr1),cod:'x|'+kOf(I.pr1)}; I.pr2={k:kOf(I.pr2),cod:'x|'+kOf(I.pr2)};
    window._I=I;
    const buf=await _baja(); window._b0=buf;
    window._b1=await _ed(buf,async wb=>{ const m=wb.getWorksheet('Me pagan'), l=wb.getWorksheet('Le pago'), pr=wb.getWorksheet('Precios'), S=(ws,code,col,v)=>{ ws.getCell(_fila(ws,code),col).value=v; };
      /* Solenium: mover y bajar una, cambiar concepto de otra, quitar otra, cobrar otra; una nueva en pesos */
      S(m,I.so[0].code,2,_ser(_mas(I.so[0].f,7))); S(m,I.so[0].code,5,90000);
      S(m,I.so[1].code,3,'Trackers 7-6');
      S(m,I.so[2].code,5,null);
      S(m,I.so[3].code,10,_ser('2026-10-30')); S(m,I.so[3].code,11,10000);
      const lr=_fila(m,'n|cobro:Solenium'); m.getCell(lr,2).value=_ser('2026-12-15'); m.getCell(lr,3).value='Shelters'; m.getCell(lr,4).value='COP'; m.getCell(lr,5).value=40000000;
      /* Enexa (automático): tocar lo gris solo avisa; un cobro nuevo sí se registra */
      S(m,I.en.code,5,I.en.m+1); S(m,I.en.code,10,_ser('2026-10-29')); S(m,I.en.code,11,5000);
      /* Eaglerise: correr un giro, subir otro, pagar otro por cruce */
      S(l,I.eg[0].code,2,_ser(I.egNueva)); S(l,I.eg[1].code,5,I.eg[1].m+500);
      S(l,I.eg[2].code,10,_ser('2026-10-30')); S(l,I.eg[2].code,11,1000); S(l,I.eg[2].code,12,'Cruce');
      /* Nexus: borrar la fila entera */
      l.spliceRows(_fila(l,I.nx.code),1);
      /* Magnum: una pagada, otra con fecha */
      S(l,I.mg[0].code,10,'Pagada: sí'); S(l,I.mg[1].code,2,_ser('2026-11-20'));
      /* un proveedor que no existe */
      const ul=l.rowCount+2; l.getCell(ul,1).value='Fulano de tal'; l.getCell(ul,2).value=_ser('2026-11-20'); l.getCell(ul,5).value=10;
      /* Precios: flete de uno, standby de otro */
      S(pr,I.pr1.cod,8,1000); S(pr,I.pr2.cod,16,'sí'); });
    /* después de bajarlo, en la herramienta: mover otra cuota de Solenium (el Excel no la toca), cambiar la que el Excel también cambia, y la fecha de otra factura */
    const c=_v3Cp('cobro:Solenium'); _v3LinSet(c,c.act,I.so[4].id,'f',_mas(I.so[4].f,3)); _v3LinSet(c,c.act,I.so[0].id,'m',95000);
    cxpPlan('magnum',I.mg[2].id,'2026-11-25');
    window._antes=_est(); window._nVer=JSON.stringify((PLANES.planes||[]).map(p=>(p.versiones||[]).length));
    const X=zpxComparar(_lee(window._b1));
    return {I,n:X.n,cuotas:X.cuotas.map(o=>o.c.n+':'+Object.keys(o.ap).join('')+(o.conf.length?'!'+o.conf.join(''):'')),nuevas:X.nuevas.length,quitar:X.quitar.map(o=>o.c.n+':'+o.porque),
      cobros:X.cobros.map(o=>o.c.n+':'+o.monto+':'+(o.id?'amarrado':'suelto')),pagos:X.pagos.map(o=>o.c.n+':'+o.m+':'+o.medio),fx:X.fx.map(o=>o.id+':'+(o.pag!=null?'pag':'')+(o.f||'')),
      precios:X.precios.map(ch=>(ch.calc?'calc':'')+(ch.standby!=null?'sb':'')),avisos:X.avisos,errores:X.errores}; });
  const I=P.I;
  ok('Solenium: 3 cuotas cambiadas (fecha y monto, concepto) y la que cambió en los dos lados queda marcada · '+P.cuotas.join(' '),
    P.cuotas.filter(s=>/^Solenium/.test(s)).length===2&&P.cuotas.includes('Solenium:fm!m')&&P.cuotas.includes('Solenium:c'));
  ok('Eaglerise: un giro corrido y otro con más monto · '+P.cuotas.filter(s=>/^Eagle/.test(s)).join(' '),P.cuotas.includes('Eaglerise:f')&&P.cuotas.includes('Eaglerise:m'));
  ok('quitar: Solenium (monto borrado) y Nexus (fila borrada) · '+P.quitar.join(' · '),P.quitar.length===2&&P.quitar.some(s=>/Solenium:borraste el monto/.test(s))&&P.quitar.some(s=>/Nexus · Singsun:borraste la fila/.test(s)));
  ok('una cuota nueva, un cobro amarrado (Solenium), uno al estado de cuenta (Enexa) y un pago por cruce · '+P.cobros.join(' ')+' · '+P.pagos.join(' '),
    P.nuevas===1&&P.cobros.includes('Solenium:10000:amarrado')&&P.cobros.includes('Enexa S.A.S:5000:suelto')&&P.pagos.includes('Eaglerise:1000:cruce'));
  ok('Magnum: una factura pagada y otra con fecha nueva; la que cambió solo en la herramienta no aparece · '+P.fx.join(' '),P.fx.length===2&&P.fx.includes(I.mg[0].id+':pag')&&P.fx.includes(I.mg[1].id+':2026-11-20'));
  ok('Precios: el flete calcula el precio y otro pasa a standby · '+P.precios.join(' '),P.precios.length===2&&P.precios.includes('calc')&&P.precios.includes('sb'));
  ok('avisos y errores: lo gris de Enexa avisa; "Fulano de tal" no se usa',P.avisos.some(s=>/Enexa S\.A\.S es automático \(gris\)/.test(s))&&P.errores.some(s=>/Fulano de tal/.test(s)));
  ok('cuenta de cambios: '+P.n,P.n===2+2+2+1+2+1+2+2);

  /* ---- la ventana y Aprobar ---- */
  const V=await p.evaluate(async()=>{ const f=new File([window._b1],'Zentrack_trabajo_30-oct.xlsx'); await zpxSubir({files:[f],value:''}); await new Promise(r=>setTimeout(r,100));
    const d=document.getElementById('zpxDlg'); return {t:(document.getElementById('zpxT')||{}).textContent,txt:d?d.textContent:'',btn:d&&d.querySelector('[data-zx="si"]')?d.querySelector('[data-zx="si"]').textContent:''}; });
  ok('al subir: ventana "Excel de trabajo · qué cambia" con Aprobar '+P.n+' cambios',V.t==='Excel de trabajo · qué cambia'&&V.btn==='Aprobar '+P.n+' cambios'&&/Me pagan/.test(V.txt)&&/Le pago/.test(V.txt)&&/queda lo del Excel/.test(V.txt));
  await p.evaluate(()=>document.querySelector('#zpxDlg [data-zx="si"]').click()); await p.waitForTimeout(150);
  const A=await p.evaluate(()=>{ const I=_I, so=_v3Cp('cobro:Solenium'), L=_v3Lin(so,so.act), g=id=>L.find(l=>l.id===id);
    const s0=g(I.so[0].id), s1=g(I.so[1].id), s2=g(I.so[2].id), s4=g(I.so[4].id), nueva=(PROM||[]).find(x=>x.cliente==='Solenium'&&x.fecha==='2026-12-15');
    const ab=ECA.filter(a=>a.cliente==='Solenium'&&a.fecha==='2026-10-30'&&Math.abs(a.usd-10000)<0.01), abE=ECA.filter(a=>a.cliente==='Enexa S.A.S'&&a.fecha==='2026-10-29'&&Math.abs(a.usd-5000)<0.01);
    const eg=_v3Cp('pago:eagle'), Le=_v3Lin(eg,eg.act), e0=Le.find(l=>l.id==='pc|'+I.egNueva+'|eagle'), e0v=Le.find(l=>l.id===I.eg[0].id), e1=Le.find(l=>l.id===I.eg[1].id);
    const reg=(PLANES.reg[I.eg[2].id]||[]).slice(-1)[0]||{}, nx=_v3Cp('pago:nexus'), nxL=_v3Lin(nx,nx.act).find(l=>l.id===I.nx.code.split('|').slice(2).join('|'));
    const log=((_v2Plan('cobro:Solenium')||{}).log||[]).map(e=>e.k);
    return {s0:s0&&s0.f===_mas(I.so[0].f,7)&&Math.abs(s0.m-90000)<0.01,s1:s1&&s1.c==='Trackers 7-6',s2:!s2,s4:s4&&s4.f===_mas(I.so[4].f,3),
      nueva:!!nueva&&nueva.mon==='COP'&&nueva.cop===40000000&&nueva.dest==='Shelters',ab:ab.length===1&&ab[0].cuota===I.so[3].id,abE:abE.length===1&&!abE[0].cuota,
      e0:!!e0&&!e0v&&Math.abs(e0.m-I.eg[0].m)<0.01,e1:!!e1&&Math.abs(e1.m-(I.eg[1].m+500))<0.01,reg:reg.medio==='cruce'&&Math.abs(reg.m-1000)<0.01,nx:!nxL,
      mg0:!!(CXPMIO['magnum:'+I.mg[0].id]||{}).pagada,mg1:(CXPMIO['magnum:'+I.mg[1].id]||{}).planFecha==='2026-11-20',mg2:(CXPMIO['magnum:'+I.mg[2].id]||{}).planFecha==='2026-11-25',
      pr1:((PRECIO[I.pr1.k]||{}).calc||{}).flete===1000,pr2:prEstado(_prEq(I.pr2.k))==='standby',
      log:['f','m','c','del','add'].every(k=>log.includes(k)),ver:JSON.stringify((PLANES.planes||[]).map(p=>(p.versiones||[]).length))===window._nVer}; });
  ok('Solenium: la cuota quedó con la fecha y el monto del Excel; el concepto cambió; la borrada salió',A.s0&&A.s1&&A.s2);
  ok('lo que cambió solo en la herramienta (otra cuota de Solenium, otra factura de Magnum) no se pisó',A.s4&&A.mg2);
  ok('cuota nueva en pesos (COP 40,000,000, Shelters) y el cobro amarrado a su cuota; el de Enexa va suelto al estado de cuenta',A.nueva&&A.ab&&A.abE);
  ok('Eaglerise: el giro se corrió (sin juntarse), el otro subió 500 y el pago quedó por cruce; Nexus sin la cuota borrada',A.e0&&A.e1&&A.reg&&A.nx);
  ok('Magnum: factura pagada y fecha de pago nueva, igual que en Proveedores',A.mg0&&A.mg1);
  ok('Precios: flete y standby aplicados',A.pr1&&A.pr2);
  ok('es el mismo acuerdo (ninguna versión nueva) y cada cambio quedó en sus notas',A.ver&&A.log);

  /* ---- subirlo otra vez: no repite nada ---- */
  const re=await p.evaluate(()=>{ const X=zpxComparar(_lee(window._b1)); return {n:X.n,a:X.avisos.length}; });
  ok('subir el mismo Excel otra vez no repite nada (cobros, pagos, cuota nueva)',re.n===0&&re.a>0);
  /* ---- Deshacer ---- */
  await p.evaluate(()=>Z27.undoFn&&Z27.undoFn()); await p.waitForTimeout(100);
  ok('Deshacer deja todo como antes de aprobar',await p.evaluate(()=>_est()===window._antes));

  /* ---- un pedido en standby no se gira: sus fechas de Andrés salen del Resumen, igual que en la Caja ---- */
  const SB=await p.evaluate(()=>{ const D=_z214Datos(), B=D.bloques.find(x=>x.c.prov==='eagle'||x.c.prov==='nexus'&&x.F.some(y=>y.kind==='nat'))||D.bloques.find(x=>x.F.some(y=>y.kind==='nat'));
    const nat=B.F.find(y=>y.kind==='nat'), ped=nat.con.split(' · ')[0], e=EQ.find(q=>(q.derrame||q.ordenId)===ped); if(!e) return {ok:false,ped};
    prStandby(e,true); const D2=_z214Datos(), G=_z26Grilla(), B2=D2.bloques.find(x=>x.c.id===B.c.id), S=_z214Sem(B2.F,'p',D2), g=G.filas.find(x=>x.c&&x.c.id===B.c.id);
    const igual=S.w.every((v,i)=>Math.abs(v+(i===0?S.atr:0)-g.w[i])<=1), sale=!B2.F.some(y=>y.kind==='nat'&&y.con.split(' · ')[0]===ped);
    prStandby(e,false); return {ok:igual&&sale,ped}; });
  ok('un pedido en standby ('+SB.ped+') sale del Resumen como sale de la Caja',SB.ok);

  /* ---- lo pagado no se toca; con abonos no se quita ---- */
  const G=await p.evaluate(async()=>{ const eg=_v3Cp('pago:eagle'), hoy=_p14Iso(TODAY), L=_z27Vista(eg).L.filter(x=>x.l.f>hoy&&x.e.pend>0.5);
    const a=L[0].l, bb=L[1].l; z27Pagar(eg.id,a.id,{m:a.m,f:'2026-10-30',medio:'banco'}); z27Pagar(eg.id,bb.id,{m:100,f:'2026-10-30',medio:'banco'});
    const buf=await _baja(), ca='p|pago:eagle|'+a.id, cb='p|pago:eagle|'+bb.id;
    const b2=await _ed(buf,async wb=>{ const l=wb.getWorksheet('Le pago'); l.getCell(_fila(l,ca),2).value=_ser(_mas(a.f,7)); l.getCell(_fila(l,cb),5).value=null; });
    const X=zpxComparar(_lee(b2)); return {n:X.n,a:X.avisos}; });
  ok('una cuota pagada no se cambia y una con pagos no se quita (solo avisa)',G.n===0&&G.a.some(s=>/ya está pagada/.test(s))&&G.a.some(s=>/tiene pagos registrados/.test(s)));

  /* ---- el Excel viejo sigue sirviendo ---- */
  const viejo=await p.evaluate(()=>{ const wb=XLSX.read(new Uint8Array(XLSX.write(zpxLibro(),{type:'array',bookType:'xlsx'})),{type:'array'}), X=zpxComparar(wb); return {v:!!X.v214,n:X.n}; });
  ok('el Excel de planes viejo se sigue pudiendo subir',!viejo.v&&viejo.n===0);
  /* ---- sin internet: baja el sencillo ---- */
  sinExcelJS=true; await p.evaluate(()=>{ window.ExcelJS=undefined; document.querySelectorAll('script[src*="exceljs"]').forEach(s=>s.remove()); });
  const [dl2]=await Promise.all([p.waitForEvent('download',{timeout:20000}),p.evaluate(()=>zpxDescargar())]);
  ok('si no carga el armador de Excel, baja el Excel sencillo de antes ('+dl2.suggestedFilename()+')',/^Zentrack_planes_2026-10-30\.xlsx$/.test(dl2.suggestedFilename()));

  ok('no hay llaves nuevas en el estado',await p.evaluate(()=>Object.keys(JSON.parse(serializeState())).sort().join(','))===llaves0);
  ok('sin errores de página'+(errs.length?': '+errs.slice(0,2).join(' | '):''),errs.length===0);
  console.log('\n'+n+' OK · '+f+' fallas'); await b.close(); process.exit(f?1:0);
})();
