/*
 * Neon Hop – Feste im Jahr: sechsmal im Jahr gibt es ein Fest-Level mit eigener Kulisse, Musik und Sammelsachen, dazu ein
 * Geschenk. Wer ein Fest-Level in seiner Zeit gespielt hat, behält es für immer. Das Menü ist während des Fests geschmückt.
 * Karten: js/feste-karten.js (erzeugt), Zeichnungen: js/feste-bild.js, Stand: neonhop.more.v1, Feld feste.
 * Vorschau zum Ausprobieren ausserhalb der Zeit: Seite mit ?fest=ostern öffnen (speichert nichts).
 */
(function () {
  'use strict';
  const N = window.NeonHop, A = window.GameAudio, G = N.gfx, B = window.NeonFestBild, $ = (id) => document.getElementById(id);
  const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const DAY = 86400000;
  /** Ostersonntag (gregorianisch). */
  function easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
    return Date.UTC(y, Math.floor(n / 31) - 1, n % 31 + 1);
  }
  const fix = (y, m, d) => Date.UTC(y, m - 1, d);
  // span(Jahr) = [erster Tag, letzter Tag]; item = [Einzahl, Mehrzahl] der Sammelsachen
  const FESTE = [
    { id: 'silvester', name: 'Silvester', icon: '🎆', item: ['Kleeblatt', 'Kleeblätter'], gift: 'Partyhut', span: (y) => [fix(y - 1, 12, 28), fix(y, 1, 6)], text: 'Die letzten Sekunden des Jahres – im Ziel schlägt es zwölf.' },
    { id: 'fasnacht', name: 'Fasnacht', icon: '🎭', item: ['Larve', 'Larven'], gift: 'Waggis', span: (y) => [easter(y) - 53 * DAY, easter(y) - 38 * DAY], text: 'Vier Uhr früh, die Lichter gehen aus. Dann geht es rund.' },
    { id: 'ostern', name: 'Ostern', icon: '🐣', item: ['Ei', 'Eier'], gift: 'Hase', span: (y) => [easter(y) - 14 * DAY, easter(y) + 7 * DAY], text: 'Hüpfen wie ein Hase. Die besten Eier liegen oben.' },
    { id: 'erster-august', name: '1. August', icon: '🏔️', item: ['Lampion', 'Lampions'], gift: 'Schweizerkreuz', span: (y) => [fix(y, 7, 24), fix(y, 8, 8)], text: 'Raketen, Feuer auf den Bergen und ein Sprung in den See.' },
    { id: 'halloween', name: 'Halloween', icon: '🎃', item: ['Bonbon', 'Bonbons'], gift: 'Vampir', span: (y) => [fix(y, 10, 20), fix(y, 11, 2)], text: 'Es spukt: falsche Türen und eine Uhr, die dreizehn schlägt.' },
    { id: 'advent', name: 'Advent', icon: '🎄', item: ['Päckli', 'Päckli'], gift: 'Rentier', span: (y) => [fix(y, 12, 1), fix(y, 12, 27)], text: 'Mit dem Schlitten über die verschneiten Dächer.' },
  ];
  const byId = (id) => FESTE.find((f) => f.id === id), card = (id) => window.NeonFesteKarten.find((d) => d.fest === id);
  const saved = (id) => N.more.feste[id];
  const preview = (() => { const m = /[?&]fest=([a-z-]+)/.exec(window.location.search); return m && byId(m[1]) ? m[1] : null; })();
  /** Heutiger Tag am Ort des Spielers, als UTC-Mitternacht (Serveruhr, damit man nicht an der Uhr drehen muss). */
  const today = () => { const d = new Date(N.nowMs()); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); };
  /** Laufende oder nächste Zeit des Fests: { from, to, on }. */
  function when(f, day) {
    const t = day === undefined ? today() : day, y = new Date(t).getUTCFullYear();
    for (let k = 0; k < 3; k++) { const s = f.span(y + k); if (t <= s[1]) return { from: s[0], to: s[1], on: t >= s[0] }; }
    return null;
  }
  const active = (day) => FESTE.find((f) => when(f, day).on) || null;
  const current = () => (preview ? byId(preview) : active());
  const span = (a, b) => { const x = new Date(a), y = new Date(b); return x.getUTCMonth() === y.getUTCMonth() ? x.getUTCDate() + '. bis ' + dayText(b) : dayText(a) + ' bis ' + dayText(b); };
  const dayText = (ms) => { const d = new Date(ms); return d.getUTCDate() + '. ' + MONTHS[d.getUTCMonth()]; };
  const playable = (f) => f.id === preview || when(f).on || !!saved(f.id);

  // ----- Spielen -----------------------------------------------------------
  function festMod(f, def, practice) {
    let left = 1;
    return {
      fest: f, noLevel: true, noBar: false, slow: practice, get left() { return left; }, get label() { return practice ? 'Übung' : f.name + ' · ' + N.game.attempts; },
      step(s) { left = Math.max(0, 1 - s.time / def.seconds); },
      /** Anzeige unter dem Balken: Sammelsachen, an Silvester die Sekunden bis Mitternacht. */
      under(y) {
        const c = G.ctx, x = G.viewW / 2, s = N.game.state, n = s.coins.size;
        c.save(); c.textAlign = 'left'; c.textBaseline = 'middle';
        const text = n + ' / ' + N.game.level.coinCount;
        c.save(); c.translate(x - 26, y); B.loot(c, def.loot, 9, 0, N.now()); c.restore();
        G.outlinedText(text, x - 10, y + 1, 15, '#fff', 4);
        if (def.countdown && !s.dead) {
          const sec = Math.max(0, Math.ceil(def.seconds - s.time)), big = sec <= 10, q = 1 - (def.seconds - s.time) % 1;
          c.textAlign = 'center';
          if (big && sec > 0) { c.globalAlpha = 0.75 * (1 - q * 0.6); G.outlinedText(String(sec), x, G.viewH * 0.36, 90 + q * 60, '#ffd84a', 14); }
          else if (!big) G.outlinedText('Noch ' + sec + ' Sekunden', x, y + 24, 14, '#ffd84a', 4);
        }
        c.restore();
      },
    };
  }
  function play(f, practice) {
    const def = card(f.id);
    N.openWindow('feste', false); N.openWindow('hall', false);
    if (f.id !== preview) { const q = saved(f.id) || { n: 0, best: 0, max: 0, done: 0 }; if (!practice) q.n++; N.more.feste[f.id] = q; N.writeMore(); }      // ab jetzt gehört das Level dem Spieler
    N.startCustom(def, { label: 'Zurück', practice: !!practice, mod: festMod(f, def, practice), onExit: (r) => { N.goMenu(); done(f, def, r, practice); } });
  }
  function done(f, def, r, practice) {
    if (!r || !r.won) { open(); return; }
    const all = (def.map[0].join('').match(/c/g) || []).length, n = r.coins || 0;
    if (practice) { open({ f, title: 'Geübt!', text: 'Im Übungsmodus gibt es kein Geschenk. Jetzt ganz normal!' }); return; }
    if (f.id === preview) { open({ f, title: 'Vorschau geschafft!', text: n + ' von ' + all + ' ' + f.item[1] + ' (Vorschau, wird nicht gespeichert)' }); return; }
    const q = saved(f.id), first = !q.done, better = n > q.best;
    q.done = 1; q.best = Math.max(q.best, n); q.max = all;
    N.writeMore(); N.checkAch();
    open({ f, title: f.id === 'silvester' ? 'Prosit Neujahr!' : 'Geschafft!', text: n + ' von ' + all + ' ' + f.item[1] + (first ? ' · Geschenk: Gesicht „' + f.gift + '“' : better ? ' · neuer Rekord!' : ' · Rekord ' + q.best) });
  }

  // ----- Fenster „Festkalender“ ---------------------------------------------
  function lootIcon(cv, f, px, dim) { G.paintOn(cv, px, px, (c, w) => { c.globalAlpha = dim ? 0.35 : 1; c.translate(w / 2, w / 2); B.loot(c, card(f.id).loot, w * 0.38, 0, 0.4); }); }
  function open(res) {
    const now = current(), list = FESTE.slice().sort((a, b) => (when(a).on ? 0 : when(a).from) - (when(b).on ? 0 : when(b).from));
    if (preview) list.sort((a, b) => (b.id === preview) - (a.id === preview));
    $('feTitle').textContent = res ? res.title : now ? now.icon + ' ' + now.name : 'Feste im Jahr';
    $('feText').textContent = res ? res.text : now ? now.text : 'Zu jedem Fest gibt es ein eigenes Level mit Geschenk. Als Nächstes: ' + list[0].name + ' ab ' + dayText(when(list[0]).from) + '.';
    const box = $('feList');
    box.textContent = '';
    list.forEach((f) => {
      const w = when(f), can = playable(f), q = saved(f.id), hot = f === now, el = document.createElement('div'), cv = document.createElement('canvas'), mid = document.createElement('div'), name = document.createElement('b'), info = document.createElement('small');
      el.className = 'fe-item' + (hot ? ' hot' : '') + (can ? '' : ' locked') + (res && res.f === f ? ' fresh' : ''); el.id = 'fest-' + f.id;
      lootIcon(cv, f, 46, !can);
      name.textContent = card(f.id).name;
      info.textContent = hot && !preview ? f.name + ' · noch bis ' + dayText(w.to) : f.name + ' · ' + span(w.from, w.to);
      mid.append(name, info);
      if (q && q.done) { const e = document.createElement('em'); e.textContent = '✓ ' + q.best + '/' + q.max; mid.appendChild(e); }
      el.append(cv, mid);
      if (can) {
        const go = document.createElement('button'), pr = document.createElement('button');
        go.className = 'btn-go'; go.innerHTML = N.icon('play'); go.title = 'Spielen'; go.setAttribute('aria-label', name.textContent + ' spielen'); go.onclick = () => { A.sfx('click'); N.blurActive(); play(f, false); };
        pr.className = 'btn-practice'; pr.innerHTML = N.icon('flag'); pr.title = 'Üben'; pr.setAttribute('aria-label', name.textContent + ' üben'); pr.onclick = () => { A.sfx('click'); N.blurActive(); play(f, true); };
        el.append(go, pr);
      } else { const s = document.createElement('i'); s.textContent = '🔒'; s.title = 'Offen ab ' + dayText(w.from); el.appendChild(s); }
      box.appendChild(el);
    });
    N.openWindow('feste', true);
  }
  $('feClose').onclick = () => { A.sfx('click'); N.openWindow('feste', false); N.buildMenu(); };

  // ----- Schmuck im Menü: Girlande und fallende Sachen ------------------------
  const cv = $('festCv'), ctx = cv.getContext('2d');
  let bits = null, sprites = null, shown = null, last = 0;
  function dress(f) {
    if (shown === f) return;
    shown = f;
    cv.classList.toggle('hidden', !f);
    if (!f) return;
    sprites = [0, 1, 2, 3].map((k) => { const s = document.createElement('canvas'); s.width = s.height = 72; const c = s.getContext('2d'); c.translate(36, 36); B.loot(c, card(f.id).loot, 25, k, 0.4); return s; });
    bits = Array.from({ length: 16 }, (q, i) => ({ x: (i * 0.618) % 1, y: ((i * 0.37) % 1) * 1.2 - 0.2, v: 0.03 + (i % 5) * 0.008, r: i, s: 0.42 + (i % 4) * 0.14, k: i % 4 }));
  }
  function paintMenu(t) {
    requestAnimationFrame(paintMenu);
    if (!shown || document.hidden || N.game.scene !== 'menu' || t - last < 30) return;
    if (last && document.querySelector('.overlay.dim:not(.hidden):not(#menu)')) return;      // unter einem Fenster (Weichzeichner) steht der Schmuck still
    const dt = Math.min(0.1, (t - last) / 1000), W = window.innerWidth, H = window.innerHeight, d = Math.min(2, window.devicePixelRatio || 1), still = N.save.fxReduced;
    if (still && last && cv.dataset.size === W + 'x' + H) return;
    last = t;
    if (cv.dataset.size !== W + 'x' + H) { cv.width = W * d; cv.height = H * d; cv.dataset.size = W + 'x' + H; }
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, W, H);
    bits.forEach((b) => {
      if (!still) { b.y += b.v * dt; if (b.y > 1.08) { b.y = -0.12; b.x = (b.x + 0.381) % 1; } }
      ctx.save(); ctx.globalAlpha = 0.42; ctx.translate(b.x * W + Math.sin(t / 1400 + b.r) * 18, b.y * H); ctx.rotate(Math.sin(t / 1100 + b.r * 2) * 0.35); ctx.scale(b.s, b.s); ctx.drawImage(sprites[b.k], -36, -36); ctx.restore();
    });
  }
  requestAnimationFrame(paintMenu);
  /** Vom Menü aufgerufen: Schmuck, Hinweis-Knopf und Marke an der Spielhalle. */
  function menu(newbie) {
    const f = current(), q = f && saved(f.id), hint = !!f && !newbie;
    dress(f);
    N.openWindow('festHint', hint);
    if (hint) $('festHint').textContent = f.icon + ' ' + f.name + (q && q.done ? ': Rekord ' + q.best + '/' + q.max : ': Level und Geschenk');
    const b = $('hallBtn');
    b.classList.toggle('fest', !!f && !(q && q.done));
    b.dataset.fest = f ? f.icon : '';
    return hint;
  }
  $('festHint').onclick = () => { A.sfx('click'); open(); };

  window.NeonFeste = { FESTE, open, play, menu, when, active, easter, card, preview, byId };
  window.NeonHall.add({
    id: 'feste', name: 'Feste im Jahr', text: 'Sechs Fest-Level mit Geschenk, jedes zu seiner Zeit', open: () => open(), badge: () => { const f = current(); return f ? f.icon + ' jetzt' : ''; },
    paint: (c0) => { const f = current() || FESTE[2]; lootIcon(c0, f, 60, false); },
  });
  N.buildMenu();
})();
