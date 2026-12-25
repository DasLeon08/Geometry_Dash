#!/usr/bin/env node
/*
 * Prüft den Endlos-Turm (js/turm.js): Jede Etappe ist einzeln ohne Treffer zu schaffen, von beiden Seiten, auch mit Sicherheitsabstand,
 * und der Bot kommt mit vielen Zufallstürmen ohne Herzverlust hoch hinaus.   node tools/verify-turm.js [Türme] [Höhe]
 */
'use strict';
const path = require('path');
const T = require(path.join(__dirname, '..', 'js', 'turm.js')), B = require('./turm-bot.js');
/** Einen Turm spielen, bis er oben ist oder ein Herz verloren geht. */
function climb(f, goal, fat) {
  let guard = 0;
  while (f.y < goal && f.hearts === T.HEARTS && guard++ < 4000) {
    let p = B.plan(f, { fat }); if (!p.ok) p = B.plan(f, { fat: 0, width: 200 });
    if (!p.ok && p.depth < 4) return { y: f.y, stuck: true };
    for (let k = 0; k < Math.min(p.ok ? 12 : 3, 12); k++) for (let i = 0; i < B.GRID; i++) T.step(f, B.DT, i === 0 && p.taps.includes(k));
  }
  return { y: f.y, stuck: false };
}
module.exports.one = ([kind, a, b]) => {
  if (kind === 'part') {
    // Etappe a allein, Einstieg auf beiden Seiten, gespiegelt und zu acht verschiedenen Zeiten (Pendel)
    for (const s of [-1, 1]) for (const side of [-1, 1]) for (let ph = 0; ph < 4; ph++) {
      const f = T.create(5); f.items = []; f.made = 1e9; f.t = ph * 0.7; f.side = side; f.x = side < 0 ? T.LEFT : T.RIGHT; f.y = 3; f.water = -9;
      T.PARTS[a](s).forEach((q, i) => { const it = { k: q[0], id: i }, y0 = 6; if (q[0] === 'w' || q[0] === 'e') Object.assign(it, { s: q[1], y: y0 + q[2], y1: y0 + q[3] }); else if (q[0] === 'c') Object.assign(it, { x: q[1], y: y0 + q[2] }); else if (q[0] === 'o') Object.assign(it, { x: q[1], y: y0 + q[2], r: q[3], a: q[4], w: q[5] }); else if (q[0] === 'b') Object.assign(it, { s: q[1], y: y0 + q[2], len: q[3] }); else Object.assign(it, { s: q[1], y: y0 + q[2] }); f.items.push(it); });
      const r = climb(f, 6 + T.CHUNK + 3, 0.1);
      if (r.y < 6 + T.CHUNK || f.hearts < T.HEARTS) return { bad: 'Etappe ' + a + ' (Seite ' + s + ', Einstieg ' + side + ', Zeit ' + ph + '): nur ' + r.y.toFixed(1) + (f.hearts < T.HEARTS ? ', Treffer' : '') };
    }
    return { text: 'Etappe ' + a };
  }
  const f = T.create(a), r = climb(f, b, 0.06);
  return f.y >= b ? { y: f.y, t: f.t, coins: f.coins } : { bad: 'Turm ' + a + ': bei ' + r.y.toFixed(1) + ' m ' + (f.hearts < T.HEARTS ? 'getroffen (' + (f.ev.filter((e) => e.e === 'hit' || e.e === 'water').map((e) => e.e).pop() || '') + ')' : 'steckt fest') + ', zuletzt ' + f.last };
};
if (require.main === module) (async () => {
  const n = Number(process.argv[2]) || 16, goal = Number(process.argv[3]) || 500, jobs = Object.keys(T.PARTS).map((k) => ['part', k]);
  for (let i = 1; i <= n; i++) jobs.push(['turm', i * 7919, goal]);
  const out = await require('./pool.js').map(__filename, 'one', jobs), bad = out.filter((q) => q.bad), ok = out.filter((q) => q.y);
  bad.forEach((q) => console.log('FEHLER ' + q.bad));
  if (ok.length) console.log('Zeit bis ' + goal + ' m: ' + Math.min(...ok.map((q) => q.t)).toFixed(0) + ' bis ' + Math.max(...ok.map((q) => q.t)).toFixed(0) + ' s, Münzen ' + Math.min(...ok.map((q) => q.coins)) + ' bis ' + Math.max(...ok.map((q) => q.coins)));
  console.log(bad.length ? bad.length + ' Fehler' : 'Turm in Ordnung: ' + Object.keys(T.PARTS).length + ' Etappen, ' + n + ' Türme bis ' + goal + ' m ohne Treffer');
  process.exit(bad.length ? 1 : 0);
})();
