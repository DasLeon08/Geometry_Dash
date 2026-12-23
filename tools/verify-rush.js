#!/usr/bin/env node
/*
 * Prüft den Boss-Rush (js/rush.js): jedes Muster einzeln schaffbar (in jedem Schaltzustand der Wechsel-Blöcke),
 * lange Strecken über mehrere Runden schaffbar, kein Flug ohne Steuern, gleicher Seed = gleiche Strecke.
 *
 *   node tools/verify-rush.js
 *   SEEDS=20 BOSSES=24 node tools/verify-rush.js     # gründlich
 */
'use strict';
const path = require('path');
const E = require(path.join(__dirname, '..', 'js', 'engine.js'));
const R = require(path.join(__dirname, '..', 'js', 'rush.js'));
const I = require(path.join(__dirname, '..', 'js', 'infinite.js'));
const { verify, snippet } = require('./verify-levels.js');
const { check } = require('./verify-flights.js');

const BOSSES = Number(process.env.BOSSES || 10);
const bossOf = (s) => s.split('-').map(Number);
function pattern(name) {
  const [kind, tier, i] = bossOf(name);
  const rows = R.flat(R.LIB[kind][tier][i](I.rng(7919)));
  // einmal mit Farbe A fest, einmal mit Farbe B (Wechsel-Feld davor)
  for (const pre of ['....................', '......q.............']) {
    const def = { id: name, map: [[pre]].concat(rows) }, r = verify(def);
    if (!r.ok) return { ok: false, text: 'FEHLER Muster ' + name + ', weiteste Position ' + r.furthest.toFixed(1) + ' von ' + r.length + '\n' + snippet(def, r.furthest) };
  }
  const bad = check('Muster ' + name, { id: name, map: [['....................']].concat(rows) });
  return bad.length ? { ok: false, text: bad.join('\n') } : { ok: true, text: 'OK     Muster ' + name };
}
function course(seed) {
  const g = R.create(seed), map = [];
  let bosses = 0;
  while (bosses < BOSSES) { g.next().rows.forEach((q) => map.push(q)); bosses++; }
  const r = verify({ id: 'rush' + seed, map });
  return r.ok ? { ok: true, text: 'OK     Seed ' + seed + ': ' + BOSSES + ' Bosse auf ' + r.length + ' Kacheln' }
    : { ok: false, text: 'FEHLER Seed ' + seed + ': weiteste Position ' + r.furthest.toFixed(1) + ' von ' + r.length + '\n' + snippet({ id: 's', map }, r.furthest) };
}
function job(j) { return j.pattern ? pattern(j.pattern) : course(j.seed); }
module.exports = { job };
if (require.main !== module) return;

(async () => {
  const jobs = [];
  Object.keys(R.LIB).forEach((k) => R.LIB[k].forEach((pool, t) => pool.forEach((f, i) => jobs.push({ pattern: k + '-' + t + '-' + i }))));
  for (let i = 1; i <= Number(process.env.SEEDS || 4); i++) jobs.push({ seed: (i * 2654435761) >>> 0 });
  const res = await require('./pool.js').map(__filename, 'job', jobs);
  let failed = 0;
  res.forEach((r) => { if (!r.ok) { failed++; console.log(r.text); } else if (/Seed/.test(r.text)) console.log(r.text); });
  // gleicher Seed = gleiche Strecke, Effekte gültig, jeder Boss kommt in Runde 1 genau einmal
  const a = R.create(5), b = R.create(5), kinds = [];
  for (let i = 0; i < R.ORDER.length; i++) {
    const p = a.next(), q = b.next(), clean = E.cleanExtras(p.fx, 1e9);
    kinds.push(p.kind);
    if (JSON.stringify(p) !== JSON.stringify(q)) { failed++; console.log('FEHLER gleicher Seed ergibt andere Strecke'); }
    if (clean.length !== p.fx.length || clean.filter((e) => e.t === 'boss').length !== 4) { failed++; console.log('FEHLER Effekte von Boss ' + p.kind + ' gehen verloren'); }
  }
  if (kinds.join() !== R.ORDER.join()) { failed++; console.log('FEHLER Reihenfolge in Runde 1: ' + kinds); }
  console.log(failed ? failed + ' Fehler' : 'Boss-Rush in Ordnung: ' + (jobs.length - Number(process.env.SEEDS || 4)) + ' Muster');
  process.exit(failed ? 1 : 0);
})();
