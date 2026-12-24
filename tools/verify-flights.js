#!/usr/bin/env node
/*
 * Findet Flug-Abschnitte (Rakete, Ufo, Welle, Schaukel), durch die man ohne Steuern kommt: Taste nur
 * halten oder nur loslassen und dabei an Decke oder Boden kleben. Startet hinter jedem Flug-Portal in
 * jeder Höhe und danach alle 3 Kacheln am Boden und an der Decke (man kann auch erst später hinabsinken). Geprüft werden alle Level und alle Infinity-Muster.
 *
 *   node tools/verify-flights.js
 */
'use strict';
const path = require('path');
const E = require(path.join(__dirname, '..', 'js', 'engine.js'));
const LEVELS = require(path.join(__dirname, '..', 'js', 'levels.js')).concat(require(path.join(__dirname, '..', 'js', 'feste-karten.js')));      // Welten und Fest-Level
const I = require(path.join(__dirname, '..', 'js', 'infinite.js'));

const FLY = { ship: 1, ufo: 1, wave: 1, swing: 1 };
const MAX = 45;     // so viele Kacheln ohne Steuern sind vom Portal an höchstens erlaubt
const MID = 50;     // … mitten im Flug etwas mehr: Sinken und der Tunnel am Ende zählen mit
// Infinity-Muster sind eingefroren (alte Läufe werden damit nachgespielt): in der nächsten Generator-Version ersetzen
const KNOWN = { showerShip: 1, shipLiftFast: 1 };
const flat = (o) => (typeof o[0] === 'string' ? [o] : o.reduce((a, x) => a.concat(flat(x)), []));
let checked = 0;

/** Liefert die gefundenen Fehler als Text. */
function check(name, def) {
  const bad = [];
  const level = E.parseLevel(def);
  // Tempo und Grösse vor dem Portal so annehmen, wie sie beim normalen Durchlaufen sind
  const before = (x, map, start) => level.objects.reduce((v, o) => (o.x < x && map[o.type] !== undefined ? map[o.type] : v), start);
  level.objects.filter((o) => FLY[o.type]).forEach((portal) => {
    let worst = null;
    checked++;
    const size = before(portal.x, { miniPortal: 0.5, bigPortal: 1 }, 1);
    const next = level.objects.find((o) => E.MODE_PORTALS[o.type] && o.x > portal.x);
    const starts = [];
    for (let y = 0; y <= 9; y += 0.5) starts.push([portal.x + 0.9, y]);
    for (let x = portal.x + 4; x < (next ? next.x : level.length) - MAX; x += 3) starts.push([x, 0], [x, E.C.ROOF - size]);
    for (const sw of [0, 1]) for (const held of [false, true]) for (const [x, y] of starts) {
      const s = E.createState();
      s.x = x; s.y = y; s.mode = portal.type; s.sw = sw; s.onGround = false; s.prevHeld = held;
      s.speed = before(x, { speed1: 0.8, speed2: 1, speed3: 1.3, speed4: 1.6 }, 1);
      s.size = size;
      s.wl = level.objects.reduce((v, o) => (o.x < x && o.type === 'waterIn' ? o.y + 1 : o.x < x && o.type === 'waterOut' ? 0 : v), 0);     // Wasserstand an dieser Stelle
      const from = s.x;
      let to = from;
      while (!s.dead && !s.won && s.mode === portal.type && s.x < from + 200) { E.step(s, level, held, E.C.DT); s.events.length = 0; if (!s.dead) to = s.x; }
      const over = to - from - (x > portal.x + 1 ? MID : MAX);
      if (!worst || over > worst.over) worst = { len: to - from, over, held, y, x };
    }
    if (worst.over > 0) bad.push('FEHLER ' + name + ': ' + portal.type + ' ab ' + Math.round(worst.x) + ', ' + Math.round(worst.len) + ' Kacheln ' + (worst.held ? 'nur gehalten' : 'ohne zu tippen') + ' (Start auf Höhe ' + worst.y + ')');
  });
  return bad;
}
module.exports = { check };
if (require.main !== module) return;

let failed = 0;
const say = (list) => list.forEach((l) => { failed++; console.log(l); });
LEVELS.forEach((d, i) => say(check((i + 1) + ' ' + d.name, d)));
Object.keys(I.PATTERNS).filter((n) => !KNOWN[n]).forEach((n) => { for (const seed of [7919, 104729, 15485863]) say(check('Infinity-Muster ' + n, { id: n, map: [['.'.repeat(20)]].concat(flat(I.PATTERNS[n](I.rng(seed)))) })); });
console.log(failed ? failed + ' Fehler' : checked + ' Flug-Abschnitte geprüft: nirgends kommt man ohne Steuern durch');
process.exit(failed ? 1 : 0);
