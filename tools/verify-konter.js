#!/usr/bin/env node
/*
 * Prüft das Boss-Duell (js/konter.js): Jeder Angriff ist ohne Treffer zu überstehen, auch 25 ms daneben, und das Gold am Schluss ist
 * erreichbar, auch genau in der Mitte. Danach spielt der Bot jeden Kampf ganz durch.   node tools/verify-konter.js
 */
'use strict';
const path = require('path');
const K = require(path.join(__dirname, '..', 'js', 'konter.js')), B = require('./konter-bot.js');
const { BOSS_NAMES } = { BOSS_NAMES: ['', 'Frostkönig', 'Glutkern', 'Störbild', 'Taktgeber', 'Stachelbold', 'Wandler', 'Sternschlund', 'Zeitfresser', 'Tiefenkrake', 'Zampano', 'Maestro', 'Mondkaiser'] };
let bad = 0;
const fail = (t) => { bad++; console.log('FEHLER ' + t); };
K.BOSSES.forEach((b, i) => {
  const name = BOSS_NAMES[b.kind], step = 30 / b.bpm;
  b.acts.forEach((list, ph) => list.forEach((act) => {
    const a = K.parse(act, step); a.balls.forEach((q) => { q.at += 1.25; });
    const golds = a.balls.filter(K.isGold), end = Math.max(...a.balls.map((q) => q.at)) + 0.15, what = name + ' Phase ' + (ph + 1) + ' „' + act + '“: ';
    if (golds.length !== 1 || !/g$|G$|[gG]\)$/i.test(act) || golds[0].at < Math.max(...a.balls.map((q) => q.at)) - 1e-6) fail(what + 'genau ein Gold am Schluss');
    if (!B.search(a.balls, 0, end, 0.025, null).ok) fail(what + 'nicht ohne Treffer zu schaffen');
    if (!B.search(a.balls, 0, end, 0.02, 'any').ok) fail(what + 'Gold nicht erreichbar');
    if (!B.search(a.balls, 0, end, 0.015, 'mid').ok) fail(what + 'Gold nicht genau in der Mitte erreichbar');
    // Hoch ankommende Kugeln treffen niemanden, der stehen bleibt; ohne Sprung geht nichts Tiefes vorbei
    const still = K.create(0); still.balls = a.balls.filter((q) => !K.isGold(q)).map((q) => ({ ...q })); still.last = 99; still.hearts = 99;
    const low = still.balls.some((q) => 'lfsdztbx'.includes(q.ty)); while (still.t < end + 0.5) K.step(still, 1 / 240, false);
    if (low !== still.hearts < 99) fail(what + (low ? 'man kommt ohne Springen durch' : 'trifft auch, wer stehen bleibt'));
  }));
  // ganze Kämpfe: einmal perfekt, einmal nur ungefähr (dann spielt der Boss zurück)
  const out = [];
  for (const soft of [false, true]) {
    const f = K.create(i); let n = 0, held = false;
    while (!f.over && f.t < 400) { if (n++ % 4 === 0) held = B.plan(f, { soft }); K.step(f, 1 / 240, held); f.ev.length = 0; }
    if (f.over !== 'win' || f.hearts < 3) fail(name + (soft ? ' (ungefähr)' : ' (perfekt)') + ': ' + (f.over || 'kein Ende') + ', Herzen ' + f.hearts);
    out.push(f.t.toFixed(0) + ' s, ' + f.perfect + '/' + f.hits + ' perfekt, Ballwechsel bis ' + f.rally);
  }
  console.log((name + '                ').slice(0, 14) + out.join('   |   '));
});
console.log(bad ? bad + ' Fehler' : 'Boss-Duell in Ordnung: ' + K.BOSSES.length + ' Bosse, alle Angriffe zu schaffen');
process.exit(bad ? 1 : 0);
