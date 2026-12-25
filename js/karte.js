/*
 * Neon Hop – Level-Übersicht: alle Level auf einen Blick, mit Filtern, Suche und „Weiter spielen“.
 * Öffnet sich über die Anzeige „1–3 von 138“ im Menü. Gesucht wird in Name, Nummer, Welt, Komponist und in dem, was im Level
 * vorkommt (Welle, Boss, Lift …). Zuletzt gespieltes Level: neonhop.more.v1, Feld last.
 */
(function () {
  'use strict';
  const N = window.NeonHop, A = window.GameAudio, $ = (id) => document.getElementById(id), L = window.LEVELS;
  const WORLD = ['', 'Neon', 'Neue Formen', 'Tiefer Himmel', 'Ferne Sterne', 'Frostnacht', 'Glutland', 'Störzone', 'Uhrwerk', 'Meeresgrund', 'Jahrmarkt', 'Konzertsaal', 'Weltall'];
  const STUFE = ['', 'Leicht', 'Mittel', 'Schwer', 'Extrem'];
  // was im Level vorkommt → Suchwort
  const PARTS = {
    ship: 'Rakete', ball: 'Kugel', ufo: 'Ufo', wave: 'Welle', robot: 'Roboter', spider: 'Spinne', swing: 'Schaukel', gravUp: 'Schwerkraft', gravDown: 'Schwerkraft', gorb: 'Schwerkraft', orbGreen: 'Schwerkraft', padBlue: 'Schwerkraft',
    miniPortal: 'Mini', orbDash: 'Sprint-Ring', twinPortal: 'Doppel-Portal', teleIn: 'Teleport', shot: 'Geschosse', saw: 'Säge', windUp: 'Wind', windDown: 'Wind', blockA: 'Wechsel-Blöcke', blockB: 'Wechsel-Blöcke',
    liftUp: 'Lift', liftDown: 'Lift', sawUp: 'Pendelsäge', sawDown: 'Pendelsäge', waterIn: 'Wasser', bubble: 'Luftblase', zeroIn: 'Schwerelos', star: 'Stern-Sprung', key: 'Schlüssel',
  };
  const tags = L.map((d) => {
    const chars = new Set(d.map.map((rows) => rows.join('')).join('')), out = [];
    chars.forEach((ch) => { const w = PARTS[window.Engine.CHAR_TYPES[ch]]; if (w && out.indexOf(w) === -1) out.push(w); });
    if (d.extras && d.extras.some((e) => e.t === 'boss')) out.push('Boss');
    return out;
  });
  const plain = (s) => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/[éè]/g, 'e').replace(/[„“”"]/g, '');
  const EN = (t) => window.NeonSprache.T(t, true);      // auf Englisch findet die Suche auch die englischen Namen
  const words = L.map((d, i) => plain([d.name, i + 1, 'Level ' + (i + 1), 'Welt ' + d.world, WORLD[d.world], d.by || '', STUFE[d.difficulty], EN(d.name), EN(WORLD[d.world]), EN(STUFE[d.difficulty])].concat(tags[i], tags[i].map(EN)).join(' | ')));
  const sv = (i) => N.save.levels[L[i].id] || { best: 0, practice: 0, attempts: 0, coins: [], done: false };
  const coinsAll = (i) => N.coinsOf(L[i]);
  const FILTER = [
    { id: 'alle', name: 'Alle', ok: () => true },
    { id: 'offen', name: 'Offen', ok: (i) => !sv(i).done },
    { id: 'fast', name: 'Fast geschafft', ok: (i) => !sv(i).done && sv(i).best >= 50 },
    { id: 'muenzen', name: 'Münzen fehlen', ok: (i) => sv(i).done && sv(i).coins.length < coinsAll(i) },
    { id: 's1', name: 'Leicht', cls: 'd1', ok: (i) => L[i].difficulty === 1 }, { id: 's2', name: 'Mittel', cls: 'd2', ok: (i) => L[i].difficulty === 2 },
    { id: 's3', name: 'Schwer', cls: 'd3', ok: (i) => L[i].difficulty === 3 }, { id: 's4', name: 'Extrem', cls: 'd4', ok: (i) => L[i].difficulty === 4 },
  ];
  let filter = 'alle', sel = 0;

  /** Was als Nächstes dran ist: angefangenes Level, sonst das nächste offene, sonst fehlende Münzen. */
  function next() {
    const last = L.findIndex((d) => d.id === N.more.last);
    if (last >= 0 && !sv(last).done) return { i: last, why: sv(last).best ? 'schon ' + sv(last).best + ' %' : 'angefangen' };
    for (let k = 0; k < L.length; k++) { const i = (last + 1 + k) % L.length; if (!sv(i).done) return { i, why: last < 0 ? 'los geht\'s' : 'als Nächstes' }; }
    for (let k = 0; k < L.length; k++) { const i = (last + 1 + k) % L.length, m = coinsAll(i) - sv(i).coins.length; if (m > 0) return { i, why: m === 1 ? 'eine Münze fehlt' : m + ' Münzen fehlen' }; }
    return { i: Math.floor(Math.random() * L.length), why: 'alles geschafft, zufällig gewählt' };
  }
  const shown = () => { const f = FILTER.find((q) => q.id === filter), q = plain($('kaSearch').value.trim()).split(/\s+/).filter(Boolean); return L.map((d, i) => i).filter((i) => f.ok(i) && q.every((w) => words[i].indexOf(w) !== -1)); };

  function renderList() {
    const list = shown(), box = $('kaList'), keep = box.scrollTop;
    box.textContent = '';
    let world = 0, grid = null;
    list.forEach((i) => {
      const d = L[i], s = sv(i);
      if (d.world !== world) {
        world = d.world;
        const mine = L.map((x, j) => j).filter((j) => L[j].world === world), head = document.createElement('div'), bar = document.createElement('i');
        const done = mine.filter((j) => sv(j).done).length, coins = mine.reduce((n, j) => n + sv(j).coins.length, 0), all = mine.reduce((n, j) => n + coinsAll(j), 0);
        head.className = 'ka-head';
        const a = document.createElement('b'), b = document.createElement('span');
        a.textContent = 'Welt ' + world + ' · ' + WORLD[world]; b.textContent = done + '/' + mine.length + ' geschafft · ' + coins + '/' + all + ' Münzen';
        bar.style.setProperty('--p', done / mine.length * 100 + '%');
        head.append(a, bar, b);
        grid = document.createElement('div'); grid.className = 'ka-grid';
        box.append(head, grid);
      }
      const b = document.createElement('button'), full = s.done && s.coins.length >= coinsAll(i);
      b.className = 'ka-cell d' + d.difficulty + (s.done ? ' done' : '') + (full ? ' full' : '') + (i === sel ? ' sel' : ''); b.dataset.i = i;
      b.style.setProperty('--p', (s.done ? 100 : s.best) + '%');
      b.textContent = i + 1;
      b.title = d.name; b.setAttribute('aria-label', 'Level ' + (i + 1) + ': ' + d.name + (s.done ? ', geschafft' : s.best ? ', ' + s.best + ' %' : ''));
      b.onclick = () => { A.sfx('click'); pick(i); };
      b.ondblclick = () => play(i, false);
      grid.appendChild(b);
    });
    if (!list.length) { const p = document.createElement('p'); p.className = 'ka-none'; p.textContent = 'Kein Level passt. Versuch es mit „Welle“, „Boss“ oder einer Nummer.'; box.appendChild(p); }
    box.scrollTop = keep;
    $('kaCount').textContent = list.length === L.length ? L.filter((d, i) => sv(i).done).length + ' von ' + L.length + ' geschafft' : list.length + (list.length === 1 ? ' Treffer' : ' Treffer');
    if (list.length && list.indexOf(sel) === -1) pick(list[0]);
    return list;
  }
  function pick(i) {
    sel = i;
    const d = L[i], s = sv(i);
    document.querySelectorAll('#kaList .ka-cell').forEach((b) => b.classList.toggle('sel', Number(b.dataset.i) === i));
    N.paintArt($('kaArt'), i);
    $('kaNum').textContent = 'Level ' + (i + 1);
    $('kaName').textContent = d.name;
    $('kaTags').textContent = [STUFE[d.difficulty]].concat(tags[i]).join(' · ');
    $('kaBest').textContent = (s.done ? 'Geschafft' : s.best + ' %') + ' · Münzen ' + s.coins.length + '/' + coinsAll(i) + (s.attempts ? ' · ' + s.attempts + (s.attempts === 1 ? ' Versuch' : ' Versuche') : '');
  }
  function play(i, practice) { A.sfx('click'); N.openWindow('karte', false); N.startLevel(i, practice); }
  function render() {
    const n = next();
    $('kaNextName').textContent = 'Weiter: ' + (n.i + 1) + ' ' + L[n.i].name;
    $('kaNextWhy').textContent = n.why;
    $('kaNext').onclick = () => play(n.i, false);
    const box = $('kaFilter');
    box.textContent = '';
    FILTER.forEach((f) => {
      const b = document.createElement('button');
      b.className = 'ka-chip' + (f.cls ? ' ' + f.cls : '') + (f.id === filter ? ' on' : ''); b.textContent = f.name; b.dataset.id = f.id;
      b.onclick = () => { A.sfx('click'); filter = f.id; $('kaList').scrollTop = 0; render(); };
      box.appendChild(b);
    });
    renderList();
  }
  function open() {
    const n = next();
    filter = 'alle'; $('kaSearch').value = ''; sel = n.i;
    N.openWindow('karte', true);
    render(); pick(n.i);
    const el = document.querySelector('#kaList .ka-cell.sel');
    if (el) $('kaList').scrollTop = Math.max(0, el.offsetTop - $('kaList').offsetTop - 70);
  }
  $('kaSearch').addEventListener('input', () => { $('kaList').scrollTop = 0; renderList(); });
  $('kaSearch').addEventListener('keydown', (e) => { if (e.key === 'Enter' && shown().length) { e.target.blur(); play(sel, false); } });
  $('kaPlay').onclick = () => play(sel, false);
  $('kaPrac').onclick = () => play(sel, true);
  $('kaClose').onclick = () => { A.sfx('click'); N.openWindow('karte', false); N.scrollToLevel(sel); };
  $('pgLabel').onclick = () => { A.sfx('click'); open(); };

  window.NeonKarte = { open, PARTS, next, tags, WORLD, search(t) { $('kaSearch').value = t; return shown(); } };
})();
