/*
 * Kleiner Mitspieler für die Browser-Tests: schaut ein Stück voraus und sucht einen Weg, bei dem die Figur nicht stirbt.
 * `await bot(page)` legt window.BOT an; BOT.plan(level, state, held) → Liste von Tastenstellungen (je BOT.STEP Schritte).
 */
'use strict';
module.exports = (page) => page.evaluate(() => {
  const E = window.Engine, STEP = 10;
  window.BOT = {
    STEP,
    plan(level, s0, held, far) {
      const depth = Math.ceil((far || 1.5) / E.C.DT / STEP);
      let nodes = 0, best = [], seen = new Set();
      const go = (s, h, path) => {
        if (path.length > best.length) best = path.slice();
        if (path.length >= depth) return true;
        if (nodes++ > 2500) return false;
        const key = path.length + ':' + Math.round(s.y * 8) + ':' + Math.round(s.vy) + ':' + s.mode + s.gs + (h ? 1 : 0);
        if (seen.has(key)) return false;
        seen.add(key);
        for (const next of [h, !h]) {
          const c = E.cloneState(s);
          let ok = true;
          for (let i = 0; i < STEP && ok; i++) { E.step(c, level, next, E.C.DT); c.events.length = 0; if (c.dead) ok = false; if (c.won) { best = path.concat(next); return true; } }
          if (!ok) continue;
          path.push(next);
          if (go(c, next, path)) return true;
          path.pop();
        }
        return false;
      };
      go(s0, held, []);
      return best;
    },
  };
});
