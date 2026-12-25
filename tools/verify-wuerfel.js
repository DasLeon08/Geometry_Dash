#!/usr/bin/env node
/*
 * Prüft die Würfel-Werkstatt (js/werkstatt.js): gewürfelte Level sind in jeder Härte, Länge und Figuren-Wahl schaffbar, enthalten drei
 * erreichbare Münzen, die gewählten Figuren und nur erlaubte Zeichen.   node tools/verify-wuerfel.js [Anzahl je Fall]
 */
'use strict';
const path = require('path');
const E = require(path.join(__dirname, '..', 'js', 'engine.js')), W = require(path.join(__dirname, '..', 'js', 'werkstatt.js'));
const { verify, snippet } = require(path.join(__dirname, 'verify-levels.js'));
const ALL = W.KINDS.map((k) => k[0]);
module.exports.one = ([level, length, kinds, seed]) => {
  const d = W.roll(seed, { level, length, kinds }), w = d.rows[0].length, what = 'Härte ' + level + ', ' + W.LENGTHS[length][0] + ', ' + (kinds.length === ALL.length ? 'alles' : kinds.join('+')) + ', Nr. ' + seed + ' (' + w + ' Spalten)';
  if (d.rows.length !== 10 || d.rows.some((r) => r.length !== w) || w > 1000) return what + ': Karte hat die falsche Form';
  if (d.rows.some((r) => [...r].some((ch) => ch !== '.' && !E.CHAR_TYPES[ch]))) return what + ': unbekanntes Zeichen';
  if ((d.rows.join('').match(/c/g) || []).length < 3) return what + ': weniger als drei Münzen';
  const r = verify({ id: 'w', map: [d.rows] });
  if (!r.ok) return what + ': nicht schaffbar bei ' + r.furthest.toFixed(1) + ' (' + d.used.join(', ') + ')\n' + snippet({ id: 'w', map: [d.rows] }, r.furthest);
  if (r.coins < 3) return what + ': nur ' + r.coins + ' Münzen erreichbar';
  return '';
};
if (require.main === module) (async () => {
  const n = Number(process.argv[2]) || 3, jobs = [];
  for (let level = 1; level <= 4; level++) for (let i = 0; i < n; i++) { jobs.push([level, i % 2, ALL, 1000 * level + i]); jobs.push([level, 0, ['cube', ALL[1 + (level * 3 + i) % (ALL.length - 1)]], 7000 * level + i]); jobs.push([level, 0, [ALL[(level * 5 + i) % ALL.length]], 9000 * level + i]); }
  jobs.push([2, 2, ALL, 4242]);
  const out = (await require('./pool.js').map(__filename, 'one', jobs)).filter(Boolean);
  // Melodien
  for (let s = 1; s < 500; s++) if (E.cleanTune(W.rollTune(s)) === '') out.push('Melodie ' + s + ' ungültig: ' + W.rollTune(s));
  out.forEach((q) => console.log('FEHLER ' + q));
  console.log(out.length ? out.length + ' Fehler' : 'Würfel-Werkstatt in Ordnung: ' + jobs.length + ' Level schaffbar, 499 Melodien gültig');
  process.exit(out.length ? 1 : 0);
})();
