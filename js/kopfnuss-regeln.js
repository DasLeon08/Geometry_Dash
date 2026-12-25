/*
 * Neon Hop – Kopfnüsse, Rechenteil (Browser und Node): eine kurze Strecke, eine feste Zahl Marken. Die Figur tippt genau dort,
 * wo eine Marke steht (Mitte der Figur überquert die Marke), hält HOLD Schritte und lässt los. Gelöst = Ziel mit allen Münzen.
 */
(function (root) {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const E = isNode ? require('./engine.js') : root.Engine;
  const HOLD = 14, GAP = 0.8;                // so lange wird getippt; Marken stehen mindestens so weit auseinander (Kacheln)
  const levelOf = (map, id) => E.parseLevel({ id: id || 'draft:kopfnuss', map: [map] });
  const coinsOf = (level) => level.objects.filter((o) => o.type === 'coin').length;
  /** Lauf mit Marken (x-Werte, sortiert). Aufruf step() rechnet einen Schritt, bis over gesetzt ist. */
  function runner(level, marks) {
    const list = marks.slice().sort((a, b) => a - b), s = E.createState(); let k = 0, hold = 0;
    const r = { s, over: '', tapped: false, step() {
      if (r.over) return r; r.tapped = false;
      if (hold > 0) hold--;
      if (k < list.length && s.x + s.size / 2 >= list[k]) { k++; hold = HOLD; r.tapped = true; }
      E.step(s, level, hold > 0, E.C.DT);
      if (s.dead) r.over = 'tot'; else if (s.won) r.over = s.coins.size >= r.need ? 'gelöst' : 'münze'; return r;
    }, need: coinsOf(level) };
    return r;
  }
  function solved(level, marks) { const r = runner(level, marks); let n = 0; while (!r.over && n++ < 4000) { r.step(); r.s.events.length = 0; } return r.over === 'gelöst'; }
  const pure = { HOLD, GAP, levelOf, coinsOf, runner, solved };
  if (isNode) module.exports = pure; else root.NeonKopfnussRegeln = pure;
})(typeof window !== 'undefined' ? window : this);
