/* ===================================================================
   v2.14.3 · Facturas de Magnum y TIBA pagadas: "Ya salió" en la semana en que se pagan
   Esteban (19-nov-2026): "ajústalo para que se vea como ya salió". Una factura marcada "Pagada" salía de la Caja
   sin más, y la semana se veía con menos salidas de las reales (v2.9.1 solo sumaba los pagos de Planes).
   - Al marcar "Pagada" (Planes, Proveedores o el Excel de trabajo) se guarda en la misma marca de CXPMIO la fecha
     (pagadaF = hoy), el monto y la moneda de la factura (pagadaM, pagadaMon). Así sigue contando aunque la factura
     ya no venga en el siguiente estado de cuenta. "Desmarcar" lo borra.
   - La Caja (p14Calc) suma en esta semana, como "Ya salió", las facturas pagadas con fecha de lunes a domingo de
     esta semana; las de pesos, a la TRM oficial de ese día. Marcas viejas sin fecha no cuentan.
   - Excel de trabajo: el Resumen trae "Ya entró esta semana" y "Ya salió esta semana" (lo registrado del lunes a
     hoy, que en las hojas ya no falta), para que siga dando lo mismo que la Caja.
   Estado: no agrega llaves (solo campos dentro de CXPMIO).
   =================================================================== */
const _Z2143ACRE={magnum:{fila:'mag',n:'Magnum'},tiba:{fila:'tiba',n:'TIBA'}};
function _z2143Marca(k,on){ const i=k.indexOf(':'), acre=k.slice(0,i), id=k.slice(i+1);
  if(!(acre in _Z2143ACRE)) return;
  if(on){ const m=CXPMIO[k]=CXPMIO[k]||{}; if(m.pagadaF) return;
    const f=((CXP[acre]&&CXP[acre].facturas)||[]).find(x=>''+x.id===id);
    m.pagadaF=_p14Iso(TODAY); if(f){ m.pagadaM=+f.saldo||0; m.pagadaMon=f.moneda==='USD'?'USD':'COP'; } }
  else if(CXPMIO[k]){ delete CXPMIO[k].pagadaF; delete CXPMIO[k].pagadaM; delete CXPMIO[k].pagadaMon; } }
const _cxpPagadaAntes2143=cxpPagada;
cxpPagada=function(acre,id,on){ const k=acre+':'+id, ya=!!(CXPMIO[k]&&CXPMIO[k].pagada);
  if(on&&!ya) _z2143Marca(k,true); else if(!on) _z2143Marca(k,false);
  return _cxpPagadaAntes2143.apply(this,arguments); };
/* Excel de trabajo: "Pagada: sí / no" escribe la marca directo; aquí se le pone o quita la fecha */
const _z214AplicarAntes2143=_z214Aplicar;
_z214Aplicar=function(X){ const antes={}; ((X&&X.fx)||[]).forEach(o=>{ const k=o.acre+':'+o.id; antes[k]=!!(CXPMIO[k]&&CXPMIO[k].pagada); });
  const r=_z214AplicarAntes2143.apply(this,arguments); let hay=false;
  Object.keys(antes).forEach(k=>{ const ahora=!!(CXPMIO[k]&&CXPMIO[k].pagada); if(ahora===antes[k]) return; _z2143Marca(k,ahora); hay=true; });
  if(hay){ guardar4(); try{ _p14Repintar(); }catch(e){} }
  return r; };
/* lo pagado esta semana, por proveedor: [{acre,id,d,usd,mon,m}] */
function _z2143Pagadas(L0){ const fin=addD(L0,6), out=[];
  Object.keys(CXPMIO||{}).forEach(k=>{ const o=CXPMIO[k]||{}; if(!o.pagada||!o.pagadaF) return;
    const i=k.indexOf(':'), acre=k.slice(0,i), id=k.slice(i+1); if(!(acre in _Z2143ACRE)) return;
    const d=_p14D(o.pagadaF); if(!d||d<L0||d>fin) return;
    let m=+o.pagadaM, mon=o.pagadaMon;
    if(!(m>0)){ const f=((CXP[acre]&&CXP[acre].facturas)||[]).find(x=>''+x.id===id); if(!f) return; m=+f.saldo||0; mon=f.moneda==='USD'?'USD':'COP'; }
    const usd=mon==='USD'?m:m/_z2132TrmDia(o.pagadaF); if(!(usd>0.005)) return;
    out.push({acre,id,d,usd:_z213r2(usd),mon,m}); });
  return out.sort((a,b)=>a.d-b.d||(a.id<b.id?-1:1)); }
const _p14CalcAntes2143=p14Calc;
p14Calc=function(){ const X=_p14CalcAntes2143.apply(this,arguments);
  try{ if(X&&X.R&&X.W&&X.W.length){ const R=X.R, N=X.W.length, P=_z2143Pagadas(X.W[0]);
      P.forEach(o=>{ const a=_Z2143ACRE[o.acre], row=R[a.fila]; if(!row) return;
        row.v[0]+=o.usd; row.it[0].push({txt:'Ya salió · '+a.n+' · factura '+o.id+' pagada el '+_p14F(o.d)+(o.mon==='COP'?' · COP '+_z213Cop(o.m):''),usd:o.usd});
        if(X.ya){ X.ya.sale+=o.usd; (X.ya.itS=X.ya.itS||[]).push({n:a.n,usd:o.usd,d:o.d}); } });
      if(P.length){ let s=0; X.ini=[]; X.neto=[]; X.cierre=[];
        for(let i=0;i<N;i++){ X.ini.push(s); const n=R.ext.v[i]+R.sole.v[i]-R.china.v[i]-R.mag.v[i]-R.tiba.v[i]-R.otros.v[i]-R.fij.v[i]-R.imp.v[i]; X.neto.push(n); s+=n; X.cierre.push(s); } } } }
  catch(e){ console.warn('v2.14.3 ya salió',e); }
  return X; };
/* Excel de trabajo: lo que la Caja trae en la semana 1 y en las hojas ya no falta (registrado del lunes a hoy) */
const _z214DatosAntes2143=_z214Datos;
_z214Datos=function(){ const D=_z214DatosAntes2143.apply(this,arguments);
  try{ const G=_z26Grilla(), ya={c:0,p:0}; D.ya={};
    D.bloques.forEach(B=>{ const g=G.filas.find(x=>x.c&&x.c.id===B.c.id); if(!g) return; const dir=B.c.dir;
      let ex=0; if(B.c.enCaja){ const S=_z214Sem(B.F,dir,D); ex=S.w[0]+(dir==='p'?S.atr:0); }
      const d=(+g.w[0]||0)-ex; if(Math.abs(d)>0.5){ D.ya[B.c.id]=_z213r2(d); ya[dir]+=d; } });
    const w0=v=>[_z213r2(v)].concat(new Array(11).fill(0));
    if(Math.abs(ya.c)>0.5) D.extra.c.push({n:'Ya entró esta semana',sub:'abonos registrados del lunes a hoy',w:w0(ya.c)});
    if(Math.abs(ya.p)>0.5) D.extra.p.push({n:'Ya salió esta semana',sub:'pagos y facturas pagadas del lunes a hoy',w:w0(ya.p)}); }
  catch(e){ console.warn('v2.14.3 Excel ya',e); }
  return D; };
