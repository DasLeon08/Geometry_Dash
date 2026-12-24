#!/usr/bin/env node
/*
 * Ergeben die Level Sinn? verify-levels.js prüft nur, ob sie schaffbar sind; hier geht es um das Drumherum:
 *
 *   Härte       Wie genau muss man tippen? Für jeden Tastendruck einer Lösung wird gemessen, wie viel früher oder
 *               später er kommen dürfte (Fenster). Daraus: wie viele Versuche braucht jemand, der auf 1/28 s genau
 *               tippt? Das muss zur angegebenen Schwierigkeit passen und in jeder Welt ungefähr ansteigen.
 *   Leerlauf    längste Strecke, auf der man gar nichts tun muss
 *   Blindfalle  Gefahr so kurz hinter Portal, Teleport oder Tempo-Wechsel, dass man nicht reagieren kann
 *   Unsinn      Stacheln in Blöcken, Dinge, die niemand erreicht, doppelte Namen oder Lieder, Level, die sich gleichen
 *
 *   node tools/audit-levels.js             # alle Level (ein paar Minuten)
 *   node tools/audit-levels.js 101-112     # Bereich
 *   LANG=1 node tools/audit-levels.js 40   # mit den fünf engsten Stellen
 */
'use strict';
const path = require('path');
const E = require(path.join(__dirname, '..', 'js', 'engine.js'));
const LEVELS = require(path.join(__dirname, '..', 'js', 'levels.js')).concat(require(path.join(__dirname, '..', 'js', 'feste-karten.js')));      // hinter den Welten: Fest-Level (139–144)
const { solve } = require('./verify-levels.js');

const SIGMA = 1 / 28;                     // so genau tippt ein geübter Mensch (Sekunden, Standardabweichung)
const AHEAD = 18;                         // so viele Kacheln muss es danach noch weitergehen
// Versuche, die ein Level ungefähr brauchen darf: [mindestens, höchstens] je Schwierigkeit
const RANGE = { 1: [1, 3.2], 2: [1.1, 9], 3: [1.4, 40], 4: [2.2, 400] };

const phi = (z) => { const t = 1 / (1 + 0.2316419 * z), d = 0.3989423 * Math.exp(-z * z / 2); return 1 - d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); };

const run1 = (s, level, h) => { E.step(s, level, h, E.C.DT); s.events.length = 0; };
/** Geht es ab hier noch bis goal? Suche in die Tiefe mit 30 Entscheidungen pro Sekunde. */
function goesOn(s0, level, goal, tries, grid, phase) {
  const open = [[s0, 0]], seen = new Set();
  let n = 0;
  while (open.length && n < (tries || 360)) {
    const [f, depth] = open.pop();
    for (const h of [!f.prevHeld, f.prevHeld]) {
      const s = E.cloneState(f);
      n++;
      for (let q = depth === 0 && phase ? phase : 0; q < (grid || 8) && !s.dead && !s.won; q++) run1(s, level, h);
      if (s.won || (!s.dead && s.x >= goal)) return true;
      if (s.dead) continue;
      const key = depth + '|' + Math.round(s.y * 12) + '|' + Math.round(s.vy) + '|' + s.gs + s.mode + (s.onGround ? 1 : 0) + h + s.sw + (s.twin ? Math.round(s.twin.y * 8) : '') + Math.round(s.bub * 10) + '|' + Math.round(s.dash * 10);
      if (!seen.has(key)) { seen.add(key); open.push([s, depth + 1]); }
    }
  }
  return false;
}
/** So weit kommt man mit unveränderter Taste (höchstens bis max). */
function reach(s0, level, h, max) {
  const s = E.cloneState(s0);
  while (!s.dead && !s.won && s.x < max) run1(s, level, h);
  return s.won ? max : s.x;
}
// Rakete und Welle steuert man mit Halten und Loslassen; sonst zählt das Antippen (mit kurzer oder langer Dauer)
const HOLDERS = { ship: 1, wave: 1 };
const HOLDS = { robot: [8, 24, 48], cube: [14, 200], default: [14] };
/**
 * Vernünftiger Spieler: wartet, solange nichts passiert. Führt Nichtstun in den Tod, sucht er alle Zeitpunkte, zu
 * denen ein Tipp hilft und es danach weitergeht, und nimmt die Mitte des breitesten Bereichs.
 */
function play(level, def) {
  // Rettungsanker, falls er sich verrannt hat: Zustände einer gefundenen Lösung (Suchen dauert, darum erst bei Bedarf)
  let track = null;
  const rescue = () => {
    if (track) return track;
    track = [];
    const rep = solve(def), s = E.createState();
    if (!rep) return track;
    let held = rep.h0, k = 0, step = 0;
    s.prevHeld = held;
    while (!s.dead && !s.won) { while (k < rep.t.length && rep.t[k] === step) { held = !held; k++; } if (step % 12 === 0) track.push(E.cloneState(s)); run1(s, level, held); step++; }
    return track;
  };

  /** Tipp ausführen: liefert den Zustand danach (oder null). hold = 0: umschalten und so lassen. */
  function act(c, h, hold) {
    const d = E.cloneState(c);
    if (!hold) { run1(d, level, !h); return d.dead ? null : d; }
    for (let q = 0; q < hold && !d.dead && !d.won; q++) { run1(d, level, true); if (hold > 100 && q > 14 && !(d.dash > 0)) break; }
    if (!d.dead && !d.won) run1(d, level, false);
    return d.dead ? null : d;
  }
  /** Bis zur nächsten Gefahr laufen; liefert das breiteste Fenster für den nächsten Tipp. */
  function stage(s0) {
    const s = E.cloneState(s0);
    for (let guard = 0; guard < 400; guard++) {
      if (s.won) return { won: true, from: s0.x, late: s.time - s0.time - 32 / E.C.SPEED };
      const holder = HOLDERS[s.mode] && !(s.bub > 0), h = holder ? s.prevHeld : false;
      const v = s.speed, far = s.x + 24 * v, die = reach(s, level, h, far);
      if (die >= far - 0.01 || die >= level.length - 0.5) { const to = Math.min(level.length + 1, s.x + 5); while (!s.dead && !s.won && s.x < to) run1(s, level, h); continue; }
      // mögliche Zeitpunkte bis zum Tod, höchstens die letzten 1,3 Sekunden davor
      const at = [], c = E.cloneState(s), start = die - 1.3 * E.C.SPEED * v;
      for (let i = 0; !c.dead && c.x < die; i++) { if (c.x >= start && i % 4 === 0) at.push(E.cloneState(c)); run1(c, level, h); }
      const late = c.time - s0.time;
      let best = null;
      // lange halten hilft nur bei Sprint-Ringen (und beim Roboter)
      const dash = s.mode === 'robot' || level.objects.some((o) => o.type === 'orbDash' && o.x > start - 2 && o.x < die + 6);
      const holds = holder ? [0] : (HOLDS[s.mode] || HOLDS.default).filter((q) => q < 100 || dash);
      for (const hold of holds) {
        const memo = new Array(at.length);
        const ok = (q) => {
          if (q < 0 || q >= at.length) return false;
          if (memo[q] === undefined) {
            const m = HOLDERS[at[q].mode] && !(at[q].bub > 0), d = act(at[q], h, m ? 0 : hold || 14);
            memo[q] = !!d && (d.won || ((reach(d, level, d.prevHeld, die + 3) > die + 0.6 || reach(act(d, d.prevHeld, m ? 0 : 14) || d, level, false, die + 3) > die + 0.6 || goesOn(d, level, die + 1.5, 120)) && goesOn(d, level, Math.max(die + 1, at[q].x + AHEAD * v))));
          }
          return memo[q];
        };
        for (let q = 0; q < at.length; q += 3) {
          if (!ok(q)) continue;
          let a = q, e = q;
          while (ok(a - 1)) a--;
          while (ok(e + 1)) e++;
          if (!best || e - a > best.e - best.a) best = { a, e, hold };
          q = e + 1 - (e + 1) % 3;
        }
      }
      if (!best) return { stuck: true, x: s.x, die, from: s0.x, late };
      return { at, best, h, die, from: s0.x, late, w: (best.e - best.a + 1) * 4 * E.C.DT, x: at[(best.a + best.e) >> 1].x };
    }
    return { stuck: true, x: s.x, die: s.x, from: s0.x };
  }
  /** Zweitmeinung zu sehr engen Stellen: geht es auch mit nur 10 (oder 15) Entscheidungen pro Sekunde, egal wann man anfängt? */
  function recheck(w, x) {
    const from = past.filter((q) => q.x < x - 9).pop() || past[0];
    for (const [grid, ms] of [[24, 0.1], [16, 0.067]]) if (w < ms && [0, 1, 2].filter((q) => goesOn(from, level, Math.min(level.length, x + 9), 3000, grid, Math.round(grid / 3 * q))).length >= 2) return ms;
    return w;
  }
  const past = [E.createState()];
  const windows = [], stuck = [], idle = { len: 0, x: 0 };
  const rest = (q) => { const len = q.late || 0; if (q.from > 20 && q.from < level.length - 45 && len > idle.len) { idle.len = len; idle.x = q.from; } };
  let now = stage(E.createState());
  for (let guard = 0; guard < 600 && !now.won; guard++) {
    rest(now);
    if (now.stuck) {
      stuck.push(Math.round(now.x));
      const next = rescue().find((q) => q.x > Math.max(now.die, now.x) + 1.5 && (q.onGround || q.mode !== 'cube'));
      if (!next) break;
      now = stage(next);
      continue;
    }
    const { a, e, hold } = now.best, go = (f) => { const c = now.at[a + Math.round((e - a) * f)], m = HOLDERS[c.mode] && !(c.bub > 0), d = act(c, now.h, m ? 0 : hold || 14); return d ? stage(d) : { stuck: true, x: c.x, die: c.x }; };
    let then = go(0.5);
    // Wird es danach eng, lieber etwas früher oder später tippen
    const near = (q) => q.stuck || (!q.won && q.w < 0.12 && q.x < now.x + 14);
    if (near(then) && e - a > 2) for (const f of [0.25, 0.75, 0.1, 0.9]) {
      const q = go(f);
      if (q.won || (!q.stuck && (then.stuck || q.w > then.w + 0.01))) then = q;
      if (!near(then)) break;
    }
    const w = now.w < 0.09 ? recheck(now.w, now.x) : now.w;
    past.push(now.at[0]);
    windows.push({ w, x: now.x, p: 2 * (1 - phi(w / 2 / SIGMA)) });
    now = then;
  }
  if (now.won) rest(now);
  // mehrere Tipps an derselben Stelle (Höhlen) sind eine Schwierigkeit, nicht mehrere
  for (let q = windows.length - 1; q > 0; q--) if (windows[q].x - windows[q - 1].x < 1.5) { if (windows[q].w < windows[q - 1].w) windows[q - 1] = windows[q]; windows.splice(q, 1); }
  return { windows, stuck, idle, done: !!now.won };
}

function audit(i) {
  const def = LEVELS[i], noCoins = Object.assign({}, def, { map: def.map.map((rows) => rows.map((r) => r.replace(/c/g, '.'))) });
  const level = E.parseLevel(noCoins), notes = [], out = { i, name: def.name, world: def.world, diff: def.difficulty, notes };

  // ----- Härte -----
  const { windows, stuck, idle, done } = play(level, noCoins);
  if (!done) notes.push('Prüf-Spieler kommt nicht ans Ziel');
  const pass = windows.reduce((m, q) => m * (1 - Math.min(0.9, q.p)), 1);
  out.tries = 1 / Math.max(1e-6, pass);
  // Stelle als Abschnitt + Abstand angeben, dann findet man sie in der Karte
  const place = (x) => { let at = 0; for (let k = 0; k < def.map.length; k++) { const w = Math.max.apply(null, def.map[k].map((r) => r.length)); if (x < at + w) return Math.round(x) + ' (Abschnitt ' + (k + 1) + ' +' + Math.round(x - at) + ')'; at += w; } return String(Math.round(x)); };
  out.tight = windows.slice().sort((a, b) => a.w - b.w).slice(0, 5).map((q) => Math.round(q.w * 1000) + ' ms bei ' + place(q.x));
  out.taps = windows.length; out.stuck = stuck;

  out.idle = idle.len; out.idleAt = idle.x;

  // ----- Blindfallen: erste Gefahr nach einem Wechsel -----
  const JUMPS = { teleIn: 0.32, twinPortal: 0.5 };
  Object.keys(E.MODE_PORTALS).forEach((m) => { JUMPS[m] = m === 'cube' ? 0.3 : 0.55; });
  Object.keys(E.SPEEDS).forEach((m) => { JUMPS[m] = 0.35; });
  const danger = level.objects.filter((o) => /spike|mini$|saw|shot/.test(o.type));
  level.objects.forEach((o) => {
    const need = JUMPS[o.type];
    if (need === undefined) return;
    const speed = level.objects.reduce((v, q) => (q.x <= o.x && E.SPEEDS[q.type] ? E.SPEEDS[q.type] : v), 1);
    const from = o.type === 'teleIn' ? (o.destX === undefined ? o.x : o.x) : o.x;
    const runner = o.type === 'cube' || o.type === 'robot' || !!E.SPEEDS[o.type];
    const next = danger.find((q) => q.x > from + 1 && (o.type === 'teleIn' ? Math.abs(q.y - o.dest) < 3 : !(runner && q.type === 'spikeDown' && q.y > 4)));
    // im Konzertsaal zeigen Noten auf dem Weg, wann man tippt
    if (next && !def.takt && (next.x - from) / (E.C.SPEED * speed) < need) notes.push('Blindfalle: ' + next.type + ' nur ' + ((next.x - from) / (E.C.SPEED * speed)).toFixed(2) + ' s nach ' + o.type + ' bei ' + o.x);
  });

  // ----- Unsinn in der Karte -----
  const at = new Map();
  level.objects.forEach((o) => { const key = o.x + ',' + o.y; if (!at.has(key)) at.set(key, []); at.get(key).push(o.type); });
  level.objects.forEach((o) => {
    const b = (x, y) => (at.get(x + ',' + y) || []).some((t) => t === 'block');
    if (o.type === 'spike' && o.y > 0 && !b(o.x, o.y - 1) && !(at.get(o.x + ',' + (o.y - 1)) || []).some((t) => /block|lift/i.test(t))) notes.push('Stachel schwebt bei ' + o.x + '/' + o.y);
    if (o.type === 'spike' && b(o.x, o.y + 1) && b(o.x - 1, o.y) && b(o.x + 1, o.y)) notes.push('Stachel eingemauert bei ' + o.x + '/' + o.y);
    if (o.type === 'spikeDown' && o.y < 9 && !(at.get(o.x + ',' + (o.y + 1)) || []).length && def.world < 8) notes.push('Hängender Stachel ohne Decke bei ' + o.x + '/' + o.y);
  });
  // Ringe, Felder, Blasen: kommt man überhaupt in ihre Nähe? (Lösung mit und ohne sie)
  const lum = (hex) => { const v = [1, 3, 5].map((q) => { const c = parseInt(hex.slice(q, q + 2), 16) / 255; return c <= 0.04 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const cr = (a, b) => { const p = lum(a), q = lum(b); return (Math.max(p, q) + 0.05) / (Math.min(p, q) + 0.05); };
  out.contrast = Math.min(cr(def.colors.accent, def.colors.bgBottom), cr(def.colors.accent, def.colors.bgTop));
  if (out.contrast < 2) notes.push('Umrisse heben sich schlecht vom Himmel ab (Kontrast ' + out.contrast.toFixed(1) + ')');
  if (idle.len > (def.takt ? 5.2 : 4.7)) notes.push('Leerlauf: ' + idle.len.toFixed(1) + ' s nichts zu tun ab ' + place(idle.x));
  // im Konzertsaal zählt vor allem die Genauigkeit im Takt: das Überleben darf dort leichter sein
  const [low, max] = RANGE[def.difficulty], min = def.takt ? [0, 1, 1, 1.15, 1.25][def.difficulty] : low;
  if (out.tries < min) notes.push('zu leicht für Stufe ' + def.difficulty);
  if (out.tries > max) notes.push('zu schwer für Stufe ' + def.difficulty);
  return out;
}
module.exports = { audit, play, goesOn, reach, run1, HOLDERS };
if (require.main !== module) return;

(async () => {
  const m = /^(\d+)(?:-(\d+))?$/.exec(process.argv[2] || ''), from = m ? Number(m[1]) : 1, to = m ? Number(m[2] || m[1]) : LEVELS.length;
  const jobs = LEVELS.map((d, i) => i).filter((i) => i + 1 >= from && i + 1 <= to);
  const res = await require('./pool.js').map(__filename, 'audit', jobs);
  let hints = 0;

  // ----- Vergleiche zwischen den Leveln -----
  const segsOf = (d) => d.map.map((rows) => rows.join('/')).filter((q) => q.replace(/[./]/g, '').length > 4);
  const count = new Map();
  LEVELS.forEach((d) => new Set(segsOf(d)).forEach((q) => count.set(q, (count.get(q) || 0) + 1)));
  const names = {}, songs = {};
  LEVELS.forEach((d, i) => { (names[d.name.toLowerCase()] = names[d.name.toLowerCase()] || []).push(i + 1); const q = JSON.stringify([d.music.bpm, d.music.root, d.music.scale, d.music.prog, d.music.lead, d.music.notes]); (songs[q] = songs[q] || []).push(i + 1); });
  res.forEach((r) => {
    const d = LEVELS[r.i], list = segsOf(d), wide = (q) => q.split('/')[0].length;
    const all = list.reduce((n, q) => n + wide(q), 0), copied = list.filter((q) => count.get(q) > 1).reduce((n, q) => n + wide(q), 0);
    r.copy = Math.round(copied / Math.max(1, all) * 100);
    if (r.copy > 60) r.notes.push(r.copy + ' % der Abschnitte gibt es genau so auch in anderen Leveln');
    const twin = LEVELS.findIndex((o, j) => j !== r.i && segsOf(o).filter((q) => list.indexOf(q) !== -1).reduce((n, q) => n + wide(q), 0) > all * 0.45);
    if (twin !== -1) r.notes.push('fast gleich wie Level ' + (twin + 1));
    if (names[d.name.toLowerCase()].length > 1) r.notes.push('Name doppelt');
  });
  Object.values(songs).filter((q) => q.length > 1).forEach((q) => { hints++; console.log('Hinweis: gleiches Lied in Level ' + q.join(', ')); });
  LEVELS.forEach((d, i) => { if (i && d.world && LEVELS[i - 1].world === d.world && d.difficulty < LEVELS[i - 1].difficulty) { hints++; console.log('Hinweis: Level ' + (i + 1) + ' ist leichter angegeben als das davor'); } });

  res.forEach((r) => {
    hints += r.notes.length;
    console.log(String(r.i + 1).padStart(3) + ' ' + r.name.padEnd(18) + ' ' + (r.world ? 'W' + r.world : 'Fest') + ' Stufe ' + r.diff + '  Versuche ~' + (r.tries < 100 ? r.tries.toFixed(1) : Math.round(r.tries)).toString().padStart(5) + '  Leerlauf ' + r.idle.toFixed(1) + ' s  kopiert ' + String(r.copy).padStart(3) + ' %  Kontrast ' + r.contrast.toFixed(1) + (process.env.LANG === '1' ? '\n      eng: ' + r.tight.join(', ') + (r.stuck.length ? '  | verrannt bei ' + r.stuck.join(', ') : '') : ''));
    r.notes.forEach((n) => console.log('      → ' + n));
  });
  // je Stufe zusammenfassen
  [1, 2, 3, 4].forEach((q) => { const v = res.filter((r) => r.diff === q && r.tries).map((r) => r.tries).sort((a, b) => a - b); if (v.length) console.log('Stufe ' + q + ': Versuche von ' + v[0].toFixed(1) + ' bis ' + v[v.length - 1].toFixed(1) + ', Mitte ' + v[v.length >> 1].toFixed(1)); });
  console.log(hints ? hints + ' Hinweise' : 'Alle Level ergeben Sinn');
  process.exit(hints ? 1 : 0);
})();
