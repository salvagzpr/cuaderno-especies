/**
 * Cuaderno de especies: une la hoja de cálculo con la aplicación (página en GitHub).
 * Script vinculado a la hoja: solo puede tocar esa hoja (permiso spreadsheets.currentonly).
 * La página envía POST con la clave personal. Sin clave válida no se lee ni se escribe nada.
 */
const PAGINA = 'https://salvagzpr.github.io/cuaderno-especies/', HOJA = 'Especies';
const COL = { id: 'ID iNaturalist', g: 'Grupo', n: 'Nombre científico', c: 'Nombre común', f: 'Familia', o: 'Origen', nota: 'Mi nota', rec: 'Cómo reconocerla', cur: 'Curiosidad', rev: 'Observación', rv: 'Revisada', dis: 'Opciones falsas', caja: 'Nivel de repaso', prox: 'Próximo repaso (día)', alta: 'Fecha de alta' };
const K = Object.keys(COL);

/** Se ejecuta una vez a mano: crea la pestaña y la clave. */
function preparar() {
  const l = SpreadsheetApp.getActive(), p = PropertiesService.getScriptProperties();
  let h = l.getSheetByName(HOJA);
  if (!h) { h = l.insertSheet(HOJA, 0); h.getRange(1, 1, 1, K.length).setValues([K.map(k => COL[k])]).setFontWeight('bold'); h.getRange(1, 1, h.getMaxRows(), K.length).setNumberFormat('@').setVerticalAlignment('top'); h.setFrozenRows(1); h.setFrozenColumns(4); }
  if (!p.getProperty('CLAVE')) p.setProperty('CLAVE', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));
}
function onOpen() { SpreadsheetApp.getUi().createMenu('Cuaderno').addItem('Ver mi enlace personal', 'verEnlace').addToUi(); }
function verEnlace() {
  const p = PropertiesService.getScriptProperties(), u = p.getProperty('URL');
  SpreadsheetApp.getUi().alert(u ? PAGINA + '#enlace=' + encodeURIComponent(u + '|' + p.getProperty('CLAVE')) : 'Falta guardar la dirección del script (propiedad URL).');
}
function hoja_() { return SpreadsheetApp.getActive().getSheetByName(HOJA); }
/** Posición de cada campo según la cabecera: se pueden mover o añadir columnas en la hoja. */
function pos_(h) { const c = h.getRange(1, 1, 1, h.getLastColumn()).getDisplayValues()[0], r = {}; K.forEach(k => { const i = c.indexOf(COL[k]); if (i < 0) throw new Error('Falta la columna ' + COL[k]); r[k] = i; }); return r; }
function lee_() {
  const h = hoja_(), n = h.getLastRow() - 1; if (n < 1) return [];
  const p = pos_(h);
  return h.getRange(2, 1, n, h.getLastColumn()).getDisplayValues().filter(f => /^\d+$/.test(f[p.id])).map(f => { const d = {}; K.forEach(k => { if (f[p[k]] !== '') d[k] = f[p[k]]; }); return d; });
}
const seguro_ = v => { v = String(v === undefined || v === null ? '' : v).slice(0, 8000); return /^[=+\-@']/.test(v) ? "'" + v : v; };
function lote_(cs) {
  const h = hoja_(), p = pos_(h), n = h.getLastRow() - 1, ids = n < 1 ? [] : h.getRange(2, p.id + 1, n, 1).getDisplayValues().map(f => f[0]);
  cs.filter(x => /^\d+$/.test(x.id) && x.d).forEach(x => {
    let i = ids.indexOf(String(x.id)); if (i < 0) { i = ids.length; ids.push(String(x.id)); if (i + 2 > h.getMaxRows()) h.insertRowsAfter(h.getMaxRows(), 50); }
    const r = h.getRange(i + 2, 1, 1, h.getLastColumn()), f = r.getValues()[0];
    K.forEach(k => f[p[k]] = seguro_(k === 'id' ? x.id : x.d[k])); r.setNumberFormat('@').setValues([f]);
  });
  cs.filter(x => x.d === null).map(x => ids.indexOf(String(x.id))).filter(i => i >= 0).sort((a, b) => b - a).forEach(i => h.deleteRow(i + 2));
}
function igual_(a, b) { a = String(a || ''); if (!b || a.length !== b.length) return false; let r = 0; for (let i = 0; i < b.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
const dice_ = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
function doGet() { return dice_({ ok: false, error: 'Use la aplicación.' }); }
function doPost(e) {
  let q; try { q = JSON.parse(e.postData.contents); } catch (x) { return dice_({ ok: false, error: 'petición no válida' }); }
  const P = PropertiesService.getScriptProperties();
  if (!q || !igual_(q.k, P.getProperty('CLAVE'))) return dice_({ ok: false, error: 'clave' });
  const c = LockService.getScriptLock(); if (!c.tryLock(20000)) return dice_({ ok: false, error: 'ocupado' });
  try {
    if (q.op === 'todo') return dice_({ ok: true, r: lee_() });
    if (q.op === 'lote') { lote_(q.c.slice(0, 60)); SpreadsheetApp.flush(); return dice_({ ok: true }); }
    return dice_({ ok: false, error: 'operación desconocida' });
  } catch (x) { return dice_({ ok: false, error: String(x.message || x) }); } finally { c.releaseLock(); }
}
