#!/usr/bin/env node
/*
 * Prüft den Infinity-Generator (js/infinite.js):
 *  1. jedes Muster (jede Variante) einzeln ist schaffbar,
 *  2. viele zufällige Seeds sind auf einer langen Strecke schaffbar,
 *  3. derselbe Seed ergibt dieselbe Strecke, und runReplay ist deterministisch.
 *
 *   node tools/verify-infinite.js            # alle Muster und 4 Seeds
 *   SEEDS=200 LEN=3000 node tools/verify-infinite.js
 */
'use strict';
const path = require('path');
const I = require(path.join(__dirname, '..', 'js', 'infinite.js'));
const { verify, snippet } = require('./verify-levels.js');

const SEEDS = Number(process.env.SEEDS || 4);
const LEN = Number(process.env.LEN || 2000);
const flat = (out) => (typeof out[0] === 'string' ? [out] : out.reduce((a, x) => a.concat(x && x.length ? flat(x) : []), []));

/** 1. Ein Muster mit allen Varianten (Zufall über viele Seeds abdecken). */
function pattern(name) {
  const seen = new Set();
  const lines = [];
  for (let k = 1; k <= 40; k++) {
    const map = [['.'.repeat(20)]].concat(flat(I.PATTERNS[name](I.rng(k * 7919))));
    const key = JSON.stringify(map);
    if (seen.has(key)) continue;
    seen.add(key);
    const r = verify({ id: name, map });
    if (!r.ok) lines.push('FEHLER Muster ' + name + ' (Variante ' + seen.size + '), weiteste Position ' + r.furthest.toFixed(2) + '\n' + snippet({ id: name, map }, r.furthest));
  }
  return { ok: !lines.length, text: lines.length ? lines.join('\n') : 'OK     Muster ' + name + ' (' + seen.size + ' Varianten)' };
}
/** 2. Ein Seed auf langer Strecke. */
function course(seed, version) {
  const gen = I.create(seed, version);
  const map = [];
  while (gen.length < (version > 1 ? LEN + 800 : LEN)) gen.next().rows.forEach((rows) => map.push(rows));
  const t0 = Date.now();
  const r = verify({ id: 'seed' + seed, map });
  if (!r.ok) return { ok: false, text: 'FEHLER Seed ' + seed + ' (v' + version + '): weiteste Position ' + r.furthest.toFixed(2) + ' von ' + r.length + '\n' + snippet({ id: 's', map }, r.furthest) };
  return { ok: true, text: 'OK     Seed ' + seed + ' v' + version + ' (' + r.length + ' Kacheln, ' + (Date.now() - t0) + ' ms)' };
}
function job(j) { return j.pattern ? pattern(j.pattern) : course(j.seed, j.v); }
module.exports = { job };
if (require.main !== module) return;

(async () => {
  const jobs = Object.keys(I.PATTERNS).map((p) => ({ pattern: p }));
  // ältere Versionen sind eingefroren (siehe unten), darum reichen dort wenige Seeds
  for (let i = 0; i < SEEDS; i++) jobs.push({ seed: (i * 2654435761) >>> 0 || 1, v: i % 4 === 3 ? 4 : 5 });
  const results = await require('./pool.js').map(__filename, 'job', jobs);
  results.forEach((r) => console.log(r.text));
  let failed = results.filter((r) => !r.ok).length;

  // 3. Gleicher Seed = gleiche Strecke; Nachspielen ist deterministisch
  const a = I.create(123, 5), b = I.create(123, 5);
  let same = true;
  for (let i = 0; i < 60; i++) if (JSON.stringify(a.next()) !== JSON.stringify(b.next())) same = false;
  const rep = { h0: false, t: [100, 140, 400, 430, 900, 940] };
  const r1 = I.runReplay(5, rep, 0, 2), r2 = I.runReplay(5, rep, 0, 2);
  if (!same || r1.distance !== r2.distance) { failed++; console.log('FEHLER Determinismus'); } else console.log('OK     gleicher Seed = gleiche Strecke, Nachspielen gleich (' + r1.distance + ')');

  // 4. Alte Versionen dürfen sich nie ändern: der Server spielt alte Läufe damit nach
  const FROZEN = { 1: 'd6df3a9c9380eab714160529', 2: '743928efdd8ce2da13421e4c', 3: 'fe7a0a287a0d9baf5db10b6c', 4: '7e717ff0529ebbff866621a0', 5: '33a867d951d7c0adf96fe958', 6: '95819eda16c14d9c126b4fff' };
  Object.keys(FROZEN).forEach((v) => {
    const h = require('crypto').createHash('sha256');
    for (let k = 1; k <= 40; k++) { const g = I.create(k * 104729, Number(v)); while (g.length < 3000) g.next().rows.forEach((rows) => h.update(rows.join('/') + '|')); }
    const got = h.digest('hex').slice(0, 24), same2 = got === FROZEN[v];
    if (!same2) failed++;
    console.log((same2 ? 'OK     ' : 'FEHLER ') + 'Generator Version ' + v + (same2 ? ' ist unverändert' : ' hat sich geändert (' + got + '). Für neue Muster eine neue Version anlegen!'));
  });

  console.log(failed ? failed + ' Fehler' : 'Infinity-Generator in Ordnung');
  process.exit(failed ? 1 : 0);
})();
