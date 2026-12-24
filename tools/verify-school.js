#!/usr/bin/env node
/*
 * Schule prüfen: Jede Lektion muss allein mit den eingetragenen Tipps (cues) bis ins Ziel gehen.
 *
 *   node tools/verify-school.js           # prüfen
 *   node tools/verify-school.js --write   # Tipps neu ausrechnen und in js/school.js eintragen (nach Änderungen an den Karten)
 */
'use strict';
const fs = require('fs');
const path = require('path');
const E = require('../js/engine.js');
const { goesOn, reach, run1, HOLDERS } = require('./audit-levels.js');
const file = path.join(__dirname, '..', 'js', 'school.js');
const { LESSONS, follow } = require(file);

/**
 * Natürlichster Weg: so spät und so selten tippen wie nötig. Ein Tipp gilt nur, wenn man danach ohne weitere Eingabe über
 * die Gefahr hinauskommt; genommen wird die Mitte des breitesten Zeitraums. Liefert [[Spalte, Schritte]] oder null.
 */
function teach(l) {
  const level = E.parseLevel(l.level), out = [];
  let s = E.createState();
  for (let guard = 0; guard < 80; guard++) {
    const holder = HOLDERS[s.mode] && !(s.bub > 0), h = holder ? s.prevHeld : false, v = s.speed;
    const die = reach(s, level, h, level.length + 2);
    if (die >= level.length - 0.5) return out;
    const at = [], c = E.cloneState(s);
    for (let i = 0; !c.dead && c.x < die; i++) { if (c.x > die - 1.2 * E.C.SPEED * v && i % 2 === 0) at.push(E.cloneState(c)); run1(c, level, h); }
    // Modus kann sich bis zur Gefahr ändern (Portal): dann zählt nur, was dahinter passiert
    let best = null;
    // im Flug braucht es manchmal zwei Wechsel nacheinander: dann reicht es, wenn es danach weitergehen kann
    for (const loose of [false, true]) for (const hold of best ? [] : [14, 8, 30, 48, 200]) {
      const ok = at.map((q) => {
        const m = HOLDERS[q.mode] && !(q.bub > 0);
        if (m && hold !== 14) return false;
        if (!m && hold !== 14 && q.mode !== 'robot' && !(hold === 200 && level.objects.some((o) => o.type === 'orbDash' && Math.abs(o.x - q.x) < 1.2))) return false;
        if (!m && (q.prevHeld && q.mode !== h)) return false;
        const d = E.cloneState(q);
        if (m) run1(d, level, !q.prevHeld);
        else { for (let i = 0; i < hold && !d.dead && !d.won; i++) { run1(d, level, true); if (hold === 200 && i > 14 && !(d.dash > 0)) break; } if (!d.dead) run1(d, level, false); }
        if (d.dead) return false;
        const far = reach(d, level, d.prevHeld, level.length + 2);
        return (loose ? far > q.x + 1.5 : far > die + (m ? 1.5 : 0.7)) && (far >= level.length || goesOn(d, level, Math.min(level.length, die + (loose ? 6 : 9)), 1500));
      });
      for (let a = 0; a < ok.length; a++) {
        if (!ok[a]) continue;
        let e = a;
        while (ok[e + 1]) e++;
        if (!best || e - a > best.n * 1.15) best = { n: e - a, q: at[(a + e) >> 1], hold };
        a = e;
      }
    }
    if (!best) { console.log('FEHLER ' + l.name + ': kein Tipp hilft vor ' + die.toFixed(1)); return null; }
    const m = HOLDERS[best.q.mode] && !(best.q.bub > 0);
    s = E.cloneState(best.q);
    out.push([Math.floor(s.x * 100) / 100, m ? (s.prevHeld ? 0 : 1) : best.hold]);
    if (process.env.LANG_) console.log(l.name, out[out.length - 1], best.n * 2 / 240 * 1000 | 0, 'ms', s.mode, 'die', die.toFixed(1));
    if (m) run1(s, level, !s.prevHeld);
    else { for (let i = 0; i < best.hold; i++) { run1(s, level, true); if (best.hold === 200 && i > 14 && !(s.dash > 0)) break; } run1(s, level, false); }
  }
  return null;
}

if (process.argv[2] === '--write') {
  const out = {};
  LESSONS.forEach((l) => {
    const q = teach(l);
    if (!q) { process.exitCode = 1; return; }
    out[l.id] = q;
  });
  const src = fs.readFileSync(file, 'utf8');
  fs.writeFileSync(file, src.replace(/const CUES = \{[\s\S]*?\};\n/, () => 'const CUES = {\n' + Object.keys(out).map((id) => '    ' + id + ': ' + JSON.stringify(out[id]) + ',\n').join('') + '  };\n'));
  console.log('Tipps für ' + Object.keys(out).length + ' Lektionen eingetragen');
} else {
  let bad = 0;
  LESSONS.forEach((l) => {
    const r = follow(E, l), len = r.length, ok = r.s.won && !r.bad && r.k === l.cues.length;
    if (!ok) bad++;
    console.log((ok ? 'OK     ' : 'FEHLER ') + l.name + ': ' + l.cues.length + ' Tipps, ' + (len / E.C.SPEED).toFixed(0) + ' s' + (ok ? '' : ' – ' + (r.bad || (r.s.dead ? 'tot bei ' + r.s.x.toFixed(1) : 'Tipps übrig ab ' + r.k))));
  });
  console.log(bad ? bad + ' Lektionen mit Fehlern' : 'Alle Lektionen gehen mit den Tipps auf');
  process.exitCode = bad ? 1 : 0;
}
