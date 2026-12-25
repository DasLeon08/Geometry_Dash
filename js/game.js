/*
 * Neon Hop – Darstellung, Eingabe, Menüs und Spielablauf.
 */
(function () {
  'use strict';

  const E = window.Engine;
  const A = window.GameAudio;
  const SC = window.NeonScenery;   // Landschaften und Bosse (js/scenery.js)
  const CO = window.NeonCollect;   // Erfolge, Spuren, Todes-Effekte, neue Gesichter (js/collect.js)
  const C = E.C;
  const TS = 40;                 // Pixel pro Kachel (logisch)
  const WORLDS = 12;             // Welten im Menü (Tabs)
  const PLAYER_SCREEN_X = 7;     // Spieler steht so viele Kacheln vom linken Rand
  // Spielstand. Für einen Neustart des Fortschritts (grosser Level-Umbau) einen neuen Schlüssel
  // nehmen statt alte Stände zu löschen: alte Spielversionen (Cache, anderes Gerät) schreiben
  // weiter in ihren alten Schlüssel und können den neuen Stand so nie wieder löschen.
  const SAVE_KEY = 'neonhop.save.v2';
  const OLD_SAVE_KEY = 'neonhop.save.v1';
  const FONT = 'Fredoka, "Trebuchet MS", system-ui, sans-serif';
  const INK = '#1d1442';
  // Schrift für das Canvas vorladen (CSS lädt sie sonst erst bei Bedarf)
  if (document.fonts && document.fonts.load) {
    ['600 16px Fredoka', '700 16px Fredoka'].forEach((f) => document.fonts.load(f).catch(() => {}));
  }

  const PLAYER_COLORS = [
    ['#5ee6ff', '#ffef5e'], ['#7dff9a', '#2a7cff'], ['#ff5ec8', '#ffffff'],
    ['#ffb03b', '#ff3b6b'], ['#c58cff', '#5effd8'], ['#ffffff', '#ff5e5e'],
    // freischaltbar
    ['#ffe14a', '#7a3cff'], ['#2fffd0', '#ff4fd8'], ['#ff4f4f', '#ffe14a'],
    ['#4a7cff', '#7dffea'], ['#2a2a3a', '#5ee6ff'], ['#a0ff3b', '#ff9b3b'],
    // über Erfolge
    ['#bfeaff', '#3a7cff'], ['#ff5a1f', '#4a0f08'], ['#ffcf3a', '#fff6d0'],
    ['#9dffd6', '#16423a'], ['#1b1440', '#ff8ae0'], ['#c2183a', '#ffd0d8'],
    ['#ff7a1f', '#ffe08a'], ['#0a1a14', '#2bffa0'], ['#7a2aff', '#2bf0ff'],
    ['#f2e6d0', '#8a4a2a'], ['#ff2bd6', '#0a0018'], ['#5a6a7a', '#ffe14a'],
    ['#c98a2b', '#fff0c0'], ['#0a2a3a', '#ffcf6b'],
    // aus dem Laden
    ['#ff7ab0', '#6a1238'], ['#0f4a34', '#ffd84a'], ['#dfe6f5', '#3a5ac8'], ['#17131f', '#ff4a2a'], ['#5a2a8a', '#ff9b4a'], ['#ffd21f', '#fff7c8'],
    // für Boss-Rush und Laden (Erfolge)
    ['#ff4f9a', '#3a2ab0'], ['#0a0614', '#b980ff'], ['#e0314f', '#101018'], ['#8affe0', '#ff8ae0'],
    // Welt 9
    ['#0f7f9a', '#9dffe8'], ['#ffd8a0', '#c0406a'],
    // Welt 10
    ['#d8344a', '#fff6dc'], ['#4a2068', '#ffe08a'],
    // Welt 11
    ['#17131f', '#fdf6e6'], ['#a01a30', '#ffd88a'],
    // Herausforderungen, Zu zweit, Begleiter
    ['#2b1b6b', '#ffe066'], ['#ff7a59', '#38d6c4'], ['#ffd84a', '#ff5a9a'], ['#58c8ff', '#ffffff'], ['#b87a3a', '#ffe9b0'], ['#2a2a8a', '#fff2b8'], ['#e08a4a', '#ffe066'], ['#ffd84a', '#7a1f3d'], ['#ff7ac8', '#7dff6a'], ['#fff6c0', '#b07a00'], ['#8ae0ff', '#1f5a68'], ['#5dd66a', '#ff5ec8'], ['#8a5a34', '#ffe0a0'], ['#b06aff', '#ffe066'], ['#ffe066', '#e0554a'],
  ];
  const FACE_COUNT = 69;
  /**
   * Bedingungen zum Freischalten (null = von Anfang an frei).
   * coins: Münzen in den eingebauten Leveln, levels: geschaffte Level,
   * world1/world2: geschaffte Level der Welt, extreme: geschaffte Extrem-Level.
   */
  const UNLOCKS = {
    face: [null, null, { coins: 3 }, { levels: 3 }, { coins: 10 }, { levels: 6 }, { coins: 20 }, { world2: 1 },
      { levels: 10 }, { coins: 30 }, { world1: 15 }, { coins: 45 }, { world2: 5 }, { coins: 60 }, { extreme: window.LEVELS.filter((d) => d.difficulty === 4).length }, { levels: window.LEVELS.length }],
    color: [null, null, null, null, null, null, { coins: 5 }, { levels: 4 }, { coins: 15 }, { levels: 8 }, { coins: 40 }, { levels: 20 }],
    trail: [null], boom: [null],
  };
  // Belohnungen für Erfolge: { ach: Kennung }
  Object.keys(CO.REWARDS).forEach((kind) => Object.keys(CO.REWARDS[kind]).forEach((i) => { UNLOCKS[kind][i] = { ach: CO.REWARDS[kind][i] }; }));
  CO.SHOP.forEach((q) => { UNLOCKS[q.kind][q.i] = { shop: q }; });       // aus dem Laden

  // ---------------------------------------------------------------------
  // Speicherstand (nur im Browser des Spielers)
  // ---------------------------------------------------------------------
  // ----- Statistik, Tages-Strecke, Erfolge ----------------------------------
  // Eigener Schlüssel: ältere Spielversionen kennen ihn nicht und können ihn darum nicht löschen.
  const STATS_KEY = 'neonhop.stats.v1';
  const STAT_NUMS = ['jumps', 'deaths', 'wins', 'runs', 'meters', 'races', 'raceWins', 'tagRuns', 'streak', 'streakBest', 'published', 'dashes', 'twins', 'bosses', 'noDeath', 'switches', 'lifts', 'bubbles', 'tasks', 'taskDays'];
  // Geht die Uhr des Geräts falsch, zählt die des Servers (sonst wären Tages-Strecke und Läufe ungültig).
  // Nur in sessionStorage: der Unterschied gehört zu diesem Gerät, Toki kopiert localStorage auf andere.
  const CLOCK_KEY = 'neonhop.clock.v1';
  let clockOff = 0;
  try { const v = Number(sessionStorage.getItem(CLOCK_KEY)); if (Number.isFinite(v)) clockOff = v; } catch (e) { /* egal */ }
  const nowMs = () => Date.now() + clockOff;
  function serverClock(ms) {
    if (!Number.isFinite(ms) || ms < 1.7e12 || ms > 4e12) return;
    const off = Math.round(ms - Date.now());
    clockOff = Math.abs(off) < 60000 ? 0 : off;
    try { if (clockOff) sessionStorage.setItem(CLOCK_KEY, String(clockOff)); else sessionStorage.removeItem(CLOCK_KEY); localStorage.removeItem(CLOCK_KEY); } catch (e) { /* egal */ }
  }
  const utcDay = (ms) => new Date(ms === undefined ? nowMs() : ms).toISOString().slice(0, 10);
  const cleanDay = (d) => (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : '');
  function loadStats() {
    const raw = readJson(STATS_KEY) || {}, out = { ach: {} };
    STAT_NUMS.forEach((k) => { out[k] = clampInt(raw[k], 1e9); });
    out.streakLast = cleanDay(raw.streakLast);
    const tag = raw.tag && typeof raw.tag === 'object' ? raw.tag : {};
    // Spur und Todes-Effekt gehören zum Design, liegen aber hier (alte Versionen kennen sie nicht)
    out.trail = clampInt(raw.trail, CO.TRAILS.length - 1);
    out.boom = clampInt(raw.boom, CO.BOOMS.length - 1);
    out.tag = { date: cleanDay(tag.date), best: clampInt(tag.best, 1e7), v: clampInt(tag.v, 99) };
    // Zähler und erledigte Aufgaben des heutigen Tages
    const readDay = (x) => {
      const day = x && typeof x === 'object' ? x : {}, n = day.n && typeof day.n === 'object' ? day.n : {};
      const d = { date: cleanDay(day.date), n: {}, done: Array.isArray(day.done) ? [0, 1, 2].filter((i) => day.done.indexOf(i) !== -1) : [] };
      CO.TASKS.forEach((t) => { d.n[t.key] = clampInt(n[t.key], 1e7); });
      return d;
    };
    // otherDay = der Tag davor: geht die Uhr falsch, springt das Datum, und der Stand darf nicht weg sein
    out.today = readDay(raw.today); out.otherDay = readDay(raw.otherDay);
    if (raw.ach && typeof raw.ach === 'object') Object.keys(raw.ach).slice(0, 200).forEach((k) => { if (/^[a-z0-9-]{2,24}$/.test(k)) out.ach[k] = 1; });
    return out;
  }
  const stats = loadStats();
  // ----- Zwei Tabs, ein Spielstand ------------------------------------------------
  // Jeder Tab hält den Stand im Speicher. Hat ein anderer Tab inzwischen geschrieben, wird vor dem eigenen
  // Schreiben zusammengeführt (Bestwerte, Münzen, Zähler: das Höhere gewinnt), sonst ginge dessen Fortschritt verloren.
  const written = {};       // zuletzt selbst geschriebener Text pro Schlüssel
  // Meldung aus einem anderen Tab, die gerade übernommen wird. Schreiben zwei Tabs gleichzeitig, liefert localStorage kurz noch
  // den eigenen Text; was der andere geschrieben hat, steht dann nur in der Meldung (readJson).
  var news = null;          // var: readJson läuft schon beim Laden, vor dieser Zeile
  function store(key, data, merge) {
    try {
      const now = localStorage.getItem(key);
      if (now && now !== written[key]) merge();
      const text = JSON.stringify(data);
      localStorage.setItem(key, text);
      written[key] = text;
    } catch (e) { /* privat / blockiert */ }
  }
  function mergeStats() {
    const o = loadStats();
    STAT_NUMS.forEach((k) => { if (k !== 'streak') stats[k] = Math.max(stats[k], o[k]); });
    Object.keys(o.ach).forEach((k) => { stats.ach[k] = 1; });
    if (o.streakLast > stats.streakLast) { stats.streakLast = o.streakLast; stats.streak = o.streak; }
    else if (o.streakLast === stats.streakLast) stats.streak = Math.max(stats.streak, o.streak);
    if (o.tag.date === stats.tag.date && o.tag.v === stats.tag.v) stats.tag.best = Math.max(stats.tag.best, o.tag.best);
    else if (o.tag.date > stats.tag.date || (o.tag.date === stats.tag.date && o.tag.v > stats.tag.v)) stats.tag = o.tag;
    [o.today, o.otherDay].forEach((d) => {
      if (!d.date) return;
      const mine = [stats.today, stats.otherDay].find((x) => x.date === d.date);
      if (mine) {
        CO.TASKS.forEach((t) => { mine.n[t.key] = Math.max(mine.n[t.key] || 0, d.n[t.key] || 0); });
        mine.done = [0, 1, 2].filter((i) => mine.done.indexOf(i) !== -1 || d.done.indexOf(i) !== -1);
      } else if (d.date > stats.today.date) { stats.otherDay = stats.today; stats.today = d; } else if (d.date > stats.otherDay.date) stats.otherDay = d;
    });
    return o;
  }
  function writeStats() { store(STATS_KEY, stats, mergeStats); }
  // ----- Laden, Boss-Rush, Geist: eigene Schlüssel, die ältere Spielversionen nicht anfassen --------
  const EXTRA_KEY = 'neonhop.extra.v1';
  /** own = im Laden gekauft, rush = meiste Bosse in einem Boss-Rush, records = so oft den eigenen Geist geschlagen */
  function loadExtra() {
    const raw = readJson(EXTRA_KEY) || {}, own = {};
    if (raw.own && typeof raw.own === 'object') CO.SHOP.forEach((q) => { if (raw.own[q.key]) own[q.key] = 1; });
    return { own, rush: clampInt(raw.rush, 9999), records: clampInt(raw.records, 1e7), ghostOff: raw.ghostOff === true };
  }
  const extra = loadExtra();
  function mergeExtra() {
    const o = loadExtra();
    Object.assign(extra.own, o.own);
    extra.rush = Math.max(extra.rush, o.rush); extra.records = Math.max(extra.records, o.records);
    return o;
  }
  function writeExtra() { store(EXTRA_KEY, extra, mergeExtra); }
  /** Guthaben im Laden: Einnahmen minus Käufe. Nur gerechnet, nie gespeichert – so kann es nicht auseinanderlaufen. */
  function wallet() {
    const coins = designStats().coins, tasks = stats.tasks * CO.PAY.task, bosses = stats.bosses * CO.PAY.boss;
    const stars = Object.values(more.stars).reduce((n, b) => { for (; b; b &= b - 1) n++; return n; }, 0);
    const cups = Object.values(more.pokal).reduce((n, q) => { const p = Object.values(q).reduce((a, b) => a + b, 0); return n + (p >= 13 ? 10 : p >= 9 ? 6 : p >= 5 ? 3 : 0); }, 0);      // Bronze 3, Silber 6, Gold 10
    const spent = CO.SHOP.reduce((n, q) => n + (extra.own[q.key] ? q.price : 0), 0);
    return { coins, tasks, bosses, stars, cups, tour: more.tour.gold, left: Math.max(0, coins + tasks + bosses + stars + cups + more.tour.gold - spent) };
  }

  // ----- Spielhalle (Schule und alles, was noch dazukommt) ------------------------------------------
  // Eigener Schlüssel. Felder, die diese Version nicht kennt, bleiben unverändert stehen: so kann eine ältere Version
  // (anderes Gerät, Cache) neue Felder nicht löschen. Jedes Feld: clean(roher Wert) und merge(meins, anderer Tab).
  const MORE_KEY = 'neonhop.more.v1';
  const idSet = (max) => ({
    clean(v) { const out = {}; if (v && typeof v === 'object') Object.keys(v).slice(0, max).forEach((k) => { if (/^[a-z0-9-]{1,40}$/.test(k) && v[k]) out[k] = 1; }); return out; },
    merge: (a, b) => Object.assign(a, b),
  });
  const best = (top) => ({
    clean(v) { const out = {}; if (v && typeof v === 'object') Object.keys(v).slice(0, 400).forEach((k) => { const n = clampInt(v[k], top); if (/^[a-z0-9-]{1,40}$/.test(k) && n) out[k] = n; }); return out; },
    merge(a, b) { Object.keys(b).forEach((k) => { a[k] = Math.max(a[k] || 0, b[k]); }); return a; },
  });
  const bitset = (top) => ({ clean: best(top).clean, merge(a, b) { Object.keys(b).forEach((k) => { a[k] = (a[k] || 0) | b[k]; }); return a; } });
  const MORE = {
    school: idSet(60),           // geschaffte Lektionen
    takt: best(100),             // Konzertsaal: beste Takt-Wertung je Level in Prozent
    pets: {                      // Begleiter: gefunden → gemeinsam gelaufene Meter
      clean(v) { const out = {}; if (v && typeof v === 'object' && !Array.isArray(v)) Object.keys(v).slice(0, 60).forEach((k) => { if (/^[a-z]{1,16}$/.test(k)) out[k] = clampInt(v[k], 1e8); }); return out; },
      merge(a, b) { Object.keys(b).forEach((k) => { a[k] = Math.max(a[k] || 0, b[k]); }); return a; },
    },
    opt: {                       // Einstellungen (js/optionen.js): Lautstärken, Ausgleich in ms, Sehhilfen, eigene Taste
      clean(v) { const o = v && typeof v === 'object' ? v : {}, num = (x, top, std) => (x === undefined ? std : clampInt(x, top)); return { music: num(o.music, 100, 100), sfx: num(o.sfx, 100, 100), lag: num(o.lag, 300, 0), calm: o.calm ? 1 : 0, contrast: o.contrast ? 1 : 0, vib: o.vib ? 1 : 0, tips: o.tips === undefined || o.tips ? 1 : 0, key: typeof o.key === 'string' && /^[A-Za-z0-9]{1,20}$/.test(o.key) ? o.key : '', keyName: typeof o.keyName === 'string' ? o.keyName.slice(0, 1) : '' }; },
      merge: (a, b) => (news ? b : a),      // die Wahl aus dem Tab, in dem zuletzt etwas geändert wurde
    },
    tour: {                      // Zufalls-Tour: meiste Abschnitte, Anzahl Touren, gefundene Münzen (nur aufwärts: Guthaben im Laden)
      clean(v) { const o = v && typeof v === 'object' ? v : {}; return { best: clampInt(o.best, 1e4), runs: clampInt(o.runs, 1e6), gold: clampInt(o.gold, 1e6) }; },
      merge(a, b) { ['best', 'runs', 'gold'].forEach((k) => { a[k] = Math.max(a[k], b[k]); }); return a; },
    },
    regen: {                     // Münzregen: Rekord, meiste Münzen, Anzahl Runden
      clean(v) { const o = v && typeof v === 'object' ? v : {}; return { best: clampInt(o.best, 1e6), most: clampInt(o.most, 1e4), runs: clampInt(o.runs, 1e6) }; },
      merge(a, b) { ['best', 'most', 'runs'].forEach((k) => { a[k] = Math.max(a[k], b[k]); }); return a; },
    },
    konter: {                    // Boss-Duell: besiegt und ohne Treffer besiegt (Bitmuster), Kämpfe, längster Ballwechsel
      clean(v) { const o = v && typeof v === 'object' ? v : {}; return { won: clampInt(o.won, 4095), heil: clampInt(o.heil, 4095), runs: clampInt(o.runs, 1e6), rally: clampInt(o.rally, 9) }; },
      merge(a, b) { a.won |= b.won; a.heil |= b.heil; ['runs', 'rally'].forEach((k) => { a[k] = Math.max(a[k], b[k]); }); return a; },
    },
    mal: {                       // selbst gemalte Gesichter (js/malen.js): je Platz gewinnt der neuere Stand (t), beim Tragen auch (ut)
      clean(v) {
        const o = v && typeof v === 'object' ? v : {}, list = Array.isArray(o.pics) ? o.pics : [], pics = [];
        for (let i = 0; i < 6; i++) { const q = list[i] && typeof list[i] === 'object' ? list[i] : {}; pics.push({ p: typeof q.p === 'string' && /^[0-9a-f]{144}$/.test(q.p) ? q.p : '', t: clampInt(q.t, 1e9) }); }
        return { use: clampInt(o.use, 6), ut: clampInt(o.ut, 1e9), pics, win: o.win ? 1 : 0 };
      },
      merge(a, b) { b.pics.forEach((q, i) => { if (q.t > a.pics[i].t) a.pics[i] = { p: q.p, t: q.t }; }); if (b.ut > a.ut) { a.ut = b.ut; a.use = b.use; } a.win = a.win || b.win; return a; },
    },
    tage: {                      // gelaufene Meter pro Tag (Verlauf im Spielerpass), die letzten 40 Tage
      clean(v) { const out = {}; if (v && typeof v === 'object' && !Array.isArray(v)) Object.keys(v).filter((k) => /^20\d\d-[01]\d-[0-3]\d$/.test(k)).sort().slice(-40).forEach((k) => { out[k] = clampInt(v[k], 1e7); }); return out; },
      merge(a, b) { Object.keys(b).forEach((k) => { a[k] = Math.max(a[k] || 0, b[k]); }); return a; },
    },
    pass: {                      // Spielerpass: gewählter Titel und Hintergrund ('' und 0 = das Neuste)
      clean(v) { const o = v && typeof v === 'object' ? v : {}; return { title: typeof o.title === 'string' && /^[a-z]{1,12}$/.test(o.title) ? o.title : '', bg: clampInt(o.bg, 99) }; },
      merge: (a, b) => (news ? b : a),
    },
    pokal: {                     // Wochen-Pokal (js/pokal.js): Woche → Stempel je Station (0–3); nie löschen, zählt zum Guthaben
      clean(v) {
        const out = {}; if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
        Object.keys(v).filter((k) => /^w\d{4}$/.test(k)).slice(0, 2000).forEach((k) => { const q = v[k], o = {}; if (q && typeof q === 'object') for (let i = 0; i < 5; i++) { const n = clampInt(q[i], 3); if (n) o[i] = n; } if (Object.keys(o).length) out[k] = o; });
        return out;
      },
      merge(a, b) { Object.keys(b).forEach((k) => { if (!a[k]) a[k] = {}; Object.keys(b[k]).forEach((i) => { a[k][i] = Math.max(a[k][i] || 0, b[k][i]); }); }); return a; },
    },
    turm: {                      // Endlos-Turm: Rekord in Metern, Anzahl, Münzen
      clean(v) { const o = v && typeof v === 'object' ? v : {}; return { best: clampInt(o.best, 1e6), runs: clampInt(o.runs, 1e6), coins: clampInt(o.coins, 1e8) }; },
      merge(a, b) { ['best', 'runs', 'coins'].forEach((k) => { a[k] = Math.max(a[k], b[k]); }); return a; },
    },
    freunde: {                   // Freunde fordern: Siege, verschickte Läufe, letzte Codes mit Ergebnis (0 offen, 1 verloren, 2 gleich, 3 gewonnen)
      clean(v) {
        const o = v && typeof v === 'object' ? v : {}, list = (Array.isArray(o.list) ? o.list : []).filter((q) => q && typeof q === 'object' && typeof q.c === 'string' && /^NH1-[A-Za-z0-9_-]{16,6000}$/.test(q.c)).slice(0, 12).map((q) => ({ c: q.c, r: clampInt(q.r, 3) }));
        return { won: clampInt(o.won, 1e6), sent: clampInt(o.sent, 1e6), list };
      },
      merge(a, b) {
        a.won = Math.max(a.won, b.won); a.sent = Math.max(a.sent, b.sent);
        b.list.forEach((q) => { const mine = a.list.find((x) => x.c === q.c); if (mine) mine.r = Math.max(mine.r, q.r); else a.list.push({ c: q.c, r: q.r }); });
        a.list = a.list.slice(0, 12); return a;
      },
    },
    nuss: {                      // Kopfnüsse: Karte → 1 gelöst, 2 ohne Tipp gelöst
      clean(v) { const out = {}; if (v && typeof v === 'object' && !Array.isArray(v)) Object.keys(v).slice(0, 400).forEach((k) => { const n = clampInt(v[k], 2); if (/^k[0-9]-[0-9]{1,9}$/.test(k) && n) out[k] = n; }); return out; },
      merge(a, b) { Object.keys(b).forEach((k) => { a[k] = Math.max(a[k] || 0, b[k]); }); return a; },
    },
    album: {                     // Sammelalbum: Karten, die man schon angeschaut hat
      clean(v) { const out = {}; if (v && typeof v === 'object' && !Array.isArray(v)) Object.keys(v).slice(0, 200).forEach((k) => { if (/^[a-z][a-z0-9]{1,14}$/.test(k) && v[k]) out[k] = 1; }); return out; },
      merge(a, b) { Object.keys(b).forEach((k) => { a[k] = 1; }); return a; },
    },
    nusstag: {                   // Tages-Kopfnuss: d = Tag seit 1970 → Versuche × 2 + 1, falls mit Tipp (die letzten 400 Tage), n = gelöst, best = beste Serie
      clean(v) {
        const o = v && typeof v === 'object' ? v : {}, out = { d: {}, n: clampInt(o.n, 1e5), best: clampInt(o.best, 1e5) };
        if (o.d && typeof o.d === 'object' && !Array.isArray(o.d)) Object.keys(o.d).filter((k) => /^\d{5}$/.test(k) && clampInt(o.d[k], 19999) > 1).sort().slice(-400).forEach((k) => { out.d[k] = clampInt(o.d[k], 19999); });
        out.n = Math.max(out.n, Object.keys(out.d).length); return out;
      },
      merge(a, b) {
        Object.keys(b.d).forEach((k) => { a.d[k] = Math.max(a.d[k] || 0, b.d[k]); });
        const all = Object.keys(a.d).sort(); all.slice(0, Math.max(0, all.length - 400)).forEach((k) => { delete a.d[k]; });
        a.n = Math.max(a.n, b.n, all.length); a.best = Math.max(a.best, b.best); return a;
      },
    },
    song: { clean: (v) => (typeof v === 'string' && /^[a-z0-9-]{1,40}$/.test(v) ? v : ''), merge: (a, b) => a || b },      // Lied im Menü ('' = Original)
    last: { clean: (v) => (typeof v === 'string' && window.LEVELS.some((d) => d.id === v) ? v : ''), merge: (a, b) => a || b },      // zuletzt gespieltes Level
    pet: { clean: (v) => (typeof v === 'string' && /^(-|[a-z]{1,16})$/.test(v) ? v : ''), merge: (a, b) => a || b },      // gewählter Begleiter ('' = der neuste, '-' = keiner)
    feste: {                     // Feste im Jahr: Fest → { n Versuche, best Sammelsachen, max, done }
      clean(v) { const out = {}; if (v && typeof v === 'object' && !Array.isArray(v)) Object.keys(v).slice(0, 40).forEach((k) => { const q = v[k]; if (/^[a-z0-9-]{1,20}$/.test(k) && q && typeof q === 'object') out[k] = { n: clampInt(q.n, 1e6), best: clampInt(q.best, 999), max: clampInt(q.max, 999), done: q.done ? 1 : 0 }; }); return out; },
      merge(a, b) { Object.keys(b).forEach((k) => { const x = a[k], y = b[k]; a[k] = x ? { n: Math.max(x.n, y.n), best: Math.max(x.best, y.best), max: Math.max(x.max, y.max), done: x.done | y.done } : y; }); return a; },
    },
    duo: {                       // Zu zweit an einem Gerät: Spiele, bester Team-Lauf, Aussehen von Spieler 2
      clean(v) { const o = v && typeof v === 'object' ? v : {}; return { games: clampInt(o.games, 1e6), best: clampInt(o.best, 1e6), color: o.color === undefined ? 2 : clampInt(o.color, PLAYER_COLORS.length - 1), face: o.face === undefined ? 1 : clampInt(o.face, FACE_COUNT - 1) }; },
      merge: (a, b) => Object.assign(a, { games: Math.max(a.games, b.games), best: Math.max(a.best, b.best) }),
    },
    stars: bitset(255),          // Herausforderungen: geschaffte Regeln je Level (Bitmuster)
  };
  function loadMore() {
    const raw = readJson(MORE_KEY), out = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    Object.keys(MORE).forEach((k) => { out[k] = MORE[k].clean(out[k]); });
    return out;
  }
  const more = loadMore();
  function mergeMore() {
    const o = loadMore();
    Object.keys(o).forEach((k) => { more[k] = MORE[k] ? MORE[k].merge(more[k], o[k]) : o[k]; });
  }
  function writeMore() { store(MORE_KEY, more, mergeMore); }

  // Geister: der beste Lauf pro Level als Tastendrücke. h = Taste am Anfang gedrückt, t = Schritte (packSteps),
  // n = Tipper, x = so weit, w = geschafft, m = Fingerabdruck der Karte (geändertes Level: Geist ungültig)
  const GHOST_KEY = 'neonhop.ghosts.v1';
  const MAX_ONLINE_GHOSTS = 40;
  function loadGhosts() {
    const raw = readJson(GHOST_KEY) || {}, out = {};
    Object.keys(raw).slice(0, 400).forEach((id) => {
      const g = raw[id];
      if (!/^(online:)?[a-z0-9-]{1,40}$/.test(id) || !g || typeof g !== 'object' || typeof g.t !== 'string' || g.t.length > 9000 || !/^[0-9a-z,]*$/.test(g.t)) return;
      out[id] = { h: g.h === true, t: g.t, n: clampInt(g.n, 1e5), x: clampInt(g.x, 1e5), w: g.w === true, m: clampInt(g.m, 4294967295) };
    });
    return out;
  }
  const ghosts = loadGhosts();
  /** Ist Lauf a besser? Geschafft schlägt nicht geschafft; danach weniger Tipper oder weiter gekommen. */
  function betterRun(a, b) { return a.w !== b.w ? a.w : a.w ? a.n < b.n : a.x > b.x; }
  function mergeGhosts() {
    const o = loadGhosts();
    Object.keys(o).forEach((id) => { const mine = ghosts[id]; if (!mine || (mine.m === o[id].m && betterRun(o[id], mine))) ghosts[id] = o[id]; });
  }
  function writeGhosts() { store(GHOST_KEY, ghosts, mergeGhosts); }
  /** Bestwert der heutigen Tages-Strecke (0 = heute noch nicht gespielt). */
  function tagBest() { return stats.tag.date === utcDay() && stats.tag.v === window.NeonInfinite.VERSION ? stats.tag.best : 0; }
  // ----- Tagesaufgaben -----
  let taskCache = { date: '', list: [] };
  function tasksToday() {
    const date = utcDay();
    if (taskCache.date !== date) taskCache = { date, list: CO.tasksOf(window.NeonInfinite.rng(window.NeonInfinite.seedFor('aufgaben:' + date)), date) };
    if (stats.today.date !== date) {
      const back = stats.otherDay && stats.otherDay.date === date ? stats.otherDay : { date, n: {}, done: [] };
      stats.otherDay = stats.today; stats.today = back;
    }
    return taskCache.list;
  }
  /** Tageszähler erhöhen bzw. Tagesbestwert setzen. */
  function bump(key, n) { tasksToday(); stats.today.n[key] = (stats.today.n[key] || 0) + (n === undefined ? 1 : n); }
  function peak(key, v) { tasksToday(); stats.today.n[key] = Math.max(stats.today.n[key] || 0, v); }
  /** Tage in Folge mit Tages-Strecke; gestern gespielt zählt noch als laufende Serie. */
  function streakNow() { return stats.streakLast === utcDay() || stats.streakLast === utcDay(nowMs() - 864e5) ? stats.streak : 0; }

  let saveIsNew = false;     // true, wenn der Spielstand gerade erst angelegt wurde
  const save = loadSave();
  // gewähltes Design muss freigeschaltet sein; bekannte Freischaltungen merken (ohne Meldung beim ersten Mal).
  // Nur speichern, wenn sich wirklich etwas geändert hat.
  (function fixDesign() {
    let changed = saveIsNew;
    if (!unlocked('face', save.icon)) { save.icon = 0; changed = true; }
    if (!unlocked('color', save.color)) { save.color = 0; changed = true; }
    if (!unlocked('trail', stats.trail)) stats.trail = 0;
    if (!unlocked('boom', stats.boom)) stats.boom = 0;
    if (!save.seen) { save.seen = unlockedKeys(); changed = true; }
    if (changed) writeSave();
  })();
  // Ganzzahl zwischen 0 und max, alles andere wird 0.
  function clampInt(v, max) {
    v = Number(v);
    return isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0;
  }
  // Der Spielstand kann von aussen kommen (z.B. von Toki zurückgespielt),
  // darum nur bekannte Felder mit geprüften Werten übernehmen.
  function readJson(key) {
    try { const v = JSON.parse(news && news.key === key ? news.newValue : localStorage.getItem(key)); return v && typeof v === 'object' ? v : null; } catch (e) { return null; }
  }
  function loadSave() {
    const data = { levels: {}, color: 0, icon: 0, muted: false, name: '', nameTyped: false, fxReduced: false, infBest: 0, seen: null };
    let raw = readJson(SAVE_KEY);
    if (!raw) {
      // Erster Start nach dem Umbau (oder ganz neu): Fortschritt beginnt neu,
      // Name, Ton und Effekt-Einstellung aus dem alten Stand übernehmen.
      saveIsNew = true;
      const old = readJson(OLD_SAVE_KEY);
      if (old) {
        data.muted = old.muted === true;
        data.name = typeof old.name === 'string' ? old.name.replace(/[\u0000-\u001f<>]/g, '').slice(0, 16) : '';
        data.nameTyped = old.nameTyped === true;
        data.fxReduced = old.fxReduced === true;
      }
      return data;
    }
    data.muted = raw.muted === true;
    data.name = typeof raw.name === 'string' ? raw.name.replace(/[\u0000-\u001f<>]/g, '').slice(0, 16) : '';
    data.nameTyped = raw.nameTyped === true;
    data.fxReduced = raw.fxReduced === true;
    data.color = clampInt(raw.color, PLAYER_COLORS.length - 1);
    data.infBest = clampInt(raw.infBest, 1e7);
    data.icon = clampInt(raw.icon, FACE_COUNT - 1);
    data.seen = Array.isArray(raw.seen) ? raw.seen.filter((k) => typeof k === 'string' && /^[a-z]{3,8}\d{1,2}$/.test(k)).slice(0, 200) : null;
    const levels = raw.levels && typeof raw.levels === 'object' ? raw.levels : {};
    // eingebaute Level plus höchstens 200 Online-Level ("online:<id>")
    const ids = window.LEVELS.map((def) => def.id)
      .concat(Object.keys(levels).filter((k) => /^online:[a-z0-9]{1,12}$/.test(k)).slice(0, 200));
    ids.forEach((id) => {
      const l = levels[id];
      if (!l || typeof l !== 'object') return;
      const coins = Array.isArray(l.coins) ? l.coins.map((c) => clampInt(c, 99)) : [];
      data.levels[id] = {
        best: clampInt(l.best, 100),
        practice: clampInt(l.practice, 100),
        attempts: clampInt(l.attempts, 1e9),
        coins: coins.filter((c, i) => coins.indexOf(c) === i),
        done: l.done === true,
      };
    });
    return data;
  }
  // ----- Designs freischalten ---------------------------------------------
  function designStats() {
    const st = { coins: 0, levels: 0, extreme: 0, perfect: 0 };
    for (let w = 1; w <= WORLDS; w++) st['world' + w] = 0;
    window.LEVELS.forEach((def) => {
      const sv = save.levels[def.id];
      if (!sv) return;
      st.coins += sv.coins.length;
      if (!sv.done) return;
      st.levels++;
      st['world' + def.world]++;
      if (def.difficulty === 4) st.extreme++;
      if (sv.coins.length >= 3) st.perfect++;
    });
    return st;
  }
  function unlocked(kind, i, st) {
    const req = UNLOCKS[kind][i];
    if (!req) return true;
    if (req.ach) return !!stats.ach[req.ach];
    if (req.shop) return !!extra.own[req.shop.key];
    // einmal freigeschaltet bleibt frei, auch wenn später neue Level dazukommen
    if (save.seen && save.seen.indexOf(kind + i) !== -1) return true;
    st = st || designStats();
    return Object.keys(req).every((k) => st[k] >= req[k]);
  }
  function unlockText(kind, i) {
    const req = UNLOCKS[kind][i];
    if (!req) return 'Frei';
    if (req.ach) return 'Erfolg „' + CO.ACHIEVEMENTS.find((x) => x.id === req.ach).name + '“';
    if (req.shop) return req.shop.price + ' Münzen im Laden';
    const k = Object.keys(req)[0], n = req[k];
    if (k === 'coins') return n + ' Münzen sammeln';
    if (k === 'levels') return n === window.LEVELS.length ? 'Alle ' + n + ' Level schaffen' : n + ' Level schaffen';
    if (k === 'world1') return 'Welt 1 komplett schaffen';
    if (k === 'world2') return n === 1 ? 'Ein Level aus Welt 2 schaffen' : n + ' Level aus Welt 2 schaffen';
    return 'Alle Extrem-Level schaffen';
  }
  /** Merkt sich Erfolg oder Laden selbst, ob das Design frei ist? */
  function isAch(kind, i) { return !!(UNLOCKS[kind][i] && (UNLOCKS[kind][i].ach || UNLOCKS[kind][i].shop)); }
  /** Kurzer Text auf einem gesperrten Design. */
  function lockLabel(kind, i) {
    const req = UNLOCKS[kind][i];
    return req.ach ? CO.ACHIEVEMENTS.find((x) => x.id === req.ach).name : req.shop ? req.shop.price + ' Münzen' : unlockText(kind, i);
  }
  /** Gesperrtes angetippt: Dinge aus dem Laden dort zeigen, sonst sagen, was fehlt. */
  function lockedTap(kind, i) {
    if (UNLOCKS[kind][i].shop) { show('designs', false); openShop(kind + i); } else toast('Gesperrt: ' + unlockText(kind, i));
  }
  /** Freigeschaltete Designs, die an Münzen und Leveln hängen (Erfolge merken sich das selbst). */
  function unlockedKeys() {
    const st = designStats(), out = [];
    for (let i = 0; i < FACE_COUNT; i++) if (!isAch('face', i) && unlocked('face', i, st)) out.push('face' + i);
    for (let i = 0; i < PLAYER_COLORS.length; i++) if (!isAch('color', i) && unlocked('color', i, st)) out.push('color' + i);
    return out;
  }
  /** Nach einem geschafften Level: neue Designs melden. */
  function checkUnlocks() {
    const now = unlockedKeys();
    const fresh = now.filter((k) => save.seen.indexOf(k) === -1);
    save.seen = now;
    writeSave();
    if (fresh.length) {
      setTimeout(() => toast(fresh.length === 1 ? 'Neues Design freigeschaltet! Schau unter „Designs“.' : fresh.length + ' neue Designs freigeschaltet! Schau unter „Designs“.'), 1400);
      newDesigns = true;
    }
  }
  let newDesigns = false;

  // ----- Erfolge -------------------------------------------------------------
  const KIND_NAMES = { face: 'Gesicht', color: 'Farbe', trail: 'Spur', boom: 'Todes-Effekt' };
  /** Was schaltet dieser Erfolg frei? [{ kind, i }] */
  function rewardsOf(id) {
    const out = [];
    Object.keys(CO.REWARDS).forEach((kind) => Object.keys(CO.REWARDS[kind]).forEach((i) => { if (CO.REWARDS[kind][i] === id) out.push({ kind, i: Number(i) }); }));
    return out;
  }
  /** Neue Erfolge eintragen und melden. quiet = beim Start (aus dem bisherigen Spielstand). */
  function checkAch(quiet) {
    // zuerst die Aufgaben: sie zählen für Erfolge mit
    tasksToday().forEach((t, i) => {
      if (stats.today.done.indexOf(i) !== -1 || (stats.today.n[t.key] || 0) < t.goal) return;
      stats.today.done.push(i);
      stats.tasks++;
      note('Aufgabe geschafft: ' + t.text);
      if (stats.today.done.length === 3) { stats.taskDays++; note('Alle drei Tagesaufgaben geschafft! Morgen gibt es neue.'); }
      writeStats();
    });
    const st = designStats();
    const fresh = CO.ACHIEVEMENTS.filter((x) => !stats.ach[x.id] && x.value(st, stats, save, extra, more) >= x.goal);
    if (!fresh.length) return;
    fresh.forEach((x) => { stats.ach[x.id] = 1; });
    writeStats();
    const prize = fresh.reduce((n, x) => n + rewardsOf(x.id).length, 0);
    if (prize) newDesigns = true;
    const text = quiet ? fresh.length + ' Erfolge aus deinem bisherigen Spielstand – schau unter „Erfolge“!'
      : fresh.length === 1 ? 'Erfolg: ' + fresh[0].name + (prize ? ' – neu: ' + rewardsOf(fresh[0].id).map((r) => KIND_NAMES[r.kind]).join(', ') : '')
        : fresh.length + ' neue Erfolge: ' + fresh.slice(0, 3).map((x) => x.name).join(', ') + (fresh.length > 3 ? ' …' : '');
    note(text, quiet);
  }
  // Meldungen über Erfolge und Aufgaben nacheinander zeigen, nicht übereinander
  const notes = [];
  let noteTimer = null;
  function note(text, quiet) {
    notes.push({ text, quiet });
    if (!noteTimer) noteTimer = setTimeout(nextNote, quiet ? 1200 : 700);
  }
  function nextNote() {
    const n = notes.shift();
    if (!n) { noteTimer = null; return; }
    toast(n.text);
    if (!n.quiet) A.sfx('coin');
    noteTimer = setTimeout(nextNote, 3400);
  }

  function mergeSave() {
    if (!readJson(SAVE_KEY)) return null;
    const o = loadSave();
    Object.keys(o.levels).forEach((id) => {
      const b = o.levels[id], a = save.levels[id];
      if (!a) { save.levels[id] = b; return; }
      ['best', 'practice', 'attempts'].forEach((k) => { a[k] = Math.max(a[k] || 0, b[k]); });
      a.done = a.done || b.done;
      b.coins.forEach((c) => { if (a.coins.indexOf(c) === -1) a.coins.push(c); });
    });
    save.infBest = Math.max(save.infBest, o.infBest);
    if (save.seen && o.seen) o.seen.forEach((k) => { if (save.seen.indexOf(k) === -1) save.seen.push(k); });
    return o;
  }
  function writeSave() { store(SAVE_KEY, save, mergeSave); }
  // Zwei Tabs schreiben fast gleichzeitig: der zweite kannte den Stand des ersten noch nicht und hat ihn überschrieben.
  // Fehlt in seinem Text etwas, was dieser Tab hat, wird der vereinte Stand kurz darauf zurückgeschrieben. Verglichen wird nur,
  // was ausschliesslich wächst (darum schaukeln sich die Tabs nicht gegenseitig hoch).
  const grows = (mine, theirs) => {
    if (typeof mine === 'number') return mine > (typeof theirs === 'number' ? theirs : 0);
    if (mine === true) return !theirs;
    if (Array.isArray(mine)) return mine.some((v, i) => !Array.isArray(theirs) || (v && typeof v === 'object' ? grows(v, theirs[i]) : theirs.indexOf(v) === -1));
    if (mine && typeof mine === 'object') return Object.keys(mine).some((k) => grows(mine[k], theirs && typeof theirs === 'object' ? theirs[k] : undefined));
    return false;
  };
  const GROWING = {
    [SAVE_KEY]: [() => save, writeSave, ['levels', 'infBest']],
    [STATS_KEY]: [() => stats, writeStats, STAT_NUMS.filter((k) => k !== 'streak').concat('ach')],
    [EXTRA_KEY]: [() => extra, writeExtra, ['own', 'rush']],
    [MORE_KEY]: [() => more, writeMore, ['school', 'takt', 'stars', 'pets', 'feste', 'tour', 'regen', 'konter', 'mal', 'tage', 'pokal', 'turm', 'nuss', 'album', 'nusstag']],
  };
  const rescue = {};
  function giveBack(key, text) {
    const q = GROWING[key];
    if (!q) return;
    let theirs = null;
    try { theirs = JSON.parse(text); } catch (e) { return; }
    if (!theirs || !q[2].some((k) => grows(q[0]()[k], theirs[k]))) return;
    clearTimeout(rescue[key]);
    rescue[key] = setTimeout(q[1], 150);
  }
  // Anderer Tab hat geschrieben: gleich übernehmen, auch Design, Name und Ton (dort zuletzt geändert)
  function takeNews(e) {
    if (e.key === SAVE_KEY) {
      const o = mergeSave();
      if (!o) return false;
      ['color', 'icon', 'name', 'nameTyped', 'fxReduced', 'muted'].forEach((k) => { save[k] = o[k]; });
      A.setMuted(save.muted); updateSoundBtn(); updateFxBtn();
    } else if (e.key === STATS_KEY) {
      const o = mergeStats();
      stats.trail = o.trail; stats.boom = o.boom;
    } else if (e.key === EXTRA_KEY) extra.ghostOff = mergeExtra().ghostOff;
    else if (e.key === GHOST_KEY) mergeGhosts();
    else if (e.key === MORE_KEY) mergeMore();
    else return false;
    return true;
  }
  window.addEventListener('storage', (e) => {
    if (e.newValue === null) return;
    news = e;
    let known = false;
    try { known = takeNews(e); } finally { news = null; }
    if (!known) return;
    giveBack(e.key, e.newValue);
    if (game.scene === 'menu') buildMenu();
  });
  const scratchStats = {};   // Test-Läufe im Editor: Werte nur im Speicher
  function levelSave(id) {
    if (String(id).indexOf('draft:') === 0) {
      if (!scratchStats[id]) scratchStats[id] = { best: 0, practice: 0, attempts: 0, coins: [], done: false };
      return scratchStats[id];
    }
    if (!save.levels[id]) save.levels[id] = { best: 0, practice: 0, attempts: 0, coins: [], done: false };
    return save.levels[id];
  }

  // ---------------------------------------------------------------------
  // Canvas & Grösse
  // ---------------------------------------------------------------------
  const canvas = document.getElementById('game');
  let ctx = canvas.getContext('2d');      // paintOn() lenkt kurz auf ein anderes Bild um (Symbole in Fenstern)
  let viewW = 960, viewH = 540, scale = 1, groundY = 470;

  /**
   * Qualitätsstufe: 0 voll, 1 weniger Bildpunkte und keine Nachbearbeitung, 2 dazu ohne Leuchtränder.
   * Läuft das Spiel zu langsam, geht es von selbst eine Stufe runter. Gemerkt wird das nur für diese
   * Sitzung (nicht im localStorage: Toki überträgt den auf andere, vielleicht schnellere Geräte).
   */
  const fixedQuality = (window.NEONHOP_CONFIG || {}).quality;
  let quality = 0;
  try { quality = clampInt(fixedQuality !== undefined ? fixedQuality : sessionStorage.getItem('neonhop.quality'), 2); } catch (e) { /* egal */ }
  const DPR_CAP = [2, 1.25, 1];
  // Leuchtränder (shadowBlur) sind auf schwachen Geräten das Teuerste: in Stufe 2 überall wirkungslos machen
  const blurProp = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'shadowBlur');
  if (blurProp && blurProp.set) {
    const main = ctx;
    Object.defineProperty(main, 'shadowBlur', { get() { return blurProp.get.call(main); }, set(v) { blurProp.set.call(main, quality >= 2 ? 0 : quality === 1 ? v * 0.5 : v); } });
  }
  let slowTime = 0, slowFrames = 0, slowRuns = 0, maybe30 = quality === 0, capped30 = false;
  try { capped30 = sessionStorage.getItem('neonhop.cap30') === '1'; } catch (e) { /* egal */ }
  /** Bildzeiten im laufenden Spiel beobachten (ms seit dem letzten Bild). */
  function watchSpeed(ms) {
    if (fixedQuality !== undefined || (quality >= 2 && (capped30 || !maybe30)) || ms > 400) { slowTime = 0; slowFrames = 0; return; }
    slowTime += ms; slowFrames++;
    if (slowTime < 2500) return;
    const avg = slowTime / slowFrames;
    slowTime = 0; slowFrames = 0;
    // unter etwa 43 Bilder pro Sekunde; erlaubt das Gerät nur 30, erst deutlich darunter
    slowRuns = avg > (capped30 ? 40 : 23) ? slowRuns + 1 : 0;
    if (avg < 32 || avg > 35) maybe30 = false;
    if (slowRuns < 2) return;
    slowRuns = 0;
    if (quality < 2) setQuality(quality + 1);
    else {
      // Auf jeder Stufe genau 30 Bilder: das Gerät erlaubt nicht mehr (Stromsparmodus), weniger Effekte helfen nicht
      capped30 = true;
      try { sessionStorage.setItem('neonhop.cap30', '1'); } catch (e) { /* egal */ }
      setQuality(0);
    }
  }
  function setQuality(q) {
    quality = q;
    try { sessionStorage.setItem('neonhop.quality', String(q)); } catch (e) { /* egal */ }
    resize();
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP[quality]);
    const w = window.innerWidth, h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    scale = Math.min(w / 960, h / 540) * dpr;
    viewW = canvas.width / scale;
    viewH = canvas.height / scale;
    groundY = Math.round(viewH / 2 + 200);
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------------------------------------------------------------------
  // Spielzustand
  // ---------------------------------------------------------------------
  const game = {
    scene: 'menu',        // 'menu' | 'play' | 'win'
    paused: false,
    trail: [],
    wasGround: true,
    levelIndex: 0,
    level: null,
    state: null,
    practice: false,
    checkpoints: [],
    attempts: 0,
    jumps: 0,
    deathTimer: 0,
    winTimer: 0,
    lastAutoCp: 0,
    rot: 0,
    rot2: 0,              // Drehung und Spur der zweiten Figur (Doppel-Portal)
    trail2: [],
    roofAlpha: 0,
    shake: 0,
    flash: 0,
    attemptStartX: 0,
    /**
     * Zusatz-Regeln eines Modus (z.B. Schule). Alles freiwillig: label (statt „Übung“), noBar, noScore = zählt nirgends, slow = Zeitlupe erlaubt, finish() statt Ergebnis-Fenster, start(state), wait(state, input) = Spiel
     * steht, input(state, input) = Taste vorgeben (null = Spieler), step(state), world(), hud() (true = eigene Anzeige), die(state), win(state).
     */
    mod: null,
    takt: null,           // Takt-Wertung im Konzertsaal (js/takt.js)
    helper: null,         // eingezeichneter Weg im Übungsmodus (js/watch.js)
    slowed: false,        // in diesem Durchgang war Zeitlupe an: er zählt nicht mehr
    rate: 1,              // gewähltes Tempo beim Üben und Vorspielen (gilt sonst nirgends)
  };
  const particles = [];
  let held = false;
  const pointers = new Set();   // Finger auf dem Spielfeld (nicht die auf Knöpfen)
  let keysDown = new Set();
  let time = 0;

  // Hintergrund-Formen (zufällig, aber fest)
  const bgShapes = [];
  const bgStars = [];
  (function () {
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 40; i++) {
      bgShapes.push({ x: rnd() * 2400, y: rnd() * 420, s: 30 + rnd() * 110, r: rnd() * Math.PI, d: 0.1 + rnd() * 0.25 });
    }
    for (let i = 0; i < 70; i++) bgStars.push({ x: rnd() * 2400, y: rnd() * 440, r: 0.8 + rnd() * 1.8, ph: rnd() * 6.3 });
  })();

  // ---------------------------------------------------------------------
  // Eingabe
  // ---------------------------------------------------------------------
  // Jeder Wechsel (gedrückt/losgelassen) kommt in eine Warteschlange, simulate() nimmt pro Schritt einen
  // heraus. So geht auch ein sehr kurzer Tipp zwischen zwei Bildern nicht verloren (langsame Handys).
  let wanted = false;
  const changes = [];
  function setHeld() {
    const next = pointers.size > 0 || keysDown.size > 0;
    if (next !== wanted) { wanted = next; changes.push(next); }
  }
  /** Warteschlange leeren: was während Pause, Countdown oder nach dem Sterben getippt wurde, zählt nicht. */
  function syncInput() { held = wanted; changes.length = 0; }
  /** Eingabe für Spielregeln (game.mod): gedrückt? neu angetippt? */
  const input = {
    get held() { return wanted; },
    pressed() { if (changes.indexOf(true) === -1) return false; changes.length = 0; return true; },
    clear() { changes.length = 0; },
  };
  const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW', 'Enter', 'NumpadEnter']);

  /** Zählt gerade etwas für Fortschritt, Erfolge und Aufgaben? */
  const scoring = () => !(game.mod && game.mod.noScore);
  /** Zählt der Lauf für den Fortschritt des Levels (Bestwert, geschafft, Münzen)? */
  const forLevel = () => scoring() && !game.slowed && !(game.mod && game.mod.noLevel);
  /** Tempo, mit dem das Spiel gerade läuft: Zeitlupe gibt es nur beim Üben und Vorspielen. */
  const rateNow = () => (game.mod && game.mod.rate ? game.mod.rate : !game.race && (game.mod ? game.mod.slow : game.practice) ? game.rate : 1);
  const RATES = [1, 0.75, 0.5];
  function nextRate() {
    game.rate = RATES[(RATES.indexOf(game.rate) + 1) % RATES.length];
    A.setRate(rateNow()); A.sfx('click'); updateRate();
  }
  function updateRate() { ['cpRate', 'wtRate'].forEach((id) => { $(id).lastChild.textContent = 'Tempo ' + Math.round(game.rate * 100) + ' %'; $(id).classList.toggle('on', game.rate < 1); }); }
  /** Infinity-Ergebnis ist offen: das Spiel dahinter ist vorbei. */
  const runOver = () => !!(game.infinite && game.infinite.shown && !game.race);
  // Escape im Menü schliesst das oberste Fenster, wie sein eigener Knopf (die Tour nur, wenn keine läuft)
  const CLOSERS = { hall: 'hlClose', school: 'scClose', rules: 'ruClose', duo: 'duClose', feste: 'feClose', pets: 'peClose', karte: 'kaClose', musik: 'mbClose', tour: 'toEnd', optionen: 'opClose', regen: 'rgClose', konter: 'koClose', mal: 'mlClose', pass: 'paClose', pokal: 'poClose', wuerfel: 'wuClose', turm: 'tuClose', fordern: 'foClose', kopfnuss: 'knClose', album: 'alClose', designs: 'dsDone', shop: 'shClose', board: 'bdClose', achieve: 'acClose', community: 'cmBack' };
  function closeTop() {
    const top = Array.from(document.querySelectorAll('.overlay:not(.hidden)')).pop(), b = top && CLOSERS[top.id] && $(CLOSERS[top.id]);
    if (!b || b.textContent === window.NeonSprache.T('Aufhören')) return false;
    b.click(); return true;
  }
  window.addEventListener('keydown', (e) => {
    if (!game.paused) A.unlock();     // in der Pause bleibt auch die Musik stehen
    if (e.code === 'Escape' && !e.repeat && game.scene === 'menu' && closeTop()) { e.preventDefault(); return; }
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
      if (e.code === 'Enter' && e.target.id === 'mpCode') $('mpJoin').click();
      return;
    }
    // mit der Tastatur ausgewählter Knopf in einem Fenster: Enter und Leertaste drücken ihn
    const button = e.target && e.target.closest && e.target.closest('button');
    if (button && (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') && (game.scene !== 'play' || game.paused || runOver())) return;
    if (game.scene === 'play') {
      if (game.mod && game.mod.key && !game.paused && game.mod.key(e.code, true)) { e.preventDefault(); return; }
      if (JUMP_KEYS.has(e.code) || (more.opt.key && e.code === more.opt.key)) {
        e.preventDefault();
        if (!game.paused && !e.repeat) { keysDown.add(e.code); setHeld(); }
        return;
      }
      if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); if (!e.repeat && !runOver()) togglePause(); return; }
      if (e.code === 'KeyR' && !game.paused) { if (!e.repeat && $('board').classList.contains('hidden')) restartLevel(); return; }
      if (game.practice && !game.paused) {
        if (e.code === 'KeyZ') placeCheckpoint(true);
        if (e.code === 'KeyX') removeCheckpoint();
      }
      if (e.code === 'KeyT' && !e.repeat && !game.paused && !game.race && (game.mod ? game.mod.slow : game.practice)) nextRate();
    } else if (game.scene === 'menu' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) {
      e.preventDefault();   // sonst scrollt der Browser zusätzlich selbst und bremst die Animation
      scrollCards(e.code === 'ArrowLeft' ? -1 : 1, false);
    } else if (game.scene === 'win' && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
      // erst wenn das Fenster da ist: im Ziel hält oder tippt man oft noch die Sprungtaste
      if (!e.repeat && !$('win').classList.contains('hidden')) $('againBtn').click();
    }
  });
  window.addEventListener('keyup', (e) => { if (game.mod && game.mod.key) game.mod.key(e.code, false); keysDown.delete(e.code); setHeld(); });
  window.addEventListener('blur', () => { keysDown.clear(); pointers.clear(); setHeld(); if (game.scene === 'play' && !game.paused && !runOver()) togglePause(); });
  window.addEventListener('pagehide', () => bankRun(true));
  // Nach längerer Pause zurück (in Toki): dort könnte auf einem anderen Gerät weitergespielt worden sein. Toki gibt
  // den neusten Stand nur beim Laden, darum neu laden, solange man im Menü ist und nichts offen hat.
  const AWAY = 5 * 60000;
  let lastUse = Date.now();
  function cameBack() {
    const away = Date.now() - lastUse;
    lastUse = Date.now();
    if (away < AWAY || document.hidden || window.parent === window || !window.toki || game.scene !== 'menu' || mp.inRoom || mp.busy) return;
    if (['editor', 'community', 'mp'].some((id) => !$(id).classList.contains('hidden'))) return;
    location.reload();
  }
  window.addEventListener('focus', cameBack);
  ['pointerdown', 'keydown'].forEach((t) => window.addEventListener(t, () => { lastUse = Date.now(); }, true));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { bankRun(true); lastUse = Date.now(); } else cameBack();
    if (document.hidden && game.scene === 'play' && !game.paused && !runOver()) togglePause();
    else if (document.hidden) A.pauseAll();
    else if (game.scene !== 'play' || runOver()) A.resumeAll();
  });

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (!game.paused) A.unlock();
    if (game.scene !== 'play' || game.paused) return;
    if (game.mod && game.mod.pointer) { game.mod.pointer(e.pointerId, e.clientX, true); return; }
    pointers.add(e.pointerId);
    setHeld();
  });
  const pointerUp = (e) => { if (game.mod && game.mod.pointer) game.mod.pointer(e.pointerId, 0, false); pointers.delete(e.pointerId); setHeld(); };
  window.addEventListener('pointerup', pointerUp);
  window.addEventListener('pointercancel', pointerUp);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---------------------------------------------------------------------
  // Menüs
  // ---------------------------------------------------------------------
  const $ = (id) => document.getElementById(id);
  function show(id, on) { $(id).classList.toggle('hidden', !on); }

  const DIFF_NAMES = ['', 'Leicht', 'Mittel', 'Schwer', 'Extrem'];
  let focusLevel = null;   // dieses Level beim Öffnen des Menüs zeigen
  let menuBuilt = false;
  const icon = (name) => '<svg class="i"><use href="#i-' + name + '"/></svg>';

  /**
   * Farbe der Fortschrittsbalken: die Level-Farbe, aber immer gut sichtbar auf dem hellen Balken.
   * Blasse Farben werden kräftiger und dunkler; fast weisse nehmen den Farbton des Level-Himmels.
   */
  const barColors = new Map();
  function barColor(colors) {
    const id = colors.accent + colors.bgBottom;
    if (barColors.has(id)) return barColors.get(id);
    const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const light = (c) => { const [r, g, b] = c.map((v) => (v <= 0.04 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const hue = ([r, g, b]) => {
      const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
      if (d < 0.08) return null;       // grau oder weiss: kein Farbton
      return 60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4);
    };
    const own = rgb(colors.accent), sky = hue(rgb(colors.bgBottom));
    let out = colors.accent;
    if (light(own) > 0.5) {
      let h = hue(own) !== null ? hue(own) : sky !== null ? sky : 44;
      if (h > 44 && h < 68) h = 44;    // dunkles Gelb wirkt oliv, darum Gold
      // HSL → RGB, Helligkeit senken, bis die Farbe dunkel genug ist
      for (let l = 0.6; l > 0.2; l -= 0.02) {
        const c = [0, 8, 4].map((n) => { const k = (n + h / 30) % 12; return l - 0.9 * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); });
        out = '#' + c.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
        if (light(c) <= 0.5) break;
      }
    }
    barColors.set(id, out);
    return out;
  }

  /** Farben des Levels für Menüs und Anzeige übernehmen. */
  function setTheme(def) {
    const root = document.documentElement.style;
    // Schildchen haben dunkle Schrift: eine dunkle Akzentfarbe (heller Himmel) wird dafür aufgehellt
    const n = parseInt(def.colors.accent.slice(1), 16), dark = (n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11 < 110;
    root.setProperty('--lvl', dark ? mix(def.colors.accent, 0.72) : def.colors.accent);
    root.setProperty('--bar', barColor(def.colors));
    root.setProperty('--lvl-bg', def.colors.bgBottom);
  }

  /** Kleine Vorschau des Levelanfangs für die Menükarte zeichnen. */
  function drawCardArt(cv, def, lvl) {
    const w = cv.clientWidth || 300, h = cv.clientHeight || 118;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const c = cv.getContext('2d');
    c.scale(dpr, dpr);
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, def.colors.bgTop);
    g.addColorStop(1, def.colors.bgBottom);
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const ts = Math.max(10, Math.round(h / 7));
    const gy = h - ts * 1.1;
    // Abwechslungsreichsten Ausschnitt wählen (Blöcke, ein paar Stacheln, Extras)
    const cols = Math.ceil(w / ts);
    const maxY = h < 90 ? 2 : 4;
    const from = lvl.length < 140 ? 0 : 14;   // kurze (eigene) Level von vorne zeigen
    let bestX = lvl.artX === undefined ? from : lvl.artX, bestN = -1;
    for (let x = lvl.artX === undefined ? from : Infinity; x < Math.min(lvl.length - cols, 160); x += 2) {
      let blocks = 0, spikes = 0, extras = 0;
      lvl.objects.forEach((o) => {
        if (o.x < x || o.x >= x + cols || o.y > maxY) return;
        if (o.type === 'block') blocks++;
        else if (o.type === 'spike' || o.type === 'mini') spikes++;
        else if (o.type === 'orb' || o.type === 'pad' || o.type === 'coin' || o.type === 'bubble') extras++;
      });
      const n = Math.min(blocks, 14) + Math.min(spikes, 5) + extras * 3;
      if (n > bestN) { bestN = n; bestX = x; }
    }
    if (window.LEVELS.indexOf(def) >= 0) lvl.artX = bestX;      // eigene Level können sich noch ändern
    c.fillStyle = def.colors.ground; c.fillRect(0, gy, w, h - gy);
    c.fillStyle = def.colors.accent; c.fillRect(0, gy - 1, w, 2);
    if (def.look && def.look.ground === 10) { c.fillStyle = '#fdf6e6'; c.fillRect(0, gy, w, h); c.fillStyle = '#17131f'; for (let i = 0, k = 0; i < w; i += 13, k++) { c.fillRect(i, gy, 1, h); if (k % 7 !== 2 && k % 7 !== 6) c.fillRect(i + 9, gy, 8, 7); } c.fillStyle = '#a01a30'; c.fillRect(0, gy - 1, w, 2); }
    if (def.look && def.look.ground === 9) { for (let i = 0; i < w; i += 12) { c.fillStyle = i % 24 ? '#f4ead8' : '#d8344a'; c.fillRect(i, gy, 12, 6); } }
    if (def.look && def.look.ground === 8) { c.fillStyle = '#d8bb80'; c.fillRect(0, gy, w, 8); c.fillStyle = '#fff6d8'; c.fillRect(0, gy, w, 2); }
    waters(lvl).forEach((q) => { const a = Math.max(0, (q.x0 - bestX) * ts), b = Math.min(w, (q.x1 - bestX) * ts), top = Math.max(0, gy - q.h * ts); if (b > a) { c.fillStyle = 'rgba(60,170,255,0.32)'; c.fillRect(a, top, b - a, gy - top); } });
    if (def.look && def.look.ground === 7) { c.fillStyle = '#8a5a22'; c.fillRect(0, gy, w, 7); c.fillStyle = '#ffe0a0'; c.fillRect(0, gy, w, 2); for (let i = 4; i < w; i += 14) c.fillRect(i, gy + 3, 2, 2); }
    if (def.look && def.look.ground === 5) { c.fillStyle = '#ff7a1f'; c.fillRect(0, gy + 5, w, h); c.fillStyle = '#1a0a0c'; c.fillRect(0, gy, w, 6); }
    if (def.look && def.look.ground === 4) {
      // Winter-Level: Schneedecke und Flocken
      c.fillStyle = '#eef6ff'; c.fillRect(0, gy, w, 4);
      for (let i = 0; i < 26; i++) { c.globalAlpha = 0.4 + (i % 3) * 0.2; c.beginPath(); c.arc((i * 73.7) % w, (i * 41.3) % gy, 1 + (i % 3) * 0.5, 0, Math.PI * 2); c.fill(); }
      c.globalAlpha = 1;
    }
    lvl.objects.forEach((o) => {
      if (o.x < bestX - 1 || o.x > bestX + cols || o.y > maxY) return;
      const x = (o.x - bestX) * ts, y = gy - (o.y + 1) * ts;
      if (o.type === 'windUp') { c.fillStyle = 'rgba(255,190,110,0.25)'; c.fillRect(x, y, ts, ts); }
      if (o.type === 'block' || o.type === 'blockA' || o.type === 'blockB' || o.type === 'liftUp' || o.type === 'liftDown') {
        c.fillStyle = /lift/.test(o.type) ? '#b87a2a' : 'rgba(0,0,0,0.45)'; c.fillRect(x, y, ts, ts);
        c.strokeStyle = SWITCH[o.type] || (/lift/.test(o.type) ? '#ffe0a0' : def.colors.accent); c.lineWidth = 1.5; c.strokeRect(x + 0.75, y + 0.75, ts - 1.5, ts - 1.5);
      } else if (o.type === 'spike' || o.type === 'mini') {
        const sh = o.type === 'mini' ? ts * 0.45 : ts * 0.95;
        c.beginPath(); c.moveTo(x + 1, y + ts); c.lineTo(x + ts / 2, y + ts - sh); c.lineTo(x + ts - 1, y + ts); c.closePath();
        c.fillStyle = '#05060f'; c.fill(); c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 1; c.stroke();
      } else if (o.type === 'bubble') {
        c.fillStyle = 'rgba(200,245,255,0.4)'; c.strokeStyle = '#ffffff'; c.lineWidth = 1.5; c.beginPath(); c.arc(x + ts / 2, y + ts / 2, ts * 0.55, 0, Math.PI * 2); c.fill(); c.stroke();
      } else if (o.type === 'orb' || o.type === 'pad' || o.type === 'coin') {
        c.fillStyle = o.type === 'coin' ? '#ffd84a' : '#ffe14a';
        c.beginPath();
        if (o.type === 'pad') c.ellipse(x + ts / 2, y + ts, ts * 0.4, ts * 0.2, 0, Math.PI, 0);
        else c.arc(x + ts / 2, y + ts / 2, ts * 0.3, 0, Math.PI * 2);
        c.fill();
      }
    });
    // Spielfigur
    const px = ts * 2, py = gy - ts;
    c.save(); c.translate(px + ts / 2, py + ts / 2); cubeOn(c, ts, PLAYER_COLORS[save.color], myFace()); c.restore();
    // Abdunkeln nach unten, damit Text lesbar bleibt
    const shade = c.createLinearGradient(0, h * 0.4, 0, h);
    shade.addColorStop(0, 'rgba(14,18,48,0)');
    shade.addColorStop(1, 'rgba(14,18,48,0.75)');
    c.fillStyle = shade; c.fillRect(0, 0, w, h);
  }

  // ---------------------------------------------------------------------
  // Scroll-Menü: Karten seitwärts scrollen (Wischen, Mausrad, Ziehen, Pfeile)
  // ---------------------------------------------------------------------
  function cardStep() {
    const wrap = $('levels');
    const c = wrap.querySelector('.card');
    if (!c) return 1;
    const gap = parseFloat(getComputedStyle(wrap).columnGap) || 16;
    return c.getBoundingClientRect().width + gap;
  }
  function visibleCards() { return Math.max(1, Math.floor(($('levels').clientWidth + 8) / cardStep())); }
  function updatePager() {
    const wrap = $('levels');
    const n = window.LEVELS.length;
    const first = Math.round(wrap.scrollLeft / cardStep());
    const a = Math.min(n, first + 1), b = Math.min(n, first + visibleCards());
    $('pgLabel').innerHTML = '<b>' + a + '–' + b + '</b>von ' + n + ' ' + icon('grid');
    const mid = Math.min(n - 1, first + Math.floor(visibleCards() / 2));
    const w = (window.LEVELS[mid] && window.LEVELS[mid].world) || 1;
    for (let k = 1; k <= WORLDS; k++) {
      $('world' + k).classList.toggle('on', w === k);
      $('world' + k).setAttribute('aria-selected', String(w === k));
    }
    $('pgPrev').disabled = wrap.scrollLeft <= 2;
    $('pgNext').disabled = wrap.scrollLeft >= wrap.scrollWidth - wrap.clientWidth - 2;
  }
  let lastTarget = { i: 0, t: 0 };
  function scrollCards(dir, page) {
    const wrap = $('levels');
    const step = cardStep();
    const now = performance.now();
    // Läuft noch eine Animation, vom Ziel aus weiterrechnen (schnelles Drücken)
    const cur = now - lastTarget.t < 450 ? lastTarget.i : Math.round(wrap.scrollLeft / step);
    const max = Math.ceil((wrap.scrollWidth - wrap.clientWidth) / step - 0.05);
    const next = Math.max(0, Math.min(max, cur + dir * (page ? visibleCards() : 1)));
    lastTarget = { i: next, t: now };
    wrap.scrollTo({ left: next * step, behavior: 'smooth' });
  }
  function scrollToLevel(i) {
    const wrap = $('levels');
    wrap.scrollLeft = Math.max(0, i - 1) * cardStep();   // Level an zweiter Stelle zeigen
    updatePager();
  }
  function goWorld(w) {
    const i = window.LEVELS.findIndex((d) => (d.world || 1) === w);
    if (i < 0) return;
    A.sfx('click');
    const wrap = $('levels');
    const far = Math.abs(wrap.scrollLeft / cardStep() - i) > 6;
    wrap.scrollTo({ left: i * cardStep(), behavior: far ? 'auto' : 'smooth' });   // weite Sprünge sofort
    lastTarget = { i, t: performance.now() };
    if (far) updatePager();
  }
  for (let k = 1; k <= WORLDS; k++) $('world' + k).onclick = () => goWorld(k);
  $('pgPrev').onclick = () => { A.sfx('click'); scrollCards(-1, true); };
  $('pgNext').onclick = () => { A.sfx('click'); scrollCards(1, true); };

  (function setupScroller() {
    const wrap = $('levels');
    wrap.addEventListener('scroll', () => requestAnimationFrame(updatePager), { passive: true });
    window.addEventListener('resize', () => requestAnimationFrame(updatePager));
    // Mausrad: eine Karte pro Raste seitwärts
    let wheelAcc = 0, wheelLock = 0;
    wrap.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;   // Trackpad seitwärts macht der Browser
      e.preventDefault();
      const now = performance.now();
      wheelAcc += e.deltaY;
      if (now < wheelLock || Math.abs(wheelAcc) < 30) return;
      scrollCards(wheelAcc > 0 ? 1 : -1, false);
      wheelAcc = 0;
      wheelLock = now + 160;
    }, { passive: false });
    // Ziehen mit gedrückter Maustaste
    let drag = null;
    wrap.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { x: e.clientX, left: wrap.scrollLeft, moved: false, id: e.pointerId };
    });
    window.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 6) { drag.moved = true; wrap.classList.add('dragging'); }
      if (drag.moved) wrap.scrollLeft = drag.left - dx;
    });
    window.addEventListener('pointerup', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const moved = drag.moved;
      drag = null;
      if (!moved) return;
      // Der Klick nach dem Ziehen soll kein Level starten
      const stop = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
      window.addEventListener('click', stop, { capture: true, once: true });
      setTimeout(() => window.removeEventListener('click', stop, { capture: true }), 60);
      const step = cardStep();
      const target = Math.round(wrap.scrollLeft / step) * step;
      wrap.classList.remove('dragging');
      wrap.scrollTo({ left: target, behavior: 'smooth' });
    });
  })();

  // Karten-Bilder erst malen, wenn sie (fast) sichtbar sind; das Malen aller Level auf einmal
  // dauert auf Handys über eine Sekunde.
  let artSeen = null;
  const coinCache = new Map(), levelCache = new Map();
  function coinsOf(def) {
    if (!coinCache.has(def.id)) coinCache.set(def.id, def.map.reduce((n, rows) => n + rows.reduce((m, r) => m + r.split('c').length - 1, 0), 0));
    return coinCache.get(def.id);
  }
  function paintCard(cv, i) {
    const def = window.LEVELS[i];
    if (!levelCache.has(def.id)) levelCache.set(def.id, E.parseLevel(def));
    drawCardArt(cv, def, levelCache.get(def.id));
    if (cardEls[i]) cardEls[i].art = artKey();
  }
  // Karten bleiben stehen; beim Öffnen des Menüs wird nur ersetzt, was sich geändert hat (alle neu zu bauen dauert auf dem Handy zu lange)
  const cardEls = [];      // pro Level { el, html, cv, play, prac, art (womit gezeichnet), near (in Sichtweite) }
  const artKey = () => [save.color, myFace(), window.innerWidth, window.innerHeight, window.devicePixelRatio].join();
  /** Kartenbilder nur in der Nähe des sichtbaren Bereichs zeichnen und danach wieder freigeben (Bildspeicher auf dem Handy). */
  function watchCards(wrap) {
    if (!artSeen) {
      artSeen = new IntersectionObserver((list) => {
        list.forEach((e) => {
          const q = cardEls[Number(e.target.dataset.i)];
          if (!q || q.cv !== e.target) return;
          q.near = e.isIntersecting;
          if (q.near) { if (q.art !== artKey()) paintCard(q.cv, Number(e.target.dataset.i)); }
          else if (q.art && !$('menu').classList.contains('hidden')) { q.art = ''; q.cv.width = q.cv.height = 0; }
        });
      }, { root: wrap, rootMargin: '0px 600px' });
    }
    cardEls.forEach((q) => { if (q.watched !== q.cv) { if (q.watched) artSeen.unobserve(q.watched); q.watched = q.cv; artSeen.observe(q.cv); } });
  }

  function fillCard(q, html) {
    q.html = html; q.art = '';
    q.el.innerHTML = html;
    q.cv = q.el.querySelector('canvas');
    q.cv.dataset.i = cardEls.indexOf(q);
    q.el.querySelector('.card-buttons').append(q.play, q.prac);
  }
  function buildMenu() {
    const wrap = $('levels'), look = artKey(), all = !window.IntersectionObserver;
    if (!menuBuilt) {
      // beim ersten Öffnen: angefangenes Level zeigen, sonst das nächste offene danach
      const last = window.LEVELS.findIndex((d) => d.id === more.last), n = window.LEVELS.length;
      let first = last >= 0 && !levelSave(more.last).done ? last : -1;
      for (let k = 0; k < n && first < 0; k++) if (!levelSave(window.LEVELS[(last + 1 + k) % n].id).done) first = (last + 1 + k) % n;
      focusLevel = first < 0 ? 0 : first;
      menuBuilt = true;
    }
    window.LEVELS.forEach((def, i) => {
      const sv = levelSave(def.id);
      let q = cardEls[i], coins = '';
      for (let k = 0; k < coinsOf(def); k++) coins += '<i class="' + (sv.coins.indexOf(k) !== -1 ? 'got' : '') + '"></i>';
      const html =
        '<div class="card-art"><canvas></canvas><span class="card-num">Level ' + (i + 1) + '</span>' +
          (sv.done ? '<span class="card-done" title="Geschafft">' + icon('check') + '</span>' : '') +
          (def.by ? '<small class="card-by">' + def.by + '</small>' : '') + '</div>' +
        '<div class="card-body">' +
          '<div class="card-row"><h3>' + def.name + '</h3></div>' +
          '<div class="card-row"><span class="badge d' + def.difficulty + '">' + DIFF_NAMES[def.difficulty] + '</span>' +
            '<span class="mini-coins" title="Münzen">' + coins + '</span></div>' +
          '<div class="progress">' +
            '<div class="progress-label"><span>Bestwert</span><b>' + sv.best + '%' + (sv.done && !def.takt && ghosts[def.id] && ghosts[def.id].w ? ' · ' + ghosts[def.id].n + ' Tipper' : '') + (more.takt[def.id] ? ' · ♪ ' + more.takt[def.id] + ' %' : '') + '</b></div>' +
            '<div class="track"><div style="width:' + sv.best + '%"></div></div>' +
            '<div class="progress-label"><span>Übung</span><span>' + sv.practice + '%</span></div>' +
            '<div class="track practice"><div style="width:' + sv.practice + '%"></div></div>' +
          '</div>' +
          '<div class="card-buttons"></div>' +
        '</div>';
      if (q) {
        if (q.html !== html) fillCard(q, html);
        if ((all || q.near) && q.art !== look) paintCard(q.cv, i);
        return;
      }
      const card = document.createElement('div');
      card.className = 'card';
      card.style.setProperty('--c', barColor(def.colors));
      const play = document.createElement('button');
      play.className = 'btn-go';
      play.innerHTML = icon('play') + 'Spielen';
      play.onclick = () => startLevel(i, false);
      const prac = document.createElement('button');
      prac.className = 'btn-practice';
      prac.innerHTML = icon('flag');
      prac.title = 'Übungsmodus mit Checkpoints';
      prac.setAttribute('aria-label', 'Üben: ' + def.name);
      prac.onclick = () => startLevel(i, true);
      q = cardEls[i] = { el: card, play, prac };
      fillCard(q, html);
      wrap.appendChild(card);
      if (all) paintCard(q.cv, i);
    });
    requestAnimationFrame(() => {
      if (focusLevel !== null) { scrollToLevel(focusLevel); focusLevel = null; }
      updatePager();
      if (!all) watchCards(wrap);
    });

    drawDesignPreview($('designPrev'), 40);
    $('achCount').textContent = achCount() + '/' + CO.ACHIEVEMENTS.length;
    tasksToday();
    $('taskCount').textContent = stats.today.done.length + '/3';
    $('taskBtn').classList.toggle('all', stats.today.done.length === 3);
    const newbie = !window.LEVELS.some((d) => save.levels[d.id] && save.levels[d.id].done) && !Object.keys(more.school).length;
    if (TIP) TIP.hide();
    if (window.NeonPets) { PET = window.NeonPets; PET.menu(); }
    show('schoolHint', newbie); show('tagline', !newbie && !(window.NeonFeste && window.NeonFeste.menu(newbie))); $('hallBtn').classList.toggle('newbie', newbie);
    $('shopBal').textContent = wallet().left;
    $('rushBtnBest').textContent = extra.rush || '';
    $('infBtnBest').textContent = save.infBest ? save.infBest + ' m' : '';
    $('dayBtnBest').textContent = tagBest() ? tagBest() + ' m' : 'neu';
    $('dayBtn').title = 'Jeden Tag eine neue Strecke, für alle gleich' + (streakNow() > 1 ? ' · ' + streakNow() + ' Tage in Folge' : '');
    prefetchInfinity();
    $('designNew').classList.toggle('hidden', !newDesigns);
    updateSoundBtn();
  }

  // ----- Fenster "Designs" ------------------------------------------------
  function drawDesignPreview(cv, px, face, color) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = px * dpr; cv.height = px * dpr;
    const c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, px * dpr / 2, px * dpr / 2);
    c.clearRect(-px, -px, px * 2, px * 2);
    const f = face === undefined ? myFace() : face, col = color === undefined ? save.color : color;
    // Ohren und Krone ragen nach oben: diese Gesichter etwas kleiner und tiefer zeichnen
    const tall = !!CO.TALL[f];
    if (tall) c.translate(0, px * 0.08);
    cubeOn(c, px * (tall ? 0.66 : 0.8), PLAYER_COLORS[col], f);
  }
  function renderDesigns() {
    const st = designStats();
    drawDesignPreview($('dsPreview'), 96);
    $('dsStats').textContent = 'Münzen: ' + st.coins + ' / ' + window.LEVELS.length * 3 + ' · Geschafft: ' + st.levels + ' / ' + window.LEVELS.length;
    const faces = $('dsFaces'), colors = $('dsColors');
    faces.textContent = ''; colors.textContent = '';
    // zuerst: selber malen und die eigenen Bilder
    const own = (label, on, paint, act) => { const b = document.createElement('button'), cv = document.createElement('canvas'); b.className = 'ds-item own' + (on ? ' on' : ''); b.title = label; b.setAttribute('aria-label', label); b.appendChild(cv); paint(cv); b.onclick = act; faces.appendChild(b); return b; };
    own('Selber malen', false, (cv) => paintOn(cv, 44, 44, (c) => {
      ['#ff4a4a', '#ffe14a', '#5ee6ff', '#7dff6a'].forEach((q, i) => { c.fillStyle = q; c.fillRect(6 + (i % 2) * 14, 10 + Math.floor(i / 2) * 14, 13, 13); });
      c.save(); c.translate(29, 19); c.rotate(0.7); c.strokeStyle = INK; c.lineWidth = 2.5; c.lineJoin = 'round'; c.fillStyle = '#ffb03b'; c.beginPath(); c.rect(-4, -15, 8, 22); c.fill(); c.stroke(); c.fillStyle = '#ffe9c8'; c.beginPath(); c.moveTo(-4, 7); c.lineTo(0, 15); c.lineTo(4, 7); c.closePath(); c.fill(); c.stroke(); c.restore();
    }), () => { A.sfx('click'); window.NeonMalen.open(); }).id = 'dsPaint';
    more.mal.pics.forEach((q, i) => { if (q.p) own('Eigenes Bild ' + (i + 1), more.mal.use === i + 1, (cv) => drawDesignPreview(cv, 44, q.p), () => { window.NeonMalen.wear(i + 1); A.sfx('click'); renderDesigns(); }); });
    for (let i = 0; i < FACE_COUNT; i++) {
      const ok = unlocked('face', i, st);
      const b = document.createElement('button');
      b.className = 'ds-item' + (save.icon === i && myFace() === i ? ' on' : '') + (ok ? '' : ' locked');
      b.title = ok ? 'Gesicht ' + (i + 1) : 'Gesperrt: ' + unlockText('face', i);
      b.setAttribute('aria-label', b.title);
      const cv = document.createElement('canvas');
      b.appendChild(cv);
      drawDesignPreview(cv, 44, i, ok ? save.color : 5);
      if (!ok) { const l = document.createElement('span'); l.className = 'ds-lock'; l.textContent = lockLabel('face', i); b.appendChild(l); }
      b.onclick = () => {
        if (!ok) { lockedTap('face', i); return; }
        save.icon = i; if (more.mal.use) window.NeonMalen.wear(0); writeSave(); A.sfx('click'); renderDesigns(); tellProfile();
      };
      faces.appendChild(b);
    }
    PLAYER_COLORS.forEach((cl, i) => {
      const ok = unlocked('color', i, st);
      const b = document.createElement('button');
      b.className = 'swatch' + (save.color === i ? ' active' : '') + (ok ? '' : ' locked');
      b.style.background = cl[0];
      b.style.boxShadow = 'inset 0 0 0 7px ' + cl[0] + ', inset 0 0 0 16px ' + cl[1];
      b.title = ok ? 'Farbe ' + (i + 1) : 'Gesperrt: ' + unlockText('color', i);
      b.setAttribute('aria-label', b.title);
      b.onclick = () => {
        if (!ok) { lockedTap('color', i); return; }
        save.color = i; writeSave(); A.sfx('click'); renderDesigns(); tellProfile();
      };
      colors.appendChild(b);
    });
    // Spur und Todes-Effekt
    const pick = (box, kind, names, cur, paint, set) => {
      $(box).textContent = '';
      names.forEach((name, i) => {
        const ok = unlocked(kind, i, st);
        const b = document.createElement('button');
        b.className = 'ds-item' + (cur === i ? ' on' : '') + (ok ? '' : ' locked');
        b.title = name + (ok ? '' : ' – gesperrt: ' + unlockText(kind, i));
        b.setAttribute('aria-label', b.title);
        const cv = document.createElement('canvas'), dpr = Math.min(window.devicePixelRatio || 1, 2);
        cv.width = cv.height = 44 * dpr;
        const c = cv.getContext('2d');
        c.scale(dpr, dpr);
        paint(c, i, ok);
        b.appendChild(cv);
        if (!ok) { const l = document.createElement('span'); l.className = 'ds-lock'; l.textContent = lockLabel(kind, i); b.appendChild(l); }
        b.onclick = () => {
          if (!ok) { lockedTap(kind, i); return; }
          set(i); writeStats(); A.sfx('click'); renderDesigns();
        };
        $(box).appendChild(b);
      });
    };
    pick('dsTrails', 'trail', CO.TRAILS, stats.trail, paintTrail, (i) => { stats.trail = i; });
    pick('dsBooms', 'boom', CO.BOOMS, stats.boom, paintBoom, (i) => { stats.boom = i; });
  }
  /** Bild einer Spur bzw. eines Todes-Effekts in ein Feld von 44 × 44 zeichnen. */
  function paintTrail(c, i) {
    const pts = [], mine = PLAYER_COLORS[save.color];
    for (let k = 0; k < 24; k++) pts.push({ x: 2 + k * 1.2, y: 22 + Math.sin(k * 0.28) * 8 });
    CO.trail(c, pts, 22, i, mine, 1.3, (x, y, al) => { c.save(); c.globalAlpha = al + 0.1; c.translate(x, y); cubeOn(c, 13, mine, myFace()); c.restore(); });
    c.save(); c.translate(33, 22 + Math.sin(24 * 0.28) * 8); cubeOn(c, 14, mine, myFace()); c.restore();
  }
  function paintBoom(c, i) { c.translate(22, 22); CO.boomIcon(c, i, 18, PLAYER_COLORS[save.color]); }

  // ----- Fenster „Laden“ ------------------------------------------------------
  const SHOP_GROUPS = [['face', 'Gesichter'], ['color', 'Farben'], ['trail', 'Spuren'], ['boom', 'Todes-Effekte']];
  const wears = (q) => (q.kind === 'face' ? save.icon : q.kind === 'color' ? save.color : stats[q.kind]) === q.i;
  function wear(q) {
    if (q.kind === 'face') { save.icon = q.i; if (more.mal.use) window.NeonMalen.wear(0); } else if (q.kind === 'color') save.color = q.i; else stats[q.kind] = q.i;
    writeSave(); writeStats(); tellProfile();
  }
  let shopArmed = null;      // schon einmal angetippt: beim zweiten Mal wird gekauft
  function renderShop() {
    const w = wallet(), box = $('shList');
    $('shLeft').textContent = w.left;
    $('shInfo').textContent = w.coins + ' aus Leveln · ' + w.tasks + ' aus Tagesaufgaben · ' + w.bosses + ' von Bossen' + (w.stars ? ' · ' + w.stars + ' für Sterne' : '') + (w.cups ? ' · ' + w.cups + ' für Pokale' : '') + (w.tour ? ' · ' + w.tour + ' aus Schätzen' : '');
    box.textContent = '';
    SHOP_GROUPS.forEach(([kind, title]) => {
      const head = document.createElement('div'); head.className = 'ds-label'; head.textContent = title;
      const grid = document.createElement('div'); grid.className = 'sh-grid';
      CO.SHOP.filter((q) => q.kind === kind).forEach((q) => {
        const own = !!extra.own[q.key], on = own && wears(q);
        const b = document.createElement('button');
        b.className = 'sh-item' + (own ? ' own' : '') + (on ? ' on' : '') + (!own && q.price > w.left ? ' poor' : '') + (shopArmed === q.key ? ' armed' : '');
        b.dataset.key = q.key;
        const cv = document.createElement('canvas');
        if (kind === 'face') drawDesignPreview(cv, 44, q.i, save.color);
        else if (kind === 'color') drawDesignPreview(cv, 44, save.icon, q.i);
        else {
          const dpr = Math.min(window.devicePixelRatio || 1, 2), c = cv.getContext('2d');
          cv.width = cv.height = 44 * dpr; c.scale(dpr, dpr);
          (kind === 'trail' ? paintTrail : paintBoom)(c, q.i);
        }
        const name = document.createElement('b'); name.textContent = q.name;
        const tag = document.createElement('span'); tag.className = 'sh-price';
        if (own) tag.textContent = on ? 'Angezogen' : 'Anziehen';
        else if (shopArmed === q.key) tag.textContent = 'Kaufen?';
        else { const i = document.createElement('i'); i.className = 'coin-ic'; tag.append(i, String(q.price)); }
        b.append(cv, name, tag);
        b.setAttribute('aria-label', q.name + (own ? (on ? ', angezogen' : ', anziehen') : ', ' + q.price + ' Münzen'));
        b.onclick = () => shopTap(q);
        grid.appendChild(b);
      });
      box.append(head, grid);
    });
  }
  function shopTap(q) {
    if (extra.own[q.key]) { shopArmed = null; wear(q); A.sfx('click'); renderShop(); return; }
    const left = wallet().left;
    if (q.price > left) { shopArmed = null; renderShop(); toast('Dir fehlen noch ' + (q.price - left) + ' Münzen für „' + q.name + '“.'); return; }
    if (shopArmed !== q.key) { shopArmed = q.key; A.sfx('click'); renderShop(); return; }
    shopArmed = null;
    extra.own[q.key] = 1;
    writeExtra();
    wear(q);
    A.sfx('coin');
    toast('„' + q.name + '“ gehört jetzt dir!');
    checkAch();
    renderShop();
  }
  function openShop(key) {
    shopArmed = null;
    renderShop();
    show('shop', true);
    const at = key && $('shList').querySelector('[data-key="' + key + '"]');
    if (at) at.scrollIntoView({ block: 'center' }); else $('shList').scrollTop = 0;
  }
  $('shopBtn').onclick = () => { A.sfx('click'); openShop(); };
  $('shClose').onclick = () => { A.sfx('click'); show('shop', false); buildMenu(); };

  // ----- Fenster "Erfolge" --------------------------------------------------
  function achCount() { return CO.ACHIEVEMENTS.filter((x) => stats.ach[x.id]).length; }
  function renderAch() {
    const st = designStats(), list = $('acList');
    list.textContent = '';
    $('acStats').textContent = achCount() + ' von ' + CO.ACHIEVEMENTS.length + ' geschafft · ' + stats.jumps.toLocaleString('de-CH') + ' Sprünge · ' + (stats.meters / 1000).toFixed(1) + ' km endlos gelaufen';
    const rows = CO.ACHIEVEMENTS.map((x) => ({ x, done: !!stats.ach[x.id], v: Math.min(x.goal, Math.floor(x.value(st, stats, save, extra, more) || 0)) }));
    // zuerst, was fast geschafft ist, Erledigtes ans Ende
    rows.sort((p, q) => p.done - q.done || q.v / q.x.goal - p.v / p.x.goal);
    rows.forEach(({ x, done, v }) => {
      const li = document.createElement('li');
      if (done) li.className = 'done';
      const ic = document.createElement('span'); ic.className = 'ac-ic'; ic.innerHTML = icon(done ? 'check' : 'trophy');
      const mid = document.createElement('div');
      const name = document.createElement('b'); name.textContent = x.name;
      const text = document.createElement('small'); text.textContent = x.text;
      const bar = document.createElement('div'); bar.className = 'track';
      const fill = document.createElement('div'); fill.style.width = (done ? 100 : v / x.goal * 100) + '%'; bar.appendChild(fill);
      mid.append(name, text, bar);
      const right = document.createElement('div'); right.className = 'ac-right';
      const num = document.createElement('em'); num.textContent = done ? 'Geschafft' : v.toLocaleString('de-CH') + ' / ' + x.goal.toLocaleString('de-CH');
      const prize = document.createElement('small'); prize.textContent = rewardsOf(x.id).map((r) => KIND_NAMES[r.kind] + (r.kind === 'trail' ? ' „' + CO.TRAILS[r.i] + '“' : r.kind === 'boom' ? ' „' + CO.BOOMS[r.i] + '“' : '')).join(', ');
      right.append(num, prize);
      li.append(ic, mid, right);
      list.appendChild(li);
    });
  }
  /** Tagesaufgaben: drei Zeilen mit Fortschritt und der Zeit bis Mitternacht (UTC). */
  function renderTasks() {
    const list = $('tkList'), tasks = tasksToday();
    list.textContent = '';
    const left = Math.max(1, Math.round((Date.parse(utcDay() + 'T00:00:00Z') + 864e5 - nowMs()) / 6e4));
    $('acStats').textContent = 'Heute ' + stats.today.done.length + ' von 3 geschafft · neue Aufgaben in ' + (left >= 60 ? Math.floor(left / 60) + ' h ' : '') + (left % 60) + ' min · insgesamt ' + stats.tasks;
    tasks.forEach((t, i) => {
      const done = stats.today.done.indexOf(i) !== -1, v = Math.min(t.goal, stats.today.n[t.key] || 0);
      const li = document.createElement('li');
      if (done) li.className = 'done';
      const ic = document.createElement('span'); ic.className = 'ac-ic'; ic.innerHTML = icon(done ? 'check' : 'calendar');
      const mid = document.createElement('div');
      const name = document.createElement('b'); name.textContent = t.text;
      const text = document.createElement('small'); text.textContent = ['leicht', 'mittel', 'schwer'][i];
      const bar = document.createElement('div'); bar.className = 'track';
      const fill = document.createElement('div'); fill.style.width = (done ? 100 : v / t.goal * 100) + '%'; bar.appendChild(fill);
      mid.append(name, text, bar);
      const right = document.createElement('div'); right.className = 'ac-right';
      const num = document.createElement('em'); num.textContent = done ? 'Geschafft' : v + ' / ' + t.goal;
      right.append(num);
      li.append(ic, mid, right);
      list.appendChild(li);
    });
  }
  function openCollection(tab) {
    checkAch();
    const tasks = tab === 'tasks';
    $('acTabTasks').classList.toggle('on', tasks); $('acTabAch').classList.toggle('on', !tasks);
    show('tkList', tasks); show('acList', !tasks);
    if (tasks) renderTasks(); else renderAch();
    show('achieve', true);
  }
  $('achBtn').onclick = () => { A.sfx('click'); openCollection('ach'); };
  $('taskBtn').onclick = () => { A.sfx('click'); openCollection('tasks'); };
  $('acTabTasks').onclick = () => { A.sfx('click'); openCollection('tasks'); };
  $('acTabAch').onclick = () => { A.sfx('click'); openCollection('ach'); };
  $('acClose').onclick = () => { A.sfx('click'); show('achieve', false); buildMenu(); };
  $('designBtn').onclick = () => { A.sfx('click'); newDesigns = false; renderDesigns(); show('designs', true); };
  $('dsDone').onclick = () => { A.sfx('click'); show('designs', false); buildMenu(); };

  function updateFxBtn() {
    $('fxBtn').lastChild.textContent = save.fxReduced ? 'Effekte: reduziert' : 'Effekte: voll';
    $('fxBtn').title = 'Weniger Blitze, Wackeln und Teilchen (für ältere Handys oder lichtempfindliche Spieler)';
  }
  $('fxBtn').onclick = () => { save.fxReduced = !save.fxReduced; writeSave(); updateFxBtn(); A.sfx('click'); };
  updateFxBtn();

  function updateSoundBtn() {
    $('soundBtn').innerHTML = icon(save.muted ? 'mute' : 'sound');
    $('soundBtn').title = save.muted ? 'Ton ist aus' : 'Ton ist an';
  }
  $('soundBtn').onclick = () => {
    save.muted = !save.muted;
    A.setMuted(save.muted);
    writeSave();
    updateSoundBtn();
  };
  A.setMuted(save.muted);

  function blurActive() { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }

  /** Alle Fenster über dem Menü schliessen (z.B. wenn eine Toki-Einladung kommt). */
  function closeWindows() {
    ['editor', 'edSettings', 'edFx', 'edStamps', 'community', 'designs', 'shop', 'board', 'achieve', 'hall', 'school', 'rules', 'duo', 'feste', 'pets', 'karte', 'musik', 'tour', 'optionen', 'regen', 'konter', 'mal', 'pass', 'pokal', 'wuerfel', 'melodie', 'turm', 'fordern', 'kopfnuss', 'album'].forEach((id) => { if ($(id)) show(id, false); });
  }
  /**
   * Ein laufender Versuch wird verlassen (Menü, Neustart, Einladung, Seite geschlossen): was bis hierher
   * geschafft ist, zählt. Infinity zählt so weit, wie der Lauf ohne weitere Eingabe käme (genau das rechnet
   * auch der Server nach). keep = Seite geht vielleicht nur in den Hintergrund: merken, aber noch nicht abgeben.
   */
  // Gelaufene Meter pro Tag, egal in welchem Modus (Vorspielen zählt nicht); gutgeschrieben beim Sterben, im Ziel und beim Verlassen
  let walkM = 0, walkX = 0, walkS = null;
  function walk() {
    const s = game.state;
    if (game.scene !== 'play' || !s || game.paused || game.auto || (game.mod && game.mod.watch)) return;
    if (walkS === s && s.x > walkX && s.x - walkX < 4) walkM += s.x - walkX;
    walkS = s; walkX = s.x;
  }
  function bankWalk() {
    const m = Math.floor(walkM); if (m < 1) return;
    walkM -= m; const d = utcDay(); more.tage[d] = (more.tage[d] || 0) + m; writeMore();
  }
  function bankRun(keep) {
    bankWalk();
    const s = game.state;
    if (game.scene !== 'play' || !s || s.dead || s.won || game.auto || !game.level) return;
    if (game.infinite) {
      const inf = game.infinite, rec = game.rec;
      if (inf.mode === 'mp' || s.x < 20 || !rec) return;
      const here = Math.floor(s.x);
      infinityDeath(keep || inf.mode === 'rush' ? here : Math.max(here, INF.runReplay(inf.seed, { h0: rec.h0, t: rec.t }, 0, inf.v).distance), keep);
      return;
    }
    if (game.custom && game.custom.startX > 0) return;
    const sv = levelSave(game.level.def.id), pct = progress(), k = game.practice ? 'practice' : 'best';
    if (pct > sv[k] && forLevel()) { sv[k] = pct; writeSave(); }
    rememberGhost(false);
    writeStats();
    if (PET) PET.flush();
  }
  /** Alles schliessen, was gerade offen ist (Editor speichert vorher), z.B. bei einer Toki-Einladung oder einem Rennen. */
  function leaveScreens() {
    bankRun();
    if (game.scene === 'editor' && window.NeonEditor) NeonEditor.saveNow();
    closeWindows();
    game.groundOverride = null;
    game.custom = null;
    game.infinite = null;
    game.mod = null;
    show('infResult', false);
  }
  function goMenu() {
    if (game.level && game.levelIndex >= 0) focusLevel = game.levelIndex;
    leaveScreens();
    game.friend = null;
    if (window.NeonKopfnuss) window.NeonKopfnuss.leave();
    game.scene = 'menu';
    game.paused = false;
    if (!document.hidden) A.resumeAll();
    A.setRate(1);
    A.playMenuMusic();
    show('menu', true); show('hud', false); show('practiceBar', false); show('watchBar', false); show('pause', false); show('win', false);
    buildMenu();
  }

  function togglePause() {
    if (game.scene !== 'play') return;
    game.paused = !game.paused;
    keysDown.clear(); pointers.clear(); setHeld();
    if (game.mod && game.mod.release) game.mod.release();
    show('pause', game.paused);
    if (game.paused) {
      const pct = progress();
      const def = game.level.def;
      const sv = levelSave(def.id);
      $('pauseRing').style.setProperty('--p', pct);
      $('pausePct').textContent = pct + '%';
      $('pauseLevel').textContent = def.name;
      $('pauseAttempt').textContent = 'Versuch ' + game.attempts;
      $('pauseBest').textContent = 'Bestwert ' + (game.practice ? sv.practice : sv.best) + '%';
      if (game.infinite) {
        $('pauseRing').style.setProperty('--p', 0);
        $('pausePct').textContent = Math.floor(game.state.x) + ' m';
        $('pauseAttempt').textContent = INF_NAMES[game.infinite.mode];
        $('pauseBest').textContent = 'Bestwert ' + (game.infinite.mode === 'tag' ? tagBest() : save.infBest) + ' m';
        if (game.infinite.mode === 'rush') { $('pausePct').textContent = game.infinite.bosses; $('pauseBest').textContent = 'Bestwert ' + bossText(extra.rush); }
      }
      show('ghostBtn', canGhost());
      show('watchBtn', game.levelIndex >= 0 && !game.race && !game.mod);
      updateGhostBtn();
      show('pausePractice', game.practice && !game.mod);
      if (game.mod && game.mod.label) $('pauseAttempt').textContent = game.mod.label;
      if (game.mod && game.mod.endless) { $('pauseRing').style.setProperty('--p', 0); $('pausePct').textContent = Math.floor(game.state.x) + ' m'; }
      show('pauseBestChip', !(game.mod && game.mod.endless));
      $('togglePracticeBtn').querySelector('span').textContent = game.practice ? 'Normal spielen' : 'Übungsmodus';
      $('togglePracticeBtn').classList.toggle('on', game.practice);
      show('restartBtn', !(game.race && game.infinite));
      show('togglePracticeBtn', !game.race && !game.custom && !game.infinite);
      $('menuBtn').lastChild.textContent = game.race ? 'Lobby' : game.custom ? (game.custom.label || 'Zurück') : 'Menü';
      if (game.custom) $('pauseLevel').textContent = game.level.def.name;
      A.pauseAll();
    } else {
      // genau dort weitermachen, wo pausiert wurde (Spiel und Musik)
      blurActive();
      A.resumeAll();
    }
  }

  function updateGhostBtn() { $('ghostBtn').lastChild.textContent = extra.ghostOff ? 'Geist: aus' : 'Geist: an'; }
  $('ghostBtn').onclick = () => {
    extra.ghostOff = !extra.ghostOff; writeExtra(); updateGhostBtn(); A.sfx('click'); blurActive();
    if (extra.ghostOff) game.ghost = null;
    else toast('Dein Geist ist ab dem nächsten Versuch dabei.');
  };
  $('pauseBtn').onclick = () => { blurActive(); togglePause(); };
  $('resumeBtn').onclick = () => togglePause();
  $('restartBtn').onclick = () => { game.paused = false; show('pause', false); blurActive(); A.resumeAll(); restartLevel(); };
  $('togglePracticeBtn').onclick = () => { show('pause', false); blurActive(); startLevel(game.levelIndex, !game.practice); };
  $('menuBtn').onclick = () => { if (game.race) toLobby(); else if (game.custom) leaveCustom({ won: false }); else goMenu(); };
  $('winMenuBtn').onclick = goMenu;
  $('againBtn').onclick = () => { blurActive(); if (game.mod && game.mod.again) { game.mod.again(); return; } startLevel(game.levelIndex, game.practice); };
  $('nextBtn').onclick = () => { blurActive(); if (game.mod && game.mod.next) { game.mod.next(); return; } startLevel((game.levelIndex + 1) % window.LEVELS.length, false); };
  $('cpAdd').addEventListener('pointerdown', (e) => { e.stopPropagation(); placeCheckpoint(true); });
  $('cpDel').addEventListener('pointerdown', (e) => { e.stopPropagation(); removeCheckpoint(); });
  ['cpRate', 'wtRate'].forEach((id) => $(id).addEventListener('pointerdown', (e) => { e.stopPropagation(); nextRate(); }));

  // ---------------------------------------------------------------------
  // Mehrspieler: Rennen im selben Level, die anderen sieht man als Geister.
  // Der Host verwaltet Spielerliste, Level und Ergebnisse; alle Nachrichten
  // von anderen werden geprüft, bevor sie benutzt werden.
  // ---------------------------------------------------------------------
  const N = window.Net;
  const COUNTDOWN = 3;
  const MAX_PLAYERS = 4;
  const mp = {
    inRoom: false, host: false, code: null, me: null,
    players: [],            // [{ id, name, color }], Host zuerst
    level: 0,               // -1 = Infinity-Rennen
    mode: 'go',   // 'go' = alle spielen weiter, 'end' = Rennen endet beim Ersten
    racing: false, raceId: 0, raceStart: 0, finishedMs: null,
    results: [], remote: {}, lastSend: 0, busy: false,
    // gelten nur für das laufende Rennen
    raceMode: 'go', told: {}, decided: false, wonRace: false, placed: 0, waitPlace: false, racers: [],
  };

  function cleanName(n) {
    return String(n || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16) || 'Spieler';
  }
  function num(v, lo, hi) {
    v = Number(v);
    return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : null;
  }
  function toast(text) {
    const t = $('toast');
    t.textContent = text;
    show('toast', true);
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => show('toast', false), 3200);
  }
  /** Raumcode an Toki melden, damit man Freunde einladen kann. */
  function tokiRoom(code) {
    try { if (window.toki && typeof window.toki.room === 'function') window.toki.room(code); } catch (e) { /* egal */ }
  }
  function mpStatus(text, error, el) {
    const box = $(el || 'mpStatus');
    box.textContent = text || '';
    box.classList.toggle('error', !!error);
  }
  function rememberName() {
    save.name = cleanName($('mpName').value);
    $('mpName').value = save.name;
    writeSave();
  }
  /** Name oder Design geändert, während man in einem Raum ist: den anderen sagen. */
  function tellProfile() {
    if (!mp.inRoom) return;
    const me = { name: save.name, color: save.color, icon: save.icon };
    if (!mp.host) { N.send(Object.assign({ t: 'hello' }, me)); return; }
    const p = mp.players.find((q) => q.id === mp.me);
    if (p) { Object.assign(p, me); broadcastRoom(); renderLobby(); }
  }
  function setBusy(on) {
    mp.busy = on;
    ['mpCreate', 'mpJoin'].forEach((id) => { $(id).disabled = on; });
  }

  // ----- Fenster ---------------------------------------------------------
  function openMp() {
    A.unlock();
    N.wake();
    if (!$('mpName').value) $('mpName').value = save.name || window.NeonSprache.T('Spieler ' + (10 + Math.floor(Math.random() * 90)));
    if (!mp.inRoom) mpStatus('');
    if (game.scene === 'menu') closeWindows();
    renderLobby();
    show('mp', true);
  }
  function renderLobby() {
    show('mpStart', !mp.inRoom);
    show('mpLobby', mp.inRoom);
    if (!mp.inRoom) return;
    $('mpRoomCode').textContent = mp.code;
    const wrap = $('mpPlayers');
    wrap.textContent = '';
    for (let i = 0; i < MAX_PLAYERS; i++) {
      const p = mp.players[i];
      const el = document.createElement('div');
      if (!p) {
        el.className = 'player empty';
        el.textContent = 'frei';
      } else {
        el.className = 'player';
        const sw = document.createElement('span');
        sw.className = 'sw';
        sw.style.background = PLAYER_COLORS[p.color][1];
        sw.style.boxShadow = 'inset 0 0 0 4px ' + PLAYER_COLORS[p.color][0];
        const nm = document.createElement('span');
        nm.className = 'nm';
        nm.textContent = p.name + (p.id === mp.me ? ' (du)' : '');
        el.append(sw, nm);
        if (i === 0) {
          const tag = document.createElement('span');
          tag.className = 'tag';
          tag.textContent = 'Host';
          el.appendChild(tag);
        }
      }
      wrap.appendChild(el);
    }
    $('mpLevel').textContent = mp.level < 0 ? '∞ Infinity' : (mp.level + 1) + '. ' + window.LEVELS[mp.level].name;
    $('mpLevel').title = mp.host ? 'Tippen: nächste Welt' : '';
    show('mpModeRow', mp.level >= 0);
    show('mpInfHint', mp.level < 0);
    ['mpLvlPrev', 'mpLvlNext', 'mpModeGo', 'mpModeEnd'].forEach((id) => { $(id).disabled = !mp.host; });
    $('mpModeGo').classList.toggle('on', mp.mode === 'go');
    $('mpModeEnd').classList.toggle('on', mp.mode === 'end');
    show('mpStart2', mp.host);
    if (!mp.host && mp.tooOld) mpStatus(OLD_VERSION, true, 'mpLobbyStatus');
    else if (!mp.host) mpStatus('Warte, bis der Host das Rennen startet …', false, 'mpLobbyStatus');
    else mpStatus(mp.players.length < 2 ? 'Warte auf Freunde – oder starte schon allein.' : '', false, 'mpLobbyStatus');
    renderResults();
  }
  function renderResults() {
    const box = $('mpResults');
    box.textContent = '';
    show('mpResults', mp.results.length > 0);
    mp.results.forEach((r, i) => {
      const row = document.createElement('div');
      row.className = 'result';
      const pl = document.createElement('span'); pl.className = 'place'; pl.textContent = i + 1;
      const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = r.name + (r.id === mp.me ? ' (du)' : '');
      const tm = document.createElement('span'); tm.className = 'tm'; tm.textContent = r.d !== undefined ? r.d + ' m' : (r.ms / 1000).toFixed(1) + ' s';
      row.append(pl, nm, tm);
      box.appendChild(row);
    });
  }

  // ----- Raum erstellen / beitreten / verlassen ---------------------------
  async function mpCreate() {
    if (mp.busy) return;
    rememberName();
    setBusy(true);
    mpStatus('Raum wird erstellt …');
    try {
      const code = await N.host();
      Object.assign(mp, {
        inRoom: true, host: true, code, me: N.id, results: [], remote: {}, racing: false,
        players: [{ id: N.id, name: save.name, color: save.color, icon: save.icon }],
        level: game.level && game.levelIndex >= 0 ? game.levelIndex : (focusLevel || 0),
      });
      tokiRoom(code);
      mpStatus('');
      renderLobby();
    } catch (e) {
      if (e.cancelled) return;      // „Zurück“ gedrückt: dort ist schon aufgeräumt
      mpStatus(e.message, true);
    }
    setBusy(false);
  }
  async function mpJoinCode(raw) {
    if (mp.busy) return;
    openMp();
    rememberName();
    const code = N.cleanCode(raw);
    $('mpCode').value = code;
    if (code.length !== N.CODE_LEN) { mpStatus('Der Raumcode hat ' + N.CODE_LEN + ' Zeichen.', true); return; }
    setBusy(true);
    mpStatus('Verbinde mit Raum ' + code + ' …');
    try {
      await N.join(code);
      Object.assign(mp, { inRoom: true, host: false, code, me: N.id, players: [], results: [], remote: {}, racing: false, raceId: -1 });
      N.send({ t: 'hello', name: save.name, color: save.color, icon: save.icon });
      tokiRoom(code);
      mpStatus('');
      renderLobby();
    } catch (e) {
      if (e.cancelled) return;
      mpStatus(e.message, true);
    }
    setBusy(false);
  }
  /** Verbindung weg oder Raum zu: im Rennen zurück ins Menü, wer allein spielt, spielt weiter. */
  function roomGone(text) {
    const alone = game.scene !== 'menu' && !game.race;
    leaveRoom();
    if (alone) { toast(text); return; }
    openMp();
    mpStatus(text, true);
  }
  function leaveRoom() {
    const wasRacing = game.race;
    game.race = false;
    N.leave();
    tokiRoom(null);
    Object.assign(mp, { inRoom: false, host: false, code: null, players: [], results: [], remote: {}, racing: false });
    show('finishBar', false);
    if (wasRacing) goMenu();
    renderLobby();
  }

  // ----- Nachrichten -------------------------------------------------------
  function broadcastRoom() {
    N.send({ t: 'room', players: mp.players, level: Math.max(0, mp.level), lid: levelId(mp.level), mode: mp.mode });
  }
  const INF_LID = '@infinity';
  const levelId = (i) => (i < 0 ? INF_LID : window.LEVELS[i].id);
  /**
   * Level aus einer Nachricht des Hosts. Zusätzlich zur Nummer kommt die Kennung (lid): so merkt
   * man, wenn der Host eine neuere Spielversion mit anderen Leveln hat (dann null). -1 = Infinity.
   */
  function readLevel(m) {
    if (typeof m.lid !== 'string') return clampInt(m.level, window.LEVELS.length - 1);
    if (m.lid === INF_LID) return m.v === undefined || clampInt(m.v, 99) <= INF.VERSION ? -1 : null;
    const i = window.LEVELS.findIndex((d) => d.id === m.lid);
    return i < 0 ? null : i;
  }
  const OLD_VERSION = 'Der Host hat eine neuere Spielversion. Bitte lade das Spiel neu.';
  /** Spielstand eines Mitspielers prüfen (kommt von aussen!). */
  function readState(m) {
    const x = num(m.x, 0, 100000), y = num(m.y, -2, 12), r = num(m.r, -1000, 1000);
    if (x === null || y === null || r === null) return null;
    return {
      x, y, r, m: Number.isInteger(m.m) && m.m >= 0 && m.m < E.MODES.length ? m.m : 0, g: m.g === -1 ? -1 : 1, d: m.d === 1 ? 1 : 0, w: m.w === 1 ? 1 : 0, race: num(m.race, 0, 1e9),
      z: m.z === 0.5 ? 0.5 : 1, k: num(m.k, 0.5, 2) || 1,
      v: m.v === undefined || m.v === null ? null : num(m.v, -2, 12),   // Höhe der zweiten Figur
    };
  }
  function storeRemote(id, st) {
    const old = mp.remote[id];
    st.t = performance.now();
    if (old) { st.sx = old.sx; st.sy = old.sy; }
    mp.remote[id] = st;
  }

  N.on('guestLeft', (id) => {
    const p = mp.players.find((q) => q.id === id);
    mp.players = mp.players.filter((q) => q.id !== id);
    delete mp.remote[id];
    if (p) toast(p.name + ' hat den Raum verlassen.');
    // auch wenn der Host selbst schon in der Lobby ist: die anderen warten auf das Ergebnis
    if (mp.host && mp.inf && mp.results.length) sendDistances();
    broadcastRoom();
    renderLobby();
  });
  // Langsamer Server (kostenlose Hoster schlafen und brauchen beim ersten Mal etwas länger)
  N.on('slow', () => { if (mp.busy) mpStatus('Der Mehrspieler-Server startet gerade, einen Moment …'); });
  // Host hat die Verbindung zum Server verloren
  N.on('disconnected', () => {
    if (mp.inRoom) roomGone('Verbindung zum Mehrspieler-Server verloren.');
  });
  N.on('hostLeft', (info) => {
    if (!mp.inRoom) return;
    // Nie eine Spielerliste bekommen: wir wurden gar nicht aufgenommen (z.B. Raum voll)
    const neverJoined = mp.players.length === 0;
    if (info && info.lost) roomGone('Verbindung zum Mehrspieler-Server verloren.');
    else roomGone(neverJoined ? 'Der Raum ist voll oder nicht mehr offen.' : 'Der Host hat den Raum verlassen.');
  });
  N.on('message', ({ from, msg }) => {
    if (!msg || typeof msg !== 'object' || typeof msg.t !== 'string') return;
    if (mp.host) hostMessage(from, msg); else guestMessage(msg);
  });

  function hostMessage(from, m) {
    if (m.t === 'hello') {
      const known = mp.players.find((p) => p.id === from);
      if (known) {      // Name oder Design im Raum geändert
        Object.assign(known, { name: cleanName(m.name), color: clampInt(m.color, PLAYER_COLORS.length - 1), icon: clampInt(m.icon, FACE_COUNT - 1) });
        broadcastRoom(); renderLobby();
        return;
      }
      if (mp.players.length >= MAX_PLAYERS) { N.sendTo(from, { t: 'full' }); N.kick(from); return; }
      const p = { id: from, name: cleanName(m.name), color: clampInt(m.color, PLAYER_COLORS.length - 1), icon: clampInt(m.icon, FACE_COUNT - 1) };
      mp.players.push(p);
      toast(p.name + ' ist beigetreten!');
      A.sfx('coin');
      broadcastRoom();
      N.sendTo(from, { t: 'results', race: mp.raceId, list: mp.results, end: false });
      renderLobby();
    } else if (m.t === 's') {
      if (!mp.players.some((p) => p.id === from)) return;
      const st = readState(m);
      if (!st || st.race !== mp.raceId) return;
      // an die anderen weitergeben (nur die geprüften Felder)
      N.send({ t: 's', id: from, race: st.race, x: st.x, y: st.y, r: st.r, m: st.m, g: st.g, d: st.d, w: st.w, z: st.z, k: st.k, v: st.v === null ? undefined : st.v }, from);
      storeRemote(from, st);
      if (mp.inf && st.d) recordDistance(from, st.x, st.race);      // falls die Nachricht „fin“ verloren ging
    } else if (m.t === 'fin') {
      if (mp.inf) recordDistance(from, num(m.d, 0, 1e6), num(m.race, 0, 1e9));
      else recordFinish(from, num(m.ms, 0, 36e5), num(m.race, 0, 1e9));
    }
  }

  function guestMessage(m) {
    if (m.t === 'full') {
      leaveRoom();
      openMp();
      mpStatus('Der Raum ist voll (max. ' + MAX_PLAYERS + ' Spieler).', true);
    } else if (m.t === 'room') {
      if (!Array.isArray(m.players)) return;
      mp.players = m.players.slice(0, MAX_PLAYERS)
        .filter((p) => p && typeof p.id === 'string')
        .map((p) => ({ id: p.id.slice(0, 80), name: cleanName(p.name), color: clampInt(p.color, PLAYER_COLORS.length - 1), icon: clampInt(p.icon, FACE_COUNT - 1) }));
      const lv = readLevel(m);
      mp.tooOld = lv === null;
      if (lv !== null) mp.level = lv;
      mp.mode = m.mode === 'end' ? 'end' : 'go';
      renderLobby();
    } else if (m.t === 'start') {
      const lv = readLevel(m);
      if (lv === null) { mp.tooOld = true; renderLobby(); toast(OLD_VERSION); return; }
      beginRace(lv, m.mode, clampInt(m.race, 1e9), { seed: clampInt(m.seed, 4294967295), v: Math.max(1, clampInt(m.v, INF.VERSION)) });
    } else if (m.t === 's') {
      if (typeof m.id !== 'string' || m.id === mp.me) return;
      const st = readState(m);
      if (st && st.race === mp.raceId) storeRemote(m.id, st);
    } else if (m.t === 'results') {
      if (!Array.isArray(m.list)) return;
      const list = m.list.slice(0, MAX_PLAYERS).filter((r) => r && typeof r.id === 'string')
        .map((r) => (r.d !== undefined ? { id: r.id.slice(0, 80), name: cleanName(r.name), d: clampInt(r.d, 1e6) }
          : { id: r.id.slice(0, 80), name: cleanName(r.name), ms: num(r.ms, 0, 36e5) || 0 }));
      handleResults(list, m.end === true, clampInt(m.race, 1e9));
    }
  }

  // ----- Rennen ------------------------------------------------------------
  function hostStartRace() {
    if (!mp.host) return;
    mp.raceId++;
    mp.results = [];
    const inf = { seed: localSeed(), v: INF.VERSION };
    const msg = { t: 'start', level: Math.max(0, mp.level), lid: levelId(mp.level), mode: mp.mode, race: mp.raceId };
    if (mp.level < 0) Object.assign(msg, inf);
    N.send(msg);
    beginRace(mp.level, mp.mode, mp.raceId, inf);
  }
  function beginRace(level, mode, raceId, inf) {
    leaveScreens();      // Editor, Infinity-Ergebnis und andere Fenster würden das Rennen verdecken
    // raceMode gilt für dieses Rennen, auch wenn der Host in der Lobby schon das nächste einstellt
    Object.assign(mp, { racing: true, raceId, level, mode: mode === 'end' ? 'end' : 'go', raceMode: mode === 'end' ? 'end' : 'go', finishedMs: null, results: [], remote: {},
      told: {}, decided: false, wonRace: false, placed: 0, waitPlace: false,
      // Die Uhr läuft für alle ab demselben Moment, auch wenn jemand im Countdown pausiert
      raceStart: performance.now() + COUNTDOWN * 1000,
      inf: level < 0, out: false, racers: mp.players.map((p) => p.id) });
    show('mp', false); show('finishBar', false);
    stats.races++; writeStats();
    if (level < 0) startInfinity({ mode: 'mp', seed: inf.seed, v: inf.v });
    else startLevel(level, false, true);
  }
  // ----- Infinity-Rennen: gleiche Strecke, ein Leben, wer kommt am weitesten? -----
  /** Eigener Lauf zu Ende (gestorben oder aufgegeben). */
  function mpOut(dist) {
    if (!mp.racing || mp.out) return;
    mp.out = true;
    if (mp.host) recordDistance(mp.me, dist, mp.raceId);
    else sendFin({ t: 'fin', d: dist, race: mp.raceId }, 0);
  }
  /** Gast: Ergebnis an den Host; solange er es nicht bestätigt (Netz hakt), nochmal schicken. */
  function sendFin(msg, tries) {
    N.send(msg);
    if (tries < 8) setTimeout(() => { if (mp.inRoom && mp.raceId === msg.race && !mp.decided && !mp.results.some((r) => r.id === mp.me)) sendFin(msg, tries + 1); }, 2500);
  }
  /** Host: Distanz eintragen; sind alle raus, ist das Rennen zu Ende. */
  function recordDistance(id, d, raceId) {
    if (!mp.host || !mp.inf || raceId !== mp.raceId || d === null) return;
    const p = mp.players.find((q) => q.id === id);
    if (!p || mp.results.some((r) => r.id === id)) return;
    d = Math.floor(d);
    // nicht weiter, als der Host den Spieler gesehen hat (Nachrichten von aussen!)
    const seen = mp.remote[id];
    if (id !== mp.me && seen && d > seen.x + 60) d = Math.floor(seen.x);
    mp.results.push({ id, name: p.name, d });
    mp.results.sort((a, b) => b.d - a.d);
    sendDistances();
  }
  function sendDistances() {
    // fertig, wenn alle raus sind; wer nie etwas geschickt hat (ältere Spielversion), läuft gar nicht mit
    const end = mp.racers.filter((id) => mp.players.some((p) => p.id === id)).every((id) => mp.results.some((r) => r.id === id) || (id !== mp.me && !mp.remote[id]));
    N.send({ t: 'results', race: mp.raceId, list: mp.results, end });
    handleResults(mp.results, end, mp.raceId);
  }
  /** Nach dem eigenen Aus: dem weitesten Mitspieler zuschauen, der noch läuft (sonst null). */
  function watching() {
    if (!game.race || !game.infinite || !game.state || !game.state.dead || game.deathTimer > 0) return null;
    let best = null;
    mp.players.forEach((p) => {
      const r = mp.remote[p.id];
      if (p.id !== mp.me && r && !r.d && performance.now() - r.t < 3000 && (!best || r.x > best.r.x)) best = { p, r };
    });
    return best;
  }
  function mpSendState(now) {
    if (!mp.racing || !game.state || now - mp.lastSend < 66) return;
    mp.lastSend = now;
    const s = game.state;
    const msg = {
      t: 's', race: mp.raceId, x: Math.round(s.x * 100) / 100, y: Math.round(s.y * 100) / 100,
      r: Math.round(game.rot * 100) / 100, m: Math.max(0, E.MODES.indexOf(s.mode)), g: s.gs, d: s.dead ? 1 : 0, w: s.won ? 1 : 0,
      z: s.size, k: s.speed, v: s.twin ? Math.round(s.twin.y * 100) / 100 : undefined,
    };
    if (mp.host) msg.id = mp.me;
    N.send(msg);
  }
  /** Eigener Zieleinlauf. */
  function mpFinished() {
    if (mp.finishedMs !== null || !mp.racing) return;
    mp.finishedMs = Math.max(0, Math.round(performance.now() - mp.raceStart));
    if (mp.host) recordFinish(mp.me, mp.finishedMs, mp.raceId);
    else sendFin({ t: 'fin', ms: mp.finishedMs, race: mp.raceId }, 0);
  }
  /** Host: Zeit eintragen und an alle schicken. */
  function recordFinish(id, ms, raceId) {
    if (!mp.host || raceId !== mp.raceId || ms === null) return;
    if (mp.results.some((r) => r.id === id)) return;
    const p = mp.players.find((q) => q.id === id);
    if (!p) return;
    const end = mp.raceMode === 'end';
    if (end && mp.results.length) return;      // schon entschieden: der Erste hat gewonnen
    mp.results.push({ id, name: p.name, ms });
    mp.results.sort((a, b) => a.ms - b.ms);
    N.send({ t: 'results', race: mp.raceId, list: mp.results, end });
    handleResults(mp.results, end, mp.raceId);
  }
  /** Gewonnenes Rennen zählen, höchstens einmal pro Rennen. */
  function countWin() {
    if (mp.wonRace) return;
    mp.wonRace = true;
    stats.raceWins++; writeStats(); checkAch();
  }
  function handleResults(list, end, raceId) {
    if (list.length && list[0].d !== undefined) { handleDistances(list, end, raceId); return; }
    mp.results = list;
    renderResults();
    if (raceId !== mp.raceId || mp.decided) return;
    ownPlace(list);              // zählt auch, wenn man schon wieder in der Lobby ist
    if (!mp.racing) return;
    list.forEach((r, i) => {
      if (mp.told[r.id]) return;
      mp.told[r.id] = true;
      if (r.id !== mp.me) toast(r.name + ' ist im Ziel! (Platz ' + (i + 1) + ')');
    });
    if (end && list.length) {
      mp.decided = true;
      toast(list[0].name + (list[0].id === mp.me ? ' – du hast gewonnen!' : ' hat gewonnen!'));
      setTimeout(() => { if (mp.racing && mp.raceId === raceId) toLobby(); }, 1600);
    }
  }
  /** Eigener Platz, sobald das Ergebnis da ist (bei langsamem Netz erst nach der Feier). Erster = Sieg. */
  function ownPlace(list) {
    if (mp.placed || mp.finishedMs === null) return;
    mp.placed = list.findIndex((r) => r.id === mp.me) + 1;
    if (!mp.placed) return;
    if (mp.placed === 1 && mp.racers.length > 1) countWin();
    if (mp.waitPlace) toast(placeText());
  }
  const placeText = () => 'Platz ' + mp.placed + '! (' + (mp.finishedMs / 1000).toFixed(1) + ' s)';
  function handleDistances(list, end, raceId) {
    mp.results = list;
    renderResults();
    if (raceId !== mp.raceId || mp.decided) return;
    if (mp.racing) list.forEach((r) => {
      if (mp.told[r.id]) return;
      mp.told[r.id] = true;
      if (r.id !== mp.me && !end) toast(r.name + ' ist raus: ' + r.d + ' m');
    });
    if (!end) return;
    mp.decided = true;
    // gleich weit = unentschieden; das zählt nur als Sieg, wenn man damit jemanden geschlagen hat
    const best = list[0].d, first = list.filter((r) => r.d === best), won = first.some((r) => r.id === mp.me);
    if (won && mp.racers.length > 1 && (first.length === 1 || list.length > first.length)) countWin();
    toast(first.length > 1 ? 'Unentschieden mit ' + best + ' m: ' + first.map((r) => r.name).join(' und ')
      : won ? 'Du hast gewonnen! ' + best + ' m' : list[0].name + ' gewinnt mit ' + best + ' m');
    if (!mp.racing) return;
    setTimeout(() => { if (mp.racing && mp.raceId === raceId) toLobby(); }, 2600);
  }
  /** Nach dem eigenen Zieleinlauf (Modus "Alle spielen weiter"). */
  function mpAfterFinish() {
    if (!mp.racing) return;
    if (mp.raceMode === 'end') {
      // Ergebnis noch unterwegs (langsames Netz): kurz warten, sonst zählt ein Sieg nicht
      const id = mp.raceId;
      if (mp.decided) toLobby(); else setTimeout(() => { if (mp.racing && mp.raceId === id) toLobby(); }, 6000);
      return;
    }
    mp.waitPlace = !mp.placed;
    toast(mp.placed ? placeText() : 'Im Ziel!');
    show('mpAgain', true);
    show('finishBar', true);
  }
  function toLobby() {
    // Infinity-Rennen verlassen, bevor man raus ist: bis hierher zählt es
    if (mp.racing && mp.inf && game.state && !mp.out) mpOut(Math.floor(game.state.x));
    mp.racing = false;
    game.race = false;
    show('finishBar', false);
    goMenu();
    openMp();
  }

  // ----- Knöpfe ------------------------------------------------------------
  $('mpBtn').onclick = () => { A.sfx('click'); openMp(); };
  $('mpBack').onclick = () => {
    // läuft noch ein Verbindungsaufbau, wird er abgebrochen (sonst ginge der Raum später unbemerkt auf)
    if (mp.busy) { N.leave(); setBusy(false); mpStatus(''); }
    show('mp', false);
  };
  $('mpCreate').onclick = mpCreate;
  $('mpJoin').onclick = () => mpJoinCode($('mpCode').value);
  $('mpCode').addEventListener('input', () => { $('mpCode').value = N.cleanCode($('mpCode').value); });
  // Wer seinen Namen selbst eintippt, behält ihn (sonst kommt er von Toki)
  $('mpName').addEventListener('input', () => { save.nameTyped = true; writeSave(); });

  // ----- Toki-Anbindung -----------------------------------------------------
  (function tokiHooks() {
    const t = window.toki;
    if (!t) return;
    // Toki-Name automatisch übernehmen, solange man keinen eigenen eingetippt hat
    try {
      if (typeof t.onName === 'function') {
        t.onName((name) => {
          if (save.nameTyped) return;
          const n = cleanName(name);
          save.name = n;
          writeSave();
          $('mpName').value = n;
          tellProfile();
        });
      }
    } catch (e) { /* egal */ }
    // "Freunde einladen" in Toki, bevor ein Raum offen ist: gleich einen Raum öffnen
    try {
      if (typeof t.onHost === 'function') {
        t.onHost(() => {
          if (mp.inRoom) { if (game.scene !== 'play') openMp(); return; }
          if (game.scene !== 'menu') goMenu();
          openMp();
          mpCreate();
        });
      }
    } catch (e) { /* egal */ }
  })();
  $('mpLeave').onclick = () => { leaveRoom(); show('mp', true); };
  $('mpStart2').onclick = hostStartRace;
  $('mpCopy').onclick = () => {
    const text = mp.code || '';
    const done = () => toast('Code ' + text + ' kopiert');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => toast('Code: ' + text));
    else toast('Code: ' + text);
  };
  function pickLevel(i) { if (!mp.host) return; const n = window.LEVELS.length + 1; mp.level = ((i + 1) % n + n) % n - 1; broadcastRoom(); renderLobby(); }
  $('mpLvlPrev').onclick = () => pickLevel(mp.level - 1);
  $('mpLvlNext').onclick = () => pickLevel(mp.level + 1);
  // auf den Namen tippen: zur nächsten Welt springen
  $('mpLevel').onclick = () => {
    if (!mp.host) return;
    const w = mp.level < 0 ? 0 : window.LEVELS[mp.level].world;
    pickLevel(window.LEVELS.findIndex((d) => d.world === w + 1));
  };
  $('mpModeGo').onclick = () => { if (!mp.host) return; mp.mode = 'go'; broadcastRoom(); renderLobby(); };
  $('mpModeEnd').onclick = () => { if (!mp.host) return; mp.mode = 'end'; broadcastRoom(); renderLobby(); };
  $('mpAgain').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    show('finishBar', false);
    startLevel(game.levelIndex, false, true, true);   // gleiches Rennen (nicht die neue Auswahl des Hosts), ohne Countdown
  });
  $('mpToLobby').addEventListener('pointerdown', (e) => { e.stopPropagation(); toLobby(); });

  // Einladungslink: ?room=CODE oder #room=CODE öffnet direkt den Raum
  (function autoJoin() {
    let code = null;
    try {
      code = new URLSearchParams(location.search).get('room') ||
        new URLSearchParams(location.hash.replace(/^#/, '')).get('room');
    } catch (e) { code = null; }
    if (code) setTimeout(() => { openMp(); mpJoinCode(code); }, 300);
  })();

  // ----- Zeichnen ----------------------------------------------------------
  function drawGhosts() {
    if (!game.race) return;
    const now = performance.now();
    mp.players.forEach((p) => {
      if (p.id === mp.me) return;
      const r = mp.remote[p.id];
      if (!r || now - r.t > 3000) return;
      const age = Math.min(0.25, (now - r.t) / 1000);
      const tx = r.x + (r.d || r.w ? 0 : C.SPEED * (r.k || 1) * age);   // kurz vorausrechnen, damit es flüssig aussieht
      if (r.sx === undefined || Math.abs(tx - r.sx) > 3) { r.sx = tx; r.sy = r.y; }   // Neustart: springen statt gleiten
      r.sx += (tx - r.sx) * 0.35;
      r.sy += (r.y - r.sy) * 0.35;
      if (r.d) return;
      const cols = PLAYER_COLORS[p.color];
      ctx.save();
      ctx.globalAlpha = game.infinite && game.state.dead ? 0.95 : 0.5;
      drawAvatar(r.sx, r.sy, r.r, E.MODES[r.m] || 'cube', r.g, cols, false, r.z, p.icon);
      if (r.v !== null) drawAvatar(r.sx, r.v, -r.r, E.MODES[r.m] || 'cube', -r.g, [cols[1], cols[0]], false, r.z, p.icon);
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = 0.95;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      outlinedText(p.name, wx(r.sx + 0.5), wy(r.sy + (r.g === -1 ? -0.5 : 1.55)), 15, cols[0], 4);
      ctx.restore();
    });
  }
  function drawCountdown() {
    if (!game.race) return;
    let text = null, k = 0;
    if (game.countdown > 0) { text = String(Math.ceil(game.countdown)); k = game.countdown % 1; }
    else if (game.goFlash > 0) { text = 'LOS!'; k = game.goFlash / 0.8; }
    if (!text) return;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = Math.min(1, 0.4 + k);
    const size = 110 + (1 - k) * 0 + k * 30;
    outlinedText(text, viewW / 2, viewH / 2 - 30, size, '#ffe066', 12);
    ctx.restore();
  }

  // ---------------------------------------------------------------------
  // Spielablauf
  // ---------------------------------------------------------------------
  function startLevel(index, practice, race, noCountdown, mod) {
    bankRun();
    A.unlock();
    A.stopMusic();
    game.race = !!race;
    game.auto = null;
    game.countdown = race && !noCountdown ? COUNTDOWN : 0;
    game.custom = null;
    game.infinite = null;
    game.mod = mod || null;
    if (game.levelIndex !== index) game.helper = null;
    game.levelIndex = index;
    game.level = E.parseLevel(window.LEVELS[index]);
    if (!race && !mod && more.last !== window.LEVELS[index].id) { more.last = window.LEVELS[index].id; writeMore(); }
    startPrepared(practice);
  }

  /**
   * Eigenes Level spielen (Editor-Test oder Online-Level).
   * opts: { startX, onExit(result), label, practice, mod } – result = { won, replay, fromStart }
   */
  function startCustom(def, opts) {
    bankRun();
    A.unlock();
    A.stopMusic();
    game.race = false;
    game.auto = null;
    game.countdown = 0;
    game.custom = Object.assign({ startX: 0 }, opts || {});
    game.infinite = null;
    game.mod = (opts && opts.mod) || null;
    game.helper = null;
    game.levelIndex = -1;
    game.level = (opts && opts.level) || E.parseLevel(def);
    startPrepared(!!(opts && opts.practice));
  }
  function leaveCustom(result) {
    bankRun();
    const c = game.custom;
    game.custom = null;
    game.mod = null;
    A.stopMusic(true);
    show('hud', false); show('practiceBar', false); show('watchBar', false); show('pause', false); show('win', false);
    game.paused = false;
    if (c && c.onExit) c.onExit(result || { won: false });
    else goMenu();
  }

  function startPrepared(practice) {
    TIP = window.NeonTipps || null;
    if (!game.level.deco) game.level.deco = buildDeco(game.level);
    if (!game.level.windAt) game.level.windAt = new Set(game.level.objects.filter((o) => o.type === 'windUp').map((o) => o.x + ',' + o.y));
    setTheme(game.level.def);
    game.practice = practice;
    game.checkpoints = [];
    game.attempts = 0;
    game.jumps = 0;
    game.scene = 'play';
    game.paused = false;
    keysDown.clear(); pointers.clear(); setHeld();
    show('menu', false); show('win', false); show('pause', false);
    show('hud', true); show('practiceBar', practice && !(game.mod && game.mod.noBar)); show('watchBar', !!(game.mod && game.mod.watch));
    show('cpWay', game.levelIndex >= 0);
    particles.length = 0;
    game.slowed = false;
    game.takt = game.level.def.takt && !game.mod ? window.NeonTakt.create(game.level) : null;
    updateRate();
    A.setRate(rateNow());
    restartAttempt();
  }

  // ---------------------------------------------------------------------
  // Infinity-Modus: endlose, zufällige Strecke (js/infinite.js)
  // ---------------------------------------------------------------------
  const INF = window.NeonInfinite;
  const RUSH = window.NeonRush;        // Boss-Rush (js/rush.js): läuft wie Infinity, zählt aber besiegte Bosse
  const INF_NAMES = { inf: 'Infinity', tag: 'Tages-Strecke', mp: 'Infinity-Rennen', rush: 'Boss-Rush' };
  const RUSH_MUSIC = { bpm: 162, root: 40, scale: [0, 2, 3, 5, 7, 8, 11], prog: [0, 5, 3, 4], lead: [0, 2, 3, 5, 7, 5, 3, 2] };
  const bossText = (n) => n + (n === 1 ? ' Boss' : ' Bosse');
  const INF_MUSIC = { bpm: 150, root: 43, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 3, 4], lead: [0, 2, 4, 6, 5, 4, 2, 1] };
  const TICKET_AGE = 90 * 60 * 1000;   // der Server nimmt Läufe bis 2 Stunden nach dem Start an
  let infTicket = null;   // vom Server vergebener Lauf { run, seed, v, at }, im Voraus geholt
  let infAsking = false;
  function cleanInf(list) { return E.cleanExtras(list || [], 1e9).concat([]); }
  /** Beim Öffnen des Menüs schon einen Lauf beim Server holen (weckt ihn auch auf). */
  function prefetchInfinity() {
    if (infAsking || (infTicket && Date.now() - infTicket.at < TICKET_AGE)) return;
    if (!window.NeonCommunity || !NeonCommunity.infinityStart) return;
    infAsking = true;
    const asked = Date.now();
    NeonCommunity.infinityStart(INF.VERSION).then((t) => {
      infAsking = false;
      if (!t || typeof t.run !== 'string' || !Number.isInteger(t.seed)) return;
      if (Date.now() - asked < 10000) serverClock(t.now);     // dauerte die Antwort lange (Gerät schlief), stimmt die Zeit nicht
      infTicket = { run: t.run, seed: t.seed >>> 0, v: clampInt(t.v, INF.VERSION) || 1, at: Date.now() };
      restoreRuns(t);
    }).catch(() => { infAsking = false; });
  }
  function localSeed() {
    const b = new Uint32Array(1);
    (window.crypto || window.msCrypto).getRandomValues(b);
    return b[0] >>> 0;
  }
  /** Schläft der Server noch: Lauf selbst ausstellen, der Server rechnet den Seed später nach. */
  function ownTicket() {
    const b = new Uint32Array(2);
    (window.crypto || window.msCrypto).getRandomValues(b);
    const run = 'o' + INF.VERSION + '.' + Math.floor(nowMs() / 1000).toString(36) + '.' + (b[0].toString(36) + b[1].toString(36) + '00000000').slice(0, 12);
    const seed = window.NeonCommunity ? INF.seedFor(NeonCommunity.playerKey() + ':' + run) : b[0] >>> 0;
    return { run: window.NeonCommunity && NeonCommunity.apiBase() ? run : null, seed, v: INF.VERSION, at: Date.now() };
  }

  /** Tages-Strecke: der Seed steht im Datum, darum braucht es keinen Lauf vom Server. */
  function tagTicket() {
    const day = utcDay(), b = new Uint32Array(2);
    (window.crypto || window.msCrypto).getRandomValues(b);
    const run = 't' + INF.VERSION + '.' + day + '.' + Math.floor(nowMs() / 1000).toString(36) + '.' + (b[0].toString(36) + b[1].toString(36) + '00000000').slice(0, 12);
    return { run: window.NeonCommunity && NeonCommunity.apiBase() ? run : null, seed: INF.daySeed(day), v: INF.VERSION, day };
  }

  // ----- Beste Läufe merken und nachreichen ---------------------------------
  // Ohne Datenbank vergisst der Server beim Einschlafen die Rangliste. Darum merkt sich das
  // Spiel den besten Lauf (insgesamt und heute) samt Eingaben und schickt ihn nochmal, wenn
  // der Server ihn nicht kennt. Der Server spielt ihn wie jeden anderen Lauf nach.
  const RUN_KEY = 'neonhop.inf.v1';
  function readRuns() {
    const raw = readJson(RUN_KEY) || {}, out = {};
    ['all', 'day', 'tag'].forEach((k) => {
      const r = raw[k];
      if (r && typeof r.run === 'string' && typeof r.t === 'string' && r.t.length < 60000 && r.d > 0) {
        out[k] = { run: r.run.slice(0, 120), h0: r.h0 === true, t: r.t, d: clampInt(r.d, 1e7), date: String(r.date || '').slice(0, 10) };
      }
    });
    return out;
  }
  function writeRuns(runs) { try { localStorage.setItem(RUN_KEY, JSON.stringify(runs)); } catch (e) { /* egal */ } }
  /** Schritte als Abstände zur Basis 36 speichern (viel kürzer). */
  function packSteps(t) { let last = 0; return t.map((n) => { const d = n - last; last = n; return d.toString(36); }).join(','); }
  function unpackSteps(str) { let n = 0; return str ? str.split(',').map((x) => (n += parseInt(x, 36) || 0)) : []; }
  function rememberRun(run, rep, dist) {
    if (!/^[iot]\d/.test(run)) return;   // Lauf-ID eines älteren Servers: lässt sich nicht nachreichen
    const t = packSteps(rep.t);
    if (t.length >= 60000) return;
    // Tages-Strecke: es zählt der Tag der Strecke, auch wenn der Lauf erst nach Mitternacht endet
    const runs = readRuns(), one = { run, h0: rep.h0, t, d: dist, date: run[0] === 't' ? run.split('.')[1] : utcDay() };
    let changed = false;
    if (run[0] === 't') {
      const sameCourse = runs.tag && runs.tag.date === one.date && runs.tag.run.split('.')[0] === run.split('.')[0];
      if (sameCourse && dist <= runs.tag.d) return;
      runs.tag = one; writeRuns(runs);
      return;
    }
    if (!runs.all || dist > runs.all.d) { runs.all = one; changed = true; }
    if (!runs.day || runs.day.date !== one.date || dist > runs.day.d) { runs.day = one; changed = true; }
    if (changed) writeRuns(runs);
  }
  let restoring = false;
  async function restoreRuns(known) {
    if (restoring || typeof known.bestDay !== 'number') return;   // älterer Server kann das nicht
    const runs = readRuns(), todo = [];
    if (runs.all && runs.all.d > known.best) todo.push('all');
    if (runs.day && runs.day.date === utcDay() && runs.day.d > known.bestDay && !(todo.length && runs.all.run === runs.day.run)) todo.push('day');
    if (runs.tag && typeof known.bestTag === 'number' && runs.tag.date === utcDay() && runs.tag.run.indexOf('t' + INF.VERSION + '.') === 0 && runs.tag.d > known.bestTag) todo.push('tag');
    if (!todo.length) return;
    restoring = true;
    for (const k of todo) {
      const r = runs[k];
      try { await NeonCommunity.infinitySubmit(r.run, { h0: r.h0, t: unpackSteps(r.t) }, true); } catch (e) {
        if (e.status !== 409) break;       // Server gerade nicht erreichbar: beim nächsten Mal
        const p = r.run.split('.'), at = parseInt(r.run[0] === 't' ? p[2] : p[1], 36) * 1000;
        if (r.run[0] !== 'i' && at > nowMs()) continue;   // Uhr ging vor: später nochmal versuchen
        const now = readRuns();            // endgültig abgelehnt: vergessen
        if (now[k] && now[k].run === r.run) { delete now[k]; writeRuns(now); }
      }
    }
    restoring = false;
  }
  /**
   * Endlose Strecke starten. mode: 'inf' (Rangliste, immer neu), 'tag' (Tages-Strecke, für alle
   * gleich) oder 'mp' (Mehrspieler: seed und v kommen vom Host, ein Leben).
   */
  function startInfinity(opts) {
    const mode = (opts && opts.mode) || 'inf';
    bankRun();
    A.unlock();
    A.stopMusic();
    let ticket;
    if (mode === 'tag') ticket = tagTicket();
    else if (mode === 'mp') ticket = { run: null, seed: opts.seed >>> 0, v: opts.v };
    else if (mode === 'rush') ticket = { run: null, seed: localSeed(), v: 1 };
    else {
      ticket = infTicket && Date.now() - infTicket.at < TICKET_AGE ? infTicket : ownTicket();
      infTicket = null;
    }
    const seed = ticket.seed;
    game.race = mode === 'mp';
    game.auto = null;
    game.countdown = mode === 'mp' ? COUNTDOWN : 0;
    game.mod = null; game.helper = null;
    game.custom = null;
    game.levelIndex = -1;
    const def = {
      id: 'infinity', name: INF_NAMES[mode], difficulty: 3, endless: true,
      colors: window.LEVELS[seed % window.LEVELS.length].colors, music: mode === 'tag' ? window.LEVELS[seed % window.LEVELS.length].music : mode === 'rush' ? RUSH_MUSIC : INF_MUSIC, extras: [],
      look: { bg: 1, ground: 2, area: 1, particles: 1 },
    };
    const level = E.endlessLevel(def);
    const gen = mode === 'rush' ? RUSH.create(seed) : INF.create(seed, ticket.v);
    INF.fill(gen, level, INF.AHEAD + 40, def.extras);
    game.level = level;
    game.infinite = { mode, day: ticket.day, v: ticket.v, seed, run: ticket.run, gen, shown: false, result: null, bosses: 0 };
    show('infResult', false);
    startPrepared(false);
    if (mode !== 'mp') prefetchInfinity();   // gleich den nächsten Lauf vorbereiten
  }
  /** Strecke vor der Spielfigur verlängern, neue Effekte hinten anhängen. */
  function growInfinity(x) {
    const fresh = [];
    const from = game.level.objects.length;
    INF.fill(game.infinite.gen, game.level, x + INF.AHEAD + 40, fresh);
    cleanInf(fresh).forEach((e) => fx.list.push(e));
    grown(from, x);
  }
  /** Die endlose Strecke ist ab Objekt `from` gewachsen: Zeichnung nachführen (nur die neuen Stücke). */
  function grown(from, x) {
    game.level.objects.slice(from).forEach((o) => { if (o.type === 'windUp') game.level.windAt.add(o.x + ',' + o.y); });
    game.level.deco = game.level.deco.filter((d) => d.x > x - 40).concat(buildDeco(game.level, from));
  }
  function infinityDeath(until, keep) {
    const inf = game.infinite;
    const dist = until === undefined ? Math.floor(game.state.x) : until;
    // schon einmal gezählt (Seite war im Hintergrund, dann ging es weiter)? Dann nur den Rest dazuzählen
    const before = inf.banked || 0, first = !inf.banked;
    inf.banked = Math.max(before, dist);
    inf.distance = dist;
    if (first) stats.runs++;
    stats.meters += Math.max(0, dist - before);
    bump('meters', Math.max(0, dist - before));
    if (inf.mode === 'mp') { writeStats(); mpOut(dist); return; }
    if (inf.mode === 'tag') {
      // Serie: jeden Tag mindestens ein Lauf
      if (stats.tag.date !== inf.day || stats.tag.v !== inf.v) stats.tag = { date: inf.day, best: 0, v: inf.v };
      if (stats.streakLast !== inf.day) {
        stats.streak = stats.streakLast === utcDay(Date.parse(inf.day) - 864e5) ? stats.streak + 1 : 1;
        stats.streakLast = inf.day;
        stats.streakBest = Math.max(stats.streakBest, stats.streak);
      }
      if (first) { stats.tagRuns++; bump('tagRuns'); }
      peak('tagMax', dist);
      inf.newBest = dist > stats.tag.best;
      if (inf.newBest) stats.tag.best = dist;
    } else if (inf.mode === 'rush') {
      inf.newBest = inf.bosses > extra.rush;
      if (inf.newBest) { extra.rush = inf.bosses; writeExtra(); }
      report('rush', { bosses: inf.bosses });
      inf.by = fx.boss && !fx.boss.gone ? fx.boss.kind : 0;
    } else {
      peak('infMax', dist);
      inf.newBest = dist > save.infBest;
      if (inf.newBest) { save.infBest = dist; writeSave(); }
      report('inf', { dist });
      reportScore();   // immer den Bestwert melden: holt auch eine verpasste Meldung nach
    }
    writeStats();
    checkAch();
    // Lauf an die Rangliste schicken (der Server spielt ihn nach)
    const r = game.rec;
    if (inf.run && r && window.NeonCommunity && NeonCommunity.infinitySubmit) {
      const rep = { h0: r.h0, t: r.t.slice() };
      inf.rep = rep;
      rememberRun(inf.run, rep, dist);
      if (keep) return;       // abgegeben wird beim nächsten Start, falls die Seite wirklich zu ist
      inf.result = 'pending';
      inf.sentAt = Date.now();
      setTimeout(() => { if (inf.result === 'pending' && inf.shown) renderInfResult(); }, 5000);
      NeonCommunity.infinitySubmit(inf.run, rep)
        .then((res) => { inf.result = res; if (inf.shown) renderInfResult(); })
        .catch((e) => { inf.result = { error: e && e.message, status: e && e.status }; if (inf.shown) renderInfResult(); });
    }
  }
  function showInfResult() {
    A.stopMusic(true);
    show('hud', false);
    renderInfResult();
    show('infResult', true);
  }
  function renderInfResult() {
    const inf = game.infinite;
    if (!inf) return;
    const tag = inf.mode === 'tag', rush = inf.mode === 'rush';
    $('infTitle').textContent = INF_NAMES[inf.mode];
    show('infBoard', !rush);
    $('infTiles').style.gridTemplateColumns = rush ? '1fr' : '1fr 1fr';
    if (rush) {
      $('infDist').textContent = bossText(inf.bosses);
      $('infBest').textContent = inf.newBest ? 'Neuer Bestwert!' : 'Bestwert: ' + bossText(extra.rush);
      $('infBest').classList.toggle('new', !!inf.newBest);
      $('infRank').textContent = (inf.by ? 'Erwischt hat dich: ' + SC.BOSS_NAMES[inf.by] + '.' : 'Zwischen zwei Bossen erwischt.') + (inf.bosses ? ' Dafür gibt es ' + inf.bosses * CO.PAY.boss + ' Münzen im Laden.' : '');
      show('infNameEdit', false); show('infNameShow', false);
      return;
    }
    $('infDist').textContent = inf.distance + ' m';
    $('infBest').textContent = (inf.newBest ? 'Neuer Bestwert' + (tag ? ' für heute' : '') + '!' : 'Bestwert' + (tag ? ' heute' : '') + ': ' + (tag ? stats.tag.best : save.infBest) + ' m') +
      (tag && stats.streak > 1 ? ' · ' + stats.streak + ' Tage in Folge' : '');
    $('infBest').classList.toggle('new', !!inf.newBest);
    let rank = '';
    if (!inf.run) rank = 'Ohne Rangliste – dieser Lauf zählt nur für dich.';
    else if (inf.result === 'pending') rank = Date.now() - inf.sentAt < 4500 ? 'Wird in der Rangliste eingetragen …' : 'Der Server wacht gerade auf, dein Lauf wird eingetragen …';
    else if (inf.result && inf.result.error && !inf.result.status) rank = 'Keine Verbindung – dein bester Lauf wird später nachgereicht.';
    else if (inf.result && inf.result.error) rank = inf.result.error;
    else if (inf.result && tag) rank = 'Rang auf der heutigen Strecke: ' + (inf.result.rankTag || '–');
    else if (inf.result) rank = 'Rang heute: ' + (inf.result.rankDay || '–') + ' · insgesamt: ' + (inf.result.rankAll || '–');
    $('infRank').textContent = rank;
    renderInfName(inf.result && inf.result.error && inf.result.status === 400);
  }
  // ----- Name für die Rangliste direkt im Ergebnis-Fenster -------------------
  let nameOpen = false;
  function hasName() { return !!save.name && !/^Spieler( \d+)?$/.test(save.name); }
  function renderInfName(blocked) {
    const edit = nameOpen || blocked || !hasName();
    show('infNameEdit', edit);
    show('infNameShow', !edit);
    $('infNameText').textContent = 'In der Rangliste als ' + save.name;
    if (edit && document.activeElement !== $('infNameInput')) $('infNameInput').value = hasName() ? save.name : '';
  }
  function saveInfName() {
    const n = String($('infNameInput').value || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
    if (!n) { toast('Bitte gib einen Namen ein.'); return; }
    blurActive();
    const old = save.name;
    const done = () => { save.name = n; save.nameTyped = true; writeSave(); $('mpName').value = n; tellProfile(); nameOpen = false; renderInfName(false); A.sfx('coin'); };
    const inf = game.infinite;
    const retry = inf && inf.result && inf.result.status === 400;   // Name war gesperrt: Lauf nochmal abgeben
    NeonCommunity.infinityName(n).then(() => {
      done();
      toast('Du heisst jetzt ' + n + '.');
      if (retry && inf.rep) {      // genau dieser Lauf, auch wenn schon ein neuer begonnen hat
        const again = () => { if (game.infinite === inf) renderInfResult(); };
        inf.result = 'pending'; inf.sentAt = Date.now(); again();
        NeonCommunity.infinitySubmit(inf.run, inf.rep)
          .then((res) => { inf.result = res; again(); }).catch((e) => { inf.result = { error: e.message, status: e.status }; again(); });
      }
    }).catch((e) => {
      if (e.status === 400) { save.name = old; toast(e.message); } else done();   // Server nicht da: Name gilt ab dem nächsten Lauf
    });
  }
  $('infNameSave').onclick = saveInfName;
  $('infNameChange').onclick = () => { nameOpen = true; renderInfName(false); $('infNameInput').value = save.name; };
  $('infNameInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') saveInfName(); });
  $('infBtn').onclick = () => { A.sfx('click'); startInfinity(); };
  $('dayBtn').onclick = () => { A.sfx('click'); startInfinity({ mode: 'tag' }); };
  $('rushBtn').onclick = () => { A.sfx('click'); startInfinity({ mode: 'rush' }); };
  $('infAgain').onclick = () => { A.sfx('click'); startInfinity({ mode: game.infinite ? game.infinite.mode : 'inf' }); };
  $('infMenu').onclick = () => { A.sfx('click'); goMenu(); };

  function restartLevel() {
    bankRun();
    if (game.infinite) { if (!game.race) startInfinity({ mode: game.infinite.mode }); return; }
    if (game.mod && game.mod.restart) { game.mod.restart(); return; }
    game.checkpoints = [];
    game.slowed = false;
    restartAttempt();
  }

  function restartAttempt() {
    if (!game.auto) syncInput();
    game.attempts++;
    if (!game.practice && !game.infinite && !(game.mod && game.mod.noLevel)) {
      const sv = levelSave(game.level.def.id);
      sv.attempts = (sv.attempts || 0) + 1;
      writeSave();
    }
    const cp = game.practice && game.checkpoints.length ? game.checkpoints[game.checkpoints.length - 1] : null;
    if (cp) {
      game.state = E.cloneState(cp.state);
      game.rot = cp.rot; game.rot2 = cp.rot2;
    } else {
      game.state = E.createState();
      game.rot = 0; game.rot2 = 0;
      game.jumps = game.practice ? game.jumps : 0;
      game.attemptStartX = 0;
      game.state.coins = new Set();
      if (game.custom && game.custom.startX > 0) { game.state.x = game.custom.startX; game.attemptStartX = game.custom.startX; const q = waters(game.level).find((v) => v.x0 <= game.state.x && game.state.x < v.x1); if (q) game.state.wl = q.h; }
    }
    if (!game.auto) {      // gehaltene Taste nicht als neuen Klick zählen (für beide Figuren)
      game.state.prevHeld = held;
      if (game.state.twin) game.state.twin.prevHeld = held;
    }
    game.cpWait = null;
    game.ghost = cp ? null : ghostRun();
    fxReset(game.state.x);
    // Aufnahme des Laufs (nur von Anfang an, normaler Modus): in welchem Schritt wechselt die Taste?
    game.rec = !game.practice && !cp && !(game.custom && game.custom.startX > 0)
      ? { h0: held, last: held, steps: 0, t: [] } : null;
    game.deathTimer = 0;
    game.lastAutoCp = game.state.time;
    game.trail = [];
    game.trail2 = [];
    game.wasGround = true;
    if (game.mod && game.mod.start) game.mod.start(game.state);
    if (TIP) TIP.start(game.state);
    if (game.takt) game.takt.reset(game.state.time, game.auto ? game.auto.h0 : held);
    // Im Übungsmodus läuft die Musik beim Sterben einfach weiter; beim Countdown startet sie erst bei "LOS"
    if (game.countdown <= 0 && (!game.practice || !A.isPlaying())) A.playMusic(game.level.def.music, game.level.def.difficulty);
  }

  // ---------------------------------------------------------------------
  // Geist: der eigene beste Lauf läuft halb durchsichtig mit. Alle laufen gleich schnell, darum gibt es keine
  // Bestzeit: vor dem Ziel zählt, wer weiter kommt, danach, wer mit weniger Tippern durchkommt.
  // ---------------------------------------------------------------------
  const mapHashes = new WeakMap();
  function mapHash(def) {
    if (mapHashes.has(def)) return mapHashes.get(def);
    let h = 0x811c9dc5;
    def.map.forEach((rows) => { const str = rows.join('/') + '|'; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } });
    mapHashes.set(def, h);
    return h;
  }
  /** Gibt es in diesem Lauf einen Geist? Level, Online-Level und Tages-Strecke, nicht in Rennen und Übung. */
  function canGhost() {
    if (game.practice || game.race || game.auto || !game.level || game.mod) return false;
    if (game.infinite) return game.infinite.mode === 'tag';
    return game.levelIndex >= 0 || (/^online:/.test(game.level.def.id) && !(game.custom && game.custom.startX > 0));
  }
  function ghostRun() {
    const fr = game.friend;
    if (fr && canGhost() && fr.id === game.level.def.id) { const s = E.createState(); s.prevHeld = fr.h; return { id: null, friend: fr, g: { h: fr.h, t: '', x: game.level.length, w: true, n: fr.n }, s, t: fr.t, k: 0, step: 0, held: fr.h, rot: 0, rot2: 0, out: 0 }; }
    if (extra.ghostOff || !canGhost()) return null;
    let g, id = game.level.def.id;
    if (game.infinite) {
      const r = readRuns().tag;
      if (!r || r.date !== game.infinite.day || r.run.split('.')[0] !== 't' + game.infinite.v) return null;
      g = { h: r.h0, t: r.t, x: r.d, w: false }; id = null;
    } else {
      g = ghosts[id];
      if (!g || g.m !== mapHash(game.level.def)) return null;
    }
    const s = E.createState();
    s.prevHeld = g.h;
    return { id, g, s, t: unpackSteps(g.t), k: 0, step: 0, held: g.h, rot: 0, rot2: 0, out: 0 };
  }
  function ghostStep(dt) {
    const q = game.ghost, s = q.s;
    if (s.dead || s.won) return;
    while (q.k < q.t.length && q.t[q.k] === q.step) { q.held = !q.held; q.k++; }
    q.step++;
    E.step(s, game.level, q.held, dt);
    s.events.length = 0;
    if (s.dead) {
      // nicht so weit gekommen wie aufgezeichnet (z.B. nach einer Änderung an der Physik): Geist vergessen
      if (q.id && (q.g.w || s.x < q.g.x - 1)) { if (ghosts[q.id] === q.g) { delete ghosts[q.id]; writeGhosts(); } game.ghost = null; return; }
      q.out = time;
      if (game.state.dead || s.x < 30) return;
      extra.records++;
      writeExtra();
      A.sfx('coin');
      ring(s.x + 0.5, s.y + 0.5, '#ffffff');
      toast('Weiter als dein Geist!');
      return;
    }
    q.rot = turn(s, q.rot, dt);
    if (s.twin) q.rot2 = turn(s.twin, q.rot2, dt);
  }
  /** So oft wurde in diesem Lauf getippt. */
  function tapsOf(r) { return r.h0 ? 1 + Math.floor(r.t.length / 2) : Math.ceil(r.t.length / 2); }
  /** Lauf als neuen Geist merken, wenn er besser ist. Liefert { n, old } für die Anzeige im Ziel. */
  function rememberGhost(won) {
    const r = game.rec, def = game.level.def;
    if (!r || !canGhost() || game.infinite) return null;
    const one = { h: r.h0, t: packSteps(r.t), n: tapsOf(r), x: Math.floor(game.state.x), w: won, m: mapHash(def) };
    const old = ghosts[def.id] && ghosts[def.id].m === one.m ? ghosts[def.id] : null, out = { n: one.n, old: old && old.w ? old.n : 0 };
    if ((!won && one.x < 30) || one.t.length > 9000 || (old && !betterRun(one, old))) return out;
    delete ghosts[def.id];          // hinten anfügen: die ältesten Geister von Online-Leveln fallen zuerst weg
    ghosts[def.id] = one;
    const online = Object.keys(ghosts).filter((id) => id.indexOf('online:') === 0);
    online.slice(0, Math.max(0, online.length - MAX_ONLINE_GHOSTS)).forEach((id) => { delete ghosts[id]; });
    writeGhosts();
    return out;
  }
  function drawOwnGhost() {
    const q = game.ghost;
    if (!q || game.scene !== 'play') return;
    const s = q.s, cols = PLAYER_COLORS[q.friend ? q.friend.color : save.color], look = q.friend ? q.friend.icon : myFace();
    // Marke, bis wohin der Geist kam
    if (!q.g.w && q.g.x >= 30) {
      const x = wx(q.g.x + 0.5);
      if (x > -40 && x < viewW + 40) {
        ctx.save();
        ctx.globalAlpha = 0.55; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.setLineDash([8, 9]);
        ctx.beginPath(); ctx.moveTo(x, wy(0)); ctx.lineTo(x, wy(C.ROOF)); ctx.stroke();
        ctx.globalAlpha = 0.9; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        outlinedText('Bestwert', x, wy(C.ROOF) - 12, 14, '#ffe066', 4);
        ctx.restore();
      }
    }
    if (s.won) return;
    ctx.save();
    if (s.dead) {
      const a = (time - q.out) / 1.1;
      if (a < 1) { ctx.globalAlpha = 0.8 * (1 - a); CO.spook(ctx, wx(s.x + 0.5), wy(s.y + 0.5 + a * 2.6), TS * 0.5, '#ffffff', time); }
    } else {
      ctx.globalAlpha = q.friend ? 0.62 : 0.36;
      drawAvatar(s.x, s.y, q.rot, s.mode, s.gs, cols, false, s.size, look);
      if (s.twin) drawAvatar(s.twin.x, s.twin.y, q.rot2, s.twin.mode, s.twin.gs, [cols[1], cols[0]], false, s.twin.size, look);
      if (q.friend) { ctx.globalAlpha = 0.9; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; outlinedText(q.friend.name, wx(s.x + s.size / 2), wy(s.y + s.size / 2) + (s.gs === 1 ? -1 : 1) * TS * 0.95, 13, '#ffffff', 4); }
    }
    ctx.restore();
  }

  function progress() {
    if (!game.state) return 0;
    return Math.max(0, Math.min(100, Math.floor(game.state.x / game.level.length * 100)));
  }

  function placeCheckpoint(manual) {
    if (!game.practice || game.scene !== 'play' || !game.state || game.state.dead) return;
    const cp = { state: E.cloneState(game.state), rot: game.rot, rot2: game.rot2 };
    game.lastAutoCp = game.state.time;
    // automatische zählen erst, wenn man danach noch lebt: sonst liegt einer direkt vor dem Hindernis
    if (!manual) { game.cpWait = cp; return; }
    game.cpWait = null;
    game.checkpoints.push(cp);
    A.sfx('checkpoint');
  }
  function removeCheckpoint() {
    if (!game.practice) return;
    game.cpWait = null;
    game.checkpoints.pop();
    A.sfx('click');
  }

  /** Toki-Bestenliste: zählt den besten Infinity-Lauf (in Kacheln). */
  function reportScore() {
    if (!(save.infBest > 0)) return;
    try { if (window.toki && typeof window.toki.score === 'function') window.toki.score(save.infBest); } catch (e) { /* egal */ }
  }

  /** Vibration auf dem Handy, wenn in den Einstellungen gewünscht. */
  function buzz(p) { if (more.opt.vib && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { /* nicht erlaubt */ } }
  function onDeath() {
    const s = game.state;
    A.sfx('die'); buzz(70);
    if (!game.practice) A.stopMusic(false);
    game.deathTimer = 1.0;
    game.shake = 0.35;
    explode(s);
    if (s.twin) explode(s.twin);
    if (!game.practice) stats.deaths++;
    game.flash = Math.max(game.flash, 0.3);
    game.trail.length = 0; game.trail2.length = 0;
    if (game.infinite) { infinityDeath(); return; }
    if (game.mod && game.mod.die) game.mod.die(s);
    if (TIP) TIP.death(s);
    rememberGhost(false);
    bankWalk();
    const pct = progress();
    const sv = levelSave(game.level.def.id);
    if (!forLevel()) { /* Vorspielen und Zeitlupe zählen nicht */ }
    else if (game.practice) sv.practice = Math.max(sv.practice, pct);
    else sv.best = Math.max(sv.best, pct);
    writeSave();
    writeStats();
    checkAch();
    if (game.attempts === 12 && !game.practice && !game.race && !game.mod && game.levelIndex >= 0) toast('Festgefahren? In der Pause kannst du dir das Level vorspielen lassen.');
  }

  /** Ergebnis eines geschafften eigenen Levels. */
  function customResult() {
    const r = game.rec;
    return { won: true, fromStart: !!r, replay: r ? { h0: r.h0, t: r.t.slice(), steps: r.steps } : null, coins: game.state.coins.size };
  }
  // Meldestelle für Ergebnisse aller Modi (z.B. für den Wochen-Pokal): onResult((art, daten) => …)
  const watchers = [];
  function report(kind, d) { watchers.forEach((fn) => { try { fn(kind, d); } catch (e) { console.error(e); } }); }
  function onWin() {
    const s = game.state;
    bankWalk();
    A.stopMusic(true);
    A.sfx('win');
    game.scene = 'win';
    game.winShown = false;
    const rec = game.practice ? null : rememberGhost(true);
    if (game.custom && game.custom.onWon) game.custom.onWon(customResult());     // gleich festhalten, nicht erst nach der Feier
    game.winTimer = 1.3;
    game.flash = 1;
    confetti();
    const sv = levelSave(game.level.def.id);
    if (!forLevel()) { /* Vorspielen und Zeitlupe zählen nicht */ }
    else if (game.practice) sv.practice = 100;
    else {
      sv.best = 100;
      sv.done = true;
      // Münzen-Index innerhalb des Levels speichern
      const coinIds = game.level.objects.filter((o) => o.type === 'coin').map((o) => o.id);
      s.coins.forEach((id) => {
        const idx = coinIds.indexOf(id);
        if (idx !== -1 && sv.coins.indexOf(idx) === -1) sv.coins.push(idx);
      });
    }
    writeSave();
    if (!game.practice && game.levelIndex >= 0) {
      stats.wins++;
      bump('wins'); bump('coins', s.coins.size);
      if (game.attempts === 1) stats.noDeath++;
      checkUnlocks();
    }
    writeStats();
    if (rec && rec.old && rec.n < rec.old) { extra.records++; writeExtra(); }
    $('winRec').textContent = !rec ? '' : !rec.old ? 'Dein Rekord: ' + rec.n + ' Tipper. Schaffst du es mit weniger?'
      : rec.n < rec.old ? 'Neuer Rekord: ' + rec.n + ' Tipper (vorher ' + rec.old + ')!' : rec.n + ' Tipper · dein Rekord: ' + rec.old;
    $('winRec').classList.toggle('new', !!rec && rec.old > rec.n);
    if (game.takt) {
      const q = game.takt.result(), md = window.NeonTakt.medal(q.pct), old = more.takt[game.level.def.id] || 0;
      const counts = q.full && !game.practice && scoring();
      if (counts && q.pct > old) { more.takt[game.level.def.id] = q.pct; writeMore(); }
      if (counts && forLevel()) report('takt', { id: game.level.def.id, pct: q.pct });
      $('winRec').textContent = !q.full ? 'Die Takt-Wertung gibt es nur für ganze Läufe.'
        : '♪ Takt ' + q.pct + ' %' + (md ? ' · ' + md[1] : '') + ' · ' + q.perfect + ' von ' + q.n + ' Tönen perfekt' + (counts ? (q.pct > old ? (old ? ' · neuer Rekord!' : '') : ' · Rekord ' + old + ' %') : '');
      $('winRec').classList.toggle('new', counts && q.pct > old);
    }
    if (!game.practice && forLevel() && game.levelIndex >= 0) report('level', { id: game.level.def.id, coins: s.coins.size, attempts: game.attempts });
    if (!game.practice && forLevel() && typeof myFace() === 'string' && !more.mal.win) { more.mal.win = 1; writeMore(); }
    if (!game.practice) checkAch();
    show('winSend', false);
    for (let i = 0; i < 6; i++) {
      setTimeout(() => burst(s.x - 2 + Math.random() * 4, 3 + Math.random() * 5,
        ['#ffd84a', '#5ee6ff', '#ff5ec8'], 24, 7), i * 160);
    }
    show('hud', false); show('practiceBar', false); show('watchBar', false);
    const coinIds = game.level.objects.filter((o) => o.type === 'coin').map((o) => o.id);
    $('winLevel').textContent = 'Level ' + (game.levelIndex + 1) + ' · ' + game.level.def.name;
    $('winTitle').textContent = game.practice ? 'Übung geschafft!' : 'Geschafft!';
    $('winCoins').innerHTML = coinIds.map((id) => '<span class="coin' + (s.coins.has(id) ? ' got' : '') + '"></span>').join('');
    $('winAttempts').textContent = game.attempts;
    $('winJumps').textContent = game.jumps;
    $('winTime').textContent = s.time.toFixed(1) + 's';
    $('nextLabel').textContent = game.levelIndex + 1 < window.LEVELS.length ? 'Nächstes Level' : 'Zurück zu Level 1';
    if (window.NeonFordern && game.levelIndex >= 0 && !game.practice && forLevel()) window.NeonFordern.finish(game.rec, s.coins.size, game.level.def);
  }

  /** Töne und Funken der zweiten Figur (Sterben und Ziel laufen über die erste). */
  const SPACE_EV = { star: 1, starjump: 1, key: 1, zero: 1, zeroOut: 1, bounce: 1 };
  /** Welt 12: Sterne, Schlüssel, Schwerelos-Zonen. main = zählt (erste Figur). */
  function spaceEvent(ev, b, main) {
    const x = b.x + b.size / 2, y = b.y + b.size / 2;
    if (ev === 'star') { A.sfx('star'); burst(x, y, ['#5ee6ff', '#ffffff'], 12, 5); }
    else if (ev === 'starjump') { if (main) countJump(); A.sfx('starjump'); shock(x, y, '#7af0ff', 12); for (let i = 0; i < (save.fxReduced ? 4 : 9); i++) particles.push({ star5: true, x, y, vx: (Math.random() - 0.5) * 9, vy: -b.gs * (2 + Math.random() * 6), life: 0.7, max: 0.7, size: 0.12 + Math.random() * 0.1, spin: 6, rot: i, color: i % 2 ? '#5ee6ff' : '#ffffff' }); }
    else if (ev === 'key') { A.sfx('key'); shock(x, y, '#ffd84a', 14); burst(x, y, ['#ffd84a', '#fff3b0'], 16, 6); }
    else if (ev === 'bounce') { A.sfx('bounce'); ring(x, y - b.zg * b.size / 2, '#bfe8ff'); }
    else { A.sfx(ev === 'zero' ? 'zero' : 'solo'); shock(x, y, '#bfe8ff', 14); }
  }
  function twinEvents(w) {
    for (const ev of w.events) {
      const x = w.x + w.size / 2, y = w.y + w.size / 2;
      if (SPACE_EV[ev]) { spaceEvent(ev, w, false); continue; }
      if (ev === 'orb' || ev === 'pad' || ev === 'dash') { A.sfx(ev); shock(x, y, ev === 'pad' ? '#ffd84a' : ev === 'dash' ? '#ff8a3b' : '#ffffff', 8); }
      else if (ev === 'coin') { A.sfx('coin'); burst(x, y, ['#ffd84a', '#fff3b0'], 16, 5); }
      else if (ev === 'switch') { A.sfx('switch'); ring(x, y, w.sw ? SWITCH.blockB : SWITCH.blockA); }
      else if (ev === 'portal' || ev === 'teleport') shock(x, y, fxColors().accent, 10);
      else if (ev === 'splash' || ev === 'pop' || ev === 'bubble') waterEvent(ev, w);
      else if (ev === 'flip') ring(x, y, PLAYER_COLORS[save.color][1]);
      else if (ev === 'spider') particles.push({ streak: true, x, y: Math.min(w.spiderFrom, w.y), y1: Math.max(w.spiderFrom, w.y) + w.size, life: 0.25, max: 0.25, color: PLAYER_COLORS[save.color][1] });
    }
    w.events.length = 0;
  }
  /** Drehung einer Figur je nach Modus weiterrechnen. */
  function turn(s, rot, dt) {
    const vx = C.SPEED * s.speed;
    if (s.dash > 0) return s.mode === 'cube' ? rot + s.gs * 16 * dt : rot + (0 - rot) * Math.min(1, dt * 20);
    if (s.mode === 'cube') {
      if (s.zg) return rot + s.zg * 2.6 * dt;                                       // schwerelos: langsam trudeln
      if (!s.onGround) return rot + s.gs * 7.0 * dt;
      const target = Math.round(rot / (Math.PI / 2)) * (Math.PI / 2);
      return rot + (target - rot) * Math.min(1, dt * 30);
    }
    if (s.mode === 'ball') return rot + s.gs * vx * dt * 2;                          // rollt
    if (s.mode === 'wave') return -Math.atan2(s.vy, vx);                             // zeigt genau in Flugrichtung
    if (s.mode === 'robot' || s.mode === 'spider') return rot + (0 - rot) * Math.min(1, dt * 20);   // bleibt aufrecht
    const target = -Math.atan2(s.vy, vx) * (s.mode === 'ufo' ? 0.35 : 0.9);
    return rot + (target - rot) * Math.min(1, dt * 20);
  }

  /** Funken und Staub hinter der Figur. */
  function wake(s, dt, cols) {
    if (Math.random() < dt * 40) {
      if (s.mode === 'ship' || s.mode === 'swing' || s.mode === 'ufo') {
        particles.push({ x: s.x + 0.1, y: s.y + 0.5 + (Math.random() - 0.5) * 0.3, vx: -4 - Math.random() * 3, vy: (Math.random() - 0.5) * 2,
          life: 0.4, max: 0.4, size: 0.18, color: Math.random() < 0.5 ? '#ffb03b' : cols[1], square: false });
      } else if (s.onGround) {
        const gy = s.gs === 1 ? s.y : s.y + s.size;
        particles.push({ x: s.x + 0.1, y: gy, vx: -3 - Math.random() * 2, vy: s.gs * (1 + Math.random() * 2),
          life: 0.35, max: 0.35, size: 0.12, color: cols[0], square: true });
      }
    }
  }
  /** Klang und Bild zu den Ereignissen einer Figur, die nicht über simulate() läuft (zu zweit); zählt nirgends. */
  function bodyEvents(b, cols) {
    const x = b.x + b.size / 2, y = b.y + b.size / 2;
    for (const ev of b.events) {
      if (SPACE_EV[ev]) { spaceEvent(ev, b, false); continue; }
      if (ev === 'orb' || ev === 'pad' || ev === 'dash') { A.sfx(ev); shock(x, y, ev === 'pad' ? '#ffd84a' : ev === 'dash' ? '#ff8a3b' : '#ffffff', 9); }
      else if (ev === 'coin') { A.sfx('coin'); burst(x, y, ['#ffd84a', '#fff3b0'], 16, 5); }
      else if (ev === 'portal' || ev === 'teleport' || ev === 'twin' || ev === 'solo') { A.sfx(ev === 'teleport' ? 'portal' : ev); shock(x, y, cols[0], 12); }
      else if (ev === 'splash' || ev === 'pop' || ev === 'bubble') waterEvent(ev, b);
      else if (ev === 'flip') ring(x, y, cols[0]);
      else if (ev === 'spider') { particles.push({ streak: true, x, y: Math.min(b.spiderFrom, b.y), y1: Math.max(b.spiderFrom, b.y) + b.size, life: 0.25, max: 0.25, color: cols[0] }); }
    }
    b.events.length = 0;
  }
  let TIP = null;      // Tipps beim Festhängen (js/tipps.js), beim Start unten gesetzt
  let PET = null;      // Begleiter (js/begleiter.js), beim Start unten gesetzt
  function countJump() { game.jumps++; if (!game.auto && scoring()) { stats.jumps++; bump('jumps'); } }
  function simulate(dt) {
    if (game.mod && game.mod.simulate) { game.mod.simulate(dt); return; }      // eigene Rechnung (z.B. zwei Spieler)
    const s = game.state;
    if (s.dead) {
      game.deathTimer -= dt;
      if (game.deathTimer <= 0) {
        if (game.race && game.infinite) {
          if (!game.infinite.shown) { game.infinite.shown = true; show('mpAgain', false); show('finishBar', true); }
          const w = watching();
          if (w && w.r.x > game.level.length - INF.AHEAD) growInfinity(w.r.x);
        } else if (!game.infinite) restartAttempt();
        else if (!game.infinite.shown) { game.infinite.shown = true; showInfResult(); }
      }
      return;
    }
    if (game.mod && game.mod.input && !game.auto) {
      const h = game.mod.input(s, input);
      if (h !== null) { held = h; changes.length = 0; game.mod.forced = true; }
      else if (game.mod.forced) { game.mod.forced = false; syncInput(); }
    }
    if (!game.auto && changes.length) held = changes.shift();
    if (game.auto) {
      // Vorführung einer gespeicherten Lösung (Tests, Bilder); zählt nirgends
      const a = game.auto, step = Math.round(s.time / C.DT);
      if (step < a.step) { a.k = 0; a.held = a.h0; }       // Neustart: von vorne mitzählen
      a.step = step;
      while (a.k < a.t.length && a.t[a.k] <= step) { a.held = !a.held; a.k++; }
      held = a.held;
    }
    if (game.rec) {
      if (held !== game.rec.last) { game.rec.t.push(game.rec.steps); game.rec.last = held; }
      game.rec.steps++;
    }
    if (game.infinite && s.x > game.level.length - INF.AHEAD) growInfinity(s.x);
    if (game.takt) game.takt.step(s, held, time);
    if (TIP) TIP.step(s, held);
    E.step(s, game.level, held, dt);
    if (game.mod && game.mod.step) game.mod.step(s, dt);
    if (game.ghost) ghostStep(dt);
    for (let i = 0; i < s.events.length; i++) {
      const ev = s.events[i];
      if (PET) PET.on(ev, s);
      if (ev === 'jump') countJump();
      else if (ev === 'die') onDeath();
      else if (ev === 'win') { onWin(); if (game.race) mpFinished(); }
      else if (ev === 'orb' || ev === 'pad') { countJump(); A.sfx(ev); shock(s.x + s.size / 2, s.y + s.size / 2, ev === 'pad' ? '#ffd84a' : '#ffffff', 10); }
      else if (ev === 'dash') { countJump(); if (scoring()) { stats.dashes++; bump('dashes'); } A.sfx('dash'); shock(s.x + s.size / 2, s.y + s.size / 2, '#ff8a3b', 12); }
      else if (SPACE_EV[ev]) spaceEvent(ev, s, true);
      else if (ev === 'splash' || ev === 'pop') waterEvent(ev, s);
      else if (ev === 'bubble') { if (scoring()) { stats.bubbles++; bump('bubbles'); } waterEvent(ev, s); }
      else if (ev === 'lift') { if (scoring()) { stats.lifts++; bump('lifts'); } A.sfx('lift'); dust(s.x, s.gs === 1 ? s.y : s.y + s.size, s.gs); }
      else if (ev === 'switch') { if (scoring()) { stats.switches++; bump('switches'); } A.sfx('switch'); ring(s.x + s.size / 2, s.y + s.size / 2, s.sw ? SWITCH.blockB : SWITCH.blockA); }
      else if (ev === 'twin' || ev === 'solo') {
        if (ev === 'twin' && scoring()) { stats.twins++; bump('twins'); }
        A.sfx(ev);
        game.flash = 0.35; game.rot2 = -game.rot; game.trail2.length = 0;
        shock(s.x + s.size / 2, s.y + s.size / 2, '#ff8ae0', 14);
        const y2 = C.ROOF - s.size / 2 - s.y;
        shock(s.x + s.size / 2, y2, '#ff8ae0', 14);
        particles.push({ streak: true, x: s.x + s.size / 2, y: Math.min(s.y, y2), y1: Math.max(s.y, y2), life: 0.35, max: 0.35, color: '#ff8ae0' });
      }
      else if (ev === 'portal') { A.sfx('portal'); game.flash = 0.35; shock(s.x + s.size / 2, s.y + s.size / 2, fxColors().accent, 14); }
      else if (ev === 'teleport') {
        A.sfx('portal');
        const a = Math.min(s.tpFrom, s.y), b = Math.max(s.tpFrom, s.y) + s.size;
        particles.push({ streak: true, x: s.x + s.size / 2, y: a, y1: b, life: 0.3, max: 0.3, color: '#00d0ff' });
        shock(s.x + s.size / 2, s.y + s.size / 2, '#ff7a00', 10);
      }
      else if (ev === 'flip') ring(s.x + s.size / 2, s.y + s.size / 2, PLAYER_COLORS[save.color][0]);
      else if (ev === 'spider') {
        const a = Math.min(s.spiderFrom, s.y), b = Math.max(s.spiderFrom, s.y) + s.size;
        particles.push({ streak: true, x: s.x + s.size / 2, y: a, y1: b, life: 0.25, max: 0.25, color: PLAYER_COLORS[save.color][0] });
        ring(s.x + s.size / 2, s.y + s.size / 2, PLAYER_COLORS[save.color][0]);
      }
      else if (ev === 'coin') { A.sfx('coin'); burst(s.x + 0.5, s.y + 0.5, ['#ffd84a', '#fff3b0'], 16, 5); shock(s.x + 0.5, s.y + 0.5, '#ffd84a', 8); }
    }
    s.events.length = 0;
    if (s.twin) twinEvents(s.twin);
    if (s.dead || s.won) return;
    if (fx.next < fx.list.length) fxUpdate(s.x);
    // Staub beim Landen
    if (WALKERS[s.mode] && s.onGround && !game.wasGround) dust(s.x, s.gs === 1 ? s.y : s.y + s.size, s.gs);
    game.wasGround = s.onGround;

    // Drehung je nach Modus
    game.rot = turn(s, game.rot, dt);
    if (s.twin) game.rot2 = turn(s.twin, game.rot2, dt);
    // Sprint-Ring: Funken nach hinten
    [s, s.twin].forEach((b) => {
      if (b && b.dash > 0 && Math.random() < dt * (save.fxReduced ? 40 : 110)) {
        particles.push({ x: b.x, y: b.y + Math.random() * b.size, vx: -9 - Math.random() * 6, vy: 0, life: 0.3, max: 0.3, size: 0.07 + Math.random() * 0.08, color: Math.random() < 0.6 ? '#ff8a3b' : '#fff0b0', square: false, glow: true });
      }
    });

    // automatische Checkpoints im Übungsmodus (nur am Boden = sicher)
    if (game.cpWait && s.time - game.cpWait.state.time > 0.6) { game.checkpoints.push(game.cpWait); game.cpWait = null; }
    if (game.practice && WALKERS[s.mode] && s.onGround && s.time - game.lastAutoCp > 2.0) {
      placeCheckpoint(false);
    }

    wake(s, dt, PLAYER_COLORS[save.color]);
  }

  // ---------------------------------------------------------------------
  // Effekt-Trigger aus eigenen Leveln (nur Optik)
  // ---------------------------------------------------------------------
  const FLASH_COLORS = ['255,255,255', '255,224,102', '94,230,255', '255,94,200', '125,255,154', '255,90,90'];
  const fx = {
    list: [], next: 0, base: null, color: null, pulseUntil: 0, pulsePower: 0, zoom: null, flashRgb: FLASH_COLORS[0], flashDecay: 2, shakePower: 1,
    shocks: [], boss: null, area: 0, bgStyle: 0, groundStyle: 0, partKind: 0, bgFade: -9,
  };

  /** Beim (Neu-)Start: Trigger vor der Startposition gelten als schon passiert (nur Farbe zählt). */
  function fxReset(startX) {
    const def = game.level.def;
    fx.list = def.endless ? cleanInf(def.extras) : E.cleanExtras(def.extras || []);
    fx.next = 0;
    fx.base = def.colors;
    fx.color = null; fx.zoom = null; fx.pulseUntil = 0;
    fx.tilt = null; fx.mirror = null; fx.dark = null; fx.cam = null;
    fx.flashRgb = FLASH_COLORS[0]; fx.flashDecay = 2; fx.shakePower = 1;
    fx.shocks = []; fx.chroma = null; fx.glitch = null; fx.blur = null; fx.boss = null;
    // Grundstimmung des Levels (eingebaute Level setzen def.look)
    const look = def.look || {};
    fx.area = look.area || 0; fx.bgStyle = look.bg || 0; fx.groundStyle = look.ground || 0; fx.partKind = look.particles || 0;
    // Trigger vor dem Start: bleibende Zustände sofort übernehmen
    const still = (v) => ({ from: v, to: v, t0: 0, dur: 0 });
    while (fx.next < fx.list.length && fx.list[fx.next].x < startX) {
      const e = fx.list[fx.next++], p = e.p;
      if (e.t === 'color') fx.base = themeColors(p.theme);
      else if (e.t === 'zoom') fx.zoom = still(p.zoom);
      else if (e.t === 'tilt') fx.tilt = still(save.fxReduced ? 0 : p.angle);
      else if (e.t === 'mirror') fx.mirror = still(p.on ? -1 : 1);
      else if (e.t === 'dark') fx.dark = still(p.power);
      else if (e.t === 'camera') fx.cam = still(p.y);
      else if (e.t === 'area') fx.area = p.style;
      else if (e.t === 'bg') { fx.bgStyle = p.style; fx.groundStyle = p.ground; }
      else if (e.t === 'particles') fx.partKind = p.kind;
      else if (e.t === 'boss') fx.boss = p.kind && p.hp > 0 ? { kind: p.kind, hp: p.hp, max: Math.max(p.hp, fx.boss ? fx.boss.max : 0), t0: -9, hitAt: -9, shotAt: -9, gone: 0 } : null;
    }
  }
  function fxUpdate(x) {
    while (fx.next < fx.list.length && fx.list[fx.next].x <= x + 0.5) fxFire(fx.list[fx.next++]);
  }
  function fxFire(e) {
    const p = e.p;
    const soft = save.fxReduced || !!more.opt.calm;
    if (e.t === 'color') fx.color = { from: fxColors(), to: themeColors(p.theme), t0: time, dur: p.fade };
    else if (e.t === 'shake') { game.shake = Math.max(game.shake, soft ? p.dur * 0.4 : p.dur); fx.shakePower = soft ? 0.5 : p.power; }
    else if (e.t === 'flash') { fx.flashRgb = FLASH_COLORS[p.color]; game.flash = soft ? 0.35 : 1; fx.flashDecay = 1 / p.dur; }
    else if (e.t === 'pulse') { fx.pulseUntil = time + p.dur; fx.pulsePower = soft ? 1 : p.power; }
    else if (e.t === 'zoom') fx.zoom = { from: fxZoom(), to: p.zoom, t0: time, dur: p.dur };
    else if (e.t === 'tilt') fx.tilt = { from: fxTilt(), to: soft ? 0 : p.angle, t0: time, dur: p.dur };
    else if (e.t === 'mirror') fx.mirror = { from: fxMirror(), to: p.on ? -1 : 1, t0: time, dur: soft ? 0 : p.dur };
    else if (e.t === 'dark') fx.dark = { from: fxDark(), to: p.power, t0: time, dur: p.dur };
    else if (e.t === 'camera') fx.cam = { from: fxCam(), to: p.y, t0: time, dur: p.dur };
    else if (e.t === 'area') fx.area = p.style;
    else if (e.t === 'bg') { fx.bgStyle = p.style; fx.groundStyle = p.ground; fx.bgFade = time; }
    else if (e.t === 'particles') fx.partKind = p.kind;
    else if (e.t === 'boss') bossTrigger(p);
    else if (e.t === 'shock') { fx.shocks.push({ t0: time, power: p.power }); if (!soft) game.flash = Math.max(game.flash, 0.15 * p.power); }
    else if (!soft && (e.t === 'chroma' || e.t === 'glitch' || e.t === 'blur')) fx[e.t] = { t0: time, until: time + p.dur, power: p.power };
  }
  function fxCam() { return animVal(fx.cam, 0); }
  /** Stärke eines Bild-Effekts (0…1), klingt zum Ende hin ab. */
  function fxAmount(a) {
    if (!a || time >= a.until) return 0;
    const k = (a.until - time) / Math.max(0.05, a.until - a.t0);
    return Math.min(1, k * 1.5) * a.power / 3;
  }
  function themeColors(i) { return (window.LEVELS[i] || window.LEVELS[0]).colors; }
  /** Wert eines laufenden Übergangs, sanft an- und auslaufend. */
  function animVal(a, def) {
    if (!a) return def;
    const k = a.dur > 0 ? Math.min(1, (time - a.t0) / a.dur) : 1;
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    return a.from + (a.to - a.from) * e;
  }
  function fxTilt() { return animVal(fx.tilt, 0); }
  function fxMirror() { return animVal(fx.mirror, 1); }
  function fxDark() { return animVal(fx.dark, 0); }
  function lerpHex(a, b, k) {
    const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
    const c = (sh) => Math.round(((x >> sh) & 255) + ((((y >> sh) & 255) - ((x >> sh) & 255)) * k));
    return '#' + ((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1);
  }
  /** Aktuelle Farben (mit laufendem Farbwechsel). */
  function fxColors() {
    if (!fx.base) return game.level ? game.level.def.colors : window.LEVELS[0].colors;
    if (!fx.color) return fx.base;
    const k = fx.color.dur > 0 ? Math.min(1, (time - fx.color.t0) / fx.color.dur) : 1;
    if (k >= 1) { fx.base = fx.color.to; fx.color = null; return fx.base; }
    const f = fx.color.from, t = fx.color.to;
    return { bgTop: lerpHex(f.bgTop, t.bgTop, k), bgBottom: lerpHex(f.bgBottom, t.bgBottom, k), accent: lerpHex(f.accent, t.accent, k), ground: lerpHex(f.ground, t.ground, k) };
  }
  function fxZoom() { return animVal(fx.zoom, 1); }

  // ---------------------------------------------------------------------
  // Partikel
  // ---------------------------------------------------------------------
  function burst(x, y, colors, n, speed) {
    if (save.fxReduced) n = Math.ceil(n / 2);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random());
      particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.7 + Math.random() * 0.5, max: 1.2,
        size: 0.12 + Math.random() * 0.22, color: colors[i % colors.length], square: true, spin: Math.random() * 10 });
    }
    particles.push({ ring: true, x, y, life: 0.5, max: 0.5, color: colors[0] });
  }
  function ring(x, y, color) { particles.push({ ring: true, x, y, life: 0.35, max: 0.35, color }); }
  /** Schockwelle + Funken (Ringe, Sprungfelder, Portale). */
  function shock(x, y, color, n) {
    particles.push({ ring: true, x, y, life: 0.45, max: 0.45, color, big: true });
    if (!save.fxReduced) particles.push({ ring: true, x, y, life: 0.3, max: 0.3, color: '#ffffff' });
    const k = save.fxReduced ? Math.ceil(n / 2) : n;
    for (let i = 0; i < k; i++) {
      const a = Math.random() * Math.PI * 2, v = 3 + Math.random() * 5;
      particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.35 + Math.random() * 0.25, max: 0.6,
        size: 0.07 + Math.random() * 0.07, color: i % 2 ? color : '#ffffff', square: false, glow: true });
    }
  }
  /** Staub beim Landen. */
  function dust(x, y, gs) {
    const k = save.fxReduced ? 3 : 7;
    for (let i = 0; i < k; i++) {
      const dir = i % 2 ? 1 : -1;
      particles.push({ x: x + 0.5 + dir * 0.3, y, vx: dir * (1.5 + Math.random() * 2.5), vy: gs * (0.5 + Math.random() * 1.5),
        life: 0.3 + Math.random() * 0.2, max: 0.5, size: 0.08 + Math.random() * 0.08, color: 'rgba(255,255,255,0.8)', square: true });
    }
  }
  /** Würfel zerspringt in 3×3 Stücke. */
  function shatter(x, y, size, cols) {
    const n = 3, piece = size / n;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const px = x + (i + 0.5) * piece, py = y + (j + 0.5) * piece;
        const dx = px - (x + size / 2), dy = py - (y + size / 2);
        particles.push({ x: px, y: py, vx: dx * 14 + (Math.random() - 0.5) * 3, vy: dy * 14 + 3 + Math.random() * 3,
          life: 0.9 + Math.random() * 0.4, max: 1.3, size: piece * 0.9, color: (i + j) % 2 ? cols[0] : cols[1], square: true,
          rot: 0, spin: (Math.random() - 0.5) * 16, heavy: true });
      }
    }
  }
  /** Todes-Effekt nach Wahl (Fenster „Designs“). */
  function explode(b, own) {
    const cols = own || PLAYER_COLORS[save.color], x = b.x + b.size / 2, y = b.y + b.size / 2, half = save.fxReduced ? 0.5 : 1;
    const style = stats.boom;
    if (style === 1) {
      [[0.9, cols[0]], [0.65, '#ffffff'], [0.4, cols[1]]].forEach(([l, color]) => particles.push({ ring: true, x, y, life: l, max: l, color, big: true, far: 1.6 }));
      burst(x, y, cols, 10, 6);
    } else if (style === 2) {
      const pal = ['#ffe066', '#5ee6ff', '#ff5ec8', '#7dff9a', '#b980ff', '#ff9b3b'];
      for (let i = 0; i < 46 * half; i++) {
        const a = Math.random() * Math.PI * 2, v = 3 + Math.random() * 9;
        particles.push({ conf: true, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 3, life: 1.3 + Math.random() * 0.6, max: 1.9, w: 0.2, h: 0.11, rot: Math.random() * 6, spin: (Math.random() - 0.5) * 16, ph: Math.random() * 6, color: pal[i % 6] });
      }
    } else if (style === 3) {
      for (let i = 0; i < 64 * half; i++) particles.push({ x: b.x + (i % 8) / 8 * b.size, y: b.y + Math.floor(i / 8) / 8 * b.size, vx: (Math.random() - 0.35) * 5, vy: 3 + Math.random() * 7, life: 1 + Math.random() * 0.4, max: 1.4, size: b.size / 8, color: i % 3 ? cols[0] : cols[1], square: true, heavy: true });
    } else if (style === 4) {
      for (let i = 0; i < 26 * half; i++) { const a = Math.random() * Math.PI * 2, v = 1 + Math.random() * 6; particles.push({ flake: true, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.2 + Math.random() * 0.6, max: 1.8, size: 0.14 + Math.random() * 0.18, rot: Math.random() * 3, spin: (Math.random() - 0.5) * 4, color: i % 3 ? '#e8f8ff' : cols[0] }); }
      particles.push({ ring: true, x, y, life: 0.5, max: 0.5, color: '#bfe9ff', big: true });
    } else if (style === 5) {
      for (let i = 0; i < 26 * half; i++) { const a = i * Math.PI * 2 / (26 * half), v = 14 + (i % 3) * 6; particles.push({ ray: true, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + (i % 3) * 0.1, max: 0.7, size: 0.1, color: i % 2 ? '#ffe14a' : '#ff7a1f' }); }
      particles.push({ ring: true, x, y, life: 0.7, max: 0.7, color: '#fff6c4', big: true, far: 1.8 });
      if (!save.fxReduced) game.flash = Math.max(game.flash, 0.6);
    } else if (style === 6) {
      // Vulkan: Glutbrocken schiessen nach oben und fallen wieder
      for (let i = 0; i < 34 * half; i++) particles.push({ x, y, vx: (Math.random() - 0.5) * 9, vy: 8 + Math.random() * 10, life: 1.1 + Math.random() * 0.5, max: 1.6, size: 0.1 + Math.random() * 0.16, color: i % 3 === 0 ? '#ffe08a' : i % 3 === 1 ? '#ff7a1f' : '#3a0c08', square: false, glow: i % 3 !== 2, heavy: true });
      particles.push({ ring: true, x, y, life: 0.5, max: 0.5, color: '#ff7a1f', big: true });
    } else if (style === 7) {
      // Systemfehler: waagrechte Streifen reissen auseinander, das Bild zuckt
      for (let i = 0; i < 18 * half; i++) particles.push({ bar: true, x, y: b.y + (i % 9) / 9 * b.size, vx: (i % 2 ? 1 : -1) * (4 + Math.random() * 12), vy: 0, life: 0.5 + Math.random() * 0.4, max: 0.9, w: 0.4 + Math.random() * 0.9, h: b.size / 11, color: ['#2bf0ff', '#ff2bd6', '#ffffff'][i % 3] });
      if (!save.fxReduced) fx.glitch = { t0: time, until: time + 0.45, power: 3 };
    } else if (style === 9) {
      // Uhrwerk: Zahnräder und Federn fliegen auseinander
      for (let i = 0; i < 16 * half; i++) particles.push({ cog: true, x, y, vx: (Math.random() - 0.4) * 13, vy: 4 + Math.random() * 10, life: 1.2 + Math.random() * 0.5, max: 1.7, size: 0.16 + Math.random() * 0.24, n: 7 + i % 4, rot: Math.random() * 6, spin: (Math.random() - 0.5) * 16, color: ['#ffcf6b', '#d98a3a', '#fff0c0'][i % 3], heavy: true });
      particles.push({ ring: true, x, y, life: 0.5, max: 0.5, color: '#ffcf6b', big: true });
    } else if (style === 10) {
      // Feuerwerk: drei Raketen platzen nacheinander
      [['#ff5ec8', 0, 0, 0], ['#ffe14a', 2.2, 2.4, 160], ['#5ee6ff', -1.6, 3.4, 300]].forEach(([color, dx, dy, wait]) => setTimeout(() => {
        for (let i = 0; i < 22 * half; i++) { const a = i * Math.PI * 2 / (22 * half), v = 6 + (i % 2) * 3; particles.push({ ray: true, x: x + dx, y: y + dy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.6 + (i % 3) * 0.1, max: 0.8, size: 0.09, color: i % 4 ? color : '#ffffff' }); }
        particles.push({ ring: true, x: x + dx, y: y + dy, life: 0.4, max: 0.4, color, big: true });
      }, wait));
    } else if (style === 11) {
      // Schwarzes Loch: alles stürzt nach innen
      for (let i = 0; i < 40 * half; i++) { const a = Math.random() * Math.PI * 2, d = 1.4 + Math.random() * 2.2, l = 0.45 + Math.random() * 0.25; particles.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: -Math.cos(a) * d / l, vy: -Math.sin(a) * d / l, life: l, max: l, size: 0.07 + Math.random() * 0.1, color: i % 3 ? cols[i % 2] : '#ffffff', square: i % 2 === 0, glow: true }); }
      [0, 200, 420].forEach((wait, k) => setTimeout(() => particles.push({ ring: true, x, y, life: 0.45, max: 0.45, color: ['#b980ff', '#ff8a5a', '#ffffff'][k], big: k < 2 }), wait));
    } else if (style === 12) {
      // Münzregen
      for (let i = 0; i < 26 * half; i++) particles.push({ gold: true, x, y, vx: (Math.random() - 0.4) * 9, vy: 7 + Math.random() * 9, life: 1.3 + Math.random() * 0.5, max: 1.8, size: 0.17 + Math.random() * 0.1, rot: Math.random() * 6, spin: 6 + Math.random() * 10, heavy: true, color: '#ffd84a' });
    } else if (style === 19) {
      // Urknall: heller Blitz, drei Ringe, Sterne fliegen in Spiralen weg
      [[0.4, '#ffffff'], [0.7, '#ff6fd1'], [1, '#7a5aff']].forEach(([l, color]) => particles.push({ ring: true, x, y, life: l, max: l, color, big: true, far: 1.2 + l }));
      for (let i = 0; i < 30 * half; i++) { const a = i / (30 * half) * Math.PI * 6, v = 3 + i * 0.36; particles.push({ star5: i % 3 === 0, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.9 + Math.random() * 0.5, max: 1.4, size: i % 3 ? 0.1 : 0.17, spin: 8, rot: a, color: ['#ffffff', '#ffe066', '#ff6fd1', '#7af0ff'][i % 4], square: false, glow: i % 3 !== 0 }); }
      if (!save.fxReduced && !more.opt.calm) game.flash = Math.max(game.flash, 0.6);
    } else if (style === 18) {
      // Überraschung: das Paket springt auf, Schleifen und kleine Päckli fliegen heraus
      for (let i = 0; i < 9 * half; i++) { const a = Math.PI * (0.15 + Math.random() * 0.7), v = 7 + Math.random() * 6; particles.push({ loot: 'paeckli', k: i, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.3 + Math.random() * 0.4, max: 1.7, size: 0.2 + Math.random() * 0.14, spin: (Math.random() - 0.5) * 9, rot: 0 }); }
      for (let i = 0; i < 18 * half; i++) { const a = Math.random() * Math.PI * 2, v = 3 + Math.random() * 6; particles.push({ conf: true, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 3, life: 1.6, max: 1.6, w: 0.2, h: 0.08, rot: a, spin: 8, ph: i, drag: 1.5, color: ['#e0314f', '#ffe066', '#2f9e5a', cols[0]][i % 4] }); }
    } else if (style === 17) {
      // Sternenregen: Sterne springen in alle Richtungen und fallen herunter
      for (let i = 0; i < 22 * half; i++) { const a = Math.random() * Math.PI * 2, v = 4 + Math.random() * 8; particles.push({ star5: true, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 4, life: 1.2 + Math.random() * 0.6, max: 1.8, size: 0.16 + Math.random() * 0.2, spin: (Math.random() - 0.5) * 10, rot: i, color: ['#ffe066', '#ffffff', '#5ee6ff', '#ff8ae0', cols[0]][i % 5] }); }
      particles.push({ ring: true, x, y, life: 0.55, max: 0.55, color: '#ffe066', big: true });
    } else if (style === 16) {
      // Schlussakkord: Noten fliegen im Bogen davon, dazu goldene Wellen
      for (let i = 0; i < 16 * half; i++) { const a = Math.PI * (0.1 + 0.8 * Math.random()), v = 5 + Math.random() * 7; particles.push({ note: true, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.3 + Math.random() * 0.5, max: 1.8, size: 0.26 + Math.random() * 0.14, ph: i, four: i % 3 === 0, color: i % 2 ? cols[0] : '#ffe066' }); }
      [0.45, 0.65, 0.85].forEach((life) => particles.push({ ring: true, x, y, life, max: life, color: '#ffd84a', big: true }));
    } else if (style === 15) {
      // Luftballons: steigen auf, dazu Konfetti
      for (let i = 0; i < 9 * half; i++) particles.push({ ballon: true, float: true, sway: true, x: x + (Math.random() - 0.5) * 1.4, y: y + Math.random() * 0.8, vx: (Math.random() - 0.3) * 1.6, vy: 3 + Math.random() * 3.5, life: 1.6 + Math.random() * 0.7, max: 2.3, size: 0.26 + Math.random() * 0.12, ph: i, color: ['#ff5a6e', '#ffd84a', '#5ec8ff', '#7dff9a', '#ff8ae0'][i % 5] });
      for (let i = 0; i < 16 * half; i++) { const a = Math.random() * Math.PI * 2, v = 3 + Math.random() * 6; particles.push({ conf: true, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 3, life: 1.1, max: 1.1, w: 0.18, h: 0.1, rot: i, spin: 6, ph: i, color: cols[i % 2] }); }
    } else if (style === 14) {
      // Platsch: Wasserfontäne und Blasen
      for (let i = 0; i < 34 * half; i++) particles.push({ x: x + (Math.random() - 0.5) * 0.6, y, vx: (Math.random() - 0.4) * 8, vy: 6 + Math.random() * 11, life: 0.9 + Math.random() * 0.4, max: 1.3, size: 0.07 + Math.random() * 0.12, color: i % 3 ? '#5ec8ff' : '#eafcff', square: false, heavy: true });
      for (let i = 0; i < 9 * half; i++) particles.push({ ring2: true, float: true, x: x + (Math.random() - 0.5) * 2, y, vx: 0.4, vy: 1.5 + Math.random() * 2.5, life: 1.3, max: 1.3, size: 0.12 + Math.random() * 0.16, color: '#d8f8ff', ph: i });
      particles.push({ ring: true, x, y, life: 0.5, max: 0.5, color: '#bff0ff', big: true });
    } else if (style === 13) {
      // Spukgestalt: das Gespenst schwebt davon
      particles.push({ spook: true, float: true, x, y, vx: 0.8, vy: 2.6, life: 1.4, max: 1.4, size: 0.62, color: '#ffffff' });
      burst(x, y, ['#ffffff', cols[0]], 12, 5);
    } else if (style === 8) {
      for (let i = 0; i < 20 * half; i++) { const a = Math.random() * Math.PI * 2, v = 1 + Math.random() * 5; particles.push({ heart: true, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 2, life: 1.1 + Math.random() * 0.6, max: 1.7, size: 0.12 + Math.random() * 0.16, color: i % 2 ? '#ff8ab0' : '#e0314f' }); }
      particles.push({ ring: true, x, y, life: 0.5, max: 0.5, color: '#ff8ab0', big: true });
    } else {
      burst(x, y, cols, 20, 9);
      shatter(b.x, b.y, b.size, cols);
    }
  }
  /** Konfetti von oben über den ganzen Bildschirm. */
  function confetti() {
    const cols = ['#ffe066', '#5ee6ff', '#ff5ec8', '#7dff9a', '#b980ff', '#ff9b3b'];
    const n = save.fxReduced ? 30 : 90;
    for (let i = 0; i < n; i++) {
      particles.push({ conf: true, x: camX + Math.random() * viewW / TS, y: C.ROOF + 1 + Math.random() * 4,
        vx: (Math.random() - 0.5) * 2, vy: -1 - Math.random() * 2.5, life: 2.2 + Math.random() * 1.2, max: 3.4,
        w: 0.18 + Math.random() * 0.12, h: 0.1 + Math.random() * 0.06, rot: Math.random() * 6, spin: (Math.random() - 0.5) * 12,
        ph: Math.random() * 6, color: cols[i % cols.length] });
    }
  }

  // ----- Schockwellen und Bild-Effekte (nur Optik) --------------------------
  function drawShocks() {
    fx.shocks = fx.shocks.filter((sh) => time - sh.t0 < 0.8);
    for (const sh of fx.shocks) {
      const a = (time - sh.t0) / 0.8, r = TS * (1 + a * (6 + sh.power * 3));
      ctx.save();
      ctx.globalAlpha = (1 - a) * 0.8;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = (1 - a) * 18 + 2;
      ctx.beginPath(); ctx.arc(game.lightX, game.lightY, r, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = (1 - a) * 0.35;
      ctx.lineWidth = (1 - a) * 40;
      ctx.strokeStyle = fxColors().accent;
      ctx.beginPath(); ctx.arc(game.lightX, game.lightY, r * 0.85, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }
  // Zwischenspeicher für die Bild-Effekte (gleich gross wie das Spielbild)
  const bufs = [];
  function buf(i) {
    if (!bufs[i]) bufs[i] = document.createElement('canvas');
    const b = bufs[i];
    if (b.width !== canvas.width || b.height !== canvas.height) { b.width = canvas.width; b.height = canvas.height; }
    return b;
  }
  function postFx() {
    if (save.fxReduced || quality >= 1) return;
    const ch = fxAmount(fx.chroma), gl = fxAmount(fx.glitch), bl = fxAmount(fx.blur);
    if (!ch && !gl && !bl) return;
    const W = canvas.width, H = canvas.height;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const src = buf(0), sc = src.getContext('2d');
    sc.globalCompositeOperation = 'copy';
    sc.drawImage(canvas, 0, 0);
    if (bl) {
      // radiale Zoom-Unschärfe um die Spielfigur
      const cx = game.lightX * scale, cy = game.lightY * scale;
      for (let k = 1; k <= 4; k++) {
        const z = 1 + k * 0.018 * bl * 3;
        ctx.globalAlpha = 0.22;
        ctx.drawImage(src, cx - cx * z, cy - cy * z, W * z, H * z);
      }
      ctx.globalAlpha = 1;
      sc.drawImage(canvas, 0, 0);
    }
    if (ch) {
      // Farbversatz: Rot nach rechts, Blau nach links, Grün bleibt
      const d = Math.round(ch * 14 * (scale / 2 + 0.5));
      const r = buf(1), rc = r.getContext('2d'), b = buf(2), bc = b.getContext('2d');
      rc.globalCompositeOperation = 'copy'; rc.drawImage(src, 0, 0);
      rc.globalCompositeOperation = 'multiply'; rc.fillStyle = '#ff0000'; rc.fillRect(0, 0, W, H);
      bc.globalCompositeOperation = 'copy'; bc.drawImage(src, 0, 0);
      bc.globalCompositeOperation = 'multiply'; bc.fillStyle = '#0000ff'; bc.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#00ff00'; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      // verschoben einsetzen; die frei gewordenen Ränder mit dem unverschobenen Rand füllen
      ctx.drawImage(r, 0, 0, W - d, H, d, 0, W - d, H);
      ctx.drawImage(r, 0, 0, d, H, 0, 0, d, H);
      ctx.drawImage(b, d, 0, W - d, H, 0, 0, W - d, H);
      ctx.drawImage(b, W - d, 0, d, H, W - d, 0, d, H);
      ctx.globalCompositeOperation = 'source-over';
      if (gl) sc.drawImage(canvas, 0, 0);
    }
    if (gl) {
      // Bildstörung: Streifen seitlich versetzen, ab und zu ein farbiger Balken
      const n = 4 + Math.round(gl * 6);
      for (let k = 0; k < n; k++) {
        const y = Math.floor(Math.random() * H), h = Math.floor(H * (0.02 + Math.random() * 0.08));
        const dx = Math.round((Math.random() - 0.5) * W * 0.08 * gl);
        ctx.drawImage(src, 0, y, W, h, dx, y, W, h);
      }
      if (Math.random() < gl * 0.5) {
        ctx.globalAlpha = 0.25;
        ctx.fillStyle = Math.random() < 0.5 ? '#ff2bd6' : '#2bf0ff';
        ctx.fillRect(0, Math.random() * H, W, H * 0.015);
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  }
  /** Umgebungspartikel (Trigger particles): Funken, Schnee, Blasen. */
  function spawnAmbient(dt) {
    const kind = fx.partKind;
    if (!kind || !game.state) return;
    const rate = (save.fxReduced ? 6 : 14) * dt;
    if (Math.random() > rate) return;
    const x = camX + Math.random() * (viewW / TS + 6);
    const col = fxColors().accent;
    if (kind === 1) particles.push({ x, y: 0.2, vx: -1 - Math.random() * 2, vy: 4 + Math.random() * 5, life: 1.2, max: 1.2, size: 0.06 + Math.random() * 0.06, color: col, square: false, glow: true, float: true });
    else if (kind === 2) particles.push({ x, y: C.ROOF + 0.5, vx: -1.5 - Math.random(), vy: -1.5 - Math.random() * 1.5, life: 5, max: 5, size: 0.05 + Math.random() * 0.06, color: 'rgba(255,255,255,0.85)', square: false, float: true });
    else if (kind === 5) particles.push({ x, y: 0.1, vx: -1.2 - Math.random() * 2, vy: 2.5 + Math.random() * 4, life: 1.8, max: 1.8, size: 0.05 + Math.random() * 0.07, color: Math.random() < 0.5 ? '#ff7a1f' : '#ffd070', square: false, glow: true, float: true, sway: true, ph: Math.random() * 6 });
    else if (kind === 7) particles.push({ x, y: 0.1, vx: -0.8 - Math.random(), vy: 1.6 + Math.random() * 1.8, life: 2.6, max: 2.6, size: 0.16 + Math.random() * 0.2, color: 'rgba(255,238,214,0.28)', square: false, float: true, sway: true, ph: Math.random() * 6 });
    else if (kind === 6) particles.push({ x: x + 6, y: 0.4 + Math.random() * 9, vx: -4 - Math.random() * 5, vy: 0, life: 2.4, max: 2.4, size: 0.07 + Math.random() * 0.08, color: Math.random() < 0.3 ? '#ff2bd6' : col, square: true, float: true });
    else if (kind === 4) particles.push({ x, y: 0.5 + Math.random() * 6, vx: -0.6, vy: 0.3 + Math.random() * 0.6, life: 3.5, max: 3.5, size: 0.07 + Math.random() * 0.05, color: Math.random() < 0.5 ? '#fff3a0' : col, square: false, glow: true, float: true, ring2: false, ph: Math.random() * 6, sway: true });
    else if (kind === 10) particles.push({ x: x + 4, y: 0.3 + Math.random() * 9.4, vx: -1.2 - Math.random() * 2.4, vy: (Math.random() - 0.5) * 0.5, life: 4, max: 4, size: 0.04 + Math.random() * 0.08, color: Math.random() < 0.25 ? col : 'rgba(255,255,255,0.8)', square: false, glow: Math.random() < 0.3 });
    else if (kind === 9) particles.push({ note: true, x: x + 2, y: 0.3, vx: -0.9 - Math.random(), vy: 1 + Math.random() * 1.6, life: 5, max: 5, size: 0.2 + Math.random() * 0.12, ph: Math.random() * 6, four: Math.random() < 0.4, sway: true, float: true, color: Math.random() < 0.6 ? col : '#ffffff' });
    else if (kind === 8) particles.push({ conf: true, x: x + 2, y: C.ROOF + 0.5, vx: -0.8 - Math.random(), vy: -1.4 - Math.random() * 1.4, life: 6, max: 6, w: 0.17, h: 0.1, rot: Math.random() * 6, spin: (Math.random() - 0.5) * 8, ph: Math.random() * 6, color: ['#ffe066', '#5ee6ff', '#ff5ec8', '#7dff9a', '#ff9b3b'][Math.floor(Math.random() * 5)] });
    else if (kind === 3) particles.push({ x, y: 0, vx: -0.5, vy: 1.5 + Math.random() * 2, life: 4, max: 4, size: 0.08 + Math.random() * 0.1, color: col, ring2: true, float: true, ph: Math.random() * 6 });
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      if (p.star5 || p.loot) p.rot += p.spin * dt;
      if (p.loot) p.vy -= 16 * dt;
      if (p.streak) {
        /* bleibt stehen und verblasst */
      } else if (p.bar) {
        p.x += p.vx * dt; p.vx *= 1 - dt * 4;
      } else if (p.heart) {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 2; p.vy += (1.6 - p.vy) * dt * 2;
      } else if (p.flake || p.ray) {
        p.x += p.vx * dt; p.y += p.vy * dt;
        const dr = 1 - dt * (p.ray ? 3 : 2.5); p.vx *= dr; p.vy = p.vy * dr - (p.flake ? 1.2 * dt : 0);
        p.rot = (p.rot || 0) + (p.spin || 0) * dt;
      } else if (p.conf) {
        if (p.drag) { const dr = 1 - dt * p.drag; p.vx *= dr; p.vy = p.vy * dr - 5 * dt; }
        p.x += (p.vx + Math.sin(time * 4 + p.ph) * 0.8) * dt; p.y += p.vy * dt;
        p.rot += p.spin * dt;
      } else if (p.float) {
        p.x += (p.vx + (p.ring2 || p.sway ? Math.sin(time * 3 + p.ph) * 0.6 : 0)) * dt; p.y += p.vy * dt;
      } else if (!p.ring) {
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.vx *= 1 - dt * 1.5; p.vy -= (p.heavy ? 22 : 6) * dt;
        if (p.spin) p.rot = (p.rot || 0) + p.spin * dt;
      }
    }
  }

  // ---------------------------------------------------------------------
  // Zeichnen
  // ---------------------------------------------------------------------
  let camX = 0;
  const wx = (x) => (x - camX) * TS;
  const wy = (y) => groundY - y * TS;

  function mix(hex, amt) {
    // hellt (amt > 0) oder dunkelt (amt < 0) eine Hex-Farbe auf
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
    r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  /** Ansicht für js/scenery.js */
  function sceneView() { return { W: viewW, H: viewH, ground: groundY, cam: camX, TS, time, soft: save.fxReduced || quality >= 2, snow: fx.groundStyle === 4, left: game.mod ? game.mod.left : undefined }; }
  const FB = window.NeonFestBild;
  function drawBackground(colors, pulse, style) {
    style = style || 0;
    const g = ctx.createLinearGradient(0, 0, 0, viewH);
    g.addColorStop(0, colors.bgTop);
    g.addColorStop(1, colors.bgBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, viewW, viewH);

    // ferne Ebene: funkelnde Sterne (bewegen sich kaum)
    ctx.save();
    ctx.fillStyle = '#ffffff';
    for (const st of bgStars) {
      const x = ((st.x - camX * TS * 0.03) % 2400 + 2400) % 2400 - 100;
      if (x < -10 || x > viewW + 10) continue;
      ctx.globalAlpha = 0.15 + 0.25 * (0.5 + 0.5 * Math.sin(time * 2 + st.ph)) + pulse * 0.1;
      ctx.beginPath(); ctx.arc(x, st.y + viewH / 2 - 270, st.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    if (style === 21) { SC.space(ctx, sceneView(), colors, pulse || 0); return; }      // Weltall
    if (style >= 15) { FB.back(style, ctx, sceneView(), colors, pulse || 0); return; }      // Fest-Kulissen (js/feste-bild.js)
    if (style >= 6) {
      // Landschaften: 6 Nordlicht über Tannen, 7 Berge, 8 Stadt, 9 Vulkane, 10 Datenstrom, 11 Uhrwerk, 12 Riff, 13 Jahrmarkt
      const v = sceneView();
      if (style === 6) { SC.aurora(ctx, v, colors, pulse); SC.pines(ctx, v, colors); }
      else if (style === 7) SC.mountains(ctx, v, colors, pulse);
      else if (style === 9) SC.volcanoes(ctx, v, colors, pulse);
      else if (style === 10) SC.dataRain(ctx, v, colors, pulse);
      else if (style === 11) SC.clockwork(ctx, v, colors, pulse);
      else if (style === 12) SC.reef(ctx, v, colors, pulse);
      else if (style === 13) SC.fair(ctx, v, colors, pulse);
      else if (style === 14) SC.hall(ctx, v, colors, pulse);
      else SC.city(ctx, v, colors, pulse);
      return;
    }
    // nahe Ebene: Formen je nach Stil, die im Takt etwas grösser werden
    ctx.save();
    ctx.globalAlpha = 0.08 + pulse * 0.05;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    const grow = 1 + Math.min(pulse, 2) * 0.06;
    if (style === 3) drawBgGrid(pulse);
    else if (style === 5) drawBgTunnel(pulse);
    else {
      for (const b of bgShapes) {
        const span = 2400;
        const x = ((b.x - camX * TS * b.d) % span + span) % span - 200;
        if (x < -200 || x > viewW + 200) continue;
        ctx.save();
        ctx.translate(x, b.y + viewH / 2 - 270);
        ctx.rotate(b.r + time * 0.05);
        const sz = b.s * grow;
        ctx.beginPath();
        if (style === 1) { ctx.arc(0, 0, sz / 2, 0, Math.PI * 2); ctx.moveTo(sz * 0.3, 0); ctx.arc(0, 0, sz * 0.3, 0, Math.PI * 2); }
        else if (style === 2) { ctx.moveTo(0, -sz / 2); ctx.lineTo(sz * 0.45, sz * 0.3); ctx.lineTo(-sz * 0.45, sz * 0.3); ctx.closePath(); }
        else if (style === 4) { for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; ctx.lineTo(Math.cos(a) * sz / 2, Math.sin(a) * sz / 2); } ctx.closePath(); }
        else ctx.rect(-sz / 2, -sz / 2, sz, sz);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
    if (style) drawMidground(colors, style, pulse);
  }
  /** Leuchtendes Gitter, das zum Horizont zusammenläuft. */
  function drawBgGrid(pulse) {
    const hy = groundY - TS * 6, off = ((camX * TS * 0.5) % 80 + 80) % 80;
    ctx.beginPath();
    for (let x = -off - 800; x < viewW + 800; x += 80) { ctx.moveTo(viewW / 2 + (x - viewW / 2) * 0.3, hy - 120); ctx.lineTo(x, groundY); }
    for (let k = 0; k < 8; k++) { const y = hy - 120 + Math.pow(k / 8, 1.8) * (groundY - hy + 120); ctx.moveTo(0, y); ctx.lineTo(viewW, y); }
    ctx.globalAlpha = 0.1 + pulse * 0.06;
    ctx.stroke();
  }
  /** Sternentunnel: Strahlen aus der Bildmitte, die sich drehen. */
  function drawBgTunnel(pulse) {
    const cx = viewW * 0.62, cy = viewH * 0.4, n = 24;
    ctx.beginPath();
    for (let k = 0; k < n; k++) {
      const a = k * Math.PI * 2 / n + time * 0.15;
      ctx.moveTo(cx + Math.cos(a) * 60, cy + Math.sin(a) * 60);
      ctx.lineTo(cx + Math.cos(a) * viewW, cy + Math.sin(a) * viewW);
    }
    for (let r = ((time * 120) % 140) + 60; r < viewW; r += 140) { ctx.moveTo(cx + r, cy); ctx.arc(cx, cy, r, 0, Math.PI * 2); }
    ctx.globalAlpha = 0.07 + pulse * 0.05;
    ctx.stroke();
  }
  /** Mittelebene: Silhouetten (Türme oder Hügel), die langsamer als der Boden scrollen. */
  const midShapes = [];
  (function () {
    let seed = 99;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 30; i++) midShapes.push({ x: i * 80 + rnd() * 40, w: 40 + rnd() * 50, h: 60 + rnd() * 180, t: rnd() });
  })();
  function drawMidground(colors, style, pulse) {
    ctx.save();
    ctx.fillStyle = colors.ground;
    ctx.globalAlpha = 0.55;
    const span = 2400, base = groundY;
    if (style === 1 || style === 2 || style === 5) {
      // Hügel als Wellenlinie
      ctx.beginPath();
      ctx.moveTo(0, base);
      for (let x = 0; x <= viewW + 20; x += 20) {
        const u = (x + camX * TS * 0.35) / 160;
        ctx.lineTo(x, base - 70 - Math.sin(u) * 40 - Math.sin(u * 0.37 + 1) * 50);
      }
      ctx.lineTo(viewW, base); ctx.closePath(); ctx.fill();
    } else {
      for (const m of midShapes) {
        const x = ((m.x - camX * TS * 0.35) % span + span) % span - 100;
        if (x < -120 || x > viewW + 20) continue;
        ctx.fillRect(x, base - m.h, m.w, m.h);
        if (m.t > 0.5) ctx.fillRect(x + m.w * 0.35, base - m.h - 30, m.w * 0.3, 30);
      }
    }
    // Lichter auf den Silhouetten im Takt
    ctx.globalAlpha = 0.25 + pulse * 0.25;
    ctx.fillStyle = colors.accent;
    for (const m of midShapes) {
      const x = ((m.x - camX * TS * 0.35) % span + span) % span - 100;
      if (x < -120 || x > viewW + 20 || m.t < 0.3) continue;
      const y = style === 1 || style === 2 || style === 5 ? base - 60 : base - m.h + 12;
      ctx.fillRect(x + m.w / 2 - 3, y, 6, 6);
    }
    ctx.restore();
  }

  function drawGround(colors, pulse, style) {
    style = style || 0;
    const glow = 14 + Math.min(pulse || 0, 2) * 12;
    ctx.fillStyle = colors.ground;
    ctx.fillRect(0, groundY, viewW, viewH - groundY);
    const g = ctx.createLinearGradient(0, groundY, 0, groundY + 80);
    g.addColorStop(0, 'rgba(255,255,255,0.18)');
    g.addColorStop(1, 'rgba(0,0,0,0.2)');
    ctx.fillStyle = g;
    ctx.fillRect(0, groundY, viewW, viewH - groundY);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    const off = ((-camX * TS) % (TS * 4) + TS * 4) % (TS * 4);
    ctx.beginPath();
    if (style === 1) {
      // schräge Streifen
      for (let x = off - TS * 8; x < viewW + TS * 4; x += TS * 2) { ctx.moveTo(x, groundY); ctx.lineTo(x - TS * 2, viewH); }
    } else if (style === 2) {
      // Leuchtgitter
      ctx.strokeStyle = colors.accent;
      ctx.globalAlpha = 0.25 + (pulse || 0) * 0.1;
      for (let x = off - TS * 4; x < viewW; x += TS * 2) { ctx.moveTo(x, groundY); ctx.lineTo(x, viewH); }
      for (let y = groundY + TS; y < viewH; y += TS) { ctx.moveTo(0, y); ctx.lineTo(viewW, y); }
    } else if (style === 0) {
      for (let x = off - TS * 4; x < viewW; x += TS * 4) { ctx.moveTo(x, groundY); ctx.lineTo(x, viewH); }
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = colors.accent;
    ctx.shadowColor = colors.accent; ctx.shadowBlur = glow;
    ctx.fillRect(0, groundY - 1, viewW, 3);
    ctx.shadowBlur = 0;
    if (style === 4) SC.snowGround(ctx, sceneView(), pulse || 0);
    else if (style === 5) SC.lavaGround(ctx, sceneView(), pulse || 0);
    else if (style === 6) SC.circuitGround(ctx, sceneView(), colors, pulse || 0);
    else if (style === 7) SC.brassGround(ctx, sceneView(), colors, pulse || 0);
    else if (style === 8) SC.sandGround(ctx, sceneView(), colors, pulse || 0);
    else if (style === 9) SC.plankGround(ctx, sceneView(), colors, pulse || 0);
    else if (style === 10) SC.pianoGround(ctx, sceneView(), colors, pulse || 0);
    else if (style === 15) SC.moonGround(ctx, sceneView(), colors, pulse || 0);
    else if (style >= 11) FB.ground(style, ctx, sceneView(), colors, pulse || 0);

    // Decke (nur sichtbar in Rakete / umgekehrter Schwerkraft)
    if (game.roofAlpha > 0.01) {
      const ry = wy(C.ROOF);
      ctx.globalAlpha = game.roofAlpha;
      ctx.fillStyle = colors.ground;
      ctx.fillRect(0, 0, viewW, ry);
      ctx.fillStyle = colors.accent;
      ctx.shadowColor = colors.accent; ctx.shadowBlur = 14;
      ctx.fillRect(0, ry - 2, viewW, 3);
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }
  }

  function drawBlock(o, colors, pulse) {
    const x = wx(o.x), y = wy(o.y + 1);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x, y, TS, TS);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(x + 6, y + 6, TS - 12, TS - 12);
    if (pulse > 0.05 && !save.fxReduced) {
      ctx.globalAlpha = 0.14 * pulse;
      ctx.fillStyle = colors.accent;
      ctx.fillRect(x + 6, y + 6, TS - 12, TS - 12);
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = colors.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (!o.n.up) { ctx.moveTo(x, y + 1.5); ctx.lineTo(x + TS, y + 1.5); }
    if (!o.n.down) { ctx.moveTo(x, y + TS - 1.5); ctx.lineTo(x + TS, y + TS - 1.5); }
    if (!o.n.left) { ctx.moveTo(x + 1.5, y); ctx.lineTo(x + 1.5, y + TS); }
    if (!o.n.right) { ctx.moveTo(x + TS - 1.5, y); ctx.lineTo(x + TS - 1.5, y + TS); }
    ctx.stroke();
    if (fx.groundStyle === 4 && !o.n.up && o.y < C.ROOF - 1 && game.scene !== 'editor') SC.snowCap(ctx, x, y, TS, !o.n.left, !o.n.right, o.x);
    if (fx.groundStyle === 8 && !o.n.up && o.y < C.ROOF - 1 && game.scene !== 'editor') SC.weedCap(ctx, x, y, TS, o.x + o.y, time);
  }

  function drawSpike(o, colors) {
    const x = wx(o.x);
    const down = o.type === 'spikeDown';
    const h = o.type === 'mini' ? TS * 0.45 : TS * 0.95;
    const base = down ? wy(o.y + 1) : wy(o.y);
    const tip = down ? base + h : base - h;
    const inset = o.type === 'mini' ? 8 : 2;
    ctx.beginPath();
    ctx.moveTo(x + inset, base);
    ctx.lineTo(x + TS / 2, tip);
    ctx.lineTo(x + TS - inset, base);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, tip, 0, base);
    g.addColorStop(0, '#000000');
    g.addColorStop(1, '#1d1d2b');
    ctx.fillStyle = more.opt.contrast ? DANGER : g;
    ctx.fill();
    ctx.strokeStyle = more.opt.contrast ? '#ffffff' : mix(colors.accent, 0.5);
    ctx.lineWidth = more.opt.contrast ? 3 : 2;
    ctx.stroke();
  }
  // Starker Kontrast: alles, was wehtut, ist rot mit weissem Rand
  const DANGER = '#ff2342';
  function dangerRing(o) {
    const cx = wx(o.x + 0.5), cy = wy(o.y + 0.5 + (o.ax === undefined ? 0 : riseNow(o)));
    ctx.save(); ctx.lineWidth = 7; ctx.strokeStyle = '#ffffff'; ctx.beginPath(); ctx.arc(cx, cy, TS * 0.47, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = DANGER; ctx.stroke(); ctx.restore();
  }

  const ORB_COLORS = { orb: '#ffe14a', orbPink: '#ff6fd1', gorb: '#4aa8ff', orbGreen: '#5dff6a', orbBlack: '#ffffff', orbDash: '#ff8a3b', orbSwitch: '#ffffff' };
  // Wechsel-Blöcke: Farbe A (am Anfang fest) und Farbe B
  const SWITCH = { blockA: '#ff9b3b', blockB: '#3bd8ff' };
  const switchState = () => (game.scene !== 'editor' && game.state ? game.state.sw : 0);
  /** Ring oder Sprungfeld schon benutzt (von einer der beiden Figuren)? */
  function isUsed(o) { const s = game.state; return !!s && (s.used.has(o.id) || (!!s.twin && s.twin.used.has(o.id))); }
  function drawOrb(o, pulse) {
    const cx = wx(o.x + 0.5), cy = wy(o.y + 0.5);
    const used = isUsed(o);
    const col = ORB_COLORS[o.type];
    const black = o.type === 'orbBlack';
    ctx.save();
    ctx.globalAlpha = used ? 0.35 : 1;
    ctx.shadowColor = black ? '#ffffff' : col; ctx.shadowBlur = 20;
    ctx.fillStyle = black ? '#111118' : col;
    ctx.beginPath(); ctx.arc(cx, cy, TS * 0.32, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath(); ctx.arc(cx - 4, cy - 4, TS * 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, TS * (0.5 + pulse * 0.12), 0, Math.PI * 2); ctx.stroke();
    if (o.type === 'orbSwitch') {
      // Wechsel-Ring: zwei Hälften, die aktive Farbe leuchtet stärker
      const on = switchState();
      [[SWITCH.blockA, Math.PI / 2, 0], [SWITCH.blockB, -Math.PI / 2, 1]].forEach(([c1, from, k]) => {
        ctx.fillStyle = c1; ctx.globalAlpha = used ? 0.35 : on === k ? 1 : 0.55;
        ctx.beginPath(); ctx.arc(cx, cy, TS * 0.32, from, from + Math.PI); ctx.fill();
      });
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, cy - TS * 0.32); ctx.lineTo(cx, cy + TS * 0.32); ctx.stroke();
    }
    if (o.type === 'orbDash') {
      // Sprint-Ring: Pfeile zeigen, dass es geradeaus geht
      const k = (time * 2) % 1;
      ctx.strokeStyle = '#3a1400'; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx - 5, cy - 7); ctx.lineTo(cx + 4, cy); ctx.lineTo(cx - 5, cy + 7); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 3;
      for (let i = 0; i < 2; i++) {
        const x = cx + TS * (0.72 + ((k + i * 0.5) % 1) * 0.6);
        ctx.globalAlpha = (used ? 0.35 : 1) * (1 - ((k + i * 0.5) % 1));
        ctx.beginPath(); ctx.moveTo(x - 4, cy - 6); ctx.lineTo(x + 3, cy); ctx.lineTo(x - 4, cy + 6); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawPad(o) {
    const cx = wx(o.x + 0.5), by = wy(o.y);
    const pink = o.type === 'padPink';
    const col = pink ? '#ff6fd1' : o.type === 'padBlue' ? '#4aa8ff' : '#ffe14a';
    ctx.save();
    ctx.shadowColor = col; ctx.shadowBlur = 16;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(cx, by, TS * 0.42, TS * (pink ? 0.15 : 0.2), 0, Math.PI, 0);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = pink ? 'rgba(255,111,209,0.25)' : o.type === 'padBlue' ? 'rgba(74,168,255,0.3)' : 'rgba(255,225,74,0.25)';
    const h = (time * 2 % 1) * TS * 0.8;
    ctx.fillRect(cx - TS * 0.3, by - h, TS * 0.6, 3);
  }

  /** Wechsel-Block: fest = gefüllt, durchlässig = nur gestrichelter Umriss. */
  function drawSwitchBlock(o, pulse) {
    const x = wx(o.x), y = wy(o.y + 1), col = SWITCH[o.type], on = E.solid(o.type, { sw: switchState() });
    ctx.save();
    if (on) {
      ctx.fillStyle = 'rgba(8,6,20,0.75)'; ctx.fillRect(x, y, TS, TS);
      ctx.globalAlpha = 0.45 + pulse * 0.2; ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(x + TS / 2, y + 7); ctx.lineTo(x + TS - 7, y + TS / 2); ctx.lineTo(x + TS / 2, y + TS - 7); ctx.lineTo(x + 7, y + TS / 2); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1; ctx.lineWidth = 3;
    } else { ctx.globalAlpha = 0.45; ctx.lineWidth = 2; ctx.setLineDash([6, 7]); }
    ctx.strokeStyle = col;
    ctx.beginPath();
    if (!o.n.up) { ctx.moveTo(x, y + 1.5); ctx.lineTo(x + TS, y + 1.5); }
    if (!o.n.down) { ctx.moveTo(x, y + TS - 1.5); ctx.lineTo(x + TS, y + TS - 1.5); }
    if (!o.n.left) { ctx.moveTo(x + 1.5, y); ctx.lineTo(x + 1.5, y + TS); }
    if (!o.n.right) { ctx.moveTo(x + TS - 1.5, y); ctx.lineTo(x + TS - 1.5, y + TS); }
    ctx.stroke();
    ctx.restore();
  }
  /** Wechsel-Feld: flacher Schalter in beiden Farben. */
  function drawSwitchPad(o) {
    const x = wx(o.x + 0.08), y = wy(o.y), w = TS * 0.84, used = isUsed(o), h = used ? 4 : 9, on = switchState();
    ctx.save();
    [[SWITCH.blockA, 0], [SWITCH.blockB, 1]].forEach(([c1, k]) => {
      ctx.fillStyle = c1; ctx.globalAlpha = on === k ? 1 : 0.55;
      ctx.shadowColor = c1; ctx.shadowBlur = on === k ? 14 : 0;
      ctx.fillRect(x + k * w / 2, y - h, w / 2, h);
    });
    ctx.shadowBlur = 0; ctx.globalAlpha = 1; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(x, y - h, w, h);
    ctx.restore();
  }
  /** Aufwind (Geysir) oder Fallwind: aufsteigende Streifen, unten eine Düse. */
  function drawWind(o, colors) {
    const up = o.type === 'windUp', x = wx(o.x), y = wy(o.y + 1), hot = fx.groundStyle === 5 && game.scene !== 'editor';
    const col = up ? (hot ? '#ffb347' : '#bff4ff') : '#b9a0ff';
    ctx.save();
    ctx.globalAlpha = 0.13; ctx.fillStyle = col; ctx.fillRect(x, y, TS, TS);
    ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.rect(x, y, TS, TS); ctx.clip();
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const px = x + TS * (0.18 + i * 0.32), t = ((time * (1.7 + i * 0.35) + (o.x * 3 + i * 5) * 0.137 + (up ? -o.y : o.y)) % 1 + 1) % 1;
      const py = up ? y + TS * (1 - t) : y + TS * t;
      for (const k of [-1, 0, 1]) { ctx.moveTo(px, py + k * TS); ctx.lineTo(px, py + k * TS + (up ? 13 : -13)); }
    }
    ctx.stroke();
    ctx.restore();
    if (up && !o.n.down && !o.n.left && game.scene !== 'editor') {
      // Düse am Boden über die ganze Breite des Windfelds
      let w = 1; while (game.level.windAt && game.level.windAt.has((o.x + w) + ',' + o.y)) w++;
      ctx.fillStyle = INK; roundRect(x - 4, wy(o.y) - 6, w * TS + 8, 8, 4); ctx.fill();
      ctx.fillStyle = col; ctx.globalAlpha = 0.9; roundRect(x + 2, wy(o.y) - 4, w * TS - 4, 3, 1.5); ctx.fill(); ctx.globalAlpha = 1;
    }
  }

  /** Sägeblatt: dreht sich nur in der Zeichnung. */
  /** Wie weit ist ein bewegtes Objekt gerade oben (Kacheln)? Im Editor steht alles an seinem Platz. */
  function riseNow(o) {
    if (game.scene === 'editor' || !game.state) return 0;
    // Wer im Infinity-Rennen raus ist, schaut einem anderen zu: dann zählt dessen Position
    return E.rise(o, game.race && game.infinite && game.state.dead && game.deathTimer <= 0 ? camX + PLAYER_SCREEN_X : game.state.x);
  }
  /** Lift: Messingplatte auf zwei Schienen; der Pfeil zeigt, wohin sie einen trägt. */
  function drawLift(o, colors, pulse) {
    const up = riseNow(o), x = wx(o.x), base = wy(o.y + 1), y = base - up * TS, editor = game.scene === 'editor', H = C.LIFT_H * TS;
    if (!o.n.down && (!o.n.left || !o.n.right)) {
      // Schiene an den Enden des Stücks
      ctx.globalAlpha = 0.35; ctx.strokeStyle = colors.accent; ctx.lineWidth = 3; ctx.setLineDash([5, 5]);
      ctx.beginPath();
      if (!o.n.left) { ctx.moveTo(x + 7, base + TS); ctx.lineTo(x + 7, base - H); }
      if (!o.n.right) { ctx.moveTo(x + TS - 7, base + TS); ctx.lineTo(x + TS - 7, base - H); }
      ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    }
    if (editor && !o.n.up) { ctx.globalAlpha = 0.3; ctx.strokeStyle = '#ffcf6b'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y - H + 1, TS - 2, TS - 2); ctx.globalAlpha = 1; }
    ctx.fillStyle = '#3a2410'; ctx.fillRect(x, y, TS, TS);
    ctx.fillStyle = '#b87a2a'; ctx.fillRect(x, y + (o.n.up ? 0 : 7), TS, TS - (o.n.up ? 0 : 7) - (o.n.down ? 0 : 5));
    if (!o.n.up) { ctx.fillStyle = '#ffe0a0'; ctx.fillRect(x, y, TS, 6); }
    // Pfeil: hinauf oder hinunter
    const d = o.type === 'liftUp' ? 1 : -1, cx = x + TS / 2, cy = y + TS / 2 + 2;
    ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.globalAlpha = 0.75 + pulse * 0.25;
    ctx.beginPath(); ctx.moveTo(cx - 9, cy + d * 5); ctx.lineTo(cx, cy - d * 5); ctx.lineTo(cx + 9, cy + d * 5); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.strokeStyle = '#ffcf6b'; ctx.lineWidth = 3;
    ctx.beginPath();
    if (!o.n.up) { ctx.moveTo(x, y + 1.5); ctx.lineTo(x + TS, y + 1.5); }
    if (!o.n.down) { ctx.moveTo(x, y + TS - 1.5); ctx.lineTo(x + TS, y + TS - 1.5); }
    if (!o.n.left) { ctx.moveTo(x + 1.5, y); ctx.lineTo(x + 1.5, y + TS); }
    if (!o.n.right) { ctx.moveTo(x + TS - 1.5, y); ctx.lineTo(x + TS - 1.5, y + TS); }
    ctx.stroke();
  }
  /** Pendelsäge: hängt an einer Kette und fährt auf und ab. */
  function drawMovingSaw(o, colors) {
    const up = riseNow(o), cx = wx(o.x + 0.5), H = C.LIFT_H * TS, y0 = wy(o.y + 0.5);
    ctx.save();
    ctx.globalAlpha = 0.4; ctx.strokeStyle = '#ffcf6b'; ctx.lineWidth = 3; ctx.setLineDash([2, 6]);
    ctx.beginPath(); ctx.moveTo(cx, y0); ctx.lineTo(cx, y0 - H); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalAlpha = 1; ctx.translate(0, -up * TS);
    drawSaw(o, colors);
    ctx.fillStyle = o.type === 'sawUp' ? '#ffcf6b' : '#ff6a4a'; ctx.beginPath(); ctx.arc(cx, y0, TS * 0.13, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function drawSaw(o, colors) {
    const cx = wx(o.x + 0.5), cy = wy(o.y + 0.5), r = TS * 0.46;
    ctx.save();
    ctx.translate(cx, cy);
    if (fx.groundStyle === 8 && game.scene !== 'editor') { if (o.ax === undefined) SC.urchin(ctx, r, time + o.x); else SC.puffer(ctx, r * 1.05, time + o.x); ctx.restore(); return; }
    if (fx.groundStyle === 15 && game.scene !== 'editor') { SC.asteroid(ctx, r * 1.06, time, o.x + o.y * 3); ctx.restore(); return; }      // Weltall: Asteroid
    ctx.rotate(time * 7 + o.x);
    ctx.fillStyle = '#16161f'; ctx.strokeStyle = mix(colors.accent, 0.4); ctx.lineWidth = 2;
    ctx.beginPath();
    const n = 10;
    for (let i = 0; i < n * 2; i++) {
      const a = i * Math.PI / n, rr = i % 2 ? r * 0.72 : r;
      if (i === 0) ctx.moveTo(rr, 0); else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = colors.accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = colors.accent;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.12, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  const PORTAL_STYLE = {
    ship: ['#ff5ec8', 'Rakete'], cube: ['#7dff9a', 'Würfel'],
    gravUp: ['#ffd84a', '↑'], gravDown: ['#4aa8ff', '↓'],
    miniPortal: ['#ff9b3b', 'Mini'], bigPortal: ['#5ee6ff', 'Gross'],
    ball: ['#ff5a3b', 'Kugel'], ufo: ['#c77dff', 'Ufo'], wave: ['#2fffd0', 'Welle'],
    robot: ['#e8e8ff', 'Roboter'], spider: ['#6f7dff', 'Spinne'], swing: ['#ffb347', 'Schaukel'],
    twinPortal: ['#ff8ae0', 'Doppel'], soloPortal: ['#8ad8ff', 'Einzel'],
    teleIn: ['#00d0ff', 'Teleport'], teleOut: ['#ff7a00', 'Ausgang'],
  };
  const SPEED_STYLE = { speed1: ['#ffb03b', 1], speed2: ['#5ee6ff', 2], speed3: ['#7dff9a', 3], speed4: ['#ff5ec8', 4] };
  /** Tempo-Portal: Rahmen mit 1–4 Pfeilen. */
  function drawSpeed(o) {
    const st = SPEED_STYLE[o.type];
    const cx = wx(o.x + 0.5), cy = wy(o.y + 0.5);
    ctx.save();
    ctx.shadowColor = st[0]; ctx.shadowBlur = 18;
    ctx.strokeStyle = st[0]; ctx.lineWidth = 4;
    roundRect(cx - TS * 0.55, cy - TS * 1.1, TS * 1.1, TS * 2.2, 12); ctx.stroke();
    ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const n = st[1], gap = TS * 0.22, x0 = cx - (n - 1) * gap / 2;
    const shift = ((time * 3) % 1) * 4;
    for (let i = 0; i < n; i++) {
      const x = x0 + i * gap + shift - 2;
      ctx.beginPath(); ctx.moveTo(x - 6, cy - 12); ctx.lineTo(x + 4, cy); ctx.lineTo(x - 6, cy + 12); ctx.stroke();
    }
    ctx.restore();
  }
  function drawPortal(o) {
    if (SPEED_STYLE[o.type]) { drawSpeed(o); return; }
    const cx = wx(o.x + 0.5), cy = wy(o.y + 0.5);
    const st = PORTAL_STYLE[o.type];
    ctx.save();
    if (E.FULL_PORTALS[o.type]) {
      // Spielmodus-Portal wirkt über die ganze Höhe: feiner Lichtvorhang zeigt das
      const top = wy(C.ROOF), bot = wy(0), w = TS * 0.34;
      const g = ctx.createLinearGradient(cx - w, 0, cx + w, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.5, st[0]);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = 0.16 + 0.06 * Math.sin(time * 4 + o.x);
      ctx.fillStyle = g;
      ctx.fillRect(cx - w, top, w * 2, bot - top);
      ctx.globalAlpha = 1;
    }
    ctx.shadowColor = st[0]; ctx.shadowBlur = 24;
    ctx.strokeStyle = st[0];
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(cx, cy, TS * 0.42, TS * 1.5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.6;
    const k = (time * 1.5) % 1;
    ctx.beginPath(); ctx.ellipse(cx, cy, TS * 0.42 * k, TS * 1.5 * k, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    // kleines Bild des Modus im Portal
    if (E.MODE_PORTALS[o.type]) {
      ctx.save();
      ctx.globalAlpha = 0.9;
      drawAvatar(o.x + 0.5 - 0.24, o.y + 0.5 - 0.24, 0, o.type, 1, [st[0], '#ffffff'], false, 0.48);
      ctx.restore();
    } else if (o.type === 'twinPortal' || o.type === 'soloPortal') {
      const two = o.type === 'twinPortal';
      drawAvatar(o.x + 0.3, o.y + (two ? 0.62 : 0.3), 0, 'cube', 1, [st[0], '#ffffff'], false, 0.4);
      if (two) drawAvatar(o.x + 0.3, o.y - 0.02, 0, 'cube', -1, ['#ffffff', st[0]], false, 0.4);
    }
    ctx.textAlign = 'center';
    outlinedText(st[1], cx, cy - TS * 1.75, 14, st[0], 4);
  }

  /** Stern (Extra-Sprung), Schlüssel und Tor der Welt 12. */
  function starPath(cx, cy, r, rot) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.48 : r; ctx.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } ctx.closePath(); }
  function drawStar(o) {
    if (isUsed(o)) return;
    const cx = wx(o.x + 0.5), cy = wy(o.y + 0.5) + Math.sin(time * 3.4 + o.x) * 3, p = 1 + Math.sin(time * 6 + o.x) * 0.06;
    ctx.save(); ctx.lineJoin = 'round';
    ctx.shadowColor = '#7af0ff'; ctx.shadowBlur = 18; ctx.fillStyle = '#e8fdff'; ctx.strokeStyle = '#1a6ab0'; ctx.lineWidth = 3.5;
    starPath(cx, cy, TS * 0.42 * p, Math.sin(time * 2 + o.x) * 0.25); ctx.stroke(); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#5ee6ff'; starPath(cx, cy, TS * 0.2 * p, Math.sin(time * 2 + o.x) * 0.25); ctx.fill();
    ctx.restore();
  }
  function keyShape(cx, cy, s, rot) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(s, s); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    [['#5a3a00', 0.36], ['#ffd84a', 0.17]].forEach((q) => { ctx.strokeStyle = q[0]; ctx.lineWidth = q[1]; ctx.beginPath(); ctx.arc(-0.42, 0, 0.27, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-0.14, 0); ctx.lineTo(0.66, 0); ctx.moveTo(0.38, 0); ctx.lineTo(0.38, 0.27); ctx.moveTo(0.62, 0); ctx.lineTo(0.62, 0.3); ctx.stroke(); });
    ctx.restore();
  }
  function drawKey(o) {
    if (isUsed(o)) return;
    const cx = wx(o.x + 0.5), cy = wy(o.y + 0.5) + Math.sin(time * 3 + o.x) * 4;
    ctx.save(); ctx.shadowColor = '#ffd84a'; ctx.shadowBlur = 20; ctx.globalAlpha = 0.35; ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(cx, cy, TS * 0.4, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    keyShape(cx, cy, TS * 0.52, -0.5 + Math.sin(time * 2.2) * 0.15);
    drawSparkle(cx + TS * 0.4, cy - TS * 0.34, TS * 0.18 * Math.abs(Math.sin(time * 3)), 1);
  }
  const gateOpen = (o) => game.scene !== 'editor' && !!game.state && !E.solid('gate', game.state, o);
  const gateMove = new Map();      // Tor (Spalte) → wie weit es offen ist (0–1), nur fürs Bild
  function drawGate(o, colors) {
    // jedes zusammenhängende Tor nur einmal zeichnen, vom untersten Stück aus
    // (drawn = Objekte der Karte, die gerade gezeichnet wird: im Editor ist das nicht game.level; ohne Nummer = Vorschau am Zeiger)
    const at = (i) => (o.id === undefined ? undefined : drawn[i]), under = at(o.id - 1);
    if (under && under.type === 'gate' && under.x === o.x && under.y === o.y - 1) return;
    let top = o.y + 1;
    for (let i = o.id + 1; at(i) && at(i).type === 'gate' && at(i).x === o.x && at(i).y === top; i++) top++;
    const open = gateOpen(o), key = o.x + ',' + o.y, was = gateMove.has(key) ? gateMove.get(key) : open ? 1 : 0, now = Math.max(0, Math.min(1, was + (open ? 0.07 : -0.2)));
    if (gateMove.size > 60) gateMove.clear();
    gateMove.set(key, now);
    const x = wx(o.x), y0 = wy(o.y), y1 = wy(top), H = (y0 - y1) / 2, e = now * now * (3 - 2 * now), slide = H * 0.86 * e, col = open ? '#7dff9a' : '#ff5a6e';
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(x, y1, TS, y0 - y1);
    [[y1 - slide, 1], [y1 + H + slide, -1]].forEach(([y, d]) => {
      ctx.save(); ctx.beginPath(); ctx.rect(x - 4, y1, TS + 8, y0 - y1); ctx.clip();
      ctx.fillStyle = '#39405e'; ctx.fillRect(x, y, TS, H); ctx.fillStyle = '#4d5680'; ctx.fillRect(x + 5, y, TS - 10, H);
      ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 5; ctx.beginPath(); for (let q = 0; q < H; q += 26) { ctx.moveTo(x + 5, y + q + 14); ctx.lineTo(x + TS - 5, y + q); } ctx.save(); ctx.beginPath(); ctx.rect(x + 5, y, TS - 10, H); ctx.clip(); ctx.globalAlpha = 0.28; ctx.beginPath(); for (let q = -20; q < H + 20; q += 26) { ctx.moveTo(x + 2, y + q + 16); ctx.lineTo(x + TS - 2, y + q); } ctx.stroke(); ctx.restore();
      ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.strokeRect(x + 1.5, y + 1.5, TS - 3, H - 3);
      const edge = d > 0 ? y + H : y; ctx.shadowColor = col; ctx.shadowBlur = 14; ctx.fillStyle = col; ctx.fillRect(x, edge - 2, TS, 4);
      ctx.restore();
    });
    if (e < 0.5) { ctx.globalAlpha = 1 - e * 2; const cy = y1 + H; ctx.fillStyle = '#141a30'; ctx.strokeStyle = col; ctx.lineWidth = 3; roundRect(x - 5, cy - 19, TS + 10, 38, 9); ctx.fill(); ctx.stroke(); keyShape(x + TS / 2, cy, TS * 0.36, -Math.PI / 2); }
    ctx.restore();
  }
  /** Marke im Editor: hier beginnt (Pfeile) oder endet (durchgestrichen) die Schwerelosigkeit. */
  function drawZeroMark(o) {
    const x = wx(o.x), y = wy(o.y + 1), inn = o.type === 'zeroIn';
    ctx.save();
    ctx.fillStyle = inn ? '#3a5ad0' : '#8a3a2a'; ctx.strokeStyle = inn ? '#bfe8ff' : '#ffb0a0'; ctx.lineWidth = 3; ctx.fillRect(x + 4, y + 4, TS - 8, TS - 8); ctx.strokeRect(x + 4, y + 4, TS - 8, TS - 8);
    ctx.strokeStyle = '#ffffff'; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x + TS * 0.35, y + TS * 0.68); ctx.lineTo(x + TS * 0.35, y + TS * 0.3); ctx.moveTo(x + TS * 0.24, y + TS * 0.42); ctx.lineTo(x + TS * 0.35, y + TS * 0.3); ctx.lineTo(x + TS * 0.46, y + TS * 0.42); ctx.moveTo(x + TS * 0.66, y + TS * 0.32); ctx.lineTo(x + TS * 0.66, y + TS * 0.7); ctx.moveTo(x + TS * 0.55, y + TS * 0.58); ctx.lineTo(x + TS * 0.66, y + TS * 0.7); ctx.lineTo(x + TS * 0.77, y + TS * 0.58); ctx.stroke();
    if (!inn) { ctx.strokeStyle = '#ff5a4a'; ctx.beginPath(); ctx.moveTo(x + 7, y + TS - 7); ctx.lineTo(x + TS - 7, y + 7); ctx.stroke(); }
    ctx.restore();
  }
  /** Schwerelos-Zonen als [Anfang, Ende]. */  /** Schwerelos-Zonen als [Anfang, Ende]. */
  function zeroZones(level) {
    if (level.zeroN === level.objects.length) return level.zeros;
    const out = []; let from = null;
    level.objects.forEach((o) => { if (o.type === 'zeroIn') { if (from === null) from = o.x + 0.5; } else if (o.type === 'zeroOut' && from !== null) { out.push([from, o.x + 0.5]); from = null; } });
    if (from !== null) out.push([from, level.length]);
    level.zeros = out; level.zeroN = level.objects.length;
    return out;
  }
  function drawZero(level, left, right) {
    zeroZones(level).forEach(([a, b]) => {
      if (b < left || a > right) return;
      const x0 = Math.max(wx(a), -20), x1 = Math.min(wx(b), viewW + 20), y0 = wy(C.ROOF), y1 = wy(0);
      ctx.save();
      const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(120,200,255,0.20)'); g.addColorStop(0.5, 'rgba(160,120,255,0.07)'); g.addColorStop(1, 'rgba(120,200,255,0.20)'); ctx.fillStyle = g; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
      // schwebende Ringe und Pfeile hinauf und hinunter
      ctx.strokeStyle = 'rgba(190,230,255,0.42)'; ctx.lineWidth = 2;
      for (let k = Math.floor(a / 4); k * 4 < b; k++) { const X = wx(k * 4 + 2 + Math.sin(k * 5.1) * 1.2); if (X < x0 - 20 || X > x1 + 20) continue; const up = k % 2 ? 1 : -1, q = ((time * 0.12 + k * 0.37) % 1 + 1) % 1, Y = up > 0 ? y1 - q * (y1 - y0) : y0 + q * (y1 - y0); ctx.globalAlpha = Math.sin(q * Math.PI); ctx.beginPath(); ctx.arc(X, Y, 5 + (k % 3) * 2, 0, Math.PI * 2); ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.lineWidth = 3; ctx.setLineDash([10, 9]); ctx.lineDashOffset = -time * 24; ctx.strokeStyle = 'rgba(190,240,255,0.8)';
      [wx(a), wx(b)].forEach((X) => { ctx.beginPath(); ctx.moveTo(X, y0); ctx.lineTo(X, y1); ctx.stroke(); });
      ctx.setLineDash([]); ctx.restore();
      if (wx(a) > 0 && wx(a) < viewW) { ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; outlinedText('Schwerelos', wx(a) + 4, y0 + 26, 14, '#bfe8ff', 4); }
    });
  }
  /** Um die Figur: ein Satellit pro Stern, dazu der gefundene Schlüssel, solange noch ein Tor auf ihn wartet. */
  function drawCarry(b) {
    const cx = wx(b.x + b.size / 2), cy = wy(b.y + b.size / 2);
    for (let i = 0; i < b.star; i++) { const a = time * 3.4 + i * Math.PI * 2 / b.star, r = TS * (0.92 + 0.05 * Math.sin(time * 5)), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.62; ctx.save(); ctx.shadowColor = '#7af0ff'; ctx.shadowBlur = 10; ctx.fillStyle = '#e8fdff'; ctx.strokeStyle = '#1a6ab0'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; starPath(x, y, TS * 0.2, a); ctx.stroke(); ctx.fill(); ctx.restore(); }
    if (b.key && !b.isTwin && game.level.objects.some((o) => o.type === 'gate' && o.need === b.key && o.x > b.x - 1)) keyShape(cx - TS * 1.05, cy - TS * 0.55 + Math.sin(time * 4) * 4, TS * 0.36, -0.4);
  }
  function drawCoin(o) {
    if (game.state && game.state.coins.has(o.id)) return;
    if (game.mod && game.mod.coin && game.scene !== 'editor') { game.mod.coin(o, ctx, wx(o.x + 0.5), wy(o.y + 0.5), time); return; }
    const cx = wx(o.x + 0.5), cy = wy(o.y + 0.5) + Math.sin(time * 3 + o.x) * 3;
    if (game.level && game.level.def.loot && game.scene !== 'editor') {
      // Fest-Level: Sammelsachen statt Münzen
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.sin(time * 2.4 + o.x) * 0.16);
      FB.loot(ctx, game.level.def.loot, TS * 0.36, o.x, time);
      ctx.restore();
      return;
    }
    const sx = Math.abs(Math.cos(time * 2.5));
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(Math.max(0.15, sx), 1);
    ctx.shadowColor = '#ffd84a'; ctx.shadowBlur = 18;
    ctx.fillStyle = '#ffd84a';
    ctx.beginPath(); ctx.arc(0, 0, TS * 0.34, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#b88a00'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, TS * 0.22, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    // Glitzern: zwei kleine Sterne, die abwechselnd aufleuchten
    for (let i = 0; i < 2; i++) {
      const ph = (time * 1.3 + i * 0.5 + o.x * 0.37) % 1;
      if (ph > 0.4) continue;
      const k = Math.sin(ph / 0.4 * Math.PI);
      const a = o.x * 1.7 + i * 2.6;
      drawSparkle(cx + Math.cos(a) * TS * 0.42, cy + Math.sin(a) * TS * 0.42, TS * 0.16 * k, k);
    }
  }

  function drawSparkle(x, y, r, alpha) {
    if (r < 0.5) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.25, y - r * 0.25); ctx.lineTo(x + r, y); ctx.lineTo(x + r * 0.25, y + r * 0.25);
    ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.25, y + r * 0.25); ctx.lineTo(x - r, y); ctx.lineTo(x - r * 0.25, y - r * 0.25);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawEnd(colors) {
    const x = wx(game.level.length);
    if (x > viewW + 50) return;
    const g = ctx.createLinearGradient(x, 0, x + 160, 0);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 160, groundY);
    ctx.fillStyle = colors.accent;
    ctx.fillRect(x - 3, 0, 4, groundY);
  }

  let avatarFace = 0;   // Gesicht des Würfels, der gerade gezeichnet wird
  function drawCubeShape(size, cols, face) {
    cubeOn(ctx, size, cols, face === undefined ? avatarFace : face);
  }
  /** Würfel mit einem der Gesichter auf einen Canvas zeichnen (Mitte = 0,0). */
  // Farben fürs Selbermalen; 0 und 1 sind die Farben des Würfels
  const PALETTE = ['', '', '#17122e', '#ffffff', '#9aa0b8', '#ff4a4a', '#ff9b3b', '#ffe14a', '#7dff6a', '#1f9a4a', '#5ee6ff', '#3b6bff', '#a45cff', '#ff7ac8', '#ffcfa0', '#8a5230'];
  const pixels = new Map();
  /** Würfel mit selbst gemaltem Bild (144 Zeichen, siehe js/malen.js). */
  function pixelCube(c, size, cols, face) {
    const key = face + cols[0] + cols[1]; let im = pixels.get(key);
    if (!im) {
      if (pixels.size > 40) pixels.clear();
      im = document.createElement('canvas'); im.width = im.height = 96;
      const q = im.getContext('2d'); q.fillStyle = cols[0]; q.fillRect(0, 0, 96, 96);
      for (let i = 0; i < 144; i++) { const k = parseInt(face[i], 16) || 0; if (!k) continue; q.fillStyle = k === 1 ? cols[1] : PALETTE[k]; q.fillRect((i % 12) * 8, Math.floor(i / 12) * 8, 8, 8); }
      pixels.set(key, im);
    }
    const h = size / 2; c.drawImage(im, -h, -h, size, size);
    c.strokeStyle = '#000'; c.lineWidth = Math.max(1.5, size / 14); c.lineJoin = 'round'; c.strokeRect(-h, -h, size, size);
  }
  /** Eigenes Gesicht: das selbst gemalte, wenn eines angezogen ist. */
  const myFace = () => (more.mal.use && more.mal.pics[more.mal.use - 1].p) || save.icon;
  function cubeOn(c, size, cols, face) {
    if (typeof face === 'string') { pixelCube(c, size, cols, face); return; }
    const h = size / 2, lw = Math.max(1.5, size / 14);
    c.fillStyle = cols[0];
    c.strokeStyle = '#000';
    c.lineWidth = lw;
    c.lineJoin = 'round';
    c.beginPath(); c.rect(-h, -h, size, size); c.fill(); c.stroke();
    const i = size * 0.2, w = size - 2 * i;
    c.fillStyle = cols[1];
    c.fillRect(-h + i, -h + i, w, w);
    c.strokeRect(-h + i, -h + i, w, w);
    const e = size * 0.12;
    const eyes = (y, hh) => { c.fillRect(-size * 0.2 - e / 2, y, e, hh); c.fillRect(size * 0.2 - e / 2, y, e, hh); };
    c.fillStyle = '#000';
    switch (face) {
      case 1:   // Zyklop
        c.fillRect(-e, -size * 0.16, e * 2, e * 1.8);
        c.fillStyle = cols[0]; c.fillRect(-e * 0.4, -size * 0.1, e * 0.8, e * 0.8); c.fillStyle = '#000';
        c.fillRect(-size * 0.12, size * 0.14, size * 0.24, e * 0.6);
        break;
      case 2:   // Visier
        c.fillRect(-size * 0.27, -size * 0.12, size * 0.54, e * 1.2);
        c.fillStyle = cols[0]; c.fillRect(size * 0.08, -size * 0.1, e * 0.9, e * 0.6); c.fillStyle = '#000';
        break;
      case 3:   // fröhlich
        eyes(-size * 0.14, e * 1.4);
        c.lineWidth = lw * 1.3; c.beginPath(); c.arc(0, size * 0.02, size * 0.16, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
        break;
      case 4:   // müde
        eyes(-size * 0.06, e * 0.5);
        c.fillRect(-size * 0.08, size * 0.14, size * 0.16, e * 0.6);
        break;
      case 5:   // grimmig
        eyes(-size * 0.08, e * 1.2);
        c.lineWidth = lw * 1.2; c.beginPath();
        c.moveTo(-size * 0.28, -size * 0.2); c.lineTo(-size * 0.1, -size * 0.12);
        c.moveTo(size * 0.28, -size * 0.2); c.lineTo(size * 0.1, -size * 0.12); c.stroke();
        c.fillRect(-size * 0.14, size * 0.16, size * 0.28, e * 0.6);
        break;
      case 6:   // Roboter
        c.fillRect(-size * 0.25, -size * 0.16, e * 1.3, e * 1.3); c.fillRect(size * 0.25 - e * 1.3, -size * 0.16, e * 1.3, e * 1.3);
        for (let k = 0; k < 4; k++) c.fillRect(-size * 0.18 + k * size * 0.11, size * 0.08, size * 0.05, size * 0.14);
        break;
      case 7:   // staunend
        c.beginPath(); c.arc(-size * 0.17, -size * 0.08, e * 0.7, 0, Math.PI * 2); c.arc(size * 0.17, -size * 0.08, e * 0.7, 0, Math.PI * 2); c.fill();
        c.lineWidth = lw; c.beginPath(); c.arc(0, size * 0.15, e * 0.7, 0, Math.PI * 2); c.stroke();
        break;
      case 8: { // Schachbrett
        const q = w / 3;
        c.fillStyle = cols[0];
        for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if ((a + b) % 2 === 0) c.fillRect(-h + i + a * q, -h + i + b * q, q, q);
        c.strokeRect(-h + i, -h + i, w, w);
        break;
      }
      case 9:   // Streifen
        c.save(); c.beginPath(); c.rect(-h + i, -h + i, w, w); c.clip();
        c.fillStyle = cols[0];
        for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(k * size * 0.16 - size * 0.3, -size * 0.3); c.lineTo(k * size * 0.16 - size * 0.22, -size * 0.3); c.lineTo(k * size * 0.16 + size * 0.38, size * 0.3); c.lineTo(k * size * 0.16 + size * 0.3, size * 0.3); c.fill(); }
        c.restore(); c.strokeRect(-h + i, -h + i, w, w);
        break;
      case 10:  // Raute
        c.fillStyle = cols[0];
        c.beginPath(); c.moveTo(0, -size * 0.26); c.lineTo(size * 0.26, 0); c.lineTo(0, size * 0.26); c.lineTo(-size * 0.26, 0); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#000'; c.fillRect(-e / 2, -e / 2, e, e);
        break;
      case 11:  // Ring
        c.lineWidth = lw * 1.6; c.beginPath(); c.arc(0, 0, size * 0.17, 0, Math.PI * 2); c.stroke();
        break;
      case 12:  // Stern
        c.beginPath();
        for (let k = 0; k < 8; k++) { const r = k % 2 ? size * 0.09 : size * 0.26, a = k * Math.PI / 4 - Math.PI / 2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        c.closePath(); c.fill();
        break;
      case 13:  // Katze
        c.fillStyle = cols[0];
        c.beginPath(); c.moveTo(-h, -h); c.lineTo(-h + size * 0.3, -h); c.lineTo(-h + size * 0.08, -h - size * 0.24); c.closePath(); c.fill(); c.stroke();
        c.beginPath(); c.moveTo(h, -h); c.lineTo(h - size * 0.3, -h); c.lineTo(h - size * 0.08, -h - size * 0.24); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#000'; eyes(-size * 0.12, e * 1.3);
        c.lineWidth = lw * 0.8; c.beginPath();
        c.moveTo(-size * 0.06, size * 0.12); c.lineTo(0, size * 0.17); c.lineTo(size * 0.06, size * 0.12); c.stroke();
        break;
      case 14:  // Plus
        c.fillRect(-size * 0.06, -size * 0.24, size * 0.12, size * 0.48); c.fillRect(-size * 0.24, -size * 0.06, size * 0.48, size * 0.12);
        break;
      case 15:  // Krone
        c.fillStyle = '#ffd84a';
        c.beginPath(); c.moveTo(-h * 0.8, -h); c.lineTo(-h * 0.8, -h - size * 0.26); c.lineTo(-h * 0.4, -h - size * 0.1); c.lineTo(0, -h - size * 0.3);
        c.lineTo(h * 0.4, -h - size * 0.1); c.lineTo(h * 0.8, -h - size * 0.26); c.lineTo(h * 0.8, -h); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#000'; eyes(-size * 0.12, e * 1.6);
        c.fillRect(-size * 0.16, size * 0.14, size * 0.32, e * 0.7);
        break;
      default:
        if (face >= 16) { CO.face(c, face, size, cols, h, lw, e, eyes); break; }
        // klassisch
        eyes(-size * 0.12, e * 1.6);
        c.fillRect(-size * 0.16, size * 0.14, size * 0.32, e * 0.7);
    }
  }

  /** Leuchtende Spur aus den letzten Positionen. */
  function drawTrail(t, s, cols, face) {
    if (!t || t.length < 2 || game.state.dead) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = cols[0];
    if (s.mode === 'wave') {
      // Welle: scharfe Zickzack-Linie
      ctx.lineJoin = 'miter';
      ctx.shadowColor = cols[0]; ctx.shadowBlur = 12;
      ctx.lineWidth = Math.max(3, TS * s.size * 0.16);
      ctx.beginPath();
      ctx.moveTo(wx(t[0].x), wy(t[0].y));
      for (let i = 1; i < t.length; i++) ctx.lineTo(wx(t[i].x), wy(t[i].y));
      ctx.stroke();
      ctx.restore();
      return;
    }
    ctx.restore();
    const px = t.map((q) => ({ x: wx(q.x), y: wy(q.y) }));
    CO.trail(ctx, px, TS * s.size, stats.trail, cols, time, (x, y, alpha) => {
      ctx.save(); ctx.globalAlpha = alpha;
      drawAvatar(x / TS + camX - s.size / 2, (groundY - y) / TS - s.size / 2, 0, s.mode, s.gs, cols, false, s.size, face === undefined ? myFace() : face);
      ctx.restore();
    });
  }

  function drawPlayer() {
    const s = game.state;
    if (s.dead) return;
    const cols = PLAYER_COLORS[save.color];
    // zweite Figur in vertauschten Farben, damit man beide auseinanderhält
    if (s.twin) drawAvatar(s.twin.x, s.twin.y, game.rot2, s.twin.mode, s.twin.gs, [cols[1], cols[0]], true, s.twin.size, myFace());
    drawAvatar(s.x, s.y, game.rot, s.mode, s.gs, cols, true, s.size, myFace());
    [s, s.twin].forEach((b) => { if (b && (b.star || b.key)) drawCarry(b); });
    // in der Luftblase; kurz bevor sie von selbst platzt, flackert sie
    [s, s.twin].forEach((b) => { if (b && b.bub > 0) bubbleAt(wx(b.x + b.size / 2), wy(b.y + b.size / 2), TS * b.size * 0.98, b.bub < 0.35 && Math.floor(b.bub * 20) % 2 ? 0.45 : 1); });
  }

  // Modi, in denen man läuft (Staub beim Landen, Checkpoints am Boden)
  const WALKERS = { cube: 1, ball: 1, robot: 1, spider: 1 };
  /** Formen der neuen Modi; Mittelpunkt (0,0), eine Kachel gross, Schwerkraft nach unten. */
  const AVATARS = {
    ball(cols) {
      ctx.fillStyle = cols[0]; ctx.strokeStyle = '#000'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, TS * 0.47, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = cols[1];
      ctx.beginPath(); ctx.arc(0, 0, TS * 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-TS * 0.47, 0); ctx.lineTo(TS * 0.47, 0); ctx.moveTo(0, -TS * 0.47); ctx.lineTo(0, TS * 0.47); ctx.stroke();
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.arc(0, 0, TS * 0.1, 0, Math.PI * 2); ctx.fill();
    },
    ufo(cols) {
      // Kuppel mit Würfel als Pilot, darunter die Scheibe
      ctx.save(); ctx.translate(0, -TS * 0.14); drawCubeShape(TS * 0.42, cols); ctx.restore();
      ctx.fillStyle = 'rgba(190,240,255,0.35)'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, TS * 0.08, TS * 0.33, Math.PI, 0); ctx.fill(); ctx.stroke();
      ctx.fillStyle = cols[1];
      ctx.beginPath(); ctx.ellipse(0, TS * 0.16, TS * 0.56, TS * 0.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = cols[0];
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(i * TS * 0.26, TS * 0.17, TS * 0.06, 0, Math.PI * 2); ctx.fill(); }
    },
    wave(cols) {
      ctx.fillStyle = cols[0]; ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(TS * 0.5, 0); ctx.lineTo(-TS * 0.38, -TS * 0.36); ctx.lineTo(-TS * 0.16, 0); ctx.lineTo(-TS * 0.38, TS * 0.36);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = cols[1];
      ctx.beginPath();
      ctx.moveTo(TS * 0.24, 0); ctx.lineTo(-TS * 0.16, -TS * 0.15); ctx.lineTo(-TS * 0.05, 0); ctx.lineTo(-TS * 0.16, TS * 0.15);
      ctx.closePath(); ctx.fill();
    },
    robot(cols) {
      const step = Math.sin(time * 14) * TS * 0.12;
      ctx.fillStyle = cols[1]; ctx.strokeStyle = '#000'; ctx.lineWidth = 3;
      // Beine
      ctx.fillRect(-TS * 0.3 + step, TS * 0.18, TS * 0.18, TS * 0.3); ctx.strokeRect(-TS * 0.3 + step, TS * 0.18, TS * 0.18, TS * 0.3);
      ctx.fillRect(TS * 0.1 - step, TS * 0.18, TS * 0.18, TS * 0.3); ctx.strokeRect(TS * 0.1 - step, TS * 0.18, TS * 0.18, TS * 0.3);
      // Körper mit Würfel-Kopf
      ctx.fillStyle = cols[0];
      ctx.fillRect(-TS * 0.36, -TS * 0.02, TS * 0.72, TS * 0.24); ctx.strokeRect(-TS * 0.36, -TS * 0.02, TS * 0.72, TS * 0.24);
      ctx.save(); ctx.translate(TS * 0.04, -TS * 0.24); drawCubeShape(TS * 0.5, cols); ctx.restore();
      // Antenne
      ctx.beginPath(); ctx.moveTo(TS * 0.04, -TS * 0.49); ctx.lineTo(TS * 0.04, -TS * 0.6); ctx.stroke();
      ctx.fillStyle = '#ffe14a'; ctx.beginPath(); ctx.arc(TS * 0.04, -TS * 0.62, TS * 0.06, 0, Math.PI * 2); ctx.fill();
    },
    spider(cols) {
      const k = Math.sin(time * 16) * TS * 0.06;
      ctx.strokeStyle = '#000'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const sx = (i - 1.5) * TS * 0.2, ex = (i - 1.5) * TS * 0.34 + (i % 2 ? k : -k);
        ctx.beginPath(); ctx.moveTo(sx, TS * 0.05); ctx.lineTo(sx * 1.6, TS * 0.22); ctx.lineTo(ex, TS * 0.48); ctx.stroke();
      }
      ctx.strokeStyle = cols[1]; ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const sx = (i - 1.5) * TS * 0.2, ex = (i - 1.5) * TS * 0.34 + (i % 2 ? k : -k);
        ctx.beginPath(); ctx.moveTo(sx, TS * 0.05); ctx.lineTo(sx * 1.6, TS * 0.22); ctx.lineTo(ex, TS * 0.48); ctx.stroke();
      }
      ctx.fillStyle = cols[1]; ctx.strokeStyle = '#000'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, TS * 0.04, TS * 0.4, TS * 0.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.translate(0, -TS * 0.16); drawCubeShape(TS * 0.42, cols); ctx.restore();
    },
    swing(cols) {
      ctx.fillStyle = cols[1]; ctx.strokeStyle = '#000'; ctx.lineWidth = 3;
      // zwei Flügel: oben und unten (die Schaukel fliegt in beide Richtungen)
      ctx.beginPath(); ctx.moveTo(-TS * 0.5, -TS * 0.12); ctx.quadraticCurveTo(-TS * 0.1, -TS * 0.62, TS * 0.42, -TS * 0.3); ctx.lineTo(TS * 0.1, -TS * 0.12); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-TS * 0.5, TS * 0.12); ctx.quadraticCurveTo(-TS * 0.1, TS * 0.62, TS * 0.42, TS * 0.3); ctx.lineTo(TS * 0.1, TS * 0.12); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = cols[0];
      ctx.beginPath(); ctx.arc(0, 0, TS * 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      drawCubeShape(TS * 0.34, cols);
    },
  };

  function drawAvatar(x, y, rot, mode, gs, cols, glow, size, face) {
    const z = size || 1;
    avatarFace = face || 0;
    const cx = wx(x + z / 2), cy = wy(y + z / 2);
    ctx.save();
    ctx.translate(cx, cy);
    if (z !== 1) ctx.scale(z, z);
    if (glow) { ctx.shadowColor = cols[0]; ctx.shadowBlur = 16; }
    if (mode === 'cube') {
      ctx.rotate(rot);
      drawCubeShape(TS - 2, cols);
    } else if (AVATARS[mode]) {
      ctx.rotate(rot);
      if (gs === -1 && mode !== 'ball' && mode !== 'wave') ctx.scale(1, -1);
      AVATARS[mode](cols);
    } else {
      ctx.rotate(rot);
      if (gs === -1) ctx.scale(1, -1);
      // kleiner Würfel als Pilot
      ctx.save(); ctx.translate(-2, -8); drawCubeShape(TS * 0.5, cols); ctx.restore();
      // Raketenkörper
      ctx.fillStyle = cols[1];
      ctx.strokeStyle = '#000'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-TS * 0.55, -2);
      ctx.lineTo(TS * 0.55, 2);
      ctx.lineTo(TS * 0.35, TS * 0.38);
      ctx.lineTo(-TS * 0.5, TS * 0.38);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = cols[0];
      ctx.fillRect(-TS * 0.35, TS * 0.12, TS * 0.5, TS * 0.1);
    }
    ctx.restore();
  }

  function drawParticles() {
    for (const p of particles) {
      const a = Math.max(0, p.life / p.max);
      ctx.globalAlpha = a;
      if (p.streak) {
        const w = TS * 0.5 * a;
        const top = wy(p.y1), bot = wy(p.y);
        const g = ctx.createLinearGradient(wx(p.x) - w, 0, wx(p.x) + w, 0);
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, p.color); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(wx(p.x) - w, top, w * 2, bot - top);
      } else if (p.loot) {
        ctx.save(); ctx.translate(wx(p.x), wy(p.y)); ctx.rotate(p.rot); FB.loot(ctx, p.loot, p.size * TS, p.k, time); ctx.restore();
      } else if (p.star5) {
        ctx.fillStyle = p.color; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath();
        for (let i = 0; i < 10; i++) { const w = p.rot + i * Math.PI / 5, q = p.size * TS * (i % 2 ? 0.45 : 1); ctx.lineTo(wx(p.x) + Math.cos(w) * q, wy(p.y) + Math.sin(w) * q); }
        ctx.closePath(); ctx.stroke(); ctx.fill();
      } else if (p.note) {
        window.NeonTakt.note(ctx, wx(p.x), wy(p.y) + Math.sin(time * 4 + p.ph) * 4, p.size * TS, p.color, INK, p.four);
      } else if (p.ring2) {
        ctx.strokeStyle = p.color; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(wx(p.x), wy(p.y), p.size * TS, 0, Math.PI * 2); ctx.stroke();
      } else if (p.ring) {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.big ? 5 * a + 1 : 3;
        ctx.beginPath();
        ctx.arc(wx(p.x), wy(p.y), TS * (0.4 + (1 - a) * (p.big ? 2.6 : 1.8) * (p.far || 1)), 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.flake) {
        const r = p.size * TS, x = wx(p.x), y = wy(p.y);
        ctx.strokeStyle = p.color; ctx.lineWidth = Math.max(1.5, r * 0.22); ctx.lineCap = 'round';
        ctx.beginPath();
        for (let k = 0; k < 3; k++) { const w = p.rot + k * Math.PI / 3; ctx.moveTo(x - Math.cos(w) * r, y - Math.sin(w) * r); ctx.lineTo(x + Math.cos(w) * r, y + Math.sin(w) * r); }
        ctx.stroke();
      } else if (p.bar) {
        ctx.fillStyle = p.color; ctx.fillRect(wx(p.x) - p.w * TS / 2, wy(p.y) - p.h * TS, p.w * TS, p.h * TS);
      } else if (p.heart) {
        const r = p.size * TS, x = wx(p.x), y = wy(p.y);
        ctx.fillStyle = p.color; ctx.beginPath(); ctx.moveTo(x, y + r); ctx.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.7, y - r * 1.2, x, y - r * 0.4); ctx.bezierCurveTo(x + r * 0.7, y - r * 1.2, x + r * 1.5, y - r * 0.1, x, y + r); ctx.fill();
      } else if (p.spook) {
        ctx.globalAlpha = Math.min(1, a * 1.4); CO.spook(ctx, wx(p.x + Math.sin(time * 5) * 0.15), wy(p.y), p.size * TS, p.color, time);
      } else if (p.ballon) {
        const r = p.size * TS, x = wx(p.x), y = wy(p.y);
        ctx.globalAlpha = Math.min(1, a * 1.6); ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y + r); ctx.quadraticCurveTo(x + 4, y + r * 1.7, x - 2, y + r * 2.4); ctx.stroke();
        ctx.fillStyle = p.color; ctx.beginPath(); ctx.ellipse(x, y, r * 0.85, r, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(x - r * 0.3, y - r * 0.4, r * 0.16, r * 0.26, 0.4, 0, Math.PI * 2); ctx.fill();
      } else if (p.gold) {
        const r = p.size * TS, k = Math.abs(Math.cos(p.rot));
        ctx.fillStyle = p.color; ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(wx(p.x), wy(p.y), Math.max(1.5, r * k), r, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (p.cog) {
        SC.cogPath(ctx, wx(p.x), wy(p.y), p.size * TS, p.n, p.rot || 0, 0.35); ctx.fillStyle = p.color; ctx.fill();
      } else if (p.ray) {
        ctx.strokeStyle = p.color; ctx.lineWidth = p.size * TS * (0.4 + a); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(wx(p.x), wy(p.y)); ctx.lineTo(wx(p.x - p.vx * 0.06), wy(p.y - p.vy * 0.06)); ctx.stroke();
      } else if (p.conf) {
        ctx.save();
        ctx.translate(wx(p.x), wy(p.y)); ctx.rotate(p.rot); ctx.scale(1, Math.abs(Math.cos(p.rot * 0.7)) + 0.2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.min(1, a * 2);
        ctx.fillRect(-p.w * TS / 2, -p.h * TS / 2, p.w * TS, p.h * TS);
        ctx.restore();
      } else {
        ctx.fillStyle = p.color;
        const sz = p.size * TS;
        if (p.rot) {
          ctx.save();
          ctx.translate(wx(p.x), wy(p.y)); ctx.rotate(p.rot);
          ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
          ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(-sz / 2, -sz / 2, sz, sz);
          ctx.restore();
        } else if (p.square) ctx.fillRect(wx(p.x) - sz / 2, wy(p.y) - sz / 2, sz, sz);
        else {
          if (p.glow) { ctx.shadowColor = p.color; ctx.shadowBlur = 8; }
          ctx.beginPath(); ctx.arc(wx(p.x), wy(p.y), sz, 0, Math.PI * 2); ctx.fill();
          ctx.shadowBlur = 0;
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawCheckpoints() {
    if (!game.practice) return;
    for (const cp of game.checkpoints) {
      const cx = wx(cp.state.x + 0.5), cy = wy(cp.state.y + 0.5);
      if (cx < -20 || cx > viewW + 20) continue;
      ctx.fillStyle = '#7dff9a';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 12); ctx.lineTo(cx + 9, cy); ctx.lineTo(cx, cy + 12); ctx.lineTo(cx - 9, cy);
      ctx.closePath(); ctx.fill();
    }
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /** Text mit dicker dunkler Kontur (Arcade-Stil). */
  function outlinedText(text, x, y, size, fill, stroke) {
    ctx.font = '700 ' + size + 'px ' + FONT;
    ctx.lineJoin = 'round';
    ctx.lineWidth = stroke;
    ctx.strokeStyle = INK;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
  }

  let hudPct = 0;
  function drawHud() {
    if (game.mod && game.mod.hud && game.mod.hud()) return;
    if (game.infinite) { drawInfHud(); return; }
    const pct = progress();
    hudPct += (pct - hudPct) * 0.25;
    if (pct < hudPct) hudPct = pct;
    const accent = game.practice ? '#4cc9f0' : barColor(game.level.def.colors);
    const w = Math.min(400, viewW * 0.4), h = 14, x = (viewW - w) / 2, y = 20;
    // Schatten + Schiene
    ctx.fillStyle = INK;
    roundRect(x - 3, y - 3 + 4, w + 6, h + 6, (h + 6) / 2); ctx.fill();
    ctx.fillStyle = '#fff8ec';
    roundRect(x - 3, y - 3, w + 6, h + 6, (h + 6) / 2); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
    // Füllung
    if (hudPct > 0.5) {
      const fw = Math.max(h, w * hudPct / 100);
      ctx.save();
      roundRect(x, y, w, h, h / 2); ctx.clip();
      ctx.fillStyle = accent;
      roundRect(x, y, fw, h, h / 2); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.fillRect(x, y + h - 4, fw, 4);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(x + 4, y + 3, Math.max(0, fw - 8), 3);
      ctx.restore();
    }
    // Bestwert-Markierung
    const sv = levelSave(game.level.def.id);
    const best = game.practice ? sv.practice : sv.best;
    if (best > 0 && best < 100) {
      const bx = x + w * best / 100;
      ctx.fillStyle = '#ffe066'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(bx - 6, y - 9); ctx.lineTo(bx + 6, y - 9); ctx.lineTo(bx, y - 1); ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    // Mitspieler als farbige Punkte unter dem Balken
    if (game.race) {
      mp.players.forEach((p) => {
        const r = mp.remote[p.id];
        if (p.id === mp.me || !r) return;
        const mx = x + w * Math.min(1, Math.max(0, (r.sx !== undefined ? r.sx : r.x) / game.level.length));
        ctx.fillStyle = PLAYER_COLORS[p.color][0]; ctx.strokeStyle = INK; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(mx, y + h + 9, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });
    }
    ctx.textBaseline = 'middle';
    if (game.takt) game.takt.hud(gfx, y + h + 17);
    if (game.mod && game.mod.under) game.mod.under(y + h + 17);
    else if (game.ghost && game.ghost.g.w && game.rec) {
      const n = tapsOf(game.rec), rec = game.ghost.g.n;
      ctx.textAlign = 'center';
      outlinedText('Tipper ' + n + '  ·  ' + (game.ghost.friend ? game.ghost.friend.name : 'Rekord') + ' ' + rec, viewW / 2, y + h + 16, 13, n <= rec ? '#fff' : '#ffb0c0', 4);
    }
    ctx.textAlign = 'left';
    outlinedText(pct + '%', x + w + 14, y + h / 2 + 1, 20, '#fff', 5);
    ctx.textAlign = 'right';
    outlinedText(game.mod && game.mod.label ? game.mod.label : game.practice ? (game.rate < 1 ? 'Übung ' + Math.round(game.rate * 100) + ' %' : 'Übung') : 'Versuch ' + game.attempts, x - 14, y + h / 2 + 1, 16,
      game.practice ? '#4cc9f0' : '#ffe066', 4);
    ctx.textBaseline = 'alphabetic';
  }

  /** Infinity: Distanz gross in der Mitte, darunter Bestwert und Stufe; im Rennen die anderen rechts. */
  function drawInfHud() {
    const inf = game.infinite, d = Math.floor(game.state.x);
    const best = inf.mode === 'tag' ? tagBest() : save.infBest;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (inf.mode === 'rush') {
      outlinedText(bossText(inf.bosses), viewW / 2, 34, 30, inf.bosses > extra.rush && extra.rush > 0 ? '#7dff9a' : '#fff', 6);
      outlinedText('Boss-Rush  ·  Bestwert ' + extra.rush + '  ·  Runde ' + (Math.floor(inf.bosses / RUSH.ORDER.length) + 1), viewW / 2, 64, 15, '#ffe066', 4);
      ctx.textBaseline = 'alphabetic';
      return;
    }
    outlinedText(d + ' m', viewW / 2, 34, 30, inf.mode !== 'mp' && d > best && best > 0 ? '#7dff9a' : '#fff', 6);
    const tier = Math.min(INF.maxTier(inf.v), Math.floor(d / INF.TIER_LEN)) + 1;
    outlinedText(inf.mode === 'mp' ? 'Wer kommt am weitesten?  ·  Stufe ' + tier
      : (inf.mode === 'tag' ? 'Tages-Strecke  ·  Bestwert ' : 'Bestwert ') + best + ' m  ·  Stufe ' + tier, viewW / 2, 64, 15, '#ffe066', 4);
    if (inf.mode === 'mp') {
      const list = mp.players.map((p) => {
        const r = mp.remote[p.id], me = p.id === mp.me;
        return { p, me, x: Math.floor(me ? game.state.x : r ? r.x : 0), out: me ? game.state.dead : !!(r && r.d) };
      }).sort((a, b) => b.x - a.x);
      ctx.textAlign = 'left';
      list.forEach((e, i) => {
        ctx.globalAlpha = e.out ? 0.55 : 1;
        outlinedText((i + 1) + '. ' + e.p.name + '  ' + e.x + ' m' + (e.out ? ' ✕' : ''), 18, 30 + i * 22, 15, e.me ? '#ffe066' : PLAYER_COLORS[e.p.color][0], 4);
      });
      ctx.globalAlpha = 1;
    }
    ctx.textBaseline = 'alphabetic';
  }

  function drawAttemptText() {
    if (game.practice || game.infinite) return;
    const x = wx(game.attemptStartX + 4);
    if (x < -400) return;
    ctx.textAlign = 'left';
    outlinedText('Versuch ' + game.attempts, x, wy(5), 46, '#fff', 8);
  }

  // ----- Wasser und Luftblasen (Welt 9) ----------------------------------------
  /** Wasserflächen eines Levels: [{ x0, x1, h }], aus den Stellen, an denen es beginnt, steigt, fällt und endet. */
  function waters(level) {
    if (level.waters && level.watersOf === level.objects.length) return level.waters;
    const out = [];
    let cur = null;
    level.objects.forEach((o) => {
      if (o.type !== 'waterIn' && o.type !== 'waterOut') return;
      if (cur) { cur.x1 = o.x + 0.5; if (cur.x1 > cur.x0) out.push(cur); }
      cur = o.type === 'waterIn' ? { x0: o.x + 0.5, x1: Infinity, h: o.y + 1 } : null;
    });
    if (cur) out.push(cur);
    level.waters = out; level.watersOf = level.objects.length;
    return out;
  }
  function drawWater(level, left, right) {
    const list = waters(level);
    if (!list.length) return;
    ctx.save();
    list.forEach((q, i) => {
      if (q.x1 < left || q.x0 > right) return;
      const a = wx(Math.max(q.x0, left - 1)), b = wx(Math.min(q.x1, right + 1)), top = wy(q.h), bot = wy(0), full = q.h >= C.ROOF;
      const wave = (x) => top + (full ? 0 : Math.sin(x / 26 + camX * TS / 26 + time * 2.6) * 3.5 + Math.sin(x / 11 + camX * TS / 11 - time * 3.4) * 1.5);
      const g = ctx.createLinearGradient(0, top, 0, bot);
      g.addColorStop(0, 'rgba(110,220,255,0.30)'); g.addColorStop(1, 'rgba(12,70,190,0.42)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(a, bot);
      for (let x = a; x < b; x += 14) ctx.lineTo(x, wave(x));
      ctx.lineTo(b, wave(b)); ctx.lineTo(b, bot); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(235,252,255,0.85)'; ctx.lineWidth = 3; ctx.beginPath();
      for (let x = a; x < b; x += 14) { if (x === a) ctx.moveTo(x, wave(x)); else ctx.lineTo(x, wave(x)); }
      ctx.lineTo(b, wave(b)); ctx.stroke();
      // senkrechte Kanten: Wasserwand, durch die man ein- und austaucht
      const next = list[i + 1], prev = list[i - 1];
      const side = (x, y0, y1) => {
        ctx.globalAlpha = 0.75; ctx.beginPath();
        for (let y = y0; y > y1; y -= 12) { const w = Math.sin(y / 17 + time * 5) * 3; if (y === y0) ctx.moveTo(x + w, y); else ctx.lineTo(x + w, y); }
        ctx.stroke(); ctx.globalAlpha = 1;
      };
      const from = prev && prev.x1 === q.x0 ? prev.h : 0, to = next && next.x0 === q.x1 ? next.h : 0;
      if (q.x0 >= left && q.h > from) side(wx(q.x0), wy(from), top);
      if (q.x1 <= right && q.h > to) side(wx(q.x1), wy(to), top);
    });
    ctx.restore();
  }
  /** Editor: hier beginnt (mit Wasserstand) oder endet das Wasser. */
  function drawWaterMark(o) {
    const x = wx(o.x), inn = o.type === 'waterIn', y = wy(o.y + 1);
    ctx.save();
    ctx.strokeStyle = inn ? '#7de0ff' : '#ffb0a0'; ctx.lineWidth = 3; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(x + TS / 2, wy(0)); ctx.lineTo(x + TS / 2, wy(C.ROOF)); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = inn ? '#1a7ad0' : '#8a3a2a'; ctx.fillRect(x + 4, y + 4, TS - 8, TS - 8); ctx.strokeRect(x + 4, y + 4, TS - 8, TS - 8);
    ctx.strokeStyle = '#ffffff'; ctx.beginPath();
    for (let k = 0; k < 2; k++) { const yy = y + 15 + k * 10; ctx.moveTo(x + 9, yy); ctx.quadraticCurveTo(x + 15, yy - 6, x + 20, yy); ctx.quadraticCurveTo(x + 25, yy + 6, x + 31, yy); }
    ctx.stroke();
    if (!inn) { ctx.strokeStyle = '#ff5a4a'; ctx.beginPath(); ctx.moveTo(x + 7, y + TS - 7); ctx.lineTo(x + TS - 7, y + 7); ctx.stroke(); }
    ctx.restore();
  }
  /** Luftblase, r in Pixeln, Mitte (x, y). */
  function bubbleAt(x, y, r, alpha) {
    ctx.save(); ctx.globalAlpha *= alpha;
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(0.55, 'rgba(150,230,255,0.16)'); g.addColorStop(1, 'rgba(190,240,255,0.5)');
    ctx.fillStyle = g; ctx.strokeStyle = '#eafcff'; ctx.lineWidth = 2.5;
    const w = Math.sin(time * 5 + x * 0.02) * 0.05;
    ctx.beginPath(); ctx.ellipse(x, y, r * (1 + w), r * (1 - w), 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y, r * 0.7, Math.PI * 1.1, Math.PI * 1.42); ctx.stroke();
    ctx.restore();
  }
  function drawBubble(o) {
    if (isUsed(o) && game.scene !== 'editor') return;
    const x = wx(o.x + 0.5), y = wy(o.y + 0.5) + Math.sin(time * 3 + o.x) * 3;
    bubbleAt(x, y, TS * 0.62, 1);
    // Pfeil: hier geht es hinauf
    ctx.save(); ctx.globalAlpha = 0.85; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const k = (time * 1.6 + o.x * 0.1) % 1;
    ctx.beginPath(); ctx.moveTo(x - 7, y + 5 - k * 8); ctx.lineTo(x, y - 2 - k * 8); ctx.lineTo(x + 7, y + 5 - k * 8); ctx.stroke();
    ctx.restore();
  }
  /** Tropfen beim Ein- und Auftauchen oder wenn eine Blase platzt. */
  function droplets(x, y, n) {
    for (let i = 0; i < (save.fxReduced ? n / 2 : n); i++) particles.push({ x, y, vx: (Math.random() - 0.35) * 7, vy: 1 + Math.random() * 6, life: 0.35 + Math.random() * 0.3, max: 0.65, size: 0.06 + Math.random() * 0.07, color: i % 3 ? '#bff0ff' : '#ffffff', square: false });
  }
  function waterEvent(ev, b) {
    const x = b.x + b.size / 2, y = b.y + b.size / 2;
    A.sfx(ev);
    droplets(x, y, ev === 'splash' ? 14 : 9);
    if (ev === 'pop') ring(x, y, '#d8f8ff');
  }

  /** Alle sichtbaren Objekte eines Levels zeichnen. */
  const FADES = { block: 1, spike: 1, spikeDown: 1, mini: 1, saw: 1, shot: 1, sawUp: 1, sawDown: 1, liftUp: 1, liftDown: 1, blockA: 1, blockB: 1 };
  let drawn = [];      // Objekte der Karte, die drawObjects gerade zeichnet
  function drawObjects(level, colors, pulse, area) {
    const objs = drawn = level.objects;
    const left = camX - 3, right = camX + viewW / TS * ((game.mod && game.mod.wide) || 1) + 3;      // wide: verkleinert gezeichnete Strecken (Kopfnüsse)
    if (game.scene === 'editor' || (game.mod && game.mod.wide)) { drawWater(level, left, right); drawZero(level, left, right); }      // im Spiel schon vor dem Boss gezeichnet
    if (level.deco) drawDeco(level, colors, left, right);
    let lo = 0, hi = objs.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (objs[mid].x < left) lo = mid + 1; else hi = mid; }
    for (let i = lo; i < objs.length && objs[i].x <= right; i++) {
      const o = objs[i];
      if (o.type === 'shot' && fx.boss && game.scene !== 'editor') { drawBossShot(o, colors); if (more.opt.contrast) dangerRing(o); continue; }
      // Regel „Gedächtnis“: was einem gefährlich wird, verblasst kurz davor
      if (game.mod && game.mod.fade && game.scene !== 'editor' && FADES[o.type]) {
        const d = o.x - game.state.x, a = Math.max(0, Math.min(1, (d - 3.6) / 2.2));
        if (a > 0) { ctx.save(); ctx.globalAlpha = a; drawObject(o, colors, pulse); ctx.restore(); }
        continue;
      }
      const k = area && o.ax === undefined && o.type !== 'gate' ? areaK(o) : 0;    // Lifte und Pendelsägen nicht einfliegen lassen: man muss ihre Bewegung sehen
      if (k <= 0) { drawObject(o, colors, pulse); continue; }
      if (k >= 1) continue;
      // Einflug: Versatz, Grösse, Drehung und Deckkraft aus dem Abstand zur Bildmitte
      const cx = wx(o.x + 0.5), cy = wy(o.y + 0.5), e = k * k;
      ctx.save();
      if (area === 1) ctx.translate(0, e * TS * 7);
      else if (area === 2) ctx.translate(0, -e * TS * 7);
      else if (area === 3 || area === 4) {
        ctx.translate(cx, cy);
        if (area === 4) ctx.rotate(e * Math.PI * 1.5);
        const sc = Math.max(0.05, 1 - e);
        ctx.scale(sc, sc);
        ctx.translate(-cx, -cy);
      }
      ctx.globalAlpha = area === 5 ? 1 - k : 1 - e * 0.7;
      drawObject(o, colors, pulse);
      ctx.restore();
    }
  }
  // ----- Boss (Trigger boss): fliegt rechts im Bild mit -----------------------
  // Er ist nur gezeichnet. Seine Geschosse sind gewöhnliche Objekte mit fester Trefferfläche;
  // sie fliegen auf dem Weg ins Bild vom Boss an ihren Platz und sind dort, lange bevor man sie erreicht.
  function bossX() { return Math.min(viewW / TS - 2.8, 20.5); }              // Kacheln vom linken Bildrand
  function bossY() { return 5 + Math.sin(time * 1.1) * 1.9; }
  function drawShot(o, colors) {
    const k = fx.boss ? fx.boss.kind : fx.groundStyle === 8 && game.scene !== 'editor' ? 'fisch' : fx.groundStyle === 9 && game.scene !== 'editor' ? 10 : fx.groundStyle === 10 && game.scene !== 'editor' ? 11 : 0;
    ctx.save(); ctx.translate(wx(o.x + 0.5), wy(o.y + 0.5));
    SC.shot(ctx, k, TS * 0.42, time + o.x, 0, colors.accent);
    ctx.restore();
  }
  function drawBossShot(o, colors) {
    const s = game.state, d = o.x - s.x, d0 = bossX() - PLAYER_SCREEN_X;
    if (d > d0) { o.fy = undefined; return; }                                 // noch nicht abgeschossen
    if (o.fy === undefined) { o.fy = bossY() - 0.5; if (!fx.boss.gone) fx.boss.shotAt = time; }
    const k = Math.min(1, (d0 - d) / Math.max(1, d0 - 7)), e = 1 - (1 - k) * (1 - k);
    ctx.save(); ctx.translate(wx(o.x + 0.5), wy(o.fy + (o.y - o.fy) * e + 0.5));
    if (k < 1) ctx.rotate(Math.atan2((o.y - o.fy) * (1 - k), d0) * 0.8);
    SC.shot(ctx, fx.boss.kind, TS * 0.42, time + o.x, k < 1 ? 1 : 0, colors.accent);
    ctx.restore();
  }
  function drawBoss(pulse) {
    const b = fx.boss;
    if (!b) return;
    const age = time - b.t0, r = TS * 1.75;
    let x = bossX(), alpha = 1;
    x += Math.pow(Math.max(0, 1 - age / 1.1), 2) * 9;                          // fliegt von rechts herein
    if (b.gone) {
      const g = time - b.gone;
      if (b.hp > 0) x += g * g * 14; else alpha = Math.max(0, 1 - g / 0.7);
      if (g > 1.5) { fx.boss = null; return; }
    }
    const kick = Math.max(0, 1 - (time - b.shotAt) / 0.25);
    const hurt = Math.max(0, 1 - (time - b.hitAt) / 0.6);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x * TS + kick * 12, wy(bossY()));
    SC.boss(ctx, b.kind, r * (b.gone && b.hp <= 0 ? 1 + (time - b.gone) * 1.2 : 1), time, pulse * pulse, 1 - b.hp / Math.max(1, b.max), hurt);
    // Name und Lebensbalken direkt unter dem Boss, damit sie keine Hindernisse verdecken
    if (!b.gone && age > 0.4) {
      const w = r * 2, n = b.max, sw = w / n;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      outlinedText(SC.BOSS_NAMES[b.kind], 0, r * 1.32, 15, '#fff', 4);
      ctx.fillStyle = INK; roundRect(-r - 3, r * 1.48, w + 6, 14, 7); ctx.fill();
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = i < b.hp ? '#ff5a78' : 'rgba(255,255,255,0.18)';
        roundRect(-r + i * sw + 1, r * 1.48 + 3, sw - 2, 8, 4); ctx.fill();
      }
      ctx.textBaseline = 'alphabetic';
    }
    ctx.restore();
  }
  function bossTrigger(p) {
    const b = fx.boss;
    if (!p.kind) { if (b && !b.gone) b.gone = time; return; }
    if (!b || b.gone) {
      if (p.hp > 0) { fx.boss = { kind: p.kind, hp: p.hp, max: p.hp, t0: time, hitAt: -9, shotAt: -9, gone: 0 }; A.sfx('boss'); }
      return;
    }
    if (p.hp >= b.hp) return;
    b.hp = p.hp; b.hitAt = time;
    const x = camX + bossX(), y = bossY();
    burst(x, y, SC.BOSS_COLORS[b.kind] || SC.BOSS_COLORS[1], b.hp > 0 ? 18 : 60, b.hp > 0 ? 8 : 14);
    game.shake = Math.max(game.shake, b.hp > 0 ? 0.25 : 0.8);
    A.sfx(b.hp > 0 ? 'hit' : 'boom');
    if (b.hp <= 0) { b.gone = time; fx.shocks.push({ t0: time, power: 3 }); if (!save.fxReduced) game.flash = 1; bossDown(b.kind); }
  }
  /** Ein Boss ist besiegt: zählt in den eingebauten Leveln und im Boss-Rush (nicht in der Übung und in eigenen Leveln). */
  function bossDown(kind) {
    const inf = game.infinite, rush = inf && inf.mode === 'rush';
    if (game.auto || game.practice || (game.levelIndex < 0 && !rush)) return;
    stats.bosses++; bump('bosses');
    if (!rush) return;
    inf.bosses++;
    toast(inf.bosses % RUSH.ORDER.length ? SC.BOSS_NAMES[kind] + ' besiegt!' : 'Alle ' + RUSH.ORDER.length + ' Bosse besiegt! Runde ' + (inf.bosses / RUSH.ORDER.length + 1) + ' wird schwerer.');
  }
  /** 0 = an seinem Platz, 1 = noch ganz draussen. Fertig ab 55 % der Bildbreite. */
  function areaK(o) {
    const sx = wx(o.x + 0.5), a = viewW * 0.55, b = viewW + TS;
    return sx <= a ? 0 : Math.min(1, (sx - a) / (b - a));
  }
  /** Deko ohne Hitbox: Ketten unter schwebenden Blöcken. */
  function buildDeco(level, from) {
    const solid = new Set(), objs = from ? level.objects.slice(from) : level.objects;
    objs.forEach((o) => { if (o.type !== 'coin' && o.type !== 'windUp' && o.type !== 'windDown') solid.add(o.x + ',' + o.y); });
    const deco = [];
    objs.forEach((o) => {
      if (o.type !== 'block' || o.y < 2 || o.n.down) return;
      let y = o.y - 1;
      while (y >= 0 && !solid.has(o.x + ',' + y)) y--;
      if (y < 0 && (o.x % 2 === 0 || !o.n.left || !o.n.right)) deco.push({ x: o.x, top: o.y });
    });
    return deco;
  }
  function drawDeco(level, colors, left, right) {
    ctx.save();
    ctx.strokeStyle = colors.accent;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    for (const d of level.deco) {
      if (d.x < left || d.x > right) continue;
      const x = wx(d.x + 0.5);
      ctx.moveTo(x, wy(d.top)); ctx.lineTo(x, groundY);
    }
    ctx.stroke();
    ctx.restore();
  }
  function drawObject(o, colors, pulse) {
    switch (o.type) {
      case 'block': drawBlock(o, colors, pulse); break;
      case 'spike': case 'spikeDown': case 'mini': drawSpike(o, colors); break;
      case 'orb': case 'gorb': case 'orbPink': case 'orbGreen': case 'orbBlack': case 'orbDash': case 'orbSwitch': drawOrb(o, pulse); break;
      case 'blockA': case 'blockB': drawSwitchBlock(o, pulse); break;
      case 'padSwitch': drawSwitchPad(o); break;
      case 'windUp': case 'windDown': drawWind(o, colors); break;
      case 'pad': case 'padPink': case 'padBlue': drawPad(o); break;
      case 'saw': drawSaw(o, colors); if (more.opt.contrast) dangerRing(o); break;
      case 'liftUp': case 'liftDown': drawLift(o, colors, pulse); break;
      case 'sawUp': case 'sawDown': drawMovingSaw(o, colors); if (more.opt.contrast) dangerRing(o); break;
      case 'shot': drawShot(o, colors); if (more.opt.contrast) dangerRing(o); break;
      case 'coin': drawCoin(o); break;
      case 'star': drawStar(o); break;
      case 'key': drawKey(o); break;
      case 'gate': drawGate(o, colors); break;
      case 'zeroIn': case 'zeroOut': if (game.scene === 'editor') drawZeroMark(o); break;      // im Spiel sieht man die Zone (drawZero)
      case 'bubble': drawBubble(o); break;
      case 'waterIn': case 'waterOut': if (game.scene === 'editor') drawWaterMark(o); break;       // im Spiel sieht man das Wasser selbst
      default: drawPortal(o);
    }
  }

  let menuKey = '', menuCam = 0, menuAt = 0;
  function render() {
    // Der Editor kann den Boden höher legen, damit alle Reihen zwischen seine Leisten passen
    groundY = game.groundOverride != null ? game.groundOverride : Math.round(viewH / 2 + 200);
    const colors = game.level ? game.level.def.colors : window.LEVELS[0].colors;
    const pulse = 1 - A.beat();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);

    if (game.scene === 'editor' && window.NeonEditor) {
      menuKey = '';
      window.NeonEditor.render();
      return;
    }
    if (game.scene === 'menu' || !game.state) {
      // Hinter einem offenen Fenster steht das Bild still: Es ist dort unscharf, und die Unschärfe bei jedem Bild neu zu rechnen kostet am meisten
      const key = canvas.width + 'x' + canvas.height + colors.bgTop + colors.accent;
      if (menuKey === key && document.querySelector('.overlay.dim:not(.hidden)')) return;
      menuKey = key; menuCam += Math.min(0.05, Math.max(0, time - menuAt)) * 4; menuAt = time;
      camX = menuCam;
      drawBackground(colors, pulse * pulse);
      game.roofAlpha = 0;
      drawGround(colors);
      return;
    }

    menuKey = '';
    const s = game.state;
    const playColors = fxColors();
    const other = watching();
    if (other) { const to = (other.r.sx === undefined ? other.r.x : other.r.sx) - PLAYER_SCREEN_X; camX += Math.abs(to - camX) > 60 ? to - camX : (to - camX) * 0.12; } else if (!(game.race && game.infinite && s.dead && game.deathTimer <= 0)) camX = s.x - PLAYER_SCREEN_X;
    const roofTarget = (s.mode !== 'cube' && s.mode !== 'robot') || s.gs === -1 || s.twin ? 1 : 0;
    game.roofAlpha += (roofTarget - game.roofAlpha) * 0.08;

    ctx.save();
    if (game.shake > 0) {
      const m = game.shake * 14 * fx.shakePower * (more.opt.calm ? 0 : save.fxReduced ? 0.3 : 1);
      ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
    } else fx.shakePower = 1;
    // Neigen und Spiegeln (Trigger) um die Bildmitte; Ecken in Hintergrundfarbe
    const tilt = fxTilt() * Math.PI / 180, mirror = fxMirror() * (game.mod && game.mod.mirror ? -1 : 1), flip = game.mod && game.mod.flip ? -1 : 1;
    if (tilt !== 0 || mirror !== 1 || flip !== 1) {
      const gy = Math.max(0.05, Math.min(0.95, groundY / viewH));
      const cg = ctx.createLinearGradient(0, 0, 0, viewH);
      cg.addColorStop(0, playColors.bgTop); cg.addColorStop(gy, playColors.bgBottom); cg.addColorStop(Math.min(1, gy + 0.01), playColors.ground);
      ctx.fillStyle = cg;
      ctx.fillRect(0, 0, viewW, viewH);
      const k = 1 + Math.abs(Math.sin(tilt)) * 0.7;
      ctx.translate(viewW / 2, viewH / 2);
      ctx.rotate(tilt);
      ctx.scale(mirror * k, k * flip);
      ctx.translate(-viewW / 2, -viewH / 2);
    }
    const pulsing = time < fx.pulseUntil ? fx.pulsePower : 0;
    drawBackground(playColors, pulse * pulse * (1 + pulsing * 1.5), fx.bgStyle);
    // Zoom (Trigger), Puls im Takt und Schockwellen: um die Spielfigur herum vergrössern
    let kick = 0;
    if (!save.fxReduced) fx.shocks.forEach((sh) => { const a = (time - sh.t0) / 0.5; if (a < 1) kick += (1 - a) * (1 - a) * 0.03 * sh.power; });
    const zoom = fxZoom() * (1 + pulsing * 0.012 * pulse * pulse) * (1 + kick);
    if (zoom !== 1) {
      const zx = PLAYER_SCREEN_X * TS, zy = groundY - 4 * TS;
      ctx.translate(zx, zy); ctx.scale(zoom, zoom); ctx.translate(-zx, -zy);
    }
    // Kamera-Versatz (Trigger): positive Werte zeigen mehr vom Himmel
    const camY = fxCam();
    if (camY) ctx.translate(0, camY * TS);
    if (!(game.mod && (game.mod.mirror || game.mod.flip || game.mod.hideMain || game.mod.tour))) drawAttemptText();
    drawGround(playColors, save.fxReduced ? 0 : pulse * pulse * (1 + pulsing), fx.groundStyle);

    if (game.mod && game.mod.behind) game.mod.behind();
    if (more.opt.contrast) { ctx.fillStyle = 'rgba(8,5,26,0.62)'; ctx.fillRect(-viewW, -viewH, viewW * 3, viewH * 3); }      // starker Kontrast: Kulisse abdunkeln
    drawWater(game.level, camX - 3, camX + viewW / TS + 3);
    drawZero(game.level, camX - 3, camX + viewW / TS + 3);
    drawBoss(pulse);
    drawObjects(game.level, playColors, pulsing ? Math.min(1, pulse * (1 + pulsing * 0.5)) : pulse, fx.area);
    drawEnd(playColors);
    drawCheckpoints();
    drawParticles();
    drawGhosts();
    drawOwnGhost();
    if (game.takt) game.takt.world(gfx, s, time);
    if (game.mod && game.mod.world) game.mod.world();
    else if (game.helper) game.helper.world();
    if (TIP) TIP.world();
    if (!(game.mod && game.mod.hideMain)) {
      if (PET) PET.world();
      drawTrail(game.trail, s, PLAYER_COLORS[save.color]);
      if (s.twin) drawTrail(game.trail2, s.twin, [PLAYER_COLORS[save.color][1], PLAYER_COLORS[save.color][0]]);
      drawPlayer();
    }
    // Bildschirm-Position der Spielfigur (Licht im Dunkeln, Schockwellen)
    {
      const m = ctx.getTransform();
      const pt = m.transformPoint(new DOMPoint(wx(s.x + s.size / 2), wy(s.y + s.size / 2)));
      game.lightX = pt.x / scale; game.lightY = pt.y / scale;
    }
    const dark = Math.max(fxDark(), (game.mod && game.mod.dark) || 0);
    ctx.restore();
    drawShocks();
    postFx();
    if (dark > 0.01) {
      const g = ctx.createRadialGradient(game.lightX, game.lightY, TS * 1.1, game.lightX, game.lightY, TS * 5.5);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,' + (dark * 0.93).toFixed(3) + ')');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, viewW, viewH);
    }

    if (game.flash > 0) {
      ctx.fillStyle = 'rgba(' + fx.flashRgb + ',' + (game.flash * (more.opt.calm ? 0.05 : save.fxReduced ? 0.2 : 0.5)) + ')';
      ctx.fillRect(0, 0, viewW, viewH);
    }
    drawHud();
    drawCountdown();
  }

  /** Mit den Zeichen-Funktionen des Spiels in ein kleines Bild malen (Symbole): fn(w, h) in Pixeln, Boden bei ground. */
  function paintOn(cv, w, h, fn, opts) {
    const o = opts || {}, z = o.zoom || 1, dpr = Math.min(window.devicePixelRatio || 1, 2), keep = [ctx, camX, groundY, viewW, viewH];
    // keep: Fläche behalten und nur leeren (für Bilder, die sich dauernd bewegen)
    const W = Math.round(w * dpr), H = Math.round(h * dpr), same = o.keep && cv.width === W && cv.height === H;
    if (!same) { cv.width = W; cv.height = H; }
    ctx = cv.getContext('2d');
    if (same) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); }
    ctx.setTransform(dpr * z, 0, 0, dpr * z, 0, 0);
    camX = 0; viewW = w / z; viewH = h / z; groundY = o.ground === undefined ? h / z : o.ground;
    try { fn(ctx, viewW, viewH); } finally { ctx = keep[0]; camX = keep[1]; groundY = keep[2]; viewW = keep[3]; viewH = keep[4]; }
  }

  // ---------------------------------------------------------------------
  // Hauptschleife
  // ---------------------------------------------------------------------
  let gfx = null;        // Zeichen-Werkzeuge für Editor, Modi und Takt-Wertung (siehe window.NeonHop)
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);      // zuerst: geht beim Zeichnen einmal etwas schief, läuft das Spiel trotzdem weiter
    if (game.scene === 'play' && !game.paused && !document.hidden) watchSpeed(now - last);
    else { slowTime = 0; slowFrames = 0; }
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));      // der Zeitstempel eines Bildes kann vor „last“ liegen (Start, langsames Gerät)
    last = now;
    time += dt;
    if (game.scene === 'play' && !game.paused && game.countdown > 0) {
      const before = Math.ceil(game.countdown);
      syncInput();
      game.countdown -= dt;
      if (game.countdown <= 0) {
        game.countdown = 0;
        game.goFlash = 0.8;
        A.playMusic(game.level.def.music, game.level.def.difficulty);
        A.sfx('portal');
      } else if (Math.ceil(game.countdown) !== before) A.sfx('checkpoint');
      acc = 0;
    } else if (game.scene === 'play' && !game.paused) {
      const rate = rateNow();
      if (rate < 1) game.slowed = true;
      acc += dt * rate;
      while (acc >= C.DT) {
        if (game.mod && game.mod.wait && game.mod.wait(game.state, input)) { acc = 0; break; }
        simulate(C.DT);
        acc -= C.DT;
        if (game.scene !== 'play') break;
      }
      if (game.level && game.level.def.takt && game.state && !game.state.dead) A.sync(game.state.time);
    } else {
      acc = 0;
    }
    if (game.scene === 'win') {
      game.winTimer -= dt;
      if (game.winTimer <= 0 && $('win').classList.contains('hidden') && !game.winShown) {
        game.winShown = true;
        if (game.race) mpAfterFinish();
        else if (game.custom) {
          leaveCustom(customResult());
        } else if (game.mod && game.mod.finish) game.mod.finish();
        else { window.NeonRules.offer(!game.practice && game.levelIndex >= 0); show('win', true); }
      }
    }
    if (game.scene === 'play' && !game.paused && game.state && !game.state.dead) {
      const s = game.state;
      game.trail.push({ x: s.x + s.size / 2, y: s.y + s.size / 2 });
      const tl = (b) => (b.mode === 'wave' ? 60 : CO.TRAIL_LEN[stats.trail] + (b.dash > 0 ? 12 : 0));
      while (game.trail.length > tl(s)) game.trail.shift();
      if (s.twin) {
        game.trail2.push({ x: s.twin.x + s.twin.size / 2, y: s.twin.y + s.twin.size / 2 });
        while (game.trail2.length > tl(s.twin)) game.trail2.shift();
      }
    }
    walk();
    if (PET && (game.scene === 'play' || game.scene === 'win') && !game.paused) PET.frame(dt);
    if (game.mod && game.mod.frame && game.scene === 'play' && !game.paused) game.mod.frame(dt);
    // kurze Zeitlupe direkt nach dem Ziel
    const slow = game.scene === 'win' && game.winTimer > 0.7 && !save.fxReduced ? 0.35 : 1;
    if (game.scene === 'play' && !game.paused) spawnAmbient(dt);
    if (!game.paused) updateParticles(dt * slow);
    game.goFlash = Math.max(0, (game.goFlash || 0) - dt);
    if (game.race) mpSendState(now);
    game.shake = Math.max(0, game.shake - dt);
    game.flash = Math.max(0, game.flash - dt * fx.flashDecay);
    if (game.flash <= 0) { fx.flashDecay = 2; fx.flashRgb = FLASH_COLORS[0]; }
    render();
  }

  checkAch(true);
  buildMenu();
  A.playMenuMusic();   // startet hörbar beim ersten Klick / Tastendruck
  N.wake();            // schlafenden Mehrspieler-Server schon mal wecken
  requestAnimationFrame(frame);

  // für Tests / Einbettung
  window.NeonHop = {
    fx: { explode, reset: fxReset, events: bodyEvents, wake, turn, grown, burst, shock, shake(v) { game.shake = Math.max(game.shake, v); } },
    game, mapHash, unpackSteps, restartAttempt, icon, more, writeMore, buildMenu, input, blurActive, openWindow: show, now: () => time, nowMs, carry: (b) => { if (b.star || b.key) drawCarry(b); }, buzz, INF_MUSIC, RUSH_MUSIC, coinsOf, scrollToLevel, paintArt: (cv, i) => { const q = cardEls[i], was = q && q.art; paintCard(cv, i); if (q) q.art = was; }, counts: () => scoring() && !game.auto, bossNear: () => !!(fx.boss && fx.boss.hp > 0), darkNow: () => fxDark(), unlocked, faces: FACE_COUNT, get face() { return myFace(); }, report, onResult(fn) { watchers.push(fn); }, PALETTE, designs() { renderDesigns(); show('designs', true); },
    startLevel, startCustom, startInfinity, prefetchInfinity, goMenu, mp, save, writeSave, stats, writeStats, extra, writeExtra, ghosts, wallet, rememberGhost, checkAch, tasksToday, toast, show, drawCardArt, setTheme, barColor,
    quality: () => quality, setQuality,
    joinRoom: (code) => mpJoinCode(code),
    /** Level mit einer Lösung aus tools/verify-levels.js (solve) vorspielen. */
    demo(index, rep) { startLevel(index, true); game.auto = { h0: rep.h0, t: rep.t, step: 0, k: 0, held: rep.h0 }; game.state.prevHeld = rep.h0; },
    // Zeichnen für den Editor (benutzt dieselbe Kamera wie das Spiel)
    gfx: (gfx = {
      get ctx() { return ctx; }, TS, paintOn, cubeOn, drawPad, drawOrb, drawPortal, drawBlock, drawSpike, drawCoin, colors: PLAYER_COLORS, get viewW() { return viewW; }, get viewH() { return viewH; }, get groundY() { return groundY; },
      get scale() { return scale; }, get camX() { return camX; }, set camX(v) { camX = v; },
      wx, wy, drawBackground, drawGround, drawObjects, drawObject, drawParticles, drawEnd, drawAvatar, drawTrail, outlinedText, roundRect,
      playerColors: () => PLAYER_COLORS[save.color], INK, FONT,
      begin() { ctx.setTransform(scale, 0, 0, scale, 0, 0); },
    }),
  };
})();
