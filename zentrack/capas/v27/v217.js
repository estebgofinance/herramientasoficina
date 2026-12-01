/* ===================================================================
   v2.17 · Solenium en dos cuentas: Minigranjas y Extras
   Esteban (24-nov-2026): "Todo lo que no sea esas estaciones de Cox, shelters, trackers y cosas de shelters o trackers
   que salgan en el EC de Nexus (el order report) va en la cuenta de extras Solenium: ahí va el costo del túnel de
   viento, Finkargo, préstamos y demás cosas así. Que cuando genere el EC de Sole salgan los dos discriminados y claros."
   "La idea es que se pueda generar junto, pero que se maneje por separado."
   - Solo el cliente del grupo (esInterno) tiene dos cuentas. Los demás clientes no cambian.
   - Cuenta de cada línea (_z217CtaF): pedidos del order report (EQ) y estaciones Cox → Minigranjas; cargos (Finkargo,
     túnel, préstamos) y cualquier otra línea suelta → Extras. "Pasar una línea" la cambia a mano (campo cta:
     ECP[k].cta='ex' en un pedido; ECX[].cta='mg'|'ex' en una línea suelta). Lo nuevo con "+ producto" o "+ cargo" va a
     la cuenta que estás viendo.
   - Un abono se aplica dentro de una sola cuenta (ECA[].cta). Los de antes, sin cta, se aplicaron a pedidos: Minigranjas.
     "Registrar abono" va a la cuenta que estás viendo. "Cobrado" en una cuota del plan va a Extras si la cuota dice
     Finkargo, túnel, préstamo, cruce o extra; si no, a Minigranjas. El plan de cobro sigue siendo uno solo.
   - Pantalla: arriba las dos cuentas con su saldo y vencido; abajo la cuenta escogida con lo suyo (totales, líneas,
     abonos). PDF: resumen de las dos y luego cada cuenta completa. Excel: hoja Resumen y las hojas de cada cuenta.
   - Finkargo: el fondo de garantías puede pagarse con el capital (op.fondoEn='capital'; selector en Debo › Finkargo).
   - Actualización preparada: pasos "fink" (fondoEn y cuotas pagadas) y "ecLinea" (una línea suelta, sin repetir).
   Estado: solo agrega campos (cta, fondoEn). Ninguna llave nueva.
   =================================================================== */
var Z217={vista:'mg',scope:null,forzar:null};
function _z217Split(c){ return !!(c&&typeof esInterno==='function'&&esInterno(c)); }
function _z217Nom(c,k){ return k==='ex'?'Extras '+c:'Minigranjas'; }
function _z217CtaX(x){ if(!x) return 'mg'; if(x.cta==='mg'||x.cta==='ex') return x.cta; if(x.fink||x.tipo==='cargo') return 'ex';
  return /estaci|\bcox\b/i.test((x.equipo||'')+' '+(x.pedido||''))?'mg':'ex'; }
function _z217CtaK(k){ if(/^ecx/.test(k||'')) return _z217CtaX((ECX||[]).find(r=>r.id===k)); const r=ECP[k]; return r&&r.cta==='ex'?'ex':'mg'; }
function _z217CtaF(f){ return f.tipo==='x'?_z217CtaX(f.x):((f.reg&&f.reg.cta==='ex')?'ex':'mg'); }
function _z217CtaPlan(txt){ return /finkargo|t[uú]nel|pr[eé]stamo|cruce|extra/i.test(txt||'')?'ex':'mg'; }
function _z217Con(s,fn){ const p=Z217.scope; Z217.scope=s; try{ return fn(); } finally{ Z217.scope=p; } }
/* los abonos de una cuenta: lo que cada abono dejó en líneas de esa cuenta */
function _z217Eca(c,s){ return (ECA||[]).map(a=>{ if(!a||a.cliente!==c) return a; const ap=a.aplicado||[];
    if(!ap.length) return (a.cta||'mg')===s?a:null;
    const mio=ap.filter(p=>_z217CtaK(p.k)===s), m=_r2(mio.reduce((t,p)=>t+(+p.monto||0),0));
    if(m<0.005) return null; if(mio.length===ap.length) return a;
    const r=m/((+a.usd||0)||m); return Object.assign({},a,{usd:m,cop:a.cop?Math.round(a.cop*r):a.cop,aplicado:mio}); }).filter(Boolean); }
function _z217ConEca(c,s,fn){ const E=ECA; ECA=_z217Eca(c,s); try{ return _z217Con(s,fn); } finally{ ECA=E; } }
function _z217Res(c){ const g=s=>_z217Con(s,()=>ecTotales(c)); return {mg:g('mg'),ex:g('ex'),tot:ecTotales(c)}; }

/* ---- las líneas de la cuenta que se está mirando ---- */
const _ecFilasAntes217=ecFilas;
ecFilas=function(c){ const r=_ecFilasAntes217.apply(this,arguments), s=Z217.scope;
  if(!s||!_z217Split(c)) return r;
  return Object.assign({},r,{filas:r.filas.filter(f=>_z217CtaF(f)===s),sinPrecio:s==='mg'?r.sinPrecio:[]}); };

/* ---- un abono se queda en su cuenta ---- */
const _ecAbonoAplicarAntes217=ecAbonoAplicar;
ecAbonoAplicar=function(c,a,soloK){ if(!_z217Split(c)||Z217.scope) return _ecAbonoAplicarAntes217.apply(this,arguments);
  const s=(a&&(a.cta==='ex'||a.cta==='mg'))?a.cta:(soloK?_z217CtaK(soloK):(Z217.forzar||'mg'));
  if(a) a.cta=s; return _z217Con(s,()=>_ecAbonoAplicarAntes217.call(this,c,a,soloK)); };
const _fk271AplicarAntes217=_fk271Aplicar;
_fk271Aplicar=function(c,a){ if(!_z217Split(c)) return _fk271AplicarAntes217.apply(this,arguments);
  if(a) a.cta='mg'; return _z217Con('mg',()=>_fk271AplicarAntes217.call(this,c,a)); };
const _ecAbonoAntes217=ecAbono;
ecAbono=function(c){ if(!_z217Split(c)) return _ecAbonoAntes217.apply(this,arguments);
  const p=Z217.forzar; Z217.forzar=Z217.vista==='ex'?'ex':'mg'; let r;
  try{ r=_ecAbonoAntes217.apply(this,arguments); }catch(e){ Z217.forzar=p; throw e; }
  if(r&&typeof r.then==='function') return r.finally(()=>{ Z217.forzar=p; });
  Z217.forzar=p; return r; };
const _z27CobrarAntes217=z27Cobrar;
z27Cobrar=function(cpId,o){ const c=_v3Cp(cpId); if(!c||c.dir!=='c'||!_z217Split(c.n)) return _z27CobrarAntes217.apply(this,arguments);
  let s=o&&(o.cta==='ex'||o.cta==='mg')?o.cta:null;
  if(!s){ const id=(typeof Z2132!=='undefined'&&Z2132.cuota)||(o&&o.cuota)||null;
    const l=id&&c.act!=='base'?_v3Lin(c,c.act).find(x=>x.id===id):null; s=l?_z217CtaPlan(l.c):'mg'; }
  const p=Z217.forzar; Z217.forzar=s; try{ return _z27CobrarAntes217.apply(this,arguments); } finally{ Z217.forzar=p; } };

/* ---- lo nuevo va a la cuenta que estás viendo ---- */
function _z217NuevaX(c,o){ const id='ecx'+((typeof _gidNuevo==='function')?_gidNuevo().replace(/^sp/,''):Date.now().toString(36));
  ECX.push(Object.assign({id,cliente:c,pedido:'',equipo:'',proyecto:'',etd:'',valor:0,abonado:0,vence:'',nota:''},o,{cta:Z217.vista==='ex'?'ex':'mg'})); _ecListo(); }
const _ecLineaAddAntes217=ecLineaAdd;
ecLineaAdd=function(c){ if(!_z217Split(c)) return _ecLineaAddAntes217.apply(this,arguments); _z217NuevaX(c,{}); };
const _ecCargoAddAntes217=ecCargoAdd;
ecCargoAdd=function(c){ if(!_z217Split(c)) return _ecCargoAddAntes217.apply(this,arguments); _z217NuevaX(c,{tipo:'cargo',tercero:'',pagoT:false}); };
function z217Mover(k,dest){ dest=dest==='ex'?'ex':'mg';
  if(/^ecx/.test(k||'')){ const x=(ECX||[]).find(r=>r.id===k); if(!x) return false; x.cta=dest; }
  else if(dest==='ex'){ ECP[k]=ECP[k]||{}; ECP[k].cta='ex'; } else if(ECP[k]) delete ECP[k].cta;
  guardar4(); refreshAll(); try{ toast('Línea pasada a '+_z217Nom(ECSEL||'',dest)); }catch(e){} return true; }

/* ---- pantalla: las dos cuentas arriba, la escogida abajo ---- */
function _z217MoverHTML(c,v){ const fs=_z217Con(v,()=>ecFilas(c).filas); if(!fs.length) return ''; const o=v==='ex'?'mg':'ex';
  return '<details class="z217-mov"><summary>Pasar una línea a '+esc4(_z217Nom(c,o))+'</summary><select class="ec8-in" id="z217Lin">'
    +fs.map(f=>'<option value="'+esc4(f.k)+'">'+esc4((f.pedido||'(sin referencia)')+(f.proyecto?' · '+f.proyecto:'')+' · '+_ec2(f.valor))+'</option>').join('')
    +'</select><button type="button" class="ec8-b" data-z217="mover" data-a="'+o+'">Pasar</button></details>'; }
function _z217BarHTML(c,R,v){
  const b=k=>{ const t=R[k]; return '<button type="button" class="z217-tab'+(v===k?' on':'')+'" data-z217="vista" data-v="'+k+'"><span class="n">Cuenta '+(k==='mg'?1:2)+' · '+esc4(_z217Nom(c,k))+'</span>'
    +'<b>US$ '+_ec2(t.saldo)+'</b><small>'+(t.vencido>0.005?'<i>vencido '+_ec2(t.vencido)+'</i> · ':'')+t.n+' línea'+(t.n===1?'':'s')+'</small></button>'; };
  return '<div class="z217" id="z217"><div class="z217-tabs">'+b('mg')+b('ex')
    +'<div class="z217-tot"><span>Las dos cuentas</span><b>US$ '+_ec2(R.tot.saldo)+'</b><small>'+(R.tot.vencido>0.005?'vencido '+_ec2(R.tot.vencido):'nada vencido')+'</small></div></div>'
    +'<div class="z217-pie"><span>Un abono va a una sola cuenta · el PDF y el Excel salen con las dos</span>'+_z217MoverHTML(c,v)+'</div></div>'; }
function _z217SinPrecios(h){ const i=h.indexOf('<details class="pr28"'); if(i<0) return h; const p=h.indexOf('pr28-pie',i), j=p<0?-1:h.indexOf('</details>',p);
  return j<0?h:h.slice(0,i)+h.slice(j+10); }
/* en Extras no va la sección de equipos de China si está vacía */
function _z217SinEquipos(h){ const t=h.indexOf('Equipos (trackers y shelters de China)'); if(t<0) return h; const i=h.lastIndexOf('<div class="ec8-sec',t), j=h.indexOf('<div class="ec8-sec',t);
  if(i<0||j<0) return h; return h.slice(i,j).indexOf('Ningún pedido de China')>=0?h.slice(0,i)+h.slice(j):h; }
/* "Fecha a fecha": de las cuotas del plan, solo las de esta cuenta (por su concepto) */
const _v2FechaAFechaHTMLAntes217=_v2FechaAFechaHTML;
_v2FechaAFechaHTML=function(c){ const s=Z217.scope; if(!s||!_z217Split(c)) return _v2FechaAFechaHTMLAntes217.apply(this,arguments);
  const V=_v2Ver; _v2Ver=function(){ const v=V.apply(this,arguments); return v?Object.assign({},v,{lineas:(v.lineas||[]).filter(l=>_z217CtaPlan(l.dest)===s)}):v; };
  try{ return _v2FechaAFechaHTMLAntes217.call(this,c); } finally{ _v2Ver=V; } };
const _ecAbonosHTMLAntes217=_ecAbonosHTML;
_ecAbonosHTML=function(c){ const s=Z217.scope; if(!s||!_z217Split(c)) return _ecAbonosHTMLAntes217.apply(this,arguments);
  return _z217ConEca(c,s,()=>_ecAbonosHTMLAntes217.call(this,c)); };
const _ecHTMLAntes217=_ecHTML;
_ecHTML=function(c){ if(!_z217Split(c)) return _ecHTMLAntes217.apply(this,arguments);
  const v=Z217.vista==='ex'?'ex':'mg', R=_z217Res(c);
  let h=_z217Con(v,()=>_ecHTMLAntes217.call(this,c));
  h=h.replace('<div class="ec8-name">'+esc4(c)+'</div>','<div class="ec8-name">'+esc4(c)+' <span class="z217-cn">· '+esc4(_z217Nom(c,v))+'</span></div>');
  if(v==='ex') h=_z217SinEquipos(_z217SinPrecios(h));
  h=h.replace('<b>Registrar abono</b>','<b>Registrar abono · '+esc4(_z217Nom(c,v))+'</b>');
  const i=h.indexOf('<div class="ec9-hero">'), bar=_z217BarHTML(c,R,v);
  return i>=0?h.slice(0,i)+bar+h.slice(i):bar+h; };
document.addEventListener('click',e=>{ const t=e.target&&e.target.closest&&e.target.closest('[data-z217]'); if(!t) return; const a=t.dataset.z217;
  if(a==='vista'){ Z217.vista=t.dataset.v==='ex'?'ex':'mg'; renderClientes(); return; }
  if(a==='mover'){ const s=document.getElementById('z217Lin'); if(s&&s.value) z217Mover(s.value,t.dataset.a); } });

/* ---- PDF: resumen de las dos y luego cada cuenta ---- */
const _Z217_PDFCSS='.z217r{margin-top:16px}.z217r h2{margin-bottom:4px}.z217r td:first-child{font-weight:600}'
  +'.z217s{margin-top:24px;border-top:2px solid #17181A;padding-top:8px;break-after:avoid;page-break-after:avoid}.z217s.pb{break-before:page;page-break-before:always}'
  +'.z217s span{font-size:8pt;color:#565B61;text-transform:uppercase;letter-spacing:.06em}.z217s h1{font-size:15pt;margin:2px 0 0}.z217s small{display:block;color:#565B61;font-size:8.5pt;margin-top:2px}';
function _z217PdfRes(c,R){ const n2=v=>Math.abs(v)<0.005?'—':_ec2(v), H=x=>esc4(x==null?'':x);
  const f=(nom,t,cls)=>'<tr'+(cls?' class="'+cls+'"':'')+'><td>'+H(nom)+'</td><td class="r">'+n2(t.valor)+'</td><td class="r">'+n2(t.abonado)+'</td><td class="r"><b>'+n2(t.saldo)+'</b></td><td class="r">'+(t.vencido>0.005?'<span class="mal">'+_ec2(t.vencido)+'</span>':'—')+'</td></tr>';
  return '<section class="z217r"><h2>Dos cuentas</h2><table><thead><tr><th>Cuenta</th><th class="r">Facturado</th><th class="r">Abonado</th><th class="r">Saldo</th><th class="r">Vencido</th></tr></thead><tbody>'
    +f('1 · '+_z217Nom(c,'mg'),R.mg)+f('2 · '+_z217Nom(c,'ex'),R.ex)+f('Total',R.tot,'st')+'</tbody></table>'
    +'<p class="nota">Cada cuenta se paga por separado: un abono se aplica a una sola.</p></section>'; }
function _z217PdfSec(n,nom,txt,pb){ return '<div class="z217s'+(pb?' pb':'')+'"><span>Cuenta '+n+'</span><h1>'+esc4(nom)+'</h1><small>'+esc4(txt)+'</small></div>'; }
const _ecPdfHTMLAntes217=_ecPdfHTML;
_ecPdfHTML=function(c,ne){ if(!_z217Split(c)) return _ecPdfHTMLAntes217.apply(this,arguments);
  const R=_z217Res(c), doc=s=>_z217ConEca(c,s,()=>_ecPdfHTMLAntes217.call(this,c)), A=doc('mg'); let B=doc('ex');
  ((typeof FINK!=='undefined'&&FINK.ops)||[]).filter(o=>o.fondoEn==='capital'&&o.asume===c).forEach(o=>{ B=B.split('fondo de garantías US$ '+_ec2(o.fondo)).join('fondo de garantías US$ '+_ec2(o.fondo)+' (se paga con el capital)'); });
  const cuerpo=(h,sinNota)=>{ const i=h.indexOf('<div class="res">'), j=h.lastIndexOf('</body>'); let x=h.slice(i<0?h.indexOf('<body>')+6:i,j<0?h.length:j);
    return sinNota?x.replace(/<p class="nota">[\s\S]*?<\/p>\s*$/,''):x; };
  const i=A.indexOf('<div class="res">'), cab=(i<0?A.slice(0,A.indexOf('<body>')+6):A.slice(0,i)).replace('</style></head>',_Z217_PDFCSS+(ne?_NE_CSS:'')+'</style></head>');
  return cab+_z217PdfRes(c,R)
    +_z217PdfSec(1,_z217Nom(c,'mg'),'Shelters, trackers y estaciones','')+cuerpo(A,true)
    +_z217PdfSec(2,_z217Nom(c,'ex'),'Finkargo, túnel de viento, préstamos y otros cargos',true)+cuerpo(B,false)
    +(ne?_neHTML(ne):'')+'</body></html>'; };

/* ---- Excel: hoja Resumen y las hojas de cada cuenta ---- */
function _z217Hoja(c,s,n){ const nom=_z217Nom(c,s), m={'Estado de cuenta':nom,'Fecha a fecha':nom+' · fecha a fecha','Abonos':nom+' · abonos'};
  return (m[n]||n).replace(/[\[\]\*\?\/\\:]/g,' ').slice(0,31); }
function _z217HojaRes(wb,c,R){ const NEGRO='FF17181A', GRIS='FF565B61', ROJO='FFB3261E', NARANJA='FFFD9C10', NUM='#,##0.00;[Red]-#,##0.00;"—"';
  const ws=wb.addWorksheet('Resumen',{views:[{showGridLines:false}],pageSetup:{fitToPage:true,fitToWidth:1,fitToHeight:0,paperSize:1}});
  ws.columns=[{width:34},{width:17},{width:17},{width:17},{width:17}];
  ws.getCell('A1').value='ZENTRACK S.A.S'; ws.getCell('A1').font={name:'Arial',size:11,bold:true,color:{argb:NARANJA}};
  ws.getCell('A2').value='Estado de cuenta · '+c; ws.getCell('A2').font={name:'Arial',size:16,bold:true,color:{argb:NEGRO}};
  ws.getCell('A3').value='Corte '+_ecFmtD(TODAY)+' · cifras en dólares (USD) · dos cuentas que se pagan por separado'; ws.getCell('A3').font={name:'Arial',size:10,color:{argb:GRIS}};
  const h=ws.getRow(5); h.values=['Cuenta','Facturado','Abonado','Saldo','Vencido'];
  h.eachCell(cl=>{ cl.font={name:'Arial',size:10,bold:true,color:{argb:'FFFFFFFF'}}; cl.fill={type:'pattern',pattern:'solid',fgColor:{argb:NEGRO}}; });
  [['1 · '+_z217Nom(c,'mg'),R.mg],['2 · '+_z217Nom(c,'ex'),R.ex]].forEach(([n,t],i)=>{ const row=ws.getRow(6+i);
    row.values=[n,_r2(t.valor),_r2(t.abonado),_r2(t.saldo),_r2(t.vencido)];
    row.eachCell((cl,j)=>{ cl.font={name:'Arial',size:10,color:{argb:j===5&&t.vencido>0.005?ROJO:NEGRO}}; if(j>1) cl.numFmt=NUM; cl.border={bottom:{style:'thin',color:{argb:'FFE4E6E9'}}}; }); });
  const tr=ws.getRow(8); tr.getCell(1).value='Total';
  [2,3,4,5].forEach(j=>{ const L='ABCDE'[j-1], k=['','','valor','abonado','saldo','vencido'][j]; tr.getCell(j).value={formula:L+'6+'+L+'7',result:_r2(R.tot[k])}; tr.getCell(j).numFmt=NUM; });
  tr.eachCell(cl=>{ cl.font={name:'Arial',size:10,bold:true}; cl.border={top:{style:'thin',color:{argb:NEGRO}}}; });
  ws.getCell('A10').value='Cada cuenta tiene sus hojas: "'+_z217Hoja(c,'mg','Estado de cuenta')+'" y "'+_z217Hoja(c,'ex','Estado de cuenta')+'", con su fecha a fecha y sus abonos. Un abono se aplica a una sola cuenta.';
  ws.getCell('A10').font={name:'Arial',size:9,italic:true,color:{argb:GRIS}};
  return ws; }
const _ecLibroAntes217=_ecLibro;
_ecLibro=function(c,ExcelJS,ne){ if(!_z217Split(c)) return _ecLibroAntes217.apply(this,arguments);
  const wb=new ExcelJS.Workbook(); wb.creator='Zentrack'; wb.created=new Date(); wb.calcProperties.fullCalcOnLoad=true;
  const R=_z217Res(c); _z217HojaRes(wb,c,R);
  const E=s=>{ const P=new Proxy(wb,{get(t,k){ if(k==='addWorksheet') return (n,o)=>t.addWorksheet(_z217Hoja(c,s,n),o); const v=t[k]; return typeof v==='function'?v.bind(t):v; },
      set(t,k,v){ t[k]=v; return true; }});
    const X=Object.create(ExcelJS); Object.defineProperty(X,'Workbook',{value:function(){ return P; }}); return X; };
  ['mg','ex'].forEach(s=>{ _z217ConEca(c,s,()=>_ecLibroAntes217.call(this,c,E(s),null));
    const ws=wb.getWorksheet(_z217Hoja(c,s,'Estado de cuenta')); if(ws&&typeof ws.getCell('A2').value==='string') ws.getCell('A2').value='Estado de cuenta · '+c+' · '+_z217Nom(c,s); });
  if(ne) _neHoja(wb,ne);
  return wb; };

/* ---- Finkargo: el fondo de garantías con el capital ---- */
const _fkCuotasAntes217=fkCuotas;
fkCuotas=function(op){ const L=_fkCuotasAntes217.apply(this,arguments); if(!op||op.fondoEn!=='capital'||L.length<2) return L;
  const f=_r2(+op.fondo||0), u=L[L.length-1];
  L[0].extra=_r2(L[0].extra-f); L[0].total=_r2(L[0].total-f); L[0].fondo=false; u.extra=_r2(u.extra+f); u.total=_r2(u.total+f); u.fondo=true; return L; };
const _fkConceptoAntes217=_fkConcepto;
_fkConcepto=function(q){ if(!q||q.fondo===undefined) return _fkConceptoAntes217.apply(this,arguments);
  if(q.capital) return 'Cuota '+q.n+' · interés + capital'+(q.fondo?' + fondo de garantías':'');
  return 'Cuota '+q.n+' · '+(q.extra>0.005?'interés + giro':'interés'); };
const _p16PanelFinkargoAntes217=_p16PanelFinkargo;
_p16PanelFinkargo=function(){ const h=_p16PanelFinkargoAntes217.apply(this,arguments);
  return h.replace(/(<label>Servicio de giro<input class="ec8-in" value="[^"]*" onchange="fkSet\('([^']*)','giroFee',this\.value\)"><\/label>)/g,(m,lab,q)=>{
    const op=((FINK&&FINK.ops)||[]).find(o=>_maQ(o.id)===q), cap=!!(op&&op.fondoEn==='capital');
    return lab+'<label>Fondo de garantías se paga<select class="ec8-in" onchange="fkSet(\''+q+'\',\'fondoEn\',this.value)"><option value=""'+(cap?'':' selected')+'>en la cuota 1</option><option value="capital"'+(cap?' selected':'')+'>con el capital</option></select></label>'; }); };

/* ---- actualización preparada: "fink" y "ecLinea" ---- */
function _ztpFink(paso){ const op=(((typeof FINK!=='undefined')&&FINK.ops)||[]).find(o=>o.id===paso.op||(paso.orden&&o.orden===paso.orden));
  if(!op){ _z2141Nota(paso,'no encontré la operación de Finkargo'); return false; }
  let n=0; if(paso.fondoEn!=null&&(op.fondoEn||'')!==paso.fondoEn){ op.fondoEn=paso.fondoEn; n++; }
  (paso.pagadas||[]).forEach(k=>{ const q=(op.cuotas||[])[k-1]; if(q&&!q.pagada){ q.pagada=true; n++; } });
  if(n) fkSync(); else _z2141Nota(paso,'ya estaba así'); return n>0; }
function _ztpEcLinea(paso){ const c=paso.cliente, ped=(''+(paso.pedido||'')).trim(); if(!c||!ped) return false;
  const re=paso.dup?new RegExp(paso.dup,'i'):null;
  if((ECX||[]).some(x=>x.cliente===c&&(re?re.test([x.pedido,x.equipo,x.proyecto].join(' ')):(''+(x.pedido||'')).trim().toLowerCase()===ped.toLowerCase()))){ _z2141Nota(paso,'ya estaba'); return false; }
  const id='ecx'+((typeof _gidNuevo==='function')?_gidNuevo().replace(/^sp/,''):Date.now().toString(36));
  const x={id,cliente:c,pedido:ped,equipo:paso.equipo||'',proyecto:paso.proyecto||'',etd:'',valor:_r2(+paso.valor||0),abonado:0,vence:paso.vence||'',nota:paso.nota||''};
  if(paso.cargo){ x.tipo='cargo'; x.tercero=''; x.pagoT=false; } if(paso.cta==='mg'||paso.cta==='ex') x.cta=paso.cta;
  ECX.push(x); return true; }
const _ztpUnoAntes217=_ztpUno;
_ztpUno=async function(P,hecho){ const L=(P&&P.pasos)||[], T=['fink','ecLinea']; if(!L.some(p=>T.includes(p.tipo))) return _ztpUnoAntes217.apply(this,arguments);
  L.filter(p=>T.includes(p.tipo)).forEach(p=>{ if(p.tipo==='fink') _ztpFink(p); else _ztpEcLinea(p); hecho.push(p.nombre); });
  return _ztpUnoAntes217.call(this,Object.assign({},P,{pasos:L.filter(p=>!T.includes(p.tipo))}),hecho); };
