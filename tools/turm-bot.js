/*
 * Spielt den Endlos-Turm (js/turm.js) von selbst. plan(f) sucht mit begrenzter Breite über alle Tipp-Zeiten (Raster 1/30 s) den Weg,
 * der in der nächsten Zeit ohne Treffer am höchsten kommt, und gibt die Schritte zurück, an denen zu tippen ist.
 */
(function (root) {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const T = isNode ? require('../js/turm.js') : root.NeonTurmRules;
  const DT = 1 / 240, GRID = 8;
  function clone(f) { const g = Object.assign({}, f); g.ev = []; g.items = f.items.slice(); g.rng = f.rng; g.made = 1e9; return g; }      // made: beim Suchen nichts Neues bauen
  function clash(f, fat) { return f.items.some((q) => q.k !== 'c' && Math.abs(q.y - f.y) < 12 && T.danger(q, f.x, f.y, f.t, fat)); }
  function plan(f, opts) {
    const o = opts || {}, fat = o.fat === undefined ? 0.08 : o.fat, width = o.width || 70, depth = o.depth || 48;
    let list = [{ s: clone(f), taps: [] }];
    for (let k = 0; k < depth; k++) {
      const next = new Map();
      for (const n of list) for (const tap of [false, true]) {
        if (tap && n.s.air && !n.s.turn) continue;
        const s = clone(n.s), hearts = s.hearts; let bad = false;
        for (let i = 0; i < GRID && !bad; i++) { T.step(s, DT, tap && i === 0); if (s.hearts < hearts || (s.safe <= 0 && clash(s, fat))) bad = true; }
        if (bad) continue;
        const key = (s.air ? Math.round(s.x * 2) + (s.vx > 0 ? 'r' : 'l') + (s.turn ? 't' : '') + Math.round(s.vy / 4) : 'w' + s.side) + '|' + Math.round(s.y * 2), old = next.get(key), val = s.y + s.vy * 0.05 - s.water * 0.2;
        if (!old || val > old.val) next.set(key, { s, taps: tap ? n.taps.concat(k) : n.taps, val });
      }
      if (!next.size) return { ok: false, taps: (list[0] || { taps: [] }).taps, depth: k };
      list = [...next.values()].sort((a, b) => b.val - a.val).slice(0, width);
    }
    return { ok: true, taps: list[0].taps, y: list[0].s.y };
  }
  const api = { plan, GRID, DT };
  if (isNode) module.exports = api; else root.TurmBot = api;
})(typeof window !== 'undefined' ? window : this);
