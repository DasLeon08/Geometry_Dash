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
const { teach } = require('./teach.js');
const file = path.join(__dirname, '..', 'js', 'school.js');
const { LESSONS, follow } = require(file);

if (process.argv[2] === '--write') {
  const out = {};
  LESSONS.forEach((l) => {
    const q = teach(l.level);
    if (!q.won) { console.log('FEHLER ' + l.name + ': kein Tipp hilft vor ' + q.x); process.exitCode = 1; return; }
    out[l.id] = q.taps;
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
