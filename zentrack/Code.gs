/**
 * Code.gs — Backend "base de datos tonta" para Zentrack · Control
 *
 * Reglas (innegociables):
 *  1. GAS SOLO almacena. No calcula nada: no recalcula cupos ni cruza facturas.
 *  2. Cero celda por celda: una sola lectura getValues() y una sola escritura setValues().
 *  3. Persistencia como JSON: el frontend serializa el estado y aquí se guarda como texto.
 *  4. La UI llama estas funciones con google.script.run (asíncrono).
 *
 * Instalación:
 *  - Crea una Hoja de cálculo de Google. Extensiones → Apps Script.
 *  - Pega este Code.gs.
 *  - Crea un archivo HTML llamado "Index" y pega ahí tu zentrack-control.html
 *    (el frontend), más el bloque de persistencia (zentrack-persistence.js).
 *  - Implementar → Nueva implementación → Aplicación web → ejecutar como tú,
 *    acceso "solo yo". Copia la URL /exec y ábrela.
 */

var DB_SHEET = 'DB_State';
var CHUNK    = 45000; // < 50.000 caracteres (límite de una celda de Sheets)

/**
 * Sirve el frontend como aplicación web.
 *
 * El HTML va partido en cinco archivos porque pegar 280 KB de una sola vez en
 * el editor de Apps Script se corta a media pegada, y si el corte cae dentro
 * del bloque <style> el navegador se traga el resto del documento como CSS y
 * la página sale EN BLANCO.  Partido, ningún archivo pasa de 80 KB.
 *
 * Archivos HTML que tiene que haber en el proyecto:
 *   Index · Estilos · Motor1 · Motor2 · Motor3
 */
function doGet() {
  return HtmlService.createTemplateFromFile('Index')
    .evaluate()
    .setTitle('Zentrack · Control')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover');
}

/** Pega el contenido de otro archivo HTML dentro de Index, sin escapar nada. */
function include(nombre) {
  return HtmlService.createHtmlOutputFromFile(nombre).getContent();
}

/** Devuelve (o crea) la hoja donde vive el estado. */
function getDbSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(DB_SHEET);
  if (!sh) {
    sh = ss.insertSheet(DB_SHEET);
    sh.getRange(1, 1).setNote('Estado de la app en JSON. No editar a mano.');
  }
  return sh;
}

/**
 * Lee el estado guardado y lo devuelve como un solo string JSON.
 * Si nunca se ha guardado nada, devuelve '' (el frontend usará su semilla).
 * UNA sola lectura en bloque. No interpreta el contenido.
 */
function loadState() {
  var sh   = getDbSheet_();
  var last = sh.getLastRow();
  if (last < 1) return '';
  var values = sh.getRange(1, 1, last, 1).getValues(); // <-- única lectura
  var parts  = [];
  for (var i = 0; i < values.length; i++) parts.push(values[i][0]);
  return parts.join('');
}

/**
 * Recibe el estado completo ya serializado (string JSON) y lo guarda.
 * Lo parte en trozos < 50k y escribe TODO de una sola vez.
 * No parsea, no valida, no calcula: solo guarda.
 */
function saveState(payload) {
  payload = (payload == null) ? '' : String(payload);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000); // evita que dos guardados choquen
  try {
    var sh = getDbSheet_();
    var chunks = [];
    for (var i = 0; i < payload.length; i += CHUNK) {
      chunks.push([payload.substring(i, i + CHUNK)]); // arreglo 2D: una columna
    }
    if (chunks.length === 0) chunks = [['']];
    sh.clearContents();                                       // limpiar en bloque
    sh.getRange(1, 1, chunks.length, 1).setValues(chunks);    // <-- única escritura
    return 'OK:' + payload.length + ':' + chunks.length;
  } finally {
    lock.releaseLock();
  }
}

/**
 * TRM oficial (Superfinanciera, datos.gov.co) para la herramienta. Desde el navegador de Apps Script no siempre se
 * puede leer directo; el servidor sí. Devuelve el texto JSON tal cual, o '' si no se pudo. No calcula nada.
 */
function trmOficial(n) {
  // n = cuántas publicaciones (v2.23 pide unos 4 meses para llenar los días que falten); sin n, las últimas 10
  var lim = Math.max(1, Math.min(400, Math.floor(Number(n) || 10)));
  try {
    var r = UrlFetchApp.fetch('https://www.datos.gov.co/resource/32sa-8pi3.json?$order=vigenciadesde%20DESC&$limit=' + lim, {muteHttpExceptions: true});
    return r.getResponseCode() === 200 ? r.getContentText() : '';
  } catch (e) {
    return '';
  }
}

function tasaEurUsd(desde) {
  // v2.25: tasa euro → dólar de referencia del BCE (frankfurter.dev) desde una fecha; respaldo si el navegador no puede
  var d = String(desde || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) d = Utilities.formatDate(new Date(Date.now() - 120 * 864e5), 'UTC', 'yyyy-MM-dd');
  try {
    var r = UrlFetchApp.fetch('https://api.frankfurter.dev/v1/' + d + '..?base=EUR&symbols=USD', {muteHttpExceptions: true});
    return r.getResponseCode() === 200 ? r.getContentText() : '';
  } catch (e) {
    return '';
  }
}
