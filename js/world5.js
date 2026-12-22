/*
 * Neon Hop – Welt 5 „Frostnacht“ (Level 51–62).
 * Winter-Welt mit Sprint-Ring (d), Doppel-Portal (Z/E) und dem ersten Boss.
 * Zeichen und Aufbau wie in js/levels.js, Bausteine aus js/kit.js.
 * look.ground 4 = Schnee, look.bg 6 Nordlicht / 7 Berge / 8 Stadt, music.bells = Glöckchen.
 */
(function (root) {
  'use strict';
  const Kit = typeof module !== 'undefined' && module.exports ? require('./kit.js') : root.NeonKit;
  const {
    run, pillars, stairs, padTower, orbOver, orbChain, flyer, roller, robot, tele, greens, saws, gate,
    dashOver, dashChain, dual, volley, segs, fx, START, END,
  } = Kit;
  const col = (bgTop, bgBottom, accent, ground) => ({ bgTop, bgBottom, accent, ground });
  const mus = (bpm, rootNote, scale, prog, lead) => ({ bpm, root: rootNote, scale, prog, lead, bells: true });
  const look = (bg, bg2, area, area2) => ({ bg, bg2, ground: 4, area, area2, particles: 2 });
  const MAJ = [0, 2, 4, 7, 9], MIN = [0, 3, 5, 7, 10], DOR = [0, 2, 3, 5, 7, 9, 10], PHR = [0, 1, 3, 5, 7, 8, 10], LYD = [0, 2, 4, 6, 7, 9, 11], HM = [0, 2, 3, 5, 7, 8, 11];

  const Q = (list) => list.map((p) => ['Q', p[0], p[1]]);
  /** Stacheln an Decke (top) und Boden (low) als [x, Anzahl]: im Flug kann man nicht einfach oben oder unten kleben. */
  const rim = (top, low) => {
    const out = [];
    top.forEach(([x, n]) => { for (let i = 0; i < n; i++) out.push(['v', x + i, 9]); });
    low.forEach(([x, n]) => { for (let i = 0; i < n; i++) out.push(['^', x + i, 0]); });
    return out;
  };

  const WORLD5 = [
    {
      id: 'erster-schnee', name: 'Erster Schnee', difficulty: 1,
      colors: col('#0b1d4a', '#5a8fd8', '#e8f6ff', '#1c3f7a'), look: look(7, 6, 5, 1),
      music: mus(120, 48, MAJ, [0, 5, 3, 4], [4, 4, 4, 2, 4, 5, 4, 2]),
      map: segs(START, run('^...........^^............^.......'),
        dashOver(6, { put: [['c', 13, 3]] }),
        run('.....^.........^^.......'), pillars([1, 2, 1, 2], { gap: 5 }),
        padTower({ coin: true }),
        dashOver(8),
        stairs([1, 2, 3], { spikes: 2, put: [['c', 17, 5]] }), run('.......^...........^^.......'), END),
    },
    {
      id: 'rodelbahn', name: 'Rodelbahn', difficulty: 1,
      colors: col('#101a5a', '#7a6ae0', '#ffe9a8', '#26308a'), look: look(6, 7, 1, 5),
      music: mus(126, 45, LYD, [0, 4, 5, 3], [0, 2, 4, 4, 5, 4, 2, 1]),
      map: segs(START, run('^............^^............^......'),
        flyer('S', { w: 80, floor: [[16, 3, 3], [36, 3, 4]], ceil: [[26, 3, 4], [46, 3, 3]], put: [['c', 31, 5]] }),
        run('.....^^.........^.......'),
        gate('3'), run('...........^.............^^...........'), gate('2'),
        orbOver(3, { put: [['c', 9, 4]] }),
        dashOver(9, { put: [['c', 15, 3]] }),
        pillars([1, 2, 3, 2]), run('......^^.........^......'), END),
    },
    {
      id: 'zwillingssterne', name: 'Zwillingssterne', difficulty: 2,
      colors: col('#0a0a3a', '#3a3a9a', '#ffc8f0', '#15154f'), look: look(6, 8, 3, 5),
      music: mus(130, 43, MAJ, [0, 3, 5, 4], [0, 4, 2, 4, 5, 4, 2, 0]),
      map: segs(START, run('^^...........^............^^.......'),
        dual({ w: 92, both: [[20, 1], [32, 2], [44, 1], [56, 2]], put: [['c', 38, 9]] }),
        run('.....^^.........^^.......'),
        dashOver(9, { put: [['c', 14, 3]] }),
        dual({ w: 86, both: [[18, 2], [46, 2]], walls: [[28, 4, 1], [34, 4, 2]], put: [['c', 36, 4]] }),
        stairs([1, 2, 3], { spikes: 3 }), END),
    },
    {
      id: 'eiszapfenwald', name: 'Eiszapfenwald', difficulty: 2,
      colors: col('#04222e', '#1f8a8a', '#d8fff4', '#0a3a44'), look: look(6, 7, 2, 1),
      music: mus(134, 41, DOR, [0, 3, 4, 0], [0, 2, 3, 4, 2, 0, 4, 3]),
      map: segs(START, run('^^..........^^^..........^.......'),
        roller('B', { w: 90, low: [[14, 8], [40, 10], [64, 8]], high: [[26, 10], [54, 8]], put: [['c', 34, 5]] }),
        run('......^^........^.......'),
        dashOver(10, { roof: 6, put: [['c', 16, 3]] }),
        roller('P', { w: 90, low: [[14, 10], [44, 12]], high: [[28, 10], [60, 8]], blocks: [[34, 6, 6, 1]], put: [['c', 50, 9]] }),
        orbChain(3), pillars([2, 3, 2, 1]), END),
    },
    {
      id: 'laternenweg', name: 'Laternenweg', difficulty: 2,
      colors: col('#1a0f3a', '#8a3a7a', '#ffd48a', '#2e1a50'), look: look(8, 6, 5, 3),
      music: mus(128, 46, MIN, [0, 5, 3, 4], [0, 3, 5, 3, 7, 5, 3, 1]),
      map: segs(START, run('^^...........^^............^......'),
        robot({ w: 84, walls: [[14, 3, 1], [21, 3, 2], [28, 3, 3], [36, 3, 2], [43, 3, 1]], low: [[17, 4], [24, 4], [31, 5], [39, 4], [46, 6]], put: [['c', 30, 6]] }),
        dashChain([2, 2], { put: [['c', 23, 2]] }),
        run('.....^^.........^......'),
        flyer('F', { w: 84, floor: [[16, 3, 2], [36, 3, 3], [56, 3, 2]], ceil: [[26, 3, 4], [46, 3, 4]], put: [['c', 41, 6]] }),
        padTower({ h: 4 }), orbOver(4), END),
    },
    {
      id: 'schneekugel', name: 'Schneekugel', difficulty: 2,
      colors: col('#062a4a', '#3ab0e0', '#ffffff', '#0c4068'), look: look(7, 6, 4, 5),
      music: mus(136, 44, LYD, [0, 4, 1, 5], [0, 4, 6, 4, 2, 4, 1, 0]),
      map: segs(START, run('^^..........^^^...........^^......'),
        gate('K'), run('.....^.^......^^........^.^.......'),
        dual({ w: 88, mode: 'B', both: [[22, 1], [36, 2], [50, 1]], put: [['c', 43, 5]] }),
        gate('N'), run('.....^^........^.......'),
        flyer('X', { w: 90, floor: [[14, 3, 4], [30, 3, 5], [46, 3, 4]], ceil: [[22, 3, 4], [38, 3, 4], [54, 3, 4]], put: [['c', 41, 6]] }),
        dashOver(9, { put: [['c', 15, 3]] }), stairs([1, 2, 3, 2], { spikes: 3 }), END),
    },
    {
      id: 'lawine', name: 'Lawine', difficulty: 3,
      colors: col('#0a1430', '#4a6aa0', '#ffffff', '#122450'), look: look(7, 8, 2, 4),
      music: mus(150, 40, PHR, [0, 1, 5, 4], [0, 1, 4, 2, 5, 4, 1, 0]),
      map: segs(START, fx('shake', { power: 2, dur: 1 }, 4, 3), run('^^^..........^^^..........^^......'),
        saws({ w: 52, saws: [[8, 0], [16, 0], [17, 0], [26, 0], [34, 0], [35, 0], [36, 0], [44, 3]], walls: [[30, 3, 1]], put: [['c', 31, 3]] }),
        dashChain([2, 2, 2], { put: [['c', 33, 2]] }),
        fx('shake', { power: 3, dur: 1.5 }, 0, 3),
        robot({ w: 90, speed: '3', walls: [[14, 3, 2], [22, 3, 3], [31, 3, 1], [39, 3, 3], [48, 3, 2], [57, 3, 3]],
          low: [[17, 5], [25, 6], [34, 5], [42, 6], [51, 6], [60, 8]], put: [['c', 46, 6]] }),
        run('.....^^^........^^.......'), orbChain(4),
        flyer('S', { w: 92, speed: '3', floor: [[14, 2, 4], [28, 2, 5], [42, 2, 4], [56, 2, 5]], ceil: [[21, 2, 5], [35, 2, 4], [49, 2, 5], [63, 2, 4]] }),
        stairs([2, 3, 4], { spikes: 3 }), END),
    },
    {
      id: 'zuckerstange', name: 'Zuckerstange', difficulty: 3,
      colors: col('#3a0618', '#d03a5a', '#ffffff', '#520a22'), look: look(8, 7, 3, 1),
      music: mus(146, 47, MAJ, [0, 4, 5, 3], [4, 2, 0, 2, 5, 4, 2, 0]),
      map: segs(START, run('^^...........^^^...........^.......'),
        tele({ len: 16, top: [14], coin: true }),
        roller('P', { w: 100, low: [[12, 12], [40, 12], [70, 10]], high: [[26, 10], [56, 10]], blocks: [[30, 5, 6, 1], [60, 4, 6, 1]], put: [['c', 32, 4]] }),
        greens({ coin: true }),
        dashChain([2, 3], {}),
        flyer('W', { w: 96, speed: '3', floor: [[14, 4, 3], [28, 4, 4], [42, 4, 3], [56, 4, 4]], ceil: [[21, 4, 4], [35, 4, 3], [49, 4, 4], [63, 4, 3]] }),
        pillars([2, 3, 4, 3]), END),
    },
    {
      id: 'spiegeleis', name: 'Spiegeleis', difficulty: 3,
      colors: col('#021a2a', '#0a7a9a', '#9bfff0', '#04283c'), look: look(6, 7, 5, 4),
      music: mus(148, 42, HM, [0, 3, 4, 5], [0, 2, 4, 6, 5, 4, 2, 1]),
      map: segs(START, run('^^^..........^^...........^^^.......'),
        dual({ w: 104, mode: 'S', walls: [[20, 3, 1], [34, 3, 2], [50, 3, 1], [64, 3, 2]], blocks: [[27, 4, 3, 2], [42, 4, 3, 2], [57, 4, 3, 2]], put: [['c', 48, 5]] }),
        run('.....^^^........^^.......'),
        fx('mirror', { on: 1, dur: 0.6 }, 2, 6),
        dual({ w: 96, both: [[18, 2], [30, 1], [54, 3]], walls: [[38, 3, 1], [44, 3, 2]], put: [['c', 45, 4]] }),
        fx('mirror', { on: 0, dur: 0.6 }, 0, 6),
        dashOver(10, { roof: 6, put: [['c', 16, 3]] }),
        dual({ w: 88, mode: 'F', walls: [[22, 2, 2], [36, 2, 2], [50, 2, 3]] }),
        orbChain(4), END),
    },
    {
      id: 'raunacht', name: 'Raunacht', difficulty: 3,
      colors: col('#050510', '#2a1a4a', '#ffb870', '#0c0a20'), look: look(8, 6, 4, 3),
      music: mus(152, 39, PHR, [0, 5, 6, 4], [0, 3, 1, 4, 3, 5, 4, 1]),
      map: segs(START, fx('dark', { power: 0.6, dur: 2 }, 0, 6), run('^^...........^^^.........^.^.......'),
        roller('B', { w: 70, speed: '3', low: [[14, 8], [36, 8]], high: [[24, 10], [48, 6]], put: [['c', 20, 5]] }),
        fx('dark', { power: 0.8, dur: 1 }, 2, 6),
        dashChain([2, 2, 2], { put: [['c', 23, 3]] }),
        fx('dark', { power: 0.4, dur: 1 }, 0, 6),
        flyer('X', { w: 80, speed: '3', floor: [[14, 3, 4], [30, 3, 5], [46, 3, 4]], ceil: [[22, 3, 4], [38, 3, 4]] }),
        dual({ w: 92, mode: 'W', walls: [[20, 3, 2], [36, 3, 3], [54, 3, 2]], blocks: [[28, 4, 3, 2], [45, 4, 3, 2]], put: [['c', 41, 5]] }),
        fx('dark', { power: 0, dur: 1.5 }, 0, 6),
        saws({ w: 44, saws: [[8, 0], [9, 0], [18, 0], [19, 0], [20, 0], [28, 0], [36, 0]] }),
        stairs([2, 3, 4], { spikes: 4 }), END),
    },
    {
      id: 'nordwind', name: 'Nordwind', difficulty: 4,
      colors: col('#000a1e', '#0a4a8a', '#a8f0ff', '#001432'), look: look(6, 7, 1, 4),
      music: mus(168, 41, HM, [0, 5, 3, 4], [0, 4, 2, 6, 7, 4, 2, 5]),
      map: segs(START, run('^^^..........^^^........m^m........'),
        orbChain(5, { coin: true }),
        dashChain([2, 3, 2], {}),
        dual({ w: 96, mode: 'S', speed: '3', walls: [[22, 3, 2], [40, 3, 2], [58, 3, 2]], blocks: [[31, 4, 3, 2], [49, 4, 3, 2]], put: [['c', 55, 5]] }),
        robot({ w: 54, speed: '3', walls: [[14, 3, 2], [22, 3, 3], [31, 3, 2]], low: [[17, 5], [25, 6], [34, 6]] }),
        flyer('W', { w: 84, speed: '3', floor: [[12, 3, 4], [20, 3, 5], [28, 3, 4], [36, 3, 5], [44, 3, 4]], ceil: [[16, 3, 4], [24, 3, 3], [32, 3, 4], [40, 3, 3], [48, 3, 4]] }),
        dual({ w: 90, both: [[18, 3], [30, 3], [58, 3]], walls: [[40, 3, 2], [46, 3, 3]], put: [['c', 47, 4]] }),
        flyer('S', { w: 70, speed: '4', floor: [[14, 2, 4], [30, 2, 5]], ceil: [[22, 2, 4], [38, 2, 4]] }),
        dashOver(11), stairs([2, 3, 4, 3, 4], { spikes: 5 }), END),
    },
    {
      id: 'frostkoenig', name: 'Frostkönig', difficulty: 4,
      colors: col('#02021a', '#1a3a8a', '#7fe0ff', '#060a30'), look: look(7, 6, 1, 5),
      music: mus(160, 38, HM, [0, 5, 6, 4], [0, 2, 3, 5, 7, 5, 3, 2]),
      map: segs(START, run('^^...........^^............'),
        // 1. Runde: Schneebälle am Boden (springen) und auf Sprunghöhe (unten bleiben)
        fx('dark', { power: 0.45, dur: 1.5 }, 0, 6), fx('boss', { kind: 1, hp: 4 }, 1, 1), fx('shake', { power: 2, dur: 0.8 }, 1, 3),
        run('.'.repeat(24)), fx('dark', { power: 0, dur: 0.6 }, 0, 6),
        volley(118, [[6, 0], [18, 0], [19, 0], [27, 2], [28, 3], [38, 0], [46, 2], [54, 0], [55, 0], [65, 2], [66, 2], [75, 0], [84, 0], [85, 0], [86, 0], [95, 2], [96, 3], [104, 0]], { put: [['c', 46, 0]] }),
        fx('boss', { kind: 1, hp: 3 }, 0, 1),
        // 2. Runde: Rakete durch das Sperrfeuer
        flyer('S', { w: 118, floor: [[60, 4, 2]], ceil: [[60, 4, 3]],
          spikes: Q([[20, 1], [20, 5], [28, 7], [28, 3], [36, 0], [36, 4], [36, 8], [44, 2], [44, 6], [52, 8], [52, 4], [68, 1], [68, 6], [76, 3], [76, 8], [84, 5], [84, 0], [92, 2], [92, 7]]).concat(rim([[20, 2], [42, 2], [70, 2], [86, 2]], [[28, 2], [46, 2], [76, 2], [94, 2]])), put: [['c', 48, 8]] }),
        fx('boss', { kind: 1, hp: 2 }, 0, 1),
        // 3. Runde: zu zweit
        dual({ w: 116, both: [[22, 1], [72, 2]], spikes: Q([[34, 0], [34, 9], [44, 0], [45, 0], [44, 9], [45, 9], [54, 4], [54, 5], [62, 0], [62, 9], [84, 0], [85, 0], [84, 9], [85, 9]]), put: [['c', 28, 2]] }),
        fx('boss', { kind: 1, hp: 1 }, 0, 1),
        // 4. Runde: Welle, dann mit dem Sprint-Ring mitten durch ihn hindurch
        flyer('W', { w: 96, speed: '3', floor: [[14, 3, 3], [44, 3, 3]], ceil: [[14, 3, 3], [44, 3, 3]],
          spikes: Q([[24, 2], [24, 7], [30, 5], [36, 1], [36, 8], [52, 5], [58, 2], [58, 8], [66, 4], [66, 5]]).concat(rim([[30, 2], [62, 1]], [[29, 2], [62, 1]])) }),
        dashChain([2, 2], {}),
        fx('boss', { kind: 1, hp: 0 }, -8, 1),
        run('......^^^..............'), END),
    },
  ];

  if (typeof module !== 'undefined' && module.exports) module.exports = WORLD5;
  else root.NeonWorld5 = WORLD5;
})(this);
