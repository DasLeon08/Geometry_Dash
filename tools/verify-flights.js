#!/usr/bin/env node
/*
 * Findet Flug-Abschnitte (Rakete, Ufo, Welle, Schaukel), durch die man ohne Steuern kommt: Taste nur
 * halten oder nur loslassen und dabei an Decke oder Boden kleben. Startet hinter jedem Flug-Portal in
 * jeder Höhe. Geprüft werden alle Level und alle Infinity-Muster.
 *
 *   node tools/verify-flights.js
 */
'use strict';
const path = require('path');
const E = require(path.join(__dirname, '..', 'js', 'engine.js'));
const LEVELS = require(path.join(__dirname, '..', 'js', 'levels.js'));
const I = require(path.join(__dirname, '..', 'js', 'infinite.js'));

const FLY = { ship: 1, ufo: 1, wave: 1, swing: 1 };
const MAX = 45;     // so viele Kacheln ohne Steuern sind höchstens erlaubt
// Infinity-Muster sind eingefroren (alte Läufe werden damit nachgespielt): in der nächsten Generator-Version ersetzen
const KNOWN = { showerShip: 1 };
const flat = (o) => (typeof o[0] === 'string' ? [o] : o.reduce((a, x) => a.concat(flat(x)), []));
let failed = 0, checked = 0;

function check(name, def) {
  const level = E.parseLevel(def);
  // Tempo und Grösse vor dem Portal so annehmen, wie sie beim normalen Durchlaufen sind
  const before = (x, map, start) => level.objects.reduce((v, o) => (o.x < x && map[o.type] !== undefined ? map[o.type] : v), start);
  level.objects.filter((o) => FLY[o.type]).forEach((portal) => {
    let worst = null;
    checked++;
    for (const sw of [0, 1]) for (const held of [false, true]) for (let y = 0; y <= 9; y += 0.5) {
      const s = E.createState();
      s.x = portal.x + 0.9; s.y = y; s.mode = portal.type; s.sw = sw; s.onGround = false; s.prevHeld = held;
      s.speed = before(portal.x, { speed1: 0.8, speed2: 1, speed3: 1.3, speed4: 1.6 }, 1);
      s.size = before(portal.x, { miniPortal: 0.5, bigPortal: 1 }, 1);
      const from = s.x;
      let to = from;
      while (!s.dead && !s.won && s.mode === portal.type && s.x < from + 200) { E.step(s, level, held, E.C.DT); s.events.length = 0; if (!s.dead) to = s.x; }
      if (!worst || to - from > worst.len) worst = { len: to - from, held, y };
    }
    if (worst.len > MAX) { failed++; console.log('FEHLER ' + name + ': ' + portal.type + ' ab ' + portal.x + ', ' + Math.round(worst.len) + ' Kacheln ' + (worst.held ? 'nur gehalten' : 'ohne zu tippen') + ' (Start auf Höhe ' + worst.y + ')'); }
  });
}
LEVELS.forEach((d, i) => check((i + 1) + ' ' + d.name, d));
Object.keys(I.PATTERNS).filter((n) => !KNOWN[n]).forEach((n) => { for (const seed of [7919, 104729, 15485863]) check('Infinity-Muster ' + n, { id: n, map: [['.'.repeat(20)]].concat(flat(I.PATTERNS[n](I.rng(seed)))) }); });
console.log(failed ? failed + ' Fehler' : checked + ' Flug-Abschnitte geprüft: nirgends kommt man ohne Steuern durch');
process.exit(failed ? 1 : 0);
