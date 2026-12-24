#!/usr/bin/env node
/*
 * Prüft, ob jedes Level schaffbar ist.
 * Sucht per Breitensuche über alle Eingabefolgen (gedrückt / nicht gedrückt),
 * wobei sich die Eingabe nur alle DECISION Frames ändern darf. Mit 30
 * Entscheidungen pro Sekunde ist ein Level damit auch für Menschen fair.
 *
 *   node tools/verify-levels.js            # alle Level (auf allen Prozessorkernen)
 *   node tools/verify-levels.js 2          # nur Level 2
 *   node tools/verify-levels.js 51-62      # Bereich
 *   DECISION_HZ=20 node tools/verify-levels.js
 *
 * Die Suche merkt sich höchstens maxStates Zustände pro Schritt. Ein gefundener Weg ist
 * immer ein gültiger Beweis, darum wird zuerst mit wenig Zuständen gesucht (schnell) und
 * nur bei Misserfolg oder fehlenden Münzen nochmal gründlich.
 */
'use strict';
const path = require('path');
const E = require(path.join(__dirname, '..', 'js', 'engine.js'));
const LEVELS = require(path.join(__dirname, '..', 'js', 'levels.js'));

const HZ = Number(process.env.DECISION_HZ || 30);
const SUBSTEPS = Math.round(1 / E.C.DT / HZ);
const QUICK_STATES = 500;
const MAX_STATES = 4000;

function key(s, level, q) {
  const used = [];
  s.used.forEach((id) => { if (level.objects[id].hb[2] >= s.x - 0.5) used.push(id); });
  const w = s.twin;
  let twin = '';
  if (w) {
    twin = [Math.round(w.y * 40 / q), Math.round(w.vy * 4 / q), w.gs, w.mode, Math.round(w.boost * 100), Math.round(w.dash * 30), Math.round(w.bub * 30), w.zg, w.star, w.onGround ? 1 : 0, w.buffer > 0 ? 1 : 0].join('/');
    w.used.forEach((id) => { if (level.objects[id].hb[2] >= s.x - 0.5) used.push('w' + id); });
  }
  return [
    Math.round(s.y * 40 / q), Math.round(s.vy * 4 / q), s.gs, s.mode, s.size, s.speed, Math.round(s.boost * 100),
    s.prevHeld ? 1 : 0, s.onGround ? 1 : 0, s.buffer > 0 ? 1 : 0, Math.round(s.dash * 30), s.sw, s.wind, s.wl, Math.round(s.bub * 30), s.zg, s.star, s.key, twin,
    s.coins.size, used.join('.'),
  ].join('|');
}

/** Benutzte Ringe, die weit hinter der Figur liegen, vergessen (macht lange Strecken viel schneller). */
function forget(used, level, x) {
  if (used.size) used.forEach((id) => { if (level.objects[id].hb[2] < x - 1) used.delete(id); });
}

function verify(def) {
  const quick = search(def, QUICK_STATES);
  if (quick.ok && quick.coins === quick.coinCount) return quick;
  const full = search(def, MAX_STATES);
  return full.ok || !quick.ok ? full : quick;
}
/** Lösung als abspielbarer Lauf { h0, t } (für Engine.runReplay oder NeonHop.demo). */
function solve(def) {
  for (const max of [QUICK_STATES, MAX_STATES]) {
    const r = search(def, max, true);
    if (r.ok && (r.coins === r.coinCount || max === MAX_STATES)) {
      const keys = [];
      for (let p = r.path; p; p = p.prev) keys.push(p.held);
      keys.reverse();
      const t = [];
      keys.forEach((h, i) => { if (i && h !== keys[i - 1]) t.push(i * SUBSTEPS); });
      return { h0: keys[0], t };
    }
  }
  return null;
}
function search(def, maxStates, track) {
  const level = E.parseLevel(def);
  let frontier = [E.createState()];
  let furthest = 0;
  let best = null;
  let steps = 0;
  while (frontier.length) {
    const next = new Map();
    for (const st of frontier) {
      for (const held of [false, true]) {
        const s = E.cloneState(st);
        if (track) s.path = { prev: st.path || null, held };
        for (let i = 0; i < SUBSTEPS && !s.dead && !s.won; i++) E.step(s, level, held, E.C.DT);
        if (s.dead) continue;
        furthest = Math.max(furthest, s.x);
        forget(s.used, level, s.x);
        if (s.twin) forget(s.twin.used, level, s.x);
        if (s.won) {
          if (!best || s.coins.size > best.coins.size) best = s;
          continue;
        }
        const k = key(s, level, 1);
        if (!next.has(k)) next.set(k, s);
      }
    }
    frontier = Array.from(next.values());
    // Zu viele Zustände: gröber rastern (erhält die Vielfalt der Positionen),
    // dabei Zustände mit mehr Münzen bevorzugen.
    for (let q = 2; frontier.length > maxStates; q *= 2) {
      const coarse = new Map();
      for (const s of frontier) {
        const k = key(s, level, q).replace(/\|\d+\|[^|]*$/, '');
        const prev = coarse.get(k);
        if (!prev || s.coins.size > prev.coins.size) coarse.set(k, s);
      }
      frontier = Array.from(coarse.values());
    }
    steps++;
  }
  return {
    ok: !!best,
    path: best ? best.path : null,
    furthest,
    length: level.length,
    coins: best ? best.coins.size : 0,
    missing: best ? level.objects.filter((o) => o.type === 'coin' && !best.coins.has(o.id)).map((o) => '(' + o.x + ',' + o.y + ')') : [],
    coinCount: level.coinCount,
    seconds: level.length / E.C.SPEED,
  };
}

function snippet(def, x) {
  const level = E.parseLevel(def);
  const from = Math.max(0, Math.floor(x) - 14);
  const to = Math.floor(x) + 10;
  const rev = {};
  Object.keys(E.CHAR_TYPES).forEach((ch) => { rev[E.CHAR_TYPES[ch]] = ch; });
  const lines = [];
  for (let y = E.C.ROOF - 1; y >= 0; y--) {
    let line = '';
    for (let cx = from; cx <= to; cx++) {
      const o = level.objects.find((ob) => ob.x === cx && ob.y === y);
      line += o ? rev[o.type] : (cx === Math.floor(x) ? ':' : '.');
    }
    lines.push('   ' + String(y).padStart(2) + ' ' + line);
  }
  lines.push('      x=' + from + ' … ' + to + '   (":" = weiteste erreichte Spalte)');
  return lines.join('\n');
}

module.exports = { verify, solve, snippet };

/** Ein Level prüfen; Ergebnis als Text (läuft auch in einem Worker). */
function report(i) {
  const def = LEVELS[i];
  const t0 = Date.now();
  const r = verify(def);
  const ms = Date.now() - t0;
  const name = (i + 1) + '. ' + def.name;
  if (!r.ok) {
    return { ok: false, text: 'FEHLER ' + name + ': nicht schaffbar, weiteste Position x=' + r.furthest.toFixed(2) + ' von ' + r.length + '\n' + snippet(def, r.furthest) };
  }
  let text = 'OK    ' + name + '  (' + r.length + ' Kacheln, ' + r.seconds.toFixed(1) + ' s, Münzen ' + r.coins + '/' + r.coinCount + ', ' + ms + ' ms)';
  const all = r.coins === r.coinCount;
  if (!all) text += '\n      Warnung: nicht alle Münzen erreichbar, es fehlen ' + r.missing.join(' ');
  return { ok: all, text };
}
module.exports.report = report;
if (require.main !== module) return;

(async () => {
  const m = /^(\d+)(?:-(\d+))?$/.exec(process.argv[2] || '');
  const from = m ? Number(m[1]) : 1, to = m ? Number(m[2] || m[1]) : LEVELS.length;
  const jobs = LEVELS.map((d, i) => i).filter((i) => i + 1 >= from && i + 1 <= to);
  const results = await require('./pool.js').map(__filename, 'report', jobs);
  results.forEach((r) => console.log(r.text));
  const failed = results.filter((r) => !r.ok).length;
  console.log(failed ? failed + ' Level mit Fehlern' : 'Alle ' + results.length + ' Level schaffbar, alle Münzen erreichbar');
  process.exit(failed ? 1 : 0);
})();
