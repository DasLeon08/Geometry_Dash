#!/usr/bin/env node
/*
 * Läufe zum Vorspielen (Pause → „Vorspielen“): für jedes Level ein natürlicher Lauf ins Ziel, abgelegt in js/solutions.js.
 *
 *   node tools/make-solutions.js            # nur fehlende oder veraltete (geänderte Karten) neu rechnen
 *   node tools/make-solutions.js 13,38      # nur diese Level neu rechnen
 *   node tools/make-solutions.js --all      # alle neu rechnen
 *   node tools/make-solutions.js --check    # nur prüfen, ob alle Läufe ins Ziel kommen
 */
'use strict';
const fs = require('fs');
const path = require('path');
const E = require('../js/engine.js');
const LEVELS = require('../js/levels.js');
const { teach } = require('./teach.js');
const { solve } = require('./verify-levels.js');
const file = path.join(__dirname, '..', 'js', 'solutions.js');

/** Fingerabdruck der Karte, gleich wie mapHash in js/game.js. */
function mapHash(def) {
  let h = 0x811c9dc5;
  def.map.forEach((rows) => { const str = rows.join('/') + '|'; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } });
  return h;
}
const pack = (t) => { let last = 0; return t.map((n) => { const d = n - last; last = n; return d.toString(36); }).join(','); };
const unpack = (str) => { let n = 0; return str ? str.split(',').map((x) => (n += parseInt(x, 36))) : []; };

/** Überflüssige Tastendrücke streichen: jeden weglassen, der für den Weg ins Ziel nicht nötig ist. */
function simplify(def, rep) {
  let t = rep.t.slice();
  for (let again = true; again;) {
    again = false;
    for (let i = t.length - 2; i >= 0; i--) {
      const q = t.slice(0, i).concat(t.slice(i + 2));
      if (E.runReplay(def, { h0: rep.h0, t: q }).won) { t = q; again = true; i--; }
    }
  }
  return { h0: rep.h0, t };
}
module.exports.one = (i) => {
  const def = LEVELS[i];
  // Konzertsaal: der Lauf genau auf den Tönen steht schon im Level
  if (def.takt) return { i, how: E.runReplay(def, { h0: false, t: unpack(def.takt) }).won ? 'auf den Tönen' : 'FEHLER', h: false, t: def.takt };
  const q = teach(def);
  let rep = q.rep, how = q.taps.length + ' Tipps' + (q.bridges ? ', davon ' + q.bridges + ' Stellen in kleinen Schritten' : '');
  if (!q.won) { rep = solve(def); how = 'aus der Suche (natürlich nur bis ' + q.x.toFixed(0) + ' von ' + E.parseLevel(def).length + ')'; }
  if (!rep || !E.runReplay(def, rep).won) return { i, how: 'FEHLER' };
  const n = rep.t.length;
  if (!q.won || q.bridges) { rep = simplify(def, rep); how += ', von ' + Math.ceil(n / 2) + ' auf ' + Math.ceil(rep.t.length / 2) + ' Drücke gekürzt'; }
  return { i, how, h: rep.h0, t: pack(rep.t) };
};

if (require.main === module) (async () => {
  let old = {};
  try { old = require(file); } catch (e) { /* noch keine Datei */ }
  const good = (def) => { const g = old[def.id]; return !!g && g.m === mapHash(def) && E.runReplay(def, { h0: !!g.h, t: unpack(g.t) }).won; };
  if (process.argv[2] === '--check') {
    const bad = LEVELS.filter((d) => !good(d));
    console.log(bad.length ? 'FEHLER: kein gültiger Lauf für ' + bad.map((d) => d.name).join(', ') + ' (node tools/make-solutions.js)' : 'Vorspielen in Ordnung: ' + LEVELS.length + ' Läufe kommen ins Ziel');
    process.exit(bad.length ? 1 : 0);
  }
  const only = /^(\d+,?)+$/.test(process.argv[2] || '') ? process.argv[2].split(',').map(Number) : null;
  const jobs = LEVELS.map((d, i) => i).filter((i) => (only ? only.indexOf(i + 1) !== -1 : process.argv[2] === '--all' || !good(LEVELS[i])));
  const out = {};
  LEVELS.forEach((d) => { if (good(d)) out[d.id] = old[d.id]; });
  const res = await require('./pool.js').map(__filename, 'one', jobs);
  res.forEach((r) => { console.log(String(r.i + 1).padStart(3) + ' ' + LEVELS[r.i].name + ': ' + r.how); if (r.t !== undefined) out[LEVELS[r.i].id] = { m: mapHash(LEVELS[r.i]), h: r.h ? 1 : 0, t: r.t }; });
  const lines = LEVELS.filter((d) => out[d.id]).map((d) => '    ' + JSON.stringify(d.id) + ': { m: ' + out[d.id].m + ', h: ' + out[d.id].h + ', t: ' + JSON.stringify(out[d.id].t) + ' },');
  fs.writeFileSync(file, '/*\n * Neon Hop – ein Lauf ins Ziel für jedes Level (Pause → „Vorspielen“). Erzeugt mit tools/make-solutions.js, nicht von Hand ändern.\n * m = Fingerabdruck der Karte, h = Taste am Anfang gedrückt, t = Schritte zwischen den Wechseln (Basis 36). Wird erst bei Bedarf geladen.\n */\n(function (root) {\n  const SOLUTIONS = {\n' + lines.join('\n') + '\n  };\n  if (typeof module !== \'undefined\' && module.exports) module.exports = SOLUTIONS;\n  else root.NeonSolutions = SOLUTIONS;\n})(this);\n');
  console.log(lines.length + ' von ' + LEVELS.length + ' Läufen in js/solutions.js, ' + Math.round(fs.statSync(file).size / 1024) + ' KB');
  process.exit(lines.length === LEVELS.length ? 0 : 1);
})();
