/*
 * Neon Hop – Musikbox: alle Lieder anhören, die man schon gehört hat (Level gespielt), mit Bild zur Musik; ein Lied lässt sich
 * als Menü-Musik wählen (neonhop.more.v1, Feld song). Die Lieder entstehen beim Abspielen aus Noten (js/audio.js), es gibt keine
 * Dateien. Darum hat ein Lied keine feste Länge: Ein Durchgang sind 24 Takte, danach kommt das nächste.
 */
(function () {
  'use strict';
  const N = window.NeonHop, A = window.GameAudio, G = N.gfx, $ = (id) => document.getElementById(id), L = window.LEVELS;
  const TAU = Math.PI * 2, RATES = [1, 1.25, 0.75];
  const colors = (def) => def.colors;
  const SONGS = [
    { id: 'menu', name: 'Menü-Lied', sub: 'das Original', group: 'Neon Hop', def: A.MENU_SONG, energy: 0, colors: { bgTop: '#6a3cff', bgBottom: '#2b0f6b', accent: '#ffd84a' }, open: () => true },
    { id: 'inf', name: 'Infinity', sub: 'ohne Ende', group: 'Neon Hop', def: N.INF_MUSIC, energy: 3, colors: { bgTop: '#1a0a3a', bgBottom: '#c03a8a', accent: '#5ee6ff' }, open: () => N.save.infBest > 0, hint: 'Spiel einmal Infinity' },
    { id: 'rush', name: 'Boss-Rush', sub: 'alle gegen einen', group: 'Neon Hop', def: N.RUSH_MUSIC, energy: 4, colors: { bgTop: '#0a0014', bgBottom: '#6a1030', accent: '#ff8a3b' }, open: () => N.extra.rush > 0, hint: 'Besiege einen Boss im Boss-Rush' },
  ].concat(L.map((d, i) => ({
    id: d.id, name: d.name, sub: 'Level ' + (i + 1) + (d.by ? ' · ' + d.by : ''), group: 'Welt ' + d.world + ' · ' + window.NeonKarte.WORLD[d.world], def: d.music, energy: d.difficulty, colors: colors(d), level: i,
    open: () => { const s = N.save.levels[d.id]; return !!s && (s.attempts > 0 || s.done); }, hint: 'Spiel zuerst Level ' + (i + 1),
  })), window.NeonFesteKarten.map((d) => ({
    id: 'fest-' + d.fest, name: d.name, sub: window.NeonFeste.byId(d.fest).name + (d.by ? ' · ' + d.by : ''), group: 'Feste im Jahr', def: d.music, energy: d.difficulty, colors: colors(d),
    open: () => !!N.more.feste[d.fest], hint: 'Offen, sobald du das Fest-Level gespielt hast',
  })));
  const byId = (id) => SONGS.find((s) => s.id === id);
  let cur = SONGS[0], playing = false, shuffle = false, repeat = false, rate = 0, view = 0, running = false, floor = [];

  function applyMenuSong() { const s = byId(N.more.song); A.setMenuSong(s && s.id !== 'menu' && s.open() ? s.def : null, s ? Math.min(2, s.energy) : 0); }
  function start(s) {
    cur = s; playing = true;
    A.setRate(RATES[rate]);
    A.playMusic(s.def, s.energy);
    render(); show();
  }
  function step(dir) {
    const list = SONGS.filter((s) => s.open()), i = list.indexOf(cur);
    if (shuffle && list.length > 2) { let k = i; while (k === i) k = Math.floor(Math.random() * list.length); start(list[k]); return; }
    start(list[(i + dir + list.length) % list.length]);
  }
  function toggle() { if (playing) { playing = false; A.stopMusic(true); render(); } else start(cur); }

  // ----- Fenster ----------------------------------------------------------------------------------------------------
  function render() {
    $('mbPlay').innerHTML = N.icon(playing ? 'pause' : 'play'); $('mbPlay').setAttribute('aria-label', playing ? 'Pause' : 'Abspielen');
    $('mbName').textContent = cur.name; $('mbSub').textContent = N.save.muted ? 'Der Ton ist ausgeschaltet' : cur.sub;
    $('mbShuffle').classList.toggle('on', shuffle); $('mbRepeat').classList.toggle('on', repeat); $('mbRate').textContent = Math.round(RATES[rate] * 100) + ' %'; $('mbRate').classList.toggle('on', rate > 0);
    const mine = (N.more.song || 'menu') === cur.id;
    $('mbMenu').classList.toggle('on', mine); $('mbMenu').lastChild.textContent = mine ? 'Läuft im Menü' : 'Im Menü spielen';
    document.querySelectorAll('#mbList .mb-song').forEach((b) => { b.classList.toggle('on', b.dataset.id === cur.id); b.classList.toggle('fav', b.dataset.id === (N.more.song || 'menu')); });
  }
  function build() {
    const box = $('mbList');
    box.textContent = '';
    let group = '';
    SONGS.forEach((s) => {
      if (s.group !== group) { group = s.group; const h = document.createElement('div'); h.className = 'ds-label'; h.textContent = group; box.appendChild(h); }
      const b = document.createElement('button'), a = document.createElement('b'), c = document.createElement('small'), ok = s.open();
      b.className = 'mb-song' + (ok ? '' : ' locked'); b.dataset.id = s.id; b.style.setProperty('--c', s.colors.bgBottom); b.style.setProperty('--d', s.colors.accent);
      a.textContent = ok ? s.name : '???'; c.textContent = ok ? s.sub : s.hint;
      b.append(document.createElement('i'), a, c);
      b.onclick = () => { if (!ok) { A.sfx('click'); N.toast(s.hint + ', dann hörst du das Lied auch hier.'); return; } start(s); };
      box.appendChild(b);
    });
    $('mbCount').textContent = SONGS.filter((s) => s.open()).length + ' von ' + SONGS.length + ' Liedern';
  }
  function show() { const b = document.querySelector('#mbList .mb-song.on'), box = $('mbList'); if (b && (b.offsetTop - box.offsetTop < box.scrollTop || b.offsetTop - box.offsetTop > box.scrollTop + box.clientHeight - 40)) box.scrollTop = Math.max(0, b.offsetTop - box.offsetTop - box.clientHeight / 2); }
  function open() {
    build();
    cur = byId(N.more.song) || SONGS[0]; if (!cur.open()) cur = SONGS[0];
    playing = A.isPlaying(); rate = 0;
    N.openWindow('musik', true); render(); show();
    if (!running) { running = true; requestAnimationFrame(live); }
  }
  function close() { A.sfx('click'); N.openWindow('musik', false); A.setRate(1); if (!A.isMenuSong()) A.playMenuMusic(); }

  // ----- Bild zur Musik: Disco, Kreis, Welle ---------------------------------------------------------------------------
  const W = 400, H = 230;
  function live(ms) {
    if ($('musik').classList.contains('hidden')) { running = false; A.setRate(1); return; }
    requestAnimationFrame(live);
    if (document.hidden) return;
    const t = ms / 1000, len = A.songLength(cur.def), at = playing ? A.songTime() : 0;
    if (playing && at >= len - 0.25 && at < len + 5) { if (repeat) start(cur); else step(1); return; }
    $('mbBar').style.width = (len ? Math.min(100, Math.max(0, at / len * 100)) : 0) + '%';
    const d = playing ? A.spectrum() : null, beat = playing ? 1 - A.beat() : 0;
    // zehn Bänder, tief bis hoch (oben wird es leiser, darum angehoben)
    const band = Array.from({ length: 10 }, (q, i) => { if (!d) return 0; const a = Math.floor(Math.pow(d.freq.length * 0.62, i / 10)), b = Math.max(a + 1, Math.floor(Math.pow(d.freq.length * 0.62, (i + 1) / 10))); let m = 0; for (let k = a; k < b; k++) m = Math.max(m, d.freq[k]); return Math.min(1, m / 255 * (0.8 + i * 0.06)); });
    G.paintOn($('mbView'), W, H, (c) => {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, cur.colors.bgTop); g.addColorStop(1, cur.colors.bgBottom); c.fillStyle = g; c.fillRect(0, 0, W, H);
      const ac = cur.colors.accent, me = G.colors[N.save.color], soft = N.save.fxReduced, low = (band[0] + band[1] + band[2]) / 3;
      const cube = (x, y, s, r) => { c.save(); c.translate(x, y); c.rotate(r); G.cubeOn(c, s, me, N.save.icon); c.restore(); };
      if (view === 0) {
        // Disco: leuchtender Boden, Kugel, Würfel und Begleiter tanzen
        for (let r = 0; r < 5; r++) for (let i = -8; i < 8; i++) {
          const y0 = 150 + r * r * 4.4, y1 = 150 + (r + 1) * (r + 1) * 4.4, k0 = 26 + r * 9, k1 = 26 + (r + 1) * 9, n = ((i * 7 + r * 13) % 10 + 10) % 10;
          c.globalAlpha = 0.14 + band[n] * 0.8; c.fillStyle = (i + r) % 2 ? ac : ['#ff6fa8', '#5ee6ff', '#ffd84a'][(n + r) % 3];
          c.beginPath(); c.moveTo(200 + i * k0, y0); c.lineTo(200 + (i + 1) * k0 - 1, y0); c.lineTo(200 + (i + 1) * k1 - 1, y1 - 1); c.lineTo(200 + i * k1, y1 - 1); c.closePath(); c.fill();
        }
        if (!soft) for (let i = 0; i < 6; i++) { const a = t * 0.5 + i * 1.05; c.globalAlpha = 0.1 + low * 0.16; c.fillStyle = i % 2 ? ac : '#ffffff'; c.beginPath(); c.moveTo(200, 26); c.lineTo(200 + Math.cos(a) * 300 - 22, 250); c.lineTo(200 + Math.cos(a) * 300 + 22, 250); c.closePath(); c.fill(); }
        c.globalAlpha = 1; c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); c.moveTo(200, 0); c.lineTo(200, 12); c.stroke();
        for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) { const la = (i - 2) * 0.55, lo = (j / 7 * TAU + t) % TAU - Math.PI / 2, x = Math.sin(lo) * Math.cos(la), z = Math.cos(lo); if (z < 0) continue; c.globalAlpha = 0.5 + 0.5 * Math.abs(Math.sin(t * 3 + i * 2 + j)); c.fillStyle = (i + j) % 3 ? '#e8f0ff' : ac; c.fillRect(200 + x * 17 - 2.6, 29 + Math.sin(la) * 17 - 2.6, 5.4, 5.4); }
        c.globalAlpha = 1;
        const hop = Math.abs(Math.sin((1 - beat) * Math.PI)) * (10 + low * 26), pets = window.NeonPets.PETS.filter((p) => p.id in N.more.pets);
        const spots = [[96, 178], [304, 178], [44, 196], [356, 196], [140, 164], [260, 164]];
        pets.slice(-6).reverse().forEach((p, i) => { const q = spots[i], h = Math.abs(Math.sin((1 - beat) * Math.PI + (i % 2) * 0.6)) * (8 + band[(i * 2 + 2) % 10] * 26); window.NeonPets.paint(c, p, q[0], q[1] - h, 15 + (q[1] - 160) * 0.12, { t: t + i, mood: playing ? 'happy' : 'sleep', stage: window.NeonPets.stageOf(p), tilt: playing ? Math.sin(t * 4 + i) * 0.2 : 0 }); });
        cube(200, 174 - (playing ? hop : 0), 42, playing ? Math.sin(t * 3.1) * 0.22 : 0);
      } else if (view === 1) {
        // Kreis: Bänder strahlen um den Würfel
        for (let i = 0; i < 60; i++) { const v = band[Math.abs(i % 20 - 10) % 10], a = i / 60 * TAU + t * 0.25, r0 = 52 + low * 10, r1 = r0 + 6 + v * 56; c.globalAlpha = 0.35 + v * 0.65; c.strokeStyle = i % 3 ? ac : '#ffffff'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(200 + Math.cos(a) * r0, 115 + Math.sin(a) * r0); c.lineTo(200 + Math.cos(a) * r1, 115 + Math.sin(a) * r1); c.stroke(); }
        if (!soft) for (let i = 0; i < 3; i++) { const q = (t * 0.5 + i / 3) % 1; c.globalAlpha = 0.3 * (1 - q); c.lineWidth = 2; c.strokeStyle = ac; c.beginPath(); c.arc(200, 115, 60 + q * 160, 0, TAU); c.stroke(); }
        c.globalAlpha = 1; cube(200, 115, 46 + low * 14, t * 0.4);
      } else {
        // Welle: die Schwingung selbst, darunter die Bänder; der Würfel surft darauf
        const at2 = (x) => { if (!d) return 0; return (d.wave[Math.min(d.wave.length - 1, Math.floor(x / W * d.wave.length))] - 128) / 128; };
        band.forEach((v, i) => { const h = 10 + v * 120; c.globalAlpha = 0.22 + v * 0.3; c.fillStyle = i % 2 ? ac : '#ffffff'; c.fillRect(8 + i * 38.8, H - h, 32, h); });
        [[7, 0.22], [3, 1]].forEach(([w, a]) => { c.globalAlpha = a; c.strokeStyle = ac; c.lineWidth = w; c.lineJoin = 'round'; c.beginPath(); for (let x = 0; x <= W; x += 3) c.lineTo(x, 100 + at2(x) * 70 * Math.sin(x / W * Math.PI)); c.stroke(); });
        c.globalAlpha = 1; const y = 100 + at2(200) * 70; floor.push(y); if (floor.length > 5) floor.shift(); cube(200, floor.reduce((q, v) => q + v, 0) / floor.length - 22, 34, at2(214) * 1.2);
      }
      c.globalAlpha = 1;
    });
  }
  $('mbView').onclick = () => { A.sfx('click'); view = (view + 1) % 3; };
  $('mbPlay').onclick = () => toggle();
  $('mbPrev').onclick = () => step(-1);
  $('mbNext').onclick = () => step(1);
  $('mbShuffle').onclick = () => { A.sfx('click'); shuffle = !shuffle; render(); };
  $('mbRepeat').onclick = () => { A.sfx('click'); repeat = !repeat; render(); };
  $('mbRate').onclick = () => { A.sfx('click'); rate = (rate + 1) % RATES.length; A.setRate(RATES[rate]); render(); };
  $('mbMenu').onclick = () => { A.sfx('click'); N.more.song = (N.more.song || 'menu') === cur.id ? '' : cur.id === 'menu' ? '' : cur.id; N.writeMore(); applyMenuSong(); render(); };
  $('mbClose').onclick = close;
  applyMenuSong();
  if (N.game.scene === 'menu') A.playMenuMusic();      // js/game.js hat beim Laden schon das Original gestartet

  window.NeonMusik = { SONGS, open, start, step, byId, state: () => ({ id: cur.id, playing, shuffle, repeat, rate: RATES[rate], view }) };
  window.NeonHall.add({
    id: 'musik', name: 'Musikbox', text: 'Alle Lieder anhören, eins fürs Menü wählen', open, badge: () => SONGS.filter((s) => s.open()).length + ' ♪',
    paint: (cv) => G.paintOn(cv, 60, 60, (c) => {
      c.fillStyle = '#2b1b6b'; c.beginPath(); c.arc(28, 33, 22, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 1.5; [17, 13].forEach((r) => { c.beginPath(); c.arc(28, 33, r, 0, TAU); c.stroke(); });
      c.fillStyle = '#ff6fa8'; c.beginPath(); c.arc(28, 33, 8, 0, TAU); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(28, 33, 2.4, 0, TAU); c.fill();
      c.strokeStyle = G.INK; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(53, 8); c.lineTo(50, 28); c.lineTo(38, 38); c.stroke(); c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(53, 9, 5, 0, TAU); c.fill(); c.lineWidth = 2.5; c.stroke();
    }),
  });
})();
