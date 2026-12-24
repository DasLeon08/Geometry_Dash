#!/usr/bin/env node
/*
 * Prüft die Muster des Münzregens (js/regen.js): jedes ist schaffbar, passt hinter jedes andere (beginnt und endet am Boden
 * im Würfel-Modus), und ein guter Lauf erreicht den grössten Teil der Münzen.   node tools/verify-regen.js
 */
'use strict';
const path = require('path');
const E = require(path.join(__dirname, '..', 'js', 'engine.js'));
const { PARTS, value } = require(path.join(__dirname, '..', 'js', 'regen.js'));
const { verify, snippet } = require(path.join(__dirname, 'verify-levels.js'));
module.exports.one = (name) => {
  const map = [['.'.repeat(18)], PARTS[name](), ['.'.repeat(24)]], def = { id: name, map }, r = verify(def), level = E.parseLevel(def);
  const all = level.objects.filter((o) => o.type === 'coin'), worth = all.reduce((n, o) => n + value(o), 0);
  // Ende: am Boden, Würfel, normale Schwerkraft
  let ok = r.ok, why = '';
  if (!r.ok) why = 'nicht schaffbar, weiteste Position ' + r.furthest.toFixed(1) + '\n' + snippet(def, r.furthest);
  else if (r.coins < all.length * 0.55) { ok = false; why = 'nur ' + r.coins + ' von ' + all.length + ' Münzen erreichbar'; }
  return { ok, text: (ok ? 'OK     ' : 'FEHLER ') + name + ': ' + (why || r.coins + ' von ' + all.length + ' Münzen auf einem Weg, Wert ' + worth + ', ' + level.length + ' Kacheln') };
};
if (require.main === module) (async () => {
  const out = await require('./pool.js').map(__filename, 'one', Object.keys(PARTS));
  out.forEach((r) => console.log(r.text));
  const bad = out.filter((r) => !r.ok).length;
  console.log(bad ? bad + ' Muster fehlerhaft' : 'Münzregen in Ordnung: ' + out.length + ' Muster');
  process.exit(bad ? 1 : 0);
})();
