#!/usr/bin/env node
/*
 * Sucht die Karten für die Kopfnüsse und schreibt js/kopfnuss-karten.js (nie von Hand ändern).
 *   node tools/make-kopfnuss.js [Würfe je Kapitel]    neue Karten suchen (dauert einige Minuten)
 *   node tools/make-kopfnuss.js --tage [Würfe]        Vorrat für die Tages-Kopfnuss suchen: js/kopfnuss-tage.js, 26 Wochen, montags leicht, sonntags schwer
 *   node tools/make-kopfnuss.js --check               vorhandene Karten prüfen: Lösung geht auf, mit weniger Marken geht es nicht
 * Gut ist eine Karte, wenn man alle Münzen mit höchstens fünf Marken holen kann, jede Marke etwas Spielraum hat und es nur wenige
 * verschiedene Lösungen gibt.
 */
'use strict';
const fs = require('fs'), path = require('path');
const E = require(path.join(__dirname, '..', 'js', 'engine.js')), R = require(path.join(__dirname, '..', 'js', 'kopfnuss-regeln.js'));
const OUT = path.join(__dirname, '..', 'js', 'kopfnuss-karten.js'), DAYS = path.join(__dirname, '..', 'js', 'kopfnuss-tage.js'), WEEKS = 26, GRID = 6, MAX = 5, V = E.C.SPEED * E.C.DT;
const rng = (seed) => { let s = (seed * 48271) % 2147483647 || 3; const n = () => { s = (s * 16807) % 2147483647; return s; }; for (let i = 0; i < 4; i++) n(); return { int: (a, b) => a + n() % (b - a + 1), pick: (l) => l[n() % l.length], chance: (p) => n() % 100 < p }; };

/**
 * Kleinste Zahl Tipper bis ins Ziel mit allen Münzen: breitensuche über die Zeit (alle GRID Schritte darf getippt werden).
 * Gibt { taps, marks, ways } zurück; ways = Zahl der Lösungen mit genau dieser Zahl auf dem Raster.
 */
function search(level, limit) {
  const need = R.coinsOf(level); let layer = new Map(); const s0 = E.createState();
  layer.set('start', { s: s0, hold: 0, wait: 0, by: [{ n: 0, ways: 1, marks: [] }] }); let best = null;
  for (let i = 0; i < 260 && layer.size; i++) {
    const next = new Map();
    for (const q of layer.values()) for (const tap of [false, true]) {
      if (tap && (q.wait > 0 || !q.by.some((b) => b.n < limit))) continue;
      const s = E.cloneState(q.s); let hold = tap ? R.HOLD : q.hold, over = '';
      for (let j = 0; j < GRID && !over; j++) { if (!(tap && j === 0) && hold > 0) hold--; E.step(s, level, hold > 0, E.C.DT); s.events.length = 0; if (s.dead) over = 'tot'; else if (s.won) over = 'ziel'; }
      if (over === 'tot') continue;
      const by = tap ? q.by.filter((b) => b.n < limit).map((b) => ({ n: b.n + 1, ways: b.ways, marks: b.marks.concat(q.s.x + q.s.size / 2) })) : q.by;
      if (over === 'ziel') { if (s.coins.size >= need) by.forEach((b) => { if (!best || b.n < best.taps) best = { taps: b.n, marks: b.marks, ways: b.ways }; else if (b.n === best.taps) best.ways += b.ways; }); continue; }
      const w = tap ? 3 : Math.max(0, q.wait - 1);
      const key = [s.y.toFixed(2), s.vy.toFixed(1), s.gs, s.mode, s.onGround ? 1 : 0, [...s.coins].sort().join('.'), s.key || 0, s.star || 0, s.zg || 0, s.sw ? 1 : 0, s.dash > 0 ? 1 : 0, (s.used ? s.used.size : 0), hold, w].join('|');
      const old = next.get(key);
      if (!old) next.set(key, { s, hold, wait: w, by: by.slice() });
      else by.forEach((b) => { const m = old.by.find((x) => x.n === b.n); if (m) m.ways += b.ways; else old.by.push(b); });
    }
    if (next.size > 2600) return null;             // zu verzweigt: uninteressant und langsam
    layer = next;
  }
  return best;
}
/** Marken in die Mitte ihres Spielraums rücken; gibt { marks, slack } zurück (slack = kleinster Spielraum einer Marke in Kacheln). */
function centre(level, marks) {
  let m = marks.slice(), slack = 9;
  for (let round = 0; round < 2; round++) for (let i = 0; i < m.length; i++) {
    const ok = (x) => { const q = m.slice(); q[i] = x; return q.every((v, k) => !k || v - q[k - 1] >= R.GAP) && R.solved(level, q); };
    if (!ok(m[i])) return null; let lo = m[i], hi = m[i]; while (hi - m[i] < 3 && ok(hi + 0.1)) hi += 0.1; while (m[i] - lo < 3 && ok(lo - 0.1)) lo -= 0.1;
    m[i] = Math.round((lo + hi) * 50) / 100; if (!ok(m[i])) return null; if (round) slack = Math.min(slack, hi - lo);
  }
  return { marks: m, slack };
}

// ----- Strecken würfeln -----------------------------------------------------------------------------------------------------
function board(w) {
  const g = Array.from({ length: 10 }, () => Array(w).fill('.')), at = (x, y) => (y >= 0 && y < 10 && x >= 0 && x < w ? g[9 - y][x] : '#');
  const put = (ch, x, y) => { if (x >= 4 && x < w - 4 && y >= 0 && y < 10 && g[9 - y][x] === '.') { g[9 - y][x] = ch; return true; } return false; };
  return { g, at, put, w, row: (ch, x, y, n) => { for (let i = 0; i < n; i++) put(ch, x + i, y); }, rows: () => g.map((r) => r.join('')) };
}
const CHAPTERS = [
  { name: 'Springen', parts: ['spikes', 'spikes', 'block', 'plat', 'pit', 'saw'], w: [26, 30], coins: [1, 3] },
  { name: 'Ringe und Felder', parts: ['spikes', 'block', 'plat', 'pit', 'orbs', 'orbs', 'pad', 'pad', 'saw'], w: [28, 32], coins: [1, 3] },
  { name: 'Kopfüber', parts: ['spikes', 'plat', 'blue', 'blue', 'bpad', 'ball', 'ball', 'block', 'top'], w: [28, 34], coins: [1, 3] },
  { name: 'Alles zusammen', parts: ['spikes', 'block', 'plat', 'orbs', 'pad', 'star', 'star', 'lock', 'zero', 'ball', 'dash', 'saw'], w: [30, 34], coins: [1, 3] },
];
function make(chapter, seed) {
  const C = CHAPTERS[chapter], r = rng(seed), b = board(r.int(C.w[0], C.w[1])); let x = r.int(6, 8), flip = false, used = [];
  while (x < b.w - 7) {
    const k = r.pick(C.parts); used.push(k); let n = 3;
    if (k === 'spikes') { n = r.int(1, 3); b.row('^', x, 0, n); }
    else if (k === 'block') { const h = r.int(1, 2); n = r.int(2, 5); for (let y = 0; y < h; y++) b.row('#', x, y, n); if (r.chance(40)) b.put('^', x + r.int(0, n - 1), h); }
    else if (k === 'plat') { const y = r.int(2, 4); n = r.int(3, 6); b.row('#', x, y, n); if (r.chance(65)) b.row('^', x, 0, n); if (r.chance(35)) b.put('^', x + r.int(1, n - 1), y + 1); if (r.chance(25)) b.put('v', x + r.int(0, n - 1), y - 1); }
    else if (k === 'pit') { n = r.int(4, 7); b.row('^', x, 0, n); const y = r.int(1, 2); b.row('#', x + r.int(1, n - 2), y, r.int(1, 2)); }
    else if (k === 'saw') { n = 2; b.put('z', x, r.int(1, 4)); }
    else if (k === 'orbs') { n = r.int(4, 7); b.row('^', x, 0, n); b.put(r.pick(['o', 'o', 'r', 'g', 'n']), x + r.int(1, 2), r.int(1, 3)); if (n > 5) b.put(r.pick(['o', 'r']), x + r.int(4, n - 1), r.int(2, 4)); }
    else if (k === 'pad') { b.put(r.pick(['_', 'p']), x, 0); n = r.int(4, 7); b.row('^', x + 1, 0, n - 2); if (r.chance(50)) b.row('#', x + r.int(3, 5), r.int(2, 4), 3); }
    else if (k === 'bpad') { b.put('u', x, 0); n = r.int(6, 9); b.row('^', x + 2, 0, n - 3); const y = r.int(5, 8); b.row('#', x + 1, y, n - 1); if (r.chance(50)) b.put('v', x + r.int(3, n - 2), y - 1); b.put('D', x + n, r.int(3, 6)); n += 1; flip = true; }
    else if (k === 'blue') { n = r.int(6, 9); b.put('b', x, r.int(1, 2)); b.row('^', x + 1, 0, n - 3); const y = r.int(5, 8); b.row('#', x, y, n); if (r.chance(50)) b.put('b', x + n - 2, y - r.int(2, 3)); else b.put('D', x + n - 1, r.int(3, 6)); }
    else if (k === 'ball') { b.put('B', x, 1); n = r.int(9, 13); let q = x + 2; while (q < x + n - 2) { const m = r.int(1, 3); if (r.chance(50)) b.row('^', q, 0, m); else b.row('v', q, 9, m); q += m + r.int(2, 3); } b.put('C', x + n, 1); n += 2; }
    else if (k === 'top') { n = r.int(3, 6); b.row('#', x, 3, n); b.row('v', x, 2, n); }
    else if (k === 'star') { b.put('s', x, r.int(0, 2)); n = r.int(5, 8); b.row('^', x + 2, 0, n - 2); if (r.chance(50)) b.row('#', x + r.int(3, n - 1), r.int(3, 5), 2); }
    else if (k === 'lock') { b.put('k', x, r.int(1, 5)); n = r.int(5, 8); if (r.chance(50)) b.row('#', x + 1, r.int(1, 2), 3); for (let y = 0; y < 6; y++) b.put('G', x + n - 1, y); }
    else if (k === 'zero') { b.put('0', x, 0); n = r.int(8, 12); for (let q = x + 3; q < x + n - 1; q += r.int(3, 4)) b.put('z', q, r.int(1, 7)); b.put('9', x + n, 0); n += 1; }
    else if (k === 'dash') { b.put('d', x, r.int(1, 2)); n = r.int(6, 9); b.row('^', x + 1, 0, n - 2); }
    x += n + r.int(1, 4);
  }
  const coins = r.int(C.coins[0], C.coins[1]); let c = 0, guard = 0; while (c < coins && guard++ < 60) if (b.put('c', r.int(7, b.w - 6), r.pick([0, 1, 2, 2, 3, 3, 4, 5, 6]))) c++;
  return { rows: b.rows(), used };
}
module.exports.one = ([chapter, seed]) => {
  const m = make(chapter, seed), level = R.levelOf(m.rows); if (new Set(m.used).size < 2 || R.coinsOf(level) < 1) return null;
  const q = search(level, MAX); if (!q || q.taps < (chapter ? 2 : 1)) return null;
  const c = centre(level, q.marks); if (!c || c.slack < 0.45) return null;
  // Schwierigkeit: Anteil der Lösungen an allen Möglichkeiten, dazu die Zahl der Marken
  const n = level.length / (V * GRID); let all = 1; for (let i = 0; i < q.taps; i++) all *= (n - i) / (i + 1);
  // braucht es jede Art Teil? Karten, in denen man nichts Besonderes benutzt, sind langweilig
  const plain = m.rows.map((r) => r.replace(/[orgnbd_pusk]/g, '.')), easy = chapter ? search(R.levelOf(plain), q.taps) : null;
  if (chapter && plain.join() !== m.rows.join() && easy && easy.taps <= q.taps) return null;
  return { rows: m.rows, taps: q.taps, marks: c.marks, hard: Math.log(all / q.ways) + q.taps * 0.4, slack: c.slack, used: m.used, seed };
};
module.exports.test = ([p]) => {
  const level = R.levelOf(p.map); if (!R.solved(level, p.lsg)) return p.id + ': Lösung geht nicht auf'; if (p.lsg.length !== p.n) return p.id + ': falsche Zahl Marken';
  if (p.n > 1) { const q = search(level, p.n - 1); if (q) return p.id + ': geht auch mit ' + q.taps + ' Marken'; } else if (R.solved(level, [])) return p.id + ': geht ohne Marke';
  for (let i = 0; i < p.lsg.length; i++) for (const d of [-0.18, 0.18]) { const m = p.lsg.slice(); m[i] += d; if (!R.solved(level, m)) return p.id + ': Marke ' + (i + 1) + ' hat zu wenig Spielraum'; }
  return '';
};
if (require.main === module) (async () => {
  const pool = require('./pool.js');
  if (process.argv[2] === '--check') {
    const list = require(OUT).concat(fs.existsSync(DAYS) ? require(DAYS) : []), bad = (await pool.map(__filename, 'test', list.map((p) => [p]))).filter(Boolean); bad.forEach((b) => console.log('FEHLER ' + b));
    console.log(bad.length ? bad.length + ' Fehler' : 'Kopfnüsse in Ordnung: ' + list.length + ' Karten, jede mit genau der kleinsten Zahl Marken'); process.exit(bad.length ? 1 : 0);
  }
  if (process.argv[2] === '--tage') {
    // Wochentag → [Kapitel, von, bis]: Anteil der nach Schwierigkeit sortierten Funde. Andere Zufallszahlen als bei den festen Karten.
    const n = Number(process.argv[3]) || 2600, WEEKDAY = [[0, 0.02, 0.4], [1, 0.02, 0.4], [2, 0.05, 0.45], [3, 0.05, 0.45], [1, 0.55, 0.95], [2, 0.6, 0.97], [3, 0.6, 1]], found = [];
    for (let ch = 0; ch < 4; ch++) {
      const jobs = []; for (let i = 1; i <= n; i++) jobs.push([ch, 500000009 + ch * 1000003 + i * 17]);
      const val = (q) => q.taps * 1.4 + q.hard; found[ch] = (await pool.map(__filename, 'one', jobs)).filter(Boolean).filter((q) => q.taps >= 2).sort((a, b) => val(a) - val(b)); console.log(CHAPTERS[ch].name + ': ' + found[ch].length + ' gute von ' + n);
    }
    const days = [], r = rng(4711), taken = new Set();
    for (let w = 0; w < WEEKS; w++) WEEKDAY.forEach(([ch, a, b], d) => {
      const list = found[ch].slice(Math.floor(found[ch].length * a), Math.ceil(found[ch].length * b)).filter((q) => !taken.has(q)), q = list[r.int(0, list.length - 1)]; taken.add(q); days.push({ id: 't' + ch + '-' + q.seed, ch, n: q.taps, lsg: q.marks.map((x) => Math.round(x * 100) / 100), map: q.rows, d });
    });
    fs.writeFileSync(DAYS, '/* Neon Hop – Vorrat der Tages-Kopfnüsse (26 Wochen, Montag zuerst). Erzeugt von tools/make-kopfnuss.js --tage; Reihenfolge nie ändern. */\n(function (root) {\n  \'use strict\';\n  // Zeilen durch / getrennt, je zehn\n  const LIST = [\n' + days.map((p) => '    [\'' + p.id + '\', ' + p.n + ', ' + JSON.stringify(p.lsg) + ', \'' + p.map.join('/').replace(/\.{5,}/g, (m) => '~' + String.fromCharCode(60 + m.length).replace('\\', '\\\\')) + '\'],').join('\n') + '\n  ].map(([id, n, lsg, map]) => ({ id, ch: Number(id[1]), n, lsg, map: map.replace(/~(.)/g, (m, c) => \'.\'.repeat(c.charCodeAt(0) - 60)).split(\'/\') }));\n  if (typeof module !== \'undefined\' && module.exports) module.exports = LIST; else root.NeonKopfnussTage = LIST;\n})(typeof window !== \'undefined\' ? window : this);\n');
    console.log(days.length + ' Tage geschrieben'); return;
  }
  const tries = Number(process.argv[2]) || 3000, PER = 9, out = [];
  for (let ch = 0; ch < CHAPTERS.length; ch++) {
    const jobs = []; for (let i = 1; i <= tries; i++) jobs.push([ch, ch * 1000003 + i * 17]);
    const good = (await pool.map(__filename, 'one', jobs)).filter(Boolean).sort((a, b) => a.hard - b.hard);
    // von leicht bis schwer gleichmässig verteilt, möglichst verschiedene Teile
    const pick = []; for (let i = 0; i < PER && good.length; i++) { const at = Math.floor((good.length - 1) * Math.pow(i / (PER - 1), 1.15)); let best = null; for (let k = Math.max(0, at - Math.ceil(good.length / 9)); k <= Math.min(good.length - 1, at + Math.ceil(good.length / 9)); k++) { const q = good[k]; if (pick.includes(q)) continue; const same = pick.filter((p) => [...new Set(p.used)].sort().join() === [...new Set(q.used)].sort().join()).length, val = q.slack * 1.2 + new Set(q.used).size * 0.35 - same * 1.5 - Math.abs(k - at) / good.length * 6; if (!best || val > best.val) best = { q, val }; } if (best) pick.push(best.q); }
    pick.sort((a, b) => a.taps * 1.4 + a.hard - b.taps * 1.4 - b.hard);
    console.log(CHAPTERS[ch].name + ': ' + good.length + ' gute von ' + tries + ', gewählt ' + pick.map((p) => p.taps + '(' + p.hard.toFixed(1) + ')').join(' '));
    pick.forEach((p, i) => out.push({ id: 'k' + ch + '-' + p.seed, ch, n: p.taps, lsg: p.marks.map((x) => Math.round(x * 100) / 100), map: p.rows }));
  }
  fs.writeFileSync(OUT, '/* Neon Hop – Karten der Kopfnüsse. Erzeugt von tools/make-kopfnuss.js, nicht von Hand ändern. n = Marken, lsg = eine Lösung. */\n(function (root) {\n  \'use strict\';\n  const LIST = [\n' + out.map((p) => '    { id: \'' + p.id + '\', ch: ' + p.ch + ', n: ' + p.n + ', lsg: ' + JSON.stringify(p.lsg) + ', map: [\n' + p.map.map((r) => '      \'' + r + '\',').join('\n') + '\n    ] },').join('\n') + '\n  ];\n  if (typeof module !== \'undefined\' && module.exports) module.exports = LIST; else root.NeonKopfnussKarten = LIST;\n})(typeof window !== \'undefined\' ? window : this);\n');
  console.log(out.length + ' Karten geschrieben');
})();
