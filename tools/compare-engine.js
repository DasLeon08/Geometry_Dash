#!/usr/bin/env node
/*
 * Vergleicht js/engine.js Schritt für Schritt mit einer älteren Version: gespeicherte Läufe
 * (eigene Level, Online-Level, Infinity) müssen nach Änderungen an der Physik gleich bleiben.
 *
 *   git show <commit>:js/engine.js > /tmp/alt-engine.js
 *   node tools/compare-engine.js /tmp/alt-engine.js
 */
'use strict';
const path = require('path');
const fs = require('fs');
const NEW = require(path.join(__dirname, '..', 'js', 'engine.js'));
const LEVELS = require(path.join(__dirname, '..', 'js', 'levels.js'));
const I = require(path.join(__dirname, '..', 'js', 'infinite.js'));
if (!process.argv[2] || !fs.existsSync(process.argv[2])) { console.log('Aufruf: node tools/compare-engine.js <alte engine.js>'); process.exit(2); }
const OLD = require(path.resolve(process.argv[2]));
const known = new Set(Object.keys(OLD.CHAR_TYPES).concat('.', ' '));
const FIELDS = ['x', 'y', 'vy', 'gs', 'mode', 'boost', 'size', 'speed', 'onGround', 'buffer', 'dead', 'won'];

let z = 4711;
const rnd = () => { z = (z * 1103515245 + 12345) % 2147483648; return z / 2147483648; };
const OWN = { ball: 1, swing: 1, spider: 1 }, RUN = { cube: 1, robot: 1 };
let steps = 0, diff = 0, skipped = 0, resets = 0;
function compare(name, map) {
  if (!map.every((rows) => rows.every((r) => [...r].every((c) => known.has(c))))) { skipped++; return; }
  const a = OLD.parseLevel({ id: name, map }), b = NEW.parseLevel({ id: name, map });
  for (let k = 0; k < 8; k++) {
    const s = OLD.createState(), t = NEW.createState();
    // an verschiedenen Stellen beginnen, damit alle Abschnitte drankommen
    s.x = t.x = k ? Math.floor(rnd() * a.length * 0.95) : 0;
    let held = false, next = 0;
    for (let i = 0; i < 1500; i++) {
      if (i === next) { held = !held; next = i + 5 + Math.floor(rnd() * 70); }
      const from = s.mode;
      OLD.step(s, a, held, OLD.C.DT); NEW.step(t, b, held, NEW.C.DT);
      steps++;
      // Einzige gewollte Änderung (5.1): wer sich selbst verdreht hat, läuft nach dem Würfel-Portal am Boden
      if (OWN[from] && RUN[s.mode] && s.gs === -1 && !s.twin && t.gs === 1 && t.vy === -NEW.C.PORTAL_DROP) {
        resets++;
        t.gs = s.gs; t.vy = s.vy; t.onGround = s.onGround;    // angleichen und den Rest weiter vergleichen
      }
      if (FIELDS.some((f) => s[f] !== t[f]) || s.coins.size !== t.coins.size || s.events.join() !== t.events.join()) {
        diff++;
        console.log('FEHLER ' + name + ' Schritt ' + i + ': ' + FIELDS.map((f) => f + ' ' + s[f] + '/' + t[f]).join(', '));
        break;
      }
      s.events.length = 0; t.events.length = 0;
      // Tod nur melden, dann weiterfliegen: so werden mehr Objekte verglichen
      if (s.dead) { s.dead = t.dead = false; }
      if (s.won) break;
    }
  }
}
LEVELS.forEach((d) => compare(d.id, d.map));
for (let k = 1; k <= 40; k++) {
  const gen = I.create(k * 7919, 1), map = [];
  while (gen.length < 1500) gen.next().rows.forEach((r) => map.push(r));
  compare('seed' + k, map);
}
console.log(steps + ' Schritte verglichen, ' + diff + ' Unterschiede' + (resets ? ', ' + resets + ' Mal gewollt: Schwerkraft am Würfel-Portal zurückgesetzt' : '') + (skipped ? ' (' + skipped + ' Level mit neuen Objekten übersprungen)' : ''));
process.exit(diff ? 1 : 0);
