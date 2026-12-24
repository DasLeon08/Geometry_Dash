#!/usr/bin/env node
/*
 * Fest-Level bauen: aus tools/feste-karten.js wird js/feste-karten.js.
 * 1. Karte aufbereiten wie die anderen Level (Leerlauf kürzen, Effekte im Takt).
 * 2. Einen Lauf suchen, der alle besonderen Stellen (c) mitnimmt, und überflüssige Tipps weglassen.
 * 3. Auf diesen Weg Sammelsachen legen (immer drei hintereinander, am liebsten entlang von Sprüngen). So zeigen sie den Weg.
 *
 *   node tools/make-feste.js            alle bauen
 *   node tools/make-feste.js --check    nur prüfen: jeder Lauf kommt mit allen Sammelsachen ins Ziel
 */
'use strict';
const fs = require('fs'), path = require('path');
const E = require('../js/engine.js');
const file = path.join(__dirname, '..', 'js', 'feste-karten.js');
const pack = (t) => { let last = 0; return t.map((n) => { const d = n - last; last = n; return d.toString(36); }).join(','); };
const unpack = (str) => { let n = 0; return str ? str.split(',').map((x) => (n += parseInt(x, 36))) : []; };

/** Lauf nachspielen; path = Lage der Figur in jedem Schritt. */
function play(def, rep) {
  const level = E.parseLevel(def), s = E.createState(), out = [];
  let held = !!rep.h0, k = 0;
  s.prevHeld = held;
  for (let i = 0; !s.dead && !s.won && i < 240 * 240; i++) {
    while (k < rep.t.length && rep.t[k] <= i) { held = !held; k++; }
    E.step(s, level, held, E.C.DT);
    out.push({ x: s.x, y: s.y, size: s.size, air: !s.onGround, mode: s.mode, twin: !!s.twin });
  }
  return { won: s.won, coins: s.coins.size, all: level.coinCount, path: out, seconds: out.length * E.C.DT, level };
}

function build(src) {
  const { solve } = require('./verify-levels.js'), { readNotes } = require('./compose.js'), LEVELS = require('../js/levels.js');
  const def = LEVELS.prepare({
    id: 'draft:fest-' + src.id, name: src.name, difficulty: src.difficulty, colors: src.colors, look: src.look,
    music: { bpm: src.song.bpm }, map: src.map,
  });
  // Karte in ein Stück
  const grid = Array.from({ length: 10 }, () => '');
  def.map.forEach((rows) => {
    const w = Math.max.apply(null, rows.map((r) => r.length));
    for (let y = 0; y < 10; y++) { const r = rows[rows.length - 1 - y] || ''; grid[9 - y] += r.replace(/ /g, '.').padEnd(w, '.'); }
  });
  def.map = [grid];
  let rep = solve(def);
  if (!rep) return { name: src.name, err: 'kein Weg ins Ziel' };
  let run = play(def, rep);
  if (!run.won || run.coins < run.all) {
    const got = new Set(); run.level.objects.forEach((o) => { if (o.type === 'coin') got.add(o); });
    return { name: src.name, err: 'Weg nimmt nur ' + run.coins + ' von ' + run.all + ' besonderen Stellen mit' };
  }
  for (let again = true; again;) {
    again = false;
    for (let i = rep.t.length - 2; i >= 0; i--) {
      const q = { h0: rep.h0, t: rep.t.slice(0, i).concat(rep.t.slice(i + 2)) }, r = play(def, q);
      if (r.won && r.coins === r.all) { rep = q; again = true; i--; }
    }
  }
  run = play(def, rep);
  // Sammelsachen auf den Weg: Gruppen zu dritt, Abstand 2 Kacheln, rund 12 Gruppen je Level
  const map = grid.map((r) => r.split('')), spots = [];
  map.forEach((r, y) => r.forEach((ch, x) => { if (ch === 'c') spots.push(x); }));
  const at = (x) => run.path.find((p) => p.x + p.size / 2 >= x + 0.5);
  const free = (x, y) => y >= 0 && y < 10 && map[9 - y][x] === '.';
  const place = (x) => { const p = at(x); if (!p) return null; const y = Math.floor(p.y + p.size / 2); return free(x, y) ? [x, y] : null; };
  const end = E.parseLevel(def).length - 14, gap = Math.round((end - 16) / 11) - 4;      // rund 12 Gruppen je Level
  let next = 16;
  for (let x = 12; x < end; x++) {
    if (x < next || spots.some((q) => Math.abs(q - x) < 5)) continue;
    const p = at(x), q = at(x + 2);
    if (!p || !q) break;
    if (!p.air && !q.air && x < next + 9) continue;             // lieber auf den nächsten Sprung warten
    const three = [x, x + 2, x + 4].map(place).filter(Boolean);
    if (three.length < 2) continue;
    three.forEach((c) => { map[9 - c[1]][c[0]] = 'c'; });
    next = x + 4 + gap;
  }
  def.map = [map.map((r) => r.join(''))];
  // was der Lauf doch nicht berührt, wieder weg
  let final = play(def, rep);
  if (final.coins < final.all) {
    const s = E.createState(), level = E.parseLevel(def); let held = !!rep.h0, k = 0; s.prevHeld = held;
    for (let i = 0; !s.dead && !s.won; i++) { while (k < rep.t.length && rep.t[k] <= i) { held = !held; k++; } E.step(s, level, held, E.C.DT); }
    level.objects.forEach((o) => { if (o.type === 'coin' && !s.coins.has(o.id)) map[9 - o.y][o.x] = '.'; });
    def.map = [map.map((r) => r.join(''))];
    final = play(def, rep);
  }
  // Noten
  const so = src.song, notes = readNotes(so.notes, so.unit), kind = so.kind || 'c', CH = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const chords = so.chords.trim().split(/\s+/).map((c, i, all) => { const m = /^([A-G])([#b]?)(m?)$/.exec(c); return [Math.round(notes.len * i / all.length), (CH[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? 11 : 0)) % 12, m[3] ? 1 : 0]; });
  if (notes.len % (so.meter || 16)) return { name: src.name, err: 'Lied hat ' + notes.len + ' Sechzehntel, das sind keine ganzen Takte' };
  def.by = so.by || undefined;
  def.music = {
    bpm: so.bpm, root: 48, scale: [0, 2, 4, 5, 7, 9, 11], prog: [0, 3, 4, 0], lead: [0, 2, 4, 2, 0, 2, 4, 5], style: 'klang', loop: true, meter: so.meter || 16, feel: '', total: notes.len,
    tempo: [[0, so.bpm]], chords, arr: so.arr.map((a, i) => [Math.floor(notes.len / (so.meter || 16) * i / so.arr.length) * (so.meter || 16), a]),
    notes: notes.list.map((n) => [n.n.toString(36), n.len.toString(36), n.midi.toString(36), kind + (n.tap ? 1 : 2)].join(' ')).join(';'),
  };
  Object.assign(def, { fest: src.id, loot: src.loot, run: { h: !!rep.h0, t: pack(rep.t) }, seconds: Math.round(final.seconds * 1000) / 1000 });
  if (src.countdown) def.countdown = true;
  return { name: src.name, def, ok: final.won && final.coins === final.all, items: final.all, seconds: final.seconds, taps: Math.ceil(rep.t.length / 2), length: final.level.length };
}

module.exports = { play, unpack, one: (i) => build(require('./feste-karten.js')[i]) };

if (require.main === module) (async () => {
  if (process.argv[2] === '--check') {
    let bad = 0;
    require(file).forEach((d) => { const r = play(d, { h0: d.run.h, t: unpack(d.run.t) }); if (!r.won || r.coins !== r.all) { bad++; console.log('FEHLER ' + d.name); } });
    console.log(bad ? bad + ' Fest-Level fehlerhaft (node tools/make-feste.js)' : 'Alle Fest-Level kommen mit allen Sammelsachen ins Ziel');
    process.exit(bad ? 1 : 0);
  }
  const list = require('./feste-karten.js'), out = await require('./pool.js').map(__filename, 'one', list.map((q, i) => i));
  let bad = 0;
  out.forEach((r) => {
    if (r.err || !r.ok) { bad++; console.log('FEHLER ' + r.name + ': ' + (r.err || 'Lauf passt nicht')); return; }
    console.log('OK     ' + r.name + ': ' + r.seconds.toFixed(1) + ' s, ' + r.length + ' Kacheln, ' + r.items + ' Sammelsachen, ' + r.taps + ' Tipper');
  });
  if (bad) process.exit(1);
  fs.writeFileSync(file, `/*
 * Neon Hop – Fest-Level (js/feste.js). Erzeugt aus tools/feste-karten.js mit node tools/make-feste.js – nicht von Hand ändern.
 * run = Lauf, der alle Sammelsachen (c) mitnimmt; seconds = Dauer bis ins Ziel. Melodien gemeinfrei (by = Herkunft) oder eigene.
 */
(function (root) {
  'use strict';
  const FESTE = [
${out.map((r) => '    ' + JSON.stringify(r.def)).join(',\n')},
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = FESTE;
  else root.NeonFesteKarten = FESTE;
})(this);
`);
  console.log('js/feste-karten.js geschrieben, ' + Math.round(fs.statSync(file).size / 1024) + ' KB');
})();
