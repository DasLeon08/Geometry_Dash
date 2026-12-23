/*
 * Neon Hop – Welt 6 „Glutland“ (Level 63–74) und Welt 7 „Störzone“ (Level 75–87).
 * Glutland: Aufwind (A), Fallwind (V), Boss Glutkern. Störzone: Wechsel-Blöcke (a/e) mit
 * Wechsel-Ring (w) und Wechsel-Feld (q), Boss Störbild; im letzten Level kommen alle drei Bosse.
 * Zeichen und Aufbau wie in js/levels.js, Bausteine aus js/kit.js.
 * ownScene = das Level setzt Hintergrund und Boden selbst (Königsrunde).
 * look.ground 5 = Lava, 6 = Platine; look.bg 9 = Vulkane, 10 = Datenstrom; music.style glut / chip.
 */
(function (root) {
  'use strict';
  const Kit = typeof module !== 'undefined' && module.exports ? require('./kit.js') : root.NeonKit;
  const {
    run, pillars, stairs, padTower, orbOver, orbChain, plats, flyer, roller, robot, teleSafe: tele, greens, saws, gate,
    dashOver, dashChain, dual, volley, lift, geysers, switchWalls, switchBridge, cave, rings, lanes, segs, fx, START, END,
  } = Kit;
  const col = (bgTop, bgBottom, accent, ground) => ({ bgTop, bgBottom, accent, ground });
  const MAJ = [0, 2, 4, 7, 9], MIN = [0, 3, 5, 7, 10], DOR = [0, 2, 3, 5, 7, 9, 10], PHR = [0, 1, 3, 5, 7, 8, 10], LYD = [0, 2, 4, 6, 7, 9, 11], HM = [0, 2, 3, 5, 7, 8, 11], PD = [0, 1, 4, 5, 7, 8, 10];
  const glut = (bpm, r, scale, prog, lead) => ({ bpm, root: r, scale, prog, lead, style: 'glut' });
  const chip = (bpm, r, scale, prog, lead) => ({ bpm, root: r, scale, prog, lead, style: 'chip' });
  const lookG = (bg2, area, area2) => ({ bg: 9, bg2, ground: 5, area, area2, particles: 5 });
  const lookS = (bg2, area, area2) => ({ bg: 10, bg2, ground: 6, area, area2, particles: 6 });
  const Q = (list) => list.map((p) => ['Q', p[0], p[1]]);
  /** Stacheln an Decke (top) und Boden (low) als [x, Anzahl]: im Flug kann man nicht einfach oben oder unten kleben. */
  const rim = (top, low) => {
    const out = [];
    top.forEach(([x, n]) => { for (let i = 0; i < n; i++) out.push(['v', x + i, 9]); });
    low.forEach(([x, n]) => { for (let i = 0; i < n; i++) out.push(['^', x + i, 0]); });
    return out;
  };

  const GLUT = [
    {
      id: 'funkenregen', name: 'Funkenregen', difficulty: 1,
      colors: col('#2a0a1a', '#c2401f', '#ffd27a', '#3a0f14'), look: lookG(2, 1, 5),
      music: glut(122, 45, MAJ, [0, 3, 4, 3], [0, 2, 4, 2, 5, 4, 2, 0]),
      map: segs(START, run('^...........^^............^.......'),
        lift(4, { put: [['c', 16, 6]] }), run('.....^.........^^.......'),
        pillars([1, 2, 1, 2], { gap: 5 }), geysers(2, { put: [['c', 10, 3]] }),
        run('......^^.........^......'), lift(4), padTower({ coin: true }), stairs([1, 2, 3], { spikes: 2 }), END),
    },
    {
      id: 'ascheweg', name: 'Ascheweg', difficulty: 1,
      colors: col('#1c1420', '#7a4a4a', '#ffb98a', '#2a1a20'), look: lookG(7, 5, 1),
      music: glut(126, 43, MIN, [0, 5, 3, 4], [0, 3, 1, 4, 3, 5, 4, 1]),
      map: segs(START, run('^............^^............^......'), orbOver(3, { put: [['c', 9, 4]] }),
        flyer('S', { w: 84, floor: [[18, 3, 3], [42, 3, 3]], ceil: [[30, 3, 3]], wind: [['A', 22, 0, 6, 10], ['V', 34, 0, 6, 10]], put: [['c', 31, 5]] }),
        run('.....^^.........^.......'), geysers(3, { put: [['c', 20, 5]] }),
        dashOver(8), pillars([1, 2, 3], { gap: 5 }), END),
    },
    {
      id: 'schmiede', name: 'Schmiede', difficulty: 2,
      colors: col('#1a0a08', '#a0401a', '#ffe08a', '#280e08'), look: lookG(3, 4, 2),
      music: glut(132, 41, PD, [0, 1, 0, 6], [0, 2, 1, 4, 2, 5, 4, 1]),
      map: segs(START, run('^^..........^^^..........^.......'),
        saws({ w: 40, saws: [[8, 0], [17, 0], [18, 0], [29, 0], [30, 0]], put: [['c', 17, 3]] }),
        lift(5, { spikes: [4], after: 3, put: [['c', 16, 7]] }),
        robot({ w: 84, walls: [[14, 3, 2], [22, 2, 3], [29, 3, 1], [36, 2, 3], [43, 3, 2]], low: [[17, 5], [24, 5], [32, 4], [38, 5], [46, 4]], put: [['c', 23, 6]] }),
        run('.....^^........^^.......'), geysers(3), rings([['o', 0, 2], ['o', 4, 3], ['r', 4, 3]]), END),
    },
    {
      id: 'thermik', name: 'Thermik', difficulty: 2,
      colors: col('#0f1a3a', '#d0603a', '#ffe9c0', '#2a1420'), look: lookG(7, 1, 3),
      music: glut(130, 46, LYD, [0, 4, 5, 2], [0, 4, 6, 4, 2, 4, 1, 0]),
      map: segs(START, run('^^...........^^............^......'),
        flyer('F', { w: 92, floor: [[18, 3, 3], [42, 3, 4], [66, 3, 3]], ceil: [[30, 3, 3], [54, 3, 3]], wind: [['A', 22, 0, 6, 10], ['V', 34, 0, 6, 10], ['A', 46, 0, 6, 10]], put: [['c', 44, 6]] }),
        lift(6, { len: 12, spikes: [5, 6], put: [['c', 17, 9]] }), run('.....^^.........^......'),
        cave('X', [[14, 4], [26, 7], [38, 3], [50, 6.5], [58, 4]], 2.3, { put: [['c', 38, 3]] }),
        stairs([1, 2, 3], { spikes: 3 }), END),
    },
    {
      id: 'magmakammer', name: 'Magmakammer', difficulty: 2,
      colors: col('#240404', '#e0501a', '#ffd84a', '#380808'), look: lookG(5, 3, 1),
      music: glut(136, 40, PHR, [0, 5, 6, 4], [0, 3, 1, 4, 3, 5, 4, 1]),
      map: segs(START, run('^^^..........^^...........^^......'),
        roller('B', { w: 90, low: [[14, 8], [40, 10], [64, 8]], high: [[26, 10], [54, 8]], put: [['c', 34, 5]] }),
        geysers(4, { put: [['c', 29, 5]] }), run('.....^........^^........'),
        dashChain([2, 2], { put: [['c', 23, 2]] }), lift(5, { after: 3 }), pillars([2, 3, 2, 1]), END),
    },
    {
      id: 'obsidian', name: 'Obsidian', difficulty: 2,
      colors: col('#0a0610', '#4a1a3a', '#ff8a5a', '#140a16'), look: lookG(4, 2, 5),
      music: glut(138, 44, HM, [0, 3, 4, 5], [0, 2, 3, 5, 4, 2, 6, 4]),
      map: segs(START, run('^^..........^^^...........^.......'), orbChain(3, { coin: true }),
        dual({ w: 92, both: [[20, 2], [34, 1], [48, 2]], put: [['c', 41, 9]] }),
        lift(6, { len: 10, spikes: [5], after: 3 }),
        cave('W', [[14, 4], [19, 7], [25, 3], [31, 7], [37, 3], [43, 5]], 2.9, { put: [['c', 31, 7]] }),
        run('.....^^........^^.......'), orbOver(4), END),
    },
    {
      id: 'feuerwalze', name: 'Feuerwalze', difficulty: 3,
      colors: col('#1a0204', '#b0201a', '#ffc04a', '#2a0608'), look: lookG(9, 2, 4),
      music: glut(150, 40, PD, [0, 1, 4, 0], [0, 1, 4, 2, 5, 4, 1, 0]),
      map: segs(START, fx('shake', { power: 2, dur: 1 }, 4, 3), run('^^^..........^^^..........^^......'),
        geysers(4, { high: [[17, 3], [35, 3]], put: [['c', 29, 5]] }),
        robot({ w: 90, speed: '3', walls: [[14, 3, 3], [23, 3, 1], [31, 3, 3], [40, 3, 2], [49, 3, 3], [58, 3, 1]], low: [[17, 6], [26, 5], [34, 6], [43, 6], [52, 6]], put: [['c', 33, 6]] }),
        run('.....^^^........^^......'),
        flyer('S', { w: 100, speed: '3', floor: [[18, 3, 4], [42, 3, 4], [66, 3, 4]], ceil: [[30, 3, 4], [54, 3, 4]], wind: [['A', 22, 0, 6, 10], ['V', 34, 0, 6, 10], ['A', 46, 0, 6, 10], ['V', 58, 0, 6, 10]], put: [['c', 55, 4]] }),
        rings([['o', 0, 2], ['o', 3, 3], ['o', 4, 3], ['o', 4, 4]]), stairs([2, 3, 4], { spikes: 3 }), END),
    },
    {
      id: 'schwefelsee', name: 'Schwefelsee', difficulty: 3,
      colors: col('#1a1a04', '#a09a1a', '#fff4a0', '#24240a'), look: lookG(1, 1, 3),
      music: glut(146, 45, DOR, [0, 3, 1, 4], [0, 4, 2, 3, 4, 1, 2, 0]),
      map: segs(START, run('^^...........^^^...........^.......'), tele({ len: 16, top: [14], coin: true }),
        geysers(5, { high: [[26, 3]], put: [['c', 38, 5]] }),
        roller('P', { w: 100, low: [[12, 12], [40, 12], [70, 10]], high: [[26, 10], [56, 10]], blocks: [[30, 5, 6, 1], [60, 4, 6, 1]], put: [['c', 32, 4]] }),
        dashChain([2, 3], {}), lift(6, { len: 12, spikes: [4, 5], after: 3 }),
        saws({ w: 44, saws: [[8, 0], [9, 0], [18, 0], [19, 0], [20, 0], [28, 0], [36, 0]] }), END),
    },
    {
      id: 'aschesturm', name: 'Aschesturm', difficulty: 3,
      colors: col('#0e0a10', '#5a3a3a', '#ffa86a', '#1a1014'), look: lookG(8, 5, 2),
      music: glut(152, 42, MIN, [0, 5, 3, 4], [0, 3, 5, 7, 5, 3, 1, 0]),
      map: segs(START, fx('dark', { power: 0.6, dur: 2 }, 0, 6), run('^^^..........^^...........^^^.......'),
        flyer('F', { w: 96, speed: '3', floor: [[18, 3, 3], [46, 3, 4]], ceil: [[32, 3, 4], [60, 3, 4]], wind: [['V', 22, 0, 6, 10], ['A', 36, 0, 6, 10], ['V', 50, 0, 6, 10]], spikes: rim([[26, 2]], [[70, 2]]), put: [['c', 47, 6]] }),
        fx('dark', { power: 0.75, dur: 1 }, 2, 6), orbChain(4, { coin: true }), geysers(4, { high: [[26, 3]] }),
        fx('dark', { power: 0, dur: 1.5 }, 0, 6),
        dual({ w: 100, mode: 'S', walls: [[20, 3, 1], [34, 3, 2], [50, 3, 1], [64, 3, 2]], blocks: [[27, 4, 3, 2], [42, 4, 3, 2]], put: [['c', 48, 5]] }),
        run('.....^^^.......^^.......'), pillars([2, 3, 4, 3]), END),
    },
    {
      id: 'kaminfeger', name: 'Kaminfeger', difficulty: 3,
      colors: col('#10040a', '#8a1f3a', '#ffcf9a', '#1e0810'), look: lookG(7, 4, 1),
      music: glut(148, 47, MAJ, [0, 4, 5, 3], [4, 2, 0, 2, 5, 4, 2, 0]),
      map: segs(START, run('^^^.........^^^..........^.^.......'), lift(6, { len: 10, spikes: [5], after: 3, put: [['c', 17, 9]] }),
        lift(5, { len: 10, spikes: [4, 5], after: 3 }), greens({ coin: true }),
        roller('B', { w: 70, speed: '3', low: [[14, 8], [36, 8]], high: [[24, 10], [48, 6]], put: [['c', 20, 5]] }),
        dashOver(10, { roof: 6 }), geysers(5, { high: [[35, 3]] }), orbOver(5), END),
    },
    {
      id: 'inferno', name: 'Inferno', difficulty: 4,
      colors: col('#160000', '#d02a08', '#ffe14a', '#220202'), look: lookG(5, 1, 4),
      music: glut(168, 38, HM, [0, 5, 6, 4], [0, 2, 3, 5, 7, 5, 3, 2]),
      map: segs(START, run('^^^..........^^^........m^m........'), orbChain(5, { coin: true }), geysers(6, { high: [[17, 3], [35, 3], [53, 3]], put: [['c', 38, 5]] }),
        flyer('S', { w: 108, speed: '4', floor: [[18, 3, 4], [46, 3, 4], [74, 3, 4]], ceil: [[32, 3, 4], [60, 3, 4]], wind: [['A', 22, 0, 7, 10], ['V', 36, 0, 7, 10], ['A', 50, 0, 7, 10], ['V', 64, 0, 7, 10]], put: [['c', 61, 4]] }),
        robot({ w: 54, speed: '3', walls: [[14, 3, 2], [22, 3, 3], [31, 3, 2]], low: [[17, 5], [25, 6], [34, 6]] }),
        dashChain([2, 2, 2], {}), dual({ w: 88, mode: 'W', walls: [[20, 3, 2], [36, 3, 3], [52, 3, 2]], blocks: [[28, 4, 3, 2], [44, 4, 3, 2]] }),
        lift(6, { len: 12, spikes: [4, 5], after: 3 }), stairs([2, 3, 4, 3, 4], { spikes: 5 }), END),
    },
    {
      id: 'glutkern', name: 'Glutkern', difficulty: 4,
      colors: col('#0c0002', '#a01a0a', '#ffb03b', '#1c0404'), look: lookG(9, 1, 3),
      music: glut(162, 39, PD, [0, 1, 6, 5], [0, 1, 4, 5, 7, 5, 4, 1]),
      map: segs(START, run('^^...........^^............'),
        fx('dark', { power: 0.4, dur: 1.5 }, 0, 6), fx('boss', { kind: 2, hp: 5 }, 1, 1), fx('shake', { power: 3, dur: 0.9 }, 1, 3),
        run('.'.repeat(24)), fx('dark', { power: 0, dur: 0.6 }, 0, 6),
        volley(112, [[6, 0], [16, 0], [17, 0], [26, 2], [27, 2], [36, 0], [45, 0], [46, 0], [56, 2], [57, 3], [66, 0], [75, 0], [76, 0], [77, 0], [87, 2], [96, 0], [97, 0], [98, 0]], { put: [['c', 56, 0]] }),
        fx('boss', { kind: 2, hp: 4 }, 0, 1),
        // auf den Geysiren durch das Feuer
        geysers(5, { high: [[26, 3], [44, 3]], put: [['Q', 23, 8], ['Q', 41, 8], ['c', 38, 5]] }), run('.....^^........'),
        fx('boss', { kind: 2, hp: 3 }, 0, 1),
        flyer('S', { w: 112, wind: [['A', 24, 0, 7, 10], ['V', 48, 0, 7, 10], ['A', 72, 0, 7, 10]],
          spikes: Q([[20, 1], [20, 5], [36, 8], [36, 4], [44, 2], [44, 6], [60, 0], [60, 4], [68, 3], [68, 8], [84, 6], [84, 1], [92, 3], [92, 8]]).concat(rim([[20, 2], [40, 2], [60, 2], [82, 2]], [[34, 2], [50, 2], [68, 2], [90, 2]])), put: [['c', 64, 6]] }),
        fx('boss', { kind: 2, hp: 2 }, 0, 1),
        roller('B', { w: 104, low: [[16, 6], [58, 6]], high: [[34, 6]], spikes: Q([[28, 4], [28, 5], [46, 0], [47, 0], [46, 4], [70, 9], [71, 9], [78, 0]]) }),
        fx('boss', { kind: 2, hp: 1 }, 0, 1),
        dual({ w: 104, mode: 'F', speed: '3', walls: [[22, 2, 2], [50, 2, 2]], spikes: Q([[34, 4], [34, 5], [42, 0], [42, 9], [62, 4], [62, 5], [70, 0], [70, 9]]) }),
        dashChain([2, 2], {}), fx('boss', { kind: 2, hp: 0 }, -8, 1), run('......^^^..............'), END),
    },
  ];
  GLUT.forEach((l) => { l.glut = true; });

  const STOER = [
    {
      id: 'neustart', name: 'Neustart', difficulty: 1,
      colors: col('#04101a', '#0a5a5a', '#7dffd0', '#062024'), look: lookS(3, 1, 5),
      music: chip(128, 48, MAJ, [0, 5, 3, 4], [0, 2, 4, 5, 4, 2, 0, 2]),
      map: segs(START, run('^...........^^............^.......'), switchWalls('aae', { put: [['c', 23, 1]] }),
        run('.....^.........^^.......'), pillars([1, 2, 1, 2], { gap: 5 }), switchBridge(2, { put: [['c', 13, 5]] }),
        padTower({ coin: true }), run('......^^.........^......'), switchWalls('eea'), stairs([1, 2, 3], { spikes: 2 }), END),
    },
    {
      id: 'zwischenablage', name: 'Zwischenablage', difficulty: 1,
      colors: col('#10042a', '#4a2ac0', '#ffb0f0', '#180a38'), look: lookS(1, 5, 3),
      music: chip(132, 45, LYD, [0, 4, 1, 5], [0, 4, 6, 4, 2, 4, 1, 0]),
      map: segs(START, run('^............^^............^......'), tele({ len: 14, top: [14], coin: true }),
        switchWalls('eea'), cave('F', [[14, 4], [24, 6.5], [35, 3], [46, 6]], 2.7, { put: [['c', 35, 3]] }),
        run('.....^..........^^......'), switchBridge(3, { put: [['c', 24, 5]] }), pillars([2, 1, 2, 1], { gap: 5 }), END),
    },
    {
      id: 'pixelfehler', name: 'Pixelfehler', difficulty: 2,
      colors: col('#001414', '#0a7a4a', '#d0ff5a', '#00201a'), look: lookS(4, 3, 1),
      music: chip(138, 43, DOR, [0, 3, 4, 0], [0, 2, 3, 4, 2, 0, 4, 3]),
      map: segs(START, run('^^..........^^^..........^.......'), switchBridge(2, { len: 6, put: [['c', 13, 5]] }),
        gate('K'), run('.....^.^......^^........^.^.......'),
        flyer('S', { w: 88, floor: [[14, 2, 4], [30, 2, 4]], ceil: [[22, 2, 4], [38, 2, 4]], switches: [['a', 48, 0, 2, 4], ['e', 48, 6, 2, 4]], spikes: rim([[28, 2], [56, 2]], [[22, 2], [40, 2], [58, 2]]), put: [['c', 34, 5]] }),
        gate('N'), run('.....^^.......^.......'), switchWalls('eeaa'), run('.....^^........^^.......'), rings([['o', 0, 2], ['r', 4, 3], ['o', 3, 3]], { put: [['c', 11, 4]] }), END),
    },
    {
      id: 'firewall', name: 'Firewall', difficulty: 2,
      colors: col('#1a0410', '#a01a4a', '#7df0ff', '#28081a'), look: lookS(5, 1, 4),
      music: chip(140, 41, MIN, [0, 3, 1, 4], [0, 3, 1, 4, 3, 0, 4, 2]),
      map: segs(START, run('^^...........^^............^......'), switchWalls('aaee', { put: [['c', 38, 1]] }),
        roller('B', { w: 82, low: [[14, 9], [38, 8], [60, 7]], high: [[27, 8], [49, 8]], put: [['c', 24, 5]] }),
        dashOver(9, { put: [['c', 15, 3]] }), switchBridge(2), run('.....^^........^.......'), stairs([1, 2, 3, 2], { spikes: 3 }), END),
    },
    {
      id: 'datenautobahn', name: 'Datenautobahn', difficulty: 2,
      colors: col('#02021a', '#1a4ac0', '#ffffff', '#06062a'), look: lookS(3, 5, 2),
      music: chip(144, 44, MAJ, [0, 5, 3, 4], [4, 2, 0, 2, 5, 4, 2, 0]),
      map: segs(START, gate('3'), run('..........^^.............^^^.............^........'), gate('2'), switchWalls('eea', { put: [['c', 23, 1]] }),
        cave('W', [[14, 4], [19, 7], [25, 3], [31, 7.5], [39, 2.5], [46, 7], [52, 4]], 2.2, { speed: '3', put: [['c', 39, 2]] }),
        orbOver(4), switchBridge(3), gate('3'), run('..........^^^............^.^...........^^^...........'), gate('2'), padTower({ h: 4, coin: true }), END),
    },
    {
      id: 'doppelklick', name: 'Doppelklick', difficulty: 2,
      colors: col('#0a0020', '#6a1aa0', '#8affc0', '#140030'), look: lookS(6, 4, 3),
      music: chip(136, 46, HM, [0, 3, 4, 5], [0, 2, 4, 6, 5, 4, 2, 1]),
      map: segs(START, run('^^...........^^............^......'), dual({ w: 96, both: [[20, 2], [32, 2], [44, 2], [57, 3]], put: [['c', 38, 9]] }),
        switchWalls('eeaae', { step: 14 }), run('.....^^.........^.......'),
        dual({ w: 92, mode: 'S', walls: [[20, 3, 2], [36, 3, 1], [52, 3, 2]], blocks: [[28, 4, 3, 2], [44, 4, 3, 2]], put: [['c', 40, 5]] }),
        switchBridge(3, { put: [['c', 24, 5]] }), pillars([2, 3, 2]), END),
    },
    {
      id: 'schadcode', name: 'Schadcode', difficulty: 3,
      colors: col('#040a04', '#1a6a1a', '#ff5a8a', '#081408'), look: lookS(2, 2, 4),
      music: chip(152, 40, PHR, [0, 1, 5, 4], [0, 1, 3, 5, 4, 3, 1, 0]),
      map: segs(START, fx('glitch', { power: 3, dur: 0.8 }, 4, 1), run('^^^..........^^^..........^^......'), switchBridge(4, { put: [['c', 35, 5]] }),
        roller('P', { w: 92, low: [[12, 11], [38, 12], [64, 10]], high: [[25, 11], [52, 10]], blocks: [[28, 5, 6, 1]], put: [['c', 30, 4]] }),
        switchWalls('eaae', { step: 14 }), saws({ w: 44, saws: [[8, 0], [9, 0], [18, 0], [19, 0], [20, 0], [28, 0], [36, 0]] }),
        dashChain([2, 2, 2], { put: [['c', 23, 2]] }), orbOver(5), END),
    },
    {
      id: 'endlosschleife', name: 'Endlosschleife', difficulty: 3,
      colors: col('#1a0a00', '#c06a0a', '#7dffff', '#261000'), look: lookS(5, 4, 5),
      music: chip(148, 45, DOR, [0, 5, 3, 6], [0, 3, 2, 5, 4, 2, 6, 4]),
      map: segs(START, run('^^...........^^^.........^.^.......'), tele({ len: 16, top: [14] }), switchWalls('aae'), tele({ len: 16, top: [12, 18], put: [['c', 15, 7]] }), switchWalls('eea'), run('.....^^........'),
        fx('mirror', { on: 1, dur: 0.6 }, 2, 6), switchBridge(4, { put: [['c', 35, 5]] }), fx('mirror', { on: 0, dur: 0.6 }, 0, 6),
        flyer('X', { w: 80, speed: '3', floor: [[14, 3, 4], [30, 3, 5], [46, 3, 4]], ceil: [[22, 3, 4], [38, 3, 4]], put: [['c', 41, 6]] }), greens({}), stairs([2, 3, 4], { spikes: 3 }), END),
    },
    {
      id: 'tiefblau', name: 'Tiefblau', difficulty: 3,
      colors: col('#00104a', '#0a3ad0', '#ffffff', '#001a6a'), look: lookS(8, 1, 3),
      music: chip(150, 42, LYD, [0, 6, 4, 5], [0, 4, 6, 7, 6, 4, 2, 4]),
      map: segs(START, run('^^^..........^^...........^^^.......'), switchWalls('aaeea', { step: 14, put: [['c', 36, 1]] }),
        flyer('S', { w: 100, speed: '3', floor: [[14, 2, 4], [42, 2, 4]], ceil: [[28, 2, 4], [56, 2, 4]], switches: [['a', 21, 5, 2, 5], ['e', 21, 0, 2, 4], ['a', 49, 0, 2, 4], ['e', 49, 5, 2, 5]], spikes: rim([[36, 2], [66, 2]], [[34, 2], [62, 2]]), put: [['c', 43, 6]] }),
        run('.....^^^........^^......'), dual({ w: 96, both: [[18, 2], [30, 1], [54, 3]], walls: [[38, 3, 1], [44, 3, 2]], put: [['c', 45, 4]] }), run('.....^^.........^^......'),
        switchBridge(3), orbChain(4), END),
    },
    {
      id: 'kernabsturz', name: 'Kernabsturz', difficulty: 3,
      colors: col('#0a0014', '#8a0a6a', '#c8ff5a', '#160020'), look: lookS(4, 3, 2),
      music: chip(156, 39, MIN, [0, 5, 3, 4], [0, 3, 2, 5, 3, 1, 0, 2]),
      map: segs(START, fx('dark', { power: 0.5, dur: 2 }, 0, 6), run('^^^.........^^^..........^.^.......'), lift(6, { len: 12, spikes: [5, 6], after: 3, put: [['c', 17, 9]] }),
        switchBridge(5, { put: [['c', 46, 5]] }), fx('dark', { power: 0, dur: 1 }, 0, 6),
        robot({ w: 90, speed: '3', walls: [[14, 3, 1], [22, 3, 3], [31, 3, 2], [40, 3, 3], [50, 3, 1]], low: [[17, 5], [25, 6], [34, 6], [43, 7]], put: [['c', 24, 6]] }), run('.....^^^........^^......'),
        switchWalls('eaae', { step: 13 }), geysers(4, { high: [[26, 3]] }), pillars([2, 3, 4, 3]), END),
    },
    {
      id: 'systemgrenze', name: 'Systemgrenze', difficulty: 4,
      colors: col('#000008', '#2a0a8a', '#5affd8', '#040014'), look: lookS(5, 1, 4),
      music: chip(172, 41, HM, [0, 3, 4, 5], [0, 4, 2, 6, 7, 4, 2, 5]),
      map: segs(START, run('^^^..........^^^........m^m........'), switchBridge(5, { len: 4, put: [['c', 43, 5]] }), orbChain(5, { coin: true }),
        flyer('W', { w: 84, speed: '3', floor: [[12, 3, 4], [20, 3, 5], [28, 3, 4], [36, 3, 5], [44, 3, 4]], ceil: [[16, 3, 4], [24, 3, 3], [32, 3, 4], [40, 3, 3], [48, 3, 4]] }),
        switchWalls('aeeaae', { step: 13 }), dual({ w: 96, mode: 'S', speed: '3', walls: [[22, 3, 2], [40, 3, 2], [58, 3, 2]], blocks: [[31, 4, 3, 2], [49, 4, 3, 2]], put: [['c', 55, 5]] }),
        dashChain([2, 3, 2], {}), cave('S', [[18, 4], [32, 7.2], [46, 2.8], [60, 7], [70, 4]], 2.3, { speed: '4' }),
        stairs([2, 3, 4, 3, 4], { spikes: 5 }), END),
    },
    {
      id: 'stoerbild', name: 'Störbild', difficulty: 4,
      colors: col('#04000c', '#5a0a8a', '#2bf0ff', '#0a0018'), look: lookS(3, 3, 1),
      music: chip(166, 38, PHR, [0, 6, 5, 1], [0, 1, 3, 5, 7, 5, 3, 1]),
      map: segs(START, run('^^...........^^............'),
        fx('glitch', { power: 3, dur: 1.2 }, 0, 0), fx('boss', { kind: 3, hp: 5 }, 1, 1), fx('shake', { power: 2, dur: 0.8 }, 1, 3), run('.'.repeat(24)),
        volley(100, [[6, 0], [7, 0], [17, 2], [26, 0], [35, 0], [36, 0], [46, 2], [47, 3], [56, 0], [65, 0], [66, 0], [67, 0], [77, 2], [86, 0], [87, 0], [88, 0]], { put: [['c', 46, 0]] }),
        fx('boss', { kind: 3, hp: 4 }, 0, 1), fx('glitch', { power: 3, dur: 0.6 }, 0, 0),
        // zwischen den Wechsel-Toren schiesst er weiter
        switchWalls('aeae', { step: 17, put: [['Q', 21, 0], ['Q', 38, 0], ['Q', 55, 0], ['Q', 73, 0]] }),
        fx('boss', { kind: 3, hp: 3 }, 0, 1), fx('mirror', { on: 1, dur: 0.6 }, 2, 6),
        flyer('X', { w: 108, spikes: Q([[20, 1], [20, 8], [30, 4], [30, 5], [40, 0], [40, 9], [50, 3], [50, 6], [60, 1], [60, 8], [70, 4], [70, 5], [80, 0], [80, 7]]).concat(rim([[54, 2], [66, 2]], [[54, 2], [66, 2]])), put: [['c', 55, 7]] }),
        fx('mirror', { on: 0, dur: 0.6 }, 0, 6), fx('boss', { kind: 3, hp: 2 }, 0, 1), fx('glitch', { power: 3, dur: 0.6 }, 0, 0),
        dual({ w: 108, both: [[22, 1], [64, 2]], spikes: Q([[34, 0], [34, 9], [44, 0], [45, 0], [44, 9], [45, 9], [54, 4], [54, 5], [76, 0], [77, 0], [76, 9], [77, 9]]), put: [['c', 28, 2]] }),
        fx('boss', { kind: 3, hp: 1 }, 0, 1), switchBridge(4), dashChain([2, 2], {}),
        fx('boss', { kind: 3, hp: 0 }, -8, 1), run('......^^^..............'), END),
    },
    {
      id: 'koenigsrunde', name: 'Königsrunde', difficulty: 4, ownScene: true,
      colors: col('#000000', '#3a1a4a', '#ffd84a', '#08040c'), look: { bg: 5, bg2: 10, ground: 3, area: 3, area2: 1, particles: 1 },
      music: chip(176, 40, HM, [0, 5, 3, 4], [0, 4, 2, 6, 7, 4, 2, 5]),
      map: segs(START, run('^^^..........^^^...........'),
        // Frostkönig
        fx('bg', { style: 7, ground: 4 }, 0, 2), fx('particles', { kind: 2 }, 0, 0), fx('color', { theme: 61, fade: 1 }, 0, 9), fx('boss', { kind: 1, hp: 2 }, 1, 1), fx('shake', { power: 2, dur: 0.8 }, 1, 3), run('.'.repeat(24)),
        volley(66, [[5, 0], [14, 2], [15, 3], [25, 0], [26, 0], [36, 2], [45, 0], [55, 0], [56, 0]], { put: [['c', 14, 0]] }), fx('boss', { kind: 1, hp: 1 }, 0, 1),
        flyer('S', { w: 78, spikes: Q([[20, 1], [20, 5], [28, 7], [28, 3], [36, 0], [36, 4], [44, 2], [44, 8], [52, 5]]).concat(rim([[20, 2], [36, 2], [56, 2]], [[28, 2], [48, 2]])) }), dashOver(10), fx('boss', { kind: 1, hp: 0 }, -10, 1),
        run('.....^^^...............'),
        // Glutkern
        fx('bg', { style: 9, ground: 5 }, 0, 2), fx('particles', { kind: 5 }, 0, 0), fx('color', { theme: 73, fade: 1 }, 0, 9), fx('boss', { kind: 2, hp: 2 }, 1, 1), fx('shake', { power: 3, dur: 0.8 }, 1, 3), run('.'.repeat(24)),
        geysers(5, { high: [[26, 3]], put: [['Q', 41, 8], ['c', 38, 5]] }), fx('boss', { kind: 2, hp: 1 }, 0, 1),
        roller('B', { w: 78, low: [[16, 7], [44, 6]], high: [[31, 7]], spikes: Q([[27, 4], [55, 4]]) }), dashOver(10), fx('boss', { kind: 2, hp: 0 }, -10, 1),
        run('.....^^^...............'),
        // Störbild
        fx('bg', { style: 10, ground: 6 }, 0, 2), fx('particles', { kind: 6 }, 0, 0), fx('color', { theme: 85, fade: 1 }, 0, 9), fx('glitch', { power: 3, dur: 1 }, 0, 4), fx('boss', { kind: 3, hp: 2 }, 1, 1), run('.'.repeat(24)),
        switchWalls('ae', { step: 17, put: [['Q', 21, 0]] }), fx('boss', { kind: 3, hp: 1 }, 0, 1),
        dual({ w: 92, both: [[21, 2], [62, 2]], spikes: Q([[33, 0], [33, 9], [43, 0], [44, 0], [43, 9], [44, 9], [53, 4], [53, 5]]), put: [['c', 39, 2]] }),
        dashChain([2, 2], {}), fx('boss', { kind: 3, hp: 0 }, -8, 1), run('......^^^..............'), END),
    },
  ];

  const WORLD67 = GLUT.concat(STOER);
  if (typeof module !== 'undefined' && module.exports) module.exports = WORLD67;
  else root.NeonWorld67 = WORLD67;
})(this);
