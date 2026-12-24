/*
 * Natürlichster Weg durch ein Level: so spät und so selten tippen wie nötig, immer in der Mitte des möglichen Zeitraums.
 * Damit rechnet verify-school.js die Hinweise der Schule aus und make-solutions.js die Läufe zum Vorspielen.
 */
'use strict';
const E = require('../js/engine.js');
const { goesOn, reach, run1, HOLDERS } = require('./audit-levels.js');

/** Weg in kleinen Schritten von s0 bis goal suchen (30 Entscheidungen pro Sekunde): Liste der Tasten je 8 Schritte oder null. */
function bridge(s0, level, goal, tries) {
  const open = [{ s: s0, depth: 0, prev: null, h: false }], seen = new Set();
  let n = 0;
  while (open.length && n < tries) {
    const f = open.pop();
    // lieber die Taste so lassen: der zuletzt abgelegte Zweig kommt zuerst dran
    for (const h of [!f.s.prevHeld, f.s.prevHeld]) {
      const s = E.cloneState(f.s);
      n++;
      for (let q = 0; q < 8 && !s.dead && !s.won; q++) run1(s, level, h);
      if (s.dead) continue;
      const node = { s, depth: f.depth + 1, prev: f, h };
      if (s.won || s.x >= goal) { const keys = []; for (let q = node; q.prev; q = q.prev) keys.push(q.h); return keys.reverse(); }
      const key = node.depth + '|' + Math.round(s.y * 12) + '|' + Math.round(s.vy) + '|' + s.gs + s.mode + (s.onGround ? 1 : 0) + h + s.sw + (s.twin ? Math.round(s.twin.y * 8) : '') + Math.round(s.bub * 10) + '|' + Math.round(s.dash * 10);
      if (!seen.has(key)) { seen.add(key); open.push(node); }
    }
  }
  return null;
}

/** Liefert { won, x, taps: [[Spalte, Schritte | 1 | 0]], rep: { h0, t }, bridges } (rep wie für Engine.runReplay). */
function teach(def, opts) {
  const o = opts || {}, level = E.parseLevel(def), taps = [], t = [], stack = [];
  let s = E.createState(), step = 0, last = false, far = 0, bridges = 0, pops = 0;
  const go = (h) => { if (h !== last) { t.push(step); last = h; } run1(s, level, h); step++; };
  // Tipp ausführen (Schritte > 100: halten, bis der Sprint vorbei ist)
  const press = (d, hold, f) => { for (let i = 0; i < hold && !d.dead && !d.won; i++) { f(true); if (hold > 100 && i > 14 && !(d.dash > 0) && !(d.twin && d.twin.dash > 0)) break; } if (!d.dead && !d.won) f(false); };
  const orbs = level.objects.filter((q) => q.type === 'orbDash');

  /** Mögliche Tipps vor der nächsten Gefahr, beste zuerst: [{ n, q: [Zustand, Schritte bis dahin], hold }]. */
  function choices(h, die) {
    const at = [], c = E.cloneState(s), v = s.speed;
    for (let i = 0; !c.dead && c.x < die; i++) { if (c.x > die - 1.2 * E.C.SPEED * v && i % 2 === 0) at.push([E.cloneState(c), i]); run1(c, level, h); }
    // im Flug braucht es manchmal zwei Wechsel nacheinander: dann reicht es, wenn es danach weitergehen kann
    for (const loose of [0, 1, 2]) {
      const found = [];
      for (const hold of [14, 8, 30, 48, 200]) {
        const ok = at.map(([q]) => {
          const m = HOLDERS[q.mode] && !(q.bub > 0);
          if (m && hold !== 14) return false;
          if (!m && hold !== 14 && q.mode !== 'robot' && !(hold === 200 && orbs.some((b) => Math.abs(b.x - q.x) < 1.4))) return false;
          const d = E.cloneState(q);
          if (m) run1(d, level, !q.prevHeld); else press(d, hold, (k) => run1(d, level, k));
          if (d.dead) return false;
          if (d.won) return true;
          const to = reach(d, level, d.prevHeld, level.length + 2);
          return (loose ? to > q.x + 1.5 / loose : to > die + (m ? 1.5 : 0.7)) && (to >= level.length || goesOn(d, level, Math.min(level.length, die + [9, 6, 12][loose]), o.tries || [1500, 1500, 4000][loose], loose === 2 ? 6 : 8));
        });
        for (let a = 0; a < ok.length; a++) {
          if (!ok[a]) continue;
          let e = a;
          while (ok[e + 1]) e++;
          found.push({ n: (e - a) / (hold === 14 ? 1 : 1.15), a, e, hold });
          a = e;
        }
      }
      if (found.length) {
        found.sort((p, q) => q.n - p.n);
        const out = [];
        for (const f of [0.5, 0.25, 0.75, 0.08, 0.92]) found.slice(0, f === 0.5 ? 3 : 1).forEach((q) => { const i = q.a + Math.floor((q.e - q.a) * f); if (!out.some((x) => x.hold === q.hold && x.q === at[i])) out.push({ n: q.n, q: at[i], hold: q.hold }); });
        return out;
      }
    }
    return [];
  }
  const save = () => ({ s: E.cloneState(s), step, last, t: t.length, taps: taps.length, bridges });
  const load = (f) => { s = E.cloneState(f.s); step = f.step; last = f.last; t.length = f.t; taps.length = f.taps; bridges = f.bridges; };

  for (let guard = 0; guard < 1500; guard++) {
    const holder = HOLDERS[s.mode] && !(s.bub > 0), h = holder ? s.prevHeld : false;
    const die = reach(s, level, h, level.length + 2);
    if (die >= level.length - 0.5) { while (!s.won && !s.dead) go(h); return { won: s.won, x: s.x, taps, bridges, rep: { h0: false, t } }; }
    let frame = Object.assign(save(), { h, list: choices(h, die), die, k: 0 });
    stack.push(frame);
    if (die > far + 4) { far = die; pops = 0; }
    // Sackgasse: letzte Entscheidung anders treffen, notfalls eine Brücke in kleinen Schritten suchen
    while (frame.k >= frame.list.length) {
      stack.pop();
      const prev = stack[stack.length - 1];
      if (!prev || ++pops > 40 || prev.s.x < frame.s.x - 45) {
        const from = stack.filter((q) => q.s.x > far - 34 && !(q.s.dash > 0))[0] || frame;
        const keys = bridge(from.s, level, Math.min(level.length + 0.5, far + 7), 60000);
        if (!keys) return { won: false, x: far, taps, bridges, rep: { h0: false, t } };
        load(from);
        while (stack.length && stack[stack.length - 1].s.x >= from.s.x) stack.pop();
        keys.forEach((k) => { for (let i = 0; i < 8 && !s.dead && !s.won; i++) go(k); });
        bridges++; pops = 0; far += 7;
        frame = null;
        break;
      }
      frame = prev;
    }
    if (!frame) { if (s.won) return { won: true, x: s.x, taps, bridges, rep: { h0: false, t } }; continue; }
    const best = frame.list[frame.k++];
    load(frame);
    for (let i = 0; i < best.q[1]; i++) go(frame.h);
    const m = HOLDERS[s.mode] && !(s.bub > 0);
    taps.push([Math.floor(s.x * 100) / 100, m ? (s.prevHeld ? 0 : 1) : best.hold]);
    if (process.env.LANG_) console.log(taps[taps.length - 1], (best.n * 2 / 240 * 1000 | 0) + ' ms', s.mode, 'sonst Ende bei ' + frame.die.toFixed(1));
    if (m) go(!s.prevHeld); else press(s, best.hold, go);
  }
  return { won: false, x: s.x, taps, bridges, rep: { h0: false, t } };
}
module.exports = { teach };
