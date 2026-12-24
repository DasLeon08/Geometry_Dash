/*
 * Neon Hop – Tipps beim Festhängen. Wer an derselben Stelle immer wieder scheitert, bekommt nach vier Stürzen einen Satz Hilfe:
 * Der eigene Tipp wird mit dem geprüften Lauf (js/solutions.js) verglichen: zu früh, zu spät, zu kurz gehalten, gar nicht getippt.
 * Nach acht Stürzen zeigt ein Ring, wo der geprüfte Lauf tippt, bis die Stelle geschafft ist. Abschaltbar in den Einstellungen.
 */
(function () {
  'use strict';
  const N = window.NeonHop, W = window.NeonWatch, G = N.gfx, $ = (id) => document.getElementById(id);
  const TELL = 4, RING = 8, NEAR = 2.2;          // Stürze bis zum Satz, bis zum Ring; so nah (Kacheln) ist „dieselbe Stelle“
  let level = '', at = -99, count = 0, ring = null, presses = [], down = false, text = '', timer = null;

  const active = () => { const g = N.game; return !!N.more.opt.tips && g.levelIndex >= 0 && !g.mod && !g.race && !g.auto && !g.infinite && !g.custom; };
  function forget() { at = -99; count = 0; ring = null; text = ''; }
  /** Jeder Rechenschritt: eigene Tipps merken (wo, wie hoch, wie lange). */
  function step(s, held) {
    if (held && !down) { presses.push({ x: s.x + s.size / 2, y: s.y + s.size / 2, len: 0 }); if (presses.length > 24) presses.shift(); }
    if (held && presses.length) presses[presses.length - 1].len += 1 / 240;
    down = held;
    if (count && s.x > at + 7) { if (count >= TELL) say(count >= RING ? 'Geschafft, weiter so!' : 'Genau so!', 1.4); forget(); }
  }
  function start(s) {
    presses = []; down = s.prevHeld;
    const id = N.game.level.def.id;
    if (id !== level) { level = id; forget(); }
    if (text) { say(text, 4.2); text = ''; }
  }

  const how = (d) => (d < 0.8 ? 'ein kleines bisschen ' : d > 2 ? 'deutlich ' : 'etwas ');
  const MODE = {
    ship: 'Rakete: lieber oft kurz antippen als lange halten, dann bleibt sie ruhig.', wave: 'Welle: halten geht schräg hoch, loslassen schräg hinunter. Kleine, gleichmässige Zacken helfen.',
    ufo: 'Ufo: warte zwischen den Tipps, bis es wieder etwas gesunken ist.', swing: 'Schaukel: schon tippen, bevor du die Mitte erreichst, sie braucht Schwung zum Umkehren.',
    ball: 'Kugel: sie braucht einen Moment bis zur anderen Seite. Dreh früh genug um.', robot: 'Roboter: wie lange du hältst, bestimmt die Höhe.', spider: 'Spinne: sie ist sofort drüben. Tipp erst, wenn die andere Seite frei ist.', cube: 'Schau nicht auf den Würfel, sondern auf das nächste Hindernis.',
  };
  /** Ein Satz zum Sturz bei x: Vergleich mit dem geprüften Lauf. */
  function advise(s, way) {
    const x = s.x + s.size / 2, keys = way ? way.keys.filter((k) => k.down && k.x <= x + 0.6 && k.x > x - 9) : [];
    const k = keys[keys.length - 1];
    if (!k) return { text: MODE[s.mode], key: null };
    const mine = presses.filter((p) => Math.abs(p.x - k.x) < 4).sort((a, b) => Math.abs(a.x - k.x) - Math.abs(b.x - k.x))[0];
    const what = s.mode === 'ball' || s.mode === 'swing' || s.zg ? 'Dreh' : s.mode === 'ship' || s.mode === 'wave' ? 'Drück' : s.mode === 'spider' ? 'Wechsle' : 'Spring';
    if (!mine) return { text: k.len > 0.16 && s.mode !== 'cube' ? 'Hier hilft es, die Taste gedrückt zu halten.' : 'Hier fehlt ein Tipp: ' + (what === 'Dreh' ? 'umdrehen' : what === 'Wechsle' ? 'die Seite wechseln' : 'springen') + ', kurz bevor es gefährlich wird.', key: k };
    if (Math.abs(mine.y - k.y) > 1.6) return { text: MODE[s.mode], key: k };       // anderer Weg als der geprüfte: nur allgemein raten
    const d = mine.x - k.x, end = what === 'Dreh' ? ' um' : '';
    if (d < -0.4) return { text: what + ' ' + how(-d) + 'später' + end + '. Du bist jedes Mal zu früh.', key: k };
    if (d > 0.4) return { text: what + ' ' + how(d) + 'früher' + end + '. Du bist jedes Mal zu spät.', key: k };
    if ((s.mode === 'ship' || s.mode === 'wave' || s.mode === 'robot') && Math.abs(mine.len - k.len) > 0.07) return { text: 'Der Zeitpunkt stimmt. Halte die Taste ' + (mine.len < k.len ? 'etwas länger.' : 'etwas kürzer.'), key: k };
    return { text: 'Fast! Der Zeitpunkt passt schon, es fehlen nur Millimeter.', key: k };
  }
  function death(s) {
    if (!active()) { forget(); return; }
    if (Math.abs(s.x - at) < NEAR) count++; else { at = s.x; count = 1; ring = null; }
    if (count < TELL - 1) return;
    // Läufe rechtzeitig laden; ohne Netz gibt es einen allgemeinen Satz
    const copy = { x: s.x, y: s.y, size: s.size, mode: s.mode, zg: s.zg }, n = count, id = N.game.level.def.id, index = N.game.levelIndex;
    W.load().catch(() => null).then(() => {
      if (n < TELL || N.game.level.def.id !== id || !count) return;
      const way = window.NeonSolutions ? W.wayOf(window.LEVELS[index]) : null, a = advise(copy, way && way.won ? way : null);
      if (n === TELL || (n > TELL && (n - TELL) % 3 === 0)) text = a.text;
      if (n >= RING && a.key) { ring = a.key; if (n === RING) text = 'Der Ring zeigt dir, wo du tippen kannst.'; }
      // der nächste Versuch läuft schon: gleich sagen
      if (text && !N.game.state.dead) { say(text, 4.2); text = ''; }
    });
  }
  function say(t, sec) {
    const b = $('tipBox');
    b.textContent = '💡 ' + t; b.classList.remove('hidden');
    clearTimeout(timer); timer = setTimeout(() => b.classList.add('hidden'), sec * 1000);
  }
  function hide() { clearTimeout(timer); $('tipBox').classList.add('hidden'); }
  /** Ring an der Stelle, an der der geprüfte Lauf tippt. */
  function world() {
    if (!ring || !active()) return;
    const c = G.ctx, x = G.wx(ring.x), y = G.wy(ring.y), t = N.now(), hold = ring.len > 0.16;
    if (x < -40 || x > G.viewW + 40) return;
    c.save();
    for (let i = 0; i < 2; i++) { const q = (t * 1.1 + i * 0.5) % 1; c.globalAlpha = 0.8 * (1 - q); c.strokeStyle = '#ffe066'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, G.TS * (0.35 + q * 0.7), 0, Math.PI * 2); c.stroke(); }
    c.globalAlpha = 0.95; c.fillStyle = '#ffe066'; c.strokeStyle = G.INK; c.lineWidth = 3; c.beginPath(); c.arc(x, y, G.TS * 0.24, 0, Math.PI * 2); c.fill(); c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'middle'; G.outlinedText(hold ? 'Halten' : 'Tippen', x, y - G.TS * 1.15, 15, '#ffe066', 4);
    c.restore();
  }
  window.NeonTipps = { step, start, death, world, hide, state: () => ({ count, at, ring: !!ring }) };
})();
