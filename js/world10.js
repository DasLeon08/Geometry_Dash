/*
 * Neon Hop – Welt 10 „Jahrmarkt“ (Level 113–125): alles, was man bis hierher kann, neu gemischt.
 * Jedes Level ist eine Bude oder eine Bahn (Idee steht über der Karte). Boss: der Zirkusdirektor Zampano;
 * Level 125 ist die grosse Parade mit den Bossen der Welten 5 bis 10.
 * Zeichen und Aufbau wie in js/levels.js, Bausteine aus js/kit.js.
 * look.bg 13 = Riesenrad und Zelte, look.ground 9 = Bretterboden, particles 8 = Konfetti; music.style zirkus.
 */
(function (root) {
  'use strict';
  const Kit = typeof module !== 'undefined' && module.exports ? require('./kit.js') : root.NeonKit;
  const {
    run, pillars, stairs, padTower, orbOver, orbChain, flyer, roller, robot, greens, saws, gate, dashOver, dashChain, dual, volley, geysers,
    switchWalls, switchBridge, hoist, hoists, pendulums, presses, swell, pool, sea, bubbleTower, bubbles, cave, rings, flips, lanes, segs, fx, START, END,
  } = Kit;
  const col = (bgTop, bgBottom, accent, ground) => ({ bgTop, bgBottom, accent, ground });
  const MAJ = [0, 2, 4, 7, 9], MIN = [0, 3, 5, 7, 10], DOR = [0, 2, 3, 5, 7, 9, 10], PHR = [0, 1, 3, 5, 7, 8, 10], LYD = [0, 2, 4, 6, 7, 9, 11], HM = [0, 2, 3, 5, 7, 8, 11];
  const zirkus = (bpm, r, scale, prog, lead) => ({ bpm, root: r, scale, prog, lead, style: 'zirkus' });
  const look = (bg2, area, area2) => ({ bg: 13, bg2, ground: 9, area, area2, particles: 8 });
  const Q = (list) => list.map((p) => ['Q', p[0], p[1]]);
  /** Stacheln an Decke (top) und Boden (low) als [x, Anzahl]: im Flug kann man nicht einfach kleben. */
  const rim = (top, low) => {
    const out = [];
    top.forEach(([x, n]) => { for (let i = 0; i < n; i++) out.push(['v', x + i, 9]); });
    low.forEach(([x, n]) => { for (let i = 0; i < n; i++) out.push(['^', x + i, 0]); });
    return out;
  };

  const WORLD10 = [
    {
      // Zum Aufwärmen ein bisschen von allem
      id: 'kassenhaeuschen', name: 'Kassenhäuschen', difficulty: 1,
      colors: col('#2a0a3a', '#a03a7a', '#ffe08a', '#341046'), look: look(1, 1, 5),
      music: zirkus(122, 48, MAJ, [0, 3, 4, 0], [4, 2, 4, 5, 4, 2, 0, 2]),
      map: segs(START, run('^...........^^............^.......'), rings([['r', 0, 2], ['o', 4, 2]], { put: [['c', 13, 4]] }), run('.....^.........^^.......'), hoist({ put: [['c', 20, 6]] }),
        cave('F', [[14, 4], [28, 6], [42, 3.5], [52, 5]], 2.7), run('......^^.........^......'), pillars([1, 2, 1, 2], { gap: 5 }), bubbleTower(4, { put: [['c', 19, 6]] }), END),
    },
    {
      // Weich und luftig: Blasen, Aufwind, ein Sprint
      id: 'zuckerwatte', name: 'Zuckerwatte', difficulty: 1,
      colors: col('#3a1a5a', '#e07ab8', '#fff0ff', '#4a2068'), look: look(4, 5, 3),
      music: zirkus(126, 45, LYD, [0, 4, 5, 3], [0, 2, 4, 6, 4, 2, 5, 4]),
      map: segs(START, run('^^...........^............^^......'), bubbles([1, 1], { put: [['c', 13, 5]] }), run('.....^.........^^.......'), geysers(2, { put: [['c', 14, 6]] }), stairs([1, 2, 3], { spikes: 2 }),
        cave('S', [[14, 4], [28, 6.5], [42, 3.5], [54, 6]], 2.8, { put: [['c', 42, 3]] }), run('.....^^.........^.......'), dashOver(7), pillars([1, 2, 3, 2], { gap: 5 }), END),
    },
    {
      // Es dreht sich: Lifte, Ring-Treppe, Decke und Boden
      id: 'kettenkarussell', name: 'Kettenkarussell', difficulty: 2,
      colors: col('#0a1a3a', '#3a5ac0', '#ffd84a', '#0e2048'), look: look(1, 4, 2),
      music: zirkus(132, 47, MAJ, [0, 5, 3, 4], [0, 4, 2, 4, 5, 4, 2, 4]),
      map: segs(START, run('^^..........^^^...........^.......'), hoists(4, { put: [['c', 27, 5]] }), run('.....^^.........^.......'), rings([['o', 0, 2], ['o', 3, 3], ['o', 3, 4], ['r', 4, 4]], { put: [['c', 16, 7]] }),
        flips([13, 11, 13], { put: [['c', 14, 8]] }), run('.....^.........^^^......'), swell(24, []), dashChain([2, 2], {}), run('......^^........^.......'), END),
    },
    {
      // Im Dunkeln fliegt einem etwas entgegen
      id: 'geisterbahn', name: 'Geisterbahn', difficulty: 2,
      colors: col('#04080a', '#1a4a3a', '#b8ffb0', '#081410'), look: look(2, 5, 4),
      music: zirkus(128, 43, HM, [0, 5, 3, 4], [0, 2, 3, 2, 6, 5, 3, 2]),
      map: segs(START, run('^^...........^^...........^^......'), fx('dark', { power: 0.65, dur: 1.5 }, 0, 6), volley(56, [[8, 0], [19, 0], [30, 2], [40, 0], [41, 0]], { put: [['c', 30, 0]] }), lanes([13, 12, 13], [[5, 6], [6], [6, 7]], { put: [['c', 13, 7]] }),
        fx('flash', { color: 4, dur: 0.6 }, 0, 5), run('.....^^........^^.......'), cave('X', [[14, 4], [26, 6.8], [38, 3], [50, 6.5], [58, 4]], 2.5, { put: [['c', 38, 3]] }), fx('dark', { power: 0, dur: 1.5 }, 0, 6),
        pendulums('YyY'), run('.....^^^.......^^.......'), END),
    },
    {
      // Alles doppelt und verkehrt herum
      id: 'spiegelkabinett', name: 'Spiegelkabinett', difficulty: 2,
      colors: col('#0a1a2a', '#4a8ab0', '#ffe0ff', '#0e2436'), look: look(3, 3, 1),
      music: zirkus(130, 44, DOR, [0, 3, 0, 4], [0, 3, 2, 4, 4, 2, 3, 0]),
      map: segs(START, run('^^...........^^^..........^.......'), dual({ w: 78, both: [[20, 1], [31, 2]], walls: [[42, 3, 1]], put: [['c', 31, 3]] }), fx('mirror', { on: 1, dur: 0.6 }, 2, 7), run('.....^^.........^^......'), greens({ coin: true }), fx('mirror', { on: 0, dur: 0.6 }, 2, 7),
        run('.....^.........^^^......'), dual({ w: 84, mode: 'S', walls: [[20, 3, 1], [46, 3, 2]], blocks: [[33, 4, 3, 2]], put: [['c', 41, 1]] }), stairs([1, 2, 1, 2], { spikes: 3 }), END),
    },
    {
      // Langsam hinauf, blitzschnell hinunter
      id: 'achterbahn', name: 'Achterbahn', difficulty: 3,
      colors: col('#1a0a00', '#c0501a', '#fff0a0', '#240e02'), look: look(5, 1, 3),
      music: zirkus(148, 41, MIN, [0, 5, 6, 4], [0, 3, 4, 3, 5, 4, 3, 1]),
      map: segs(START, run('^^^..........^^...........^^^.....'), cave('S', [[14, 3], [30, 7.2], [34, 7.2]], 1.8, { speed: '1', put: [['c', 30, 7]] }), run('.....^^.........^^......'), cave('S', [[18, 7], [34, 2.6], [50, 7.2], [66, 2.6], [78, 5]], 2.4, { speed: '4', put: [['c', 50, 7]] }), run('......^^^.......^^......'),
        hoist({ len: 12, spikes: [5], after: 3 }), cave('W', [[14, 4], [19, 7.5], [26, 2.5], [33, 7.5], [40, 2.5], [46, 5]], 2.2, { speed: '3', put: [['c', 33, 7]] }), run('.....^^^.......^^^......'), END),
    },
    {
      // Scharfe Kurven: Ebenen wechseln, klein und gross
      id: 'wilde-maus', name: 'Wilde Maus', difficulty: 3,
      colors: col('#0a2010', '#2a8a4a', '#fff07a', '#0e2a16'), look: look(4, 2, 5),
      music: zirkus(150, 45, MAJ, [0, 4, 5, 3], [4, 5, 4, 2, 0, 2, 4, 6]),
      map: segs(START, run('^^^..........^^^..........^.^.....'), lanes([11, 10, 11, 10], [[4, 5], [4, 5], [4, 5], [5, 6]], { put: [['c', 12, 7]] }), cave('F', [[12, 4], [20, 6.5], [28, 3], [36, 6.5], [44, 3], [50, 5]], 2, { mini: true, put: [['c', 28, 3]] }), run('.....^^^.......^^.......'),
        roller('B', { w: 74, speed: '3', low: [[13, 8], [42, 8]], high: [[27, 9]], put: [['c', 36, 5]] }), pillars([1, 3, 2, 4], { gap: 4 }), pendulums('yYyY', { step: 10 }), run('.....^^^.......^^^......'), END),
    },
    {
      // Treffen und getroffen werden: Geschosse, Klappziele, Pendel
      id: 'schiessbude', name: 'Schiessbude', difficulty: 3,
      colors: col('#1a0616', '#8a1a4a', '#ffd0a0', '#240a1e'), look: look(2, 4, 1),
      music: zirkus(146, 43, DOR, [0, 3, 4, 6], [0, 4, 3, 4, 6, 4, 3, 2]),
      map: segs(START, run('^^^..........^^...........^^^.....'), volley(66, [[8, 0], [9, 0], [19, 2], [20, 3], [29, 0], [38, 0], [39, 0], [48, 2], [57, 0]], { put: [['c', 38, 3]] }), switchWalls('aaeea', { step: 14, put: [['c', 22, 3]] }), run('.....^^^.......^^.......'),
        flyer('F', { w: 86, floor: [[16, 2, 2], [44, 2, 3]], ceil: [[30, 2, 3]], spikes: Q([[23, 2], [23, 7], [37, 5], [51, 2], [51, 7], [59, 4]]).concat(rim([[37, 2], [60, 2]], [[30, 2], [58, 2]])), put: [['c', 37, 2]] }), pendulums('YYyYy', { step: 10 }), run('.....^^^.......^^^......'), END),
    },
    {
      // Hinauf und wieder hinunter: Blasen, Lifte, steigendes Wasser
      id: 'riesenrad', name: 'Riesenrad', difficulty: 3,
      colors: col('#04061e', '#2a2a8a', '#ffc46b', '#080a2a'), look: look(12, 1, 4),
      music: zirkus(142, 42, LYD, [0, 6, 4, 5], [0, 4, 6, 7, 6, 4, 2, 4]),
      map: segs(START, run('^^^..........^^...........^.^.....'), bubbles([1, 2, 1, 2], { put: [['c', 24, 7]] }), hoists(5, { w: 6, put: [['c', 33, 7]] }), run('.....^^^.......^^.......'), pool(80, { h: 3, floor: [[24, 4, 2], [43, 4, 3]], low: [[13, 4], [31, 6], [55, 7]], put: [['h', 21, 6], ['h', 40, 9]] }),
        cave('X', [[14, 4], [25, 7.4], [36, 2.8], [47, 7.4], [57, 4]], 2.1, { put: [['c', 36, 3]] }), swell(20, [[15, 7, 3]]), run('.....^^^.......^^^......'), END),
    },
    {
      // Es rumst: Balken, Pressen, Sägen
      id: 'autoscooter', name: 'Autoscooter', difficulty: 3,
      colors: col('#10101a', '#3a3a7a', '#5effd8', '#181826'), look: look(5, 3, 2),
      music: zirkus(152, 40, PHR, [0, 1, 5, 4], [0, 1, 4, 3, 1, 0, 5, 4]),
      map: segs(START, run('^^^..........^^^..........^^^.....'), roller('B', { w: 94, low: [[14, 8], [36, 8], [58, 8]], high: [[25, 8], [47, 8]], blocks: [[37, 5, 5, 1]], put: [['c', 39, 7]] }), run('.....^^........^^^......'), presses(4, { spikes: 2, step: 11, put: [['c', 26, 1]] }),
        saws({ w: 46, saws: [[8, 0], [9, 0], [19, 0], [28, 0], [29, 0], [38, 0]] }), dual({ w: 84, mode: 'B', both: [[22, 2], [36, 2], [50, 2]] }), rings([['r', 0, 2], ['o', 3, 2], ['r', 4, 3], ['o', 3, 3], ['o', 4, 4]], { put: [['c', 21, 6]] }), run('.....^^^.......^^^......'), END),
    },
    {
      // Es kracht und leuchtet: Ringe, Geysire, Sprint, Tempo 4
      id: 'feuerwerk', name: 'Feuerwerk', difficulty: 4,
      colors: col('#000010', '#2a0a5a', '#ff8ad8', '#06041a'), look: look(5, 3, 4),
      music: zirkus(168, 41, HM, [0, 5, 3, 6], [0, 4, 7, 6, 4, 5, 2, 1]),
      map: segs(START, run('^^^..........^^^..........^^.^^...'), rings([['o', 0, 2], ['o', 3, 3], ['o', 3, 4], ['o', 3, 5], ['n', 3, 6], ['o', 3, 2], ['o', 4, 3]], { put: [['c', 14, 7]] }), run('.....^^^.......^^.......'), geysers(5, { high: [[26, 3], [44, 3]], put: [['c', 38, 5]] }), dashChain([2, 3, 2], {}),
        fx('flash', { color: 1, dur: 0.5 }, 0, 5), gate('4'), run('...............^^.................^^^.................^^..............'), gate('2'), cave('W', [[14, 4], [18, 7.8], [24, 2.2], [30, 7.8], [36, 2.2], [42, 7.8], [48, 4]], 2, { speed: '3', put: [['c', 30, 8]] }), run('.....^^^.......^^^......'),
        switchBridge(4), cave('S', [[14, 4], [24, 7.4], [34, 2.6], [44, 7.4], [54, 2.6], [62, 5]], 1.9), orbChain(6), run('.....^^^.......^^^......'), END),
    },
    {
      // Der Direktor persönlich
      id: 'zampano', name: 'Zampano', difficulty: 4,
      colors: col('#140004', '#7a0a1a', '#ffe08a', '#1e0408'), look: look(13, 1, 5),
      music: zirkus(160, 38, HM, [0, 5, 3, 4], [0, 2, 3, 5, 7, 5, 3, 2]),
      map: segs(START, run('^^...........^^............'),
        fx('dark', { power: 0.45, dur: 1.5 }, 0, 6), fx('boss', { kind: 10, hp: 6 }, 1, 1), fx('shake', { power: 3, dur: 0.8 }, 1, 3), run('.'.repeat(24)), fx('dark', { power: 0, dur: 0.6 }, 0, 6),
        // 1. Nummer: Jonglieren
        volley(86, [[6, 0], [15, 0], [16, 0], [25, 2], [26, 3], [35, 0], [36, 0], [45, 2], [54, 0], [55, 0], [56, 0], [66, 2], [75, 0], [76, 0]], { put: [['c', 55, 3]] }), fx('boss', { kind: 10, hp: 5 }, 0, 1),
        // 2. Nummer: Trapez
        rings([['o', 0, 2], ['o', 3, 3], ['o', 4, 3], ['o', 4, 3], ['o', 3, 4], ['o', 4, 4]]), hoists(4, { put: Q([[23, 9], [30, 1]]) }), fx('boss', { kind: 10, hp: 4 }, 0, 1),
        // 3. Nummer: fliegende Messer
        flyer('S', { w: 108, spikes: Q([[18, 2], [18, 7], [29, 5], [40, 2], [40, 8], [51, 5], [62, 1], [62, 6], [73, 4], [84, 2], [84, 7]]).concat(rim([[28, 3], [50, 3], [72, 3]], [[28, 3], [50, 3], [72, 3]])), put: [['c', 45, 5]] }), fx('boss', { kind: 10, hp: 3 }, 0, 1),
        // 4. Nummer: der doppelte Zampano
        dual({ w: 92, both: [[22, 1], [63, 3]], spikes: Q([[34, 0], [34, 9], [44, 0], [45, 0], [44, 9], [45, 9], [56, 4], [56, 5]]), put: [['c', 39, 2]] }), fx('boss', { kind: 10, hp: 2 }, 0, 1),
        // 5. Nummer: Raubtiere und Reifen
        pendulums('YyYY', { step: 10, put: Q([[25, 3]]) }), fx('boss', { kind: 10, hp: 1 }, 0, 1), dashChain([2, 3, 2], {}), fx('boss', { kind: 10, hp: 0 }, -8, 1), run('......^^^..............'), END),
    },
    {
      // Alle Bosse der Welten 5 bis 10 ziehen vorbei
      id: 'grosse-parade', name: 'Die grosse Parade', difficulty: 4, ownScene: true,
      colors: col('#0a0014', '#5a1a7a', '#ffffff', '#12021e'), look: { bg: 13, bg2: 5, ground: 9, area: 3, area2: 1, particles: 8 },
      music: zirkus(174, 40, HM, [0, 5, 3, 4], [0, 4, 2, 6, 7, 4, 2, 5]),
      map: segs(START, run('^^^..........^^^...........'),
        // Frostkönig
        fx('bg', { style: 7, ground: 4 }, 0, 2), fx('particles', { kind: 2 }, 0, 0), fx('color', { theme: 61, fade: 1 }, 0, 9), fx('boss', { kind: 1, hp: 2 }, 1, 1), fx('shake', { power: 2, dur: 0.8 }, 1, 3), run('.'.repeat(24)),
        volley(60, [[5, 0], [14, 0], [15, 0], [24, 2], [25, 3], [34, 0], [43, 0], [44, 0], [52, 2]], { put: [['c', 24, 0]] }), fx('boss', { kind: 1, hp: 1 }, 0, 1), cave('W', [[14, 4], [18, 7.5], [24, 2.4], [30, 7.5], [36, 4]], 2.2, { speed: '3' }), dashOver(10), fx('boss', { kind: 1, hp: 0 }, -10, 1), run('.....^^................'),
        // Glutkern
        fx('bg', { style: 9, ground: 5 }, 0, 2), fx('particles', { kind: 5 }, 0, 0), fx('color', { theme: 73, fade: 1 }, 0, 9), fx('boss', { kind: 2, hp: 2 }, 1, 1), run('.'.repeat(24)),
        geysers(4, { high: [[35, 3]], put: Q([[23, 8]]) }), fx('boss', { kind: 2, hp: 1 }, 0, 1), rings([['o', 0, 2], ['o', 3, 3], ['o', 4, 3], ['o', 4, 4]]), dashOver(9), fx('boss', { kind: 2, hp: 0 }, -10, 1), run('.....^^^...............'),
        // Störbild
        fx('bg', { style: 10, ground: 6 }, 0, 2), fx('particles', { kind: 6 }, 0, 0), fx('color', { theme: 85, fade: 1 }, 0, 9), fx('glitch', { power: 3, dur: 1 }, 0, 4), fx('boss', { kind: 3, hp: 2 }, 1, 1), run('.'.repeat(24)),
        switchWalls('eea', { step: 15 }), fx('boss', { kind: 3, hp: 1 }, 0, 1), lanes([12, 11, 12], [[4, 5], [5], [4, 5]]), dashOver(10), fx('boss', { kind: 3, hp: 0 }, -10, 1), run('.....^^................'),
        // Taktgeber
        fx('bg', { style: 11, ground: 7 }, 0, 2), fx('particles', { kind: 7 }, 0, 0), fx('color', { theme: 98, fade: 1 }, 0, 9), fx('boss', { kind: 4, hp: 2 }, 1, 1), run('.'.repeat(24)),
        hoists(5, { w: 6, put: Q([[21, 9]]) }), fx('boss', { kind: 4, hp: 1 }, 0, 1), presses(3, { spikes: 2, step: 11 }), dashOver(10), fx('boss', { kind: 4, hp: 0 }, -10, 1), run('.....^^^...............'),
        // Tiefenkrake
        fx('bg', { style: 12, ground: 8 }, 0, 2), fx('particles', { kind: 3 }, 0, 0), fx('color', { theme: 110, fade: 1 }, 0, 9), fx('boss', { kind: 9, hp: 2 }, 1, 1), run('.'.repeat(24)),
        pool(80, { low: [[14, 6]], spikes: Q([[28, 0], [29, 0], [30, 0], [41, 3], [52, 0], [53, 0]]), put: [['c', 29, 3]] }), fx('boss', { kind: 9, hp: 1 }, 0, 1), bubbles([1, 2, 1]), dashOver(10), fx('boss', { kind: 9, hp: 0 }, -10, 1), run('.....^^................'),
        // Zampano verbeugt sich
        fx('bg', { style: 13, ground: 9 }, 0, 2), fx('particles', { kind: 8 }, 0, 0), fx('color', { theme: 123, fade: 1 }, 0, 9), fx('boss', { kind: 10, hp: 3 }, 1, 1), fx('shake', { power: 3, dur: 1 }, 1, 3), run('.'.repeat(24)),
        volley(58, [[6, 0], [7, 0], [16, 2], [25, 0], [26, 0], [35, 2], [36, 3], [45, 0], [46, 0], [47, 0]]), fx('boss', { kind: 10, hp: 2 }, 0, 1), cave('S', [[16, 4], [28, 7.2], [40, 2.8], [52, 7.2], [62, 4]], 2.2, { speed: '3', put: [['c', 40, 3]] }), fx('boss', { kind: 10, hp: 1 }, 0, 1),
        dashChain([2, 2, 2], {}), fx('boss', { kind: 10, hp: 0 }, -8, 1), fx('flash', { color: 1, dur: 1 }, -6, 5), run('......^^^..............'), END),
    },
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = WORLD10;
  else root.NeonWorld10 = WORLD10;
})(this);
