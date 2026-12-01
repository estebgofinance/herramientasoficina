/* ===================================================================
   v2.14.4 · Plan de pagos de Magnum y TIBA claro: semana por semana, con lo pagado esta semana
   Esteban (19-nov-2026): "no me aparece lo que pago la otra semana, se me perdió lo que pagué esta semana,
   no es claro el plan de pagos de TIBA" y "súmame cuánto da esto" (las facturas de la semana).
   - Cuentas › Debo (Proveedores): cuadro "Plan de pagos por semana" arriba de las facturas: cada semana con sus
     facturas y el total en COP, en US$ y ≈ US$; primero "Esta semana · ya pagado" (lo marcado pagado con fecha de
     esta semana, aunque la factura ya no venga en el estado de cuenta), luego lo que falta por semana, lo que está
     fuera de la Caja y el total que le debes.
   - Planes (factura por factura): cada semana dice su total en pesos y en dólares; lo pagado esta semana sale en
     su propio grupo con la fecha del pago, también si la factura ya no viene en el estado de cuenta.
   - "Desmarcar" en Planes se deshace con la marca exacta que había (fecha y monto del pago incluidos).
   Estado: no agrega llaves. No cambia ningún dato.
   =================================================================== */
function _z2144L0(){ return _p14Iso(_p14Lun(TODAY)); }
function _z2144Usd(m){ return m.pagadaMon==='USD'?+m.pagadaM:+m.pagadaM/_z2132TrmDia(m.pagadaF); }
/* una marca sin nada que guardar no se queda vacía */
const _z2143MarcaAntes2144=_z2143Marca;
_z2143Marca=function(k,on){ const r=_z2143MarcaAntes2144.apply(this,arguments);
  if(!on&&CXPMIO[k]&&!Object.keys(CXPMIO[k]).length) delete CXPMIO[k]; return r; };
/* factura por factura: la pagada lleva la fecha del pago; la pagada esta semana que ya no viene en el estado de cuenta, también */
const _z2131FxAntes2144=_z2131Fx;
_z2131Fx=function(c){ const X=_z2131FxAntes2144.apply(this,arguments), acre=c&&c.prov; if(!(acre in _Z2143ACRE)) return X;
  X.forEach(x=>{ const m=CXPMIO[acre+':'+x.id]||{}; if(x.pag&&m.pagadaF){ x.iso=m.pagadaF; x.pagF=m.pagadaF; if(+m.pagadaM>0) x.usd=_z213r2(_z2144Usd(m)); } });
  const L0=_z2144L0(), ids=new Set(((CXP[acre]&&CXP[acre].facturas)||[]).map(f=>''+f.id));
  Object.keys(CXPMIO||{}).forEach(k=>{ if(k.indexOf(acre+':')!==0) return; const id=k.slice(acre.length+1), m=CXPMIO[k]||{};
    if(ids.has(id)||!m.pagada||!m.pagadaF||m.pagadaF<L0||!(+m.pagadaM>0)) return; const usd=m.pagadaMon==='USD';
    X.push({f:{id,saldo:+m.pagadaM,moneda:usd?'USD':'COP',vence:''},id,pag:true,fuera:false,plan:'',iso:m.pagadaF,pagF:m.pagadaF,usd:_z213r2(_z2144Usd(m)),cop:usd?null:+m.pagadaM,partes:false,vence:'',ido:true}); });
  return X.sort((a,b)=>a.iso<b.iso?-1:(a.iso>b.iso?1:(a.id<b.id?-1:1))); };
/* pesos y dólares de una lista de filas */
function _z2144Mon(L){ const p=L.reduce((a,x)=>a+(x.cop!=null?+x.cop:0),0), u=L.reduce((a,x)=>a+(x.cop==null?+x.usd:0),0);
  return [p>0.5?'COP '+_z213Cop(p):'',u>0.005?'US$ '+_z213Usd(u):''].filter(Boolean).join(' + ')||'—'; }
_z2131FxHTML=function(c,r){ const X=_z2131Fx(c), L0=_z2144L0(), P=X.filter(x=>!x.pag), Ps=X.filter(x=>x.pag&&x.pagF&&x.pagF>=L0), Pa=X.filter(x=>x.pag&&!(x.pagF&&x.pagF>=L0));
  const S=L=>L.reduce((a,x)=>a+x.usd,0), tot=S(P), sem=S(Ps);
  let h='<div class="z13-dh"><div class="rw"><h3>'+esc4(c.n)+'</h3>'+_z26tag('info','Le pago')+(c.enCaja?_z26tag('idle','Automático · '+(c.baseT||'')):_z26tag('idle','Fuera de la Caja'))+'<span class="z-sp"></span>'
    +'<button type="button" class="z-btn sm" data-h="propio">Hacer plan propio</button><button type="button" class="z-btn sm" data-h="dr">Historial y más</button></div>'
    +'<div class="z13-kp"><span>Por pagar <b>'+_z26m(tot)+'</b> ('+_z2144Mon(P)+')</span><span>'+P.length+' factura'+(P.length===1?'':'s')+'</span>'
    +(Ps.length?'<span>Pagado esta semana <b>'+_z26m(sem)+'</b> ('+_z2144Mon(Ps)+')</span>':'')+'</div>'
    +'<p class="z13-auto">Sale de su estado de cuenta y de la regla. Aquí marcas las pagadas y cambias la fecha de pago: es lo mismo que en Proveedores. Lo pagado esta semana sale en la Caja como "Ya salió".</p></div>';
  const fila=x=>{ const id=esc4(x.id), w=_v3Wk(x.iso), est=x.pag?['ok',x.pagF?'Pagada el '+_z213Fd(x.pagF):'Pagada']:(w===0?['info','Esta semana']:['idle','Programada']);
    const nota=x.ido?'ya no viene en el estado de cuenta (pagada)':'vence '+esc4(_z213Fd(x.vence))+(x.plan&&!x.pag?' · fecha a mano':'')+(x.partes?' · en partes (ver Proveedores)':'');
    return '<tr class="'+(x.pag?'done':'')+'" data-id="'+id+'"><td class="ck"></td>'
      +'<td>'+(x.pag||x.partes?esc4(_z213Fd(x.iso)):'<input class="z-in" type="date" data-h="fxf" data-id="'+id+'" value="'+esc4(x.iso)+'" aria-label="Fecha de pago de la factura '+id+'">')+'</td>'
      +'<td class="z13-c">Factura '+id+'<span class="z13-nota">'+nota+'</span></td>'
      +'<td class="n">'+(x.cop!=null?'COP '+_z213Cop(x.cop):'')+'</td><td class="n"><b>'+_z26m(x.usd)+'</b></td>'
      +'<td class="z13-e">'+_z26tag(est[0],est[1])+'</td>'
      +'<td class="n"><span class="z-acc">'+(x.pag?'<button type="button" class="z-btn sm q" data-h="fxp" data-on="0" data-id="'+id+'">Desmarcar</button>'
        :'<button type="button" class="z-btn sm" data-h="fxp" data-on="1" data-id="'+id+'">Pagada</button>')+'</span></td></tr>'; };
  const grupo=(t,L)=>'<tr class="wk"><td></td><td colspan="2">'+t+'</td><td class="n">'+_z2144Mon(L)+'</td><td class="n">'+_z26m(S(L))+'</td><td colspan="2"></td></tr>';
  let b='';
  if(Ps.length) b+=grupo('Esta semana · ya pagado (sale en la Caja como "Ya salió")',Ps)+Ps.map(fila).join('');
  const wk=x=>{ const d=_p14D(x.iso); return d?_p14Iso(_p14Lun(d)):''; }, sems=[...new Set(P.map(wk))];
  sems.forEach(w=>{ const L=P.filter(x=>wk(x)===w), i=w?_v3Wk(w):null;
    b+=grupo(w?'Semana del '+_z213Fd(w)+(i===0?' · esta semana, por pagar':''):'Sin fecha',L)+L.map(fila).join(''); });
  if(Pa.length) b+=grupo('Marcadas pagadas antes',Pa)+Pa.map(fila).join('');
  if(!X.length) b='<tr><td colspan="7" class="z13-vacio">Sin facturas. Carga su estado de cuenta.</td></tr>';
  return h+'<div class="z-wrap"><table class="z-t z13-t"><thead><tr><th class="ck"></th><th>Fecha de pago</th><th>Factura</th><th class="n">Monto</th><th class="n">US$</th><th>Estado</th><th></th></tr></thead><tbody>'+b+'</tbody></table></div>'
    +'<div class="z13-f"><span>Por pagar <b>'+_z26m(tot)+'</b> ('+_z2144Mon(P)+')</span><span class="z-sp"></span><span>Se guarda solo · todo tiene Deshacer</span></div>'; };
/* Deshacer de "Pagada"/"Desmarcar" en Planes: vuelve la marca exacta (con la fecha y el monto del pago) */
_z2131FxPag=function(c,id,on){ const acre=c.prov, k=acre+':'+id, antes=CXPMIO[k]?JSON.parse(JSON.stringify(CXPMIO[k])):null; cxpPagada(acre,id,on);
  return _z27HechoFn((on?'Factura '+id+' pagada':'Factura '+id+' vuelve a por pagar')+' · igual en Proveedores y la Caja',
    ()=>{ if(antes) CXPMIO[k]=antes; else delete CXPMIO[k]; guardar4(); try{ _p14Repintar(); }catch(e){} }); };

/* ---- Cuentas › Debo: plan de pagos por semana ---- */
function _z2144Plan(acre){ const C=CXP[acre]; if(!C||!(acre in _Z2143ACRE)) return null;
  const L0=_p14Lun(TODAY), L0i=_p14Iso(L0), filas=[], nuevo=()=>({ids:[],cop:0,usd:0,eq:0});
  const pg=_z2143Pagadas(L0).filter(o=>o.acre===acre);
  if(pg.length){ const g=nuevo(); pg.forEach(o=>{ g.ids.push(o.id+' ('+_p14F(o.d)+')'); if(o.mon==='USD') g.usd+=o.m; else g.cop+=o.m; g.eq+=o.usd; }); filas.push(Object.assign(g,{t:'Esta semana · ya pagado',k:'pag'})); }
  const sem={}, fuera=nuevo();
  cxpActivas(acre).forEach(f=>{ const m=CXPMIO[_mioK(acre,f)]||{}; let g;
    if(m.fuera) g=fuera; else { const d=cxpFecha(acre,f,'pago'); let w=d?_p14Iso(_p14Lun(d)):''; if(w&&w<L0i) w=L0i; g=sem[w]=sem[w]||nuevo(); }
    g.ids.push(''+f.id); if(f.moneda==='USD') g.usd+=+f.saldo||0; else g.cop+=+f.saldo||0; g.eq+=_cxpUSD(f); });
  Object.keys(sem).sort().forEach(w=>filas.push(Object.assign(sem[w],{t:w?'Semana del '+_p14F(_p14D(w))+(w===L0i?' · esta semana, por pagar':''):'Sin fecha',k:'sem',w})));
  if(fuera.ids.length) filas.push(Object.assign(fuera,{t:'Fuera de la Caja (la sigues debiendo)',k:'fuera'}));
  const tot=nuevo(); filas.filter(x=>x.k!=='pag').forEach(x=>{ tot.cop+=x.cop; tot.usd+=x.usd; tot.eq+=x.eq; tot.ids=tot.ids.concat(x.ids); });
  return {filas,tot}; }
function _z2144PlanHTML(acre){ const P=_z2144Plan(acre); if(!P||!P.filas.length) return '';
  const cop=v=>v>0.5?'COP '+_ec2(v):'', usd=v=>v>0.005?'US$ '+_ec2(v):'';
  const tr=(x,cls)=>'<tr'+(cls?' class="'+cls+'"':'')+'><td><b>'+esc4(x.t)+'</b></td><td class="mut">'+x.ids.length+' · '+esc4(x.ids.join(', '))+'</td><td class="r">'+cop(x.cop)+'</td><td class="r">'+usd(x.usd)+'</td><td class="r"><b>US$ '+fmtUSDs(x.eq)+'</b></td></tr>';
  return '<div class="p14-card np z2144-plan"><div class="p14-ph" style="padding:0 16px"><div><h4>Plan de pagos por semana</h4><small class="mut">lo pagado esta semana y lo que falta, semana por semana · las de pesos ≈ US$ a la TRM de la Caja; lo pagado, a la del día del pago</small></div></div>'
    +'<div class="ec8-wrap" style="border:0"><table class="ec8"><thead><tr><th>Semana</th><th>Facturas</th><th class="r">COP</th><th class="r">US$</th><th class="r">≈ US$</th></tr></thead><tbody>'
    +P.filas.map(x=>tr(x,x.k==='pag'?'z2144-pag':'')).join('')
    +tr(Object.assign({},P.tot,{t:'Le debes (todo lo que falta)'}),'z2144-tot')+'</tbody></table></div></div>'; }
const _p14PanelCxpAntes2144=_p14PanelCxp;
_p14PanelCxp=function(acre){ let h=_p14PanelCxpAntes2144.apply(this,arguments);
  try{ const pl=_z2144PlanHTML(acre), k=h.indexOf('<div class="p14-card"><h4>Cómo le pagas</h4>');
    if(pl&&k>=0) h=h.slice(0,k)+pl+h.slice(k);
    h=h.replace('Marcadas como pagadas (no salen en la Caja): ','Marcadas pagadas (lo de esta semana sale en la Caja como "Ya salió"): '); }
  catch(e){ console.warn('v2.14.4 plan de pagos',e); }
  return h; };
