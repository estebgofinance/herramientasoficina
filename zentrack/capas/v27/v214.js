/* ===================================================================
   v2.14 · Excel de trabajo: planes con formato, Resumen que se mueve solo y "solo cuenta lo que cambias tú"
   Esteban (19-nov-2026) aprobó la propuesta "Excel de trabajo Zentrack" con 1a 2a 3a 4a 5a. Esta es la primera
   entrega (planes y Resumen); la v2.15 suma estados de cuenta, abonos, pedidos y precios con fórmula.
   - Descargar Excel (Planes): Resumen, Me pagan, Le pago, Precios y Cómo se usa, con formato (ExcelJS).
     · Me pagan / Le pago: un bloque plegable por cliente o proveedor, una fila por cuota, igual que Planes › Cuotas.
       Crema con letra azul = se cambia; gris = solo ver (cobrada, pagada, automática, fecha de Andrés).
       Dos filas libres en cada bloque editable para cuotas nuevas. "Cobro/Pago nuevo" registra lo que entró o salió.
     · Magnum y TIBA factura por factura: la fecha de pago y "Pagada: sí / no" (las mismas marcas de Proveedores).
     · Resumen: 12 semanas por contraparte con SUMAR.SI.CONJUNTO sobre "Falta US$"; se mueve al cambiar una cuota.
       Fijos e impuestos y "Lo paga Finkargo" van fijos (salen de la Caja del día en que se baja).
     · Hojas escondidas: Listas (lo que se elige) y Base (muy escondida: cómo estaba cada fila al bajarlo).
   - Subir: solo cuenta lo que cambió frente a la Base. Lo que la herramienta cambió después (una carga, un cambio
     en Planes) no se pisa si en el Excel no se tocó; si los dos cambiaron lo mismo, queda lo del Excel y se avisa.
     Una cuota cambiada corrige el mismo acuerdo y deja su nota (como en Planes); no crea un acuerdo nuevo.
     No se quita una cuota que ya tiene pagos o abonos, ni se cambia una ya pagada o cobrada.
   - El Excel de planes viejo (Léeme, Pagos, Cobros, Precios) se sigue pudiendo subir.
   Estado: no agrega llaves.
   =================================================================== */
var Z214={};
const _Z214MARCA='Zentrack · Excel de trabajo';
const _Z214PRE=['Cliente','Pedido','Proyecto','Equipo','Cant.','Estado','Costo China','Flete','Aduana','Zentrack','Margen %','Precio','Factura n.º','Fecha factura','Valor factura','Standby','Código (no tocar)'];
const _z214Fd=iso=>{ const d=iso?_p14D(iso):null; return d?_p14F(d):''; };
const _z214FdL=iso=>{ const d=iso?_p14D(iso):null; return d?_p14F(d)+'-'+d.getFullYear():''; };
const _z214Din=(mon,m)=>mon==='COP'?'COP '+_z213Cop(m):'US$ '+_z213Usd(m);
function _z214Mon(v){ const t=(''+(v==null?'':v)).trim().toUpperCase(); if(!t) return ''; if(/COP|PESO|\$COL/.test(t)) return 'COP'; if(/US|DOL/.test(t)) return 'USD'; return '?'; }
function _z214Ser(iso){ const s=iso?_zpxSerial(iso):''; return s===''?null:s; }

/* ---------- 1. los datos: lo mismo que Planes › Cuotas ---------- */
function _z214Bloque(c,trm){
  const V=_z27Vista(c), china=c.dir==='p'&&!!_V3PROV[c.prov], fx=c.tipo==='Regla'&&c.act==='base'&&(c.prov==='magnum'||c.prov==='tiba');
  const edit=V.edit&&!fx, pc=_z213EnPC(c,c.act), su=_z213SoloUsd(c), F=[], pre=c.dir==='c'?'c|':'p|';
  if(fx) _z2131Fx(c).forEach(x=>{ const cop=x.cop!=null, m=cop?Math.round(x.cop):_z213r2(x.usd), w=_v3Wk(x.iso);
    F.push({code:'f|'+c.prov+'|'+x.id,kind:'fx',f:x.iso,con:'Factura '+x.id+' · vence '+_z214Fd(x.vence)+(x.partes?' · en partes (ver Proveedores)':''),mon:cop?'COP':'USD',m,
      cub:x.pag?m:0,est:x.pag?'Pagada':(w===0?'Esta semana':(w===-1?'Vencida':'Programada')),done:x.pag,falta:x.pag?0:_z213r2(x.usd),pag:x.pag,partes:x.partes,plan:x.plan||''}); });
  else if(edit||!china) V.L.forEach(x=>{ const l=x.l, e=x.e;
    if(edit){ const cop=_z2132EsCop(l), m=cop?Math.round(+l.cop):_z213r2(l.m), done=e.pend<=0.5, pend=done?0:Math.max(0,e.pend);
      let cub=done?m:(cop?Math.max(0,Math.round(m-pend*trm)):_z213r2(Math.max(0,m-pend)));
      if(cop&&!done&&cub<_Z2132TOL) cub=0;   /* centavos de la TRM: no es un cobro */
      F.push({code:pre+c.id+'|'+l.id,kind:'q',f:l.f||'',con:pc?'Giro a China':_z213Con(l),mon:cop?'COP':'USD',m,cub,est:e.t,done,falta:_z213r2(pend),pc,su}); }
    else F.push({code:'a|'+c.id+'|'+l.id,kind:'a',f:l.f||'',con:_z213Con(l)||'',mon:'USD',m:_z213r2(l.m),cub:0,est:e.t,done:false,falta:_z213r2(l.m)}); });
  if(china&&c.fifo) c.fifo.R.forEach(r=>{ if(r.rest<0.5||r.d.venc||!r.d.f) return;
    F.push({code:'a|'+c.id+'|nat|'+r.d.key,kind:'nat',f:_p14Iso(r.d.f),con:[r.d.ped,r.d.tipo].filter(Boolean).join(' · ')+' · fecha de Andrés, sin plan',mon:'USD',m:_z213r2(r.rest),cub:0,est:'Sin plan',done:false,falta:_z213r2(r.rest)}); });
  F.sort((a,b)=>(a.f||'9')<(b.f||'9')?-1:((a.f||'9')>(b.f||'9')?1:(a.code<b.code?-1:1)));
  const vAct=_v3Vers(c).find(v=>v.id===c.act)||{t:c.act}, nomV=(''+vAct.t).replace(/^[a-z0-9]+ · /i,'');
  let txt;
  if(fx) txt='factura por factura · cambia la fecha de pago o pon "Pagada: sí"';
  else if(edit) txt=china&&!V.L.length?'sin acuerdo · escribe las cuotas en las filas libres':'acuerdo vigente: '+nomV;
  else txt=china?'sin acuerdo · fechas de Andrés':'automático ('+(c.baseT||'')+') · se cambia en la herramienta';
  if(china&&(+c.sinPlan||0)>0.5) txt+=' · vencido sin acuerdo '+fmtUSDs(c.sinPlan)+' (no cuenta hasta que lo programes)';
  if(!c.enCaja) txt+=' · fuera de la Caja';
  return {c,V,china,fx,edit,pc,su,F,txt}; }
/* lo que está en standby no se gira (v2.10): las fechas de Andrés se cuentan como en la Caja */
function _z214SinStandby(fn){ const s=cjPagos;
  cjPagos=function(){ return s.apply(this,arguments).filter(p=>!(p&&p.e&&p.e.mfg&&p.tipo!=='otros'&&p.tipo!=='tercero'&&typeof prEstado==='function'&&prEstado(p.e)==='standby')); };
  try{ return fn(); } finally{ cjPagos=s; } }
function _z214Datos(){
  const M=_z214SinStandby(()=>_v3Fichas()), C=M.C, trm=_z213Trm(), hoy=_p14Iso(TODAY), L0=_v3L0(), W=[];
  for(let i=0;i<=12;i++) W.push(_p14Iso(addD(L0,7*i)));
  const bloques=C.map(c=>_z214Bloque(c,trm)), extra={c:[],p:[]};
  try{ _z26Grilla().filas.forEach(f=>{ if(f.c) return; const w=f.w.slice(0,12).map(v=>+v||0); while(w.length<12) w.push(0);
    if(w.some(v=>Math.abs(v)>0.5)) extra[f.dir].push({n:f.n,sub:f.sub||'',w}); }); }catch(e){ console.warn('v2.14 grilla',e); }
  return {C,bloques,trm,hoy,W,extra,ver:((document.getElementById('verTag')||{}).textContent||'').trim()}; }
/* lo que falta de un bloque, por semana (igual que las fórmulas del Resumen) */
function _z214Sem(F,dir,D){ const ini=dir==='c'?D.hoy:D.W[0], o={atr:0,w:new Array(12).fill(0),des:0};
  F.forEach(x=>{ const v=+x.falta||0; if(!x.f||Math.abs(v)<0.005) return;
    if(x.f<ini){ o.atr+=v; return; } if(x.f>=D.W[12]){ o.des+=v; return; }
    for(let i=0;i<12;i++){ if(x.f>=(i===0?ini:D.W[i])&&x.f<D.W[i+1]){ o.w[i]+=v; return; } } });
  o.tot=o.atr+o.w.reduce((a,b)=>a+b,0)+o.des; return o; }
function _z214PrFila(e){ const r=_prReg(e)||{}, cc=r.calc||{}, f=r.fac||{}, s=prEstado(e), est={sin:'Sin precio',provisional:'Provisional',facturado:'Facturado',standby:'Standby'};
  return [e.cliente||'Por asignar',e.derrame||e.ordenId||'',e.proj||'',e.mfg==='Singsun'?'Tracker':'Shelter',+e.qty||1,est[s]+(s==='provisional'&&_prDespachado(e)?' · despachado':''),_z27r2(_pcCosto(e)),
    _zpxR(cc.flete),_zpxR(cc.aduana),_zpxR(cc.extra),cc.margen!=null?Math.round(cc.margen*1000)/10:'',precioVenta(e)>0?_z27r2(precioVenta(e)):'',f.num||'',f.fecha?_zpxSerial(f.fecha):'',f.valor?_z27r2(f.valor):'',s==='standby'?'sí':'no','x|'+kOf(e)]; }
function _z214Pedidos(){ return EQ.filter(e=>cobroModo(e)!=='especial').slice().sort((a,b)=>(''+(a.cliente||'')).localeCompare(''+(b.cliente||''))||(''+(a.derrame||'')).localeCompare(''+(b.derrame||''),undefined,{numeric:true})); }

/* ---------- 2. armar el libro ---------- */
function _z214Libro(ExcelJS,D){
  const wb=new ExcelJS.Workbook(); wb.creator='Zentrack'; wb.created=new Date(); wb.calcProperties.fullCalcOnLoad=true;
  const FU='Arial', AZUL='FF0B4FB3', CREMA='FFFFF3D1', GRIS='FF6B7178', NEGRO='FF17181A', CLARO='FFF3F4F6', BLOQ='FFE4EBF3', CAB='FF2B3A4A', BLANCO='FFFFFFFF', LINEA='FFD5DAE0';
  const USD='#,##0.00', COP='#,##0', RES='#,##0;[Red]-#,##0;"—"', FEC='d-mmm-yy';
  const TRM='Resumen!$B$2', HOY=_z214FdL(D.hoy);
  const st=(cl,o)=>{ o=o||{}; cl.font={name:FU,size:o.sz||10,bold:!!o.b,italic:!!o.i,color:{argb:o.col||NEGRO}};
    if(o.fill) cl.fill={type:'pattern',pattern:'solid',fgColor:{argb:o.fill}}; if(o.fmt) cl.numFmt=o.fmt;
    if(o.al) cl.alignment={horizontal:o.al,vertical:'middle'}; if(o.bt) cl.border={top:{style:'thin',color:{argb:LINEA}}}; };
  const IN={col:AZUL,fill:CREMA}, VE={col:GRIS};
  const wr=wb.addWorksheet('Resumen',{views:[{state:'frozen',xSplit:1,ySplit:5,showGridLines:false}],properties:{tabColor:{argb:CAB}}});
  const wsC=wb.addWorksheet('Me pagan',{views:[{state:'frozen',xSplit:1,ySplit:4,showGridLines:false}],properties:{outlineLevelRow:1,tabColor:{argb:'FF2E6E5A'}}});
  const wsP=wb.addWorksheet('Le pago',{views:[{state:'frozen',xSplit:1,ySplit:4,showGridLines:false}],properties:{outlineLevelRow:1,tabColor:{argb:'FFB3261E'}}});
  const wpr=wb.addWorksheet('Precios',{views:[{state:'frozen',xSplit:2,ySplit:4,showGridLines:false}]});
  const wu=wb.addWorksheet('Cómo se usa',{views:[{showGridLines:false}]});
  const wl=wb.addWorksheet('Listas',{state:'hidden'});
  const wbse=wb.addWorksheet('Base',{state:'veryHidden'});
  const base=[];
  const nom={c:D.bloques.filter(b=>b.c.dir==='c').map(b=>b.c.n),p:D.bloques.filter(b=>b.c.dir==='p').map(b=>b.c.n)};
  /* Listas: lo que se elige en las casillas */
  [nom.c,nom.p,['USD','COP'],['Banco','Finkargo','Cruce'],['Pagada: no','Pagada: sí'],['sí','no']].forEach((L,j)=>L.forEach((v,i)=>{ wl.getCell(i+1,j+1).value=v; }));
  const lista=(cl,col,n)=>{ cl.dataValidation={type:'list',allowBlank:true,showErrorMessage:false,formulae:['Listas!$'+col+'$1:$'+col+'$'+Math.max(1,n)]}; };

  /* ---- Me pagan / Le pago ---- */
  const hojaCuotas=(ws,dir)=>{ const cobro=dir==='c';
    ws.properties.outlineProperties={summaryBelow:false,summaryRight:false};
    const H=cobro?['Cliente','Fecha','Concepto','Moneda','Monto','US$','Estado','Falta US$','Cobrado','Cobro nuevo: fecha','Cobro nuevo: monto','Código']
      :['Proveedor','Fecha','Concepto','Moneda','Monto','US$','Estado','Falta US$','Pagado','Pago nuevo: fecha','Pago nuevo: monto','Medio','Código'];
    ws.columns=(cobro?[26,11,44,8,15,13,20,13,14,13,15,34]:[26,11,44,8,15,13,20,13,14,13,15,11,34]).map(w=>({width:w}));
    const nc=H.length; ws.getColumn(nc).hidden=true;
    ws.getCell('A1').value=cobro?'ME PAGAN · cuotas de tus clientes':'LE PAGO · cuotas a tus proveedores'; st(ws.getCell('A1'),{b:true,sz:13});
    ws.getCell('A2').value='Bajado el '+HOY+' · '+D.ver+' · las cuotas en pesos se pasan a US$ con la TRM de la hoja Resumen'; st(ws.getCell('A2'),VE);
    ws.getCell('A3').value='Crema con letra azul = lo cambias tú. Gris = solo ver. Cada '+(cobro?'cliente':'proveedor')+' se pliega con el − de la izquierda. Para quitar una cuota, borra su monto.'; st(ws.getCell('A3'),VE);
    H.forEach((h,i)=>{ const cl=ws.getCell(4,i+1); cl.value=h; st(cl,{b:true,col:BLANCO,fill:CAB}); cl.alignment={horizontal:i>=4&&i<=10&&i!==6?'right':'left',vertical:'middle',wrapText:true}; });
    ws.getRow(4).height=28;
    let r=5;
    D.bloques.filter(b=>b.c.dir===dir).forEach(B=>{ const c=B.c, F=B.F, libres=B.edit?2:0, h0=r;
      const hc=ws.getCell(r,1); hc.value='▾ '+c.n; ws.getCell(r,3).value=B.txt; ws.getCell(r,nc).value='g|'+c.id;
      for(let j=1;j<nc;j++) st(ws.getCell(r,j),{b:j===1||j===8,i:j===3,fill:BLOQ,col:j===3?GRIS:NEGRO,fmt:j===8?USD:null});
      const n=F.length+libres;
      if(n) ws.getCell(r,8).value={formula:'SUBTOTAL(9,H'+(r+1)+':H'+(r+n)+')',result:_z213r2(F.reduce((a,x)=>a+(+x.falta||0),0))};
      r++;
      const fila=(x,libre)=>{ const row=ws.getRow(r); row.outlineLevel=1; const cop=x.mon==='COP', fm=libre?USD:(cop?COP:USD);
        const set=(j,v,o)=>{ const cl=ws.getCell(r,j); if(v!==undefined&&v!==null&&v!=='') cl.value=v; st(cl,o); return cl; };
        const gris=x.done||x.kind==='a'||x.kind==='nat', ed=!gris&&!libre&&x.kind==='q', fil=x.done?CLARO:null;
        const o=(edita,extra)=>Object.assign(edita?Object.assign({},IN):Object.assign({},VE,{fill:fil}),extra||{});
        set(1,libre?c.n:c.n,libre?Object.assign({},IN):o(false));
        if(libre) lista(ws.getCell(r,1),cobro?'A':'B',cobro?nom.c.length:nom.p.length);
        set(2,_z214Ser(x.f),o(ed||libre||(x.kind==='fx'&&!x.pag&&!x.partes),{fmt:FEC,al:'left'}));
        set(3,x.con,o((ed||libre)&&!B.pc,{}));
        const mc=set(4,libre?(B.su?'USD':null):x.mon,o((ed||libre)&&!B.su,{al:'center'})); if((ed||libre)&&!B.su) lista(mc,'C',2);
        set(5,libre?null:x.m,o(ed||libre,{fmt:fm}));
        const er='E'+r, dr='D'+r, ir='I'+r, kr='K'+r, jr='J'+r;
        ws.getCell(r,6).value={formula:'IF('+er+'="","",IF('+dr+'="COP",'+er+'/'+TRM+','+er+'))',result:libre?'':_z213r2(cop?x.m/D.trm:x.m)}; st(ws.getCell(r,6),o(false,{fmt:USD}));
        set(7,libre?'cuota nueva':x.est,o(false,{i:libre}));
        const fh=x.kind==='fx'?'IF(ISNUMBER(SEARCH(": s",'+jr+')),0,IF('+er+'="","",'+er+'/IF('+dr+'="COP",'+TRM+',1)))'
          :'IF('+er+'="","",MAX(0,'+er+'-N('+ir+')-N('+kr+'))/IF('+dr+'="COP",'+TRM+',1))';
        ws.getCell(r,8).value={formula:fh,result:libre?'':_z213r2(x.falta)}; st(ws.getCell(r,8),o(false,{fmt:USD,b:!x.done}));
        set(9,!libre&&x.cub>0.005?x.cub:null,o(false,{fmt:fm}));
        if(x.kind==='fx'){ const pj=set(10,x.pag?'Pagada: sí':'Pagada: no',o(true)); lista(pj,'E',2); set(11,null,o(false)); if(!cobro) set(12,null,o(false)); }
        else { const nue=libre||(ed&&!x.done)||(cobro&&x.kind==='a'&&c.tipo==='Contrato');
          set(10,null,o(nue,{fmt:FEC,al:'left'})); set(11,null,o(nue,{fmt:fm}));
          if(!cobro){ const me=set(12,null,o(nue)); if(nue) lista(me,'D',3); } }
        ws.getCell(r,nc).value=libre?'n|'+c.id:x.code;
        if(!libre){ const b=x.kind==='q'?{k:'q',f:x.f,c:x.con,mon:x.mon,m:x.m,done:!!x.done}:(x.kind==='fx'?{k:'fx',f:x.f,plan:x.plan||'',pag:!!x.pag,partes:!!x.partes}:{k:'a',f:x.f,m:x.m});
          base.push([x.code,JSON.stringify(b)]); }
        r++; };
      F.forEach(x=>fila(x,false));
      for(let k=0;k<libres;k++) fila({mon:B.su?'USD':'',kind:'q'},true);
      if(!n){ ws.getCell(h0,8).value=0; }
      r++; });
    ws.getCell(r+1,1).value=cobro?'Cliente nuevo: agrégalo en la herramienta (Estados de cuenta) y vuelve a bajar el Excel.':'Proveedor nuevo: agrégalo en la herramienta y vuelve a bajar el Excel.'; st(ws.getCell(r+1,1),VE);
    return ws; };
  hojaCuotas(wsC,'c'); hojaCuotas(wsP,'p');

  /* ---- Resumen ---- */
  wr.columns=[{width:30}].concat(new Array(13).fill({width:11.5}),[{width:14},{width:12.5}]);
  const LET='ABCDEFGHIJKLMNOP';
  wr.getCell('A1').value='RESUMEN · lo que entra y sale de tus planes, semana a semana (US$)'; st(wr.getCell('A1'),{b:true,sz:13});
  wr.getCell('A2').value='TRM oficial del '+HOY+' →'; st(wr.getCell('A2'),VE);
  wr.getCell('B2').value=_z213r2(D.trm); st(wr.getCell('B2'),Object.assign({fmt:USD},IN));
  wr.getCell('C2').value='Hoy'; st(wr.getCell('C2'),Object.assign({al:'right'},VE)); wr.getCell('D2').value=_z214Ser(D.hoy); st(wr.getCell('D2'),Object.assign({fmt:FEC,al:'left'},VE));
  wr.getCell('A3').value='Se recalcula solo: cambias una cuota en "Me pagan" o "Le pago" y esta hoja se mueve. Aquí no se escribe nada (la TRM solo sirve para los cálculos de este Excel).'; st(wr.getCell('A3'),VE);
  const hd=['US$','Atrasado'].concat(new Array(12).fill(0).map((x,i)=>'Sem '+(i+1)),['Después','Total']);
  hd.forEach((h,i)=>{ const cl=wr.getCell(4,i+1); cl.value=h; st(cl,{b:true,col:BLANCO,fill:CAB,al:i?'right':'left'}); });
  wr.getCell('A5').value='semana que empieza el →'; st(wr.getCell('A5'),Object.assign({i:true},VE));
  wr.getCell('B5').value='antes'; st(wr.getCell('B5'),Object.assign({al:'right',i:true},VE));
  for(let i=0;i<=12;i++){ const cl=wr.getCell(5,i+3); cl.value=_z214Ser(D.W[i]); st(cl,Object.assign({fmt:i===12?'"desde "d-mmm':'d-mmm',al:'right'},VE)); }
  let r=6; const tot={}, filasR={c:[],p:[]};
  const grupo=t=>{ wr.getCell(r,1).value=t; for(let j=1;j<=16;j++) st(wr.getCell(r,j),{b:true,fill:BLOQ}); r++; };
  const sumifs=(dir,rr,crit)=>{ const sh=dir==='c'?"'Me pagan'":"'Le pago'"; return 'SUMIFS('+sh+'!$H:$H,'+sh+'!$A:$A,$A'+rr+(crit?','+crit.map(([op,ref])=>sh+'!$B:$B,"'+op+'"&'+ref).join(','):'')+')'; };
  const filaCp=(B,dir)=>{ const S=_z214Sem(B.F,dir,D), ini=dir==='c'?'$D$2':'$C$5';
    wr.getCell(r,1).value=B.c.n; st(wr.getCell(r,1),{});
    const put=(j,f,v)=>{ const cl=wr.getCell(r,j); cl.value={formula:f,result:_z213r2(v)}; st(cl,{fmt:RES,col:j===2&&dir==='c'?GRIS:NEGRO}); };
    put(2,sumifs(dir,r,[['<',ini]]),S.atr);
    for(let i=0;i<12;i++){ const a=i===0?ini:LET[i+2]+'$5', b=LET[i+3]+'$5'; put(i+3,sumifs(dir,r,[['>=',a],['<',b]]),S.w[i]); }
    put(15,sumifs(dir,r,[['>=','$O$5']]),S.des);
    const cl=wr.getCell(r,16); cl.value={formula:'SUM(B'+r+':O'+r+')',result:_z213r2(S.tot)}; st(cl,{fmt:RES,b:true});
    filasR[dir].push({r,v:[S.atr].concat(S.w,[S.des])}); r++; };
  const filaFija=(x,dir)=>{ wr.getCell(r,1).value=x.n+' · de la Caja'; st(wr.getCell(r,1),Object.assign({i:true},VE));
    st(wr.getCell(r,2),{fmt:RES}); x.w.forEach((v,i)=>{ const cl=wr.getCell(r,i+3); cl.value=_z213r2(v); st(cl,Object.assign({fmt:RES},VE)); });
    st(wr.getCell(r,15),{fmt:RES}); const cl=wr.getCell(r,16); cl.value={formula:'SUM(B'+r+':O'+r+')',result:_z213r2(x.w.reduce((a,b)=>a+b,0))}; st(cl,Object.assign({fmt:RES},VE));
    filasR[dir].push({r,v:[0].concat(x.w,[0])}); r++; };
  const total=(t,dir)=>{ const L=filasR[dir], v=new Array(14).fill(0); L.forEach(f=>f.v.forEach((x,i)=>{ v[i]+=x; }));
    wr.getCell(r,1).value=t; st(wr.getCell(r,1),{b:true,bt:true});
    for(let j=2;j<=16;j++){ const col=LET[j-1], cl=wr.getCell(r,j), val=j===16?v.reduce((a,b)=>a+b,0):v[j-2];
      cl.value=L.length?{formula:j===16?'SUM(B'+r+':O'+r+')':'SUM('+L.map(f=>col+f.r).join(',')+')',result:_z213r2(val)}:0; st(cl,{fmt:RES,b:true,bt:true}); }
    tot[dir]={r,v}; r++; };
  grupo('ENTRA · me pagan');
  D.bloques.filter(B=>B.c.dir==='c'&&B.c.enCaja).forEach(B=>filaCp(B,'c')); D.extra.c.forEach(x=>filaFija(x,'c'));
  total('Total entra','c'); r++;
  grupo('SALE · le pago');
  D.bloques.filter(B=>B.c.dir==='p'&&B.c.enCaja).forEach(B=>filaCp(B,'p')); D.extra.p.forEach(x=>filaFija(x,'p'));
  total('Total sale','p'); r++;
  const E=tot.c, S=tot.p, neto=[]; wr.getCell(r,1).value='Neto (entra − sale)'; st(wr.getCell(r,1),{b:true,bt:true});
  for(let i=0;i<12;i++){ const col=LET[i+2], v=E.v[i+1]-S.v[i+1]-(i===0?S.v[0]:0); neto.push(v);
    const cl=wr.getCell(r,i+3); cl.value={formula:col+E.r+'-'+col+S.r+(i===0?'-$B$'+S.r:''),result:_z213r2(v)}; st(cl,{fmt:RES,b:true,bt:true}); }
  [2,15,16].forEach(j=>st(wr.getCell(r,j),{bt:true})); const rN=r; r++;
  wr.getCell(r,1).value='Acumulado desde esta semana'; st(wr.getCell(r,1),{b:true}); let acu=0;
  for(let i=0;i<12;i++){ acu+=neto[i]; const col=LET[i+2], prev=LET[i+1], cl=wr.getCell(r,i+3);
    cl.value={formula:i===0?col+rN:prev+r+'+'+col+rN,result:_z213r2(acu)}; st(cl,{fmt:RES,b:true}); }
  r+=2;
  ['Lo atrasado de proveedores cuenta en la semana 1 (hay que pagarlo). Lo atrasado de clientes no cuenta hasta que lo vuelvas a programar, igual que en la Caja.',
   'Las filas "de la Caja" (fijos, impuestos, lo que paga Finkargo) son la foto del '+HOY+': aquí no se cambian.',
   'Las semanas van de lunes a domingo; la semana 1 de clientes empieza hoy.'].forEach(t=>{ wr.getCell(r,1).value=t; st(wr.getCell(r,1),VE); r++; });

  /* ---- Precios ---- */
  const PH=_Z214PRE.slice(0,16).concat(['Código']);
  wpr.columns=[20,12,34,9,6,22,13,11,11,11,10,13,13,13,13,9,30].map(w=>({width:w})); wpr.getColumn(17).hidden=true;
  wpr.getCell('A1').value='PRECIOS · precio de venta de cada pedido (US$)'; st(wpr.getCell('A1'),{b:true,sz:13});
  wpr.getCell('A2').value='Flete, aduana, Zentrack y margen calculan el precio provisional; o escribe el precio. Al facturar: número, fecha y valor. Standby: sí o no.'; st(wpr.getCell('A2'),VE);
  wpr.getCell('A3').value='Un pedido facturado solo cambia corrigiendo la factura.'; st(wpr.getCell('A3'),VE);
  PH.forEach((h,i)=>{ const cl=wpr.getCell(4,i+1); cl.value=h; st(cl,{b:true,col:BLANCO,fill:CAB}); });
  let rp=5;
  _z214Pedidos().forEach(e=>{ const v=_z214PrFila(e), fac=prEstado(e)==='facturado';
    v.forEach((x,j)=>{ const cl=wpr.getCell(rp,j+1); if(x!==''&&x!=null) cl.value=x;
      const ed=j>=7&&j<=15&&!(fac&&j<=11);
      st(cl,Object.assign(ed?Object.assign({},IN):Object.assign({},VE),{fmt:j===13?FEC:([6,7,8,9,11,14].indexOf(j)>=0?USD:null)}));
      if(j===15) lista(cl,'F',2); });
    base.push([v[16],JSON.stringify({k:'pr',v:v.slice(7,16)})]); rp++; });

  /* ---- Cómo se usa ---- */
  wu.getColumn(1).width=128;
  ['CÓMO SE USA ESTE EXCEL','',
   '1. Cambia lo crema (letra azul). Lo gris es solo para ver: lo cobrado, lo pagado, lo automático y las fechas de Andrés.',
   '2. Cuota nueva: escríbela en una fila libre de ese cliente o proveedor (fecha, concepto, moneda, monto). Si necesitas más filas, inserta una y elige el nombre en la columna A.',
   '3. Para quitar una cuota, borra su monto (o la fila). Una cuota con pagos o abonos registrados no se quita desde aquí.',
   '4. Para registrar lo que te pagaron o lo que pagaste, llena "nuevo: fecha" y "nuevo: monto" en la fila de esa cuota, en la moneda de la cuota (monto vacío = lo que falta). En Le pago, el medio: Banco, Finkargo o Cruce.',
   '5. Magnum y TIBA: cambia la fecha de pago de cada factura o pon "Pagada: sí".',
   '6. El Resumen se recalcula solo. La TRM de arriba solo sirve para los cálculos de este Excel.',
   '7. Súbelo con "Cargar archivo" o con "Subir Excel" en Planes. Verás qué cambia antes de aprobar, y todo tiene Deshacer.',
   '8. Solo cuenta lo que cambiaste aquí: lo que la herramienta cambió después de bajarlo (otra carga, un cambio en Planes) no se pisa.',
   '9. No cambies la columna Código (está escondida) ni las hojas escondidas.',
   '','Bajado el '+HOY+' · '+D.ver].forEach((t,i)=>{ const cl=wu.getCell(i+1,1); cl.value=t; st(cl,i===0?{b:true,sz:13}:(i>=11?VE:{})); cl.alignment={wrapText:true,vertical:'top'}; });

  /* ---- Base: cómo estaba cada fila al bajarlo (para saber qué cambiaste tú) ---- */
  wbse.getCell('A1').value=_Z214MARCA; wbse.getCell('B1').value=D.hoy; wbse.getCell('C1').value=D.ver; wbse.getCell('D1').value=_z213r2(D.trm);
  base.forEach((x,i)=>{ wbse.getCell(i+2,1).value=x[0]; wbse.getCell(i+2,2).value=x[1]; });
  return wb; }
function _z214Bajar(buf,nombre){ const url=URL.createObjectURL(new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  const a=document.createElement('a'); a.href=url; a.download=nombre; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(url); a.remove(); },1500); }
const _zpxDescargarSencillo=zpxDescargar;
zpxDescargar=async function(){ let X=null;
  try{ X=await _cargarExcelJS(); }catch(e){ console.warn('v2.14 ExcelJS',e); }
  if(!X){ z26Aviso('No pude cargar el armador de Excel (¿sin internet?): va el Excel sencillo de antes.'); return _zpxDescargarSencillo(); }
  try{ const buf=await _z214Libro(X,_z214Datos()).xlsx.writeBuffer(); _z214Bajar(buf,'Zentrack_trabajo_'+_p14F(TODAY)+'.xlsx'); return true; }
  catch(err){ console.warn(err); z26Aviso('No pude armar el Excel: '+(err&&err.message||err)); return false; } };

/* ---------- 3. leer lo que subió y ver qué cambió él ---------- */
function _z214EsNuevo(wb){ const s=wb&&wb.Sheets&&wb.Sheets['Base']; return !!(s&&s.A1&&(''+s.A1.v).indexOf(_Z214MARCA)===0); }
function _z214Base(wb){ const R=XLSX.utils.sheet_to_json(wb.Sheets['Base'],{header:1,raw:true,defval:'',blankrows:true}), B={};
  R.slice(1).forEach(r=>{ const k=(''+(r[0]==null?'':r[0])).trim(); if(!k) return; try{ B[k]=JSON.parse(r[1]); }catch(e){} }); return B; }
function _z214Hoja(wb,nombre,primera){ const ws=wb.Sheets[nombre]; if(!ws) return null;
  const R=XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:'',blankrows:true}), hr=R.findIndex(r=>(''+r[0]).trim()===primera); if(hr<0) return null;
  const H=R[hr].map(h=>(''+h).trim()), o=XLSX.utils.decode_range(ws['!ref']||'A1'), r0=o.s.r;
  return {H,ix:n=>H.indexOf(n),filas:R.slice(hr+1).map((r,k)=>({r,fila:r0+hr+k+2}))}; }
const _z214Tol=mon=>mon==='COP'?0.5:0.005;
function _z214Linea(c,id){ const V=_z27Vista(c); return V.L.find(y=>y.l.id===id)||null; }
function _z214T(c,l){ const cop=_z2132EsCop(l); return {f:l.f||'',c:_z213EnPC(c,c.act)?'Giro a China':_z213Con(l),mon:cop?'COP':'USD',m:cop?Math.round(+l.cop):_z213r2(l.m)}; }
function _z214Quitar(X,c,id,b,donde,porque){ const x=_z214Linea(c,id); if(!x) return;
  const cob=c.dir==='c';
  if(b.done||x.e.pend<=0.5){ X.avisos.push(donde+': la cuota del '+_z214Fd(x.l.f)+' de '+c.n+' ya está '+(cob?'cobrada':'pagada')+'; no se quita.'); return; }
  if(x.e.pag>0.5){ X.avisos.push(donde+': la cuota del '+_z214Fd(x.l.f)+' de '+c.n+' tiene '+(cob?'abonos':'pagos')+' registrados; si de verdad sobra, quítala en la herramienta.'); return; }
  X.quitar.push({c,id,T:_z214T(c,x.l),donde,porque}); }
function _z214Pago(X,c,id,b,E,donde,x,nueva){ const cob=c.dir==='c', que=cob?'cobro':'pago';
  if(E.nf==='?'){ X.errores.push(donde+': no entiendo la fecha del '+que+' nuevo.'); return; }
  if(E.nm!=null&&(isNaN(E.nm)||E.nm<=0)){ X.errores.push(donde+': el monto del '+que+' nuevo no es un número.'); return; }
  if(!cob&&E.me==='?'){ X.errores.push(donde+': el medio debe ser Banco, Finkargo o Cruce.'); return; }
  if((b&&b.done)||(x&&x.e&&_z214Hecha(x))){ X.avisos.push(donde+': esa cuota ya está '+(cob?'cobrada':'pagada')+'; el '+que+' nuevo no se registró.'); return; }
  const f=E.nf||_p14Iso(TODAY), mon=nueva?(nueva.mon||'USD'):(x&&_z2132EsCop(x.l)?'COP':'USD');
  let monto=E.nm; if(monto==null){ if(nueva) monto=nueva.m; else { const p=x?Math.max(0,x.e.pend):0; monto=mon==='COP'?Math.round(p*_z213Trm()):_z213r2(p); } }
  if(!(monto>0)) return;
  const trm=mon==='COP'?_z2132TrmDia(f):null, usd=_z213r2(mon==='COP'?monto/trm:monto);
  if(cob){ const dup=(ECA||[]).some(a=>!a.via&&a.cliente===c.n&&_z2132Iso(a.fecha)===f&&(Math.abs((+a.usd||0)-usd)<0.01||(mon==='COP'&&Math.abs((+a.cop||0)-monto)<1)));
    if(dup){ X.avisos.push(donde+': ese cobro de '+c.n+' ('+_z214Din(mon,monto)+' el '+_z214Fd(f)+') ya está registrado; no se repite.'); return; }
    X.cobros.push({c,id:x&&x.l&&!/^b\|/.test(x.l.id)&&c.act!=='base'?id:null,nueva,usd,cop:mon==='COP'?Math.round(monto):null,trm,mon,monto,f,donde,auto:c.act==='base'}); return; }
  if(!nueva&&!id){ return; }
  const dupP=!nueva&&((_z27Reg()[id])||[]).some(r=>r.f===f&&Math.abs((+r.m||0)-usd)<0.01);
  if(dupP){ X.avisos.push(donde+': ese pago a '+c.n+' ('+_z214Din(mon,monto)+' el '+_z214Fd(f)+') ya está registrado; no se repite.'); return; }
  X.pagos.push({c,id,nueva,m:usd,mon,monto,f,medio:E.me||'banco',sinMedio:!E.me,donde}); }
function _z214Hecha(x){ return !!(x&&x.e&&x.e.pend<=0.5&&x.l&&x.l.m>0.005); }
function _z214Cuota(X,c,id,b,E,donde){ const cob=c.dir==='c', x=_z214Linea(c,id);
  if(E.m==null) return _z214Quitar(X,c,id,b,donde,'borraste el monto');
  if(isNaN(E.m)||E.m<0){ X.errores.push(donde+': el monto no es un número.'); return; }
  const mon=E.mon||b.mon; if(mon==='?'){ X.errores.push(donde+': la moneda debe ser USD o COP.'); return; }
  const dif={}; if(E.f!==b.f) dif.f=E.f; if(E.c!==(b.c||'')) dif.c=E.c; if(mon!==b.mon) dif.mon=mon; if(mon!==b.mon||Math.abs(E.m-b.m)>_z214Tol(mon)) dif.m=E.m;
  if(dif.mon&&Math.abs(E.m-b.m)<=_z214Tol(b.mon)) delete dif.m;   /* solo cambió la moneda: se convierte con la TRM, como en Planes */
  const pago=!!E.nf||E.nm!=null, hay=Object.keys(dif).length;
  if(!hay&&!pago) return;
  if(!x){ X.avisos.push(donde+': esa cuota de '+c.n+' ya no está en el acuerdo vigente (cambió en la herramienta después de bajar el Excel); la fila no se usó.'); return; }
  if(hay&&(b.done||_z214Hecha(x))){ X.avisos.push(donde+': la cuota del '+_z214Fd(b.f)+' de '+c.n+' ya está '+(cob?'cobrada':'pagada')+' (gris = solo ver); no se cambió.'); }
  else if(hay){
    if(dif.f!=null&&(!dif.f||dif.f==='?')){ X.errores.push(donde+': falta la fecha o no se entiende.'); return; }
    const T=_z214T(c,x.l), ap={}, conf=[];
    if(dif.mon==='COP'&&_z213SoloUsd(c)){ X.errores.push(donde+': a China se le gira en dólares; esa cuota no se cambió.'); return; }
    if(dif.c!=null&&_z213EnPC(c,c.act)){ X.avisos.push(donde+': el concepto de un giro a China no se cambia.'); delete dif.c; }
    Object.keys(dif).forEach(k=>{ const igual=k==='m'?((dif.mon||mon)===T.mon&&Math.abs(T.m-dif.m)<_z214Tol(T.mon)):T[k]===dif[k];
      if(igual) return; if(k==='m'?(T.mon!==b.mon||Math.abs(T.m-b.m)>=_z214Tol(b.mon)):T[k]!==(k==='c'?(b.c||''):b[k])) conf.push(k); ap[k]=dif[k]; });
    if(ap.m!=null&&!ap.mon&&T.mon!==mon){ ap.mon=mon; }
    if(Object.keys(ap).length) X.cuotas.push({c,id,T,ap,conf,b,donde});
  }
  if(pago) _z214Pago(X,c,id,b,E,donde,x,null); }
function _z214Fila(X,B,C,dir,hoja,i,r,fila,vistos){
  const v=j=>j<0?'':r[j], cod=(''+(v(i.cod)==null?'':v(i.cod))).trim(), nom=(''+v(0)).trim().replace(/^▾\s*/,'');
  const ps=cod.split('|'), cpId=ps[1]||'', resto=ps.slice(2).join('|'), donde=hoja+' fila '+fila;
  let t=cod?ps[0]:'n'; if(t==='g') return;
  if(t!=='n'&&vistos.has(cod)) t='n'; else if(cod) vistos.add(cod);
  const E={f:_zpxFecha(v(i.f)),c:(''+v(i.c)).trim(),mon:_z214Mon(v(i.mon)),m:_zpxNum(v(i.m)),nf:t==='f'?'':_zpxFecha(v(i.nf)),nm:t==='f'?null:_zpxNum(v(i.nm)),me:i.me>=0?_zpxMed(v(i.me)):''};
  if(t==='c'||t==='p'){ const b=B[cod]; if(!b||b.k!=='q'){ X.avisos.push(donde+': no reconozco el código de esa fila; no se usó.'); return; }
    const c=C.find(x=>x.id===cpId); if(!c){ X.avisos.push(donde+': '+nom+' ya no está en la herramienta.'); return; }
    return _z214Cuota(X,c,resto,b,E,donde); }
  if(t==='a'){ const b=B[cod]||{}, c=C.find(x=>x.id===cpId); if(!c) return;
    if((b.f!=null&&E.f!==b.f)||(b.m!=null&&E.m!=null&&!isNaN(E.m)&&Math.abs(E.m-b.m)>0.005)) X.avisos.push(donde+': '+c.n+' es automático (gris): se cambia en la herramienta, con "Hacer plan propio".');
    if(!E.nf&&E.nm==null) return;
    if(c.dir==='c'&&c.tipo==='Contrato'&&c.act==='base') return _z214Pago(X,c,null,null,E,donde,{e:{pend:b.m||0},l:{id:resto,m:b.m||0}},null);
    X.avisos.push(donde+': '+c.n+' es automático; lo pagado se ve cuando cargues su estado de cuenta o el detailed.'); return; }
  if(t==='f'){ const b=B[cod]; if(!b) return; const acre=cpId, idf=resto, jt=(''+v(i.nf)).trim();
    const pag=jt?/s[ií]\s*$/i.test(jt):!!b.pag, dif={}; if(pag!==!!b.pag) dif.pag=pag; if(E.f!==b.f) dif.f=E.f; if(!Object.keys(dif).length) return;
    const c=C.find(x=>x.prov===acre&&x.tipo==='Regla'); if(!c||c.act!=='base'){ X.avisos.push(donde+': '+(c?c.n:acre)+' ya tiene plan propio; las facturas de esta hoja no se usaron.'); return; }
    const T=_z2131Fx(c).find(y=>y.id===idf); if(!T){ X.avisos.push(donde+': la factura '+idf+' ya no está en el estado de cuenta de '+c.n+'.'); return; }
    const o={acre,id:idf,c,donde,T}; if(dif.pag!=null&&T.pag!==dif.pag) o.pag=dif.pag;
    if(dif.f!=null){ if(!dif.f||dif.f==='?') X.errores.push(donde+': no entiendo la fecha de pago de la factura '+idf+'.');
      else if(T.partes) X.avisos.push(donde+': la factura '+idf+' se paga en partes; su fecha se cambia en Proveedores.');
      else if((o.pag!=null?o.pag:T.pag)) {}
      else if(T.iso!==dif.f){ o.f=dif.f; if((T.plan||'')!==(b.plan||'')) o.conf=true; } }
    if(o.pag!=null||o.f) X.fx.push(o); return; }
  /* fila nueva (libre, insertada o copiada) */
  if(E.m==null&&!E.f&&E.nm==null&&!E.nf) return;
  let c=nom?C.find(x=>x.dir===dir&&x.n.toLowerCase()===nom.toLowerCase()):null; if(!c&&cpId) c=C.find(x=>x.id===cpId&&x.dir===dir);
  if(!c){ X.errores.push(donde+': "'+nom+'" no es un '+(dir==='c'?'cliente':'proveedor')+' de la herramienta.'); return; }
  const V=_z27Vista(c), fx=c.tipo==='Regla'&&c.act==='base';
  if(!V.edit||fx){ X.errores.push(donde+': '+c.n+' es automático; para agregarle cuotas, hazlo plan propio en la herramienta.'); return; }
  if(E.m==null||isNaN(E.m)||E.m<=0||!E.f||E.f==='?'){ X.errores.push(donde+': para una cuota nueva escribe la fecha y el monto.'); return; }
  const mon=E.mon||'USD'; if(mon==='?'){ X.errores.push(donde+': la moneda debe ser USD o COP.'); return; }
  if(mon==='COP'&&_z213SoloUsd(c)){ X.errores.push(donde+': a China se le gira en dólares.'); return; }
  const pc=_z213EnPC(c,c.act);
  const ya=V.L.find(y=>y.l.f===E.f&&(mon==='COP'?(_z2132EsCop(y.l)&&Math.abs(+y.l.cop-E.m)<0.5):(!_z2132EsCop(y.l)&&Math.abs(_z213r2(+y.l.m)-E.m)<0.005)));
  if(ya){ X.avisos.push(donde+': esa cuota de '+c.n+' ('+_z214Fd(E.f)+', '+_z214Din(mon,E.m)+') ya está; no se repite.'); return; }
  if(pc&&V.L.some(y=>y.l.f===E.f)){ X.errores.push(donde+': ya hay un giro a '+c.n+' el '+_z214Fd(E.f)+'; cambia el monto en su fila.'); return; }
  const nv={c,f:E.f,mon,m:E.m,con:pc?'':E.c,donde};
  X.nuevas.push(nv);
  if(E.nf||E.nm!=null) _z214Pago(X,c,null,null,E,donde,null,nv); }
function _z214Precios(wb,B,X){ const S=_z214Hoja(wb,'Precios','Cliente'); if(!S) return;
  const ic=S.ix('Código'), cols=_Z214PRE.slice(7,16).map(h=>S.ix(h)); if(ic<0){ X.errores.push('Precios: falta la columna Código; no se usa esta hoja.'); return; }
  const nrm=(j,v)=>{ if(v==null||v==='') return ''; if(j===15) return /^s[ií]?$/i.test((''+v).trim())?'sí':'';
    if(j===13){ const f=_zpxFecha(v); return f||''; } if(typeof v==='number') return ''+Math.round(v*100)/100; const n=_zpxNum(v); if(n!=null&&!isNaN(n)&&j!==12) return ''+Math.round(n*100)/100; return (''+v).trim().toLowerCase(); };
  S.filas.forEach(({r,fila})=>{ const cod=(''+(r[ic]==null?'':r[ic])).trim(); if(!cod||cod.indexOf('x|')!==0) return; const b=B[cod]; if(!b||b.k!=='pr') return;
    const e=_prEq(cod.slice(2)); const ex=cols.map(j=>j<0?'':r[j]);
    if(!ex.some((v,k)=>nrm(k+7,v)!==nrm(k+7,b.v[k]))) return;
    if(!e){ X.avisos.push('Precios fila '+fila+': ese pedido ya no está en la herramienta.'); return; }
    const T=_z214PrFila(e), row=T.slice();
    ex.forEach((v,k)=>{ if(nrm(k+7,v)!==nrm(k+7,b.v[k])) row[k+7]=v; });
    const X2={precios:[],avisos:[],errores:[]}; _zpxPrecios([_Z214PRE,row],X2);
    const fx=s=>s.replace(/^Precios fila 2/,'Precios fila '+fila);
    X2.precios.forEach(ch=>{ ch.fila=fila; X.precios.push(ch); }); X2.avisos.forEach(s=>X.avisos.push(fx(s))); X2.errores.forEach(s=>X.errores.push(fx(s))); }); }
function _z214Comparar(wb){
  const X={v214:true,cuotas:[],nuevas:[],quitar:[],pagos:[],cobros:[],fx:[],precios:[],avisos:[],errores:[],planes:[]};
  const B=_z214Base(wb), C=_v3Cps(), vistos=new Set();
  [['Me pagan','c','Cliente'],['Le pago','p','Proveedor']].forEach(([hoja,dir,primera])=>{ const S=_z214Hoja(wb,hoja,primera);
    if(!S){ X.errores.push('No encontré la hoja "'+hoja+'" (o su fila de títulos): no se usa.'); return; }
    const i={f:S.ix('Fecha'),c:S.ix('Concepto'),mon:S.ix('Moneda'),m:S.ix('Monto'),nf:S.ix(dir==='c'?'Cobro nuevo: fecha':'Pago nuevo: fecha'),nm:S.ix(dir==='c'?'Cobro nuevo: monto':'Pago nuevo: monto'),me:S.ix('Medio'),cod:S.ix('Código')};
    if(i.f<0||i.m<0||i.cod<0){ X.errores.push(hoja+': faltan columnas (Fecha, Monto o Código). No se usa esta hoja.'); return; }
    S.filas.forEach(({r,fila})=>{ try{ _z214Fila(X,B,C,dir,hoja,i,r,fila,vistos); }catch(err){ console.warn('v2.14 fila',err); X.errores.push(hoja+' fila '+fila+': no la pude leer.'); } }); });
  /* las cuotas que estaban al bajarlo y ya no vienen: borraste la fila */
  if(!X.errores.some(s=>/^No encontré|faltan columnas/.test(s)))
    Object.keys(B).forEach(code=>{ const b=B[code]; if(!b||b.k!=='q'||vistos.has(code)) return; const ps=code.split('|'), c=C.find(x=>x.id===ps[1]); if(!c) return;
      _z214Quitar(X,c,ps.slice(2).join('|'),b,(ps[0]==='c'?'Me pagan':'Le pago'),'borraste la fila'); });
  _z214Precios(wb,B,X);
  X.n=X.cuotas.length+X.nuevas.length+X.quitar.length+X.pagos.length+X.cobros.length+X.fx.length+X.precios.length;
  return X; }

/* ---------- 4. aplicar (con Aprobar) ---------- */
function _z214Aplicar(X){ const snap=serializeState(); let n=0; const idMap={};
  X.quitar.forEach(q=>{ const c=_v3Cp(q.c.id); if(c&&_v3Lin(c,c.act).some(l=>l.id===q.id)){ _v3LinDel(c,c.act,q.id); n++; } });
  X.cuotas.forEach(o=>{ const c=_v3Cp(o.c.id); if(!c||!_v3Lin(c,c.act).some(l=>l.id===o.id)) return; const ap=o.ap;
    if(ap.mon) _v3LinSet(c,c.act,o.id,'mon',ap.mon);
    if(ap.m!=null) _v3LinSet(c,c.act,o.id,(ap.mon||o.T.mon)==='COP'?'cop':'m',ap.m);
    if(ap.c!=null) _v3LinSet(c,c.act,o.id,'c',ap.c);
    o.ok=1; });
  /* fechas: en el plan de giros a China la cuota es el día; se mueven sin juntarse (las que van más tarde, de la última a la primera) */
  const F=X.cuotas.filter(o=>o.ap.f), tarde=F.filter(o=>o.ap.f>o.T.f).sort((a,b)=>a.T.f<b.T.f?1:-1), antes=F.filter(o=>o.ap.f<=o.T.f).sort((a,b)=>a.T.f<b.T.f?-1:1);
  tarde.concat(antes).forEach(o=>{ const c=_v3Cp(o.c.id); if(!c) return; const id=idMap[o.id]||o.id; if(!_v3Lin(c,c.act).some(l=>l.id===id)) return;
    _v3LinSet(c,c.act,id,'f',o.ap.f); if(_z213EnPC(c,c.act)) idMap[o.id]='pc|'+o.ap.f+'|'+c.prov; o.ok=1; });
  n+=X.cuotas.filter(o=>o.ok).length;
  X.nuevas.forEach(o=>{ const c=_v3Cp(o.c.id); if(!c||c.act==='base') return; const cop=o.mon==='COP', usd=cop?_z213r2(o.m/_z213Trm()):_z213r2(o.m); let id=null;
    Z213.mudo++; try{ id=_v3LinAdd(c,c.act,o.f,usd,o.con); if(cop&&id){ const x=_z213Raw(c,c.act,id); if(x){ x.mon='COP'; x.cop=Math.round(o.m); } } } finally{ Z213.mudo--; }
    if(!id) return; _z213Log(c,{v:c.act,id,n:o.con,k:'add',a:{f:o.f,m:usd,cop:cop?Math.round(o.m):null}}); o.nid=id; n++; });
  X.pagos.forEach(o=>{ const id=o.nueva?o.nueva.nid:(idMap[o.id]||o.id); if(!id) return; if(z27Pagar(o.c.id,id,{m:o.m,f:o.f,medio:o.medio,ref:'Excel',cop:o.mon==='COP'?Math.round(o.monto):null})) n++; });
  X.cobros.forEach(o=>{ const id=o.nueva?o.nueva.nid:o.id; let a=null; Z2132.cuota=id||null;
    try{ a=z27Cobrar(o.c.id,{m:o.usd,f:o.f,cop:o.cop,trm:o.trm?Math.round(o.trm*100)/100:null,nota:''}); } finally{ Z2132.cuota=null; } if(a) n++; });
  X.fx.forEach(o=>{ const k=o.acre+':'+o.id; CXPMIO[k]=CXPMIO[k]||{};
    if(o.pag!=null){ if(o.pag) CXPMIO[k].pagada=true; else delete CXPMIO[k].pagada; }
    if(o.f) CXPMIO[k].planFecha=o.f;
    if(!Object.keys(CXPMIO[k]).length) delete CXPMIO[k]; n++; });
  X.precios.forEach(ch=>{ const e=_prEq(kOf(ch.e)); if(!e) return;
    if(ch.standby!=null) prStandby(e,ch.standby);
    if(ch.fac) prFacturar(e,ch.fac); else if(ch.calc) prCalcSet(e,ch.calc,'Excel'); else if(ch.precio!=null){ if(!(typeof gpDeEq==='function'&&gpDeEq(e))) _prPoner(e,ch.precio,'Excel'); }
    n++; });
  ZPX.prev=null; _zpxCerrar();
  _z27HechoFn('Excel aplicado: '+n+' cambio'+(n===1?'':'s'),()=>{ applyState(JSON.parse(snap)); try{ refreshAll(); }catch(e){} });
  return n; }

/* ---------- 5. la ventana "qué cambia" ---------- */
function _z214HTML(X){ const li=a=>'<ul>'+a.map(t=>'<li>'+t+'</li>').join('')+'</ul>', F=_z214Fd, sm=t=>'<small>'+t+'</small>';
  let h='';
  [['c','Me pagan'],['p','Le pago']].forEach(([d,t])=>{ const it=[], por={};
    const add=(c,s)=>{ (por[c.n]=por[c.n]||[]).push(s); };
    X.cuotas.filter(o=>o.c.dir===d).forEach(o=>{ const T=o.T, ap=o.ap, p=[];
      if(ap.f) p.push('fecha '+F(T.f)+' → '+F(ap.f));
      if(ap.mon||ap.m!=null) p.push(_z214Din(T.mon,T.m)+' → '+(ap.m!=null?_z214Din(ap.mon||T.mon,ap.m):(ap.mon==='COP'?'en pesos (con la TRM de hoy)':'en dólares (con la TRM de hoy)')));
      if(ap.c!=null) p.push('concepto "'+esc4(T.c||'—')+'" → "'+esc4(ap.c||'—')+'"');
      add(o.c,'cuota del '+F(T.f)+' · '+p.join(' · ')+(o.conf.length?sm('también había cambiado en la herramienta después de bajar el Excel: queda lo del Excel'):'')); });
    X.nuevas.filter(o=>o.c.dir===d).forEach(o=>add(o.c,'+ cuota nueva · '+F(o.f)+' · '+_z214Din(o.mon,o.m)+(o.con?' · '+esc4(o.con):'')));
    X.quitar.filter(o=>o.c.dir===d).forEach(o=>add(o.c,'− se quita la cuota del '+F(o.T.f)+' · '+_z214Din(o.T.mon,o.T.m)+sm(o.porque)));
    (d==='c'?X.cobros:X.pagos).filter(o=>o.c.dir===d).forEach(o=>add(o.c,(d==='c'?'cobro':'pago')+' de '+_z214Din(o.mon,o.monto)+' el '+F(o.f)+(o.mon==='COP'?' (US$ '+_z213Usd(d==='c'?o.usd:o.m)+')':'')
      +(d==='p'?' · '+esc4(_z27Med(o.medio))+(o.sinMedio?' (sin medio: queda Banco)':''):'')+(o.nueva?' · en la cuota nueva':(d==='c'&&o.auto?' · a lo más vencido del estado de cuenta':''))));
    if(d==='p') X.fx.forEach(o=>add(o.c,'factura '+esc4(o.id)+' · '+[o.pag!=null?(o.pag?'marcada pagada':'vuelve a por pagar'):'',o.f?'se paga el '+F(o.f)+' (antes '+F(o.T.iso)+')':''].filter(Boolean).join(' · ')+(o.conf?sm('la fecha también había cambiado en la herramienta: queda la del Excel'):'')));
    Object.keys(por).forEach(n=>it.push('<b>'+esc4(n)+'</b>'+li(por[n])));
    if(it.length) h+='<h4>'+t+'</h4>'+li(it); });
  if(X.precios.length) h+=_zpxHTML({planes:[],pagos:[],cobros:[],precios:X.precios,avisos:[],errores:[]});
  if(X.avisos.length) h+='<h4 class="w">Avisos ('+X.avisos.length+')</h4>'+li(X.avisos.map(esc4));
  if(X.errores.length) h+='<h4 class="e">No se usan ('+X.errores.length+')</h4>'+li(X.errores.map(esc4));
  return h||'<p>El Excel no trae cambios: todo está igual que cuando lo bajaste.</p>'; }

/* ---------- 6. enganche con lo de la v2.9 (subir, Cargar archivo, ventana, Aprobar) ---------- */
const _zpxCompararAntes214=zpxComparar;
zpxComparar=function(wb){ if(_z214EsNuevo(wb)) return _z214Comparar(wb); return _zpxCompararAntes214.apply(this,arguments); };
const _zpxHTMLAntes214=_zpxHTML;
_zpxHTML=function(X){ if(X&&X.v214) return _z214HTML(X); return _zpxHTMLAntes214.apply(this,arguments); };
const _zpxAplicarAntes214=zpxAplicar;
zpxAplicar=function(){ const X=ZPX.prev; if(X&&X.v214){ if(!X.n) return; return _z214Aplicar(X); } return _zpxAplicarAntes214.apply(this,arguments); };
const _zpxPreviaAntes214=zpxPrevia;
zpxPrevia=function(wb){ const X=_zpxPreviaAntes214.apply(this,arguments);
  if(X&&X.v214){ const t=document.getElementById('zpxT'); if(t) t.textContent='Excel de trabajo · qué cambia'; } return X; };
const _zpxLibroDeAntes214=_zpxLibroDe;
_zpxLibroDe=async function(f){ if(!/\.xlsx?$/i.test((f&&f.name)||'')) return null;
  try{ const wb=XLSX.read(new Uint8Array(await f.arrayBuffer()),{type:'array'}), L=wb.Sheets['Léeme'];
    if(_z214EsNuevo(wb)||(L&&L.A1&&(''+L.A1.v).indexOf(_ZPX_MARCA)===0)) return wb; }catch(e){ console.warn(e); } return null; };
