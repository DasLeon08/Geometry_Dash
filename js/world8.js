/*
 * Neon Hop – Welt 8 „Uhrwerk“ (Level 88–100): alles bewegt sich.
 * Lifte (M steigt, L sinkt), Pendelsägen (Y springen, y unten bleiben), Pressen und der Boss
 * Taktgeber; Level 100 ist das grosse Finale mit allen vier Bossen.
 * Zeichen und Aufbau wie in js/levels.js, Bausteine aus js/kit.js.
 * look.bg 11 = Zahnräder, look.ground 7 = Messing, particles 7 = Dampf; music.style uhr.
 */
(function (root) {
  'use strict';
  const Kit = typeof module !== 'undefined' && module.exports ? require('./kit.js') : root.NeonKit;
  const {
    run, pillars, stairs, padTower, orbOver, orbChain, flyer, roller, robot, teleSafe: tele, greens, saws, gate,
    dashOver, dashChain, dual, volley, lift, geysers, switchWalls, switchBridge, hoist, hoists, pendulums, presses, swell, cave, rings,
    segs, fx, START, END,
  } = Kit;
  const col = (bgTop, bgBottom, accent, ground) => ({ bgTop, bgBottom, accent, ground });
  const MAJ = [0, 2, 4, 7, 9], MIN = [0, 3, 5, 7, 10], DOR = [0, 2, 3, 5, 7, 9, 10], PHR = [0, 1, 3, 5, 7, 8, 10], LYD = [0, 2, 4, 6, 7, 9, 11], HM = [0, 2, 3, 5, 7, 8, 11];
  const uhr = (bpm, r, scale, prog, lead) => ({ bpm, root: r, scale, prog, lead, style: 'uhr' });
  const look = (bg2, area, area2) => ({ bg: 11, bg2, ground: 7, area, area2, particles: 7 });
  const Q = (list) => list.map((p) => ['Q', p[0], p[1]]);
  /** Stacheln an Decke (top) und Boden (low) als [x, Anzahl]: im Flug kann man nicht einfach kleben. */
  const rim = (top, low) => {
    const out = [];
    top.forEach(([x, n]) => { for (let i = 0; i < n; i++) out.push(['v', x + i, 9]); });
    low.forEach(([x, n]) => { for (let i = 0; i < n; i++) out.push(['^', x + i, 0]); });
    return out;
  };

  const WORLD8 = [
    {
      id: 'aufgezogen', name: 'Aufgezogen', difficulty: 1,
      colors: col('#1a1226', '#8a5a2a', '#ffd98a', '#2a1c14'), look: look(2, 1, 5),
      music: uhr(124, 48, MAJ, [0, 3, 4, 0], [0, 2, 4, 5, 4, 2, 0, 2]),
      map: segs(START, run('^...........^^............^.......'), hoist({ put: [['c', 20, 6]] }), run('.....^.........^^.......'),
        hoists(2, { put: [['c', 17, 7]] }), pillars([1, 2, 3, 1], { gap: 5 }), run('......^^.........^......'),
        pendulums('YY'), rings([['r', 0, 2], ['o', 4, 2]], { put: [['c', 13, 4]] }), stairs([1, 2, 1, 2], { spikes: 2 }), END),
    },
    {
      id: 'zahnradbahn', name: 'Zahnradbahn', difficulty: 1,
      colors: col('#0a1a24', '#1f6a72', '#ffe0a0', '#0c2430'), look: look(1, 3, 1),
      music: uhr(128, 45, LYD, [0, 4, 5, 3], [4, 2, 0, 2, 5, 4, 2, 0]),
      map: segs(START, run('^^...........^.............^^......'), pendulums('YyY', { put: [['c', 22, 1]] }), hoists(3),
        run('.....^..........^^......'), flyer('S', { w: 78, floor: [[16, 3, 3]], ceil: [[26, 3, 3]], movers: [['M', 36, 0, 3, 3], ['L', 46, 4, 3, 6]], put: [['c', 31, 5]] }),
        orbOver(4), hoist({ len: 10, put: [['c', 21, 6]] }), run('......^.^.......^.......'), END),
    },
    {
      id: 'kuckucksuhr', name: 'Kuckucksuhr', difficulty: 2,
      colors: col('#1a0f0a', '#7a3a1a', '#ffc46b', '#2a160c'), look: look(3, 2, 4),
      music: uhr(134, 47, MAJ, [0, 5, 3, 4], [4, 2, 4, 2, 0, 2, 4, 5]),
      map: segs(START, run('^^..........^^^..........^^.......'), presses(3, { put: [['c', 27, 1]] }), run('.....^^........^........'),
        flyer('F', { w: 84, floor: [[16, 3, 2]], ceil: [[26, 3, 4]], movers: [['M', 38, 0, 3, 2], ['L', 50, 4, 3, 6]], put: [['c', 39, 7]] }),
        hoists(4, { gap: 3 }), pendulums('yYY'), orbChain(3, { coin: true }), stairs([1, 2, 3, 2], { spikes: 3 }), END),
    },
    {
      id: 'federwerk', name: 'Federwerk', difficulty: 2,
      colors: col('#04161a', '#0a7a6a', '#d8ffb0', '#06221f'), look: look(4, 5, 3),
      music: uhr(136, 43, DOR, [0, 3, 0, 4], [0, 2, 3, 4, 2, 0, 4, 6]),
      map: segs(START, run('^^...........^^...........^^......'), padTower({ h: 4 }), hoist({ len: 14, spikes: [6, 7], put: [['c', 23, 7]] }), run('.....^^.........^^......'),
        greens({ coin: true }), robot({ w: 70, walls: [[14, 3, 2], [21, 3, 1], [28, 3, 3], [37, 3, 2]], low: [[17, 4], [24, 4], [31, 6], [40, 5]] }),
        hoists(3, { w: 6, put: [['c', 21, 7]] }), run('.....^^........^^.......'), padTower({ h: 3 }), END),
    },
    {
      id: 'schwungrad', name: 'Schwungrad', difficulty: 2,
      colors: col('#12061e', '#6a2a8a', '#ffb0a0', '#1c0a2c'), look: look(5, 1, 2),
      music: uhr(140, 44, MIN, [0, 5, 6, 4], [0, 3, 1, 4, 3, 1, 0, 4]),
      map: segs(START, run('^^...........^^^..........^.......'), roller('B', { w: 90, low: [[14, 8], [40, 8]], high: [[27, 8], [54, 8]], spikes: [['Y', 66, 0]], put: [['c', 34, 5]] }),
        pendulums('YyYy'), hoists(4), dashOver(9, { put: [['c', 15, 3]] }), run('.....^^........^.......'),
        roller('P', { w: 72, low: [[14, 10]], high: [[30, 10]], spikes: [['Y', 26, 0]] }), swell(24, [], { put: [['c', 16, 6]] }), END),
    },
    {
      id: 'dampfkessel', name: 'Dampfkessel', difficulty: 2,
      colors: col('#160a0c', '#a0402a', '#ffe9c8', '#260f10'), look: look(2, 4, 1),
      music: uhr(142, 42, DOR, [0, 5, 3, 4], [0, 4, 2, 4, 5, 4, 2, 1]),
      map: segs(START, run('^^...........^.^..........^^......'), lift(5, { spikes: [5], put: [['c', 15, 7]] }), hoists(3, { gap: 3 }), run('.....^^.........^.......'),
        presses(3, { spikes: 2 }), geysers(3, { put: [['c', 22, 5]] }), flyer('S', { w: 92, floor: [[16, 3, 3]], movers: [['L', 26, 3, 3, 7], ['M', 36, 0, 3, 4], ['L', 46, 4, 3, 6]], wind: [['A', 19, 0, 5, 9], ['V', 30, 0, 5, 10]], spikes: rim([[62, 2]], [[54, 2], [68, 2]]), put: [['c', 41, 6]] }),
        hoist({ after: 2 }), run('......^^^.......^.......'), END),
    },
    {
      id: 'sekundenzeiger', name: 'Sekundenzeiger', difficulty: 3,
      colors: col('#02040e', '#1a3a7a', '#ffd84a', '#060a22'), look: look(3, 5, 4),
      music: uhr(152, 41, MIN, [0, 3, 4, 5], [0, 0, 4, 0, 3, 0, 5, 4]),
      map: segs(START, gate('3'), run('...........^^.............^^..............^^^..........'), pendulums('YYyYYy', { step: 11 }), gate('2'), hoists(4, { w: 5, put: [['c', 27, 5]] }),
        flyer('W', { w: 88, floor: [[14, 4, 3]], ceil: [[21, 4, 4]], movers: [['M', 30, 0, 4, 3], ['L', 41, 4, 4, 6], ['M', 52, 0, 4, 3]], put: [['c', 47, 5]] }),
        presses(4, { step: 10, spikes: 2 }), orbChain(5, { coin: true }), run('.....^^^.......^^^......'), hoist({ len: 14, spikes: [5, 6], after: 3 }), END),
    },
    {
      id: 'pendelschlag', name: 'Pendelschlag', difficulty: 3,
      colors: col('#0e0208', '#8a1a3a', '#ffd0a0', '#1c0610'), look: look(5, 2, 3),
      music: uhr(154, 43, HM, [0, 5, 3, 4], [0, 2, 3, 6, 5, 3, 2, 0]),
      map: segs(START, run('^^^..........^^...........^^^.....'), pendulums('YyYYyY', { step: 9, put: [['c', 28, 1]] }),
        flyer('X', { w: 90, floor: [[14, 3, 4]], ceil: [[24, 3, 4]], movers: [['M', 34, 0, 3, 4], ['L', 46, 3, 3, 7], ['M', 58, 0, 3, 3]], put: [['c', 40, 5]] }),
        hoists(4, { high: [[14, 2], [32, 2]] }), saws({ w: 44, saws: [[8, 0], [9, 0], [18, 0], [19, 0], [28, 0], [36, 0]] }), swell(20, [[15, 7, 3]], { put: [['c', 22, 5]] }),
        run('.....^^^.......^^^......'), pillars([2, 3, 4, 3]), END),
    },
    {
      id: 'unruh', name: 'Unruh', difficulty: 3,
      colors: col('#04100a', '#1a6a3a', '#ffe08a', '#081c12'), look: look(4, 4, 5),
      music: uhr(156, 40, PHR, [0, 1, 5, 4], [0, 1, 4, 3, 1, 0, 5, 4]),
      map: segs(START, run('^^^..........^^^..........^.^.....'), dual({ w: 92, both: [[20, 1], [32, 2], [46, 1]], put: [['c', 39, 9]] }), hoists(5, { w: 6 }),
        run('.....^^........^^^......'), tele({ len: 16, top: [14], coin: true }), pendulums('yYyYY', { step: 9 }),
        dual({ w: 92, mode: 'S', walls: [[20, 3, 1], [34, 3, 2], [50, 3, 1]], blocks: [[27, 4, 3, 2], [42, 4, 3, 2]] }),
        presses(3, { step: 10, spikes: 2, last: true }), hoist({ len: 12, spikes: [5], put: [['c', 21, 7]] }), END),
    },
    {
      id: 'raederwerk', name: 'Räderwerk', difficulty: 3,
      colors: col('#0a0a14', '#4a4a7a', '#ffb86b', '#12121f'), look: look(1, 3, 2),
      music: uhr(158, 42, DOR, [0, 3, 4, 6], [0, 4, 3, 4, 6, 4, 3, 2]),
      map: segs(START, run('^^^..........^^...........^^^.....'), switchWalls('aaeea', { step: 14, put: [['c', 36, 1]] }), hoists(4, { gap: 3 }), gate('K'), run('.....^.^......^^........^.^.......'), gate('N'),
        robot({ w: 84, speed: '3', walls: [[14, 3, 2], [22, 3, 3], [31, 3, 1], [39, 3, 3], [48, 3, 2]], low: [[17, 5], [25, 6], [34, 5], [42, 6], [51, 7]], put: [['c', 40, 5]] }),
        pendulums('YYyyY', { step: 9 }), flyer('S', { w: 100, speed: '3', movers: [['M', 18, 0, 3, 4], ['L', 32, 4, 3, 6], ['M', 46, 0, 3, 4], ['L', 60, 4, 3, 6]], spikes: rim([[24, 2], [54, 2]], [[38, 2], [68, 2]]), put: [['c', 53, 6]] }),
        switchBridge(3), run('.....^^^.......^^.......'), END),
    },
    {
      id: 'viertel-vor-zwoelf', name: 'Viertel vor zwölf', difficulty: 4,
      colors: col('#040208', '#5a1a6a', '#ffe14a', '#0a0612'), look: look(5, 5, 1),
      music: uhr(168, 39, HM, [0, 5, 6, 4], [0, 4, 2, 6, 5, 4, 2, 1]),
      map: segs(START, fx('dark', { power: 0.55, dur: 2 }, 0, 6), run('^^^..........^^^..........^^.^^...'), hoists(6, { w: 5, high: [[13, 2], [27, 2], [41, 2]], put: [['c', 34, 8]] }),
        fx('dark', { power: 0, dur: 1 }, 0, 6), gate('3'), pendulums('YyYYy', { step: 13 }), gate('2'), swell(20, [[15, 7, 3]]),
        roller('B', { w: 96, speed: '3', low: [[16, 9], [46, 9]], high: [[31, 9], [61, 9]], put: [['c', 38, 5]] }),
        run('.....^^.........'), presses(5, { step: 10, spikes: 2 }), flyer('W', { w: 96, speed: '3', floor: [[14, 4, 4]], ceil: [[22, 4, 4]], movers: [['M', 32, 0, 4, 3], ['L', 44, 4, 4, 6], ['M', 56, 0, 4, 3]] }),
        dashChain([2, 2], { put: [] }), orbChain(4, { coin: true }), run('.....^^^.......^^^......'), pillars([2, 3, 4, 3]), END),
    },
    {
      id: 'taktgeber', name: 'Taktgeber', difficulty: 4,
      colors: col('#080204', '#7a2a1a', '#ffcf6b', '#14080a'), look: look(3, 1, 5),
      music: uhr(164, 38, HM, [0, 5, 3, 4], [0, 2, 3, 5, 7, 5, 3, 2]),
      map: segs(START, run('^^...........^^............'),
        fx('dark', { power: 0.45, dur: 1.5 }, 0, 6), fx('boss', { kind: 4, hp: 5 }, 1, 1), fx('shake', { power: 3, dur: 0.8 }, 1, 3), run('.'.repeat(24)), fx('dark', { power: 0, dur: 0.6 }, 0, 6),
        // 1. Runde: im Takt springen
        volley(96, [[6, 0], [16, 0], [17, 0], [26, 2], [27, 3], [36, 0], [45, 0], [46, 0], [47, 0], [56, 2], [65, 0], [66, 0], [67, 0], [77, 2], [86, 0]], { put: [['c', 56, 0]] }), fx('boss', { kind: 4, hp: 4 }, 0, 1),
        // 2. Runde: auf den Liften durch das Feuer
        hoists(6, { put: Q([[23, 9], [30, 1], [41, 9], [48, 1]]).concat([['c', 35, 6]]) }), fx('boss', { kind: 4, hp: 3 }, 0, 1),
        // 3. Runde: Rakete zwischen den Kolben
        flyer('S', { w: 116, movers: [['M', 24, 0, 3, 3], ['L', 44, 4, 3, 6], ['M', 64, 0, 3, 3], ['L', 84, 4, 3, 6]],
          spikes: Q([[18, 4], [34, 2], [34, 7], [54, 4], [54, 5], [74, 1], [74, 7], [94, 3]]).concat(rim([[28, 2], [50, 2], [70, 2]], [[38, 2], [58, 2], [78, 2]])), put: [['c', 64, 7]] }), fx('boss', { kind: 4, hp: 2 }, 0, 1),
        // 4. Runde: Pressen und Pendel
        presses(4, { spikes: 2 }), pendulums('YyY', { step: 12 }), fx('boss', { kind: 4, hp: 1 }, 0, 1),
        dual({ w: 92, both: [[22, 3], [63, 2]], spikes: Q([[34, 0], [34, 9], [44, 0], [45, 0], [44, 9], [45, 9], [56, 4], [56, 5]]) }),
        dashChain([2, 2], {}), fx('boss', { kind: 4, hp: 0 }, -8, 1), run('......^^^.........^^^......'), END),
    },
    {
      id: 'mitternacht', name: 'Mitternacht', difficulty: 4, ownScene: true,
      colors: col('#000004', '#2a1a5a', '#ffffff', '#06040e'), look: { bg: 5, bg2: 11, ground: 3, area: 3, area2: 1, particles: 1 },
      music: uhr(180, 40, HM, [0, 5, 3, 4], [0, 4, 2, 6, 7, 4, 2, 5]),
      map: segs(START, run('^^^..........^^^...........'),
        // Zwölf Schläge: Frostkönig
        fx('bg', { style: 7, ground: 4 }, 0, 2), fx('particles', { kind: 2 }, 0, 0), fx('color', { theme: 61, fade: 1 }, 0, 9), fx('boss', { kind: 1, hp: 2 }, 1, 1), fx('shake', { power: 2, dur: 0.8 }, 1, 3), run('.'.repeat(24)),
        volley(56, [[4, 0], [5, 0], [15, 2], [16, 3], [25, 0], [34, 0], [35, 0], [45, 2]], { put: [['c', 15, 0]] }), fx('boss', { kind: 1, hp: 1 }, 0, 1),
        flyer('W', { w: 76, speed: '3', floor: [[14, 3, 3]], ceil: [[14, 3, 3]], spikes: Q([[24, 2], [24, 7], [31, 5], [38, 1], [38, 8], [45, 4], [45, 5]]).concat(rim([[31, 2]], [[30, 2], [52, 1]])) }), dashOver(10), fx('boss', { kind: 1, hp: 0 }, -10, 1),
        run('.....^^^...............'),
        // Glutkern
        fx('bg', { style: 9, ground: 5 }, 0, 2), fx('particles', { kind: 5 }, 0, 0), fx('color', { theme: 73, fade: 1 }, 0, 9), fx('boss', { kind: 2, hp: 2 }, 1, 1), fx('shake', { power: 3, dur: 0.8 }, 1, 3), run('.'.repeat(24)),
        geysers(4, { high: [[17, 3], [35, 3]], put: [['Q', 32, 8]] }), run('.....^^........'), fx('boss', { kind: 2, hp: 1 }, 0, 1),
        flyer('S', { w: 88, wind: [['A', 24, 0, 6, 10], ['V', 46, 0, 6, 10]], spikes: Q([[20, 2], [20, 7], [36, 8], [36, 4], [44, 1], [56, 6], [64, 2]]).concat(rim([[22, 2], [40, 2], [60, 2]], [[32, 2], [52, 2]])), put: [['c', 48, 5]] }),
        dashOver(10), fx('boss', { kind: 2, hp: 0 }, -10, 1), run('.....^^^.........^^......'),
        // Störbild
        fx('bg', { style: 10, ground: 6 }, 0, 2), fx('particles', { kind: 6 }, 0, 0), fx('color', { theme: 85, fade: 1 }, 0, 9), fx('glitch', { power: 3, dur: 1 }, 0, 4), fx('boss', { kind: 3, hp: 2 }, 1, 1), run('.'.repeat(24)),
        switchWalls('aee', { step: 16, put: [['Q', 3, 0]] }), fx('boss', { kind: 3, hp: 1 }, 0, 1),
        roller('B', { w: 76, low: [[16, 6]], high: [[30, 6]], spikes: Q([[26, 4], [42, 0], [43, 0], [52, 4]]) }), dashOver(10), fx('boss', { kind: 3, hp: 0 }, -10, 1), run('.....^^^...............'),
        // Taktgeber: das letzte Wort
        fx('bg', { style: 11, ground: 7 }, 0, 2), fx('particles', { kind: 7 }, 0, 0), fx('color', { theme: 98, fade: 1 }, 0, 9), fx('boss', { kind: 4, hp: 3 }, 1, 1), fx('shake', { power: 3, dur: 1 }, 1, 3), run('.'.repeat(24)),
        hoists(4, { put: Q([[23, 9], [30, 1]]) }), fx('boss', { kind: 4, hp: 2 }, 0, 1), presses(3, { spikes: 2 }), fx('boss', { kind: 4, hp: 1 }, 0, 1),
        dual({ w: 92, both: [[22, 1], [63, 2]], spikes: Q([[34, 0], [34, 9], [44, 0], [45, 0], [44, 9], [45, 9], [56, 4], [56, 5]]), put: [['c', 39, 2]] }),
        dashChain([2, 2], {}), fx('boss', { kind: 4, hp: 0 }, -8, 1), fx('flash', { color: 1, dur: 1 }, -6, 5), run('......^^^..............'), END),
    },
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = WORLD8;
  else root.NeonWorld8 = WORLD8;
})(this);
