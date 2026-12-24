/*
 * Spielt das Boss-Duell (js/konter.js) von selbst: plan(f, opts) sagt, ob jetzt gesprungen werden soll. Für tools/verify-konter.js
 * und die Browser-Tests. Sucht über alle Absprung-Zeiten (Raster 1/60 s) einen Weg, der nichts Dunkles berührt und Gold trifft.
 */
(function (root) {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const K = isNode ? require('../js/konter.js') : root.NeonKonterRules;
  const DT = 1 / 240, GRID = 4;
  /** Suche ab Zeit t am Boden: { ok, first } – first = Zeit des ersten Sprungs (oder null). gold: 'any' trifft Gold, 'mid' trifft es genau in der Mitte. */
  function search(balls, t0, end, slack, gold) {
    const bad = balls.filter((b) => !K.isGold(b) && b.ty !== 'v'), au = balls.filter(K.isGold), turns = balls.filter((b) => b.ty === 'v').map((b) => b.at).sort((a, b) => a - b), seen = new Map();
    const clash = (t, h) => bad.some((b) => Math.abs(b.at - t) < 0.7 && K.touches(b, b.at - t, h, slack));
    const steps = Math.ceil((end - t0) / DT);
    // Zustände am Boden: Schritt-Nummer + Gold schon getroffen
    const stack = [{ i: 0, hit: 0, first: null }]; let safe = null;
    const visit = (i, hit, first) => { const k = i * 2 + hit; if (!seen.has(k)) { seen.set(k, 1); stack.push({ i, hit, first }); } };
    /** Flug vom Boden aus, bis er wieder steht. */
    const fly = (i, p, hit, first) => {
      while (p.up) {
        i++; const t = t0 + i * DT; K.move(p, DT, false);
        if (turns.some((q) => q > t - DT && q <= t)) K.flip(p);
        if (clash(t, p.h)) return;
        for (const g of au) { const w = K.where(g, g.at - t), dy = Math.abs(w.h - p.h - 0.5); if (Math.abs(w.d) < 0.5 && dy < 0.5 + K.R_GOLD) { if (!hit && gold === 'mid' && dy >= K.PERFECT - 0.04) return; hit = 1; } }
        if (i >= steps) { if (hit || !gold) { safe = safe || { ok: true, first }; } return; }
      }
      visit(i, hit, first);
    };
    while (stack.length && !safe) {
      const n = stack.pop(); let p = { h: 0, v: 0, up: false, t: 0 };
      if (n.i >= steps) { if (n.hit || !gold) return { ok: true, first: n.first }; continue; }
      // springen
      const j = { h: 0, v: 0, up: false, t: 0 }; K.move(j, 0, true);
      fly(n.i, j, n.hit, n.first === null ? t0 + n.i * DT : n.first);
      // stehen bleiben bis zum nächsten Raster
      let ok = true, i = n.i;
      for (let q = 0; q < GRID && ok; q++) { i++; const t = t0 + i * DT; if (turns.some((x) => x > t - DT && x <= t)) { K.flip(p); fly(i, p, n.hit, n.first); ok = false; break; } if (clash(t, 0)) ok = false; }
      if (ok) visit(i, n.hit, n.first);
    }
    return safe || { ok: false, first: null };
  }
  /** Jetzt springen? */
  function plan(f, opts) {
    if (f.p.up || f.over) return false;
    const o = opts || {}, balls = f.balls.filter((b) => b.at > f.t - 0.1 && !b.done), end = Math.max(f.t + 0.3, ...balls.map((b) => b.at + 0.15));
    const tries = o.lazy ? [[0.02, null], [0, null]] : [[0.02, 'mid'], [0.02, 'any'], [0, 'any'], [0.02, null], [0, null]];
    const want = balls.some(K.isGold) ? (o.soft ? tries.slice(1) : tries) : tries.filter((q) => !q[1]);
    for (const q of want) { const r = search(balls, f.t, end, q[0], q[1]); if (r.ok) return r.first !== null && r.first <= f.t + DT * 2; }
    return false;
  }
  const api = { search, plan };
  if (isNode) module.exports = api; else root.KonterBot = api;
})(typeof window !== 'undefined' ? window : this);
