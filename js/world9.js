/*
 * Neon Hop – Welt 9 „Meeresgrund“ (Level 101–112): unter Wasser.
 * Im Wasser schwebt man (höher, weiter, langsamer sinken), Luftblasen tragen einen hinauf, bis man sie
 * antippt. Boss: die Tiefenkrake. Level 112 bringt auch die Bosse der ersten vier Welten.
 * Zeichen und Aufbau wie in js/levels.js, Bausteine aus js/kit.js.
 * look.bg 12 = Riff, look.ground 8 = Sand, particles 3 = Blasen; music.style meer.
 */
(function (root) {
  'use strict';
  const Kit = typeof module !== 'undefined' && module.exports ? require('./kit.js') : root.NeonKit;
  const {
    run, pillars, stairs, padTower, orbOver, orbChain, grav, flyer, roller, robot, greens, gate,
    dashOver, dashChain, dual, volley, geysers, switchWalls, hoists, pendulums, presses,
    pool, sea, bubbleTower, bubbles, cave, rings, segs, fx, START, END,
  } = Kit;
  const col = (bgTop, bgBottom, accent, ground) => ({ bgTop, bgBottom, accent, ground });
  const MAJ = [0, 2, 4, 7, 9], MIN = [0, 3, 5, 7, 10], DOR = [0, 2, 3, 5, 7, 9, 10], PHR = [0, 1, 3, 5, 7, 8, 10], LYD = [0, 2, 4, 6, 7, 9, 11], HM = [0, 2, 3, 5, 7, 8, 11];
  const meer = (bpm, r, scale, prog, lead) => ({ bpm, root: r, scale, prog, lead, style: 'meer' });
  const look = (bg2, area, area2) => ({ bg: 12, bg2, ground: 8, area, area2, particles: 3 });
  const Q = (list) => list.map((p) => ['Q', p[0], p[1]]);
  /** Stacheln an Decke (top) und Boden (low) als [x, Anzahl]: im Flug kann man nicht einfach kleben. */
  const rim = (top, low) => {
    const out = [];
    top.forEach(([x, n]) => { for (let i = 0; i < n; i++) out.push(['v', x + i, 9]); });
    low.forEach(([x, n]) => { for (let i = 0; i < n; i++) out.push(['^', x + i, 0]); });
    return out;
  };

  const WORLD9 = [
    {
      id: 'tauchgang', name: 'Tauchgang', difficulty: 1,
      colors: col('#03222e', '#0f7f9a', '#9dffe8', '#06303a'), look: look(1, 1, 5),
      music: meer(116, 48, MAJ, [0, 3, 4, 0], [0, 2, 4, 2, 5, 4, 2, 0]),
      map: segs(START, run('^...........^^............^.......'), pool(60, { low: [[16, 4], [31, 5]], put: [['c', 33, 3]] }),
        run('.....^.........^^.......'), bubbleTower(4, { put: [['c', 19, 6]] }), run('......^^.........^......'),
        pool(74, { floor: [[16, 3, 2], [28, 3, 3], [40, 3, 2]], low: [[52, 5]], put: [['c', 29, 5]] }), stairs([1, 2, 3], { spikes: 2 }), run('......^^.........^......'), END),
    },
    {
      id: 'seifenblasen', name: 'Seifenblasen', difficulty: 1,
      colors: col('#1a1040', '#6a4ad0', '#ffc8f0', '#221650'), look: look(1, 3, 1),
      music: meer(120, 45, LYD, [0, 4, 5, 3], [4, 2, 0, 2, 5, 4, 2, 0]),
      map: segs(START, run('^^...........^.............^......'), bubbleTower(5, { put: [['c', 19, 7]] }), run('.....^^.........^.......'),
        bubbles([1, 1], { put: [['c', 13, 5]] }), pillars([1, 2, 1, 2], { gap: 5 }), pool(62, { low: [[15, 6], [31, 6]], put: [['c', 34, 3]] }),
        run('.....^..........^^......'), bubbles([1, 2, 1]), stairs([1, 2, 3], { spikes: 2 }), END),
    },
    {
      id: 'korallengarten', name: 'Korallengarten', difficulty: 2,
      colors: col('#240a1e', '#c0406a', '#ffd8a0', '#300e26'), look: look(12, 2, 4),
      music: meer(126, 47, MAJ, [0, 5, 3, 4], [4, 2, 4, 2, 0, 2, 4, 5]),
      map: segs(START, run('^^..........^^^...........^.......'), pool(92, { floor: [[14, 2, 2], [25, 2, 3], [36, 2, 2], [47, 2, 3]], low: [[17, 6], [28, 6], [39, 6], [62, 6], [75, 5]], put: [['c', 42, 5]] }),
        run('.....^^........^........'), robot(sea({ w: 78, walls: [[14, 3, 1], [25, 3, 2], [37, 3, 1], [48, 3, 2]], low: [[18, 5], [29, 6], [41, 5], [52, 5]], put: [['c', 44, 3]] })),
        run('.....^^.........^.......'), bubbleTower(5, { len: 10, spikes: [5], put: [['c', 21, 8]] }), run('......^^^........^......'), orbOver(4), END),
    },
    {
      id: 'quallentanz', name: 'Quallentanz', difficulty: 2,
      colors: col('#0a0a30', '#3a2ac0', '#8affea', '#10103c'), look: look(1, 5, 3),
      music: meer(130, 43, DOR, [0, 3, 0, 4], [0, 2, 3, 4, 2, 0, 4, 6]),
      map: segs(START, run('^^...........^^...........^^......'), bubbles([1, 2, 1], { put: [['c', 24, 7]] }), run('.....^^........^........'),
        flyer('X', sea({ w: 92, floor: [[16, 3, 3], [38, 3, 4]], ceil: [[27, 3, 4], [50, 3, 3]], spikes: rim([[36, 2]], [[28, 2], [52, 2]]), put: [['c', 33, 5]] })),
        pool(80, { movers: [['Y', 18, 0], ['Y', 34, 0]], low: [[48, 7], [62, 7]], put: [['c', 51, 3]] }), orbChain(4, {}), bubbleTower(5, { after: 3 }), run('.....^^^.......^^.......'), END),
    },
    {
      id: 'wrack', name: 'Das Wrack', difficulty: 2,
      colors: col('#0a1410', '#3a6a4a', '#ffdca0', '#121e18'), look: look(12, 1, 2),
      music: meer(128, 44, MIN, [0, 5, 6, 4], [0, 3, 1, 4, 3, 1, 0, 4]),
      map: segs(START, run('^^...........^^^..........^.......'),
        // das Wasser steigt Stufe um Stufe
        pool(92, { h: 3, floor: [[24, 4, 2], [44, 4, 3]], low: [[14, 3], [32, 6], [56, 7], [72, 6]], put: [['h', 21, 5], ['h', 40, 9], ['c', 59, 3]] }),
        run('.....^^........^........'), roller('B', sea({ w: 96, low: [[16, 9], [50, 10]], high: [[33, 9]], put: [['c', 45, 5]] })), hoists(3), run('.....^^.........^.......'),
        bubbleTower(6, { len: 9, spikes: [5], put: [['c', 19, 8]] }), stairs([1, 2, 3, 2], { spikes: 3 }), END),
    },
    {
      id: 'strudel', name: 'Strudel', difficulty: 3,
      colors: col('#001a2a', '#0a6ac0', '#ffffff', '#04243a'), look: look(5, 4, 3),
      music: meer(138, 41, MIN, [0, 3, 4, 5], [0, 0, 4, 0, 3, 0, 5, 4]),
      map: segs(START, run('^^^..........^^...........^^^.....'), flyer('S', sea({ w: 100, floor: [[18, 3, 3], [44, 3, 3]], ceil: [[31, 3, 3], [57, 3, 3]], wind: [['A', 22, 0, 6, 10], ['V', 35, 0, 6, 10], ['A', 48, 0, 6, 10]], spikes: rim([[45, 2], [70, 2]], [[32, 2], [58, 2], [78, 2]]), put: [['c', 40, 5]] })),
        run('.....^^^.......^^.......'), geysers(3), bubbles([1, 2, 2, 1], { put: [['c', 38, 6]] }), pool(84, { low: [[14, 7], [30, 7], [46, 7]], floor: [[60, 3, 3]], put: [['c', 49, 3]] }),
        flyer('F', sea({ w: 82, floor: [[14, 2, 3], [34, 2, 4]], ceil: [[24, 2, 4], [44, 2, 3]], spikes: rim([[34, 2]], [[24, 2], [45, 2]]) })), run('.....^^^.......^^^......'), END),
    },
    {
      id: 'leuchtfische', name: 'Leuchtfische', difficulty: 3,
      colors: col('#000208', '#062a4a', '#b8ff5e', '#010610'), look: look(12, 5, 1),
      music: meer(140, 43, DOR, [0, 3, 4, 6], [0, 4, 3, 4, 6, 4, 3, 2]),
      map: segs(START, fx('dark', { power: 0.6, dur: 2 }, 0, 6), run('^^^..........^^...........^.^.....'), pool(96, { low: [[15, 6]], spikes: Q([[29, 0], [30, 0], [42, 3], [52, 0], [53, 0], [54, 0], [66, 3], [76, 0], [77, 0]]), put: [['c', 53, 3]] }),
        flyer('W', { w: 88, floor: [[14, 4, 3], [36, 4, 3]], ceil: [[25, 4, 3], [47, 4, 3]], spikes: Q([[31, 5], [42, 4]]).concat(rim([[62, 2]], [[62, 2]])), put: [['c', 53, 4]] }), run('.....^^^.......^^.......'),
        dual(sea({ w: 96, both: [[22, 2], [37, 3], [53, 2]], put: [['c', 45, 1]] })), run('.....^^.........^^......'), bubbles([1, 1, 2, 1]), fx('dark', { power: 0, dur: 1.5 }, 0, 6), orbChain(4, {}), run('.....^^^.......^^^......'), END),
    },
    {
      id: 'druckkammer', name: 'Druckkammer', difficulty: 3,
      colors: col('#1a0a06', '#a04a1a', '#8af0ff', '#261008'), look: look(12, 2, 5),
      music: meer(142, 40, PHR, [0, 1, 5, 4], [0, 1, 4, 3, 1, 0, 5, 4]),
      map: segs(START, run('^^^..........^^...........^^^.....'), presses(3, { spikes: 2, put: [['c', 27, 1]] }), gate('K'),
        pool(76, { low: [[14, 5], [28, 5], [42, 5], [56, 4]], put: [['c', 30, 2]] }), gate('N'), run('.....^^........^^^......'),
        pool(92, { floor: [[16, 3, 3], [27, 3, 4], [38, 3, 5], [49, 3, 3]], low: [[20, 6], [31, 6], [42, 6], [64, 7]], put: [['c', 39, 7]] }),
        switchWalls('eeaae', { step: 14 }), roller('P', { w: 90, low: [[14, 10], [44, 12]], high: [[28, 10], [60, 8]] }), bubbleTower(6, { len: 11, spikes: [5, 6], after: 3 }), END),
    },
    {
      id: 'tauchboot', name: 'Tauchboot', difficulty: 3,
      colors: col('#14100a', '#8a6a1a', '#5effd8', '#1e180e'), look: look(1, 3, 2),
      music: meer(144, 42, DOR, [0, 5, 3, 4], [0, 4, 2, 4, 5, 4, 2, 1]),
      map: segs(START, run('^^^..........^^^..........^.^.....'), flyer('S', sea({ w: 124, floor: [[16, 3, 4], [38, 3, 5], [60, 3, 4], [82, 3, 3]], ceil: [[27, 3, 4], [49, 3, 4], [71, 3, 5]], spikes: Q([[33, 5], [55, 5], [77, 2]]).concat(rim([[60, 2], [84, 2]], [[28, 2], [50, 2], [72, 2]])), put: [['c', 44, 7]] })),
        run('.....^^^.......^^.......'), dashOver(10), bubbles([1, 2, 1, 2], { step: 11, high: [[26, 2]] }), flyer('F', sea({ w: 92, speed: '3', floor: [[16, 2, 3], [42, 2, 4]], ceil: [[29, 2, 4], [54, 2, 3]], spikes: rim([[42, 2]], [[29, 2], [55, 2]]), put: [['c', 36, 5]] })),
        pool(76, { low: [[14, 7], [31, 7], [48, 7]], put: [['c', 51, 3]] }), pendulums('YyY'), run('.....^^^.......^^^......'), END),
    },
    {
      id: 'abgrund', name: 'Der Abgrund', difficulty: 4,
      colors: col('#000006', '#0a1a4a', '#5ec8ff', '#02030e'), look: look(5, 5, 4),
      music: meer(154, 39, HM, [0, 5, 6, 4], [0, 4, 2, 6, 5, 4, 2, 1]),
      map: segs(START, fx('dark', { power: 0.55, dur: 2 }, 0, 6), run('^^^..........^^^..........^^.^^...'), bubbles([1, 2, 3, 1, 2], { high: [[27, 2], [40, 2]], put: [['c', 32, 7]] }), fx('dark', { power: 0, dur: 1 }, 0, 6),
        pool(108, { low: [[14, 7], [31, 7], [48, 7], [82, 7]], movers: [['Y', 66, 0], ['Y', 74, 0]], put: [['c', 52, 3]] }), gate('3'), run('..........^^^..............^^................^^^...........'), gate('2'),
        flyer('W', { w: 100, speed: '3', floor: [[14, 4, 4], [36, 4, 3], [58, 4, 4]], ceil: [[25, 4, 4], [47, 4, 4]], spikes: Q([[31, 5], [53, 5]]), put: [['c', 42, 5]] }), dual(sea({ w: 100, both: [[22, 3], [38, 3], [56, 4]] })),
        dashChain([2, 2, 2], {}), roller('B', sea({ w: 96, low: [[16, 10], [50, 10]], high: [[33, 10]] })), orbChain(5, {}), run('.....^^^.......^^^......'), pillars([2, 3, 4, 3]), END),
    },
    {
      id: 'tiefenkrake', name: 'Tiefenkrake', difficulty: 4,
      colors: col('#05000e', '#4a1060', '#ff9ec8', '#0c0218'), look: look(12, 1, 5),
      music: meer(152, 38, HM, [0, 5, 3, 4], [0, 2, 3, 5, 7, 5, 3, 2]),
      map: segs(START, run('^^...........^^............'),
        fx('dark', { power: 0.45, dur: 1.5 }, 0, 6), fx('boss', { kind: 9, hp: 5 }, 1, 1), fx('shake', { power: 3, dur: 0.8 }, 1, 3), run('.'.repeat(24)), fx('dark', { power: 0, dur: 0.6 }, 0, 6),
        // 1. Runde: Tinte auf dem Trockenen
        volley(76, [[6, 0], [16, 0], [17, 0], [26, 2], [27, 3], [36, 0], [46, 0], [47, 0], [48, 0], [56, 2], [66, 0], [67, 0]], { put: [['c', 46, 3]] }), fx('boss', { kind: 9, hp: 4 }, 0, 1),
        // 2. Runde: im Wasser schwebend ausweichen
        pool(112, { low: [[14, 6]], spikes: Q([[28, 0], [29, 0], [30, 0], [41, 3], [42, 3], [52, 0], [53, 0], [54, 0], [66, 3], [76, 0], [77, 0], [78, 0], [90, 0], [91, 0]]), put: [['c', 53, 3]] }), fx('boss', { kind: 9, hp: 3 }, 0, 1),
        // 3. Runde: Tauchboot im Tintenhagel
        flyer('S', sea({ w: 108, spikes: Q([[18, 2], [18, 7], [30, 5], [42, 2], [42, 8], [54, 5], [66, 2], [66, 7], [78, 5]]).concat(rim([[28, 3], [52, 3], [76, 3]], [[28, 3], [52, 3], [76, 3]])), put: [['c', 48, 5]] })), fx('boss', { kind: 9, hp: 2 }, 0, 1),
        // 4. Runde: von Blase zu Blase
        run('.....^^.........'), bubbles([1, 2, 1, 2], { put: Q([[24, 8], [46, 8]]) }), fx('boss', { kind: 9, hp: 1 }, 0, 1),
        dual(sea({ w: 96, both: [[22, 4]], spikes: Q([[37, 0], [38, 0], [37, 9], [38, 9], [54, 0], [55, 0], [54, 9], [55, 9]]) })), dashChain([2, 2], {}), fx('boss', { kind: 9, hp: 0 }, -8, 1), run('......^^^.........^^^......'), END),
    },
    {
      id: 'auftauchen', name: 'Auftauchen', difficulty: 4, ownScene: true,
      colors: col('#00000a', '#0a2a6a', '#ffe9a0', '#04061a'), look: { bg: 12, bg2: 5, ground: 8, area: 3, area2: 1, particles: 3 },
      music: meer(168, 40, HM, [0, 5, 3, 4], [0, 4, 2, 6, 7, 4, 2, 5]),
      map: segs(START, run('^^^..........^^^...........'),
        // Ganz unten: die Krake ist wieder da
        fx('dark', { power: 0.5, dur: 1 }, 0, 6), fx('boss', { kind: 9, hp: 2 }, 1, 1), fx('shake', { power: 3, dur: 0.8 }, 1, 3), run('.'.repeat(24)), fx('dark', { power: 0, dur: 0.6 }, 0, 6),
        pool(88, { low: [[14, 7]], spikes: Q([[29, 0], [30, 0], [31, 0], [43, 3], [54, 0], [55, 0], [67, 0], [68, 0]]), put: [['c', 30, 3]] }), fx('boss', { kind: 9, hp: 1 }, 0, 1), bubbles([1, 2, 1], { put: Q([[24, 8]]) }), dashOver(10), fx('boss', { kind: 9, hp: 0 }, -10, 1), run('.....^^^...............'),
        // Stachelbold
        fx('bg', { style: 4, ground: 1 }, 0, 2), fx('particles', { kind: 1 }, 0, 0), fx('color', { theme: 14, fade: 1 }, 0, 9), fx('boss', { kind: 5, hp: 2 }, 1, 1), run('.'.repeat(24)),
        volley(66, [[8, 0], [9, 0], [28, 2], [29, 3], [48, 0], [49, 0]], { low: [[18, 2], [38, 2], [58, 1]] }), fx('boss', { kind: 5, hp: 1 }, 0, 1), pillars([2, 3, 4, 3]), orbChain(3, {}), fx('boss', { kind: 5, hp: 0 }, -8, 1), run('.....^^................'),
        // Wandler
        fx('bg', { style: 2, ground: 3 }, 0, 2), fx('particles', { kind: 3 }, 0, 0), fx('color', { theme: 29, fade: 1 }, 0, 9), fx('boss', { kind: 6, hp: 2 }, 1, 1), run('.'.repeat(24)),
        roller('B', { w: 76, low: [[16, 6]], high: [[30, 6]], spikes: Q([[26, 4], [42, 0], [43, 0], [52, 4]]) }), fx('boss', { kind: 6, hp: 1 }, 0, 1), robot({ w: 54, speed: '3', walls: [[14, 3, 2], [22, 3, 3], [31, 3, 2]], low: [[17, 5], [25, 6], [34, 6]] }), dashOver(10), fx('boss', { kind: 6, hp: 0 }, -10, 1), run('.....^^^...............'),
        // Sternschlund
        fx('bg', { style: 3, ground: 2 }, 0, 2), fx('particles', { kind: 4 }, 0, 0), fx('color', { theme: 39, fade: 1 }, 0, 9), fx('boss', { kind: 7, hp: 2 }, 1, 1), run('.'.repeat(24)),
        grav({ w: 64, v: [18, 30, 31], put: Q([[41, 9]]).concat([['c', 24, 7]]) }), fx('boss', { kind: 7, hp: 1 }, 0, 1), dual({ w: 78, both: [[18, 2], [44, 2]], put: Q([[30, 0], [31, 0], [30, 9], [31, 9]]) }), dashOver(10), fx('boss', { kind: 7, hp: 0 }, -10, 1), run('.....^^^...............'),
        // Zeitfresser: das letzte Hindernis vor der Oberfläche
        fx('bg', { style: 5, ground: 0 }, 0, 2), fx('particles', { kind: 1 }, 0, 0), fx('color', { theme: 49, fade: 1 }, 0, 9), fx('boss', { kind: 8, hp: 3 }, 1, 1), fx('shake', { power: 3, dur: 1 }, 1, 3), run('.'.repeat(24)),
        gate('3'), volley(80, [[14, 0], [15, 0], [40, 2], [54, 0], [55, 0]], { low: [[27, 2], [68, 2]] }), gate('2'), fx('boss', { kind: 8, hp: 2 }, 0, 1), dashChain([2, 3], {}), fx('boss', { kind: 8, hp: 1 }, 0, 1),
        // auftauchen: das Wasser fällt, Nordlicht
        fx('bg', { style: 6, ground: 8 }, 0, 2), fx('color', { theme: 101, fade: 1.5 }, 0, 9), pool(100, { low: [[14, 7], [31, 7], [52, 6], [70, 3]], put: [['h', 47, 5], ['h', 65, 2], ['c', 35, 3]] }), orbOver(5), fx('boss', { kind: 8, hp: 0 }, -8, 1), fx('flash', { color: 1, dur: 1 }, -6, 5), run('......^^^..............'), END),
    },
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = WORLD9;
  else root.NeonWorld9 = WORLD9;
})(this);
