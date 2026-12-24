/*
 * Neon Hop – Welt 12 „Weltall“ (Level 139–151). Neu: Schwerelos-Zonen (man treibt schräg, prallt an Flächen ab, Tippen kehrt um),
 * Sterne (ein Extra-Sprung in der Luft, wann man will) und Schlüssel mit Toren. Boss: der Mondkaiser.
 * Zeichen und Aufbau wie in js/levels.js, Bausteine aus js/kit.js (drift, starGap, starTower, lock).
 * look.bg 21 = Planeten und Raumstation, look.ground 15 = Mondboden, particles 10 = Sternenstaub; music.style sternen.
 */
(function (root) {
  'use strict';
  const Kit = typeof module !== 'undefined' && module.exports ? require('./kit.js') : root.NeonKit;
  const {
    run, pillars, stairs, orbChain, flyer, roller, robot, saws, gate, dashOver, dashChain, dual, volley, switchWalls, hoists, pendulums, cave, rings, flips, lanes, bubbles,
    drift, starGap, starTower, lock, segs, fx, START, END,
  } = Kit;
  const col = (bgTop, bgBottom, accent, ground) => ({ bgTop, bgBottom, accent, ground });
  const MIN = [0, 3, 5, 7, 10], DOR = [0, 2, 3, 5, 7, 9, 10], PHR = [0, 1, 3, 5, 7, 8, 10], LYD = [0, 2, 4, 6, 7, 9, 11], HM = [0, 2, 3, 5, 7, 8, 11], AEO = [0, 2, 3, 5, 7, 8, 10];
  const sterne = (bpm, r, scale, prog, lead) => ({ bpm, root: r, scale, prog, lead, style: 'sternen' });
  const look = (bg2, area, area2) => ({ bg: 21, bg2, ground: 15, area, area2, particles: 10 });
  /** Ein Tor über die ganze Höhe an Spalte x; der Schlüssel liegt im Abschnitt davor. */
  const tor = (width, x) => Array.from({ length: 10 }, () => '.'.repeat(x) + 'G' + '.'.repeat(width - x - 1));
  const Q = (list) => list.map((p) => ['Q', p[0], p[1]]);

  const WORLD12 = [
    {
      // Abheben: die erste Zone zum Kennenlernen, breit und ohne Fallen am Rand
      id: 'startrampe', name: 'Startrampe', difficulty: 1,
      colors: col('#04061a', '#2a2a7a', '#bfe8ff', '#0a0e2c'), look: look(21, 1, 5),
      music: sterne(118, 45, LYD, [0, 4, 5, 3], [0, 4, 2, 6, 4, 2, 5, 4]),
      map: segs(START, run('^...........^^............^.......'), drift({ taps: [11, 25, 38], coin: 1, rest: 30 }), run('.....^.........^^.......'), pillars([1, 2, 1, 2], { gap: 5 }), starGap(1, { put: [['c', 15, 4]] }), run('.....^^.........^.......'),
        drift({ taps: [13, 24, 37, 50], kinds: '#z', coin: 2, rest: 30 }), run('......^.........^^......'), starGap(1, { len: 6 }), run('.....^^........^........'), END),
    },
    {
      // Weite Sprünge auf dem Mond: Sterne und sanftes Treiben
      id: 'mondspaziergang', name: 'Mondspaziergang', difficulty: 1,
      colors: col('#0a0c1e', '#5a5f86', '#fff4c0', '#14162c'), look: look(21, 3, 1),
      music: sterne(110, 48, AEO, [0, 5, 3, 4], [4, 2, 0, 2, 4, 6, 4, 2]),
      map: segs(START, run('^^...........^............^^......'), starGap(1, { put: [['c', 16, 4]] }), run('.....^.........^^.......'), starTower(1, { top: [] }), run('.....^^.........^.......'), drift({ taps: [10, 23, 34, 47], kinds: '#', coin: 2 }),
        stairs([1, 2, 3], { spikes: 2 }), starGap(2, { len: 9, put: [['c', 19, 5]] }), run('.....^^........^^.......'), cave('S', [[14, 4], [28, 6], [42, 3.6], [54, 5]], 2.7), run('.....^.........^^.......'), END),
    },
    {
      // Schlüssel suchen: ohne geht das Tor nicht auf
      id: 'luftschleuse', name: 'Luftschleuse', difficulty: 2,
      colors: col('#061416', '#1a6a6a', '#aaffe0', '#0a1e20'), look: look(21, 2, 4),
      music: sterne(124, 43, DOR, [0, 3, 4, 0], [0, 2, 3, 5, 4, 3, 2, 0]),
      map: segs(START, run('^^...........^^...........^.......'), lock(30, [11, 2], 20, { low: [[9, 2]] }), run('.....^^.........^.......'), lock(34, [16, 3], 25, { floor: [[10, 3, 1], [15, 3, 2]], put: [['c', 29, 0]] }), run('.....^.........^^.......'),
        drift({ taps: [11, 21, 32, 42], kinds: '#z', key: 1, coin: 3, gate: 53 }), run('.....^^........^........'), starTower(1, { spikes: [['k', 15, 4]], put: [['c', 17, 5]] }), tor(16, 9), run('.....^^........^^.......'), END),
    },
    {
      // Sterne sammeln und gut einteilen
      id: 'sternfaenger', name: 'Sternfänger', difficulty: 2,
      colors: col('#10062a', '#6a2a9a', '#ffe066', '#180a38'), look: look(21, 5, 3),
      music: sterne(128, 41, MIN, [0, 3, 5, 4], [0, 3, 4, 7, 4, 3, 1, 2]),
      map: segs(START, run('^^^..........^^...........^^......'), starGap(1, { put: [['c', 14, 4]] }), run('.....^^.........^^......'), starGap(2, {}), run('.....^^........^^.......'), rings([['o', 0, 2], ['o', 3, 3], ['o', 3, 3]], { put: [['s', 8, 4]] }), starTower(2, { put: [['c', 17, 7]] }),
        run('.....^^.........^.......'), starGap(3, { put: [['c', 21, 5]] }), run('.....^^........^^.......'), drift({ taps: [12, 21, 31, 42], kinds: 'z' }), run('.....^^.........^^......'), END),
    },
    {
      // Rund um die Erde: Kugel, Ringe, Treiben
      id: 'satellit', name: 'Satellit', difficulty: 2,
      colors: col('#02101e', '#1a5a9a', '#ffffff', '#06182c'), look: look(21, 1, 4),
      music: sterne(126, 46, LYD, [0, 6, 4, 5], [0, 2, 4, 6, 7, 6, 4, 2]),
      map: segs(START, run('^^...........^^^..........^.......'), roller('B', { w: 78, low: [[14, 7], [42, 7]], high: [[28, 8]], put: [['c', 35, 5]] }), run('.....^^.........^^......'), drift({ taps: [10, 21, 30, 42, 52], kinds: '#', coin: 3 }),
        run('.....^^........^........'), hoists(3), starGap(2, { put: [['c', 20, 4]] }), cave('X', [[14, 4], [27, 6.4], [40, 3.2], [52, 5.4]], 2.5), run('.....^^.........^^......'), END),
    },
    {
      // Treiben zwischen Felsbrocken
      id: 'asteroiden', name: 'Asteroidengürtel', difficulty: 3,
      colors: col('#120a06', '#7a4a2a', '#ffd8a0', '#1c100a'), look: look(21, 4, 2),
      music: sterne(142, 40, PHR, [0, 1, 5, 4], [0, 4, 1, 5, 3, 1, 4, 0]),
      map: segs(START, run('^^^..........^^...........^^^.....'), drift({ taps: [9, 17, 26, 33, 43, 51, 60], kinds: 'z#z', coin: 4 }), run('.....^^^.......^^.......'),
        saws({ w: 40, saws: [[8, 0], [9, 0], [19, 0], [28, 0], [29, 0]] }), starGap(2, { spikes: [['z', 20, 4]], put: [['c', 17, 5]] }), run('.....^^.........^^......'), drift({ taps: [11, 19, 27, 36, 44, 53], kinds: '#z', coin: 3, rest: 19 }),
        run('.....^^^.......^^^......'), END),
    },
    {
      // Rechnen mit Sternen: zu früh ausgegeben fehlt einer
      id: 'umlaufbahn', name: 'Umlaufbahn', difficulty: 3,
      colors: col('#060a2a', '#2a3aba', '#ffb8f0', '#0a103a'), look: look(21, 2, 3),
      music: sterne(146, 44, HM, [0, 5, 3, 6], [0, 2, 3, 6, 5, 3, 2, 4]),
      map: segs(START, run('^^^..........^^^..........^^......'), starGap(3, { put: [['c', 24, 5]] }), run('.....^^^.......^^.......'), starTower(2, { top: [3], w: 8 }), run('.....^^........^^^......'), lanes([12, 11, 12], [[5, 6], [5], [6, 7]], { put: [['c', 11, 7]] }), dashOver(9), run('.....^^.........^^......'),
        starTower(1, { top: [4], w: 8, put: [['s', 20, 5], ['s', 22, 4]] }).map((r, i) => (i === 9 ? r.slice(0, 20) + '^'.repeat(9) + r.slice(29) : r)), run('.....^^^.......^^.......'), drift({ taps: [10, 16, 25, 34, 41, 50], kinds: 'z', coin: 2 }), run('.....^^^.......^^^......'), END),
    },
    {
      // Von Schleuse zu Schleuse, die Schlüssel liegen unbequem
      id: 'raumstation', name: 'Raumstation', difficulty: 3,
      colors: col('#0a1014', '#3a5a6a', '#ffcf6b', '#121a20'), look: look(21, 5, 1),
      music: sterne(138, 42, DOR, [0, 4, 3, 6], [0, 4, 3, 2, 0, 2, 5, 4]),
      map: segs(START, run('^^^..........^^...........^.^.....'), lock(40, [17, 4], 31, { floor: [[10, 2, 1], [15, 2, 2]], low: [[17, 5]], put: [['c', 35, 0]] }), run('.....^^.........^^......'), switchWalls('aaeea', { step: 14 }), lock(30, [12, 2], 22, { spikes: [['z', 12, 0], ['z', 13, 0]] }), run('.....^^^.......^^.......'),
        drift({ taps: [12, 19, 28, 36, 45, 53], kinds: '#z#', key: 2, coin: 4, gate: 64 }), run('.....^^.........^.......'), robot({ w: 66, walls: [[14, 3, 3], [30, 3, 2], [45, 3, 3]], low: [[22, 3]], put: [['c', 46, 5]] }), run('.....^^^.......^^^......'), END),
    },
    {
      // Teilchen fliegen einem entgegen, der Sonnenwind drückt
      id: 'sonnensturm', name: 'Sonnensturm', difficulty: 3,
      colors: col('#1e0600', '#c0480a', '#fff0a0', '#2a0a02'), look: look(21, 3, 5),
      music: sterne(150, 39, AEO, [0, 5, 6, 4], [0, 4, 5, 7, 5, 4, 2, 1]),
      map: segs(START, run('^^^..........^^^..........^^......'), volley(66, [[8, 0], [9, 0], [19, 2], [28, 0], [37, 0], [38, 0], [47, 2], [57, 0]], { put: [['c', 38, 3]] }), starGap(2, { spikes: [['Q', 19, 3]] }), run('.....^^.........^^......'),
        flyer('S', { w: 92, floor: [[18, 3, 2], [48, 3, 3]], ceil: [[33, 3, 3], [62, 3, 2]], wind: [['A', 24, 0, 6, 10], ['V', 54, 0, 6, 10]], spikes: Q([[40, 5], [70, 4]]), put: [['c', 41, 2]] }), run('.....^^^.......^^.......'), drift({ taps: [9, 18, 26, 36, 44, 53], kinds: 'Q', coin: 3 }),
        run('.....^^^.......^^^......'), END),
    },
    {
      // Ring um Ring, dazwischen freie Sprünge
      id: 'saturnringe', name: 'Saturnringe', difficulty: 3,
      colors: col('#140c1e', '#8a6a4a', '#ffe9b8', '#1e142a'), look: look(21, 1, 2),
      music: sterne(144, 45, MIN, [0, 4, 5, 3], [0, 4, 3, 4, 6, 4, 3, 2]),
      map: segs(START, run('^^^..........^^...........^^^.....'), rings([['o', 0, 2], ['o', 3, 3], ['o', 3, 4], ['r', 4, 4], ['o', 3, 4]], { put: [['c', 14, 7]] }), run('.....^^.........^^......'), starGap(1, { len: 12, spikes: [['o', 17, 3]], put: [['c', 21, 5]] }), run('.....^^^.......^^.......'),
        flips([13, 11, 13]), dual({ w: 80, both: [[20, 1], [31, 2], [44, 1]], walls: [[55, 3, 1]] }), run('.....^^.........^^......'), orbChain(4, {}), starTower(2, { top: [3], w: 8, put: [['c', 21, 6]] }), run('.....^^^.......^^^......'), END),
    },
    {
      // Türen, die woanders hinführen, und plötzlich keine Schwerkraft
      id: 'wurmloch', name: 'Wurmloch', difficulty: 4,
      colors: col('#04000e', '#3a0a7a', '#5effd8', '#0a021a'), look: look(5, 5, 3),
      music: sterne(160, 38, PHR, [0, 1, 6, 4], [0, 1, 4, 5, 4, 1, 0, 6]),
      map: segs(START, run('^^^..........^^^..........^^.^^...'), lanes([11, 10, 11, 10], [[4, 5], [4, 5], [5, 6], [4, 5]], { put: [['c', 11, 7]] }), run('.....^^^.......^^.......'), fx('mirror', { on: 1, dur: 0.5 }, 4, 7), drift({ taps: [9, 15, 23, 29, 38, 44, 53, 59], kinds: 'z#', coin: 4 }), fx('mirror', { on: 0, dur: 0.5 }, 0, 7),
        run('.....^^^.......^^^......'), starGap(3, { len: 15, spikes: [['z', 23, 5]], put: [['c', 27, 5]] }), run('.....^^........^^^......'), cave('W', [[14, 4], [19, 7.4], [26, 2.6], [33, 7.4], [40, 2.6], [46, 5]], 2.1), lock(34, [14, 3], 24, { spikes: [['z', 13, 0], ['z', 14, 0], ['z', 14, 6]] }), dashChain([2, 3, 2], {}), run('.....^^^.......^^^......'), END),
    },
    {
      // Der Mondkaiser verteidigt seinen Mond
      id: 'mondkaiser', name: 'Mondkaiser', difficulty: 4,
      colors: col('#02020c', '#3a3a5a', '#fff2b8', '#08081a'), look: look(21, 1, 5),
      music: sterne(156, 36, HM, [0, 5, 3, 4], [0, 2, 3, 5, 7, 5, 3, 2]),
      map: segs(START, run('^^...........^^............'),
        fx('dark', { power: 0.4, dur: 1.5 }, 0, 6), fx('boss', { kind: 12, hp: 6 }, 1, 1), fx('shake', { power: 3, dur: 0.8 }, 1, 3), run('.'.repeat(24)), fx('dark', { power: 0, dur: 0.6 }, 0, 6),
        // 1. Er wirft mit Kratern
        volley(84, [[6, 0], [7, 0], [16, 0], [25, 2], [34, 0], [35, 0], [44, 2], [45, 3], [54, 0], [63, 0], [64, 0], [74, 2]], { put: [['c', 35, 3]] }), fx('boss', { kind: 12, hp: 5 }, 0, 1),
        // 2. Er stellt die Schwerkraft ab
        drift({ taps: [10, 17, 25, 32, 41, 48, 57, 64], kinds: 'Qz', coin: 4 }), fx('boss', { kind: 12, hp: 4 }, 0, 1),
        // 3. Er schliesst die Schleuse
        lock(42, [18, 4], 31, { floor: [[10, 2, 1], [15, 2, 2]], low: [[17, 5]] }), fx('boss', { kind: 12, hp: 3 }, 0, 1), starGap(3, { spikes: Q([[22, 3]]) }), fx('boss', { kind: 12, hp: 2 }, 0, 1),
        // 4. Sternschnuppen-Regen
        flyer('S', { w: 98, spikes: Q([[18, 2], [18, 7], [29, 5], [40, 2], [40, 8], [51, 5], [62, 1], [62, 6], [73, 4]]).concat([['v', 29, 9], ['v', 30, 9], ['^', 29, 0], ['^', 30, 0], ['v', 51, 9], ['v', 52, 9], ['^', 51, 0], ['^', 52, 0]]), put: [['c', 45, 5]] }), fx('boss', { kind: 12, hp: 1 }, 0, 1),
        // 5. Letzter Sprung
        starTower(2, { top: [3], w: 8 }), dashChain([2, 3, 2], {}), fx('boss', { kind: 12, hp: 0 }, -8, 1), run('......^^^..............'), END),
    },
    {
      // Nach Hause: alles zusammen, immer schneller
      id: 'heimflug', name: 'Heimflug', difficulty: 4,
      colors: col('#020614', '#1a4ab0', '#ffffff', '#060c24'), look: look(21, 3, 1),
      music: sterne(170, 41, LYD, [0, 4, 6, 5], [0, 4, 7, 6, 4, 5, 2, 1]),
      map: segs(START, run('^^^..........^^^..........^^^.....'), starGap(2, { spikes: [['z', 17, 5]] }), run('.....^^^.......^^.......'), drift({ taps: [9, 16, 23, 32, 39, 47], kinds: '#', coin: 3 }), run('.....^^^.......^^^......'), bubbles([1, 2, 1]), pendulums('YyYy', { step: 10 }),
        lock(38, [16, 4], 28, { floor: [[10, 2, 2]], low: [[12, 9]], put: [['s', 6, 0]] }), gate('4'), run('...............^^.................^^^.................^^..............'), gate('2'), run('.....^^........^^.......'), starTower(2, { top: [2, 3], w: 9, put: [['c', 20, 8]] }), drift({ taps: [12, 22, 33, 43, 55], kinds: 'z#', speed: '3', coin: 2 }),
        orbChain(5), starGap(3, { len: 15 }), run('.....^^^.......^^^......'), END),
    },
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = WORLD12;
  else root.NeonWorld12 = WORLD12;
})(this);
