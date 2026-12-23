/*
 * Neon Hop – Welt 3 und Welt 4 (Level 31–50). Jedes Level hat eine eigene Idee, die zu seinem Namen passt
 * (Kommentar über der Karte). Nur Mechaniken, die man bis hierher kennt: Ringe, Felder, Schwerkraft, Tempo,
 * Mini, Teleport und die acht Figuren. Bausteine aus js/kit.js; Effekte kommen vor allem aus autoFx2.
 */
(function (root) {
  'use strict';
  const Kit = typeof module !== 'undefined' && module.exports ? require('./kit.js') : root.NeonKit;
  const {
    run, pillars, stairs, padTower, orbOver, orbChain, grav, blue, flyer, roller, robot, saws, gate, cave, rings, flips, lanes, segs, fx, START, END,
  } = Kit;
  const col = (bgTop, bgBottom, accent, ground) => ({ bgTop, bgBottom, accent, ground });
  const mus = (bpm, rootNote, scale, prog, lead) => ({ bpm, root: rootNote, scale, prog, lead });
  const MAJ = [0, 2, 4, 7, 9], MIN = [0, 3, 5, 7, 10], DOR = [0, 2, 3, 5, 7, 9, 10], PHR = [0, 1, 3, 5, 7, 8, 10], LYD = [0, 2, 4, 6, 7, 9, 11], HM = [0, 2, 3, 5, 7, 8, 11];

  const WORLD34 = [
    // ---------------- Welt 3 ----------------
    {
      // Die Sonne geht auf: ein weiter, steigender Flug
      id: 'morgenrot', name: 'Morgenrot', difficulty: 1,
      colors: col('#3a0f1a', '#ff7a4a', '#ffe0a0', '#40121c'), music: mus(124, 45, MAJ, [0, 4, 5, 3], [0, 2, 4, 2, 5, 4, 2, 0]),
      map: segs(START, run('^...........^^............^.......'),
        cave('S', [[14, 3], [28, 6], [42, 3.5], [54, 6.5]], 2.6, { put: [['c', 28, 6]] }), run('......^^.........^.......'),
        rings([['r', 0, 2], ['r', 3, 2], ['o', 3, 2]], { put: [['c', 15, 4]] }), pillars([1, 2, 3, 2]), padTower({ coin: true }), run('.....^^.........^.......'), END),
    },
    {
      // Jede Farbe ein anderer Ring: rosa, gelb, blau
      id: 'prisma', name: 'Prisma', difficulty: 1,
      colors: col('#10002a', '#6a3ad0', '#7dffea', '#14002e'), music: mus(128, 43, LYD, [0, 4, 1, 5], [0, 4, 6, 4, 2, 4, 1, 0]),
      map: segs(START, run('^^..........^............^^.......'), rings([['r', 0, 2], ['o', 4, 2]], { put: [['c', 13, 4]] }),
        flyer('F', { w: 68, floor: [[16, 3, 2], [36, 3, 3]], ceil: [[26, 3, 4], [46, 3, 4]], put: [['c', 41, 5]] }),
        run('.....^.........^^......'), blue({ v: [6], coin: true }), run('.....^^.........^......'), stairs([1, 2, 1, 2], { spikes: 2 }), END),
    },
    {
      // Dunkel, nur ein Lichtkreis: Roboter und Spinne tasten sich voran
      id: 'echolot', name: 'Echolot', difficulty: 2,
      colors: col('#001018', '#0a5a6a', '#5effb0', '#001820'), music: mus(132, 41, DOR, [0, 3, 4, 0], [0, 2, 3, 4, 2, 0, 4, 3]),
      map: segs(START, run('^^...........^^^..........^.......'), fx('dark', { power: 0.6, dur: 1.5 }, 0, 6),
        robot({ w: 74, walls: [[14, 3, 1], [21, 3, 2], [28, 3, 3], [36, 3, 2], [43, 3, 1]], low: [[17, 4], [24, 4], [31, 5], [39, 4], [46, 6]], put: [['c', 30, 6]] }),
        run('.....^^........^......'), roller('P', { w: 82, low: [[14, 8], [36, 8]], high: [[24, 9], [48, 8]], blocks: [[26, 4, 5, 1]], put: [['c', 17, 9]] }), fx('dark', { power: 0, dur: 1.5 }, 0, 6),
        run('.....^.........^^.......'), lanes([12, 12], [[6], [6]], { put: [['c', 14, 8]] }), stairs([2, 3, 2], { spikes: 3 }), END),
    },
    {
      // Schnelle Rakete im engen Schacht, danach Funken-Ringe
      id: 'funkenflug', name: 'Funkenflug', difficulty: 2,
      colors: col('#1a0800', '#c04a10', '#ffd84a', '#240a00'), music: mus(138, 44, MIN, [0, 5, 3, 4], [0, 3, 5, 3, 7, 5, 3, 1]),
      map: segs(START, run('^^^..........^^...........^^.......'),
        cave('S', [[16, 4], [30, 7], [44, 3], [58, 7], [70, 4]], 2.3, { speed: '3', put: [['c', 44, 3]] }), run('.....^^^........^^......'),
        rings([['o', 0, 2], ['o', 3, 3], ['o', 3, 4], ['r', 4, 4]], { put: [['c', 16, 7]] }), padTower({ h: 4, coin: true }), run('.....^^........^^^......'),
        saws({ w: 40, saws: [[8, 0], [17, 0], [18, 0], [28, 0]] }), END),
    },
    {
      // Ebbe und Flut: die Schwerkraft kommt und geht
      id: 'gezeiten', name: 'Gezeiten', difficulty: 2,
      colors: col('#00122a', '#1a6ad0', '#a0f0ff', '#001630'), music: mus(134, 42, MAJ, [0, 3, 5, 4], [4, 2, 0, 2, 5, 4, 2, 0]),
      map: segs(START, run('^^..........^^^...........^.......'), flips([14, 12, 14], { put: [['c', 14, 8]] }), run('.....^^.........^......'),
        roller('B', { w: 78, low: [[14, 7], [36, 8]], high: [[25, 8], [48, 7]], put: [['c', 32, 5]] }), run('.....^.........^^......'),
        flips([12, 10, 12, 10, 12], { put: [['c', 38, 8]] }), pillars([2, 3, 2, 1]), END),
    },
    {
      // Ein Ring löst den nächsten aus
      id: 'kettenreaktion', name: 'Kettenreaktion', difficulty: 3,
      colors: col('#140a00', '#6a4010', '#ffb03b', '#1a0e00'), music: mus(146, 40, PHR, [0, 1, 4, 0], [0, 1, 4, 2, 5, 4, 1, 0]),
      map: segs(START, run('^^^.........^^^..........^.^.......'), rings([['o', 0, 2], ['o', 3, 3], ['o', 3, 4], ['o', 3, 5], ['o', 4, 5]], { put: [['c', 17, 7]] }), run('.....^^^.......^^.......'),
        padTower({ h: 4 }), rings([['r', 0, 2], ['r', 3, 2], ['r', 3, 2], ['o', 3, 2], ['o', 4, 2]], { put: [['c', 20, 4]] }), saws({ w: 44, saws: [[8, 0], [9, 0], [18, 0], [27, 0], [28, 0], [36, 0]] }),
        rings([['o', 0, 2], ['r', 4, 3], ['o', 3, 3], ['r', 4, 4], ['o', 3, 4], ['o', 4, 4]], { put: [['c', 23, 6]] }), run('.....^^^.......^^^......'), END),
    },
    {
      // Immer schneller: Tempo 3, dann Tempo 4
      id: 'lichtjahr', name: 'Lichtjahr', difficulty: 3,
      colors: col('#000014', '#1a1a6a', '#ffe14a', '#00001c'), music: mus(150, 43, LYD, [0, 6, 4, 5], [0, 4, 6, 7, 6, 4, 2, 4]),
      map: segs(START, run('^^^..........^^...........^^^.......'),
        cave('W', [[14, 4], [20, 7.5], [28, 2.5], [36, 7.5], [44, 2.5], [52, 7], [58, 4]], 2.1, { speed: '3', put: [['c', 36, 7]] }), run('.....^^^.........^^......'),
        gate('3'), run('..........^^..............^^^.............^^...........'), gate('4'), run('..............^..................^^.................^..............'), gate('2'),
        flyer('F', { w: 78, floor: [[14, 2, 3], [26, 2, 4], [38, 2, 3], [50, 2, 5]], ceil: [[20, 2, 5], [32, 2, 4], [44, 2, 5], [56, 2, 3]], put: [['c', 29, 2]] }), orbChain(4, { coin: true }), END),
    },
    {
      // Schaukel, Spinne und Decke: nie lange auf dem Boden
      id: 'schwerelos', name: 'Schwerelos', difficulty: 3,
      colors: col('#0a001a', '#4a1a7a', '#ff9bf0', '#10002a'), music: mus(144, 46, DOR, [0, 5, 3, 6], [0, 3, 2, 5, 4, 2, 6, 4]),
      map: segs(START, run('^^...........^^^.........^.^.......'), blue({ v: [6, 26], coin: true }),
        cave('X', [[14, 4], [26, 7.4], [38, 2.8], [50, 7.4], [60, 4]], 2, { put: [['c', 38, 3]] }), run('.....^^.........^^......'),
        flips([14, 11, 14], { spikes: [['v', 15, 9]] }), roller('P', { w: 84, low: [[14, 10], [42, 11]], high: [[28, 10], [56, 7]], put: [['c', 48, 9]] }),
        grav({ w: 66, v: [16, 25, 26, 40, 41], ceil: [[32, 4, 2, 33]] }), orbOver(5), END),
    },
    {
      // Mini durch enge Schächte, dazwischen Donnerschläge
      id: 'donnerhall', name: 'Donnerhall', difficulty: 4,
      colors: col('#050008', '#2a0a3a', '#ff3b6b', '#08000e'), music: mus(166, 39, HM, [0, 3, 4, 5], [0, 3, 2, 5, 7, 5, 3, 2]),
      map: segs(START, run('^^^.........^^^..........m^m.......'), gate('K'), run('.....^.^......^^........^.^.^.......'), gate('N'),
        cave('S', [[12, 4], [22, 6.5], [32, 3], [42, 6.5], [52, 3], [60, 5]], 1.6, { mini: true, put: [['c', 32, 3]] }), run('.....^^.......^.^.......'), cave('W', [[12, 4], [15, 7], [20, 2.5], [25, 7], [30, 2.5], [35, 7], [39, 4]], 2, { put: [['c', 25, 7]] }),
        fx('shake', { power: 2, dur: 0.6 }, 0, 3), saws({ w: 46, saws: [[8, 0], [9, 0], [18, 0], [19, 0], [20, 0], [29, 0], [37, 0], [38, 0]] }), rings([['o', 0, 2], ['o', 3, 4], ['o', 4, 4], ['o', 4, 4], ['r', 4, 5], ['o', 4, 4]], { put: [['c', 20, 7]] }), run('.....^^^.......^^^......'), END),
    },
    {
      // Alle Figuren in kurzen, schnellen Stössen
      id: 'supernova', name: 'Supernova', difficulty: 4,
      colors: col('#000000', '#5a1a00', '#ffe14a', '#0a0200'), music: mus(172, 44, MIN, [0, 3, 4, 5], [0, 3, 5, 7, 5, 3, 7, 5]),
      map: segs(START, run('^^^..........^^^........m^m........'), orbChain(5, { coin: true }), roller('B', { w: 50, speed: '3', low: [[12, 6]], high: [[20, 8]] }),
        cave('F', [[14, 3.5], [22, 7], [32, 2.5], [42, 7], [48, 5]], 2.2, { speed: '3' }), flyer('W', { w: 54, speed: '3', floor: [[14, 3, 4], [26, 3, 3]], ceil: [[20, 3, 3], [32, 3, 4]], put: [['c', 23, 4]] }),
        robot({ w: 54, speed: '3', walls: [[14, 3, 2], [22, 3, 3], [31, 3, 2]], low: [[17, 5], [25, 6], [34, 6]] }), run('.....^^^.......^^^......'), roller('P', { w: 54, speed: '3', low: [[12, 10]], high: [[24, 8]], blocks: [[34, 5, 5, 1]] }),
        cave('X', [[14, 4], [26, 7], [38, 3], [46, 5]], 2.2, { speed: '3', put: [['c', 38, 3]] }), cave('S', [[16, 4], [30, 7], [44, 3], [56, 5]], 2.5, { speed: '4' }), stairs([2, 3, 4, 3, 4], { spikes: 4 }), END),
    },
    // ---------------- Welt 4 ----------------
    {
      // Ruhiges Gleiten im Ufo
      id: 'nordlicht', name: 'Nordlicht', difficulty: 1,
      colors: col('#000a1a', '#0a6a5a', '#b0ff9b', '#001218'), music: mus(122, 47, MAJ, [0, 5, 3, 4], [0, 2, 4, 5, 4, 2, 0, 2]),
      map: segs(START, run('^...........^^............^.......'), cave('F', [[14, 4], [28, 6], [42, 3.5], [54, 5]], 2.7, { put: [['c', 28, 6]] }), run('.....^.........^^......'),
        pillars([1, 2, 1, 2, 1], { gap: 5, put: [['c', 11, 5]] }), rings([['o', 0, 2], ['r', 4, 2], ['r', 3, 2]]), stairs([1, 2, 3], { spikes: 2, put: [['c', 17, 5]] }), END),
    },
    {
      // Langsam, normal, schnell und wieder zurück
      id: 'zeitsprung', name: 'Zeitsprung', difficulty: 1,
      colors: col('#1a1000', '#a07a20', '#fff0c0', '#201400'), music: mus(126, 45, DOR, [0, 3, 4, 3], [0, 2, 3, 2, 4, 3, 2, 0]),
      map: segs(START, gate('1'), run('^............^^.............^.......'), gate('2'), padTower({ coin: true }), gate('3'), run('..........^.............^^...........'), gate('1'),
        pillars([1, 2, 1], { gap: 4, put: [['c', 10, 5]] }), gate('2'), roller('B', { w: 66, low: [[14, 7], [36, 7]], high: [[25, 8]], put: [['c', 31, 5]] }), gate('3'), run('...........^..............^^..........'), gate('2'), orbOver(3), END),
    },
    {
      // Die Schaukel schwingt in immer grösseren Bögen
      id: 'polarwirbel', name: 'Polarwirbel', difficulty: 2,
      colors: col('#00101a', '#2a8ab0', '#ffffff', '#00141e'), music: mus(136, 43, LYD, [0, 4, 5, 2], [0, 4, 6, 4, 2, 4, 1, 0]),
      map: segs(START, run('^^...........^^^...........^.......'), cave('X', [[14, 5], [24, 6], [34, 4], [46, 7], [58, 3], [70, 7.5], [80, 4]], 2.4, { put: [['c', 46, 7]] }), run('......^^.........^^.......'),
        padTower({ h: 4, coin: true }), grav({ w: 58, v: [17, 28, 29], put: [['c', 23, 7]] }), run('.....^^........^^^......'), stairs([1, 2, 3], { spikes: 3 }), END),
    },
    {
      // Ein Licht im Dunkeln, das an- und ausgeht
      id: 'leuchtfeuer', name: 'Leuchtfeuer', difficulty: 2,
      colors: col('#1a0400', '#d0401a', '#ffe14a', '#240600'), music: mus(139, 40, MIN, [0, 3, 1, 4], [0, 3, 1, 4, 3, 0, 4, 2]),
      map: segs(START, run('^^...........^^^..........^.......'), fx('dark', { power: 0.7, dur: 1 }, 0, 6), saws({ w: 42, saws: [[8, 0], [9, 0], [20, 0], [31, 0], [32, 0]], put: [['c', 20, 3]] }), fx('dark', { power: 0, dur: 0.8 }, 0, 6),
        robot({ w: 72, walls: [[14, 2, 2], [20, 2, 3], [26, 2, 1], [31, 2, 3], [37, 2, 2], [43, 2, 3]], low: [[16, 4], [22, 4], [28, 3], [33, 4], [39, 4], [45, 5]], put: [['c', 24, 6]] }), run('.....^^.........^......'), fx('dark', { power: 0.7, dur: 1 }, 0, 6),
        cave('S', [[14, 4], [26, 6.5], [38, 3], [50, 6], [58, 4]], 2.5, { put: [['c', 38, 3]] }), fx('dark', { power: 0, dur: 0.8 }, 0, 6), run('.....^^........^^.......'), orbOver(4), END),
    },
    {
      // Dieselbe Form, erst gross, dann klein
      id: 'fraktal', name: 'Fraktal', difficulty: 2,
      colors: col('#0a1a00', '#357a10', '#ffd84a', '#0e2000'), music: mus(142, 44, PHR, [0, 5, 6, 4], [0, 3, 1, 4, 3, 5, 4, 1]),
      map: segs(START, run('^^...........^^............^.......'), pillars([1, 2, 3, 2], { gap: 4, put: [['c', 15, 6]] }), gate('K'), run('....^.....^.....^^......'), pillars([1, 1, 2, 1], { gap: 3 }), gate('N'),
        cave('S', [[14, 4], [26, 7], [38, 3], [50, 7], [58, 4]], 2.6, { put: [['c', 38, 3]] }), cave('S', [[12, 4], [20, 6.5], [28, 3], [36, 6.5], [42, 4]], 1.9, { mini: true, put: [['c', 28, 3]] }), run('.....^^........^^.......'), stairs([1, 2, 3], { spikes: 2 }), END),
    },
    {
      // Tempo 4: wenig Hindernisse, aber blitzschnell
      id: 'hyperraum', name: 'Hyperraum', difficulty: 3,
      colors: col('#000010', '#1a0a5a', '#5ee6ff', '#000018'), music: mus(154, 42, HM, [0, 6, 5, 4], [0, 2, 4, 6, 5, 4, 2, 1]),
      map: segs(START, run('^^^..........^^...........^^^.......'), gate('4'), run('...............^.................^^.................^..................^^..............'), gate('2'),
        cave('W', [[14, 4], [19, 7.5], [26, 2.5], [33, 7.5], [40, 2.5], [45, 5]], 2.3, { speed: '3', put: [['c', 26, 2]] }), run('.....^^^.......^^.......'), robot({ w: 80, speed: '3', walls: [[14, 3, 2], [23, 3, 3], [32, 3, 1], [40, 3, 3]], low: [[17, 6], [26, 6], [35, 5], [43, 7]], put: [['c', 34, 4]] }),
        cave('S', [[18, 4], [32, 7], [46, 3], [60, 7], [70, 4]], 2.5, { speed: '4', put: [['c', 46, 3]] }), run('......^^^.......^^......'), END),
    },
    {
      // Kugel und Spinne zwischen Balken
      id: 'sturmflut', name: 'Sturmflut', difficulty: 3,
      colors: col('#001018', '#0a3a5a', '#7dffea', '#00141c'), music: mus(150, 40, MIN, [0, 5, 3, 4], [0, 3, 2, 5, 3, 1, 0, 2]),
      map: segs(START, run('^^...........^^^...........^.......'), roller('B', { w: 92, low: [[14, 7], [34, 8], [56, 8]], high: [[24, 8], [45, 8]], blocks: [[36, 5, 5, 1]], put: [['c', 38, 7]] }), run('......^^........^^......'),
        cave('F', [[14, 4], [24, 6.5], [34, 3], [44, 6.5], [54, 3], [62, 5]], 2.2, { put: [['c', 44, 7]] }), run('.....^^^.......^.^......'), roller('P', { w: 88, low: [[12, 12], [42, 10]], high: [[27, 9], [55, 9]], blocks: [[30, 5, 6, 1], [58, 5, 5, 1]], put: [['c', 47, 9]] }), pillars([2, 3, 4]), END),
    },
    {
      // Springen zwischen den Ebenen
      id: 'quantensprung', name: 'Quantensprung', difficulty: 3,
      colors: col('#0a0020', '#5a0a8a', '#00d0ff', '#10002a'), music: mus(152, 45, DOR, [0, 3, 1, 4], [0, 4, 2, 3, 4, 1, 2, 0]),
      map: segs(START, run('^^...........^^............^.......'), lanes([14, 11, 14, 11], [[4, 5, 10], [4, 5], [4, 5, 10], [5, 6]], { put: [['c', 13, 7]] }), run('.....^^.........^^......'),
        cave('S', [[14, 4], [24, 7], [34, 3], [44, 7], [52, 4]], 2.2, { put: [['c', 34, 3]] }), run('.....^^^.......^^^.....'), lanes([11, 10, 11, 10, 12], [[4, 5, 6], [4, 5], [4, 5, 6], [4, 5], [5, 6, 7]], { put: [['c', 64, 7]] }), rings([['o', 0, 2], ['r', 4, 3], ['o', 3, 3], ['o', 4, 3]]), END),
    },
    {
      // Das schwarze Loch zieht: schwarze Ringe und Decke
      id: 'ereignishorizont', name: 'Ereignishorizont', difficulty: 4,
      colors: col('#000000', '#14141f', '#ffffff', '#050508'), music: mus(168, 38, PHR, [0, 1, 5, 4], [0, 1, 3, 5, 4, 3, 1, 0]),
      map: segs(START, fx('dark', { power: 0.7, dur: 2 }, 0, 4), run('^^^..........^^^........m^m........'), fx('dark', { power: 0, dur: 1.2 }, 0, 4),
        rings([['o', 0, 2], ['o', 3, 4], ['o', 3, 5], ['n', 3, 6]], { put: [['c', 15, 7]] }), run('.....^^^.......^^.......'), flips([13, 10, 13, 10, 13], { spikes: [['v', 14, 9], ['v', 36, 9]] }),
        cave('X', [[14, 4], [25, 7.5], [36, 2.5], [47, 7.5], [58, 2.5], [66, 5]], 1.8, { put: [['c', 36, 3]] }), run('.....^^^........^^......'), fx('dark', { power: 0.75, dur: 1 }, 0, 4), roller('P', { w: 100, speed: '3', low: [[14, 10], [44, 10]], high: [[29, 10], [59, 9]], put: [['c', 34, 0]] }), fx('dark', { power: 0, dur: 1 }, 0, 4),
        saws({ w: 44, saws: [[8, 0], [9, 0], [10, 0], [20, 0], [30, 0], [31, 0]] }), run('.....^^^.......^^^......'), END),
    },
    {
      // Das lange Finale der ersten vier Welten
      id: 'neon-ewigkeit', name: 'Neon-Ewigkeit', difficulty: 4,
      colors: col('#05001a', '#3a0a7a', '#ff5ec8', '#08001e'), music: mus(176, 46, HM, [0, 3, 4, 5], [0, 4, 2, 6, 7, 4, 2, 5]),
      map: segs(START, run('^^^..........^^^........m^m........'), rings([['o', 0, 2], ['o', 4, 3], ['r', 4, 3], ['o', 3, 3], ['o', 4, 4], ['o', 4, 4]], { put: [['c', 20, 6]] }), run('.....^^^.......^^^......'),
        cave('S', [[16, 4], [28, 7.5], [40, 2.5], [52, 7.5], [64, 2.5], [74, 5]], 2.1, { speed: '3' }), lanes([12, 10, 12], [[4, 8], [4, 5], [4, 8]]), run('.....^^^.......^^.......'),
        flyer('W', { w: 80, speed: '3', floor: [[12, 3, 4], [20, 3, 5], [28, 3, 4], [36, 3, 5], [44, 3, 4]], ceil: [[16, 3, 4], [24, 3, 3], [32, 3, 4], [40, 3, 3], [48, 3, 4]] }), stairs([2, 3, 4, 3], { spikes: 4 }), flips([13, 10, 13, 10], {}), gate('4'), run('...............^^.................^..................^^...............'), gate('2'),
        cave('S', [[12, 4], [21, 6.5], [30, 3], [39, 6.5], [48, 3], [55, 5]], 1.8, { mini: true, put: [['c', 30, 3]] }), run('.....^^^......^.^........^^^......'), robot({ w: 90, speed: '3', walls: [[14, 3, 2], [22, 3, 3], [31, 3, 1], [39, 3, 3], [48, 3, 2], [57, 3, 3]], low: [[17, 5], [25, 6], [34, 5], [42, 6], [51, 6], [60, 7]], put: [['c', 46, 6]] }),
        saws({ w: 48, saws: [[8, 0], [9, 0], [18, 0], [19, 0], [20, 0], [30, 0], [39, 0], [40, 0]] }), roller('B', { w: 60, speed: '3', low: [[12, 7], [32, 7]], high: [[21, 8]] }), orbChain(5), run('.....^^^.......^^^......'), END),
    },
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = WORLD34;
  else root.NeonWorld34 = WORLD34;
})(this);
