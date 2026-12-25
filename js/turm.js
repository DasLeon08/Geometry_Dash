/*
 * Neon Hop – Endlos-Turm: von Wand zu Wand nach oben, unten steigt das Wasser.
 *
 * Tippen an der Wand = Sprung hinüber; Tippen in der Luft = einmal umkehren (mit neuem Schwung, zurück an dieselbe Wand). An der Wand
 * rutscht man langsam hinunter. Stacheln, Sägen und Sperren kosten ein Herz, das Wasser auch, es wirft einen aber hoch. Jede Münze
 * drückt das Wasser ein Stück zurück. Gezählt wird die Höhe in Metern (1 Kachel = 1 m).
 * Oberer Teil = reine Rechnung mit eigenem Zufall (auch in Node); prüfen: node tools/verify-turm.js
 */
(function (root) {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const rngOf = (seed) => { let s = (seed >>> 0) % 2147483646 + 1; const next = () => { s = (s * 16807) % 2147483647; return s; }; return { int: (n) => next() % n, pick: (l) => l[next() % l.length], real: () => next() / 2147483647 }; };
  const W = 7, LEFT = 0.5, RIGHT = W - 0.5, VX = 17, VY = 13.5, G = 38, SLIDE = 1.6, ICE = 6.5, SPRING = 21, HEARTS = 3, CHUNK = 10, REST = 2.5;

  // Etappen je Stufe. Ein Teil: [Art, …]; s = Seite (-1 links, 1 rechts), Höhen ab Etappenboden
  //   w Stacheln an der Wand (s, von, bis)   c Münze (x, y)   o Säge (x, y, Radius, Ausschlag, Tempo)   b Sperre (s, y, Länge)
  //   e Eis (s, von, bis)   f Feder (s, y)
  const PARTS = {
    frei: () => [['c', 3.5, 2.6], ['c', 3.5, 5.2], ['c', 3.5, 7.8]],
    ein: (s) => [['w', s, 3, 5.5], ['c', s > 0 ? 1.2 : 5.8, 4.2], ['c', 3.5, 8]],
    zick: (s) => [['w', s, 1, 3], ['w', -s, 5.5, 7.5], ['c', 3.5, 4.2]],
    zick3: (s) => [['w', s, 0.5, 2.4], ['w', -s, 4, 5.9], ['w', s, 7.4, 9.4], ['c', 3.5, 6.6]],
    mitte: () => [['o', 3.5, 5, 0.8, 0, 0], ['c', 1.2, 5], ['c', 5.8, 5]],
    lang: (s) => [['w', s, 1, 8], ['c', s > 0 ? 2.4 : 4.6, 3], ['c', s > 0 ? 2.4 : 4.6, 6]],
    sperre: (s) => [['b', s, 5, 3.9], ['c', s > 0 ? 1.4 : 5.6, 7]],
    pendel: () => [['o', 3.5, 4.5, 0.7, 2, 2.2], ['c', 3.5, 8]],
    eis: (s) => [['e', s, 1.5, 8.5], ['w', -s, 4, 6], ['c', 3.5, 5]],
    feder: (s) => [['f', s, 2], ['w', -s, 1, 4.6], ['c', 3.5, 5], ['c', 3.5, 6.6]],
    sperren: (s) => [['b', s, 2.5, 3.7], ['b', -s, 8, 3.7], ['c', 3.5, 5.3]],
    gasse: (s) => [['w', s, 0.5, 6], ['o', s > 0 ? 4.8 : 2.2, 8.2, 0.7, 0, 0], ['c', s > 0 ? 1.4 : 5.6, 4]],
    zahn: (s) => [['w', s, 1, 2.6], ['w', -s, 3.6, 5.2], ['w', s, 6.2, 7.8], ['w', -s, 8.8, 10], ['c', 3.5, 3.2], ['c', 3.5, 5.8]],
    muehle: () => [['o', 3.5, 3, 0.65, 2, 2.6], ['o', 3.5, 7.6, 0.65, -2, 2.6], ['c', 3.5, 5.3]],
    glatt: (s) => [['e', -1, 1, 9], ['e', 1, 1, 9], ['w', s, 4, 6], ['c', 3.5, 5]],
  };
  const TIERS = [['frei', 'ein', 'ein', 'zick'], ['ein', 'zick', 'mitte', 'zick3', 'feder'], ['zick3', 'mitte', 'lang', 'sperre', 'feder', 'eis'], ['zick3', 'lang', 'sperre', 'pendel', 'eis', 'gasse', 'feder'], ['zahn', 'pendel', 'sperren', 'gasse', 'glatt', 'lang', 'feder'], ['zahn', 'muehle', 'sperren', 'gasse', 'glatt', 'pendel', 'lang']];
  const STEP = 60;                              // alle 60 m eine Stufe schwerer
  const tierAt = (y) => Math.min(TIERS.length - 1, Math.floor(y / STEP));
  /** So schnell steigt das Wasser (Kacheln pro Sekunde), wenn die Figur auf Höhe y ist. */
  const flood = (y) => Math.min(5.2, 2.1 + y / 130);

  function create(seed) {
    const f = { t: 0, x: LEFT, y: 1, side: -1, vx: 0, vy: 0, air: false, turn: false, slide: 0, safe: 0, hearts: HEARTS, water: -7, top: 0, coins: 0, items: [], made: 6, last: '', n: 0, ev: [], over: '' };
    f.rng = rngOf(seed); grow(f); return f;
  }
  function grow(f) {
    while (f.made < f.y + 34) {
      const list = TIERS[tierAt(f.made)]; let name = f.rng.pick(list); if (name === f.last) name = f.rng.pick(list); f.last = name;
      const s = f.rng.int(2) ? 1 : -1, y0 = f.made;
      PARTS[name](s).forEach((q) => {
        const it = { k: q[0], id: f.n++ };
        if (q[0] === 'w' || q[0] === 'e') Object.assign(it, { s: q[1], y: y0 + q[2], y1: y0 + q[3] });
        else if (q[0] === 'c') Object.assign(it, { x: q[1], y: y0 + q[2] });
        else if (q[0] === 'o') Object.assign(it, { x: q[1], y: y0 + q[2], r: q[3], a: q[4], w: q[5] });
        else if (q[0] === 'b') Object.assign(it, { s: q[1], y: y0 + q[2], len: q[3] });
        else Object.assign(it, { s: q[1], y: y0 + q[2] });
        f.items.push(it);
      });
      f.made += CHUNK + REST;
    }
    if (f.items.length && f.items[0].y < f.water - 14) f.items = f.items.filter((q) => (q.y1 || q.y) > f.water - 12);
  }
  /** Mitte einer Säge zur Zeit t. */
  const sawX = (q, t) => q.x + (q.a ? q.a * Math.sin(t * q.w) : 0);
  /** Berührt die Figur (Mitte x, y) etwas Gefährliches? fat = zusätzlicher Rand für die Prüfung. */
  function danger(q, x, y, t, fat) {
    const h = 0.4 + (fat || 0);
    if (q.k === 'w') return y + h > q.y && y - h < q.y1 && (q.s < 0 ? x < 1.0 : x > W - 1.0);
    if (q.k === 'o') { const dx = sawX(q, t) - x, dy = q.y - y, r = q.r * 0.86 + h; return dx * dx + dy * dy < r * r; }
    if (q.k === 'b') return Math.abs(q.y - y) < 0.14 + h && (q.s < 0 ? x - h < q.len : x + h > W - q.len);
    return false;
  }
  function step(f, dt, tap) {
    if (f.over) return f;
    f.t += dt; f.safe = Math.max(0, f.safe - dt);
    if (tap) {
      if (!f.air) { f.air = true; f.turn = true; f.vx = -f.side * VX; f.vy = VY; f.ev.push({ e: 'jump' }); }
      else if (f.turn) { f.turn = false; f.vx = -f.vx; f.vy = VY; f.ev.push({ e: 'turn' }); }
    }
    if (f.air) {
      f.vy -= G * dt; f.x += f.vx * dt; f.y += f.vy * dt;
      if ((f.x <= LEFT && f.vx < 0) || (f.x >= RIGHT && f.vx > 0)) {
        f.side = f.vx < 0 ? -1 : 1; f.x = f.side < 0 ? LEFT : RIGHT; f.air = false; f.vx = 0; f.vy = 0; f.slide = 0; f.ev.push({ e: 'land' });
        const spring = f.items.find((q) => q.k === 'f' && q.s === f.side && Math.abs(q.y - f.y) < 1.25);
        if (spring) { f.air = true; f.turn = true; f.vx = -f.side * VX * 0.62; f.vy = SPRING; f.ev.push({ e: 'spring' }); }
      }
    } else {
      const ice = f.items.some((q) => q.k === 'e' && q.s === f.side && f.y > q.y && f.y < q.y1), want = ice ? ICE : SLIDE;
      f.slide += (want - f.slide) * Math.min(1, dt * 7); f.y -= f.slide * dt;
    }
    f.top = Math.max(f.top, f.y);
    // Wasser: steigt immer schneller und lässt sich nicht beliebig weit abhängen
    f.water = Math.max(f.water + flood(f.top) * dt * (f.t < 1.5 ? 0.3 : 1), f.y - 17);
    for (let i = 0; i < f.items.length; i++) {
      const q = f.items[i]; if (q.y > f.y + 3 && q.k !== 'w') continue;
      if (q.k === 'c') { if (Math.abs(q.x - f.x) < 0.95 && Math.abs(q.y - f.y) < 0.95) { f.coins++; f.water -= 1.2; f.ev.push({ e: 'coin', x: q.x, y: q.y }); f.items.splice(i--, 1); } continue; }
      if (f.safe > 0 || !danger(q, f.x, f.y, f.t, 0)) continue;
      hurt(f, 'hit'); if (f.over) return f;
      // weg von der Gefahr: von der Wand ab, sonst zur nächsten Wand
      f.air = true; f.turn = true; f.vx = (f.x < W / 2 ? 1 : -1) * VX; f.vy = 9;
    }
    if (f.water > f.y - 0.35) { hurt(f, 'water'); if (f.over) return f; f.air = true; f.turn = true; f.vx = (f.x < W / 2 ? 1 : -1) * VX * 0.55; f.vy = 24; f.water -= 5; f.safe = 1.8; }
    if (f.y + 34 > f.made) grow(f);
    return f;
  }
  function hurt(f, why) { f.hearts--; f.safe = 1.4; f.ev.push({ e: why }); if (f.hearts <= 0) { f.over = why; f.ev.push({ e: 'over' }); } }
  const copy = (f) => Object.assign({}, f, { ev: [], items: f.items });
  const pure = { W, PARTS, TIERS, create, step, danger, sawX, copy, tierAt, flood, HEARTS, CHUNK, REST, STEP, LEFT, RIGHT };
  if (isNode) { module.exports = pure; return; }
  root.NeonTurmRules = pure;
})(typeof window !== 'undefined' ? window : this);

// ----- Bild, Ton, Fenster ---------------------------------------------------------------------------------------------------
if (typeof window !== 'undefined' && window.NeonHop) (function () {
  'use strict';
  const T = window.NeonTurmRules, N = window.NeonHop, E = window.Engine, A = window.GameAudio, G = N.gfx, $ = (id) => document.getElementById(id);
  const DANGER = '#ff2b4a', ZONE = 100;
  // Alle 100 m eine neue Gegend: [Name, Himmel oben, Himmel unten, Mauer, Fuge, Akzent, Licht in den Fenstern]
  const ZONES = [
    ['Alter Brunnen', '#0b2036', '#1f5a68', '#33566a', '#22404f', '#5ee6ff', ''], ['Gewölbe', '#190d2c', '#4a2466', '#573a78', '#3c2658', '#ff8ae0', '#ffb86b'],
    ['Uhrturm', '#241204', '#74431a', '#86572a', '#5f3b19', '#ffcf6b', '#ffe9a0'], ['Über den Dächern', '#0f1f4a', '#4a76b8', '#5d6c98', '#445079', '#ffe066', '#ffe066'],
    ['Wolkenmeer', '#2f62ae', '#a9d4f2', '#c3d3ea', '#9db2d2', '#ffffff', ''], ['Sternwarte', '#05051c', '#2a1f5c', '#3a3768', '#28264c', '#a48aff', '#8affea'],
  ];
  const zoneAt = (y) => ZONES[Math.floor(Math.max(0, y) / ZONE) % ZONES.length];
  const medal = (n) => (n >= 450 ? '🥇' : n >= 250 ? '🥈' : n >= 100 ? '🥉' : '');

  function towerMod() {
    let f = T.create((Math.random() * 2147483646) >>> 0), s = null, tapQ = 0, born = 0, over = 0, cam = 1, rot = 0, squash = 1, bits = [], pops = [], trail = [], hurtAt = -9, zone = 0, zoneAtT = -9, best = N.more.turm.best, passed = !best;
    const cols = () => G.colors[N.save.color], few = () => N.save.fxReduced || N.more.opt.calm;
    const spray = (x, y, list, n, v) => { for (let i = 0; i < (few() ? n / 3 : n); i++) { const a = Math.random() * 6.283, q = v * (0.4 + Math.random() * 0.6); bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q + 2, r: 0.07 + Math.random() * 0.09, c: list[i % list.length], t: 0.5 + Math.random() * 0.4 }); } if (bits.length > 220) bits.splice(0, bits.length - 220); };
    const say = (text, color, size) => pops.push({ text, color, size: size || 20, x: f.x, y: f.y + 1.1, t: N.now() });
    function events() {
      for (const ev of f.ev) {
        if (ev.e === 'jump') { A.sfx('pop'); squash = 1.25; spray(f.x, f.y, [cols()[0]], 5, 4); }
        else if (ev.e === 'turn') { A.sfx('bounce'); squash = 1.3; spray(f.x, f.y, ['#ffffff', cols()[1]], 9, 6); }
        else if (ev.e === 'land') { squash = 0.72; spray(f.x - f.side * -0.4, f.y, ['rgba(255,255,255,0.8)'], 4, 3); }
        else if (ev.e === 'spring') { A.sfx('pad'); spray(f.x, f.y, ['#ffd84a', '#ffffff'], 14, 8); }
        else if (ev.e === 'coin') { A.coinNote(4 + f.coins % 12); spray(ev.x, ev.y, ['#ffd84a', '#fff3b0'], 10, 6); }
        else if (ev.e === 'hit') { hurtAt = N.now(); A.sfx('hit'); N.fx.shake(0.25); N.buzz(70); say('−1 Herz', '#ff6f91', 22); spray(f.x, f.y, cols(), 24, 9); }
        else if (ev.e === 'water') { hurtAt = N.now(); A.sfx('splash'); N.fx.shake(0.18); N.buzz(70); say('Platsch! −1 Herz', '#ff6f91', 22); spray(f.x, f.water, ['#8ae0ff', '#ffffff', '#4aa8ff'], 34, 11); }
        else if (ev.e === 'over') { over = 1.5; A.stopMusic(true); A.sfx('die'); spray(f.x, f.y, cols().concat('#ffffff'), 44, 12); }
      }
      f.ev.length = 0;
      const z = Math.floor(f.top / ZONE); if (z > zone) { zone = z; zoneAtT = N.now(); A.sfx('portal'); }
      if (!passed && f.top > best) { passed = true; A.sfx('star'); say('Neuer Rekord!', '#ffe066', 26); }
    }
    return {
      label: 'Endlos-Turm', noBar: true, noLevel: true, hideMain: true, endless: true,
      get tower() { return f; }, set tower(v) { f = v; },
      start(q) { s = q; born = N.now(); },
      restart() { play(); },
      key(code, down) { const own = N.more.opt.key; if (['Space', 'ArrowUp', 'KeyW', 'Enter', 'NumpadEnter', 'ArrowLeft', 'ArrowRight'].indexOf(code) === -1 && (!own || code !== own)) return false; if (down) { if (!held[code]) tapQ++; held[code] = 1; } else held[code] = 0; return true; },
      pointer(id, x, down) { if (down) tapQ++; },
      release() { tapQ = 0; held = {}; },
      simulate(dt) {
        if (over > 0) { over -= dt; if (over <= 0) { over = -1; done(); } return; }
        if (over < 0 || N.now() - born < 0.5) { tapQ = 0; return; }
        const tap = tapQ > 0; if (tap) tapQ--;
        T.step(f, dt, tap); s.time += dt; events();
      },
      frame(dt) {
        if (!s) return;
        cam += (Math.max(f.y, f.top - 6) - cam) * Math.min(1, dt * 6);
        const target = f.air ? rot + (f.vx > 0 ? 1 : -1) * dt * 9 : Math.round(rot / (Math.PI / 2)) * (Math.PI / 2); rot = f.air ? target : rot + (target - rot) * Math.min(1, dt * 26);
        squash += (1 - squash) * Math.min(1, dt * 11);
        bits.forEach((b) => { b.t -= dt; b.vy -= 22 * dt; b.x += b.vx * dt; b.y += b.vy * dt; }); bits = bits.filter((b) => b.t > 0);
        trail.push([f.x, f.y]); if (trail.length > 14) trail.shift();
      },
      world() { paint(); },
      hud() {
        const c = G.ctx, t = N.now(), V = G.viewW, shake = t - hurtAt < 0.5 ? Math.sin(t * 60) * 5 : 0, age = t - born;
        c.save(); c.textBaseline = 'middle'; c.textAlign = 'left'; G.outlinedText('♥'.repeat(f.hearts) + '♡'.repeat(T.HEARTS - f.hearts), 16 + shake, 32, 30, '#ff6f91', 6);
        c.textAlign = 'center'; G.outlinedText(Math.floor(f.top) + ' m', V / 2, 34, 38, '#ffffff', 8); if (best) G.outlinedText('Rekord ' + best + ' m', V / 2, 62, 14, '#ffe066', 4);
        const q = t - zoneAtT; if (q < 2.2) { c.globalAlpha = Math.min(1, (2.2 - q) * 1.6, q * 5); G.outlinedText(zoneAt(f.top)[0], V / 2, G.viewH * 0.27, 40, '#ffe066', 9); c.globalAlpha = 1; }
        if (N.more.turm.runs < 3 && f.top < 14 && !over) { c.globalAlpha = Math.min(1, age * 2); G.outlinedText('Tippen: hinüberspringen', V / 2, G.viewH * 0.24, 25, '#ffe066', 7); G.outlinedText('In der Luft nochmals tippen: umkehren', V / 2, G.viewH * 0.24 + 32, 19, '#ffffff', 6); c.globalAlpha = 1; }
        if (over) G.outlinedText(f.over === 'water' ? 'Nass geworden!' : 'Abgestürzt!', V / 2, G.viewH * 0.4, 52, '#ff6f91', 11);
        c.restore(); return true;
      },
    };
    function paint() {
      const c = G.ctx, t = N.now(), V = G.viewW, H = G.viewH, k = H / 13.6, x0 = V / 2 - T.W * k / 2, X = (x) => x0 + x * k, Y = (y) => H * 0.63 - (y - cam) * k, lo = cam - 6, hi = cam + 10, z = zoneAt(cam), warn = N.more.opt.contrast ? DANGER : z[5];
      // Himmel; an der Grenze zur nächsten Gegend weich gemischt
      const next = zoneAt(cam + 6), g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, next[1]); g.addColorStop(1, z[2]); c.fillStyle = g; c.fillRect(0, 0, V, H);
      // Ferne im Schacht: langsam ziehende Muster je Gegend
      c.save(); c.beginPath(); c.rect(x0, 0, T.W * k, H); c.clip(); c.globalAlpha = 0.16; c.fillStyle = '#ffffff'; c.strokeStyle = '#ffffff';
      const n = Math.floor(cam / ZONE) % ZONES.length;
      for (let i = Math.floor((cam * 0.45 - 8) / 2.4); i < (cam * 0.45 + 12) / 2.4; i++) {
        const yy = H * 0.63 - (i * 2.4 - cam * 0.45) * k, xx = x0 + ((i * 97 % 60) / 60 * 0.8 + 0.1) * T.W * k, r = k * (0.35 + (i * 31 % 10) / 14);
        if (n === 2) { c.lineWidth = k * 0.12; c.beginPath(); c.arc(xx, yy, r, 0, 6.29); c.stroke(); c.save(); c.translate(xx, yy); c.rotate(t * (i % 2 ? 0.4 : -0.4)); for (let j = 0; j < 8; j++) { c.rotate(Math.PI / 4); c.fillRect(r, -k * 0.09, k * 0.2, k * 0.18); } c.restore(); }
        else if (n === 4 || n === 3) { c.beginPath(); c.ellipse(xx + Math.sin(t * 0.3 + i) * k * 0.6, yy, r * 1.9, r * 0.7, 0, 0, 6.29); c.fill(); }
        else if (n === 5) { c.beginPath(); c.arc(xx, yy, 1.5 + (i & 3), 0, 6.29); c.fill(); }
        else { c.lineWidth = 2; c.beginPath(); c.moveTo(xx, yy - r); c.quadraticCurveTo(xx + Math.sin(t + i) * r * 0.5, yy, xx, yy + r * 1.6); c.stroke(); }
      }
      c.restore();
      // Mauern links und rechts bis zum Bildrand
      for (let i = Math.floor(lo); i < hi; i++) {
        const q = zoneAt(i), yy = Y(i + 1), odd = ((i % 2) + 2) % 2;
        c.fillStyle = q[3]; c.fillRect(0, yy, x0, k + 1); c.fillRect(x0 + T.W * k, yy, V - x0 - T.W * k, k + 1);
        c.fillStyle = q[4]; c.fillRect(0, yy + k - 2, x0, 2.5); c.fillRect(x0 + T.W * k, yy + k - 2, V, 2.5);
        for (let j = 0; j < x0 / k + 1; j += 2) { const a = (j + odd) * k; c.fillRect(x0 - a - k, yy, 2.5, k); c.fillRect(x0 + T.W * k + a + k, yy, 2.5, k); }
        if (q[6] && i % 5 === 2) [-1, 1].forEach((sd) => { const wx = sd < 0 ? x0 - k * (3.4 + (i * 7 % 3)) : x0 + T.W * k + k * (2.4 + (i * 11 % 3)); if ((i * 13 + sd) % 3 === 0) return; c.fillStyle = q[6]; c.globalAlpha = 0.85; c.beginPath(); c.arc(wx + k * 0.5, yy, k * 0.5, Math.PI, 0); c.rect(wx, yy, k, k * 0.9); c.fill(); c.globalAlpha = 1; c.fillStyle = q[4]; c.fillRect(wx + k * 0.46, yy - k * 0.5, k * 0.08, k * 1.4); });
      }
      c.fillStyle = z[5]; c.fillRect(x0 - 3, 0, 3, H); c.fillRect(x0 + T.W * k, 0, 3, H);
      // Höhenmarken und Rekord
      c.textBaseline = 'middle'; c.font = '600 ' + Math.round(k * 0.36) + 'px ' + G.FONT; c.fillStyle = 'rgba(255,255,255,0.75)';
      for (let m = Math.ceil(lo / 10) * 10; m < hi; m += 10) if (m > 0) { c.textAlign = 'right'; c.fillText(m + ' m', x0 - 12, Y(m)); c.fillRect(x0 - 9, Y(m) - 1, 9, 2.5); }
      if (best && best > lo && best < hi) { c.save(); c.strokeStyle = '#ffe066'; c.lineWidth = 3; c.setLineDash([10, 8]); c.beginPath(); c.moveTo(x0, Y(best)); c.lineTo(x0 + T.W * k, Y(best)); c.stroke(); c.restore(); c.textAlign = 'left'; G.outlinedText('Rekord', x0 + T.W * k + 12, Y(best), 15, '#ffe066', 4); }
      // Teile
      for (const q of f.items) {
        if ((q.y1 || q.y) < lo - 1 || q.y > hi + 1) continue;
        if (q.k === 'w') { const cnt = Math.max(1, Math.round((q.y1 - q.y) / 0.62)), h = (q.y1 - q.y) / cnt; c.fillStyle = N.more.opt.contrast ? DANGER : '#0c0a22'; c.strokeStyle = warn; c.lineWidth = 2.5; c.lineJoin = 'round'; for (let i = 0; i < cnt; i++) { const a = Y(q.y + i * h), b = Y(q.y + (i + 1) * h), wx = q.s < 0 ? X(0) : X(T.W), tip = wx - q.s * k * 0.56; c.beginPath(); c.moveTo(wx, a); c.lineTo(tip, (a + b) / 2); c.lineTo(wx, b); c.closePath(); c.fill(); c.stroke(); } }
        else if (q.k === 'e') { const wx = q.s < 0 ? X(0) : X(T.W) - k * 0.24, a = Y(q.y1), h = Y(q.y) - a; c.fillStyle = 'rgba(190,240,255,0.92)'; c.fillRect(wx, a, k * 0.24, h); c.fillStyle = '#ffffff'; for (let i = 0; i < h / (k * 0.9); i++) c.fillRect(wx + k * 0.05, a + ((i * 0.9 + t * 0.5) % (h / k)) * k, k * 0.07, k * 0.3); }
        else if (q.k === 'f') { const wx = q.s < 0 ? X(0) : X(T.W), pu = 0.16 + 0.05 * Math.sin(t * 9); c.fillStyle = '#ffd84a'; c.strokeStyle = G.INK; c.lineWidth = 3; c.beginPath(); c.ellipse(wx, Y(q.y), k * (0.3 + pu), k * 1.2, 0, q.s < 0 ? -Math.PI / 2 : Math.PI / 2, q.s < 0 ? Math.PI / 2 : Math.PI * 1.5); c.closePath(); c.fill(); c.stroke(); c.fillStyle = G.INK; c.font = '700 ' + Math.round(k * 0.5) + 'px ' + G.FONT; c.textAlign = 'center'; c.fillText('⇧', wx - q.s * k * 0.23, Y(q.y)); }
        else if (q.k === 'o') { const xx = X(T.sawX(q, f.t)), yy = Y(q.y), r = q.r * k; if (q.a) { c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 3; c.setLineDash([5, 6]); c.beginPath(); c.moveTo(X(q.x - Math.abs(q.a)), yy); c.lineTo(X(q.x + Math.abs(q.a)), yy); c.stroke(); c.setLineDash([]); } c.save(); c.translate(xx, yy); c.rotate(t * 5); c.beginPath(); for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10, rr = i % 2 ? r * 0.78 : r * 1.08; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fillStyle = N.more.opt.contrast ? DANGER : '#0c0a22'; c.fill(); c.strokeStyle = warn; c.lineWidth = 3; c.stroke(); c.fillStyle = warn; c.beginPath(); c.arc(0, 0, r * 0.26, 0, 6.29); c.fill(); c.restore(); }
        else if (q.k === 'b') { const a = q.s < 0 ? X(0) : X(T.W - q.len), w = q.len * k, yy = Y(q.y); c.save(); c.strokeStyle = N.more.opt.contrast ? DANGER : '#ff5a8a'; c.lineWidth = 7; c.globalAlpha = 0.35; c.beginPath(); c.moveTo(a, yy); c.lineTo(a + w, yy); c.stroke(); c.globalAlpha = 1; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 14; i++) c.lineTo(a + w * i / 14, yy + (i && i < 14 ? Math.sin(i * 2.7 + Math.floor(t * (few() ? 4 : 18)) * 1.9) * k * 0.13 : 0)); c.stroke(); c.restore(); [a, a + w].forEach((q2) => { c.fillStyle = '#0c0a22'; c.strokeStyle = '#ff5a8a'; c.lineWidth = 3; c.beginPath(); c.arc(q2, yy, k * 0.2, 0, 6.29); c.fill(); c.stroke(); }); }
        else if (q.k === 'c') { const sx = Math.max(0.16, Math.abs(Math.cos(t * 2.6 + q.id))); c.save(); c.translate(X(q.x), Y(q.y) + Math.sin(t * 3 + q.id) * 3); c.scale(sx, 1); c.fillStyle = '#ffd84a'; c.strokeStyle = '#8a5a00'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, k * 0.32, 0, 6.29); c.fill(); c.stroke(); c.restore(); }
      }
      // Figur
      if (f.over === '') {
        c.save(); trail.forEach((p, i) => { c.globalAlpha = i / trail.length * 0.35; c.fillStyle = cols()[0]; const r = k * 0.42 * i / trail.length; c.fillRect(X(p[0]) - r, Y(p[1]) - r, r * 2, r * 2); }); c.restore();
        c.save(); if (f.safe > 0) c.globalAlpha = 0.45 + 0.4 * Math.abs(Math.sin(t * 13)); c.translate(X(f.x), Y(f.y)); if (f.air) c.rotate(rot); c.scale(f.air ? 1 : squash, f.air ? 1 : 2 - squash); c.shadowColor = cols()[0]; c.shadowBlur = 14; G.cubeOn(c, k * 0.94, cols(), N.face); c.restore();
        if (f.air && f.turn && f.t > 0.2) { c.save(); c.globalAlpha = 0.55; c.strokeStyle = '#ffffff'; c.lineWidth = 2.5; c.beginPath(); c.arc(X(f.x), Y(f.y), k * 0.82, 0, 6.29); c.stroke(); c.restore(); }      // Ring = Umkehren ist noch frei
      }
      bits.forEach((b) => { c.globalAlpha = Math.min(1, b.t * 2.4); c.fillStyle = b.c; const r = b.r * k; c.fillRect(X(b.x) - r, Y(b.y) - r, r * 2, r * 2); }); c.globalAlpha = 1;
      // Wasser
      const wy = Y(f.water);
      if (wy < H + 20) { const wave = (x, p) => wy + Math.sin(x * 0.035 + t * 2.6 + p) * 5 + Math.sin(x * 0.011 - t * 1.7) * 6; c.save(); const wg = c.createLinearGradient(0, wy, 0, H); wg.addColorStop(0, 'rgba(64,180,255,0.72)'); wg.addColorStop(1, 'rgba(12,50,130,0.92)'); [[0.45, 1.4, -7], [1, 0, 0]].forEach(([al, p, d]) => { c.globalAlpha = al; c.fillStyle = wg; c.beginPath(); c.moveTo(0, H + 5); for (let x = 0; x <= V + 14; x += 14) c.lineTo(x, wave(x, p) + d); c.lineTo(V, H + 5); c.closePath(); c.fill(); }); c.strokeStyle = '#dff6ff'; c.lineWidth = 3.5; c.beginPath(); for (let x = 0; x <= V + 14; x += 14) c.lineTo(x, wave(x, 0)); c.stroke(); c.fillStyle = 'rgba(255,255,255,0.5)'; for (let i = 0; i < 12; i++) { const bx = x0 + (i * 61 % 100) / 100 * T.W * k, by = H - ((t * 40 + i * 53) % Math.max(20, H - wy)); if (by > wy + 12) { c.beginPath(); c.arc(bx, by, 2 + i % 3, 0, 6.29); c.fill(); } } c.restore(); }
      else { const d = f.y - f.water; if (d < 13) { c.textAlign = 'center'; G.outlinedText('🌊 ' + Math.ceil(d) + ' m', V / 2, H - 22, 17, '#8ae0ff', 5); } }
      if (N.now() - hurtAt < 0.18 && !few()) { c.fillStyle = 'rgba(255,60,90,0.18)'; c.fillRect(0, 0, V, H); }
      c.textAlign = 'center'; c.textBaseline = 'middle'; pops = pops.filter((p) => t - p.t < 1); pops.forEach((p) => { const q = t - p.t; c.globalAlpha = 1 - q * q; G.outlinedText(p.text, X(p.x), Y(p.y) - q * 40, p.size, p.color, 6); }); c.globalAlpha = 1;
    }
    function done() {
      const m = N.more.turm, h = Math.floor(f.top), rec = h > m.best, old = m.best;
      m.best = Math.max(m.best, h); m.runs++; m.coins += f.coins; N.writeMore(); N.checkAch(); N.goMenu(); N.report('turm', { m: h });
      show({ h, rec, old, coins: f.coins, why: f.over, zone: zoneAt(f.top)[0] });
    }
  }
  let held = {};
  function play() {
    N.openWindow('turm', false); N.openWindow('hall', false); held = {};
    let i = Math.floor(Math.random() * 125); while (window.LEVELS[i].takt || window.LEVELS[i].music.bpm < 130) i = (i + 1) % 125;
    const def = { id: 'draft:turm', name: 'Endlos-Turm', difficulty: 3, colors: window.LEVELS[0].colors, music: window.LEVELS[i].music, extras: [], look: {}, map: [['.'.repeat(80)]] };
    N.startCustom(def, { label: 'Zurück', mod: towerMod(), level: E.parseLevel(def), onExit() { N.goMenu(); show(); } });
  }
  function show(r) {
    const m = N.more.turm;
    $('tuTitle').textContent = r ? r.h + ' Meter ' + medal(r.h) : 'Endlos-Turm';
    $('tuText').textContent = r ? (r.rec ? 'Neuer Rekord! ' : 'Dein Rekord: ' + r.old + ' m. ') + 'Gekommen bis „' + r.zone + '“, ' + r.coins + (r.coins === 1 ? ' Münze.' : ' Münzen.')
      : 'Spring von Wand zu Wand nach oben, unten steigt das Wasser. In der Luft kannst du einmal umkehren. Münzen drücken das Wasser zurück.' + (m.best ? ' Dein Rekord: ' + m.best + ' m ' + medal(m.best) : '');
    $('tuGo').lastChild.textContent = r ? 'Nochmal' : 'Los geht\'s'; N.openWindow('turm', true);
  }
  $('tuGo').onclick = () => { A.sfx('click'); N.blurActive(); play(); };
  $('tuClose').onclick = () => { A.sfx('click'); N.openWindow('turm', false); N.buildMenu(); };
  function badge(c, w, h) {
    c.fillStyle = '#1f5a68'; c.fillRect(0, 0, w, h); c.fillStyle = '#33566a'; c.fillRect(0, 0, w * 0.2, h); c.fillRect(w * 0.8, 0, w * 0.2, h); c.fillStyle = '#22404f'; for (let y = 0; y < h; y += 10) { c.fillRect(0, y, w * 0.2, 2); c.fillRect(w * 0.8, y, w * 0.2, 2); }
    c.fillStyle = '#0c0a22'; c.strokeStyle = '#5ee6ff'; c.lineWidth = 2; [[0.2, 1, 0.12], [0.8, -1, 0.42]].forEach(([x, d, y]) => { for (let i = 0; i < 2; i++) { c.beginPath(); c.moveTo(w * x, h * y + i * 9); c.lineTo(w * x + d * 9, h * y + i * 9 + 4.5); c.lineTo(w * x, h * y + i * 9 + 9); c.closePath(); c.fill(); c.stroke(); } });
    c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 2.5; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(w * 0.26, h * 0.68); c.quadraticCurveTo(w * 0.5, h * 0.3, w * 0.68, h * 0.4); c.stroke(); c.setLineDash([]);
    c.save(); c.translate(w * 0.5, h * 0.42); c.rotate(0.5); G.cubeOn(c, Math.min(w, h) * 0.26, G.playerColors(), N.face); c.restore(); c.fillStyle = 'rgba(64,180,255,0.9)'; c.fillRect(0, h * 0.82, w, h * 0.2); c.fillStyle = '#dff6ff'; c.fillRect(0, h * 0.81, w, 2.5);
  }
  window.NeonTurm = { play, open: () => show(), medal };
  window.NeonHall.add({ id: 'turm', name: 'Endlos-Turm', text: 'Von Wand zu Wand nach oben, das Wasser steigt', open: () => show(), badge: () => (N.more.turm.best ? N.more.turm.best + ' m ' + medal(N.more.turm.best) : ''), paint: (cv) => G.paintOn(cv, 60, 60, (c) => { c.beginPath(); c.rect(4, 4, 52, 52); c.clip(); c.translate(4, 4); badge(c, 52, 52); }) });
  G.paintOn($('tuPic'), 240, 100, (c) => badge(c, 240, 100));
})();
