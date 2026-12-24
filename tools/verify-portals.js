#!/usr/bin/env node
/*
 * Prüft den Wechsel von Kugel, Schaukel und Spinne (drehen die Schwerkraft selbst um) zum Würfel
 * oder Roboter, in allen Leveln und in allen passenden Infinity-Mustern:
 *  1. niemand kommt mit verdrehter Schwerkraft heraus (sonst läuft man an der Decke ins Ziel),
 *  2. wer verdreht hineinfliegt, hat danach immer noch einen Weg (keine Sackgasse).
 *
 *   node tools/verify-portals.js
 */
'use strict';
const path = require('path');
const E = require(path.join(__dirname, '..', 'js', 'engine.js'));
const LEVELS = require(path.join(__dirname, '..', 'js', 'levels.js')).concat(require(path.join(__dirname, '..', 'js', 'feste-karten.js')));      // Welten und Fest-Level
const I = require(path.join(__dirname, '..', 'js', 'infinite.js'));

const OWN = { ball: 1, swing: 1, spider: 1 }, RUN = { cube: 1, robot: 1 };
const HOLD = 8;           // Entscheidung alle 8 Schritte (30 Mal pro Sekunde)
const WIDTH = 160;       // so viele verschiedene Zustände werden gleichzeitig verfolgt
const AHEAD = 12;         // so viele Kacheln muss man nach dem Portal noch schaffen können
const flat = (o) => (typeof o[0] === 'string' ? [o] : o.reduce((a, x) => a.concat(flat(x)), []));
const usesOwn = (map) => map.some((rows) => rows.some((r) => /[BXP]/.test(r)));
const key = (s) => [Math.round(s.y * 10), Math.round(s.vy), s.gs, s.mode, s.size, s.speed, s.prevHeld ? 1 : 0, s.onGround ? 1 : 0,
  s.buffer > 0 ? 1 : 0, s.sw, s.wl, Math.round(s.bub * 10), Math.round(s.dash * 10), s.twin ? Math.round(s.twin.y * 8) + '/' + s.twin.gs : ''].join('|');
const thin = (list, n) => (list.length <= n ? list : list.filter((_, i) => i % Math.ceil(list.length / n) === 0));

/** Alle Wege durch das Level: Zustände direkt nach dem Portal, getrennt nach zurückgesetzt und verdreht geblieben. */
function crossings(level) {
  const reset = new Map(), flipped = new Map();
  // hinter dem letzten Portal zurück zum Würfel oder Roboter gibt es nichts mehr zu finden
  const last = Math.max(0, ...level.objects.filter((o) => RUN[o.type]).map((o) => o.x)) + 2;
  let front = [E.createState()];
  while (front.length && front[0].x < last) {
    const next = new Map();
    for (const from of front) for (const held of [false, true]) {
      const s = E.cloneState(from);
      for (let i = 0; i < HOLD && !s.dead && !s.won; i++) {
        const mode = s.mode;
        E.step(s, level, held, E.C.DT);
        if (s.dead || !OWN[mode] || !RUN[s.mode] || s.twin) continue;
        const hit = s.gs === -1 ? flipped : s.vy === -E.C.PORTAL_DROP ? reset : null;
        const k = Math.round(s.x) + '|' + key(s);
        if (hit && !hit.has(k)) hit.set(k, E.cloneState(s));
      }
      if (s.dead || s.won) continue;
      s.used.forEach((id) => { if (level.objects[id].hb[2] < s.x - 1) s.used.delete(id); });
      const k = key(s);
      if (!next.has(k)) next.set(k, s);
    }
    front = thin([...next.values()], WIDTH);
  }
  return { reset: [...reset.values()], flipped: [...flipped.values()] };
}
/** Kommt man von hier aus noch AHEAD Kacheln weiter? Ein Weg genügt, darum Suche in die Tiefe. */
function escapes(from, level) {
  const goal = Math.min(from.x + AHEAD, level.length - 1);
  const open = [[from, 0]], seen = new Set();
  while (open.length) {
    const [f, depth] = open.pop();
    for (const held of [true, false]) {
      const s = E.cloneState(f);
      for (let i = 0; i < HOLD && !s.dead && !s.won; i++) E.step(s, level, held, E.C.DT);
      if (s.won || (!s.dead && s.x >= goal)) return true;
      const k = depth + '|' + key(s);
      if (!s.dead && !seen.has(k)) { seen.add(k); open.push([s, depth + 1]); }
    }
  }
  return false;
}
const spot = (s) => s.x.toFixed(1) + '/' + s.y.toFixed(1);
function report(name, found, traps) {
  const lines = [];
  if (found.flipped.length) lines.push('FEHLER ' + name + ': ' + found.flipped.length + ' Mal verdreht aus dem Portal, z. B. bei ' + spot(found.flipped[0]));
  if (traps.length) lines.push('FEHLER ' + name + ': ' + traps.length + ' Sackgassen nach dem Portal, z. B. ' + traps[0]);
  return { ok: !lines.length, seen: found.reset.length, text: lines.join('\n') };
}
function job(j) {
  if (j.level !== undefined) {
    const def = LEVELS[j.level], level = E.parseLevel(def), found = crossings(level);
    return report((j.level + 1) + ' ' + def.name, found, thin(found.reset, 80).filter((s) => !escapes(s, level)).map(spot));
  }
  // Infinity: das Muster einmal durchsuchen, danach jedes andere Muster direkt anhängen
  const start = [['.'.repeat(20)]].concat(flat(I.PATTERNS[j.pattern](I.rng(j.seed))));
  const found = crossings(E.parseLevel({ id: 'p', map: start })), traps = [];
  const states = thin(found.reset, 16);
  states.forEach((s) => s.used.clear());
  Object.keys(I.PATTERNS).forEach((name, n) => {
    const level = E.parseLevel({ id: 'p', map: start.concat(flat(I.PATTERNS[name](I.rng(j.seed + n)))) });
    states.forEach((s) => { if (!escapes(s, level)) traps.push('vor ' + name + ' bei ' + spot(s)); });
  });
  return report('Infinity-Muster ' + j.pattern, found, traps);
}
module.exports = { job };
if (require.main !== module) return;

(async () => {
  const jobs = [];
  LEVELS.forEach((d, i) => { if (usesOwn(d.map)) jobs.push({ level: i }); });
  const levels = jobs.length;
  Object.keys(I.PATTERNS).forEach((name) => { for (const seed of [7919, 104729]) if (usesOwn(flat(I.PATTERNS[name](I.rng(seed))))) jobs.push({ pattern: name, seed }); });
  const results = await require('./pool.js').map(__filename, 'job', jobs);
  results.forEach((r) => { if (!r.ok) console.log(r.text); });
  const failed = results.filter((r) => !r.ok).length, seen = results.reduce((a, r) => a + r.seen, 0);
  console.log(failed ? failed + ' Fehler' : 'Portale in Ordnung: ' + levels + ' Level und ' + (jobs.length - levels) + ' Infinity-Muster, ' + seen + ' Mal verdreht hinein, immer am Boden und mit Ausweg heraus');
  process.exit(failed || !seen ? 1 : 0);
})();
