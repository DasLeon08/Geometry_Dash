/*
 * Neon Hop – Münzregen: 60 Sekunden, so viele Münzen wie möglich. Ein Sturz beendet nichts, er kostet drei Sekunden.
 * Je höher eine Münze hängt, desto mehr zählt sie (Bronze 1, Silber 2, Gold 5). Wer dranbleibt, vervielfacht bis ×5; alle
 * 15 Sekunden ist fünf Sekunden lang Goldrausch, dann zählt alles doppelt.
 * Strecke: zufällige Folge der Muster in PARTS (prüfen: node tools/verify-regen.js). Stand: neonhop.more.v1, Feld regen.
 */
(function (root) {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const K = isNode ? require('./kit.js') : root.NeonKit;
  const { seg, flyer, roller, drift, bubbleTower, hoists } = K;
  const col = (n, fn) => Array.from({ length: n }, (q, i) => fn(i));
  /** Münzen entlang eines Sprungs ab Spalte x, Boden h (Scheitel gut zwei Kacheln höher). */
  const arc = (x, h, high) => [[x, h + 1], [x + 1, h + 2], [x + 2, h + (high ? 3 : 2)], [x + 3, h + 2], [x + 4, h + 1]].map((p) => ['c', p[0], p[1]]);
  const put = (s, list) => { list.forEach((p) => s.put(p[0], p[1], p[2])); return s; };

  // Jedes Muster beginnt und endet am Boden im Würfel-Modus
  const PARTS = {
    hops: () => { const s = seg(44); [6, 17, 28].forEach((x) => { s.fill('^', x + 3, 0, 2, 1); put(s, arc(x + 1, 0, true)); }); return put(s, col(4, (i) => ['c', 37 + i, 0])).rows(); },
    steps: () => { const s = seg(44); [[6, 1], [13, 2], [20, 3], [27, 2]].forEach(([x, h]) => { s.floor(x, 4, h); put(s, [['c', x + 1, h], ['c', x + 2, h], ['c', x + 5, h + 2]]); }); return put(s, [['c', 22, 6], ['c', 23, 6]]).rows(); },
    cloud: () => { const s = seg(44); s.put('_', 8, 0).put('_', 25, 0); [11, 28].forEach((x) => put(s, [].concat(col(4, (i) => ['c', x + i, 5]), col(4, (i) => ['c', x + i, 4]), col(2, (i) => ['c', x + 1 + i, 6])))); return put(s, col(3, (i) => ['c', 18 + i, 0])).rows(); },
    tiers: () => { const s = seg(56); s.put('o', 10, 2).fill('#', 14, 3, 26, 1); put(s, col(12, (i) => ['c', 15 + i * 2, 4])); put(s, [['^', 22, 4], ['^', 31, 4], ['c', 22, 6], ['c', 23, 6], ['c', 31, 6], ['c', 32, 6]]); put(s, col(7, (i) => ['c', 16 + i * 3, 0])); s.put('^', 24, 0).put('^', 33, 0); return s.rows(); },
    ringway: () => { const s = seg(50); s.fill('^', 9, 0, 24, 1).put('o', 9, 2).put('o', 13, 3).put('o', 17, 4).put('o', 21, 4).put('o', 25, 4).put('r', 29, 3); return put(s, [[11, 4], [12, 4], [15, 5], [16, 5], [19, 6], [20, 6], [23, 6], [24, 6], [27, 6], [28, 5], [32, 3], [33, 2]].map((p) => ['c', p[0], p[1]])).rows(); },
    ship: () => { const w = 92, y = [4, 5, 6, 7, 7, 7, 6, 5, 4, 3, 2, 2, 2, 3]; return flyer('S', { w, put: col(32, (i) => ['c', 14 + i * 2, y[i % 14]]).concat(col(6, (i) => ['c', 24 + i * 9, i % 2 ? 8 : 0])) }); },
    wave: () => { const tri = (i) => { const q = i % 12; return q < 6 ? 2 + q : 14 - q; }; return flyer('W', { w: 78, put: col(48, (i) => (i % 2 ? null : ['c', 12 + i, tri(i)])).filter(Boolean) }); },
    ball: () => roller('B', { w: 82, low: [[17, 5], [41, 5]], high: [[29, 5], [53, 4]], put: [].concat(col(4, (i) => ['c', 9 + i, 0]), col(5, (i) => ['c', 17 + i, 9]), col(3, (i) => ['c', 24 + i, 4 - i]), col(4, (i) => ['c', 30 + i, 0]), col(5, (i) => ['c', 41 + i, 9]), col(4, (i) => ['c', 54 + i, 0])) }),
    float: () => { const rows = drift({ taps: [11, 23, 34, 46], kinds: '', rest: 400 }).map((r) => r.replace(/[zQ^v]/g, '.').split('')); const slope = 7.2 / 10.4; let y = 0, d = 1; for (let i = 31; i < 570; i++) { if ([110, 230, 340, 460].indexOf(i) !== -1) d = -d; if (i % 16 === 0) { const cx = Math.floor(i / 10 + 0.5), cy = Math.floor(y + 0.5); if (rows[9 - cy][cx] === '.') rows[9 - cy][cx] = 'c'; } y += d * slope / 10; if (y >= 9) { y = 9; d = -1; } else if (y <= 0) { y = 0; d = 1; } } return rows.map((r) => r.join('')); },
    stars: () => { const s = seg(48); s.put('s', 5, 0).put('s', 7, 0).put('s', 9, 0).fill('^', 16, 0, 13, 1); return put(s, [[15, 2], [16, 3], [18, 4], [19, 5], [21, 6], [22, 7], [23, 7], [24, 7], [26, 6], [28, 4], [29, 3], [34, 0], [36, 0], [38, 0]].map((p) => ['c', p[0], p[1]])).rows(); },
    bubble: () => { const rows = bubbleTower(5, {}).map((r) => r.split('')); return rows.map((r, i) => r.map((ch, x) => { const y = 9 - i, over = x > 1 && x < r.length - 6 && ch === '.' && (rows[i + 1] || [])[x] === '#' && y >= 5; return over ? 'c' : ch; }).join('')); },
    lifts: () => { const rows = hoists(3, {}).map((r) => r.split('')), w = rows[0].length; return put({ put(ch, x, y) { if (rows[9 - y][x] === '.') rows[9 - y][x] = ch; } }, []) && (col(Math.floor((w - 24) / 3), (i) => 12 + i * 3).forEach((x, i) => { const y = [5, 6, 7, 6][i % 4]; if (rows[9 - y][x] === '.') rows[9 - y][x] = 'c'; }), rows.map((r) => r.join(''))); },
  };
  const EASY = ['hops', 'steps', 'cloud', 'tiers'];
  const value = (o) => (o.y >= 6 ? 5 : o.y >= 3 ? 2 : 1);
  if (isNode) { module.exports = { PARTS, value }; return; }

  // ----- Spiel ------------------------------------------------------------------------------------------------------------
  const N = root.NeonHop, E = root.Engine, A = root.GameAudio, G = N.gfx, $ = (id) => document.getElementById(id);
  const LIMIT = 60, FALL = 3, CHAIN = 1.6, RUSH = 15, RUSH_LEN = 5;
  const METAL = { 1: ['#e08a4a', '#8a4a1a', '#ffd0a8'], 2: ['#dfe8f4', '#7a8aa8', '#ffffff'], 5: ['#ffd84a', '#b88a00', '#fff6c0'] };
  function build() {
    const map = [['..................']], names = Object.keys(PARTS); let len = 18, last = '', n = 0, bag = [];
    while (len < 760) {
      if (!bag.length) bag = names.slice().sort(() => Math.random() - 0.5);
      let name = n < 2 ? EASY[Math.floor(Math.random() * EASY.length)] : bag.pop();
      if (name === last) name = names[(names.indexOf(name) + 1) % names.length];
      const rows = PARTS[name](); map.push(rows); len += rows[0].length; last = name; n++;
    }
    const base = root.LEVELS[Math.floor(Math.random() * 60)];
    const def = { id: 'draft:regen', name: 'Münzregen', difficulty: 2, colors: { bgTop: '#141a4a', bgBottom: '#7a3ab0', accent: '#ffe066', ground: '#1a1e52' }, music: base.music, extras: [], look: { bg: 1, bg2: 1, ground: 1, area: 0, particles: 0 }, map };
    return { def, level: E.parseLevel(def) };
  }
  function rainMod(b) {
    let s = null, held = false, queue = [], left = LIMIT, score = 0, coins = 0, chain = 0, mult = 1, top = 1, falls = 0, safe = 0, over = 0, hist = [], tick = 0, pops = [], hurt = -9, trail = [], trail2 = [], rot = 0, rot2 = 0, born = 0;
    const cols = () => G.colors[N.save.color];
    const rush = () => { const t = LIMIT - left; return t >= RUSH - 0.001 && t % RUSH < RUSH_LEN && left > 0; };
    function rewind() {
      const now = hist.length ? hist[hist.length - 1].time : 0, old = hist.filter((h) => h.time < now - 0.9), q = old.filter((h) => h.calm && h.time > now - 2.4).pop() || old.pop() || hist[0];
      const got = s.coins;
      s = q ? E.cloneState(q.s) : E.createState();
      s.dead = false; s.prevHeld = held; s.coins = got; if (s.twin) s.twin.coins = got;
      safe = 0.6; trail = []; trail2 = []; hist = hist.filter((h) => h.time <= s.time);
      N.game.state = s;
    }
    function take(id) {
      const o = b.level.objects[id], v = value(o) * mult * (rush() ? 2 : 1);
      coins++; score += v;
      const before = mult; chain = CHAIN; combo++; mult = combo >= 40 ? 5 : combo >= 24 ? 4 : combo >= 12 ? 3 : combo >= 5 ? 2 : 1; top = Math.max(top, mult);
      if (mult > before) { A.sfx('star'); pops.push({ x: o.x + 0.5, y: o.y + 1.4, t: N.now(), text: '×' + mult + '!', big: true }); }
      A.coinNote(combo);
      pops.push({ x: o.x + 0.5, y: o.y + 0.5, t: N.now(), text: '+' + v, v: value(o) });
      if (pops.length > 26) pops.shift();
    }
    let combo = 0;
    return {
      label: 'Münzregen', noBar: true, noLevel: true, hideMain: true, endless: true, rain: true,
      get left() { return undefined; }, get stand() { return { left, score, coins, mult, falls, over }; },
      start(q) { s = q; born = N.now(); },
      restart() { play(); },
      key(code, down) { const own = N.more.opt.key; if (['Space', 'ArrowUp', 'KeyW', 'Enter', 'NumpadEnter'].indexOf(code) === -1 && (!own || code !== own)) return false; queue.push(down); return true; },
      pointer(id, x, down) { queue.push(down); },
      release() { held = false; queue = []; },
      add(sec) { left = sec; },
      simulate(dt) {
        if (over > 0) { over -= dt; if (over <= 0) { over = -1; done(); } return; }
        if (over < 0) return;
        if (N.now() - born < 0.6) return;                                   // kurz schauen, dann los
        if (queue.length) held = queue.shift();
        const had = s.coins.size, ids = had;
        E.step(s, b.level, held, dt);
        left -= dt; safe = Math.max(0, safe - dt);
        if (chain > 0) { chain -= dt; if (chain <= 0) { combo = 0; mult = 1; } }
        if (s.coins.size > ids) Array.from(s.coins).slice(ids).forEach(take);
        s.events = s.events.filter((e) => e !== 'coin'); if (s.twin) s.twin.events = s.twin.events.filter((e) => e !== 'coin');
        const died = s.dead;
        if (!died) { if (s.events.includes('twin')) trail2 = []; N.fx.events(s, cols()); N.fx.wake(s, dt, cols()); rot = N.fx.turn(s, rot, dt); if (s.twin) { N.fx.events(s.twin, cols()); rot2 = N.fx.turn(s.twin, rot2, dt); } }
        else {
          N.fx.explode(s, cols()); N.fx.shake(0.18); A.sfx('hit'); N.buzz(50);
          if (safe <= 0) { left -= FALL; falls++; hurt = N.now(); combo = 0; mult = 1; chain = 0; }
          rewind();
        }
        if (s.x > b.level.length - 40) left = Math.min(left, 0);            // weiter gebaut ist nicht (nie nötig: 760 Kacheln)
        if (left <= 0) { left = 0; over = 1.4; A.stopMusic(true); A.sfx('win'); return; }
        if (tick++ % 30 === 0) { hist.push({ time: s.time, s: E.cloneState(s), calm: s.onGround && s.mode === 'cube' && s.gs === 1 && !s.twin }); if (hist.length > 50) hist.shift(); }
      },
      frame() { if (over || !s) return; const add = (l, q) => { l.push({ x: q.x + q.size / 2, y: q.y + q.size / 2 }); while (l.length > (q.mode === 'wave' ? 60 : 20)) l.shift(); }; add(trail, s); if (s.twin) add(trail2, s.twin); },
      coin(o, c, cx, cy, t) {
        const v = value(o), m = METAL[v], q = Math.abs(Math.cos(t * 2.6 + o.x * 0.35)), r = G.TS * (v === 5 ? 0.36 : v === 2 ? 0.32 : 0.28);
        c.save(); c.translate(cx, cy + Math.sin(t * 3 + o.x * 0.6) * 2.5); c.scale(Math.max(0.16, q), 1);
        if (v === 5 || rush()) { c.shadowColor = '#ffe066'; c.shadowBlur = 14; }
        c.fillStyle = m[0]; c.strokeStyle = m[1]; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0; c.stroke();
        c.fillStyle = m[2]; c.beginPath(); c.arc(-r * 0.3, -r * 0.3, r * 0.24, 0, Math.PI * 2); c.fill();
        c.restore();
      },
      world() {
        const c = G.ctx, t = N.now(), cs = cols();
        c.save(); if (safe > 0) c.globalAlpha = 0.45 + 0.4 * Math.abs(Math.sin(t * 12));
        G.drawTrail(trail, s, cs, N.face); G.drawAvatar(s.x, s.y, rot, s.mode, s.gs, cs, true, s.size, N.face);
        if (s.twin) { G.drawTrail(trail2, s.twin, cs, N.face); G.drawAvatar(s.twin.x, s.twin.y, rot2, s.twin.mode, s.twin.gs, cs, true, s.twin.size, N.face); }
        c.restore();
        N.carry(s);
        c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
        pops = pops.filter((p) => t - p.t < 0.8);
        pops.forEach((p) => { const q = (t - p.t) / 0.8; c.globalAlpha = 1 - q * q; G.outlinedText(p.text, G.wx(p.x), G.wy(p.y) - q * 46, p.big ? 30 : p.v === 5 ? 21 : 16, p.big ? '#5ee6ff' : METAL[p.v || 1][0], p.big ? 7 : 5); });
        c.restore();
      },
      /** Regen im Hintergrund: Münzen fallen, im Goldrausch dichter. */
      behind() {
        const c = G.ctx, t = N.now(), n = N.save.fxReduced ? 8 : rush() ? 46 : 20;
        c.save();
        for (let i = 0; i < n; i++) { const sp = 90 + (i * 37 % 80), x = ((i * 211.3 - G.camX * G.TS * 0.16) % (G.viewW + 60) + G.viewW + 60) % (G.viewW + 60) - 30, y = (t * sp + i * 97) % (G.groundY + 40) - 20, r = 4 + i % 4; c.globalAlpha = rush() ? 0.5 : 0.26; c.fillStyle = i % 5 ? '#ffd84a' : '#ffffff'; c.beginPath(); c.ellipse(x, y, r * Math.max(0.2, Math.abs(Math.cos(t * 4 + i))), r, 0, 0, Math.PI * 2); c.fill(); }
        c.restore();
      },
      hud() {
        const c = G.ctx, t = N.now(), V = G.viewW, sec = Math.ceil(left), shake = t - hurt < 0.5 ? Math.sin(t * 60) * 5 : 0, hot = left < 10 && left > 0;
        c.save(); c.textBaseline = 'middle'; c.textAlign = 'center';
        G.outlinedText(String(sec), V / 2 + shake, 34 + (hot ? Math.abs(Math.sin(t * 6)) * -3 : 0), hot ? 46 : 38, hot ? '#ff6f91' : '#ffffff', 8);
        if (t - hurt < 0.9) { c.globalAlpha = 1 - (t - hurt) / 0.9; G.outlinedText('−' + FALL + ' s', V / 2 + 66, 38, 22, '#ff6f91', 5); c.globalAlpha = 1; }
        c.textAlign = 'left'; G.outlinedText(String(score), 16, 32, 36, '#ffe066', 7); G.outlinedText(coins + (coins === 1 ? ' Münze' : ' Münzen'), 17, 60, 14, '#ffffff', 4);
        if (mult > 1) { c.textAlign = 'center'; const w = 92, k = Math.max(0, chain / CHAIN); G.outlinedText('×' + mult, V / 2, 74, 26, '#5ee6ff', 6); c.fillStyle = G.INK; G.roundRect(V / 2 - w / 2 - 2, 90, w + 4, 9, 4.5); c.fill(); c.fillStyle = '#5ee6ff'; if (k > 0.06) { G.roundRect(V / 2 - w / 2, 92, w * k, 5, 2.5); c.fill(); } }
        if (rush()) { c.textAlign = 'center'; G.outlinedText('Goldrausch! Alles doppelt', V / 2, 118, 20 + Math.sin(t * 9) * 1.5, '#ffd84a', 6); }
        const a = Math.max(0, 1.6 - (t - born)); if (a > 0) { c.globalAlpha = Math.min(1, a * 1.6); c.textAlign = 'center'; G.outlinedText('Sammle alles, was glänzt!', V / 2, G.viewH * 0.36, 32, '#ffe066', 8); c.globalAlpha = 1; }
        if (over) { c.textAlign = 'center'; G.outlinedText('Zeit um!', V / 2, G.viewH * 0.38, 54, '#ffe066', 11); }
        c.restore();
        return true;
      },
    };
    function done() {
      const m = N.more.regen, rec = score > m.best;
      m.best = Math.max(m.best, score); m.runs++; m.most = Math.max(m.most, coins);
      N.writeMore(); N.checkAch(); N.goMenu(); N.report('regen', { score, coins });
      show({ score, coins, top, falls, rec, old: m.best });
    }
  }
  function play() {
    N.openWindow('regen', false); N.openWindow('hall', false);
    const b = build(), mod = rainMod(b);
    N.startCustom(b.def, { label: 'Zurück', mod, level: b.level, onExit() { N.goMenu(); show(); } });
  }
  const medal = (n) => (n >= 1000 ? '🥇' : n >= 600 ? '🥈' : n >= 300 ? '🥉' : '');
  function show(r) {
    const m = N.more.regen;
    $('rgTitle').textContent = r ? r.score + ' Punkte ' + medal(r.score) : 'Münzregen';
    $('rgText').textContent = r ? (r.rec ? 'Neuer Rekord! ' : 'Dein Rekord: ' + r.old + '. ') + r.coins + ' Münzen, höchste Serie ×' + r.top + ', ' + (r.falls ? r.falls + (r.falls === 1 ? ' Sturz' : ' Stürze') : 'kein Sturz') + '.'
      : 'Du hast 60 Sekunden. Hohe Münzen zählen mehr, dranbleiben vervielfacht. Ein Sturz kostet drei Sekunden.' + (m.best ? ' Dein Rekord: ' + m.best + ' ' + medal(m.best) : '');
    $('rgGo').lastChild.textContent = r ? 'Nochmal' : 'Los geht\'s';
    N.openWindow('regen', true);
  }
  $('rgGo').onclick = () => { A.sfx('click'); N.blurActive(); play(); };
  $('rgClose').onclick = () => { A.sfx('click'); N.openWindow('regen', false); N.buildMenu(); };
  G.paintOn($('rgPic'), 240, 90, (c) => { [[40, 30, 5], [80, 58, 2], [122, 26, 5], [160, 56, 1], [200, 34, 2]].forEach(([x, y, v]) => { const m = METAL[v]; c.fillStyle = m[0]; c.strokeStyle = m[1]; c.lineWidth = 4; c.beginPath(); c.arc(x, y, 17, 0, Math.PI * 2); c.fill(); c.stroke(); c.fillStyle = m[1]; c.font = '700 15px ' + G.FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(v), x, y + 1); }); });
  root.NeonRegen = { PARTS, value, play, open: () => show(), build };
  root.NeonHall.add({
    id: 'regen', name: 'Münzregen', text: '60 Sekunden sammeln, ein Sturz kostet nur Zeit', open: () => show(), badge: () => (N.more.regen.best ? N.more.regen.best + ' ' + medal(N.more.regen.best) : ''),
    paint: (cv) => G.paintOn(cv, 60, 60, (c) => { [[18, 16, 9, 2], [42, 12, 7, 1], [31, 32, 12, 5], [14, 45, 7, 1], [48, 44, 9, 2]].forEach(([x, y, r, v]) => { const m = METAL[v]; c.strokeStyle = 'rgba(94,200,255,0.55)'; c.lineWidth = 2.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y - r - 2); c.lineTo(x, y - r - 9); c.stroke(); c.fillStyle = m[0]; c.strokeStyle = m[1]; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.stroke(); }); }),
  });
})(typeof window !== 'undefined' ? window : this);
