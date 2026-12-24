#!/usr/bin/env node
/*
 * Welt 11 „Konzertsaal“ aus den Partituren bauen (tools/partituren.js -> js/world11.js).
 *
 *   node tools/make-klang.js            # alle Level bauen und Fenster prüfen
 *   node tools/make-klang.js freude     # nur zeigen (schreibt nichts): Karte und Fenster dieses Levels
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { compose, windows } = require('./compose.js');
const SCORES = require('./partituren.js');
const only = process.argv[2];
const KIND = { cube: 'c', ship: 's', ball: 'b', ufo: 'f', wave: 'w', robot: 'r', spider: 'p', swing: 'x' };

let bad = 0;
const out = SCORES.filter((q) => !only || q.id === only).map((q) => {
  const r = compose(q), w = windows({ id: q.id, map: [r.map] }, r.rep);
  const wide = w.map((e) => e[0] + e[1]).sort((a, b) => a - b), tight = w.map((e, i) => [Math.min(e[0], e[1]), i]).sort((a, b) => a[0] - b[0]);
  const coins = r.map.join('').split('c').length - 1, loose = w.filter((e) => e[0] + e[1] > 420).length;
  if (r.warn.length || !r.won || coins !== 3) bad++;
  console.log((r.warn.length || !r.won || coins !== 3 ? 'FEHLER ' : 'OK     ') + q.name + ': ' + r.seconds.toFixed(0) + ' s, ' + r.hits.length + ' Töne getippt, Münzen ' + coins + ', Fenster Mitte ' + wide[wide.length >> 1] + ' ms, knappste ' + tight.slice(0, 5).map((e) => e[0] + ' ms bei Ton ' + (e[1] + 1)).join(', ') + ', ohne Zwang ' + loose);
  // knappe Stellen mit Teil und Note, damit man sie in der Partitur findet
  if (process.env.KNAPP) w.forEach((e, i) => { if (Math.min(e[0], e[1]) < 40) { const h = r.hits[i]; console.log('         ' + e[0] + ' ms früh, ' + e[1] + ' ms spät: Ton ' + (i + 1) + ', ' + h[3] + ', Midi ' + h[2] + ', Abstand davor ' + (i ? Math.round((h[0] - r.hits[i - 1][0]) * 1000) : 0) + ' ms, danach ' + (r.hits[i + 1] ? Math.round((r.hits[i + 1][0] - h[0]) * 1000) : 0) + ' ms, gehalten ' + Math.round(h[1] / 0.24) + ' ms'); } });
  r.warn.slice(0, 6).forEach((e) => console.log('         ' + e));
  if (only) { console.log(w.map((e) => e.join('/')).join(' ')); for (let a = 0; a < r.map[0].length; a += 180) { r.map.forEach((l) => console.log(l.slice(a, a + 180))); console.log(''); } }
  return { q, r };
});
if (!only && !bad) {
  const pack = (t) => { let last = 0; return t.map((n) => { const d = n - last; last = n; return d.toString(36); }).join(','); };
  const lines = out.map(({ q, r }, i) => {
    const fx = [], first = r.perBar, x = (n) => Math.round(10 * r.beatX(n)) / 10;
    // je Teil eine eigene Stimmung: Farbe eines anderen Levels der Welt, Schockwelle, Einflug
    let boss = 0;
    const phases = q.parts.length;
    q.parts.forEach((p, k) => {
      const at = Math.max(2, Math.round(x(r.partFrom[k])) - 1);
      if (k) fx.push({ x: at, y: 9, t: 'color', p: { theme: 125 + (k % 2 ? (i * 5 + k * 3 + 2) % 13 : i), fade: 1 } }, { x: at, y: 5, t: 'shock', p: { power: p.arr === 3 ? 3 : 2 } });
      fx.push({ x: at, y: 8, t: 'area', p: { style: [5, 1, 3, 2, 4][(i + k) % 5] } });
      if (p.arr === 3) fx.push({ x: at, y: 4, t: 'pulse', p: { power: 2, dur: 10 } }, { x: at, y: 3, t: 'flash', p: { color: 1, dur: 0.6 } });
      if (p.arr === 0 && q.boss) fx.push({ x: at, y: 7, t: 'dark', p: { power: 0.35, dur: 1.5 } }); else if (k && q.parts[k - 1].arr === 0) fx.push({ x: at, y: 7, t: 'dark', p: { power: 0, dur: 0.8 } });
      if (q.boss) { fx.push({ x: at, y: 6, t: 'boss', p: { kind: 11, hp: phases - k } }); boss = 1; }
    });
    if (boss) fx.push({ x: Math.round(x(r.total - 6)), y: 6, t: 'boss', p: { kind: 11, hp: 0 } });
    const notes = r.music.slice().sort((a, b) => a[0] - b[0]).map((n) => [n[0].toString(36), n[1].toString(36), n[2].toString(36), KIND[n[4]] + n[3]].join(' ')).join(';');
    const def = {
      id: q.id, name: q.name, by: q.by, difficulty: q.difficulty,
      colors: { bgTop: q.colors[0], bgBottom: q.colors[1], accent: q.colors[2], ground: q.colors[3] },
      look: { bg: 14, bg2: 14, ground: 10, area: 1, area2: 3, particles: 4 },
      music: { bpm: q.bpm, root: 48, scale: [0, 2, 4, 5, 7, 9, 11], prog: [0, 3, 4, 0], lead: [0, 2, 4, 2, 0, 2, 4, 5], style: 'klang', meter: first, feel: q.feel || '', total: r.total, tempo: r.tempo.map((e) => [e.at, e.bpm]), chords: r.chords, arr: r.arr, notes },
      takt: pack(r.rep.t), extras: fx, map: [r.map],
    };
    return '    ' + JSON.stringify(def).replace('"map":[[', '"map":[[\n      ').replace(/","/g, (s0, at0, str) => (at0 > str.indexOf('"map"') ? '",\n      "' : s0));
  });
  fs.writeFileSync(path.join(__dirname, '..', 'js', 'world11.js'), `/*
 * Neon Hop – Welt 11 „Konzertsaal“ (Level 126–138): Jeder Tipp ist ein Ton.
 * Erzeugt aus tools/partituren.js mit node tools/make-klang.js – nicht von Hand ändern.
 * takt = der Lauf genau auf den Tönen (Schritte zwischen den Tasten-Wechseln, Basis 36): daraus kommen die Noten auf dem Weg,
 * die Takt-Wertung (js/takt.js) und das Vorspiel. music.notes = „Schritt Länge Ton Art“ in Sechzehnteln (Basis 36).
 * Die Melodien sind gemeinfrei (by = Komponist).
 */
(function (root) {
  'use strict';
  const WORLD11 = [
${lines.join(',\n')},
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = WORLD11;
  else root.NeonWorld11 = WORLD11;
})(this);
`);
  console.log('js/world11.js geschrieben, ' + Math.round(fs.statSync(path.join(__dirname, '..', 'js', 'world11.js')).size / 1024) + ' KB');
}
process.exitCode = bad ? 1 : 0;
