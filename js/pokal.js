/*
 * Neon Hop – Wochen-Pokal: jede Woche fünf Stationen quer durch das Spiel, je bis zu drei Stempel. Ab 5 Stempeln gibt es den Pokal
 * in Bronze, ab 9 in Silber, ab 13 in Gold; er bleibt für immer im Regal. Die Stationen entstehen aus der Wochennummer, alle
 * Spieler haben dieselben. Gewertet wird über NeonHop.onResult (js/game.js): Es zählt jede Runde, egal von wo sie gestartet wurde.
 * Stand: neonhop.more.v1, Feld pokal ({ w2971: { 0: 2, 3: 1 } } = Stempel je Station). STATIONS und die Auswahl nie ändern, sonst
 * wechseln die Aufgaben mitten in der Woche; Neues nur mit einem Startdatum.
 */
(function () {
  'use strict';
  const N = window.NeonHop, A = window.GameAudio, G = N.gfx, L = window.LEVELS, $ = (id) => document.getElementById(id);
  const DAY = 864e5, CUPS = [0, 5, 9, 13], TIER = ['', 'Bronze', 'Silber', 'Gold'], PAY = [0, 3, 6, 10];
  const ANIMALS = ['Adler 🦅', 'Bienen 🐝', 'Delfin 🐬', 'Eulen 🦉', 'Fuchs 🦊', 'Frosch 🐸', 'Hasen 🐰', 'Igel 🦔', 'Kraken 🐙', 'Katzen 🐱', 'Koala 🐨', 'Krabben 🦀', 'Löwen 🦁', 'Mäuse 🐭', 'Panda 🐼', 'Pinguin 🐧', 'Schildkröten 🐢', 'Schmetterlings 🦋', 'Schnecken 🐌', 'Tiger 🐯', 'Wal 🐳', 'Wolfs 🐺', 'Affen 🐵', 'Einhorn 🦄'];
  const RULE = () => window.NeonRules.RULES, KLANG = L.filter((d) => d.takt).map((d) => d.id);
  const easy = L.filter((d) => d.difficulty <= 2 && !d.takt && d.world <= 10).map((d) => d.id);
  const at = (id) => L.findIndex((d) => d.id === id), nameOf = (id) => L[at(id)].name;

  /** Woche ab Montag 0 Uhr (UTC, Serveruhr), fortlaufend gezählt. */
  const weekOf = (ms) => Math.floor((Math.floor(ms / DAY) + 3) / 7), now = () => weekOf(N.nowMs());
  const start = (w) => (w * 7 - 3) * DAY;
  function kw(w) { const th = new Date(start(w) + 3 * DAY), y = th.getUTCFullYear(); return Math.floor((th - Date.UTC(y, 0, 1)) / DAY / 7) + 1; }
  function random(seed) { let s = (seed * 48271) % 2147483647 || 7; for (let i = 0; i < 5; i++) s = (s * 16807) % 2147483647; return (n) => { s = (s * 16807) % 2147483647; return s % n; }; }

  // Stationen: goals = Ziel für 1, 2, 3 Stempel; got(d) = Stempel für ein gemeldetes Ergebnis; icon = Bild aus der Spielhalle
  const STATIONS = {
    muenzen: (r) => { const id = easy[r(easy.length)]; return { kind: 'level', name: 'Level ' + (at(id) + 1) + ': ' + nameOf(id), goals: ['Schaff es ins Ziel', 'Ins Ziel mit 2 Münzen in einem Lauf', 'Ins Ziel mit allen 3 Münzen in einem Lauf'], got: (d) => (d.id !== id ? 0 : d.coins >= 3 ? 3 : d.coins === 2 ? 2 : 1), go: () => N.startLevel(at(id), false), icon: 'coin' }; },
    regel: (r) => { const id = easy[r(easy.length)], k = r(RULE().length); return { kind: 'regel', name: nameOf(id) + ' mit „' + RULE()[k].name + '“', goals: ['Schaff es ins Ziel', 'In höchstens 8 Versuchen', 'In höchstens 3 Versuchen'], got: (d) => (d.id !== id || d.rule !== k ? 0 : d.attempts <= 3 ? 3 : d.attempts <= 8 ? 2 : 1), go: () => window.NeonRules.play(at(id), k), icon: 'rules' }; },
    regen: () => ({ kind: 'regen', name: 'Münzregen', goals: ['Hol 250 Punkte', 'Hol 500 Punkte', 'Hol 900 Punkte'], got: (d) => (d.score >= 900 ? 3 : d.score >= 500 ? 2 : d.score >= 250 ? 1 : 0), go: () => window.NeonRegen.play(), icon: 'regen' }),
    duell: (r) => { const i = r(8), b = window.NeonScenery.BOSS_NAMES[window.NeonKonterRules.BOSSES[i].kind]; return { kind: 'duell', name: 'Boss-Duell gegen ' + b, goals: ['Besiege den Boss', 'Besiege ihn mit mindestens 2 Herzen', 'Besiege ihn ohne einen Treffer'], got: (d) => (d.index !== i || !d.win ? 0 : d.hearts >= 3 ? 3 : d.hearts === 2 ? 2 : 1), go: () => window.NeonKonter.play(i), icon: 'konter' }; },
    inf: () => ({ kind: 'inf', name: 'Infinity', goals: ['Komm 300 m weit', 'Komm 800 m weit', 'Komm 1600 m weit'], got: (d) => (d.dist >= 1600 ? 3 : d.dist >= 800 ? 2 : d.dist >= 300 ? 1 : 0), go: () => N.startInfinity({ mode: 'inf' }), icon: 'inf' }),
    takt: (r) => { const id = KLANG[r(KLANG.length)]; return { kind: 'takt', name: 'Im Takt: ' + nameOf(id), goals: ['Ins Ziel mit 50 % Takt', 'Ins Ziel mit 75 % Takt', 'Ins Ziel mit 90 % Takt'], got: (d) => (d.id !== id ? 0 : d.pct >= 90 ? 3 : d.pct >= 75 ? 2 : d.pct >= 50 ? 1 : 0), go: () => N.startLevel(at(id), false), icon: 'takt' }; },
    tour: () => ({ kind: 'tour', name: 'Zufalls-Tour', goals: ['Schaff 3 Abschnitte', 'Schaff 6 Abschnitte', 'Schaff 10 Abschnitte'], got: (d) => (d.done >= 10 ? 3 : d.done >= 6 ? 2 : d.done >= 3 ? 1 : 0), go: () => { window.NeonTour.open(); window.NeonTour.begin(); }, icon: 'tour' }),
    rush: () => ({ kind: 'rush', name: 'Boss-Rush', goals: ['Besiege 1 Boss', 'Besiege 3 Bosse', 'Besiege 6 Bosse'], got: (d) => (d.bosses >= 6 ? 3 : d.bosses >= 3 ? 2 : d.bosses >= 1 ? 1 : 0), go: () => N.startInfinity({ mode: 'rush' }), icon: 'rush' }),
  };
  /** Zwei Level-Stationen und drei der sechs Modi; in zwei Wochen kommen alle sechs dran. */
  const memo = {};
  function week(w) {
    if (memo[w]) return memo[w];
    const r = random(w), half = random(Math.floor(w / 2) + 90001), modes = ['regen', 'duell', 'inf', 'takt', 'tour', 'rush'];
    for (let i = 5; i > 0; i--) { const j = half(i + 1), q = modes[i]; modes[i] = modes[j]; modes[j] = q; }
    const pick = ['muenzen', 'regel'].concat(w % 2 ? modes.slice(3) : modes.slice(0, 3)), a = ANIMALS[(w * 7) % ANIMALS.length].split(' ');
    return (memo[w] = { w, kw: kw(w), name: a[0] + '-Pokal', sign: a[1], shape: w % 5, stations: pick.map((k) => STATIONS[k](r)) });
  }
  const card = (w) => N.more.pokal['w' + w] || {}, points = (w) => Object.keys(card(w)).reduce((n, k) => n + card(w)[k], 0);
  const tierOf = (n) => (n >= CUPS[3] ? 3 : n >= CUPS[2] ? 2 : n >= CUPS[1] ? 1 : 0);
  const won = () => Object.keys(N.more.pokal).map((k) => Number(k.slice(1))).filter((w) => tierOf(points(w))).sort((a, b) => b - a);

  function result(kind, d) {
    const w = now(), list = week(w).stations; let news = 0, name = '';
    const before = tierOf(points(w));
    list.forEach((q, i) => {
      if (q.kind !== kind) return;
      const n = q.got(d), old = card(w)[i] || 0; if (n <= old) return;
      if (!N.more.pokal['w' + w]) N.more.pokal['w' + w] = {};
      N.more.pokal['w' + w][i] = n; news += n - old; name = q.name;
    });
    if (!news) return;
    N.writeMore(); const t = tierOf(points(w));
    N.toast(t > before ? week(w).name + ' in ' + TIER[t] + ' gewonnen! 🏆' : 'Wochen-Pokal: ' + (news === 1 ? 'ein neuer Stempel' : news + ' neue Stempel') + ' (' + name + ')');
    N.checkAch();
  }
  N.onResult(result);

  // ----- Bild ---------------------------------------------------------------------------------------------------------------
  const METAL = [['#b9b2d6', '#8f87b5', '#d8d3ea'], ['#e0955a', '#8a4a1a', '#ffd3ab'], ['#d5dfee', '#74829f', '#ffffff'], ['#ffd84a', '#b07a00', '#fff6c0']];
  /** Pokal, 100 Einheiten hoch, Mitte unten bei (0, 0). tier 0 = noch nicht gewonnen (blass). */
  function cup(c, shape, tier, sign, label) {
    const m = METAL[tier]; c.save(); if (!tier) c.globalAlpha *= 0.55; c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = G.INK; c.lineWidth = 4;
    const g = c.createLinearGradient(-32, 0, 32, 0); g.addColorStop(0, m[1]); g.addColorStop(0.35, m[2]); g.addColorStop(0.6, m[0]); g.addColorStop(1, m[1]);
    const body = (fn) => { c.beginPath(); fn(); c.closePath(); c.fillStyle = g; c.fill(); c.stroke(); };
    // Sockel
    c.fillStyle = '#4a2f7a'; c.beginPath(); c.rect(-24, -17, 48, 17); c.fill(); c.stroke(); body(() => { c.moveTo(-15, -17); c.lineTo(-6, -27); c.lineTo(6, -27); c.lineTo(15, -17); });
    const handles = (y, r) => { [-1, 1].forEach((s) => { c.beginPath(); c.ellipse(s * 28, y, r, r * 1.15, 0, 0, Math.PI * 2); c.strokeStyle = G.INK; c.lineWidth = 10; c.stroke(); c.strokeStyle = m[0]; c.lineWidth = 4.5; c.stroke(); }); c.strokeStyle = G.INK; c.lineWidth = 4; };
    let y = -66;
    if (shape === 0) { handles(-74, 12); body(() => { c.moveTo(-30, -95); c.lineTo(30, -95); c.bezierCurveTo(30, -55, 16, -36, 6, -27); c.lineTo(-6, -27); c.bezierCurveTo(-16, -36, -30, -55, -30, -95); }); y = -70; }
    else if (shape === 1) { body(() => { c.moveTo(-5, -27); c.lineTo(-5, -42); c.bezierCurveTo(-30, -44, -40, -60, -40, -84); c.lineTo(40, -84); c.bezierCurveTo(40, -60, 30, -44, 5, -42); c.lineTo(5, -27); }); y = -65; }
    else if (shape === 2) { body(() => { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 19 : 38; c.lineTo(Math.cos(a) * r, -62 + Math.sin(a) * r); } }); body(() => { c.rect(-5, -36, 10, 10); }); y = -60; }
    else if (shape === 3) { handles(-66, 10); body(() => { c.moveTo(-20, -98); c.lineTo(20, -98); c.lineTo(24, -58); c.bezierCurveTo(24, -42, 12, -34, 5, -27); c.lineTo(-5, -27); c.bezierCurveTo(-12, -34, -24, -42, -24, -58); }); y = -70; }
    else { body(() => { c.moveTo(0, -98); c.lineTo(32, -88); c.bezierCurveTo(33, -58, 22, -40, 0, -27); c.bezierCurveTo(-22, -40, -33, -58, -32, -88); }); y = -66; }
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = G.INK; c.font = '25px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'; c.fillText(tier ? sign : '?', 0, y);
    c.fillStyle = '#ffffff'; c.font = '700 11px ' + G.FONT; c.fillText(label, 0, -8); c.restore();
  }
  const paintCup = (cv, q, tier, w, h) => G.paintOn(cv, w, h, (c) => { const k = h / 108; c.translate(w / 2, h - 4 * k); c.scale(k, k); cup(c, q.shape, tier, q.sign, 'KW ' + q.kw); });
  function icon(cv, id) {
    const h = window.NeonHall.list.find((q) => q.id === id); if (h) { h.paint(cv); return; }
    G.paintOn(cv, 60, 60, (c) => {
      c.textAlign = 'center'; c.textBaseline = 'middle';
      if (id === 'coin') [[19, 36], [41, 36], [30, 21]].forEach(([x, y]) => { c.fillStyle = '#ffd84a'; c.strokeStyle = '#8a5a00'; c.lineWidth = 3.5; c.beginPath(); c.arc(x, y, 11, 0, Math.PI * 2); c.fill(); c.stroke(); });
      else if (id === 'takt') { c.fillStyle = '#ffffff'; c.strokeStyle = G.INK; c.lineWidth = 3; for (let i = 0; i < 4; i++) { c.beginPath(); c.rect(8 + i * 11, 14, 11, 34); c.fill(); c.stroke(); } c.fillStyle = G.INK; [15, 26, 37].forEach((x) => c.fillRect(x, 14, 7, 19)); }
      else if (id === 'rush') { c.translate(30, 31); window.NeonScenery.boss(c, 2, 17, 1, 0, 0.4, 0); }
      else { c.strokeStyle = '#a45cff'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, d = 1 + Math.sin(a) * Math.sin(a); c.lineTo(30 + 21 * Math.cos(a) / d, 30 + 23 * Math.sin(a) * Math.cos(a) / d); } c.closePath(); c.stroke(); }
    });
  }

  function render() {
    const w = now(), q = week(w), n = points(w), t = tierOf(n), left = Math.max(1, Math.ceil((start(w + 1) - N.nowMs()) / DAY));
    paintCup($('poCup'), q, t, 130, 140);
    $('poName').textContent = q.name; $('poLeft').textContent = 'Woche ' + q.kw + ' · ' + (left === 1 ? 'letzter Tag' : 'noch ' + left + ' Tage');
    $('poState').textContent = n + ' von 15 Stempeln'; $('poNext').textContent = t === 3 ? 'Gold! Mehr geht nicht.' : 'Noch ' + (CUPS[t + 1] - n) + ' bis ' + TIER[t + 1];
    const box = $('poList'); box.textContent = '';
    q.stations.forEach((s, i) => {
      const have = card(w)[i] || 0, b = document.createElement('button'), cv = document.createElement('canvas'), mid = document.createElement('span'), nm = document.createElement('b'), go = document.createElement('small'), st = document.createElement('i');
      b.className = 'po-item' + (have === 3 ? ' full' : ''); b.id = 'po-' + i; icon(cv, s.icon); nm.textContent = s.name; go.textContent = have === 3 ? 'Alle Stempel geholt' : s.goals[have]; mid.append(nm, go);
      for (let k = 0; k < 3; k++) { const e = document.createElement('u'); if (k < have) e.className = 'on'; st.appendChild(e); }
      b.setAttribute('aria-label', s.name + ', ' + have + ' von 3 Stempeln. ' + go.textContent); b.append(cv, mid, st);
      b.onclick = () => { A.sfx('click'); N.blurActive(); N.openWindow('pokal', false); s.go(); }; box.appendChild(b);
    });
    const shelf = $('poShelf'), cups = won().filter((x) => x !== w); shelf.textContent = '';
    $('poShelfTitle').textContent = cups.length ? 'Dein Regal: ' + (cups.length === 1 ? 'ein Pokal' : cups.length + ' Pokale') : 'Dein Regal ist noch leer. Ab 5 Stempeln gehört der Pokal dir.';
    cups.slice(0, 60).forEach((x) => { const z = week(x), k = tierOf(points(x)), cv = document.createElement('canvas'); paintCup(cv, z, k, 52, 58); cv.title = z.name + ' in ' + TIER[k] + ', Woche ' + z.kw + ' ' + new Date(start(x) + 3 * DAY).getUTCFullYear(); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', cv.title); shelf.appendChild(cv); });
  }
  function open() { render(); N.openWindow('pokal', true); }
  $('poClose').onclick = () => { A.sfx('click'); N.openWindow('pokal', false); };
  window.NeonPokal = { open, week, now, weekOf, start, kw, points, tierOf, won, result, PAY, cup };
  window.NeonHall.list.unshift({
    id: 'pokal', name: 'Wochen-Pokal', text: 'Fünf Stationen, jede Woche ein neuer Pokal', open, badge: () => points(now()) + '/15',
    paint: (cv) => G.paintOn(cv, 60, 60, (c) => { c.translate(30, 57); c.scale(0.54, 0.54); cup(c, 0, 3, week(now()).sign, ''); }),
  });
})();
