/*
 * Neon Hop – Zufalls-Tour: ein Abenteuer aus kurzen Abschnitten bekannter Level. Nach jedem Abschnitt wählt man eine von drei
 * Karten: wohin es geht und welche Belohnung es dafür gibt. Drei Herzen, jede fünfte Runde ein Boss.
 *
 * Ein Abschnitt ist ein Stück eines echten Levels zwischen zwei ruhigen Stellen (Würfel am Boden, freie Strecke). Der Zustand am
 * Anfang kommt aus dem geprüften Lauf (js/solutions.js), darum ist jeder Abschnitt schaffbar.
 * Stand: neonhop.more.v1, Feld tour = { best Abschnitte, runs, gold } (gold = Münzen für den Laden).
 */
(function () {
  'use strict';
  const N = window.NeonHop, E = window.Engine, A = window.GameAudio, G = N.gfx, W = window.NeonWatch, K = window.NeonKarte, L = window.LEVELS, $ = (id) => document.getElementById(id);
  const DT = E.C.DT, pick = (a) => a[Math.floor(Math.random() * a.length)];
  const MAX_HEARTS = 5, GOLD = 5, BOSS_GOLD = 3;
  const PERKS = {
    herz: { name: 'Herz', text: 'Ein Leben mehr', ok: (T) => T.hearts < MAX_HEARTS, take: (T) => { T.hearts++; } },
    engel: { name: 'Schutzengel', text: 'Der nächste Sturz kostet kein Herz', ok: (T) => T.engel < 3, take: (T) => { T.engel++; } },
    sanduhr: { name: 'Sanduhr', text: 'Alles läuft etwas langsamer, bis zum Schluss', ok: (T) => T.sanduhr < 3, take: (T) => { T.sanduhr++; } },
    abkuerzung: { name: 'Abkürzung', text: 'Alle weiteren Abschnitte sind kürzer', ok: (T) => T.abkuerzung < 3, take: (T) => { T.abkuerzung++; } },
    karte: { name: 'Karte', text: 'Hier ist dir der Weg eingezeichnet', now: true, ok: () => true, take() { /* wirkt schon im Abschnitt */ } },
    schatz: { name: 'Schatz', text: GOLD + ' Münzen für den Laden', ok: () => true, take(T) { T.gold += GOLD; gold(GOLD); } },
  };
  const gold = (n) => { N.more.tour.gold += n; N.writeMore(); };
  let T = null;               // laufende Tour
  const cuts = new Map();     // Level → ruhige Stellen (Zustände)

  /** Ruhige Stellen eines Levels: Würfel am Boden, normales Tempo, sieben Kacheln vor ihm nichts, was wehtut. */
  function calm(i) {
    const def = L[i];
    if (cuts.has(def.id)) return cuts.get(def.id);
    const way = W.wayOf(def);
    if (!way || !way.won) { cuts.set(def.id, null); return null; }
    const level = E.parseLevel(def), s = E.createState(), out = [], rep = way.rep;
    const bad = level.objects.filter((o) => o.type !== 'block' && o.type !== 'coin').map((o) => o.x).concat(level.objects.filter((o) => o.type === 'block' && o.y < 3).map((o) => o.x)).sort((a, b) => a - b);
    let held = rep.h0, k = 0, b = 0;
    s.prevHeld = held;
    for (let n = 0; !s.dead && !s.won && n < 60000; n++) {
      while (k < rep.t.length && rep.t[k] === n) { held = !held; k++; }
      E.step(s, level, held, DT); s.events.length = 0;
      if (n % 12 || held || s.mode !== 'cube' || !s.onGround || s.gs !== 1 || s.size !== 1 || s.twin || s.speed !== 1 || s.y > 0.01 || s.wet || s.dash > 0 || s.bub > 0 || s.x < 12) continue;
      while (b < bad.length && bad[b] < s.x - 0.5) b++;
      if (b < bad.length && bad[b] < s.x + 7) continue;
      if (out.length && s.x - out[out.length - 1].x < 6) continue;
      out.push(E.cloneState(s));
    }
    const r = { level, spots: out, end: level.length };
    cuts.set(def.id, r);
    return r;
  }
  const bossAt = (def) => { const e = (def.extras || []).find((q) => q.t === 'boss' && !(q.p && q.p.hp === 0)); return e ? e.x : 0; };
  /** Ein Abschnitt aus Level i mit etwa sec Sekunden, oder null. */
  function section(i, sec, boss) {
    const c = calm(i);
    if (!c || c.spots.length < 2) return null;
    const far = sec * E.C.SPEED, S = c.spots, last = c.end - 10;
    let from = null;
    if (boss) { const x = bossAt(L[i]); from = S.filter((s) => s.x <= x + 4).pop() || S[0]; } else { const ok = S.filter((s) => S.some((q) => q.x >= s.x + far * 0.75 && q.x <= s.x + far * 1.5) || (last >= s.x + far * 0.75 && last <= s.x + far * 1.5)); if (!ok.length) return null; from = pick(ok); }
    const to = S.filter((q) => q.x >= from.x + far * 0.75 && q.x <= from.x + far * 1.6).map((q) => q.x).concat(last >= from.x + far * 0.6 && last <= from.x + far * 1.6 ? [last] : []);
    const x1 = to.length ? pick(to) : S.concat([{ x: last }]).find((q) => q.x >= from.x + far * 0.75);
    if (x1 === undefined) return null;
    const x = typeof x1 === 'number' ? x1 : x1.x, tags = [];
    if ((x - from.x) / E.C.SPEED > sec * 1.8) return null;      // zwischen den ruhigen Stellen liegt zu viel
    c.level.objects.forEach((o) => { if (o.x > from.x && o.x < x) { const w = K.PARTS[o.type]; if (w && tags.indexOf(w) === -1) tags.push(w); } });
    return { i, from, x0: from.x, x1: x, tags, boss: !!boss };
  }
  /** Drei Karten für die nächste Runde: eine eher leichte, eine passende, eine schwere mit guter Belohnung. */
  function cards() {
    const r = T.round, boss = r % 5 === 0, base = Math.min(4, 1 + Math.floor((r - 1) / 3)), sec = (9 + Math.min(8, r * 0.6)) * (1 - 0.15 * T.abkuerzung);
    const reach = Math.max(3, L.reduce((m, d) => (N.save.levels[d.id] && N.save.levels[d.id].done ? Math.max(m, d.world + 1) : m), 1));
    const perks = Object.keys(PERKS).filter((k) => PERKS[k].ok(T)), good = ['herz', 'schatz', 'engel'].filter((k) => perks.indexOf(k) !== -1), out = [], used = new Set(T.seen);
    [Math.max(1, base - 1), base, Math.min(4, base + 1)].forEach((d, n) => {
      const pool = L.map((q, i) => i).filter((i) => L[i].world <= reach && (boss ? bossAt(L[i]) > 0 : L[i].difficulty === d));
      for (let tries = 0; tries < 40; tries++) {
        const i = pick(pool.length ? pool : L.map((q, j) => j));
        if (used.has(i) && tries < 28) continue;
        const q = section(i, sec, boss && bossAt(L[i]) > 0);
        if (!q) continue;
        const free = (n === 2 ? good : perks).filter((k) => !out.some((c) => c.perk === k));
        q.perk = pick(free.length ? free : perks); used.add(i); out.push(q);
        break;
      }
    });
    return out;
  }

  // ----- Spielen ----------------------------------------------------------------------------------------------------------
  function tourMod(q) {
    const run = T, way = q.perk === 'karte' ? W.wayOf(L[q.i]) : null;
    let stand = 0, state = 'los', over = false, hurt = -9, said = '';
    return {
      noLevel: true, noBar: true, endless: false, tour: q, label: 'Zufalls-Tour · Runde ' + run.round, get rate() { return run.sanduhr ? 1 - 0.07 * run.sanduhr : undefined; },
      get left() { return undefined; }, get state() { return state; },
      start(s) {
        if (over) { state = 'ende'; setTimeout(result, 0); }
        Object.assign(s, E.cloneState(q.from)); s.coins = new Set(); s.prevHeld = true;      // gehaltene Taste zählt nicht als Tipp
        N.fx.reset(s.x);
        N.game.attemptStartX = s.x;
        stand = N.now();
        if (state !== 'ende') state = 'los';
      },
      restart() { const s = N.game.state; if (state === 'los' || state === 'weiter' || s.dead) return; s.dead = true; this.die(); N.game.deathTimer = 0.2; },
      wait() { if (state === 'los' && N.now() - stand > 0.75) state = 'lauf'; return state !== 'lauf'; },
      step(s) {
        if (state !== 'lauf' || s.dead || s.x < q.x1) return;
        state = 'weiter';
        done(q);
      },
      die() {
        if (over) return;
        hurt = N.now();
        if (run.engel > 0) { run.engel--; said = 'Schutzengel!'; } else { run.hearts--; said = run.hearts > 0 ? '' : 'Ende der Reise'; }
        if (run.hearts <= 0) over = true;
      },
      key(code, down) {
        if (state !== 'weiter') return false;
        const k = ['Digit1', 'Digit2', 'Digit3'].indexOf(code);
        if (down && k >= 0 && !$('tour').classList.contains('hidden')) { const b = document.querySelectorAll('#toCards .to-card')[k]; if (b) b.click(); }
        return true;
      },
      world() {
        if (way) W.drawWay(way, true);
        // Ziel-Bogen am Ende des Abschnitts
        const c = G.ctx, x = G.wx(q.x1 + 0.5), y = G.wy(0), t = N.now(), top = G.wy(5.2);
        c.save(); c.lineWidth = 7; c.strokeStyle = G.INK; c.beginPath(); c.moveTo(x, y); c.lineTo(x, top); c.stroke(); c.lineWidth = 3; c.strokeStyle = '#ffffff'; c.stroke();
        for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { c.fillStyle = (r + i) % 2 ? '#ffffff' : G.INK; c.fillRect(x + i * 11, top + r * 11 + Math.sin(t * 5 + i * 0.7) * (1 + i * 0.6), 11.5, 11.5); }
        c.restore();
      },
      hud() {
        const c = G.ctx, V = G.viewW, s = N.game.state, t = N.now(), w = Math.min(300, V * 0.34), x = (V - w) / 2, f = Math.max(0, Math.min(1, (s.x - q.x0) / (q.x1 - q.x0))), shake = t - hurt < 0.5 ? Math.sin(t * 60) * 4 : 0;
        c.save();
        c.fillStyle = G.INK; G.roundRect(x - 3, 17, w + 6, 18, 9); c.fill(); c.fillStyle = '#fff8ec'; G.roundRect(x, 20, w, 12, 6); c.fill(); if (f > 0.02) { c.fillStyle = '#2fbf6b'; G.roundRect(x, 20, Math.max(12, w * f), 12, 6); c.fill(); }
        c.textBaseline = 'middle'; c.textAlign = 'right'; G.outlinedText('Runde ' + run.round, x - 12, 27, 17, '#ffe066', 5);
        c.textAlign = 'center'; G.outlinedText('♥'.repeat(Math.max(0, run.hearts)) + '♡'.repeat(Math.max(0, 3 - run.hearts)), V / 2 + shake, 52, 22, '#ff6f91', 5);
        let ix = V / 2 + 14 + Math.max(3, run.hearts) * 11 + 14;
        ['engel', 'sanduhr', 'abkuerzung'].forEach((k) => { if (!run[k]) return; perkIcon(c, k, ix, 52, 11); if (run[k] > 1) { c.textAlign = 'left'; G.outlinedText('×' + run[k], ix + 11, 55, 12, '#fff', 3); ix += 16; } ix += 28; });
        if (state === 'los') { const q2 = Math.min(1, (t - stand) / 0.75); c.textAlign = 'center'; c.globalAlpha = Math.min(1, (1 - q2) * 3 + 0.25); G.outlinedText(L[q.i].name, V / 2, G.viewH * 0.3, 34, '#ffffff', 8); G.outlinedText(q.boss ? 'Boss!' : 'Mach dich bereit', V / 2, G.viewH * 0.3 + 34, 18, q.boss ? '#ff6f91' : '#ffe066', 5); }
        if (said && t - hurt < 1) { c.globalAlpha = 1; c.textAlign = 'center'; G.outlinedText(said, V / 2, G.viewH * 0.3, 34, said === 'Schutzengel!' ? '#5ee6ff' : '#ff6f91', 8); }
        c.restore();
        return true;
      },
    };
  }
  function go(q) {
    A.sfx('click');
    T.seen = T.seen.concat(q.i).slice(-9);
    N.openWindow('tour', false);
    N.blurActive();
    N.startLevel(q.i, false, false, false, tourMod(q));
  }
  /** Abschnitt geschafft: Belohnung, dann die nächsten Karten. */
  function done(q) {
    A.sfx('win');
    const p = PERKS[q.perk];
    p.take(T);
    if (q.boss) { T.gold += BOSS_GOLD; gold(BOSS_GOLD); }
    T.done++; T.round++;
    const m = N.more.tour;
    m.best = Math.max(m.best, T.done);
    N.writeMore(); N.checkAch();
    showCards((q.boss ? 'Boss überstanden! ' : 'Geschafft! ') + (p.now ? '' : p.name + ' erhalten.'));
  }

  // ----- Fenster: Karten und Ergebnis ------------------------------------------------------------------------------------------
  function perkIcon(c, k, x, y, r) {
    c.save(); c.translate(x, y); c.scale(r / 10, r / 10); c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = G.INK; c.lineWidth = 2.4;
    if (k === 'herz') { c.fillStyle = '#ff5a7a'; c.beginPath(); c.moveTo(0, 8); c.bezierCurveTo(-14, -2, -8, -12, 0, -5); c.bezierCurveTo(8, -12, 14, -2, 0, 8); c.fill(); c.stroke(); }
    else if (k === 'engel') { c.fillStyle = '#ffffff'; [-1, 1].forEach((s) => { c.beginPath(); c.moveTo(s * 2, 3); c.quadraticCurveTo(s * 13, 2, s * 11, -8); c.quadraticCurveTo(s * 5, -7, s * 2, -2); c.closePath(); c.fill(); c.stroke(); }); c.fillStyle = '#5ee6ff'; c.beginPath(); c.arc(0, 1, 4.4, 0, Math.PI * 2); c.fill(); c.stroke(); c.strokeStyle = '#ffd84a'; c.beginPath(); c.ellipse(0, -8, 5, 1.8, 0, 0, Math.PI * 2); c.stroke(); }
    else if (k === 'sanduhr') { c.fillStyle = '#ffe9b0'; c.beginPath(); c.moveTo(-6, -9); c.lineTo(6, -9); c.lineTo(1, 0); c.lineTo(6, 9); c.lineTo(-6, 9); c.lineTo(-1, 0); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#ffb03b'; c.beginPath(); c.moveTo(-4, 8); c.lineTo(4, 8); c.lineTo(0, 3); c.closePath(); c.fill(); }
    else if (k === 'abkuerzung') { c.fillStyle = '#7dff9a'; c.beginPath(); c.moveTo(-9, 3); c.lineTo(1, 3); c.lineTo(1, 8); c.lineTo(10, -1); c.lineTo(1, -9); c.lineTo(1, -4); c.lineTo(-9, -4); c.closePath(); c.fill(); c.stroke(); }
    else if (k === 'karte') { c.fillStyle = '#ffe9b0'; c.beginPath(); c.moveTo(-10, -6); c.lineTo(-3, -9); c.lineTo(4, -6); c.lineTo(10, -9); c.lineTo(10, 6); c.lineTo(4, 9); c.lineTo(-3, 6); c.lineTo(-10, 9); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = '#e0314f'; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(-7, 3); c.quadraticCurveTo(0, -6, 7, -2); c.stroke(); }
    else { c.fillStyle = '#b87a3a'; c.beginPath(); c.rect(-9, -3, 18, 11); c.fill(); c.stroke(); c.fillStyle = '#d99a4a'; c.beginPath(); c.moveTo(-9, -3); c.quadraticCurveTo(-8, -10, 0, -10); c.quadraticCurveTo(8, -10, 9, -3); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#ffd84a'; c.fillRect(-2, -5, 4, 6); }
    c.restore();
  }
  const status = () => '♥'.repeat(T.hearts) + (T.engel ? '  ·  Schutzengel ×' + T.engel : '') + (T.sanduhr ? '  ·  Sanduhr ×' + T.sanduhr : '') + (T.abkuerzung ? '  ·  Abkürzung ×' + T.abkuerzung : '') + (T.gold ? '  ·  ' + T.gold + ' Münzen' : '');
  function showCards(text) {
    const list = cards(), box = $('toCards');
    $('toTitle').textContent = T.round % 5 === 0 ? 'Runde ' + T.round + ': Boss!' : 'Runde ' + T.round;
    $('toText').textContent = text || 'Wähle, wohin es geht. Die Belohnung gibt es am Ende des Abschnitts.';
    $('toState').textContent = status();
    box.textContent = '';
    list.forEach((q, n) => {
      const d = L[q.i], b = document.createElement('button'), art = document.createElement('canvas'), ic = document.createElement('canvas'), name = document.createElement('b'), tags = document.createElement('small'), perk = document.createElement('div'), pn = document.createElement('b'), pt = document.createElement('small'), mid = document.createElement('span');
      b.className = 'to-card d' + d.difficulty; b.dataset.perk = q.perk;
      name.textContent = d.name; tags.textContent = ['', 'Leicht', 'Mittel', 'Schwer', 'Extrem'][d.difficulty] + (q.tags.length ? ' · ' + q.tags.slice(0, 3).join(', ') : '');
      pn.textContent = PERKS[q.perk].name; pt.textContent = PERKS[q.perk].text;
      mid.append(pn, pt); perk.className = 'to-perk'; perk.append(ic, mid);
      b.append(art, name, tags, perk);
      b.setAttribute('aria-label', (n + 1) + ': ' + d.name + ', Belohnung ' + PERKS[q.perk].name);
      b.onclick = () => go(q);
      box.appendChild(b);
      G.paintOn(ic, 38, 38, (c) => perkIcon(c, q.perk, 19, 20, 14));
      requestAnimationFrame(() => N.drawCardArt(art, d, Object.assign({}, calm(q.i).level, { artX: Math.floor(q.x0) + 4 })));
    });
    $('toEnd').textContent = 'Aufhören';
    N.openWindow('toAgain', false);
    N.openWindow('tour', true);
  }
  function result() {
    const run = T, m = N.more.tour, record = run.done > 0 && run.done >= m.best && run.done > run.was;
    m.runs++; N.writeMore(); N.checkAch();
    N.goMenu(); N.report('tour', { done: run.done });
    T = null;
    $('toTitle').textContent = run.done === 1 ? '1 Abschnitt geschafft' : run.done + ' Abschnitte geschafft';
    $('toText').textContent = record ? 'Neuer Rekord!' : 'Dein Rekord: ' + m.best;
    $('toState').textContent = run.gold ? run.gold + ' Münzen für den Laden gefunden' : 'Bis zur nächsten Reise!';
    $('toCards').textContent = '';
    $('toEnd').textContent = 'Schliessen';
    N.openWindow('toAgain', true); N.openWindow('tour', true);
  }
  function begin() {
    A.sfx('click');
    $('toAgain').disabled = true;
    W.load().then(() => {
      T = { round: 1, done: 0, hearts: 3, engel: 0, sanduhr: 0, abkuerzung: 0, gold: 0, seen: [], was: N.more.tour.best };
      showCards();
    }).catch(() => N.toast('Die Tour konnte nicht geladen werden. Bist du online?')).then(() => { $('toAgain').disabled = false; });
  }
  function open() {
    T = null;
    $('toTitle').textContent = 'Zufalls-Tour';
    $('toText').textContent = 'Kurze Abschnitte aus allen Welten. Nach jedem wählst du den nächsten Weg und eine Belohnung. Du hast drei Herzen, jede fünfte Runde wartet ein Boss.';
    $('toState').textContent = N.more.tour.best ? 'Dein Rekord: ' + N.more.tour.best + ' Abschnitte' : '';
    $('toCards').textContent = '';
    $('toEnd').textContent = 'Schliessen';
    N.openWindow('toAgain', true); N.openWindow('tour', true);
  }
  $('toAgain').onclick = begin;
  // Aufhören: die Tour ist zu Ende, der Rekord ist schon gespeichert
  $('toEnd').onclick = () => { A.sfx('click'); if (T) { result(); return; } N.openWindow('tour', false); if (N.game.scene === 'menu') N.buildMenu(); };

  window.NeonTour = { open, begin, section, calm, cards, PERKS, get run() { return T; } };
  window.NeonHall.add({
    id: 'tour', name: 'Zufalls-Tour', text: 'Karten wählen, Belohnungen sammeln, Bosse überstehen', open, badge: () => (N.more.tour.best ? 'Rekord ' + N.more.tour.best : ''),
    paint: (cv) => G.paintOn(cv, 60, 60, (c) => {
      [[-0.24, '#5ec8ff', 'herz', 20, 33], [0.02, '#ffd84a', 'karte', 30, 29], [0.26, '#ff8ae0', 'engel', 41, 33]].forEach((q) => { c.save(); c.translate(q[3], q[4]); c.rotate(q[0]); c.fillStyle = q[1]; c.strokeStyle = G.INK; c.lineWidth = 3; G.roundRect(-11, -17, 22, 34, 5); c.fill(); c.stroke(); perkIcon(c, q[2], 0, 0, 7.5); c.restore(); });
    }),
  });
})();
