/* WK MV As-Built — general medium-voltage line as-built field app
   Copyright (c) 2026 Eng. Wilbert KIRARA, Expert Surveyor in Electrical Power Lines. All rights reserved.
   The DGPS gives the precise coordinates; everything else (line, structure, support description, pole, cross-arm,
   insulators, equipment, stays, earthing, foundation, observations, one photo) is recorded here and
   linked to the DGPS point ID. No project data is built in: lines and support descriptions belong to each project. */
'use strict';
var BUILD = '2026-12-03-mv8d', APP_NAME = 'WK MV As-Built', KEY = 'wkmv.v1';

/* ===================================================================== lists */
var CATS = [
  {k: 'TAP', t: 'Tap on existing line', s: 'new line starts here', c: '#ca8a04', ic: 'M12 3v18M5 7h14M7 7l-3 5M17 7l3 5M3 20h18'},
  {k: 'INT', t: 'Intermediate', s: 'line passes on pin / post insulators', c: '#475569', ic: 'M12 3v18M6 7h12M9 7v2M15 7v2'},
  {k: 'STR', t: 'Strain', s: 'line anchored on disc / strain insulators', c: '#2563eb', ic: 'M12 3v18M3 8h18M6 8l-2 3M18 8l2 3'},
  {k: 'TOFF', t: 'T-off', s: 'a branch leaves this pole', c: '#0e7490', ic: 'M12 3v18M3 7h18M12 7l7 7'},
  {k: 'TERM', t: 'Terminal', s: 'line ends here', c: '#b45309', ic: 'M12 3v18M3 7h9M4 20l8-7'},
  {k: 'TFO', t: 'Transformer', s: 'transformer on the pole', c: '#dc2626', ic: 'M12 3v18M3 7h9M8 12a3 3 0 1 0 0 .1M14 12a3 3 0 1 0 0 .1'},
  {k: 'LINK', t: 'Link', s: 'ABS / DOF / recloser', c: '#059669', ic: 'M12 3v18M3 7h6M15 7h6M9 7l5-3'}
];
/* categories of build mv3 and before (angle classes) → what the surveyor sees now */
var OLD_CAT = {DEV: 'INT', INL: 'STR', A60: 'STR', A90: 'STR'};
function migrateRec(r) { if (r && OLD_CAT[r.cat]) r.cat = OLD_CAT[r.cat]; if (r && r.photos == null) r.photos = []; return r; }
var CAT = {}; CATS.forEach(function (c) { CAT[c.k] = c; });
var MATERIALS = ['Wood', 'Steel', 'Concrete', 'Other'];
var HEIGHTS = {Wood: ['10', '11', '12', '14'], Steel: ['10', '12', '14'], Concrete: ['10', '12', '14']};
var CLASSES = {Wood: ['S140', 'S190', 'S255', 'S325'], Steel: ['S800'], Concrete: ['C850', 'C1000', 'C1250']};
var STAKE_POLES = ['12 S140', '12 S190', '12 S255', '14 S255', '14 S325', '12 S800', '14 S800', '12 C850', '12 C1000', '12 C1250'];
var CROSSARM = ['None', 'Single steel', 'Double steel', 'Wooden', 'Horizontal (post)'];
var INSUL = ['Pin', 'Line post', 'Strain (disc / polymer)', 'Pin + strain'];
var CONDUCTORS = ['70/12 ACSR', '120/20 ACSR', '50/8 ACSR', '35 AAAC', '95 AAAC', '150 AAAC', 'Existing'];
var KVA = ['25', '50', '100', '160', '250', '400', '630'];
var OBS = ['Danger plate', 'Anti-climbing device', 'Number plate', 'Pole leaning', 'Pole damaged', 'Stay without guard',
  'Vegetation in corridor', 'Road crossing', 'River / wetland crossing', 'LV line crossing', 'Telecom crossing', 'House under the line'];
/* one photo per structure; older builds stored several kinds */
var PK = {general: 'Structure photo', top: 'Top / cross-arm', stay: 'Stay(s)', earth: 'Earthing', equip: 'Equipment', plate: 'Nameplate', base: 'Pole base', other: 'Other'};
var DEFAULT_CATALOG = ['EXISTING-TAP', 'S140_1p_INT_12', 'S190_1p_INT_12', 'S190_1-9 susp.str', 'S190_1p_12INLINE', 'S190_1p_Strain_12', 'S190_2p_Strain_12',
  'S255_1p_INT-14', 'S255_1p_strain_12', 'S255_1p_strain_14', 'S255_2p_strain_12', 'S255_2p_Strain_14',
  'S800-1P_HORIZ INT_12', 'S800-1P_STRAIN_12', 'S800_2p_12-3m Xarm. Str', 'S800T-OFFHor_12', 'S800T-OFFHor_14', 'S800T-STRAIN_14',
  'C850_2p_strain_tfo_12', 'C1000_2p_strain_tfo_12'];

/* ===================================================================== utils */
function $(s) { return document.querySelector(s); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
function toast(t) { var e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(function () { e.classList.remove('on'); }, 2600); }
function hav(a, b, c, d) { var r = Math.PI / 180, x = (c - a) * r, y = (d - b) * r, h = Math.pow(Math.sin(x / 2), 2) + Math.cos(a * r) * Math.cos(c * r) * Math.pow(Math.sin(y / 2), 2); return 12742e3 * Math.asin(Math.sqrt(h)); }
function brg(a, b, c, d) { var r = Math.PI / 180, y = Math.sin((d - b) * r) * Math.cos(c * r), x = Math.cos(a * r) * Math.sin(c * r) - Math.sin(a * r) * Math.cos(c * r) * Math.cos((d - b) * r); return (Math.atan2(y, x) / r + 360) % 360; }
function fmtD(m) { return m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(2) + ' km'; }
function fmtAcc(e) { return e < 10 ? e.toFixed(1) : String(Math.round(e)); }
function pad2(n) { return String(n).padStart(2, '0'); }
function stampTime(iso) { var d = iso ? new Date(iso) : new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds()); }
function fileStamp() { var d = new Date(); return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '_' + pad2(d.getHours()) + pad2(d.getMinutes()); }
function safe(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9\-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'NA'; }
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
/* +1 on the digits as text: no limit on the length (numbers bigger than 9 007 199 254 740 991 lost precision before) */
function incDigits(d) { var a = d.split(''), i = a.length - 1; while (i >= 0) { if (a[i] === '9') { a[i] = '0'; i--; } else { a[i] = String(+a[i] + 1); break; } } if (i < 0) a.unshift('1'); return a.join(''); }
function nextId(v) { var m = String(v || '').match(/^(.*?)(\d+)(\D*)$/); if (!m) return ''; return m[1] + incDigits(m[2]) + m[3]; }
function clone(o) { return JSON.parse(JSON.stringify(o)); }
function each(sel, fn, root) { Array.prototype.forEach.call((root || document).querySelectorAll(sel), fn); }

/* Rwanda TM 2005 (ITRF2005 / GRS80, CM 30°E, k0 0.9999, FE 500 000, FN 5 000 000) */
var A = 6378137, F = 1 / 298.257222101, E2 = F * (2 - F), EP2 = E2 / (1 - E2), K0 = 0.9999, LON0 = 30 * Math.PI / 180, FE = 5e5, FN = 5e6;
function toGrid(lat, lon) {
  var n = lat * Math.PI / 180, o = lon * Math.PI / 180, r = A / Math.sqrt(1 - E2 * Math.pow(Math.sin(n), 2)), a = Math.pow(Math.tan(n), 2), i = EP2 * Math.pow(Math.cos(n), 2), s = (o - LON0) * Math.cos(n),
    l = A * ((1 - E2 / 4 - 3 * E2 * E2 / 64 - 5 * Math.pow(E2, 3) / 256) * n - (3 * E2 / 8 + 3 * E2 * E2 / 32 + 45 * Math.pow(E2, 3) / 1024) * Math.sin(2 * n) + (15 * E2 * E2 / 256 + 45 * Math.pow(E2, 3) / 1024) * Math.sin(4 * n) - 35 * Math.pow(E2, 3) / 3072 * Math.sin(6 * n));
  return {x: FE + K0 * r * (s + (1 - a + i) * Math.pow(s, 3) / 6 + (5 - 18 * a + a * a + 72 * i - 58 * EP2) * Math.pow(s, 5) / 120),
    y: FN + K0 * (l + r * Math.tan(n) * (s * s / 2 + (5 - a + 9 * i + 4 * i * i) * Math.pow(s, 4) / 24 + (61 - 58 * a + a * a + 600 * i - 330 * EP2) * Math.pow(s, 6) / 720))};
}

/* ===================================================================== storage */
var idb = null;
function idbOpen() {
  return new Promise(function (res) {
    try {
      if (!window.indexedDB) return res(null);
      var r = indexedDB.open('wkmv', 1);
      r.onupgradeneeded = function () { var d = r.result; ['kv', 'photos', 'tiles'].forEach(function (s) { if (!d.objectStoreNames.contains(s)) d.createObjectStore(s); }); };
      r.onsuccess = function () { res(r.result); }; r.onerror = function () { res(null); };
    } catch (e) { res(null); }
  });
}
function idbDo(store, mode, fn) {
  return new Promise(function (res, rej) {
    if (!idb) return rej(new Error('no db'));
    try { var t = idb.transaction(store, mode), q = fn(t.objectStore(store)); t.oncomplete = function () { res(q && q.result); }; t.onerror = t.onabort = function () { rej(t.error); }; }
    catch (e) { rej(e); }
  });
}
function kvSet(k, v) { return idbDo('kv', 'readwrite', function (s) { return s.put(v, k); }); }
function kvGet(k) { return idbDo('kv', 'readonly', function (s) { return s.get(k); }).catch(function () { return null; }); }
function photoPut(id, b) { return idbDo('photos', 'readwrite', function (s) { return s.put(b, id); }); }
function photoGet(id) { return idbDo('photos', 'readonly', function (s) { return s.get(id); }).catch(function () { return null; }); }
function photoDel(id) { return idbDo('photos', 'readwrite', function (s) { return s.delete(id); }).catch(function () {}); }
function tilePut(k, b) { return idbDo('tiles', 'readwrite', function (s) { return s.put(b, k); }); }
function tileGet(k) { return idbDo('tiles', 'readonly', function (s) { return s.get(k); }).catch(function () { return null; }); }
function tileCount() { return idbDo('tiles', 'readonly', function (s) { return s.count(); }).catch(function () { return 0; }); }
function tileClear() { return idbDo('tiles', 'readwrite', function (s) { return s.clear(); }).catch(function () {}); }

var S = {sync: {url: '', key: '', auto: true, del: [], trash: [], last: null, sheet: '', folder: '', kml: '', remote: null}, agent: {name: '', tel: ''}, project: {name: '', district: '', client: '', contractor: '', catalog: DEFAULT_CATALOG.slice()}, lines: [], curLine: null, records: [], lastDgps: '', carry: {}, draft: null};
var lastSaveOk = true, persistT = null;
function persist() {
  var js = JSON.stringify(S);
  return kvSet(KEY, js).then(function () { lastSaveOk = true; try { localStorage.setItem(KEY, js); } catch (e) {} saveBadge(); })
    .catch(function () { var ok = false; try { localStorage.setItem(KEY, js); ok = localStorage.getItem(KEY) === js; } catch (e) {} lastSaveOk = ok; saveBadge(); if (!ok) $('#storagewarn').style.display = 'block'; });
}
function persistSoon() { clearTimeout(persistT); persistT = setTimeout(persist, 400); }
function saveBadge() {
  var e = $('#savestate'); e.textContent = lastSaveOk ? '' : '⚠ NOT saved on phone — export now'; e.style.color = '#FCA5A5';
  var c = $('#syncpill'); if (!c) return;
  if (!S.sync || !S.sync.url) { c.textContent = ''; return; }
  var n = syncPending().length + S.sync.del.length; c.textContent = syncing ? '☁ syncing…' : syncErr ? '☁ ⚠ ' + n + ' waiting' : n ? '☁ ' + n + ' to sync' : '☁ ✓ Drive';
  c.style.color = syncErr ? '#FCA5A5' : n ? '#FCD34D' : '#86EFAC';
}
function restoreState() {
  return kvGet(KEY).then(function (js) {
    if (!js) try { js = localStorage.getItem(KEY); } catch (e) {}
    if (js) try { var o = JSON.parse(js); for (var k in o) S[k] = o[k]; } catch (e) {}
    if (!S.project.catalog || !S.project.catalog.length) S.project.catalog = DEFAULT_CATALOG.slice();
    S.records.forEach(migrateRec); if (S.draft) migrateRec(S.draft);
    S.sync = Object.assign({url: '', key: '', auto: true, del: [], trash: [], last: null, sheet: '', folder: ''}, S.sync || {});
  });
}

/* ===================================================================== lines & records helpers */
function LINE(id) { return S.lines.find(function (l) { return l.id === id; }) || null; }
function REC(id) { return S.records.find(function (r) { return r.id === id; }) || null; }
function lineRecs(lid) { return S.records.filter(function (r) { return r.lineId === lid; }); }
function lineVoltage(lid) { var l = LINE(lid); return l ? String(l.v) : '30'; }
/* the number part of a structure number, read after the line prefix (prefix EPR-01: EPR-01 → 1, EPR-02 → 2) */
function numPart(no, pre) {
  var s = String(no || ''), rest = pre && s.indexOf(pre) === 0 ? s.slice(pre.length) : s;
  var m = rest.match(/(\d+)\D*$/) || s.match(/(\d+)\D*$/);
  return m ? (m[1].replace(/^0+(?=\d)/, '')) : null;
}
function cmpDigits(a, b) { return a.length - b.length || (a < b ? -1 : a > b ? 1 : 0); }
/* next structure number = the highest number of the line + 1, written like it (EPR-01 → EPR-02, GSK-009 → GSK-010).
   The prefix is never glued in front of a number again (that produced EPR-01002, EPR-011003…). */
function nextNo(lid) {
  var l = LINE(lid), pre = l ? (l.prefix || '') : '', best = null, bk = null;
  lineRecs(lid).forEach(function (r) { var k = numPart(r.no, pre); if (k != null && (bk == null || cmpDigits(k, bk) > 0)) { bk = k; best = r.no; } });
  if (best) { var n = nextId(best); if (n) return n; }
  if (!pre) return '1';
  return /\d$/.test(pre) ? pre : pre + '001';
}
/* lines numbered by the old bug: prefix ending with digits glued before each number (EPR-01002, EPR-011003…) */
function gluedLines() {
  return S.lines.filter(function (l) {
    var pre = l.prefix || ''; if (!/\d$/.test(pre)) return false;
    return lineRecs(l.id).filter(function (r) { var s = String(r.no || ''); return s.indexOf(pre) === 0 && s !== pre && /^1*\d{3}$/.test(s.slice(pre.length)); }).length >= 2;
  });
}
function checkGlued() { if (!S.agent.name) return; gluedLines().forEach(function (l) { var pre = l.prefix; renumberLine(l.id, pre); }); }
/* renumber a line in the order the structures were recorded: first number typed by the user, then +1 each */
function renumberLine(lid, auto) {
  var l = LINE(lid); if (!l) return;
  var rs = lineRecs(lid).slice().sort(function (a, b) { return String(a.created).localeCompare(String(b.created)); }); if (!rs.length) return;
  var pre = l.prefix || '', first = auto || prompt('Renumber the ' + rs.length + ' structures of ' + l.name + ' in the order they were recorded.\nFirst structure number:', /\d$/.test(pre) ? pre : pre + '001');
  if (first == null) return; first = first.trim().toUpperCase(); if (!/\d\D*$/.test(first)) { alert('The first number must end with digits, e.g. EPR-01'); return; }
  var nos = [first]; for (var i = 1; i < rs.length; i++) nos.push(nextId(nos[i - 1]));
  var ch = rs.map(function (r, i) { return r.no === nos[i] ? null : r.no + '  →  ' + nos[i]; }).filter(Boolean);
  if (!ch.length) { toast('Numbers already in order'); return; }
  if (!confirm((auto ? 'The structure numbers of line ' + l.name + ' were made wrongly by an older version of the app (' + rs.slice(1, 3).map(function (r) { return r.no; }).join(', ') + '…).\nThe app can correct them now, in the order they were recorded.\n\n' : '') + ch.length + ' structure numbers will change:\n' + ch.slice(0, 8).join('\n') + (ch.length > 8 ? '\n…' : '') + '\n\nThe DGPS point IDs and photos stay linked. Continue?')) return;
  var t = new Date().toISOString();
  rs.forEach(function (r, i) { if (r.no !== nos[i]) { r.no = nos[i]; r.updated = t; } });
  if (!D.id && D.lineId === lid) D.no = nextNo(lid);
  $('#lineModal').classList.add('hidden'); persist(); renderAll(); syncSoon(); toast(ch.length + ' structures renumbered');
}
function recLabel(r) { var l = LINE(r.lineId); return (r.no || '?') + (l ? ' · ' + l.name : ''); }
function noKey(r) { var k = numPart(r.no, (LINE(r.lineId) || {}).prefix || ''); return k == null ? Infinity : parseFloat(k); }
function sortRecs(rs) { return rs.slice().sort(function (a, b) { return noKey(a) - noKey(b) || String(a.no).localeCompare(String(b.no)) || String(a.created).localeCompare(String(b.created)); }); }
/* assembly is not asked in the field: taken from the support description or the category; strain = office, from the DGPS angles */
function asmOf(r) {
  if (r.assembly) return r.assembly;
  var d = descOf(r).toUpperCase();
  if (r.cat === 'TAP' || r.cat === 'TOFF') return 'T-off str-str 70kN';
  if (r.cat === 'TERM' || r.cat === 'TFO') return 'Term Str 70kN';
  if (/1-9/.test(d)) return '1°-9°dev 10kN';
  if (/INLINE/.test(d)) return 'Inline str 70kN';
  if (r.cat === 'INT') return 'Susp Str 10kN';
  if (r.cat === 'LINK') return 'Inline str 70kN';
  return '';
}

/* ===================================================================== GPS (same rules as WK LV As-Built) */
var GPS = {maxAcc: 25, minSamples: 15, target: 3, maxTime: 6e4, skipFirst: 2}, ACC_GOOD = 5, ACC_OK = 10;
var live = null, lastSat = null, cap = null, watchId = null;
function isSat(c) { return c.altitude != null && !isNaN(c.altitude); }
function grade(a) { return a == null ? null : a <= ACC_GOOD ? 'good' : a <= ACC_OK ? 'fair' : 'poor'; }
function gradeColor(g) { return g === 'good' ? '#059669' : g === 'fair' ? '#d97706' : g === 'poor' ? '#dc2626' : '#94a3b8'; }
var actx = null;
function unlockAudio() { try { if (!actx) { var C = window.AudioContext || window.webkitAudioContext; if (C) actx = new C(); } if (actx && actx.state === 'suspended') actx.resume(); } catch (e) {} }
function beep(freqs) {
  try {
    if (!actx) return; var t = actx.currentTime;
    freqs.forEach(function (f, i) { var o = actx.createOscillator(), g = actx.createGain(), t0 = t + i * 0.18; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.4, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.15); o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + 0.17); });
  } catch (e) {}
}
/* the surveyor holds the DGPS pole: tell him by sound and vibration when the phone position is ready */
function capFeedback(g) { try { if (navigator.vibrate) navigator.vibrate(g === 'poor' ? [400] : [70, 50, 70]); } catch (e) {} beep(g === 'poor' ? [330] : g === 'fair' ? [660, 660] : [880, 1175]); }
function setChip(cls, big, lbl, src, srcCls) { $('#gpsChip').className = 'gpschip ' + (cls || ''); $('#gpsBig').textContent = big; $('#gpsLbl').textContent = lbl; $('#gpsLbl').classList.toggle('hidden', cls === 'good'); var s = $('#gpsSrc'); s.textContent = src; s.className = 'src ' + (srcCls || ''); }
function startWatch() {
  if (watchId !== null) return;
  if (!window.isSecureContext) { setChip('poor', '—', 'GPS needs https — open the app from its https link', '—'); return; }
  if (!navigator.geolocation) { setChip('poor', '—', 'This browser has no GPS — use Chrome', '—'); return; }
  setChip('wait', '…', 'Starting GPS…', 'GPS');
  watchId = navigator.geolocation.watchPosition(onFix, function (e) {
    if (e && e.code === 1) setChip('poor', 'OFF', 'Location blocked — Chrome ⋮ › Settings › Site settings › Location', '—');
    else setChip('wait', '…', 'Searching satellites… go outside, open sky', 'GPS');
  }, {enableHighAccuracy: true, maximumAge: 0, timeout: 30000});
}
function onFix(p) {
  if (cap) capFix(p);
  var c = p.coords, sat = isSat(c);
  if (sat) lastSat = {coords: c, t: Date.now()};
  var o = (!sat && lastSat && Date.now() - lastSat.t < 8000) ? lastSat.coords : c, s2 = isSat(o);
  live = {lat: o.latitude, lon: o.longitude, acc: o.accuracy || 99, sat: s2, t: Date.now()};
  var g = grade(o.accuracy);
  setChip(s2 ? g : 'poor', '±' + fmtAcc(o.accuracy) + ' m', s2 ? (g === 'good' ? 'Satellite fix · good' : g === 'fair' ? 'Satellite fix · fair — wait or move to open sky' : 'Satellite fix · weak') : 'Network position only — not usable, wait for satellites', s2 ? '🛰 SAT' : '📶 NET', s2 ? 'sat' : 'net');
  updateYou();
}
function startCapture() {
  unlockAudio(); startWatch(); if (cap) return;
  cap = {t0: Date.now(), seen: 0, fixes: [], rejNet: 0, rejAcc: 0, rejJump: 0, timer: null};
  $('#capBtn').textContent = '⏳ Capturing…'; $('#capBtn').disabled = true; $('#useBtn').classList.remove('hidden');
  cap.timer = setInterval(function () { if (!cap) return; renderCap(); if (Date.now() - cap.t0 > GPS.maxTime) finishCapture(); }, 500);
  renderCap();
}
function capFix(p) {
  var c = p.coords; cap.seen++;
  if (p.timestamp < cap.t0 - 1000 || cap.seen <= GPS.skipFirst) return;
  if (!isSat(c)) { cap.rejNet++; return; }
  if (c.accuracy > GPS.maxAcc) { cap.rejAcc++; return; }
  var est = estimate(cap.fixes);
  if (est && cap.fixes.length >= 4 && hav(est.lat, est.lng, c.latitude, c.longitude) > Math.max(3 * c.accuracy, 3 * est.prec, 8)) { cap.rejJump++; return; }
  cap.fixes.push({lat: c.latitude, lng: c.longitude, acc: Math.max(c.accuracy, 1)});
  var e2 = estimate(cap.fixes);
  if (cap.fixes.length >= GPS.minSamples && e2.prec <= GPS.target) finishCapture();
}
function estimate(f) {
  if (!f.length) return null;
  var w = 0, la = 0, lo = 0;
  f.forEach(function (x) { var k = 1 / (x.acc * x.acc); w += k; la += k * x.lat; lo += k * x.lng; });
  var lat = la / w, lng = lo / w, i = Math.sqrt(f.reduce(function (s, x) { return s + x.acc * x.acc; }, 0) / f.length) / Math.sqrt(Math.max(1, f.length / 5)), s = 0;
  if (f.length >= 3) s = Math.sqrt(f.reduce(function (a, x) { return a + Math.pow(hav(lat, lng, x.lat, x.lng), 2); }, 0) / (f.length - 1));
  return {lat: lat, lng: lng, prec: Math.max(i, s, 1), n: f.length};
}
function setRing(prec, pct, sub) { var r = $('#ring'); r.style.setProperty('--c', prec == null ? '#94a3b8' : gradeColor(grade(prec))); r.style.setProperty('--p', pct); $('#ringVal').textContent = prec == null ? '—' : '±' + fmtAcc(prec); $('#ringSub').textContent = sub; }
function renderCap() {
  if (!cap) return;
  var e = estimate(cap.fixes), t = Math.round((Date.now() - cap.t0) / 1000);
  $('#capState').textContent = e ? 'Averaging satellite fixes…' : 'Waiting for satellite fixes…';
  $('#capMeta').textContent = (e ? e.n : 0) + ' fixes · ' + t + ' s' + (cap.rejNet ? ' · ' + cap.rejNet + ' network ignored' : '') + (cap.rejJump ? ' · ' + cap.rejJump + ' jumps removed' : '');
  setRing(e ? e.prec : null, e ? Math.min(100, Math.round(50 * Math.min(e.n / GPS.minSamples, 1) + 50 * Math.min(GPS.target / e.prec, 1))) : Math.min(15, 2 * t), e ? 'est. · ' + e.n + ' fixes' : 'searching');
  if (e) { var g = toGrid(e.lat, e.lng); $('#capXY').textContent = 'E ' + g.x.toFixed(2) + '  ·  N ' + g.y.toFixed(2); }
  renderPointMode();
}
function finishCapture() {
  if (!cap) return;
  clearInterval(cap.timer); var e = estimate(cap.fixes), c = cap; cap = null;
  $('#capBtn').disabled = false; $('#useBtn').classList.add('hidden');
  if (!e) { renderPos(); capFeedback('poor'); toast(c.rejNet ? 'Only network positions received — go outside, open sky, and retry' : 'No satellite fix — move to open sky and retry'); return; }
  var g = toGrid(e.lat, e.lng);
  D.pos = {lat: e.lat, lon: e.lng, x: +g.x.toFixed(3), y: +g.y.toFixed(3), acc: +e.prec.toFixed(1), n: e.n, time: new Date().toISOString()};
  draftChanged(); renderPos(); drawDraft(); capFeedback(grade(e.prec));
  toast('Position captured · ±' + e.prec.toFixed(1) + ' m · ' + e.n + ' satellite fixes');
}
function renderPos() {
  $('#capBtn').textContent = D.pos ? '🛰 Re-capture position' : '🛰 Capture position';
  $('#capBtn').disabled = !!cap; $('#useBtn').classList.toggle('hidden', !cap);
  if (!D.pos) { setRing(null, 0, 'not captured'); $('#capState').textContent = 'No position yet'; $('#capXY').textContent = 'E —  ·  N —'; $('#capMeta').textContent = ''; }
  else {
    var g = grade(D.pos.acc); setRing(D.pos.acc, 100, D.pos.n + ' fixes');
    $('#capState').textContent = g === 'good' ? 'Position captured · good' : g === 'fair' ? 'Position captured · fair' : 'Position captured · weak — re-capture in open sky';
    $('#capXY').textContent = 'E ' + D.pos.x.toFixed(2) + '  ·  N ' + D.pos.y.toFixed(2);
    $('#capMeta').textContent = 'Satellite average, TM Rwanda · ' + stampTime(D.pos.time).slice(11);
  }
  $('#posreq').textContent = D.pos ? '±' + fmtAcc(D.pos.acc) + ' m' : 'required'; $('#posreq').className = D.pos ? 'ok' : 'req';
  renderCapWarn(); renderPointMode();
}
/* after the type step the point card folds into one line: structure · DGPS ID · position · type */
var pcOpen = false;
function renderPointMode() {
  var pc = $('#pointcard'); if (!pc) return;
  pc.classList.toggle('compact', curStep !== 'photo' && !pcOpen && !!D.no);
  var gp = cap ? '<span class="gp" style="color:var(--fair)">GPS ' + cap.fixes.length + '…</span>' : D.pos ? '<span class="gp" style="color:' + gradeColor(grade(D.pos.acc)) + '">✓ ±' + fmtAcc(D.pos.acc) + ' m</span>' : '<span class="gp" style="color:var(--poor)">⚠ no position</span>';
  $('#pcMini').innerHTML = (D.photos[0] ? '<img class="pcth" alt="">' : '') + '<span class="no">' + esc(D.no || '—') + '</span><span class="dg">' + esc(D.dgps || 'no ID') + '</span>' + gp + (D.cat && CAT[D.cat] ? '<span class="ct">' + esc(CAT[D.cat].t) + '</span>' : '');
  var th = $('#pcMini .pcth'); if (th) photoURL(D.photos[0].id).then(function (u) { if (u) th.src = u; });
}

/* ===================================================================== draft */
function blankDraft() {
  return {id: null, lineId: S.curLine, no: '', paint: '', dgps: '', pos: null, cat: '', desc: '', descOther: '', status: '', material: '', height: '', cls: '', otherH: '', otherCls: '', poles: 0,
    crossarm: '', insul: '', voltage: '', trfName: '', kva: '', kvaOther: '', fabs: false, dofT: false, saT: false, fuseA: '', earthOhm: '', tfoSerial: '', tfoBrand: '',
    abs: false, dofL: false, absf: false, recl: false, lbs: false, sax: false, earthSteel: false, earthWire: false,
    stayN: 0, strut: 0, flying: 0, foundation: '', obs: [], remarks: '', photos: [], created: null};
}
var D = blankDraft();
/* only the foundation type is kept to the next structure: support, pole and head must be chosen at each pole */
var CARRY_KEYS = ['foundation'];
function draftChanged() { S.draft = D; persistSoon(); updateReq(); }

/* support description → material / height / class / poles */
function parseDesc(desc) {
  var d = String(desc || '').toUpperCase().replace(/\s+/g, ''), o = {};
  if (!d) return o;
  if (/EXISTING-TAP/.test(d)) { o.cat = 'TAP'; o.status = 'Existing'; return o; }
  var m = d.match(/([SC])(\d{3,4})/);
  if (m) { o.cls = m[1] + m[2]; o.material = m[1] === 'C' ? 'Concrete' : (+m[2] >= 800 ? 'Steel' : 'Wood'); }
  var pm = d.match(/[_-](\d)P/); o.poles = pm ? +pm[1] : 1;
  var hs = d.match(/(^|[^0-9])(1[0-4])(?=[^0-9]|$)/g); if (hs) o.height = hs[hs.length - 1].replace(/[^0-9]/g, '');
  if (/TFO/.test(d)) o.cat = 'TFO'; else if (/T-?OFF/.test(d)) o.cat = 'TOFF'; else if (/INLINE|STRAIN|XARM/.test(d)) o.cat = 'STR'; else if (/1-9|INT|SUSP/.test(d)) o.cat = 'INT';
  o.status = 'New';
  return o;
}
function poleClass(r) { return r.material === 'Other' ? (r.otherCls || '') : (r.cls || ''); }
function poleHeight(r) { return r.material === 'Other' ? (r.otherH || '') : (r.height || ''); }
function descOf(r) { return r.desc === '__other' ? (r.descOther || '') : (r.desc || ''); }

/* ===================================================================== line & structure UI */
function fillLineSel() {
  var sel = $('#lineSel');
  sel.innerHTML = S.lines.length ? S.lines.map(function (l) { return '<option value="' + l.id + '">' + esc(l.name) + ' (' + lineRecs(l.id).length + ')</option>'; }).join('') : '<option value="">— create a line first —</option>';
  if (D.lineId && LINE(D.lineId)) sel.value = D.lineId; else if (S.lines.length) { D.lineId = S.lines[S.lines.length - 1].id; S.curLine = D.lineId; sel.value = D.lineId; }
}
function renderStructHead() {
  fillLineSel();
  $('#f_no').value = D.no || ''; $('#f_dgps').value = D.dgps || '';
  var ok = D.lineId && D.no; $('#selreq').textContent = ok ? '✓' : 'required'; $('#selreq').className = ok ? 'ok' : 'req';
}
function renderCapWarn() {
  var w = [];
  if (D.dgps && S.records.some(function (r) { return r.dgps === D.dgps && r.id !== D.id; })) w.push(['bad', 'DGPS point ID ' + D.dgps + ' is already used on another structure.']);
  if (D.no && S.records.some(function (r) { return r.lineId === D.lineId && r.no === D.no && r.id !== D.id; })) w.push(['bad', 'Structure number ' + D.no + ' already exists on this line.']);
  if (D.pos) S.records.forEach(function (r) { if (r.id !== D.id && r.pos && hav(r.pos.lat, r.pos.lon, D.pos.lat, D.pos.lon) < 3) w.push(['warnlvl', 'This position is within 3 m of structure ' + recLabel(r) + ' — same pole recorded twice?']); });
  var rd = remoteDup(D);
  if (rd.no) w.push(['bad', 'Structure ' + D.no + ' is already recorded on this line by ' + (rd.no[3] || 'another surveyor') + ' (other phone). Check the number.']);
  if (rd.dg) w.push(['warnlvl', 'DGPS point ID ' + D.dgps + ' is already used by ' + (rd.dg[3] || 'another surveyor') + ' on structure ' + rd.dg[1] + ' (other phone).']);
  $('#capwarn').innerHTML = w.map(function (x) { return '<div class="flag ' + x[0] + '" style="margin:10px 0 0">' + esc(x[1]) + '</div>'; }).join('');
}

/* ===================================================================== form */
function segHTML(name, opts, val) {
  return '<div class="opts seg" data-seg="' + name + '">' + opts.map(function (o) { var v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : o; return '<button type="button" class="opt" data-v="' + esc(v) + '" aria-pressed="' + (String(val) === String(v)) + '">' + esc(t) + '</button>'; }).join('') + '</div>';
}
function optsHTML(name, opts, val) {
  return '<div class="opts" data-seg="' + name + '">' + opts.map(function (o) { var v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : o; return '<button type="button" class="opt" data-v="' + esc(v) + '" aria-pressed="' + (String(val) === String(v)) + '">' + esc(t) + '</button>'; }).join('') + '</div>';
}
function tglHTML(name, label) { return '<button type="button" class="tgl" data-tgl="' + name + '" aria-pressed="' + !!D[name] + '">' + esc(label) + '</button>'; }
function stepHTML(name, label, max) { return '<div class="field"><span class="lab">' + esc(label) + '</span><div class="stepper" data-step="' + name + '" data-max="' + max + '"><button type="button" data-d="-1">−</button><b>' + (D[name] || 0) + '</b><button type="button" data-d="1">+</button></div></div>'; }
function inputHTML(id, key, label, attrs) { return '<div class="field"><label for="' + id + '">' + label + '</label><input id="' + id + '" data-in="' + key + '" value="' + esc(D[key]) + '" ' + (attrs || '') + '></div>'; }
function catSVG(c) { return '<svg viewBox="0 0 24 24"><path d="' + c.ic + '" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }

function renderForm() {
  var h = '', st = curStep;
  var si = STEPS.findIndex(function (s) { return s[0] === st; });
  $('#steps').innerHTML = STEPS.map(function (s, i) { return '<button type="button" class="seg7 ' + segCls(s[0]) + '" data-step-tab="' + s[0] + '" aria-label="Step ' + (i + 1) + ': ' + esc(s[1]) + '"' + (s[0] === st ? ' aria-current="step"' : '') + '></button>'; }).join('');
  $('#stepTitle').textContent = (si + 1) + ' · ' + STEP_T[st]; $('#stepHint').textContent = si < STEPS.length - 1 ? 'next: ' + STEPS[si + 1][1] : '';
  if (st === 'type') {
    h += '<div class="cats">' + TYPE_ORDER.map(function (k) { var c = CAT[k]; return '<button type="button" class="cat' + (k === 'TAP' ? ' wide' : '') + '" data-cat="' + c.k + '" style="--c:' + c.c + '" aria-pressed="' + (D.cat === c.k) + '">' + catSVG(c) + '<span><b>' + esc(c.t) + '</b><small>' + esc(c.s) + '</small></span></button>'; }).join('') + '</div>';
    h += '<p class="note" style="margin:8px 0 0">Choose what you see on the pole. The angle is not needed: the office computes it from the DGPS points.</p>';
  } else if (st === 'support') {
    var list = catalogFor(D.cat), all = showAllDesc || !D.cat || list.length === S.project.catalog.length;
    if (all) list = S.project.catalog;
    h += '<div class="note" style="margin:0 0 8px">As in the BOQ / design file' + (D.cat && !all ? ' · <b>' + esc(CAT[D.cat].t) + '</b> only' : '') + '</div>';
    h += '<div class="catlist" data-seg="desc">' + list.map(function (d) { return '<button type="button" class="opt" data-v="' + esc(d) + '" aria-pressed="' + (D.desc === d) + '">' + esc(d) + (D.desc === d ? '<small>' + esc(descSummary(d)) + '</small>' : '') + '</button>'; }).join('') +
      '<button type="button" class="opt" data-v="__other" aria-pressed="' + (D.desc === '__other') + '">Other — type the description</button></div>';
    if (D.cat && catalogFor(D.cat).length < S.project.catalog.length) h += '<button type="button" class="linkbtn" id="toggleAllDesc">' + (all ? 'Show only ' + esc(CAT[D.cat].t) + ' descriptions' : 'Show all ' + S.project.catalog.length + ' descriptions') + '</button>';
    if (D.desc === '__other') h += '<div class="field" style="margin-top:8px"><label for="f_dother">Description as built</label><input id="f_dother" data-in="descOther" value="' + esc(D.descOther) + '" placeholder="e.g. S190_2p_Strain_12"></div>';
  } else if (st === 'pole') {
    if (descOf(D) && D.material) h += '<div class="sumline">From <b>' + esc(descOf(D)) + '</b>: ' + esc([D.status, D.material, poleHeight(D) && poleHeight(D) + ' m', poleClass(D), D.poles && (D.poles === 2 ? 'H-pole' : '1 pole')].filter(Boolean).join(' · ')) + ' — change only what is different.</div>';
    h += '<div class="field"><span class="lab">Status</span>' + segHTML('status', [['New', 'New pole'], ['Existing', 'Existing pole']], D.status) + '</div>';
    h += '<div class="field"><span class="lab">Material</span>' + segHTML('material', MATERIALS, D.material) + '</div>';
    if (D.material && D.material !== 'Other') {
      h += '<div class="field"><span class="lab">Height (m)</span>' + segHTML('height', HEIGHTS[D.material], D.height) + '</div>';
      h += '<div class="grid2"><div class="field"><span class="lab">Class</span>' + segHTML('cls', CLASSES[D.material], D.cls) + '</div>';
      h += '<div class="field"><span class="lab">Poles</span>' + segHTML('poles', [[1, '1'], [2, 'H (2)']], D.poles) + '</div></div>';
    } else if (D.material === 'Other') {
      h += '<div class="grid2">' + inputHTML('f_oh', 'otherH', 'Height (m)', 'inputmode="decimal"') + inputHTML('f_oc', 'otherCls', 'Class / type', 'placeholder="e.g. S100, unknown"') + '</div>';
      h += '<div class="field"><span class="lab">Poles</span>' + segHTML('poles', [[1, '1'], [2, 'H (2)']], D.poles) + '</div>';
    }
    h += '<div class="field"><span class="lab">Foundation</span>' + segHTML('foundation', [['SBF', 'Stone backfill'], ['CF', 'Concrete'], ['NA', 'None / NA']], D.foundation) + '</div>';
  } else if (st === 'head') {
    h += '<div class="field"><span class="lab">Cross-arm</span>' + optsHTML('crossarm', CROSSARM, D.crossarm) + '</div>';
    h += '<div class="field"><span class="lab">Insulators</span>' + optsHTML('insul', INSUL, D.insul) + '</div>';
    if (['TFO', 'LINK', 'TAP', 'TOFF'].indexOf(D.cat) >= 0) {
      h += '<div class="fsec">Equipment</div>';
      if (D.cat === 'TFO') {
        h += '<div class="field"><span class="lab">Rating (kVA)</span>' + optsHTML('kva', KVA.concat(['Other']), D.kva) + '</div>';
        if (D.kva === 'Other') h += inputHTML('f_kvao', 'kvaOther', 'Rating (kVA)', 'inputmode="numeric"');
        h += '<div class="tgls">' + tglHTML('fabs', 'FABS') + tglHTML('dofT', 'DOF') + tglHTML('saT', 'Surge arresters') + '</div>';
        h += '<div style="margin-top:10px">' + inputHTML('f_trf', 'trfName', 'Transformer name', 'placeholder="e.g. TRF Gisoko"') + '</div>';
        h += '<details class="sub"><summary>Nameplate, fuse, earth resistance</summary><div class="grid2" style="margin-top:8px">' + inputHTML('f_tser', 'tfoSerial', 'Serial number') + inputHTML('f_tbr', 'tfoBrand', 'Make') + inputHTML('f_fuse', 'fuseA', 'MV fuse (A)', 'inputmode="decimal"') + inputHTML('f_ohm', 'earthOhm', 'Earth (Ω)', 'inputmode="decimal"') + '</div></details>';
      } else if (D.cat === 'LINK') {
        h += '<div class="tgls">' + tglHTML('abs', 'ABS') + tglHTML('dofL', 'DOF set of 3') + tglHTML('absf', 'ABS + fuses') + tglHTML('recl', 'Auto-recloser') + tglHTML('lbs', 'Load break switch') + tglHTML('sax', 'SA on cross-arm') + '</div>';
      } else {
        h += '<div class="tgls">' + tglHTML('dofL', 'DOF set of 3') + tglHTML('abs', 'ABS') + '</div>';
      }
    }
  } else if (st === 'stays') {
    h += '<div class="field"><span class="lab">Normal stays</span>' + optsHTML('stayN', [0, 1, 2, 3, 4], D.stayN).replace('class="opts"', 'class="opts chips5"') + '</div>';
    h += '<div class="grid2"><div class="field"><span class="lab">Strut pole</span>' + optsHTML('strut', [0, 1, 2], D.strut).replace('class="opts"', 'class="opts chips5"') + '</div>';
    h += '<div class="field"><span class="lab">Flying stays</span>' + optsHTML('flying', [0, 1, 2], D.flying).replace('class="opts"', 'class="opts chips5"') + '</div></div>';
    h += '<div class="fsec">Earthing</div><div class="tgls">' + tglHTML('earthWire', 'Earth ground wire') + tglHTML('earthSteel', 'Earth on steel pole') + '</div>';
    h += '<div class="checklist">' + [['photo', D.photos.length ? 'Photo' : 'No photo'], ['type', D.cat && CAT[D.cat] ? CAT[D.cat].t : 'Type'], ['support', descOf(D) || 'Support'], ['pole', poleSum()], ['head', headSum()]].map(function (x) { var ok = stepState(x[0]) === 'ok'; return '<button type="button" class="ckitem' + (ok ? '' : ' no') + '" data-step-go="' + x[0] + '">' + (ok ? '✓ ' : '○ ') + esc(x[1]) + '</button>'; }).join('') +
      '<button type="button" class="linkbtn" data-step-go="more" style="padding:0;text-align:left">+ Remark / observation</button></div>';
  } else if (st === 'photo') {
    h += '<div id="photobox"></div>';
    h += '<p class="note" style="margin:10px 0 0">First thing at the pole: one photo of the whole structure (pole, head and stays in the frame). The GPS starts at the same time.</p>';
  } else if (st === 'more') {
    h += inputHTML('f_paint', 'paint', 'Number painted on the pole <em>if any</em>', 'autocapitalize="characters"');
    h += '<div class="field"><span class="lab">Observations</span><div class="opts" data-multi="obs">' + OBS.map(function (o) { return '<button type="button" class="opt" data-v="' + esc(o) + '" aria-pressed="' + (D.obs.indexOf(o) >= 0) + '">' + esc(o) + '</button>'; }).join('') + '</div></div>';
    h += '<div class="field"><label for="f_rem">Remarks</label><textarea id="f_rem" data-in="remarks" rows="2" placeholder="Anything the office must know">' + esc(D.remarks) + '</textarea></div>';
    h += '<div class="descbox"><small>Support description</small><span id="gdesc">' + esc(descOf(D) || '—') + '</span></div>';
  }
  $('#form').innerHTML = h;
  $('#formcard').style.setProperty('--fc', D.cat ? CAT[D.cat].c : 'var(--ink)');
  var i = STEPS.findIndex(function (s) { return s[0] === st; });
  $('#stepPrev').disabled = i === 0;
  var saveStep = st === 'stays' || st === 'more';
  $('#stepNext').innerHTML = saveStep ? (D.id ? 'Update ' + esc(D.no) : 'Save' + (nextId(D.no) ? ' · next ' + esc(nextId(D.no)) : '')) + ' ' + IC_OK : 'Next · ' + esc(STEPS[i + 1][1]) + ' ' + IC_NEXT;
  $('#stepNext').classList.toggle('save', saveStep);
  renderPointMode();
  if (st === 'photo') renderPhoto();
  wireForm(); updateReq();
}
var STEPS = [['photo', 'Photo'], ['type', 'Type'], ['support', 'Support'], ['pole', 'Pole'], ['head', 'Head'], ['stays', 'Stays'], ['more', 'More']];
var curStep = 'photo', showAllDesc = false;
var STEP_T = {photo: 'Photo of the structure', type: 'What do you see?', support: 'Support (BOQ)', pole: 'Pole', head: 'Head & equipment', stays: 'Stays & earthing', more: 'Remarks'};
var TYPE_ORDER = ['INT', 'STR', 'TOFF', 'TERM', 'TFO', 'LINK', 'TAP'];
var IC_NEXT = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"></path></svg>';
var IC_OK = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l4 4 10-10"></path></svg>';
function segCls(k) { if (k === curStep) return 'cur'; var o = stepState(k); return o === 'ok' ? 'ok' : o === 'miss' && D._seen && D._seen[k] ? 'miss' : ''; }
function descSummary(d) { var z = parseDesc(d); return [z.material, z.height && z.height + ' m', z.cls, z.poles === 2 ? 'H-pole' : z.poles && '1 pole', z.status].filter(Boolean).join(' · '); }
function poleSum() { return D.status === 'Existing' ? 'Existing pole' : [D.material, poleHeight(D) && poleHeight(D) + ' m', D.poles === 2 ? 'H-pole' : ''].filter(Boolean).join(' · ') || 'Pole'; }
function headSum() { return [D.insul, D.cat === 'TFO' && D.kva && (D.kva === 'Other' ? D.kvaOther : D.kva) + ' kVA'].filter(Boolean).join(' · ') || 'Head'; }
function staySum() { return D.stayN ? D.stayN + ' stay' + (D.stayN > 1 ? 's' : '') : D._seen && D._seen.stays ? 'No stay' : 'Stays'; }
function catalogFor(cat) {
  var re = {TAP: /EXISTING|TAP/i, INT: /INT|SUSP|1-9/i, STR: /STRAIN|INLINE|XARM|STR\b/i,
    TOFF: /T-?OFF/i, TERM: /STRAIN|STR\b|TERM/i, TFO: /TFO/i, LINK: /STRAIN|INLINE|STR\b/i}[cat];
  if (!re) return S.project.catalog;
  var l = S.project.catalog.filter(function (d) { return re.test(d) && !(cat !== 'TFO' && /TFO/i.test(d)) && !(cat !== 'TOFF' && cat !== 'TAP' && /T-?OFF/i.test(d)) && !(cat !== 'TAP' && /EXISTING/i.test(d)) && !(cat === 'STR' && /1-9|SUSP|_INT|INT[-_]/i.test(d)); });
  return l.length ? l : S.project.catalog;
}
function stepState(k) {
  var D_ = D; D_._seen = D_._seen || {};
  if (k === 'type') return D.cat ? 'ok' : 'miss';
  if (k === 'support') return descOf(D) ? 'ok' : 'miss';
  if (k === 'pole') { if (!D.status) return 'miss'; if (D.status === 'Existing') return 'ok'; var okp = D.material && (D.material === 'Other' ? D.otherH : D.height && D.cls) && D.poles && D.foundation; return okp ? 'ok' : 'miss'; }
  if (k === 'head') { if (D.cat === 'TFO' && !(D.kva && (D.kva !== 'Other' || D.kvaOther))) return 'miss'; return D_._seen.head || D.crossarm || D.insul ? 'ok' : ''; }
  if (k === 'stays') return D_._seen.stays || D.stayN || D.strut || D.flying || D.earthWire || D.earthSteel ? 'ok' : '';
  if (k === 'photo') return D.photos.length ? 'ok' : 'miss';
  return D_._seen.more ? 'ok' : '';
}
function goStep(k) { D._seen = D._seen || {}; D._seen[curStep] = true; curStep = k; pcOpen = false; renderForm(); window.scrollTo(0, 0); }
function nextStep(skipDone) {
  var i = STEPS.findIndex(function (s) { return s[0] === curStep; });
  for (var j = i + 1; j < STEPS.length; j++) { if (!skipDone || stepState(STEPS[j][0]) !== 'ok') return goStep(STEPS[j][0]); }
  if (skipDone) return goStep('photo');
}
function setCat(k) {
  D.cat = k;
  if (k === 'TAP' && !D.status) D.status = 'Existing';
  if (['TFO', 'LINK', 'TAP', 'TOFF'].indexOf(k) >= 0) D.voltage = D.voltage || lineVoltage(D.lineId);
  if (D.desc && D.desc !== '__other' && catalogFor(k).indexOf(D.desc) < 0 && catalogFor(k).length < S.project.catalog.length) D.desc = '';
}
function wireForm() {
  var f = $('#form');
  each('[data-step-tab]', function (b) { b.onclick = function () { goStep(b.dataset.stepTab); }; }, $('#steps'));
  each('.cat', function (b) { b.onclick = function () { setCat(b.dataset.cat); showAllDesc = false; if (!D.pos && !cap) startCapture(); draftChanged(); goStep('support'); }; }, f);
  each('[data-step-go]', function (b) { b.onclick = function () { goStep(b.dataset.stepGo); }; }, f);
  var tad = $('#toggleAllDesc'); if (tad) tad.onclick = function () { showAllDesc = !showAllDesc; renderForm(); };
  each('[data-seg]', function (g) {
    var name = g.dataset.seg;
    each('.opt', function (b) {
      b.onclick = function () {
        var v = b.dataset.v; if (name === 'poles' || name === 'stayN' || name === 'strut' || name === 'flying') v = +v;
        D[name] = v;
        if (name === 'material') { D.height = ''; D.cls = ''; if (CLASSES[v] && CLASSES[v].length === 1) D.cls = CLASSES[v][0]; if (HEIGHTS[v] && HEIGHTS[v].indexOf('12') >= 0 && !D.height) D.height = '12'; }
        draftChanged();
        if (name === 'desc' && v !== '__other') {
          var z = parseDesc(v);
          ['status', 'material', 'height', 'cls', 'poles'].forEach(function (k) { if (z[k] != null) D[k] = z[k]; });
          if (z.cat && !D.cat) setCat(z.cat);
          D._seen = D._seen || {}; D._seen.support = true;
          if (!D.pos && !cap) startCapture();
          draftChanged(); toast(v + ': ' + [z.material, z.height && z.height + ' m', z.cls, z.poles === 2 ? 'H-pole' : z.poles && '1 pole'].filter(Boolean).join(' · '));
          return nextStep(true);
        }
        renderForm();
      };
    }, g);
  }, f);
  each('[data-tgl]', function (b) { b.onclick = function () { D[b.dataset.tgl] = !D[b.dataset.tgl]; b.setAttribute('aria-pressed', D[b.dataset.tgl]); draftChanged(); refreshDesc(); refreshSteps(); }; }, f);
  each('[data-multi] .opt', function (b) { b.onclick = function () { var v = b.dataset.v, i = D.obs.indexOf(v); if (i >= 0) D.obs.splice(i, 1); else D.obs.push(v); b.setAttribute('aria-pressed', i < 0); draftChanged(); }; }, f);
  each('[data-in]', function (e) { e.oninput = function () { D[e.dataset.in] = e.dataset.in === 'paint' ? e.value.trim().toUpperCase() : e.value; draftChanged(); refreshDesc(); }; }, f);
}
function refreshSteps() { each('[data-step-tab]', function (b) { b.className = 'seg7 ' + segCls(b.dataset.stepTab); }, $('#steps')); }
function refreshDesc() { var a = $('#gdesc'); if (a) a.textContent = descOf(D) || '—'; }
function missing(r) {
  var m = [];
  if (!r.lineId) m.push('line'); if (!r.no) m.push('structure number');
  if (!r.dgps) m.push('DGPS point ID'); if (!r.pos) m.push('phone position');
  if (!r.cat) m.push('category'); if (!descOf(r)) m.push('support description');
  if (!r.status) m.push('pole status');
  if (r.status === 'New') {
    if (!r.material) m.push('pole material');
    else if (r.material === 'Other') { if (!r.otherH) m.push('pole height'); }
    else { if (!r.height) m.push('pole height'); if (!r.cls) m.push('pole class'); }
    if (!r.poles) m.push('number of poles');
    if (!r.foundation) m.push('foundation');
  }
  if (r.cat === 'TFO' && !(r.kva && (r.kva !== 'Other' || r.kvaOther))) m.push('transformer kVA');
  if (!r.photos.length) m.push('photo');
  return m;
}
function updateReq() { var m = missing(D), e = $('#formreq'); e.textContent = m.length ? m.length + ' missing' : '✓ complete'; e.className = m.length ? 'req' : 'ok'; if ($('#steps').children.length) refreshSteps(); }

/* ===================================================================== photos */
var urlCache = {};
function renderPhoto() {
  var box = $('#photobox'), p = D.photos[0];
  $('#phreq').textContent = p ? '1 photo' : 'photo required'; $('#phreq').className = p ? 'ok' : 'req';
  if (!box) return;
  box.innerHTML = p ? '<figure class="onephoto"><img id="onephotoImg" alt="Structure photo"></figure><div class="btn-row" style="margin-top:8px"><button type="button" class="act" id="phTake">📷 Retake</button><button type="button" class="act ghost" id="phDel" style="flex:0 0 auto;width:auto;padding:0 14px">Remove</button></div>'
    : '<button type="button" class="photobig" id="phTake"><span>📷</span><b>Take the photo</b><small>whole structure</small></button>';
  if (p) photoURL(p.id).then(function (u) { var im = $('#onephotoImg'); if (u && im) im.src = u; });
  $('#phTake').onclick = function () { var i = $('#photoIn'); i.value = ''; i.click(); };
  var del = $('#phDel'); if (del) del.onclick = function () { if (!confirm('Remove this photo?')) return; dropDraftPhotos(); draftChanged(); renderPhoto(); refreshSteps(); };
  refreshSteps();
}
function dropDraftPhotos() { D.photos.forEach(function (q) { if (!isPhotoInSaved(q.id)) photoDel(q.id); }); D.photos = []; }
function trashDrive(p) { if (p && p.driveId && S.sync && S.sync.trash.indexOf(p.driveId) < 0) S.sync.trash.push(p.driveId); }
function isPhotoInSaved(id) { return S.records.some(function (r) { return r.photos.some(function (p) { return p.id === id; }); }); }
function photoURL(id) { if (urlCache[id]) return Promise.resolve(urlCache[id]); return photoGet(id).then(function (b) { if (!b) return null; urlCache[id] = URL.createObjectURL(b); return urlCache[id]; }); }
function loadImage(blob) { return new Promise(function (res, rej) { var u = URL.createObjectURL(blob), i = new Image(); i.onload = function () { URL.revokeObjectURL(u); res(i); }; i.onerror = function () { URL.revokeObjectURL(u); rej(new Error('image')); }; i.src = u; }); }
function resizePhoto(file) {
  return loadImage(file).then(function (im) {
    var s = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return new Promise(function (r) { c.toBlob(r, 'image/jpeg', 0.85); });
  });
}
function onPhoto(input) {
  var f = input.files && input.files[0]; if (!f) return;
  resizePhoto(f).then(function (b) {
    if (!b) throw new Error('photo'); var id = 'ph_' + uid();
    return photoPut(id, b).then(function () {
      var had = D.photos.length; dropDraftPhotos(); D.photos = [{id: id, kind: 'general', time: new Date().toISOString(), stamped: false}]; draftChanged(); renderPhoto(); toast(had ? 'Photo replaced' : 'Photo added');
      if (!D.pos && !cap) startCapture();
      if (curStep === 'photo' && !had && !D.cat) setTimeout(function () { if (curStep === 'photo') goStep('type'); }, 700);
    });
  }).catch(function () { toast('Could not read the photo'); });
}

/* ===================================================================== save / edit / delete */
function saveStructure() {
  if (!D.lineId || !LINE(D.lineId)) { toast('Create or choose the line first'); return; }
  if (cap) { if (cap.fixes.length >= 5) finishCapture(); else if (confirm('The GPS position is still being measured (' + cap.fixes.length + ' fixes). Wait for the beep?\n\nOK = wait   ·   Cancel = save without phone position')) return; else { clearInterval(cap.timer); cap = null; renderPos(); } }
  if (!D.no) { toast('Give the structure number'); return; }
  if (!D.cat) { toast('Choose the structure category'); return; }
  if (D.dgps && S.records.some(function (r) { return r.dgps === D.dgps && r.id !== D.id; }) && !confirm('DGPS point ID ' + D.dgps + ' is already used on another structure. Save anyway?')) return;
  if (S.records.some(function (r) { return r.lineId === D.lineId && r.no === D.no && r.id !== D.id; }) && !confirm('Structure number ' + D.no + ' already exists on this line. Save anyway?')) return;
  var rdp = remoteDup(D); if (rdp.no && !confirm('Structure ' + D.no + ' is already recorded on this line by ' + (rdp.no[3] || 'another surveyor') + ' on another phone. Save anyway?')) return;
  var m = missing(D);
  if (m.length && !confirm('Missing: ' + m.join(', ') + '.\n\nSave anyway? It will be listed in Check.')) return;
  var now = new Date().toISOString(), rec = clone(D);
  delete rec._seen; rec.agent = S.agent.name; rec.updated = now; rec.voltage = rec.voltage || lineVoltage(rec.lineId);
  var wasEdit = !!rec.id;
  if (!rec.id) { rec.id = 'mv_' + uid(); rec.created = now; S.records.push(rec); }
  else {
    var i = S.records.findIndex(function (r) { return r.id === rec.id; }), old = i >= 0 ? S.records[i] : null;
    if (i >= 0) S.records[i] = rec; else S.records.push(rec);
    if (old) old.photos.forEach(function (p) { if (!isPhotoInSaved(p.id)) { photoDel(p.id); trashDrive(p); } });
  }
  if (rec.dgps) S.lastDgps = rec.dgps;
  S.carry = {}; if ($('#repeatchk').checked) CARRY_KEYS.forEach(function (k) { S.carry[k] = rec[k]; });
  S.curLine = rec.lineId;
  newDraft(true);
  persist(); renderAll(); syncSoon(); window.scrollTo(0, 0);
  toast((wasEdit ? 'Updated ' : 'Saved ') + recLabel(rec) + (wasEdit ? '' : ' · next: ' + D.no));
}
function newDraft(keepCarry) {
  D = blankDraft(); D.lineId = S.curLine;
  if (keepCarry && $('#repeatchk').checked && S.carry) CARRY_KEYS.forEach(function (k) { if (S.carry[k] !== undefined) D[k] = clone(S.carry[k]); });
  D.dgps = nextId(S.lastDgps) || '';
  if (D.lineId) D.no = nextNo(D.lineId);
  $('#btn_cancel').classList.add('hidden');
  curStep = 'photo'; showAllDesc = false; pcOpen = false;
  draftChanged();
}
function editRecord(id) {
  var r = REC(id); if (!r) return;
  D = clone(r); S.curLine = D.lineId; curStep = 'photo'; D._seen = {stays: true, more: true};
  $('#btn_cancel').classList.remove('hidden'); pcOpen = false;
  draftChanged(); showTab('capture'); renderCaptureAll(); toast('Editing ' + recLabel(r));
}
function cancelEdit() { newDraft(true); renderCaptureAll(); toast('Edit cancelled'); }
function deleteRecord(id) {
  var r = REC(id); if (!r) return;
  if (!confirm('Delete structure ' + recLabel(r) + ' (DGPS ' + (r.dgps || '—') + ') and its photo?')) return;
  S.records = S.records.filter(function (x) { return x.id !== id; });
  r.photos.forEach(function (p) { photoDel(p.id); trashDrive(p); });
  if (S.sync.del.indexOf(id) < 0) S.sync.del.push(id); syncSoon();
  persist(); renderAll(); toast('Deleted');
}

/* ===================================================================== lines (create / edit) */
var lineEditing = null;
function openLineModal(id) {
  lineEditing = id || null; var l = id ? LINE(id) : null;
  $('#lm_title').textContent = l ? 'Edit line' : 'New line';
  $('#lm_name').value = l ? l.name : ''; $('#lm_prefix').value = l ? (l.prefix || '') : ''; $('#lm_v').value = l ? String(l.v) : '30';
  $('#lm_cond').innerHTML = CONDUCTORS.filter(function (c) { return c !== 'Existing'; }).map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('');
  $('#lm_cond').value = l ? (l.cond || '70/12 ACSR') : '70/12 ACSR';
  $('#lm_del').classList.toggle('hidden', !(l && !lineRecs(l.id).length));
  $('#lm_renum').classList.toggle('hidden', !(l && lineRecs(l.id).length));
  $('#lineModal').classList.remove('hidden'); setTimeout(function () { $('#lm_name').focus(); }, 50);
}
function saveLine() {
  var name = $('#lm_name').value.trim(); if (!name) { toast('Give the line a name'); return; }
  if (S.lines.some(function (l) { return l.name.toLowerCase() === name.toLowerCase() && l.id !== lineEditing; })) { toast('A line with this name already exists'); return; }
  var o = {name: name, prefix: $('#lm_prefix').value.trim().toUpperCase(), v: $('#lm_v').value, cond: $('#lm_cond').value};
  if (lineEditing) Object.assign(LINE(lineEditing), o);
  else { o.id = 'ln_' + uid(); o.created = new Date().toISOString(); S.lines.push(o); S.curLine = o.id; if (!D.id) { D.lineId = o.id; D.no = nextNo(o.id); } }
  $('#lineModal').classList.add('hidden'); persist(); renderAll(); toast(lineEditing ? 'Line updated' : 'Line created: ' + name);
}
function deleteLine() {
  var l = LINE(lineEditing); if (!l || lineRecs(l.id).length) return;
  if (!confirm('Delete line ' + l.name + '?')) return;
  S.lines = S.lines.filter(function (x) { return x.id !== l.id; }); if (S.curLine === l.id) S.curLine = S.lines.length ? S.lines[0].id : null; if (D.lineId === l.id) { D.lineId = S.curLine; D.no = D.lineId ? nextNo(D.lineId) : ''; }
  $('#lineModal').classList.add('hidden'); persist(); renderAll();
}
function changeLine(lid) {
  if (D.lineId === lid) return;
  D.lineId = lid; S.curLine = lid;
  if (!D.id) D.no = nextNo(lid);
  draftChanged(); renderStructHead(); renderProgress(); fitLine();
}

/* ===================================================================== map */
var LMap = null, recLayer = null, youMk = null, draftMk = null, followMe = false;
var SAT_URL = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/';
function initMap() {
  if (LMap || !window.L) return;
  LMap = L.map('map', {attributionControl: false, preferCanvas: true, maxZoom: 21, zoomSnap: 0.5});
  var Sat = L.TileLayer.extend({
    createTile: function (c, done) {
      var img = document.createElement('img'); img.alt = ''; var k = c.z + '/' + c.x + '/' + c.y, self = this;
      tileGet(k).then(function (b) {
        if (b) { var u = URL.createObjectURL(b); img.onload = function () { URL.revokeObjectURL(u); done(null, img); }; img.onerror = function () { done(new Error('tile'), img); }; img.src = u; }
        else { img.onload = function () { done(null, img); }; img.onerror = function (e) { done(e, img); }; img.src = self.getTileUrl(c); }
      });
      return img;
    }
  });
  new Sat(SAT_URL + '{z}/{y}/{x}', {maxNativeZoom: 18, maxZoom: 21}).addTo(LMap);
  recLayer = L.layerGroup().addTo(LMap);
  var lastPerm = null; LMap.on('zoomend', function () { var pm = LMap.getZoom() >= 16; if (pm !== lastPerm) { lastPerm = pm; drawRecords(); } });
  LMap.on('dragstart', function () { followMe = false; $('#mapMe').setAttribute('aria-pressed', 'false'); });
  drawRecords(); updateYou(); fitLine();
}
function drawRecords() {
  if (!LMap) return; recLayer.clearLayers();
  S.records.forEach(function (r) {
    if (!r.pos) return;
    var m = L.circleMarker([r.pos.lat, r.pos.lon], {radius: r.cat === 'TFO' ? 8 : 6, color: '#0f172a', weight: 1.4, fillColor: r.cat && CAT[r.cat] ? CAT[r.cat].c : '#94a3b8', fillOpacity: 1});
    m.bindTooltip(String(r.no), {permanent: LMap.getZoom() >= 16, direction: 'right', className: 'ptlbl', offset: [6, 0]});
    m.bindPopup(function () {
      var div = document.createElement('div');
      div.innerHTML = '<b>' + esc(recLabel(r)) + '</b><br>' + esc(catT(r)) + ' · ' + esc(descOf(r)) + '<br>DGPS ' + esc(r.dgps || '—') +
        '<div style="display:flex;gap:6px;margin-top:8px"><button data-a="edit" style="border:0;background:#0369a1;color:#fff;border-radius:8px;padding:7px 10px;font-weight:700">Edit</button></div>';
      div.querySelector('[data-a=edit]').onclick = function () { LMap.closePopup(); editRecord(r.id); };
      return div;
    });
    m.addTo(recLayer);
  });
  drawDraft();
}
function drawDraft() {
  if (!LMap) return; if (draftMk) { LMap.removeLayer(draftMk); draftMk = null; }
  if (D.pos) draftMk = L.circleMarker([D.pos.lat, D.pos.lon], {radius: 11, color: '#0ea5e9', weight: 3, fill: false, interactive: false}).addTo(LMap);
}
function updateYou() {
  if (!LMap || !live) return;
  if (!youMk) youMk = L.marker([live.lat, live.lon], {icon: L.divIcon({className: '', html: '<div class="youdot"></div>', iconSize: [20, 20], iconAnchor: [10, 10]}), interactive: false, zIndexOffset: 1000}).addTo(LMap);
  else youMk.setLatLng([live.lat, live.lon]);
  if (followMe) LMap.panTo([live.lat, live.lon]);
  if (!LMap._wkCentred && !S.records.length) { LMap._wkCentred = true; LMap.setView([live.lat, live.lon], 16); }
}
function fitLine() {
  if (!LMap) return;
  var rs = (D.lineId ? lineRecs(D.lineId) : S.records).filter(function (r) { return r.pos; });
  if (!rs.length) rs = S.records.filter(function (r) { return r.pos; });
  if (rs.length) LMap.fitBounds(L.latLngBounds(rs.map(function (r) { return [r.pos.lat, r.pos.lon]; })).pad(0.2), {maxZoom: 18});
  else if (live) LMap.setView([live.lat, live.lon], 16);
  else LMap.setView([-1.95, 30.06], 9);
}
function lon2tile(lon, z) { return Math.floor((lon + 180) / 360 * Math.pow(2, z)); }
function lat2tile(lat, z) { var r = lat * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * Math.pow(2, z)); }
function saveViewOffline() {
  if (!LMap) return; if (!navigator.onLine) { toast('No internet — connect to Wi-Fi or mobile data first'); return; }
  var b = LMap.getBounds(), z0 = Math.max(10, Math.floor(LMap.getZoom()) - 3), list = [];
  for (var z = z0; z <= 18; z++) {
    var x0 = lon2tile(b.getWest(), z), x1 = lon2tile(b.getEast(), z), y0 = lat2tile(b.getNorth(), z), y1 = lat2tile(b.getSouth(), z);
    for (var x = x0; x <= x1; x++) for (var y = y0; y <= y1; y++) list.push(z + '/' + x + '/' + y);
  }
  if (list.length > 4000) { toast('Area too large (' + list.length + ' tiles) — zoom in and save in parts'); return; }
  if (!confirm('Save ' + list.length + ' satellite tiles of this view (about ' + Math.max(1, Math.round(list.length * 18 / 1024)) + ' MB)?')) return;
  var done = 0, fail = 0, idx = 0, note = $('#mapnote');
  function worker() {
    if (idx >= list.length) return Promise.resolve();
    var k = list[idx++], a = k.split('/');
    return tileGet(k).then(function (have) {
      if (have) return null;
      return fetch(SAT_URL + a[0] + '/' + a[2] + '/' + a[1]).then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(function (bl) { return tilePut(k, bl); });
    }).then(function () { done++; }, function () { fail++; }).then(function () { note.textContent = 'Saving offline map… ' + (done + fail) + ' / ' + list.length; return worker(); });
  }
  Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]).then(function () {
    note.textContent = 'Offline map saved: ' + done + ' tiles' + (fail ? ' (' + fail + ' failed — retry with better network)' : '') + '.'; renderStorage();
  });
}
function toggleFs() {
  var c = $('#mapcard'), on = !c.classList.contains('fs'); c.classList.toggle('fs', on); document.body.classList.toggle('fsmap', on);
  $('#mapFs').textContent = on ? '✕ Close' : '⛶ Full screen'; setTimeout(function () { if (LMap) LMap.invalidateSize(); }, 150);
}
function renderLegend() { $('#legend').innerHTML = CATS.filter(function (c) { return true; }).map(function (c) { return '<span><i style="background:' + c.c + '"></i>' + esc(c.t.replace(' on existing line', '')) + '</span>'; }).join('') + '<span><i style="background:#2563eb"></i>you</span>'; }

/* ===================================================================== records, project, checks */
function renderList() {
  var sel = $('#r_line'), cur = sel.value;
  sel.innerHTML = '<option value="">All lines (' + S.records.length + ')</option>' + S.lines.map(function (l) { return '<option value="' + l.id + '">' + esc(l.name) + ' (' + lineRecs(l.id).length + ')</option>'; }).join('');
  if (Array.prototype.some.call(sel.options, function (o) { return o.value === cur; })) sel.value = cur;
  var q = $('#r_search').value.trim().toLowerCase(), f = sel.value, issues = qaIssues(), html = '';
  S.lines.filter(function (l) { return !f || l.id === f; }).forEach(function (l) {
    var rs = sortRecs(lineRecs(l.id)).filter(function (r) { return !q || [r.no, r.paint, r.dgps, descOf(r), r.remarks, r.trfName].join(' ').toLowerCase().indexOf(q) >= 0; });
    if (!rs.length) return;
    html += '<h2>' + esc(l.name) + ' · ' + lineRecs(l.id).length + ' structures</h2>';
    html += rs.map(function (r) {
      var iss = issues.byRec[r.id] || [], c = r.cat && CAT[r.cat] ? CAT[r.cat].c : '#94a3b8';
      return '<div class="rec" style="--c:' + c + '"><img class="thumb" data-ph="' + (r.photos[0] ? r.photos[0].id : '') + '" alt=""><div class="body">' +
        '<div class="tag">' + esc(catT(r) || 'No category') + '</div>' +
        '<div class="id">' + esc(r.no) + ' · DGPS ' + esc(r.dgps || '—') + '</div>' +
        '<div class="meta">' + esc(descOf(r) || '—') + (r.pos ? '<br>E ' + r.pos.x.toFixed(2) + ' N ' + r.pos.y.toFixed(2) + ' ±' + fmtAcc(r.pos.acc) + ' m' : '') + ' · ' + (r.photos.length ? '📷' : 'no photo') + '</div>' +
        iss.map(function (x) { return '<div class="flag ' + (x[0] === 'fix' ? 'bad' : 'warnlvl') + '" style="margin:6px 0 0;padding:5px 8px">' + esc(x[1]) + '</div>'; }).join('') +
        '<div class="tools"><button data-ed="' + r.id + '">Edit</button><button class="del" data-del="' + r.id + '">Delete</button></div></div></div>';
    }).join('');
  });
  if (S.listView === 'table') html = stakeTableHTML(f, q);
  $('#reclist').innerHTML = html || '<div class="card note">No structure recorded yet.</div>';
  each('[data-lv]', function (b) { b.setAttribute('aria-pressed', (S.listView || 'list') === b.dataset.lv); });
  each('tr[data-ed]', function (t) { t.onclick = function () { editRecord(t.dataset.ed); }; }, $('#reclist'));
  each('img[data-ph]', function (im) { if (im.dataset.ph) photoURL(im.dataset.ph).then(function (u) { if (u) im.src = u; }); }, $('#reclist'));
  each('[data-ed]', function (b) { b.onclick = function () { editRecord(b.dataset.ed); }; }, $('#reclist'));
  each('[data-del]', function (b) { b.onclick = function () { deleteRecord(b.dataset.del); }; }, $('#reclist'));
}
/* the staking table on the phone: one row per structure, the main columns of the Excel file */
function stakeTableHTML(f, q) {
  var out = '';
  S.lines.filter(function (l) { return !f || l.id === f; }).forEach(function (l) {
    var rs = sortRecs(lineRecs(l.id)).filter(function (r) { return !q || [r.no, r.paint, r.dgps, descOf(r), r.remarks, r.trfName].join(' ').toLowerCase().indexOf(q) >= 0; });
    if (!rs.length) return;
    var tot = {poles: 0, stays: 0, strut: 0, fly: 0, tfo: 0, kva: 0};
    var body = rs.map(function (r, i) {
      var qq = qtyRow(r), kva = qq['TFO 15kV-Size (kVA)'] || qq['TFO 30kV-Size (kVA)'] || '';
      if (r.status === 'New') tot.poles += r.poles || 0; tot.stays += r.stayN || 0; tot.strut += r.strut || 0; tot.fly += r.flying || 0; if (r.cat === 'TFO') { tot.tfo++; tot.kva += +kva || 0; }
      return '<tr data-ed="' + r.id + '" class="c-' + esc(r.cat || '') + '"><td>' + (i + 1) + '</td><td class="b">' + esc(r.no) + '</td><td>' + esc(r.dgps || '—') + '</td><td class="l">' + esc(descOf(r) || '—') + '</td><td>' + esc(catT(r)) + '</td>' +
        '<td>' + esc(poleHeight(r)) + '</td><td>' + esc(poleClass(r)) + '</td><td>' + (r.poles || '') + '</td><td class="l">' + esc(asmOf(r) || (r.cat === 'STR' ? 'DGPS angle' : '')) + '</td>' +
        '<td>' + (r.stayN || '') + '</td><td>' + (r.strut || '') + '</td><td>' + (r.flying || '') + '</td><td>' + (r.earthWire || r.earthSteel ? '✓' : '') + '</td><td>' + esc(kva) + '</td><td>' + esc(r.foundation || '') + '</td><td>' + (r.photos.length ? '📷' : '<b style="color:var(--poor)">—</b>') + '</td></tr>';
    }).join('');
    out += '<h2>' + esc(l.name) + ' · ' + rs.length + ' structures</h2><div class="stbl"><table><thead><tr><th>N°</th><th>Structure</th><th>DGPS</th><th>Description</th><th>Type</th><th>H (m)</th><th>Class</th><th>Poles</th><th>Assembly</th><th>Stays</th><th>Strut</th><th>Flying</th><th>Earth</th><th>kVA</th><th>Found.</th><th>Photo</th></tr></thead><tbody>' + body +
      '</tbody><tfoot><tr><td></td><td class="b">TOTAL</td><td></td><td class="l">' + tot.poles + ' new poles</td><td>' + (tot.tfo ? tot.tfo + ' TFO' : '') + '</td><td></td><td></td><td>' + tot.poles + '</td><td></td><td>' + tot.stays + '</td><td>' + tot.strut + '</td><td>' + tot.fly + '</td><td></td><td>' + (tot.kva || '') + '</td><td></td><td></td></tr></tfoot></table></div>';
  });
  return out;
}
function renderProject() {
  $('#p_name').value = S.project.name || ''; $('#p_dist').value = S.project.district || ''; $('#p_client').value = S.project.client || ''; $('#p_contr').value = S.project.contractor || '';
  $('#p_catalog').value = S.project.catalog.join('\n');
  $('#catinfo').textContent = S.project.catalog.length + ' support descriptions.';
  $('#linesList').innerHTML = S.lines.length ? S.lines.map(function (l) {
    var n = lineRecs(l.id).length;
    return '<div class="lnrow' + (l.id === D.lineId ? ' cur' : '') + '"><div class="nm"><b>' + esc(l.name) + '</b><span class="note">' + l.v + ' kV · ' + esc(l.cond || '') + (l.prefix ? ' · prefix ' + esc(l.prefix) : '') + ' · ' + n + ' structures</span></div><button data-use="' + l.id + '">Use</button><button data-edl="' + l.id + '">Edit</button></div>';
  }).join('') : '<div class="note">No line yet. Create the first line of this project.</div>';
  each('[data-use]', function (b) { b.onclick = function () { if (D.id) { toast('Finish or cancel the edit first'); return; } changeLine(b.dataset.use); showTab('capture'); }; }, $('#linesList'));
  each('[data-edl]', function (b) { b.onclick = function () { openLineModal(b.dataset.edl); }; }, $('#linesList'));
}
function saveProjectFields() {
  S.project.name = $('#p_name').value.trim(); S.project.district = $('#p_dist').value.trim(); S.project.client = $('#p_client').value.trim(); S.project.contractor = $('#p_contr').value.trim();
  var cat = $('#p_catalog').value.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean), seen = {};
  S.project.catalog = cat.filter(function (c) { if (seen[c]) return false; seen[c] = 1; return true; });
  $('#catinfo').textContent = S.project.catalog.length + ' support descriptions.';
  persist(); renderProgress();
}
function importCatalog(input) {
  var f = input.files && input.files[0]; if (!f) return; input.value = '';
  f.text().then(function (t) {
    var items = [];
    t.split(/\r?\n/).forEach(function (line) {
      var cells = line.split(/[;,\t]/).map(function (c) { return c.replace(/^"|"$/g, '').trim(); }).filter(Boolean);
      cells.forEach(function (c) { if (/^[SC]\s?\d{3,4}|EXISTING|TAP/i.test(c) && c.length < 60) items.push(c); });
    });
    if (!items.length) { toast('No support description found in this file'); return; }
    var seen = {}; S.project.catalog.concat(items).forEach(function (c) { seen[c] = 1; });
    var before = S.project.catalog.length; S.project.catalog = Object.keys(seen);
    persist(); renderProject(); toast((S.project.catalog.length - before) + ' description(s) added');
  });
}
function qaIssues() {
  var by = {}, all = [], dg = {}, nos = {};
  S.records.forEach(function (r) { if (r.dgps) (dg[r.dgps] = dg[r.dgps] || []).push(r); var k = r.lineId + '|' + r.no; (nos[k] = nos[k] || []).push(r); });
  S.records.forEach(function (r) {
    var a = [];
    missing(r).forEach(function (m) { a.push(['fix', 'Missing ' + m]); });
    if (r.dgps && dg[r.dgps].length > 1) a.push(['fix', 'DGPS ID ' + r.dgps + ' used ' + dg[r.dgps].length + ' times']);
    if (nos[r.lineId + '|' + r.no].length > 1) a.push(['fix', 'Structure number ' + r.no + ' used ' + nos[r.lineId + '|' + r.no].length + ' times on the line']);
    if (r.pos && r.pos.acc > ACC_OK) a.push(['chk', 'Weak phone position ±' + fmtAcc(r.pos.acc) + ' m']);
    var rd = remoteDup(r); if (rd.no) a.push(['fix', 'Same structure number recorded on another phone']); if (rd.dg) a.push(['chk', 'Same DGPS point ID used on another phone']);
    if (a.length) { by[r.id] = a; a.forEach(function (x) { all.push([x[0], x[1], r]); }); }
  });
  return {byRec: by, all: all};
}
function renderCheck() {
  var q = qaIssues(), fix = q.all.filter(function (x) { return x[0] === 'fix'; }), chk = q.all.filter(function (x) { return x[0] === 'chk'; }), h = '';
  if (!S.records.length) h = '<div class="note">Nothing recorded yet.</div>';
  else if (!q.all.length) h = '<div class="flag">✓ All ' + S.records.length + ' structures are complete.</div>';
  function key(m) { return m.replace(/ \d+ times.*| ±.*| [\d.]+ m$|ID \S+ used|number \S+ used/, function (x) { return /used/.test(x) ? x.replace(/ \S+ used/, ' used') : ''; }); }
  function grp(arr, title, col, cls) {
    if (!arr.length) return ''; var byMsg = {};
    arr.forEach(function (x) { var k = key(x[1]); (byMsg[k] = byMsg[k] || []).push(x[2]); });
    return '<div class="qagrp"><h3><span class="qadot" style="background:' + col + '"></span>' + title + ' (' + arr.length + ')</h3>' + Object.keys(byMsg).map(function (m) { return '<div class="note" style="margin:6px 0 4px;font-weight:700">' + esc(m) + '</div>' + byMsg[m].map(function (r) { return '<button class="qachip ' + cls + '" data-ed="' + r.id + '">' + esc(recLabel(r)) + ' · ' + esc(r.dgps || '—') + '</button>'; }).join(''); }).join('') + '</div>';
  }
  h += grp(fix, 'To fix', 'var(--poor)', 'fix') + grp(chk, 'To check', 'var(--fair)', 'chk');
  $('#qacard').innerHTML = h;
  each('[data-ed]', function (b) { b.onclick = function () { editRecord(b.dataset.ed); }; }, $('#qacard'));
  $('#n_chk').textContent = fix.length; $('#n_chk').style.background = fix.length ? 'var(--poor)' : ''; $('#n_chk').style.display = fix.length ? '' : 'none';
}

/* ===================================================================== export */
var CRC = (function () { var t = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u) { var c = 0xFFFFFFFF; for (var i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function zipStore(files, mime) {
  var enc = new TextEncoder(), parts = [], cen = [], off = 0, d = new Date();
  var dt = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dd = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  files.forEach(function (f) {
    var nm = enc.encode(f.name), crc = crc32(f.data), sz = f.data.length, h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(10, dt, true); h.setUint16(12, dd, true);
    h.setUint32(14, crc, true); h.setUint32(18, sz, true); h.setUint32(22, sz, true); h.setUint16(26, nm.length, true); h.setUint16(28, 0, true);
    parts.push(h.buffer, nm, f.data);
    var c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true); c.setUint16(12, dt, true); c.setUint16(14, dd, true);
    c.setUint32(16, crc, true); c.setUint32(20, sz, true); c.setUint32(24, sz, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
    cen.push(c.buffer, nm); off += 30 + nm.length + sz;
  });
  var cs = cen.reduce(function (a, b) { return a + (b.byteLength !== undefined ? b.byteLength : b.length); }, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
  return new Blob(parts.concat(cen, [e.buffer]), {type: mime || 'application/zip'});
}
function unzip(buf) {
  var dv = new DataView(buf), u8 = new Uint8Array(buf), dec = new TextDecoder(), i = buf.byteLength - 22;
  while (i >= 0 && dv.getUint32(i, true) !== 0x06054b50) i--;
  if (i < 0) return Promise.reject(new Error('Not a ZIP file'));
  var n = dv.getUint16(i + 10, true), p = dv.getUint32(i + 16, true), out = [];
  for (var k = 0; k < n; k++) {
    var method = dv.getUint16(p + 10, true), csz = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
    var name = dec.decode(u8.subarray(p + 46, p + 46 + nl)), ds = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true);
    out.push({name: name, method: method, data: u8.subarray(ds, ds + csz)}); p += 46 + nl + xl + cl;
  }
  return Promise.all(out.map(function (f) {
    if (f.method === 0) return Promise.resolve({name: f.name, blob: new Blob([f.data])});
    if (f.method === 8 && window.DecompressionStream) return new Response(new Blob([f.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob().then(function (b) { return {name: f.name, blob: b}; });
    return Promise.resolve({name: f.name, blob: null});
  }));
}
function csvCell(v) { v = v == null ? '' : String(v); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
function download(blob, name) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 5000); }
function allRecords() { var out = []; S.lines.forEach(function (l) { out = out.concat(sortRecs(lineRecs(l.id))); }); S.records.forEach(function (r) { if (out.indexOf(r) < 0) out.push(r); }); return out; }
function scopeRecords() {
  var sc = $('#exScope').value, keep = {};
  S.records.forEach(function (r) { if (sc === 'all' || (sc === 'new' && (!r.exportedAt || r.exportedAt < r.updated)) || (sc === 'line' && r.lineId === D.lineId)) keep[r.id] = 1; });
  var out = [];
  S.lines.forEach(function (l) { sortRecs(lineRecs(l.id)).forEach(function (r) { if (keep[r.id]) out.push(r); }); });
  S.records.forEach(function (r) { if (keep[r.id] && out.indexOf(r) < 0) out.push(r); });
  return out;
}
var QTY = ['TFO Qty', 'TFO 15kV-Size (kVA)', 'TFO 30kV-Size (kVA)', 'LINK STR'].concat(STAKE_POLES, ['Other pole', 'Susp Str 10kN', '1°-9°dev 10kN', 'Inline str 70kN', '10-60° dev 70kN', '60-90° dev 70kN', 'Term Str 70kN', 'T-off str-str 70kN', 'H-Poles', '1P +Xarm', 'FABS', '15kV DOF', '30kV DOF', '15kV SA', '30kV SA', 'ABS', '15kV DOF (set of 3)_LINK', '30kV DOF (set of 3)_LINK', '15kV ABS+FUSES', '30kV ABS+FUSES', '15kV AUTO RECL', '30kV AUTO RECL', '15kV LOAD BRK', '30kV LOAD BRK', '15kV SA Mounted on Xarm_Link', '30 kV SA Mounted on Xarm_Link', 'Earth Steel pole', 'Earth grd wire', 'Norm stays', 'Strut pole (3%)', 'Flying (1%)', 'Foundation']);
function qtyRow(r) {
  var q = {}, v = String(r.voltage || lineVoltage(r.lineId)), vk = v === '15' ? '15' : '30', isNew = r.status === 'New';
  if (r.cat === 'TFO') { q['TFO Qty'] = 1; q['TFO ' + vk + 'kV-Size (kVA)'] = r.kva === 'Other' ? r.kvaOther : r.kva; if (r.fabs) q.FABS = 1; if (r.dofT) q[vk + 'kV DOF'] = 1; if (r.saT) q[vk + 'kV SA'] = 1; }
  if (r.cat === 'TAP' || r.cat === 'LINK') q['LINK STR'] = 1;
  if (isNew) {
    var key = (poleHeight(r) + ' ' + poleClass(r)).trim();
    if (r.material !== 'Other' && STAKE_POLES.indexOf(key) >= 0) q[key] = r.poles || 1; else if (key) q['Other pole'] = (r.poles || 1) + ' x ' + (r.material || '') + ' ' + key;
    if (r.poles === 2) q['H-Poles'] = 1; else if (r.poles === 1) q['1P +Xarm'] = 1;
  }
  var asm = asmOf(r); if (asm) q[asm] = 1;
  if (r.abs) q.ABS = 1; if (r.dofL) q[vk + 'kV DOF (set of 3)_LINK'] = 1; if (r.absf) q[vk + 'kV ABS+FUSES'] = 1; if (r.recl) q[vk + 'kV AUTO RECL'] = 1; if (r.lbs) q[vk + 'kV LOAD BRK'] = 1;
  if (r.sax) q[vk === '15' ? '15kV SA Mounted on Xarm_Link' : '30 kV SA Mounted on Xarm_Link'] = 1;
  if (r.earthSteel) q['Earth Steel pole'] = 1; if (r.earthWire) q['Earth grd wire'] = 1;
  if (r.stayN) q['Norm stays'] = r.stayN; if (r.strut) q['Strut pole (3%)'] = r.strut; if (r.flying) q['Flying (1%)'] = r.flying;
  if (r.foundation) q.Foundation = r.foundation;
  return q;
}
function photoName(r, p, i) { var l = LINE(r.lineId); return safe(l ? l.name : 'line') + '_' + safe(r.no) + '_DGPS-' + safe(r.dgps || 'NA') + (r.photos.length > 1 ? '_' + safe(p.kind) + '_' + (i + 1) : '') + '.jpg'; }
function catT(r) { return r.cat && CAT[r.cat] ? CAT[r.cat].t : (r.cat || ''); }
function lineCond(r) { var l = LINE(r.lineId); return (l && l.cond) || r.conductor || ''; }
/* one attribute table: the staking CSV and Google Earth carry exactly the same columns */
function stakeHead() {
  return ['N°', 'Project', 'District', 'Line', 'Structure Number', 'Number painted', 'DGPS point ID',
    'Phone X (TM)', 'Phone Y (TM)', 'Phone accuracy (m)', 'Satellite fixes', 'Phone lat', 'Phone lon', 'Position time',
    'Structure Description', 'Category', 'Pole status', 'Material', 'Height (m)', 'Class', 'Number of poles', 'Assembly (strain: from DGPS angle)', 'Cross-arm', 'Insulators', 'Voltage (kV)'].concat(QTY,
    ['Line conductor', 'Transformer name', 'MV fuse (A)', 'Earth resistance (ohm)', 'TFO serial', 'TFO make', 'Observations', 'Remarks', 'Photos', 'Photo files', 'Surveyor', 'Created', 'Saved at', 'Record ID']);
}
function stakeRow(r, i) {
  var l = LINE(r.lineId), q = qtyRow(r);
  var row = [i + 1, S.project.name, S.project.district, l ? l.name : '', r.no, r.paint, r.dgps,
    r.pos ? r.pos.x.toFixed(3) : '', r.pos ? r.pos.y.toFixed(3) : '', r.pos ? r.pos.acc : '', r.pos ? r.pos.n : '', r.pos ? r.pos.lat.toFixed(8) : '', r.pos ? r.pos.lon.toFixed(8) : '', r.pos ? stampTime(r.pos.time) : '',
    descOf(r), catT(r), r.status, r.material, poleHeight(r), poleClass(r), r.poles || '', asmOf(r), r.crossarm, r.insul, r.voltage];
  QTY.forEach(function (k) { row.push(q[k] != null ? q[k] : ''); });
  row.push(lineCond(r), r.trfName, r.fuseA, r.earthOhm, r.tfoSerial, r.tfoBrand, (r.obs || []).join('; '), r.remarks, r.photos.length, r.photos.map(function (p, j) { return photoName(r, p, j); }).join(' | '), r.agent, r.created ? stampTime(r.created) : '', stampTime(r.updated), r.id);
  return row.map(function (v) { return v == null ? '' : v; });
}
function stakingCSV(rs) {
  var rows = [stakeHead().map(csvCell).join(',')];
  rs.forEach(function (r, i) { rows.push(stakeRow(r, i).map(csvCell).join(',')); });
  return '﻿' + rows.join('\r\n');
}
function stampLines(r, p) {
  var l = LINE(r.lineId), g = r.pos;
  return [(l ? l.name : '') + '  ·  Str. ' + r.no + '  ·  DGPS ' + (r.dgps || '—'),
    (descOf(r) || '') + '  ·  ' + catT(r) + (r.photos.length > 1 ? '  ·  ' + (PK[p.kind] || p.kind) : ''),
    g ? 'E ' + g.x.toFixed(2) + '  N ' + g.y.toFixed(2) + '  (TM Rwanda, phone ±' + fmtAcc(g.acc) + ' m)' : 'No phone position',
    stampTime(p.time) + '  ·  ' + (S.project.name ? S.project.name + '  ·  ' : '') + 'Agent: ' + (r.agent || '')];
}
function stampPhoto(blob, r, p) {
  return loadImage(blob).then(function (im) {
    var c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; var g = c.getContext('2d'); g.drawImage(im, 0, 0);
    var lines = stampLines(r, p), fs = Math.max(14, Math.round(c.width / 42)), lh = Math.round(1.35 * fs), bh = lh * lines.length + fs;
    g.fillStyle = 'rgba(15,23,42,.72)'; g.fillRect(0, c.height - bh, c.width, bh); g.fillStyle = '#fff'; g.font = '600 ' + fs + 'px sans-serif'; g.textBaseline = 'top';
    lines.forEach(function (t, i) { var s = t; while (g.measureText(s).width > c.width - fs && s.length > 6) s = s.slice(0, -2); g.fillText(s === t ? t : s + '…', Math.round(0.6 * fs), c.height - bh + Math.round(0.5 * fs) + i * lh); });
    var tag = r.dgps || 'NO DGPS', tf = Math.round(c.width / 15); g.font = '800 ' + tf + 'px sans-serif'; var tw = g.measureText(tag).width, ph = tf * 1.45, pw = tw + tf * 0.9, x0 = tf * 0.35, y0 = tf * 0.35;
    g.fillStyle = r.dgps ? 'rgba(255,255,255,.93)' : 'rgba(254,202,202,.95)'; g.beginPath(); if (g.roundRect) g.roundRect(x0, y0, pw, ph, tf * 0.3); else g.rect(x0, y0, pw, ph); g.fill();
    g.fillStyle = '#0f172a'; g.textBaseline = 'middle'; g.fillText(tag, x0 + tf * 0.45, y0 + ph / 2);
    return new Promise(function (res) { c.toBlob(res, 'image/jpeg', 0.86); });
  });
}
function photoForExport(r, p) { return photoGet(p.id).then(function (b) { if (!b) return null; return p.stamped ? b : stampPhoto(b, r, p); }); }
function kmlDoc(rs, names, prefix) {
  function kc(hex) { hex = hex.replace('#', ''); return 'ff' + hex.slice(4, 6) + hex.slice(2, 4) + hex.slice(0, 2); }
  var k = '<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>' + esc((S.project.name || 'WK MV As-Built') + ' · ' + S.agent.name + ' · ' + stampTime().slice(0, 16)) + '</name>';
  CATS.forEach(function (c) { k += '<Style id="' + c.k + '"><IconStyle><color>' + kc(c.c) + '</color><scale>0.9</scale><Icon><href>http://maps.google.com/mapfiles/kml/shapes/placemark_circle.png</href></Icon></IconStyle><LabelStyle><scale>0.75</scale></LabelStyle></Style>'; });
  k += '<Style id="X"><IconStyle><scale>0.9</scale><Icon><href>http://maps.google.com/mapfiles/kml/shapes/placemark_circle.png</href></Icon></IconStyle></Style>';
  var head = stakeHead(), idx = {}; rs.forEach(function (r, i) { idx[r.id] = i; });
  k += '<Schema name="wkmv" id="wkmv">' + head.map(function (h, j) { return '<SimpleField type="string" name="f' + j + '"><displayName>' + esc(h) + '</displayName></SimpleField>'; }).join('') + '</Schema>';
  function mark(r) {
    var row = stakeRow(r, idx[r.id]);
    var html = '<table border="1" cellpadding="3" style="border-collapse:collapse;font-family:Arial;font-size:12px">' + head.map(function (h, j) {
      var v = row[j]; if (v === '' || h === 'Photo files') return ''; return '<tr><td><b>' + esc(h) + '</b></td><td>' + esc(v) + '</td></tr>'; }).join('') + '</table>';
    if (!r.pos) html = '<p style="color:#b91c1c;font-weight:bold">No phone position: place it with DGPS point ' + esc(r.dgps || '(no ID)') + '</p>' + html;
    html += r.photos.map(function (p, j) { var n = names[r.id + ':' + j]; return n ? '<br><img src="' + prefix + n + '" width="420">' : ''; }).join('');
    return '<Placemark><name>' + (r.pos ? '' : '⚠ ') + esc(r.no) + ' / ' + esc(r.dgps || 'NA') + '</name><styleUrl>#' + (r.cat && CAT[r.cat] ? r.cat : 'X') + '</styleUrl><description><![CDATA[' + html + ']]></description>' +
      '<ExtendedData><SchemaData schemaUrl="#wkmv">' + row.map(function (v, j) { return '<SimpleData name="f' + j + '">' + esc(v) + '</SimpleData>'; }).join('') + '</SchemaData></ExtendedData>' +
      (r.pos ? '<Point><coordinates>' + r.pos.lon + ',' + r.pos.lat + ',0</coordinates></Point>' : '') + '</Placemark>';
  }
  var done = {};
  S.lines.forEach(function (l) {
    var lr = rs.filter(function (r) { return r.lineId === l.id; }); if (!lr.length) return;
    k += '<Folder><name>' + esc(l.name) + ' (' + lr.length + ')</name><description>' + esc(l.v + ' kV · ' + (l.cond || '')) + '</description>';
    lr.forEach(function (r) { done[r.id] = 1; k += mark(r); });
    k += '</Folder>';
  });
  var orphan = rs.filter(function (r) { return !done[r.id]; });
  if (orphan.length) { k += '<Folder><name>No line (' + orphan.length + ')</name>'; orphan.forEach(function (r) { k += mark(r); }); k += '</Folder>'; }
  return k + '</Document></kml>';
}
function collectPhotos(rs, msg) {
  var out = [], names = {}, rows = ['﻿N°,Line,Structure,DGPS point ID,Photo type,File,Taken at'], total = rs.reduce(function (a, r) { return a + r.photos.length; }, 0), done = 0, chain = Promise.resolve();
  rs.forEach(function (r, i) {
    r.photos.forEach(function (p, j) {
      chain = chain.then(function () { return photoForExport(r, p); }).then(function (b) {
        done++; msg('Preparing photos… ' + done + ' / ' + total); if (!b) return;
        var n = photoName(r, p, j); names[r.id + ':' + j] = n;
        rows.push([i + 1, (LINE(r.lineId) || {}).name, r.no, r.dgps, PK[p.kind] || p.kind, n, stampTime(p.time)].map(csvCell).join(','));
        return b.arrayBuffer().then(function (ab) { out.push({name: n, data: new Uint8Array(ab)}); });
      });
    });
  });
  return chain.then(function () { return {files: out, names: names, csv: rows.join('\r\n')}; });
}
function exportName(ext) { return 'WK_MV_' + safe(S.project.name || 'project') + '_' + safe(S.agent.name) + '_' + fileStamp() + '.' + ext; }
function markExported(rs) { var t = new Date().toISOString(); rs.forEach(function (r) { r.exportedAt = t; }); persist(); renderCounts(); }
function backupObj(rs, names) {
  var lids = {}; rs.forEach(function (r) { lids[r.lineId] = 1; });
  return {app: APP_NAME, build: BUILD, exported: new Date().toISOString(), agent: S.agent, project: S.project, lines: S.lines.filter(function (l) { return lids[l.id]; }), records: rs, photoFiles: names || {}};
}
function exportPackage() {
  var rs = scopeRecords(); if (!rs.length) { toast('Nothing to export'); return; }
  var st = $('#exstat'), enc = new TextEncoder(); st.textContent = 'Preparing…';
  var xl = null;
  buildStakingXLSX(rs, function (m) { st.textContent = m; }).then(function (o) { return o.blob.arrayBuffer(); }).then(function (ab) { xl = new Uint8Array(ab); }).catch(function () {}).then(function () { return collectPhotos(rs, function (m) { st.textContent = m; }); }).then(function (ph) {
    var files = [{name: 'staking.csv', data: enc.encode(stakingCSV(rs))}, {name: 'photos.csv', data: enc.encode(ph.csv)},
      {name: 'Google_Earth.kml', data: enc.encode(kmlDoc(rs, ph.names, 'photos/'))},
      {name: 'backup.wkmv.json', data: enc.encode(JSON.stringify(backupObj(rs, ph.names)))},
      {name: 'README.txt', data: enc.encode('WK MV As-Built package\r\nProject: ' + S.project.name + '\r\nDistrict: ' + S.project.district + '\r\nSurveyor: ' + S.agent.name + '\r\nExported: ' + stampTime() + '\r\nStructures: ' + rs.length + '\r\n\r\nStaking_table.xlsx  the WK standard staking table, one sheet per line, with the photos\r\nstaking.csv       one row per structure, by line and structure number, with the staking-table quantity columns. Strain assemblies (in-line / 10-60 / 60-90) are left for the office: compute the line angle from the DGPS points.\r\nphotos.csv        one row per photo\r\nphotos/           one stamped photo per structure\r\nGoogle_Earth.kml  open after extracting the ZIP (photos load from photos/)\r\nbackup.wkmv.json  restore in the app (Export > Restore)\r\n\r\nPhone coordinates are TM Rwanda (ITRF2005). The DGPS point ID links each structure to the DGPS survey, which gives the final coordinates.\r\n')}];
    if (xl) files.push({name: 'Staking_table.xlsx', data: xl});
    ph.files.forEach(function (f) { files.push({name: 'photos/' + f.name, data: f.data}); });
    download(zipStore(files), exportName('zip')); markExported(rs);
    st.textContent = 'Package exported: ' + rs.length + ' structures, ' + ph.files.length + ' photos. Keep the data on the phone until the supervisor confirms.';
  }).catch(function (e) { st.textContent = 'Export failed: ' + (e && e.message || e) + '. Try one line at a time.'; });
}
function exportKMZ() {
  var rs = allRecords(); if (!rs.length) { toast('Nothing to export'); return; }
  var st = $('#exstat'), enc = new TextEncoder();
  collectPhotos(rs, function (m) { st.textContent = m; }).then(function (ph) {
    var files = [{name: 'doc.kml', data: enc.encode(kmlDoc(rs, ph.names, 'files/'))}];
    ph.files.forEach(function (f) { files.push({name: 'files/' + f.name, data: f.data}); });
    download(zipStore(files, 'application/vnd.google-earth.kmz'), exportName('kmz'));
    st.textContent = 'Google Earth KMZ: all ' + rs.length + ' structures on this phone, ' + ph.files.length + ' photos, every field of the staking table.' + (rs.some(function (r) { return !r.pos; }) ? ' Structures without phone position are listed with ⚠ (no point on the map).' : '');
  }).catch(function (e) { st.textContent = 'Export failed: ' + (e && e.message || e); });
}
function exportCSV() { var rs = scopeRecords(); if (!rs.length) { toast('Nothing to export'); return; } download(new Blob([stakingCSV(rs)], {type: 'text/csv'}), exportName('csv')); $('#exstat').textContent = 'CSV exported: ' + rs.length + ' structures.'; }
function exportSend() { if (!S.records.length) { toast('Nothing to send'); return; } download(new Blob([JSON.stringify(backupObj(S.records.slice()))], {type: 'application/json'}), exportName('wkmv.json')); $('#exstat').textContent = 'Send file created (' + S.records.length + ' structures, no photos). Share it on WhatsApp.'; }
function restoreFile(input) {
  var f = input.files && input.files[0]; if (!f) return; input.value = '';
  var isZip = /\.zip$/i.test(f.name) || f.type === 'application/zip';
  (isZip ? f.arrayBuffer().then(unzip).then(function (entries) {
    var bk = entries.find(function (e) { return /backup\.wkmv\.json$/i.test(e.name); }); if (!bk || !bk.blob) throw new Error('No backup.wkmv.json in this ZIP');
    return bk.blob.text().then(function (t) { return {obj: JSON.parse(t), entries: entries}; });
  }) : f.text().then(function (t) { return {obj: JSON.parse(t), entries: []}; })).then(function (o) {
    var b = o.obj; if (!b || !Array.isArray(b.records)) throw new Error('Not a WK MV file');
    var byName = {}; o.entries.forEach(function (e) { byName[e.name.replace(/^photos\//, '')] = e.blob; });
    (b.lines || []).forEach(function (l) { if (!LINE(l.id)) S.lines.push(l); });
    if (b.project && !S.project.name) S.project = Object.assign(S.project, {name: b.project.name, district: b.project.district, client: b.project.client, contractor: b.project.contractor});
    if (b.project && b.project.catalog) { var seen = {}; S.project.catalog.concat(b.project.catalog).forEach(function (c) { seen[c] = 1; }); S.project.catalog = Object.keys(seen); }
    var added = 0, updated = 0, chain = Promise.resolve();
    b.records.forEach(function (r) {
      migrateRec(r);
      r.photos = (r.photos || []).map(function (p, j) { var n = b.photoFiles && b.photoFiles[r.id + ':' + j], blob = n && byName[n]; if (blob) { chain = chain.then(function () { return photoPut(p.id, blob); }); return Object.assign({}, p, {stamped: true}); } return p; });
      var have = REC(r.id);
      if (!have) { S.records.push(r); added++; } else if ((r.updated || '') > (have.updated || '')) { Object.assign(have, r); updated++; }
    });
    return chain.then(function () { if (!S.curLine && S.lines.length) S.curLine = S.lines[0].id; if (!D.lineId) { D.lineId = S.curLine; D.no = D.lineId ? nextNo(D.lineId) : ''; } persist(); renderAll(); toast('Restored: ' + added + ' new, ' + updated + ' updated'); });
  }).catch(function (e) { alert('Restore failed: ' + (e && e.message || e)); });
}
function renderCounts() {
  var rs = S.records, n = rs.filter(function (r) { return !r.exportedAt || r.exportedAt < r.updated; }).length, ph = rs.reduce(function (a, r) { return a + r.photos.length; }, 0);
  var cats = {}; rs.forEach(function (r) { cats[r.cat || '—'] = (cats[r.cat || '—'] || 0) + 1; });
  $('#counts').innerHTML = '<div class="cnt"><span>Structures recorded</span><b>' + rs.length + '</b></div><div class="cnt"><span>Photos</span><b>' + ph + '</b></div><div class="cnt"><span>Not yet exported to files</span><b style="color:' + (n && !S.sync.url ? 'var(--poor)' : 'var(--ink)') + '">' + n + '</b></div>' +
    '<div class="note" style="margin-top:8px">' + Object.keys(cats).map(function (k) { return (CAT[k] ? CAT[k].t : k === '—' ? 'No category' : k) + ': ' + cats[k]; }).join(' · ') + '</div>';
  renderDrive();
  if (S.sync.url) n = syncPending().length + S.sync.del.length;
  var b = $('#n_send'); b.textContent = n; b.style.display = n ? '' : 'none'; b.style.background = n ? 'var(--poor)' : '';
  renderStorage();
}
function renderStorage() {
  Promise.all([navigator.storage && navigator.storage.estimate ? navigator.storage.estimate().catch(function () { return null; }) : null, tileCount()]).then(function (a) {
    var e = a[0], t = a[1]; $('#storageInfo').textContent = (e ? 'Using ' + Math.round(e.usage / 1048576) + ' MB of ' + Math.round(e.quota / 1048576) + ' MB available. ' : '') + 'Offline map tiles: ' + (t || 0) + '.';
  });
}

/* ===================================================================== Google Drive sync (Apps Script web app, gas/Code.gs.txt) */
var syncing = false, syncErr = '', syncT = null;
function syncPending() { return S.records.filter(function (r) { return !r.syncedAt || r.syncedAt < r.updated || r.photos.some(function (p) { return !p.driveId; }); }); }
function gsPost(o) {
  var body = JSON.stringify(Object.assign({key: S.sync.key, project: S.project.name || 'Project', agent: S.agent.name}, o));
  return fetch(S.sync.url, {method: 'POST', body: body, redirect: 'follow'}).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
    .then(function (t) { var j; try { j = JSON.parse(t); } catch (e) { throw new Error('the link does not answer like the WK sync script (check the /exec link and "Who has access: Anyone")'); } if (!j.ok) throw new Error(j.error || 'error'); return j; });
}
function blobB64(b) { return new Promise(function (res, rej) { var f = new FileReader(); f.onload = function () { res(String(f.result).split(',')[1]); }; f.onerror = rej; f.readAsDataURL(b); }); }
var syncMsg = '';
function setSync(t) { syncMsg = t; var e2 = $('#s_stat'); if (e2) e2.textContent = t; saveBadge(); renderDrive(); }
function renderDrive() {
  var el = $('#drivecard'); if (!el) return;
  if (!S.sync.url) {
    el.innerHTML = '<div class="drivebox"><div><div class="t">Google Drive is not connected</div><div class="s">Open the setup link sent by the supervisor, or paste the link in Menu › Project.</div></div><button class="act" type="button" id="dr_set">Connect Google Drive</button></div>';
    $('#dr_set').onclick = function () { showTab('project'); }; return;
  }
  var pend = syncPending(), n = pend.length + S.sync.del.length, sentPh = 0;
  S.records.forEach(function (r) { r.photos.forEach(function (p) { if (p.driveId) sentPh++; }); });
  var t = syncing ? 'Sending to Google Drive…' : n ? n + ' structure' + (n > 1 ? 's' : '') + ' waiting' : 'Google Drive is up to date';
  var sub = syncing ? syncMsg : n ? (!navigator.onLine ? 'No network. They leave by themselves when it returns.' : syncErr ? 'Last try failed: ' + syncErr : 'They leave by themselves in a few seconds.') : 'Everything recorded on this phone is in the Drive.';
  var recent = S.records.slice().sort(function (a, b) { return String(b.updated).localeCompare(String(a.updated)); }).slice(0, 6);
  el.innerHTML = '<div class="drivebox ' + (n ? 'wait' : 'ok') + '"><div><div class="t">' + esc(t) + '</div><div class="s">' + esc(sub) + '</div></div><button class="mainbtn" id="ex_sync" type="button"' + (syncing ? ' disabled' : '') + '>Sync now</button></div>' +
    '<div class="tiles"><div class="tile"><b>' + (S.records.length - pend.length) + '</b><span>in the Drive</span></div><div class="tile"><b>' + sentPh + '</b><span>photos sent</span></div><div class="tile"><b>' + (S.sync.last ? stampTime(S.sync.last).slice(11, 16) : '—') + '</b><span>last sync</span></div></div>' +
    (recent.length ? '<div class="synclist">' + recent.map(function (r) { var w = pend.indexOf(r) >= 0; return '<div><i style="background:' + (w ? '#F59E0B' : '#16A34A') + '"></i><b>' + esc(r.no) + '</b>' + esc(catT(r)) + ' · ' + (w ? 'waiting' : 'sent' + (r.syncedAt ? ' ' + stampTime(r.syncedAt).slice(11, 16) : '')) + '</div>'; }).join('') + '</div>' : '') +
    '<div class="golinks">' + (S.sync.sheet ? '<a href="' + esc(S.sync.sheet) + '" target="_blank" rel="noopener">Staking sheet</a>' : '') + (S.sync.kml ? '<a href="' + esc(S.sync.kml) + '" target="_blank" rel="noopener">Google Earth file</a>' : '') + (S.sync.folder ? '<a href="' + esc(S.sync.folder) + '" target="_blank" rel="noopener">Drive folder</a>' : '') + '</div>';
  $('#ex_sync').onclick = function () { syncNow(true); };
}
/* structure numbers and DGPS IDs already in the Drive from other phones */
var idxT = 0;
function refreshIndex(force) {
  if (!S.sync.url || !navigator.onLine || syncing || (!force && Date.now() - idxT < 120000)) return Promise.resolve();
  idxT = Date.now();
  return gsPost({a: 'index'}).then(function (r) { if (r.index) { S.sync.remote = {at: new Date().toISOString(), items: r.index}; persistSoon(); renderCapWarn(); } }).catch(function () {});
}
function remoteDup(r) {
  var it = (S.sync && S.sync.remote && S.sync.remote.items) || [], ln = (LINE(r.lineId) || {}).name, out = {no: null, dg: null};
  it.forEach(function (x) { if (!x || x[4] === r.id || REC(x[4])) return; if (!out.no && r.no && x[0] === ln && String(x[1]) === String(r.no)) out.no = x; if (!out.dg && r.dgps && String(x[2]) === String(r.dgps)) out.dg = x; });
  return out;
}
function syncSoon() { if (!S.sync.url || !S.sync.auto) return; clearTimeout(syncT); syncT = setTimeout(function () { syncNow(false); }, 4000); }
function syncNow(manual) {
  if (!S.sync.url) { if (manual) { toast('Set the Google Drive link first (Project tab)'); showTab('project'); } return Promise.resolve(); }
  if (syncing) { if (manual) toast('Sync already running'); return Promise.resolve(); }
  if (!navigator.onLine) { syncErr = 'offline'; setSync('Offline — sync will start when the phone has internet.'); return Promise.resolve(); }
  var pend = syncPending(); if (!pend.length && !S.sync.del.length && !S.sync.trash.length && !manual) return refreshIndex();
  syncing = true; syncErr = ''; setSync('Syncing with Google Drive…');
  var t0 = new Date().toISOString(), nph = 0, totph = pend.reduce(function (a, r) { return a + r.photos.filter(function (p) { return !p.driveId; }).length; }, 0), chain = Promise.resolve();
  pend.forEach(function (r) {
    r.photos.forEach(function (p, j) {
      if (p.driveId) return;
      chain = chain.then(function () { return photoForExport(r, p); }).then(function (b) {
        if (!b) return null;
        return blobB64(b).then(function (d) { return gsPost({a: 'photo', name: photoName(r, p, j), data: d}); }).then(function (res) { p.driveId = res.id; nph++; setSync('Syncing… photo ' + nph + ' / ' + totph); persistSoon(); });
      });
    });
  });
  var sentDel, sentTrash, all;
  return chain.then(function () {
    all = allRecords(); sentDel = S.sync.del.slice(); sentTrash = S.sync.trash.slice();
    var head = stakeHead().concat(['Photo (Google Drive)']);
    var rows = all.map(function (r, i) { return stakeRow(r, i).concat([r.photos.filter(function (p) { return p.driveId; }).map(function (p) { return 'https://drive.google.com/file/d/' + p.driveId + '/view'; }).join(' | ')]); });
    setSync('Syncing… staking table and Google Earth');
    return gsPost({a: 'records', head: head, rows: rows, deleted: sentDel, trash: sentTrash});
  }).then(function (res) {
    S.sync.del = S.sync.del.filter(function (x) { return sentDel.indexOf(x) < 0; }); S.sync.trash = S.sync.trash.filter(function (x) { return sentTrash.indexOf(x) < 0; });
    all.forEach(function (r) { if (r.updated <= t0 && r.photos.every(function (p) { return p.driveId; })) r.syncedAt = t0; });
    S.sync.sheet = res.sheet || S.sync.sheet; S.sync.folder = res.folder || S.sync.folder; S.sync.kml = res.kml || S.sync.kml;
    if (res.index) { S.sync.remote = {at: new Date().toISOString(), items: res.index}; idxT = Date.now(); }
    return gsPost({a: 'backup', json: JSON.stringify(backupObj(S.records.slice()))}).then(function () { return res; });
  }).then(function (res) {
    S.sync.last = new Date().toISOString(); persist();
    setSync('✓ Google Drive up to date · ' + res.rows + ' structures in the sheet · ' + stampTime(S.sync.last).slice(11, 16)); renderSyncLinks();
    if (manual) toast('Google Drive up to date');
  }).catch(function (e) {
    syncErr = (e && e.message) || String(e); persist();
    setSync('⚠ Sync failed: ' + syncErr + ' — the data stays on the phone, it will retry.');
    if (manual) toast('Sync failed: ' + syncErr);
  }).then(function () { syncing = false; saveBadge(); renderCounts(); renderCapWarn(); });
}
function renderCountsSafe() { if (curTab === 'send') renderCounts(); }
function renderSyncLinks() {
  var h = []; if (S.sync.folder) h.push('<a href="' + esc(S.sync.folder) + '" target="_blank" rel="noopener">📁 Drive folder</a>'); if (S.sync.sheet) h.push('<a href="' + esc(S.sync.sheet) + '" target="_blank" rel="noopener">📊 Staking sheet</a>');
  each('.synclinks', function (e) { e.innerHTML = h.join(' · '); });
}
function renderSyncCard() {
  $('#s_url').value = S.sync.url || ''; $('#s_key').value = S.sync.key || ''; $('#s_auto').checked = !!S.sync.auto; renderSyncLinks();
  if (!$('#s_stat').textContent) $('#s_stat').textContent = S.sync.url ? (S.sync.last ? 'Last sync ' + stampTime(S.sync.last) : 'Not synced yet') : 'Not connected.';
}
function saveSyncFields() {
  var u = $('#s_url').value.trim();
  if (u && !/^https:\/\/script\.google(usercontent)?\.com\/.+/.test(u)) { toast('The link must be the Apps Script Web app link (https://script.google.com/…/exec)'); return false; }
  if (u !== S.sync.url) S.records.forEach(function (r) { delete r.syncedAt; r.photos.forEach(function (p) { delete p.driveId; }); });
  S.sync.url = u; S.sync.key = $('#s_key').value.trim(); S.sync.auto = $('#s_auto').checked; persist(); saveBadge(); return true;
}
function testSync() {
  if (!saveSyncFields() || !S.sync.url) { toast('Paste the Web app link first'); return; }
  setSync('Testing the link…');
  gsPost({a: 'ping'}).then(function (r) { S.sync.folder = r.folder; persist(); renderSyncLinks(); setSync('✓ Connected · Drive folder: WK MV As-Built / ' + r.name); syncErr = ''; saveBadge(); })
    .catch(function (e) { setSync('⚠ ' + (e && e.message || e)); });
}
function shareSyncLink() {
  if (!saveSyncFields() || !S.sync.url) { toast('Paste the Web app link first'); return; }
  var link = location.origin + location.pathname + '?gsync=' + encodeURIComponent(S.sync.url) + (S.sync.key ? '&gkey=' + encodeURIComponent(S.sync.key) : '');
  var txt = 'WK MV As-Built — open this link on your phone to connect the app to Google Drive: ' + link;
  if (navigator.share) navigator.share({title: 'WK MV As-Built · Google Drive', text: txt}).catch(function () {});
  else if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { toast('Setup link copied — send it on WhatsApp'); });
  else prompt('Copy this link', link);
}
function copyScript() {
  fetch('gas/Code.gs.txt', {cache: 'no-store'}).then(function (r) { return r.text(); }).then(function (t) {
    if (navigator.clipboard) return navigator.clipboard.writeText(t).then(function () { toast('Script copied — paste it in script.google.com'); });
    window.open('gas/Code.gs.txt', '_blank');
  }).catch(function () { window.open('gas/Code.gs.txt', '_blank'); });
}
function readSyncParams() {
  var q = new URLSearchParams(location.search), u = q.get('gsync'); if (!u) return;
  history.replaceState(null, '', location.pathname);
  if (!/^https:\/\/script\.google(usercontent)?\.com\//.test(u)) return;
  if (S.sync.url === u && S.sync.key === (q.get('gkey') || '')) return;
  if (!confirm('Connect this app to Google Drive?\n' + u)) return;
  if (u !== S.sync.url) S.records.forEach(function (r) { delete r.syncedAt; r.photos.forEach(function (p) { delete p.driveId; }); });
  S.sync.url = u; S.sync.key = q.get('gkey') || ''; S.sync.auto = true; persist(); toast('Connected to Google Drive'); syncSoon();
}

/* ===================================================================== Excel staking table (WK standard format) */
/* Same layout as the approved WK as-built staking table: title row 1, group headers rows 2-4, data from row 5, TOTAL row,
   one sheet per line, photo in column C. Coordinates, station, span and angle stay empty: they come from the DGPS survey.
   The field data that has no place in the standard columns follows after column BN (DGPS point ID first). */
var XL_LINK = ['ABS', '15kV DOF (set of 3)_LINK', '30kV DOF (set of 3)_LINK', '15kV ABS+FUSES', '30kV ABS+FUSES', '15kV AUTO RECL', '30kV AUTO RECL', '15kV LOAD BRK', '30kV LOAD BRK', '15kV SA Mounted on Xarm_Link', '30 kV SA Mounted on Xarm_Link'];
var XL_ASM = ['Susp Str 10kN', '1°-9°dev 10kN', 'Inline str 70kN', '10-60° dev 70kN', '60-90° dev 70kN', 'Term Str 70kN', 'T-off str-str 70kN'];
function xlCols() {
  var c = [], add = function (h, w, o) { c.push(Object.assign({h: h, w: w}, o || {})); };
  add('N°', 5, {v: 'n'}); add('Structure  Number', 20, {v: 'no'}); add('PHOTO', 21, {v: 'photo'}); add('Station     (m)', 10, {f: '0.000'}); add('X  Easting   (m)', 12, {f: '0.000'}); add('Y  Northing   (m)', 13, {f: '0.000'});
  add('Centerline Z  Elevation   (m)', 13, {f: '0.00'}); add('Ahead  Span   (m)', 10, {f: '0.000'}); add('Line  Angle   (deg)', 9, {f: '0.0'}); add('Transverse  Axis  Azimuth (deg)', 10, {f: '0.0'});
  add('Structure  Description', 24, {v: 'desc', al: 'l'}); add('Structure  Comment  2', 30, {al: 'l'}); add('Struct,  Height   (m)', 9, {v: 'above', f: '0.0'}); add('Embedded  Length   (m)', 13, {v: 'embed', f: '0.0'});
  add('Automatic  Structure  Group  Membership', 13); add('Structure  Comment  1', 12, {v: 'c1'});
  [['Qty', 'TFO Qty'], ['15kV-Size', 'TFO 15kV-Size (kVA)'], ['30kV- Size', 'TFO 30kV-Size (kVA)']].forEach(function (x, i) { add(x[0], i ? 13 : 6.5, {g: 'TFO', q: x[1], t: 1}); });
  ['70/12 ACSR', '120/20 ACSR', 'Shield Wire', 'OPGW'].forEach(function (x) { add(x, 13, {g: 'CONDUCTOR SIZE (m line) with length corrected to 1,01% as length of fittings ', cond: x, f: '0.00', t: 1}); });
  add('LINK STR', 13, {g: ' ', q: 'LINK STR', t: 1});
  [['WOODEN POLE', ['12 S140', '12 S190', '12 S255', '14 S255', '14 S325']], ['STEEL POLE', ['12 S800', '14 S800']], ['CONCRETE POLE', ['12 C850', '12 C1000', '12 C1250']]].forEach(function (s) {
    s[1].forEach(function (k) { add(k, 13, {g: s[0], q: k, t: 1}); });
  });
  XL_ASM.forEach(function (k) { add(k, 13, {g: 'ASSEMBLIES', q: k, t: 1}); });
  ['H-Poles', '1P +Xarm'].forEach(function (k) { add(k, 13, {g: 'STRUCTURE TYPE', q: k, t: 1}); });
  ['FABS', '15kV DOF', '30kV DOF', '15kV SA', '30kV SA'].forEach(function (k) { add(k, 13, {g: 'TRANSFO', q: k, t: 1}); });
  XL_LINK.forEach(function (k) { add(k, 13, {g: 'LINK STRUCTURE', q: k, t: 1}); });
  ['Earth Steel pole', 'Earth grd wire'].forEach(function (k) { add(k, 13, {g: 'LINE GRDG', q: k, t: 1}); });
  [['Norm ', 'Norm stays'], ['Strut pole (3%)', 'Strut pole (3%)'], ['Flying (1%)', 'Flying (1%)']].forEach(function (x) { add(x[0], 13, {g: 'STAYS', q: x[1], t: 1}); });
  add('FOUNDATION (SBF:Stone Backfilling, CF:Concrete Foundation)', 13, {v: 'found'}); add('FOUNDATION (SBF:Stone Backfilling, CF:Concrete Foundation)', 12.7);
  add('', 6.5, {v: 'cnt', cnt: 1});
  [['DGPS point ID', 12, 'dgps'], ['Category', 14, 'cat'], ['Pole status', 9, 'status'], ['Material', 10, 'material'], ['Pole length (m)', 8, 'height'], ['Phone X (check only)', 12, 'px'], ['Phone Y (check only)', 12, 'py'],
    ['Phone accuracy (m)', 9, 'acc'], ['Number painted', 10, 'paint'], ['Cross-arm', 12, 'xarm'], ['Insulators', 14, 'insul'], ['Office note', 26, 'note'], ['Observations', 24, 'obs'], ['Remarks', 28, 'rem'], ['Surveyor', 18, 'agent'], ['Saved', 16, 'saved'], ['Record ID', 18, 'id']]
    .forEach(function (x) { add(x[0], x[1], {g: 'FIELD APP DATA (phone)', v: x[2], al: /note|obs|rem/.test(x[2]) ? 'l' : 'c'}); });
  return c;
}
/* embedded length and height above ground, as in the approved tables (wood/steel 12 m: 1.8, 14 m: 2.2; concrete 12 m: 2.0) */
function xlEmbed(r) {
  var L = +poleHeight(r); if (!L) return '';
  var t = r.material === 'Concrete' ? {12: 2.0} : {12: 1.8, 14: 2.2};
  return t[L] != null ? t[L] : '';
}
function xlColName(i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
function xlEsc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''); }
function xlStyles() {
  var fills = ['none', 'gray125'], fonts = ['<font><sz val="10"/><name val="Calibri"/><family val="2"/></font>'], xfs = [], idx = {};
  var FONT = {n: 0, w: 1, b: 2, t: 3, tb: 4, r: 5};
  fonts[0] = '<font><sz val="11"/><name val="Calibri"/><family val="2"/></font>';
  fonts.push('<font><b/><sz val="9"/><color rgb="FFFFFFFF"/><name val="Arial"/><family val="2"/></font>', '<font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font>', '<font><b/><sz val="12"/><name val="Arial"/><family val="2"/></font>',
    '<font><b/><sz val="9"/><name val="Arial"/><family val="2"/></font>', '<font><b/><sz val="11"/><color rgb="FFFF0000"/><name val="Calibri"/><family val="2"/></font>');
  var FMT = {'': 0, '0': 1, '0.000': 164, '0.00': 165, '0.0': 166};
  function fillId(hex) { if (!hex) return 0; var i = fills.indexOf(hex); if (i < 0) { fills.push(hex); i = fills.length - 1; } return i; }
  function xf(o) { /* o: {fmt, font, fill, border, al} */
    var k = [o.fmt || '', o.font || 'n', o.fill || '', o.border == null ? 1 : o.border, o.al || 'c'].join('|');
    if (idx[k] == null) { idx[k] = xfs.length + 1; xfs.push(o); }
    return idx[k];
  }
  function xml() {
    var f = fills.map(function (x) { return x === 'none' || x === 'gray125' ? '<fill><patternFill patternType="' + x + '"/></fill>' : '<fill><patternFill patternType="solid"><fgColor rgb="FF' + x + '"/><bgColor indexed="64"/></patternFill></fill>'; });
    var cx = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'].concat(xfs.map(function (o) {
      var al = o.al === 'l' ? '<alignment vertical="center" wrapText="1"/>' : o.al === 'r' ? '<alignment horizontal="right" vertical="center"/>' : '<alignment horizontal="center" vertical="center" wrapText="1"/>';
      return '<xf numFmtId="' + FMT[o.fmt || ''] + '" fontId="' + FONT[o.font || 'n'] + '" fillId="' + fillId(o.fill) + '" borderId="' + (o.border == null ? 1 : o.border) + '" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">' + al + '</xf>';
    }));
    xfs.forEach(function (o) { fillId(o.fill); });
    f = fills.map(function (x) { return x === 'none' || x === 'gray125' ? '<fill><patternFill patternType="' + x + '"/></fill>' : '<fill><patternFill patternType="solid"><fgColor rgb="FF' + x + '"/><bgColor indexed="64"/></patternFill></fill>'; });
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<numFmts count="3"><numFmt numFmtId="164" formatCode="0.000"/><numFmt numFmtId="165" formatCode="0.00"/><numFmt numFmtId="166" formatCode="0.0"/></numFmts>' +
      '<fonts count="' + fonts.length + '">' + fonts.join('') + '</fonts><fills count="' + f.length + '">' + f.join('') + '</fills>' +
      '<borders count="3"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color auto="1"/></left><right style="thin"><color auto="1"/></right><top style="thin"><color auto="1"/></top><bottom style="thin"><color auto="1"/></bottom><diagonal/></border>' +
      '<border><left style="thick"><color auto="1"/></left><right style="thick"><color auto="1"/></right><top style="thick"><color auto="1"/></top><bottom style="thick"><color auto="1"/></bottom><diagonal/></border></borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="' + cx.length + '">' + cx.join('') + '</cellXfs>' +
      '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  }
  return {xf: xf, xml: xml};
}
function xlThumb(data, maxW) {
  var url = URL.createObjectURL(new Blob([data], {type: 'image/jpeg'}));
  return new Promise(function (res) {
    var im = new Image();
    im.onload = function () {
      var s = Math.min(1, maxW / im.naturalWidth), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      c.toBlob(function (b) { if (!b) return res(null); b.arrayBuffer().then(function (ab) { res({data: new Uint8Array(ab), w: c.width, h: c.height}); }); }, 'image/jpeg', 0.82);
    };
    im.onerror = function () { URL.revokeObjectURL(url); res(null); };
    im.src = url;
  });
}
function xlComment1(r) { if (r.cat !== 'TFO') return ''; var k = r.kva === 'Other' ? r.kvaOther : r.kva; return 'TFO' + (k ? '-' + k : ''); }
function xlNote(r) {
  var c = [];
  if (r.cat === 'TAP') c.push('TAP'); if (r.cat === 'TOFF') c.push('T-OFF'); if (r.cat === 'TERM') c.push('END');
  if (r.cat === 'TFO') c.push('TRF' + (r.trfName ? ' ' + r.trfName : ''));
  if (r.cat === 'LINK') c.push('LINK');
  if (r.status === 'Existing') c.push('existing pole');
  var q = qtyRow(r); if (q['Other pole']) c.push('pole: ' + q['Other pole']);
  if (r.cat === 'STR' && !asmOf(r)) c.push('strain: assembly from DGPS angle');
  return c.join(' · ');
}
function buildStakingXLSX(rs, progress) {
  var enc = new TextEncoder(), cols = xlCols(), ST = xlStyles(), media = [], sheets = [], usedNames = {};
  var byLine = []; S.lines.forEach(function (l) { var lr = sortRecs(rs.filter(function (r) { return r.lineId === l.id; })); if (lr.length) byLine.push({l: l, rs: lr}); });
  var orphan = rs.filter(function (r) { return !LINE(r.lineId); }); if (orphan.length) byLine.push({l: {name: 'No line', cond: ''}, rs: orphan});
  var ROWFILL = {TAP: 'DDEBF7', TOFF: 'E2EFDA', TFO: 'FCE4D6'};
  var chain = Promise.resolve(), nPh = 0, totPh = rs.filter(function (r) { return r.photos.length; }).length;
  byLine.forEach(function (L, si) {
    var thumbs = {};
    L.rs.forEach(function (r) {
      if (!r.photos.length) return;
      chain = chain.then(function () { return photoForExport(r, r.photos[0]); }).then(function (b) { return b ? b.arrayBuffer() : null; })
        .then(function (ab) { return ab ? xlThumb(new Uint8Array(ab), 360) : null; }).then(function (t) { nPh++; if (progress) progress('Excel: photo ' + nPh + ' / ' + totPh); if (t) thumbs[r.id] = t; });
    });
    chain = chain.then(function () { sheets.push(xlSheet(L, si, thumbs)); });
  });
  function xlSheet(L, si, thumbs) {
    var nm = ('STAKING TABLE_' + L.l.name).replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 31), k = 2; while (usedNames[nm.toUpperCase()]) nm = nm.slice(0, 28) + ' ' + (k++); usedNames[nm.toUpperCase()] = 1;
    var N = cols.length, last = 4 + L.rs.length, rows = [], merges = [], pics = [];
    var H = ST.xf({font: 'w', fill: '1F4E78', border: 2}), T = ST.xf({font: 't', border: 0, al: 'l'}), CNT = ST.xf({font: 'r', border: 0}), E0 = ST.xf({border: 0});
    var cell = function (ci, r, v, s) {
      var ref = xlColName(ci) + r;
      if (v === '' || v == null) return '<c r="' + ref + '" s="' + s + '"/>';
      if (typeof v === 'object' && v.f) return '<c r="' + ref + '" s="' + s + '"><f>' + xlEsc(v.f) + '</f></c>';
      if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '" s="' + s + '"><v>' + v + '</v></c>';
      return '<c r="' + ref + '" s="' + s + '" t="inlineStr"><is><t xml:space="preserve">' + xlEsc(v) + '</t></is></c>';
    };
    var title = 'AS-BUILT STAKING TABLE: ' + L.l.name + (S.project.name ? ' (' + S.project.name + ')' : '');
    rows.push('<row r="1" ht="15.75" customHeight="1">' + cell(0, 1, title, T) + '</row>');
    var r2 = [], r3 = [], r4 = [];
    for (var ci = 0; ci < N; ci++) {
      var c = cols[ci];
      if (c.cnt) { r2.push(cell(ci, 2, '', E0)); r3.push(cell(ci, 3, '', E0)); r4.push(cell(ci, 4, 'cnt', CNT)); continue; }
      r4.push(cell(ci, 4, '', E0));
      if (!c.g) { r2.push(cell(ci, 2, c.h, H)); r3.push(cell(ci, 3, '', H)); merges.push(xlColName(ci) + '2:' + xlColName(ci) + '3'); continue; }
      var first = ci === 0 || cols[ci - 1].g !== c.g;
      r2.push(cell(ci, 2, first && c.g.trim() ? c.g : '', H)); r3.push(cell(ci, 3, c.h, H));
      if (first) { var e = ci; while (e + 1 < N && cols[e + 1].g === c.g) e++; if (e > ci) merges.push(xlColName(ci) + '2:' + xlColName(e) + '2'); }
    }
    rows.push('<row r="2" ht="93" customHeight="1">' + r2.join('') + '</row>', '<row r="3" ht="72" customHeight="1">' + r3.join('') + '</row>', '<row r="4" ht="15" customHeight="1">' + r4.join('') + '</row>');
    var condCol = /70\/12/.test(L.l.cond || '') ? '70/12 ACSR' : /120\/20/.test(L.l.cond || '') ? '120/20 ACSR' : '';
    L.rs.forEach(function (r, i) {
      var rn = 5 + i, q = qtyRow(r), fill = ROWFILL[r.cat] || '', th = thumbs[r.id], ht = th ? 151.5 : 30, out = [], emb = xlEmbed(r);
      cols.forEach(function (c, ci) {
        var v = '', s;
        if (c.v === 'n') v = i + 1; else if (c.v === 'no') v = r.no; else if (c.v === 'desc') v = descOf(r); else if (c.v === 'height') v = +poleHeight(r) || poleHeight(r);
        else if (c.v === 'embed') v = emb; else if (c.v === 'above') v = emb !== '' ? Math.round((+poleHeight(r) - emb) * 10) / 10 : ''; else if (c.v === 'found') v = r.foundation || ''; else if (c.v === 'note') v = xlNote(r);
        else if (c.v === 'c1') v = xlComment1(r); else if (c.v === 'cnt') v = 1; else if (c.v === 'photo') v = th ? '' : (r.photos.length ? 'photo' : 'no photo');
        else if (c.v === 'dgps') v = r.dgps; else if (c.v === 'cat') v = catT(r); else if (c.v === 'status') v = r.status; else if (c.v === 'material') v = r.material;
        else if (c.v === 'px') v = r.pos ? Math.round(r.pos.x * 1000) / 1000 : ''; else if (c.v === 'py') v = r.pos ? Math.round(r.pos.y * 1000) / 1000 : ''; else if (c.v === 'acc') v = r.pos ? +r.pos.acc : '';
        else if (c.v === 'paint') v = r.paint; else if (c.v === 'xarm') v = r.crossarm; else if (c.v === 'insul') v = r.insul; else if (c.v === 'obs') v = (r.obs || []).join('; ');
        else if (c.v === 'rem') v = r.remarks; else if (c.v === 'agent') v = r.agent; else if (c.v === 'saved') v = stampTime(r.updated); else if (c.v === 'id') v = r.id;
        else if (c.q) { v = q[c.q]; v = v == null ? '' : (isFinite(+v) && v !== '' ? +v : v); }
        else if (c.cond) v = c.cond === condCol ? {f: 'H' + rn} : '';
        var fmt = c.f || (c.v === 'px' || c.v === 'py' ? '0.000' : '');
        s = ST.xf({fmt: fmt, fill: fill, al: c.al || 'c'});
        out.push(cell(ci, rn, v, s));
      });
      rows.push('<row r="' + rn + '" ht="' + ht + '" customHeight="1">' + out.join('') + '</row>');
      if (th) { var ph = 194, pw = Math.round(ph * th.w / th.h); if (pw > 150) { pw = 150; ph = Math.round(150 * th.h / th.w); } media.push(th.data); pics.push({row: rn - 1, img: media.length, w: pw, h: ph, name: r.no}); }
    });
    var TT = ST.xf({font: 'tb', fill: 'FFD966', fmt: '0'}), TTL = ST.xf({font: 'tb', fill: 'FFD966'}), tr = [], bn = cols.findIndex(function (c) { return c.v === 'cnt'; });
    cols.forEach(function (c, ci) {
      var v = '';
      if (ci === 1) v = 'TOTAL'; else if (c.t && L.rs.length) v = {f: 'SUMPRODUCT($' + xlColName(bn) + '$5:$' + xlColName(bn) + '$' + last + ',' + xlColName(ci) + '5:' + xlColName(ci) + last + ')'};
      tr.push(cell(ci, last + 1, v, ci === 1 ? TTL : TT));
    });
    rows.push('<row r="' + (last + 1) + '" ht="15.75" customHeight="1">' + tr.join('') + '</row>');
    var colsXml = cols.map(function (c, ci) { return '<col min="' + (ci + 1) + '" max="' + (ci + 1) + '" width="' + c.w + '" customWidth="1"/>'; }).join('');
    var xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:' + xlColName(N - 1) + (last + 1) + '"/>' +
      '<sheetViews><sheetView workbookViewId="0" zoomScale="85" zoomScaleNormal="85"><pane xSplit="3" ySplit="4" topLeftCell="D5" activePane="bottomRight" state="frozen"/><selection pane="topRight"/><selection pane="bottomLeft"/><selection pane="bottomRight" activeCell="D5" sqref="D5"/></sheetView></sheetViews>' +
      '<sheetFormatPr defaultRowHeight="15"/><cols>' + colsXml + '</cols><sheetData>' + rows.join('') + '</sheetData>' +
      '<mergeCells count="' + merges.length + '">' + merges.map(function (m) { return '<mergeCell ref="' + m + '"/>'; }).join('') + '</mergeCells>' +
      '<pageMargins left="0.3" right="0.3" top="0.4" bottom="0.4" header="0.2" footer="0.2"/><pageSetup paperSize="8" orientation="landscape" fitToWidth="1" fitToHeight="0"/>' +
      (pics.length ? '<drawing r:id="rId1"/>' : '') + '</worksheet>';
    var dr = '';
    if (pics.length) {
      dr = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
        pics.map(function (p, k) {
          return '<xdr:oneCellAnchor editAs="oneCell"><xdr:from><xdr:col>2</xdr:col><xdr:colOff>' + 4 * 9525 + '</xdr:colOff><xdr:row>' + p.row + '</xdr:row><xdr:rowOff>' + 4 * 9525 + '</xdr:rowOff></xdr:from>' +
            '<xdr:ext cx="' + p.w * 9525 + '" cy="' + p.h * 9525 + '"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="' + (k + 2) + '" name="Photo ' + xlEsc(p.name) + '"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr>' +
            '<xdr:blipFill><a:blip r:embed="rId' + (k + 1) + '"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + p.w * 9525 + '" cy="' + p.h * 9525 + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>';
        }).join('') + '</xdr:wsDr>';
    }
    return {name: nm, xml: xml, drawing: dr, pics: pics};
  }
  return chain.then(function () {
    var R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', files = [], X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
    var ct = X + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' +
      sheets.map(function (s, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' + (s.drawing ? '<Override PartName="/xl/drawings/drawing' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>' : ''); }).join('') + '</Types>';
    files.push({name: '[Content_Types].xml', data: enc.encode(ct)});
    files.push({name: '_rels/.rels', data: enc.encode(X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + R + '/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>')});
    files.push({name: 'docProps/core.xml', data: enc.encode(X + '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>' + xlEsc('As-built staking table — ' + (S.project.name || '')) + '</dc:title><dc:creator>' + xlEsc(APP_NAME + ' · ' + (S.agent.name || '')) + '</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">' + new Date().toISOString().slice(0, 19) + 'Z</dcterms:created></cp:coreProperties>')});
    files.push({name: 'xl/workbook.xml', data: enc.encode(X + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="' + R + '"><bookViews><workbookView/></bookViews><sheets>' + sheets.map(function (s, i) { return '<sheet name="' + xlEsc(s.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>')});
    files.push({name: 'xl/_rels/workbook.xml.rels', data: enc.encode(X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map(function (s, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + R + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="rId' + (sheets.length + 1) + '" Type="' + R + '/styles" Target="styles.xml"/></Relationships>')});
    files.push({name: 'xl/styles.xml', data: enc.encode(ST.xml())});
    sheets.forEach(function (s, i) {
      files.push({name: 'xl/worksheets/sheet' + (i + 1) + '.xml', data: enc.encode(s.xml)});
      if (!s.drawing) return;
      files.push({name: 'xl/worksheets/_rels/sheet' + (i + 1) + '.xml.rels', data: enc.encode(X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + R + '/drawing" Target="../drawings/drawing' + (i + 1) + '.xml"/></Relationships>')});
      files.push({name: 'xl/drawings/drawing' + (i + 1) + '.xml', data: enc.encode(s.drawing)});
      files.push({name: 'xl/drawings/_rels/drawing' + (i + 1) + '.xml.rels', data: enc.encode(X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + s.pics.map(function (p, k) { return '<Relationship Id="rId' + (k + 1) + '" Type="' + R + '/image" Target="../media/image' + p.img + '.jpeg"/>'; }).join('') + '</Relationships>')});
    });
    media.forEach(function (m, k) { files.push({name: 'xl/media/image' + (k + 1) + '.jpeg', data: m}); });
    if (!sheets.length) throw new Error('No structure to put in the table');
    return {blob: zipStore(files, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'), sheets: sheets.length};
  });
}
function exportXLSX() {
  var rs = allRecords(); if (!rs.length) { toast('Nothing to export'); return; }
  var st = $('#exstat'), rst = $('#r_xlstat'), msg = function (m) { if (st) st.textContent = m; if (rst) rst.textContent = m; };
  msg('Preparing the Excel staking table…');
  buildStakingXLSX(rs, msg).then(function (o) {
    download(o.blob, exportName('xlsx').replace('WK_MV_', 'WK_MV_Staking_'));
    msg('Excel staking table: ' + rs.length + ' structures on ' + o.sheets + ' sheet' + (o.sheets > 1 ? 's' : '') + ' (one per line), with the photos. X, Y, Z, station, span and angle come from the DGPS.');
  }).catch(function (e) { msg('Excel export failed: ' + (e && e.message || e)); });
}

/* ===================================================================== navigation */
var curTab = 'capture';
function closeMenu() { var m = $('#menu'); if (m) m.classList.add('hidden'); }
function showTab(t) {
  curTab = t; closeMenu();
  each('.bnav button', function (b) { b.setAttribute('aria-selected', b.dataset.tab === t); });
  ['capture', 'map', 'list', 'project', 'check', 'send', 'guide'].forEach(function (x) { $('#tab-' + x).hidden = x !== t; });
  $('.savebar').style.display = t === 'capture' ? '' : 'none';
  if (t === 'map') setTimeout(function () { initMap(); if (LMap) { LMap.invalidateSize(); drawRecords(); } }, 60);
  if (t === 'list') renderList(); if (t === 'project') { renderProject(); renderSyncCard(); } if (t === 'check') renderCheck(); if (t === 'send') renderCounts();
  window.scrollTo(0, 0);
}
function renderProgress() {
  var l = LINE(D.lineId), today = new Date().toISOString().slice(0, 10), td = S.records.filter(function (r) { return String(r.created).slice(0, 10) === today; }).length;
  $('#hline').textContent = l ? l.name : (S.project.name || 'WK MV As-Built');
  $('#progress').textContent = [S.project.district || S.project.name, (l ? lineRecs(l.id).length + ' str. · ' : '') + td + ' today'].filter(Boolean).join(' · ');
  $('#n_all').textContent = S.records.length; $('#n_all').style.display = S.records.length ? '' : 'none';
}
function renderCaptureAll() { renderStructHead(); renderPos(); renderForm(); renderProgress(); drawRecords(); }
function renderAll() { renderCaptureAll(); renderCounts(); renderCheck(); if (curTab === 'list') renderList(); if (curTab === 'project') renderProject(); }
function openGate() { $('#g_name').value = S.agent.name || ''; $('#g_tel').value = S.agent.tel || ''; $('#g_proj').value = S.project.name || ''; $('#g_dist').value = S.project.district || ''; $('#gate').classList.remove('hidden'); }
function closeGate() {
  var n = $('#g_name').value.trim().replace(/\s+/g, ' ');
  if (n.length < 3 || !/\s/.test(n)) { toast('Enter your first and last name'); return; }
  S.agent = {name: n, tel: $('#g_tel').value.trim()}; S.project.name = $('#g_proj').value.trim(); S.project.district = $('#g_dist').value.trim();
  $('#gate').classList.add('hidden'); $('#agentpill').textContent = '👤 ' + S.agent.name; persist(); renderAll();
  if (!S.lines.length) setTimeout(function () { openLineModal(null); }, 300);
}

/* ===================================================================== init */
var deferredInstall = null;
function init() {
  each('nav button', function (b) { b.onclick = function () { showTab(b.dataset.tab); }; });
  $('#g_ok').onclick = closeGate; $('#agentpill').onclick = function () { closeMenu(); openGate(); };
  $('#menuBtn').onclick = function () { $('#menu').classList.toggle('hidden'); };
  $('#menu').onclick = function (e) { if (e.target.id === 'menu') closeMenu(); };
  each('[data-go]', function (b) { b.onclick = function () { showTab(b.dataset.go); }; });
  $('#brandBtn').onclick = function () { showTab('capture'); pcOpen = true; renderPointMode(); window.scrollTo(0, 0); };
  $('#pcMini').onclick = function () { pcOpen = true; renderPointMode(); };
  $('#capBtn').onclick = startCapture; $('#useBtn').onclick = function () { finishCapture(); };
  $('#lineSel').onchange = function () { if ($('#lineSel').value) changeLine($('#lineSel').value); };
  $('#btnNewLine').onclick = function () { openLineModal(null); }; $('#btnNewLine2').onclick = function () { openLineModal(null); };
  $('#lm_ok').onclick = saveLine; $('#lm_cancel').onclick = function () { $('#lineModal').classList.add('hidden'); }; $('#lm_del').onclick = deleteLine; $('#lm_renum').onclick = function () { renumberLine(lineEditing); };
  $('#f_no').oninput = function () { D.no = $('#f_no').value.trim().toUpperCase(); draftChanged(); renderCapWarn(); renderPointMode(); $('#selreq').textContent = D.no ? '✓' : 'required'; $('#selreq').className = D.no ? 'ok' : 'req'; };
  $('#f_dgps').oninput = function () { D.dgps = $('#f_dgps').value.trim().toUpperCase(); draftChanged(); renderCapWarn(); };
  $('#photoIn').onchange = function () { onPhoto($('#photoIn')); };
  $('#btn_cancel').onclick = cancelEdit;
  $('#stepPrev').onclick = function () { var i = STEPS.findIndex(function (s) { return s[0] === curStep; }); if (i > 0) goStep(STEPS[i - 1][0]); };
  $('#stepNext').onclick = function () { var i = STEPS.findIndex(function (s) { return s[0] === curStep; }); if (curStep === 'stays' || curStep === 'more') saveStructure(); else goStep(STEPS[i + 1][0]); };
  function hdr() { document.documentElement.style.setProperty('--hdrh', $('header').offsetHeight + 'px'); } window.addEventListener('resize', hdr); setTimeout(hdr, 100);
  $('#r_line').onchange = renderList; $('#r_search').oninput = renderList;
  each('[data-lv]', function (b) { b.onclick = function () { S.listView = b.dataset.lv; persistSoon(); renderList(); }; });
  $('#r_xlsx').onclick = exportXLSX; $('#ex_xlsx').onclick = exportXLSX;
  ['#p_name', '#p_dist', '#p_client', '#p_contr', '#p_catalog'].forEach(function (s) { $(s).onchange = saveProjectFields; });
  $('#btnCatImport').onclick = function () { $('#catIn').click(); }; $('#catIn').onchange = function () { importCatalog($('#catIn')); };
  $('#btnCatReset').onclick = function () { if (!confirm('Replace the list by the default support descriptions?')) return; S.project.catalog = DEFAULT_CATALOG.slice(); persist(); renderProject(); renderForm(); };
  $('#mapMe').onclick = function () { followMe = !followMe; $('#mapMe').setAttribute('aria-pressed', followMe); startWatch(); if (followMe && live && LMap) LMap.setView([live.lat, live.lon], Math.max(LMap.getZoom(), 17)); };
  $('#mapFit').onclick = fitLine; $('#mapFs').onclick = toggleFs; $('#mapSave').onclick = saveViewOffline;
  $('#s_test').onclick = testSync; $('#s_now').onclick = function () { if (saveSyncFields()) syncNow(true); }; $('#s_share').onclick = shareSyncLink; $('#s_copy').onclick = copyScript;
  ['#s_url', '#s_key', '#s_auto'].forEach(function (x) { $(x).onchange = saveSyncFields; });
  window.addEventListener('online', function () { syncSoon(); });
  setInterval(function () { if (S.sync.url && S.sync.auto && !syncing && (syncPending().length || S.sync.del.length)) syncNow(false); }, 300000);
  $('#ex_pkg').onclick = exportPackage; $('#ex_kmz').onclick = exportKMZ; $('#ex_csv').onclick = exportCSV; $('#ex_send').onclick = exportSend;
  $('#btnRestore').onclick = function () { $('#restoreIn').click(); }; $('#restoreIn').onchange = function () { restoreFile($('#restoreIn')); };
  $('#btnClearTiles').onclick = function () { if (confirm('Delete the offline map tiles?')) tileClear().then(renderStorage); };
  $('#btnErase').onclick = function () {
    if (!confirm('Erase ALL structures and photos on this phone? Only do this after the supervisor confirmed receipt of your package.')) return;
    if (prompt('Type ERASE to confirm') !== 'ERASE') return;
    S.records.forEach(function (r) { r.photos.forEach(function (p) { photoDel(p.id); }); }); D.photos.forEach(function (p) { photoDel(p.id); });
    S.records = []; S.lastDgps = ''; newDraft(false); persist(); renderAll(); toast('All structures erased (project and lines kept)');
  };
  $('#btn_update').onclick = function () {
    toast('Checking for a new version…');
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) navigator.serviceWorker.getRegistration().then(function (r) { return r && r.update(); }).catch(function () {}).then(function () { setTimeout(function () { location.reload(); }, 1200); });
    else location.reload();
  };
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferredInstall = e; $('#installBtn').classList.remove('hidden'); });
  $('#installBtn').onclick = function () { if (deferredInstall) { deferredInstall.prompt(); deferredInstall = null; $('#installBtn').classList.add('hidden'); } };
  function net() { var p = $('#netPill'); p.textContent = navigator.onLine ? 'online' : 'offline'; p.className = 'netpill ' + (navigator.onLine ? 'net-on' : 'net-off'); }
  window.addEventListener('online', net); window.addEventListener('offline', net); net();
  $('#appver').textContent = APP_NAME + ' · build ' + BUILD;
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () {});
  renderLegend();
  if (S.draft) D = Object.assign(blankDraft(), S.draft); else newDraft(false);
  if (!D.id) { delete D.assembly; delete D.asmManual; delete D.from; }
  if (D.lineId && !LINE(D.lineId)) D.lineId = S.lines.length ? S.lines[0].id : null;
  if (D.lineId && !D.no && !D.id) D.no = nextNo(D.lineId);
  if (D.id) $('#btn_cancel').classList.remove('hidden');
  $('#agentpill').textContent = '👤 ' + (S.agent.name || 'Set surveyor');
  readSyncParams();
  renderAll(); showTab('capture'); startWatch(); saveBadge(); syncSoon();
  setTimeout(checkGlued, 900);
  if (!S.agent.name) openGate(); else if (!S.lines.length) openLineModal(null);
}
idbOpen().then(function (d) { idb = d; if (!d) $('#storagewarn').style.display = 'block'; return restoreState(); }).then(init);
