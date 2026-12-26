/**
 * Cuaderno de especies: une la hoja de cálculo con la aplicación (página en GitHub).
 * Script vinculado a la hoja: solo puede tocar esa hoja (permiso spreadsheets.currentonly).
 * La página envía POST con la clave personal. Sin clave válida no se lee ni se escribe nada.
 */
const PAGINA = 'https://salvagzpr.github.io/cuaderno-especies/', HOJA = 'Especies';
const COL = { id: 'ID iNaturalist', g: 'Grupo', n: 'Nombre científico', c: 'Nombre común', f: 'Familia', o: 'Origen', nota: 'Mi nota', rec: 'Cómo reconocerla', cur: 'Curiosidad', rev: 'Observación', rv: 'Revisada', dis: 'Opciones falsas', caja: 'Nivel de repaso', prox: 'Próximo repaso (día)', alta: 'Fecha de alta', xy: 'Coordenadas', web: 'Enlace' };
const OBS = { id: 'ID', fecha: 'Fecha', hora: 'Hora', salida: 'Salida', ficha: 'ID ficha', nombre: 'Ficha', lugar: 'Lugar', lat: 'Latitud', lng: 'Longitud', prec: 'Precisión (m)', geo: 'Geología', nota: 'Nota', fotos: 'Fotos' };
const HOJAS = { especies: [HOJA, COL], observaciones: ['Observaciones', OBS] }, FOTOS = 'Fotos', CORTE = 45000, PARTES = 8;

/** Se ejecuta a mano al instalar o al añadir columnas. No borra nada: antes de ampliar la pestaña, guarda una copia oculta. */
function preparar() {
  const l = SpreadsheetApp.getActive(), p = PropertiesService.getScriptProperties();
  Object.keys(HOJAS).forEach((x, n) => {
    const nom = HOJAS[x][0], C = HOJAS[x][1], ti = Object.keys(C).map(k => C[k]); let h = l.getSheetByName(nom);
    if (!h) { h = l.insertSheet(nom, n); h.getRange(1, 1, 1, ti.length).setValues([ti]).setFontWeight('bold'); h.getRange(1, 1, h.getMaxRows(), ti.length).setNumberFormat('@').setVerticalAlignment('top'); h.setFrozenRows(1); return; }
    const hay = h.getRange(1, 1, 1, h.getLastColumn()).getDisplayValues()[0], faltan = ti.filter(z => hay.indexOf(z) < 0); if (!faltan.length) return;
    const cn = 'Copia ' + nom + ' ' + Utilities.formatDate(new Date(), 'Europe/Madrid', 'yyyy-MM-dd HH.mm'); h.copyTo(l).setName(cn).hideSheet();
    const c = h.getLastColumn() + 1; if (c + faltan.length - 1 > h.getMaxColumns()) h.insertColumnsAfter(h.getMaxColumns(), c + faltan.length - 1 - h.getMaxColumns());
    h.getRange(1, c, h.getMaxRows(), faltan.length).setNumberFormat('@').setVerticalAlignment('top'); h.getRange(1, c, 1, faltan.length).setValues([faltan]).setFontWeight('bold');
  });
  if (!l.getSheetByName(FOTOS)) { const h = l.insertSheet(FOTOS); h.getRange(1, 1, 1, 2).setValues([['ID', 'Contenido (no editar)']]).setFontWeight('bold'); h.setFrozenRows(1); }
  if (!p.getProperty('CLAVE')) p.setProperty('CLAVE', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));
}
function onOpen() { SpreadsheetApp.getUi().createMenu('Cuaderno').addItem('Ver mi enlace personal', 'verEnlace').addToUi(); }
function verEnlace() {
  const p = PropertiesService.getScriptProperties(), u = p.getProperty('URL');
  SpreadsheetApp.getUi().alert(u ? PAGINA + '#enlace=' + encodeURIComponent(u + '|' + p.getProperty('CLAVE')) : 'Falta guardar la dirección del script (propiedad URL).');
}
const hoja_ = n => SpreadsheetApp.getActive().getSheetByName(n), IDOK = /^[\w-]{1,60}$/;
/** Posición de cada campo según la cabecera: se pueden mover o añadir columnas en la hoja. */
function pos_(h, C) { const c = h.getRange(1, 1, 1, h.getLastColumn()).getDisplayValues()[0], r = {}; Object.keys(C).forEach(k => { const i = c.indexOf(C[k]); if (i < 0) throw new Error('Falta la columna ' + C[k]); r[k] = i; }); return r; }
function lee_(x) {
  const C = HOJAS[x][1], h = hoja_(HOJAS[x][0]), n = h.getLastRow() - 1; if (n < 1) return [];
  const p = pos_(h, C);
  return h.getRange(2, 1, n, h.getLastColumn()).getDisplayValues().filter(f => IDOK.test(f[p.id])).map(f => { const d = {}; Object.keys(C).forEach(k => { const v = f[p[k]].replace(/^'(?=[=+\-@'])/, ''); if (v !== '') d[k] = v; }); return d; });
}
const seguro_ = v => { v = String(v === undefined || v === null ? '' : v).slice(0, 8000); return /^[=+\-@']/.test(v) ? "'" + v : v; };
function lote_(x, cs) {
  const C = HOJAS[x][1], h = hoja_(HOJAS[x][0]), p = pos_(h, C), n = h.getLastRow() - 1, ids = n < 1 ? [] : h.getRange(2, p.id + 1, n, 1).getDisplayValues().map(f => f[0]);
  cs.filter(x => IDOK.test(x.id) && x.d).forEach(x => {
    let i = ids.indexOf(String(x.id)); if (i < 0) { i = ids.length; ids.push(String(x.id)); if (i + 2 > h.getMaxRows()) h.insertRowsAfter(h.getMaxRows(), 50); }
    const r = h.getRange(i + 2, 1, 1, h.getLastColumn()), f = r.getValues()[0];
    Object.keys(C).forEach(k => f[p[k]] = seguro_(k === 'id' ? x.id : x.d[k])); r.setNumberFormat('@').setValues([f]);
  });
  cs.filter(x => x.d === null).map(x => ids.indexOf(String(x.id))).filter(i => i >= 0).sort((a, b) => b - a).forEach(i => h.deleteRow(i + 2));
}
/** Fotos en base64, repartidas en celdas porque cada una admite 50.000 caracteres. b sin definir: leer; '': borrar; texto: guardar. */
function foto_(id, b) {
  if (!IDOK.test(id)) throw new Error('foto no válida');
  const h = hoja_(FOTOS), n = h.getLastRow(), i = n < 2 ? -1 : h.getRange(2, 1, n - 1, 1).getDisplayValues().findIndex(f => f[0] === id), fila = i < 0 ? n + 1 : i + 2;
  if (b === undefined) return i < 0 ? '' : h.getRange(fila, 2, 1, PARTES).getDisplayValues()[0].join('').replace(/~/g, '');
  if (b === '') { if (i >= 0) h.deleteRow(fila); return ''; }
  if (!/^[A-Za-z0-9+\/=]+$/.test(b) || b.length > CORTE * PARTES) throw new Error('foto no válida o demasiado grande');
  const v = [id]; for (let k = 0; k < PARTES; k++) { const s = b.slice(k * CORTE, (k + 1) * CORTE); v.push(s ? '~' + s : ''); } // «~» evita que un trozo se lea como fórmula o número
  if (fila > h.getMaxRows()) h.insertRowsAfter(h.getMaxRows(), 20);
  h.getRange(fila, 1, 1, PARTES + 1).setNumberFormat('@').setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP).setValues([v]); return id;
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
    if (q.op === 'todo') return dice_({ ok: true, r: lee_('especies') });
    if (q.op === 'completo') return dice_({ ok: true, r: { especies: lee_('especies'), observaciones: lee_('observaciones') } });
    if (q.op === 'lote') { const x = q.h || 'especies'; if (!HOJAS.hasOwnProperty(x)) throw new Error('hoja desconocida'); lote_(x, q.c.slice(0, 60)); SpreadsheetApp.flush(); return dice_({ ok: true }); }
    if (q.op === 'foto') { const r = foto_(q.id, q.b); SpreadsheetApp.flush(); return dice_({ ok: true, r }); }
    return dice_({ ok: false, error: 'operación desconocida' });
  } catch (x) { return dice_({ ok: false, error: String(x.message || x) }); } finally { c.releaseLock(); }
}
