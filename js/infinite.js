/*
 * Neon Hop – Infinity-Modus: eine endlose, zufällige Strecke.
 *
 * Der Zufall kommt nur aus dem Seed (eigene Ganzzahl-Rechnung, kein Math.random),
 * darum erzeugt derselbe Seed überall dieselbe Strecke. So kann der Server einen
 * Lauf (Seed + Tastendrücke) nachspielen und die Distanz selbst bestimmen.
 *
 * Jeder Abschnitt beginnt und endet am Boden im Würfel-Modus mit normaler
 * Schwerkraft, Grösse und Tempo (wie die Bausteine in js/kit.js). Die Abschnitte
 * stammen aus erprobten Mustern; tools/verify-infinite.js prüft viele Seeds.
 *
 * Läuft im Browser (window.NeonInfinite) und in Node (require).
 */
(function (root) {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const E = isNode ? require('./engine.js') : root.Engine;
  const K = isNode ? require('./kit.js') : root.NeonKit;
  const { seg, run, pillars, stairs, padTower, orbOver, orbChain, ship, grav, blue, flyer, roller, robot, tele, greens, saws, gate, dashOver, dashChain, dual, lift, geysers, switchWalls, switchBridge, hoist, hoists, pendulums, presses, swell, pool, sea, bubbleTower, bubbles, drift, starGap, starTower, lock } = K;

  // Version des Generators. Der Server spielt Läufe mit der Version nach, mit der sie gespielt wurden:
  // Muster und Stufen einer Version nie mehr ändern, sondern eine neue Version anlegen.
  //   1: 29 Muster, 5 Stufen        2: dazu Sprint-Ring, Doppel-Portal, Geschosse, schnelle Muster, 8 Stufen
  //   3: dazu Geysire, Wind, Wechsel-Tore und -Brücken, 9 Stufen
  //   4: dazu Lifte, Pendelsägen und Pressen, kein Kleben mehr im Geschoss-Flug, 10 Stufen
  //   5: dazu Wasser und Luftblasen, 10 Stufen
  const VERSION = 6;
  const TIER_LEN = 300;      // alle 300 Kacheln wird es eine Stufe schwerer
  const AHEAD = 120;         // so weit vor der Spielfigur muss die Strecke schon stehen

  /** Zufallszahlen aus einem Seed (xorshift32), nur Ganzzahl-Rechnung. */
  function rng(seed) {
    // Seed erst gut durchmischen (fmix32), sonst ähneln sich kleine Seeds
    let x = (seed >>> 0) ^ 0x9e3779b9;
    x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
    x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
    x = (x ^ (x >>> 16)) >>> 0 || 1;
    const next = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x; };
    return {
      int(n) { return next() % n; },
      pick(list) { return list[next() % list.length]; },
      chance(pct) { return next() % 100 < pct; },
    };
  }

  /**
   * Seed für einen Lauf ohne Server (z.B. er schläft noch): aus Spieler-Schlüssel, Zeit und
   * Zufall. Der Server rechnet ihn nach, so gehört der Lauf genau diesem Spieler.
   */
  function seedFor(text) {
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
    return (h ^ (h >>> 16)) >>> 0;
  }

  /** Tages-Strecke: jeden Tag (UTC, "2026-12-22") eine andere, für alle gleich. */
  function daySeed(day) { return seedFor('tages-strecke:' + day); }

  // ---------------------------------------------------------------------
  // Musterbibliothek: jede Funktion liefert einen oder mehrere Abschnitte
  // ---------------------------------------------------------------------
  /** Bodenzeile mit 1–3 Stacheln pro Gruppe und genug Platz dazwischen. */
  function spikes(r, max) {
    let str = '......';
    const groups = 2 + r.int(3);
    for (let i = 0; i < groups; i++) {
      str += '^'.repeat(1 + r.int(max)) + '.'.repeat(9 + r.int(5));
    }
    return run(str + '....');
  }
  const P = {
    spikes1: (r) => spikes(r, 2),
    spikes2: (r) => spikes(r, 3),
    pillars: (r) => pillars(r.pick([[1, 2, 1], [1, 2, 3], [2, 1, 2], [1, 2, 1, 2]]), { gap: 5 }),
    pillarsHi: (r) => pillars(r.pick([[2, 3, 2], [1, 2, 3, 2], [2, 3, 4, 3]])),
    stairs: (r) => stairs(r.pick([[1, 2, 3], [1, 2, 3, 2], [2, 3, 2]]), { spikes: 2 + r.int(2) }),
    stairsHi: () => stairs([2, 3, 4], { spikes: 3 }),
    pad: (r) => padTower({ h: r.pick([3, 4]) }),
    orbOver: (r) => orbOver(r.pick([3, 4])),
    orbOver5: () => orbOver(5),
    orbChain: (r) => orbChain(r.pick([2, 3])),
    orbChain4: (r) => orbChain(r.pick([4, 5])),
    ball: (r) => roller('B', r.pick([
      { w: 60, low: [[14, 6]], high: [[26, 8]] },
      { w: 70, low: [[14, 6], [36, 8]], high: [[24, 8]] },
    ])),
    ballFast: () => roller('B', { w: 50, speed: '3', low: [[12, 6]], high: [[20, 8]] }),
    ufo: (r) => flyer('F', r.pick([
      { w: 64, floor: [[14, 2, 3], [26, 2, 4]], ceil: [[20, 2, 4], [32, 2, 3]] },
      { w: 76, floor: [[16, 3, 2], [36, 3, 3]], ceil: [[26, 3, 4], [46, 3, 4]] },
    ])),
    ship: (r) => flyer('S', r.pick([
      { w: 80, floor: [[16, 3, 3], [36, 3, 4]], ceil: [[26, 3, 4], [46, 3, 3]] },
      { w: 90, floor: [[16, 3, 4], [36, 3, 5], [56, 3, 4]], ceil: [[26, 3, 4], [46, 3, 4]] },
    ])),
    shipFast: () => flyer('S', { w: 70, speed: '4', floor: [[14, 2, 4], [30, 2, 5]], ceil: [[22, 2, 4], [38, 2, 4]] }),
    wave: (r) => flyer('W', r.pick([
      { w: 76, floor: [[16, 4, 3], [38, 4, 3]], ceil: [[27, 4, 3], [49, 4, 3]] },
      { w: 64, floor: [[14, 3, 3], [30, 3, 4]], ceil: [[22, 3, 4], [38, 3, 3]] },
    ])),
    waveFast: () => flyer('W', { w: 54, speed: '3', floor: [[14, 3, 4], [26, 3, 3]], ceil: [[20, 3, 3], [32, 3, 4]] }),
    swing: (r) => flyer('X', r.pick([
      { w: 70, floor: [[14, 3, 4], [34, 3, 4]], ceil: [[24, 3, 4], [44, 3, 4]] },
      { w: 90, floor: [[14, 3, 4], [30, 3, 5], [46, 3, 4]], ceil: [[22, 3, 4], [38, 3, 4], [54, 3, 4]] },
    ])),
    robot: (r) => robot(r.pick([
      { w: 70, walls: [[14, 3, 2], [21, 3, 3], [29, 3, 1], [36, 3, 3]], low: [[17, 4], [24, 5], [32, 4], [39, 6]] },
      { w: 60, walls: [[14, 3, 1], [21, 3, 2], [28, 3, 3]], low: [[17, 4], [24, 4], [31, 5]] },
    ])),
    robotFast: () => robot({ w: 54, speed: '3', walls: [[14, 3, 2], [22, 3, 3], [31, 3, 2]], low: [[17, 5], [25, 6], [34, 6]] }),
    spider: (r) => roller('P', r.pick([
      { w: 70, low: [[14, 10]], high: [[28, 10]] },
      { w: 96, low: [[14, 10], [44, 12], [72, 8]], high: [[28, 10], [60, 8]] },
    ])),
    spiderBars: () => roller('P', { w: 80, low: [[12, 12], [40, 12]], high: [[26, 10], [56, 10]], blocks: [[30, 5, 6, 1]] }),
    tele: (r) => tele({ len: r.pick([12, 16]), top: [] }),
    greens: () => greens({}),
    saws: (r) => saws(r.pick([
      { w: 40, saws: [[8, 0], [9, 0], [18, 0], [19, 0], [28, 0]] },
      { w: 52, saws: [[8, 0], [16, 0], [17, 0], [26, 0], [34, 0], [35, 0], [36, 0], [44, 3]], walls: [[30, 3, 1]] },
    ])),
    grav: () => grav({ w: 64, v: [18, 30, 31] }),
    blue: () => blue({ v: [6, 26] }),
    mini: () => [gate('K'), run('.....^.^......^^........^.^.......'),
      flyer('S', { w: 76, floor: [[12, 2, 4], [22, 2, 5], [32, 2, 3]], ceil: [[17, 2, 4], [27, 2, 3], [37, 2, 5]] }), gate('N')],
  };
  // ----- Version 2: neue Muster ---------------------------------------------
  /** Schmales Portal ohne langen Anlauf. */
  function portal(ch) { const s = seg(7); s.put(ch, 3, 1); return s.rows(); }
  /** Muster in höherem Tempo (3 oder 4), danach wieder normal. */
  const fast = (ch, segsOut) => [portal(ch), segsOut, portal('2')];
  /** Geschosse: shots = [x, y] auf freier Strecke. */
  function shower(w, shots) { const s = seg(w); shots.forEach((p) => s.put('Q', p[0], p[1])); return s.rows(); }
  const Q = (list) => list.map((p) => ['Q', p[0], p[1]]);
  const P2 = {
    dash: (r) => dashOver(r.pick([6, 8, 9])),
    dashRoof: () => dashOver(10, { roof: 6 }),
    dashTwo: (r) => dashChain(r.pick([[2, 2], [2, 3]])),
    dashThree: () => dashChain([2, 2, 2]),
    twins: (r) => dual(r.pick([
      { w: 66, both: [[20, 1], [32, 2]] },
      { w: 78, both: [[18, 2], [30, 1], [44, 2]] },
    ])),
    twinSteps: (r) => dual(r.pick([
      { w: 78, both: [[18, 2]], walls: [[28, 4, 1], [34, 4, 2]] },
      { w: 82, both: [[18, 2], [46, 2]], walls: [[30, 3, 1], [36, 3, 2]] },
    ])),
    twinShip: () => dual({ w: 88, mode: 'S', walls: [[20, 3, 1], [34, 3, 2], [50, 3, 1]], blocks: [[27, 4, 3, 2], [42, 4, 3, 2]] }),
    twinWave: () => dual({ w: 76, mode: 'W', walls: [[20, 3, 2], [36, 3, 3]], blocks: [[28, 4, 3, 2]] }),
    twinBall: () => dual({ w: 80, mode: 'B', both: [[22, 1], [36, 2], [50, 1]] }),
    twinShipFast: () => dual({ w: 82, mode: 'S', speed: '3', walls: [[22, 3, 2], [42, 3, 2]], blocks: [[32, 4, 3, 2]] }),
    shower: (r) => shower(70, r.pick([
      [[8, 0], [18, 0], [19, 0], [28, 2], [38, 0], [46, 2], [47, 3], [56, 0]],
      [[8, 0], [9, 0], [18, 2], [26, 0], [36, 0], [37, 0], [46, 2], [56, 0], [57, 0]],
    ])),
    showerShip: () => flyer('S', { w: 86, spikes: Q([[18, 1], [18, 6], [26, 3], [26, 8], [34, 0], [34, 5], [42, 7], [42, 2], [50, 4], [58, 1], [58, 7]]) }),
    showerHard: () => shower(78, [[8, 0], [9, 0], [10, 0], [19, 2], [20, 2], [28, 0], [29, 0], [38, 2], [39, 3], [47, 0], [48, 0], [49, 0], [58, 0], [66, 2]]),
    spikesFast: (r) => fast('3', spikes(r, 3)),
    spikesRush: (r) => fast('4', run('..........' + r.pick(['^................^^.................^', '^^................^.................^^', '^.................^.................^^']) + '..............')),
    pillarsFast: (r) => fast('3', pillars(r.pick([[1, 2, 1], [1, 2, 3], [2, 1, 2]]), { gap: 6 })),
    orbFast: () => fast('3', orbOver(5)),
    swingFast: () => flyer('X', { w: 80, speed: '3', floor: [[14, 3, 4], [30, 3, 5], [46, 3, 4]], ceil: [[22, 3, 4], [38, 3, 4]] }),
    ufoFast: () => flyer('F', { w: 56, speed: '3', floor: [[14, 2, 3]], ceil: [[22, 2, 4]], spikes: [['^', 30, 0], ['^', 31, 0], ['^', 32, 0]] }),
    spiderFast: () => roller('P', { w: 60, speed: '3', low: [[12, 10]], high: [[24, 8]], blocks: [[34, 5, 5, 1]] }),
    shipTight: () => flyer('S', { w: 92, speed: '3', floor: [[14, 2, 4], [28, 2, 5], [42, 2, 4], [56, 2, 5]], ceil: [[21, 2, 5], [35, 2, 4], [49, 2, 5], [63, 2, 4]] }),
    waveLong: () => flyer('W', { w: 84, speed: '3', floor: [[12, 3, 4], [20, 3, 5], [28, 3, 4], [36, 3, 5], [44, 3, 4]], ceil: [[16, 3, 4], [24, 3, 3], [32, 3, 4], [40, 3, 3], [48, 3, 4]] }),
  };
  const ALL2 = Object.assign({}, P, P2);
  const TIERS2 = [
    ['spikes1', 'spikes1', 'pillars', 'stairs', 'pad', 'orbOver', 'ball', 'ufo', 'ship', 'dash'],
    ['spikes2', 'pillars', 'pillarsHi', 'stairs', 'orbChain', 'ball', 'ufo', 'ship', 'wave', 'robot', 'spider', 'greens', 'grav', 'dash', 'twins', 'shower'],
    ['spikes2', 'pillarsHi', 'stairsHi', 'orbChain', 'orbOver5', 'wave', 'swing', 'robot', 'spider', 'tele', 'saws', 'ship', 'blue', 'greens', 'dashTwo', 'twins', 'twinSteps', 'shower'],
    ['stairsHi', 'orbChain4', 'orbOver5', 'waveFast', 'swing', 'robotFast', 'spiderBars', 'tele', 'saws', 'ballFast', 'mini', 'dashRoof', 'dashTwo', 'twinSteps', 'twinShip', 'spikesFast', 'showerShip'],
    ['orbChain4', 'waveFast', 'robotFast', 'spiderBars', 'saws', 'ballFast', 'shipFast', 'mini', 'swing', 'dashThree', 'twinShip', 'twinWave', 'pillarsFast', 'orbFast', 'showerShip', 'blue'],
    ['orbChain4', 'waveFast', 'robotFast', 'shipFast', 'mini', 'dashThree', 'twinShip', 'twinWave', 'twinBall', 'showerHard', 'spikesFast', 'pillarsFast', 'swingFast', 'ufoFast'],
    ['waveLong', 'robotFast', 'shipTight', 'dashThree', 'twinWave', 'twinBall', 'showerHard', 'spikesRush', 'orbFast', 'swingFast', 'ufoFast', 'spiderFast', 'twinShipFast'],
    ['waveLong', 'shipTight', 'dashThree', 'twinBall', 'showerHard', 'spikesRush', 'swingFast', 'spiderFast', 'twinShipFast', 'shipFast', 'pillarsFast', 'ballFast'],
  ];

  // ----- Version 3: Wind und Wechsel-Blöcke -----------------------------------
  // Alle Wechsel-Muster gehen in jedem Schaltzustand auf (siehe js/kit.js), darum darf der Zustand
  // von einem Muster ins nächste mitgenommen werden.
  const P3 = {
    lift: (r) => lift(r.pick([4, 5]), { after: r.pick([0, 3]) }),
    liftHigh: () => lift(6, { len: 12, spikes: [5, 6], after: 3 }),
    geysers: (r) => geysers(r.pick([2, 3])),
    geysersLong: (r) => geysers(r.pick([4, 5]), { high: [[26, 3]] }),
    windShip: () => flyer('S', { w: 84, floor: [[18, 3, 3], [42, 3, 3]], ceil: [[30, 3, 3]], wind: [['A', 22, 0, 6, 10], ['V', 34, 0, 6, 10]] }),
    windUfo: () => flyer('F', { w: 92, floor: [[18, 3, 3], [42, 3, 4], [66, 3, 3]], ceil: [[30, 3, 3], [54, 3, 3]], wind: [['A', 22, 0, 6, 10], ['V', 34, 0, 6, 10], ['A', 46, 0, 6, 10]] }),
    windShipFast: () => flyer('S', { w: 100, speed: '3', floor: [[18, 3, 4], [42, 3, 4], [66, 3, 4]], ceil: [[30, 3, 4], [54, 3, 4]], wind: [['A', 22, 0, 6, 10], ['V', 34, 0, 6, 10], ['A', 46, 0, 6, 10], ['V', 58, 0, 6, 10]] }),
    gates: (r) => switchWalls(r.pick(['ae', 'ea', 'aea', 'eae'])),
    gatesLong: (r) => switchWalls(r.pick(['aeea', 'eaae', 'aaea']), { step: 14 }),
    gatesFast: (r) => fast('3', switchWalls(r.pick(['aea', 'eae', 'eea']), { step: 17 })),
    bridge: (r) => switchBridge(r.pick([2, 3])),
    bridgeLong: () => switchBridge(5, { len: 4 }),
    twinUfo: () => dual({ w: 88, mode: 'F', walls: [[22, 2, 2], [36, 2, 2], [50, 2, 3]] }),
    showerBall: () => roller('B', { w: 76, low: [[16, 6]], high: [[30, 6]], spikes: Q([[26, 4], [42, 0], [43, 0], [52, 4]]) }),
  };
  const ALL3 = Object.assign({}, ALL2, P3);
  const TIERS3 = [
    ['spikes1', 'spikes1', 'pillars', 'stairs', 'pad', 'orbOver', 'ball', 'ufo', 'ship', 'dash', 'lift', 'gates'],
    ['spikes2', 'pillars', 'stairs', 'orbChain', 'ball', 'ufo', 'ship', 'wave', 'robot', 'spider', 'greens', 'grav', 'dash', 'twins', 'shower', 'lift', 'geysers', 'gates', 'windShip'],
    ['spikes2', 'pillarsHi', 'stairsHi', 'orbChain', 'wave', 'swing', 'robot', 'spider', 'tele', 'saws', 'blue', 'dashTwo', 'twins', 'twinSteps', 'shower', 'geysers', 'gates', 'bridge', 'windShip', 'windUfo'],
    ['stairsHi', 'orbChain4', 'orbOver5', 'waveFast', 'swing', 'robotFast', 'spiderBars', 'saws', 'ballFast', 'mini', 'dashRoof', 'dashTwo', 'twinSteps', 'twinShip', 'spikesFast', 'showerShip', 'liftHigh', 'geysersLong', 'gatesLong', 'bridge', 'windUfo'],
    ['orbChain4', 'waveFast', 'robotFast', 'spiderBars', 'ballFast', 'shipFast', 'mini', 'dashThree', 'twinShip', 'twinWave', 'pillarsFast', 'orbFast', 'showerShip', 'liftHigh', 'geysersLong', 'gatesLong', 'bridge', 'windShipFast', 'twinUfo'],
    ['waveFast', 'robotFast', 'shipFast', 'dashThree', 'twinShip', 'twinWave', 'twinBall', 'showerHard', 'spikesFast', 'pillarsFast', 'swingFast', 'ufoFast', 'geysersLong', 'gatesFast', 'bridgeLong', 'windShipFast', 'twinUfo', 'showerBall'],
    ['waveLong', 'robotFast', 'shipTight', 'dashThree', 'twinWave', 'twinBall', 'showerHard', 'spikesRush', 'orbFast', 'swingFast', 'ufoFast', 'spiderFast', 'twinShipFast', 'gatesFast', 'bridgeLong', 'windShipFast', 'showerBall'],
    ['waveLong', 'shipTight', 'dashThree', 'twinBall', 'showerHard', 'spikesRush', 'swingFast', 'spiderFast', 'twinShipFast', 'shipFast', 'pillarsFast', 'gatesFast', 'bridgeLong', 'windShipFast', 'geysersLong'],
    ['waveLong', 'shipTight', 'twinShipFast', 'spikesRush', 'spiderFast', 'gatesFast', 'bridgeLong', 'windShipFast', 'showerHard', 'dashThree'],
  ];
  // ----- Version 4: Lifte, Pendelsägen, Pressen --------------------------------
  const RIM = (top, low) => top.map((x) => ['v', x, 9]).concat(low.map((x) => ['^', x, 0]));
  const P4 = {
    hoist: (r) => hoist({ after: r.pick([0, 2]) }),
    hoistSpikes: (r) => hoist({ len: 14, spikes: r.pick([[6], [6, 7], [5, 9]]), after: 2 }),
    hoists: (r) => hoists(r.pick([2, 3])),
    hoistsLong: (r) => hoists(r.pick([4, 5]), r.pick([{}, { gap: 3 }, { w: 6 }, { w: 5 }])),
    pendulums: (r) => pendulums(r.pick(['Yy', 'YY', 'yY', 'YyY'])),
    pendulumsLong: (r) => pendulums(r.pick(['YyYY', 'yYyY', 'YYyy', 'YyyY']), { step: 10 }),
    pendulumsFast: (r) => fast('3', pendulums(r.pick(['YyYY', 'YYyY', 'yYYy']), { step: 13 })),
    presses: (r) => presses(r.pick([2, 3])),
    pressesLong: (r) => presses(4, { spikes: r.pick([1, 2]) }),
    pressesTight: () => presses(5, { step: 10, spikes: 2 }),
    swell: () => swell(24, []),
    swellHard: (r) => swell(32, r.pick([[[15, 7, 3], [24, 4, 2], [31, 7, 3]], [[15, 7, 3], [23, 4, 3], [31, 7, 3]]])),
    shipLift: () => flyer('S', { w: 84, movers: [['M', 18, 0, 3, 3], ['L', 30, 4, 3, 6], ['M', 42, 0, 3, 3], ['L', 54, 4, 3, 6]] }),
    ufoLift: () => flyer('F', { w: 88, movers: [['M', 18, 0, 3, 2], ['L', 30, 4, 3, 6], ['M', 42, 0, 3, 3], ['L', 54, 4, 3, 6]] }),
    waveLift: () => flyer('W', { w: 84, movers: [['M', 16, 0, 4, 3], ['L', 27, 4, 4, 6], ['M', 38, 0, 4, 3], ['L', 49, 4, 4, 6]] }),
    swingLift: () => flyer('X', { w: 80, movers: [['M', 16, 0, 3, 4], ['L', 28, 3, 3, 7], ['M', 40, 0, 3, 4]] }),
    shipLiftFast: () => flyer('S', { w: 100, speed: '3', movers: [['M', 18, 0, 3, 4], ['L', 32, 4, 3, 6], ['M', 46, 0, 3, 4], ['L', 60, 4, 3, 6]] }),
    // wie showerShip, aber mit Stacheln an Decke und Boden
    showerShip4: (r) => flyer('S', { w: 84, spikes: Q(r.pick([[[18, 1], [18, 5], [28, 7], [28, 3], [38, 0], [38, 4], [48, 2], [48, 6]], [[18, 4], [28, 1], [28, 6], [38, 3], [38, 8], [48, 5], [56, 2]]])).concat(RIM([22, 23, 42, 43, 58], [32, 33, 52, 53])) }),
  };
  const ALL4 = Object.assign({}, ALL3, P4);
  const TIERS4 = [
    ['spikes1', 'spikes1', 'pillars', 'stairs', 'pad', 'orbOver', 'ball', 'ufo', 'ship', 'dash', 'lift', 'gates', 'hoist'],
    ['spikes2', 'pillars', 'stairs', 'orbChain', 'ball', 'ufo', 'ship', 'wave', 'robot', 'spider', 'greens', 'grav', 'dash', 'twins', 'shower', 'lift', 'geysers', 'gates', 'windShip', 'hoist', 'hoists', 'pendulums'],
    ['spikes2', 'pillarsHi', 'stairsHi', 'orbChain', 'wave', 'swing', 'robot', 'spider', 'tele', 'saws', 'blue', 'dashTwo', 'twins', 'twinSteps', 'shower', 'geysers', 'gates', 'bridge', 'windShip', 'windUfo', 'hoist', 'hoists', 'pendulums', 'presses'],
    ['stairsHi', 'orbChain4', 'orbOver5', 'waveFast', 'swing', 'robotFast', 'spiderBars', 'saws', 'ballFast', 'mini', 'dashRoof', 'dashTwo', 'twinSteps', 'twinShip', 'spikesFast', 'showerShip4', 'liftHigh', 'geysersLong', 'gatesLong', 'bridge', 'windUfo', 'hoistSpikes', 'hoists', 'pendulums', 'presses', 'swell', 'shipLift'],
    ['orbChain4', 'waveFast', 'robotFast', 'spiderBars', 'ballFast', 'shipFast', 'mini', 'dashThree', 'twinShip', 'twinWave', 'pillarsFast', 'orbFast', 'showerShip4', 'liftHigh', 'geysersLong', 'gatesLong', 'bridge', 'windShipFast', 'twinUfo', 'hoistSpikes', 'hoistsLong', 'pendulumsLong', 'pressesLong', 'swell', 'shipLift', 'ufoLift'],
    ['waveFast', 'robotFast', 'shipFast', 'dashThree', 'twinShip', 'twinWave', 'twinBall', 'showerHard', 'spikesFast', 'pillarsFast', 'swingFast', 'ufoFast', 'geysersLong', 'gatesFast', 'bridgeLong', 'windShipFast', 'twinUfo', 'showerBall', 'hoistsLong', 'pendulumsLong', 'pressesLong', 'swellHard', 'waveLift', 'shipLiftFast'],
    ['waveLong', 'robotFast', 'shipTight', 'dashThree', 'twinWave', 'twinBall', 'showerHard', 'spikesRush', 'orbFast', 'swingFast', 'ufoFast', 'spiderFast', 'twinShipFast', 'gatesFast', 'bridgeLong', 'windShipFast', 'showerBall', 'hoistsLong', 'pendulumsFast', 'pressesLong', 'swellHard', 'waveLift', 'swingLift', 'shipLiftFast'],
    ['waveLong', 'shipTight', 'dashThree', 'twinBall', 'showerHard', 'spikesRush', 'swingFast', 'spiderFast', 'twinShipFast', 'shipFast', 'pillarsFast', 'gatesFast', 'bridgeLong', 'windShipFast', 'geysersLong', 'hoistsLong', 'pendulumsFast', 'pressesTight', 'swellHard', 'swingLift', 'shipLiftFast'],
    ['waveLong', 'shipTight', 'twinShipFast', 'spikesRush', 'spiderFast', 'gatesFast', 'bridgeLong', 'windShipFast', 'showerHard', 'dashThree', 'pendulumsFast', 'pressesTight', 'swellHard', 'shipLiftFast', 'waveLift'],
    ['waveLong', 'shipTight', 'twinShipFast', 'spikesRush', 'gatesFast', 'bridgeLong', 'pendulumsFast', 'pressesTight', 'swellHard', 'shipLiftFast', 'hoistsLong', 'dashThree'],
  ];
  // ----- Version 5: Wasser und Luftblasen --------------------------------------
  // Jedes Muster lässt das Wasser am Ende wieder ab, darum passt danach jedes andere.
  const ROW = (list) => list.reduce((out, p) => { for (let i = 0; i < p[3]; i++) out.push([p[0], p[1] + i, p[2]]); return out; }, []);
  const P5 = {
    pool: (r) => pool(60, { low: r.pick([[[16, 4], [31, 5]], [[15, 5], [32, 5]], [[14, 6], [33, 4]]]) }),
    poolReef: (r) => pool(80, { floor: [[14, 2, 2], [25, 2, 3], [36, 2, 2]], low: [[17, 6], [28, 6], [r.pick([52, 54]), 6]] }),
    poolLong: () => pool(76, { low: [[14, 7], [31, 7], [48, 7]] }),
    poolShots: (r) => pool(88, { low: [[14, 7]], spikes: Q(r.pick([[[29, 0], [30, 0], [31, 0], [43, 3], [54, 0], [55, 0], [67, 3]], [[30, 0], [31, 0], [42, 3], [52, 0], [53, 0], [54, 0], [66, 3]]])) }),
    poolFish: () => pool(76, { movers: [['Y', 18, 0], ['Y', 34, 0], ['Y', 42, 0]], low: [[54, 6]] }),
    tide: () => pool(92, { h: 3, floor: [[24, 4, 2], [44, 4, 3]], low: [[14, 3], [32, 6], [56, 7], [72, 6]], put: [['h', 21, 5], ['h', 40, 9]] }),
    bubbleTower: (r) => bubbleTower(r.pick([4, 5]), { after: r.pick([0, 2]) }),
    bubbleTowerHigh: () => bubbleTower(6, { len: 11, spikes: [5, 6], after: 3 }),
    bubbles: (r) => bubbles(r.pick([[1, 1], [1, 2], [1, 2, 1]])),
    bubblesLong: (r) => bubbles(r.pick([[1, 2, 1, 2], [1, 2, 2, 1], [1, 1, 2, 1]])),
    seaShip: () => flyer('S', sea({ w: 92, floor: [[16, 3, 4], [38, 3, 4]], ceil: [[27, 3, 4], [49, 3, 4]], spikes: ROW([['v', 38, 9, 2], ['^', 28, 0, 2], ['^', 50, 0, 2], ['v', 62, 9, 2]]) })),
    seaSwing: () => flyer('X', sea({ w: 92, floor: [[16, 3, 3], [38, 3, 4]], ceil: [[27, 3, 4], [50, 3, 3]], spikes: ROW([['v', 36, 9, 2], ['^', 28, 0, 2], ['^', 52, 0, 2]]) })),
    seaUfo: () => flyer('F', sea({ w: 82, floor: [[14, 2, 3], [34, 2, 4]], ceil: [[24, 2, 4], [44, 2, 3]], spikes: ROW([['v', 34, 9, 2], ['^', 24, 0, 2], ['^', 45, 0, 2]]) })),
    seaBall: () => roller('B', sea({ w: 96, low: [[16, 9], [50, 10]], high: [[33, 9]] })),
    seaTwin: () => dual(sea({ w: 96, both: [[22, 2], [37, 3], [53, 2]] })),
    // Lift-Flug, in dem man nicht am Boden oder an der Decke kleben kann
    shipLiftFast5: () => flyer('S', { w: 100, speed: '3', movers: [['M', 18, 0, 3, 4], ['L', 32, 4, 3, 6], ['M', 46, 0, 3, 4], ['L', 60, 4, 3, 6]], spikes: ROW([['v', 24, 9, 2], ['v', 54, 9, 2], ['^', 38, 0, 2], ['^', 68, 0, 2]]) }),
  };
  const ALL5 = Object.assign({}, ALL4, P5);
  const NEW5 = [
    ['pool', 'bubbleTower'],
    ['pool', 'bubbleTower', 'bubbles'],
    ['pool', 'poolReef', 'bubbles', 'seaSwing', 'seaShip', 'tide'],
    ['poolReef', 'poolLong', 'bubbles', 'bubbleTowerHigh', 'seaShip', 'seaUfo', 'seaBall', 'tide', 'poolFish'],
    ['poolLong', 'poolShots', 'bubblesLong', 'bubbleTowerHigh', 'seaTwin', 'seaUfo', 'seaBall'],
    ['poolLong', 'poolShots', 'bubblesLong', 'seaTwin', 'seaShip', 'poolFish'],
    ['poolShots', 'bubblesLong', 'seaTwin', 'poolLong'],
    ['poolShots', 'bubblesLong', 'seaTwin'],
    ['poolShots', 'bubblesLong'],
    ['poolShots', 'bubblesLong'],
  ];
  const TIERS5 = TIERS4.map((t, i) => t.map((n) => (n === 'shipLiftFast' ? 'shipLiftFast5' : n)).concat(NEW5[i]));
  // ----- Version 6: schwerelos, Sterne, Schlüssel -------------------------------
  // Übrige Sterne behält man (höchstens drei): sie helfen beim nächsten Muster.
  const P6 = {
    driftEasy: (r) => drift({ taps: r.pick([[11, 25, 38], [13, 24, 37], [10, 23, 35]]), rest: 30 }),
    drift: (r) => drift({ taps: r.pick([[10, 21, 30, 42, 52], [12, 20, 31, 41, 50], [9, 19, 29, 38, 49]]), kinds: r.pick(['z', '#z']) }),
    driftHard: (r) => drift({ taps: r.pick([[9, 17, 26, 33, 43, 51, 60], [10, 16, 25, 34, 41, 50, 58], [9, 16, 23, 32, 39, 47, 56]]), kinds: r.pick(['zQ', 'z#', 'Q']) }),
    driftFast: (r) => drift({ taps: r.pick([[12, 22, 33, 43, 55], [13, 24, 34, 46, 56]]), kinds: 'z#', speed: '3' }),
    starGap: () => starGap(1),
    starGap2: (r) => starGap(2, { spikes: r.pick([[], [['z', 18, 5]]]) }),
    starGap3: (r) => starGap(3, { len: r.pick([14, 15]) }),
    starTower: () => starTower(1),
    starTowerHigh: () => starTower(2, { top: [3], w: 8 }),
    lock: () => lock(30, [11, 2], 20, { low: [[9, 2]] }),
    lockStep: () => lock(34, [16, 3], 25, { floor: [[10, 3, 1], [15, 3, 2]] }),
    lockHigh: () => lock(42, [18, 4], 31, { floor: [[10, 2, 1], [15, 2, 2]], low: [[17, 5]] }),
  };
  const ALL6 = Object.assign({}, ALL5, P6);
  const NEW6 = [
    ['driftEasy', 'starGap', 'lock'],
    ['driftEasy', 'drift', 'starGap', 'starTower', 'lock', 'lockStep'],
    ['drift', 'starGap', 'starGap2', 'starTower', 'lockStep'],
    ['drift', 'driftHard', 'starGap2', 'starTowerHigh', 'lockStep', 'lockHigh'],
    ['drift', 'driftHard', 'starGap2', 'starGap3', 'starTowerHigh', 'lockHigh'],
    ['driftHard', 'driftFast', 'starGap3', 'starTowerHigh', 'lockHigh'],
    ['driftHard', 'driftFast', 'starGap3', 'starTowerHigh', 'lockHigh'],
    ['driftHard', 'driftFast', 'starGap3', 'lockHigh'],
    ['driftHard', 'driftFast', 'starGap3', 'lockHigh'],
    ['driftHard', 'driftFast', 'starGap3', 'lockHigh'],
  ];
  const TIERS6 = TIERS5.map((t, i) => t.concat(NEW6[i]));
  /** Höchste Stufe (ab 0) einer Version. */
  function maxTier(version) { return (version >= 6 ? TIERS6 : version >= 5 ? TIERS5 : version >= 4 ? TIERS4 : version >= 3 ? TIERS3 : version >= 2 ? TIERS2 : TIERS).length - 1; }

  // Welche Muster es in welcher Stufe gibt (Gewicht durch Mehrfachnennung)
  const TIERS = [
    ['spikes1', 'spikes1', 'pillars', 'stairs', 'pad', 'orbOver', 'ball', 'ufo', 'ship'],
    ['spikes2', 'pillars', 'pillarsHi', 'stairs', 'orbChain', 'ball', 'ufo', 'ship', 'wave', 'robot', 'spider', 'greens', 'grav'],
    ['spikes2', 'pillarsHi', 'stairsHi', 'orbChain', 'orbOver5', 'wave', 'swing', 'robot', 'spider', 'tele', 'saws', 'ship', 'ball', 'blue', 'greens'],
    ['spikes2', 'stairsHi', 'orbChain4', 'orbOver5', 'waveFast', 'swing', 'robotFast', 'spiderBars', 'tele', 'saws', 'ballFast', 'shipFast', 'mini', 'blue'],
    ['orbChain4', 'waveFast', 'robotFast', 'spiderBars', 'saws', 'ballFast', 'shipFast', 'mini', 'swing', 'stairsHi', 'blue', 'greens'],
  ];

  /** Abschnitte eines Musters als flache Liste (manche Bausteine liefern mehrere). */
  function flat(out) {
    if (typeof out[0] === 'string') return [out];
    const list = [];
    out.forEach((x) => { if (x && x.length) list.push.apply(list, flat(x)); });
    return list;
  }

  /**
   * Generator für einen Seed. next() liefert das nächste Stück:
   * { rows: [Abschnitte], fx: [Effekt-Trigger mit absoluter Spalte] }
   */
  function create(seed, version) {
    const two = version >= 2, three = version >= 3, four = version >= 4, five = version >= 5, six = version >= 6, top = maxTier(version);
    const tiers = six ? TIERS6 : five ? TIERS5 : four ? TIERS4 : three ? TIERS3 : two ? TIERS2 : TIERS, lib = six ? ALL6 : five ? ALL5 : four ? ALL4 : three ? ALL3 : two ? ALL2 : P;
    const r = rng(seed);
    let x = 0, tier = -1, n = 0, last = '';
    const looks = [1, 3, 4, 2, 5, 0];
    function next() {
      const out = [], fx = [];
      if (n === 0) out.push(run('.'.repeat(24)));    // ruhiger Anlauf
      const t = Math.min(top, Math.floor(x / TIER_LEN));
      let at = x + (n === 0 ? 24 : 0);
      if (t !== tier) {
        // neue Stufe: Farben, Hintergrund, Einflug, Schockwelle
        tier = t;
        fx.push({ x: at + 2, y: 9, t: 'color', p: { theme: r.int(six ? 151 : five ? 112 : four ? 100 : three ? 87 : two ? 62 : 50), fade: 0.8 } });
        fx.push({ x: at + 2, y: 8, t: 'bg', p: six ? (([s, q]) => ({ style: s === 15 ? 21 : s, ground: q === 11 ? 15 : q }))([1 + r.int(15), r.int(12)]) : two ? { style: 1 + r.int(five ? 12 : four ? 11 : three ? 10 : 8), ground: r.int(five ? 9 : four ? 8 : three ? 7 : 5) } : { style: looks[(t + r.int(6)) % 6], ground: r.int(4) } });
        fx.push({ x: at + 2, y: 7, t: 'area', p: { style: 1 + r.int(5) } });
        fx.push({ x: at + 2, y: 6, t: 'particles', p: { kind: 1 + r.int(six ? 10 : four ? 7 : three ? 6 : two ? 4 : 3) } });
        if (t > 0) {
          fx.push({ x: at + 2, y: 5, t: 'shock', p: { power: 3 } });
          fx.push({ x: at + 2, y: 4, t: 'flash', p: { color: r.int(6), dur: 0.5 } });
          fx.push({ x: at + 2, y: 3, t: 'pulse', p: { power: Math.min(3, t), dur: 8 } });
          if (t >= 2) fx.push({ x: at + 2, y: 2, t: 'glitch', p: { power: 2, dur: 0.4 } });
        }
      }
      // ein Muster (nicht zweimal dasselbe hintereinander)
      const pool = tiers[t];
      let name = r.pick(pool);
      if (name === last) name = r.pick(pool);
      last = name;
      const segsOut = flat(lib[name](r));
      if (n % 3 === 2) fx.push({ x: at + 1, y: 1, t: 'shock', p: { power: 1 } });
      if (t >= 2 && r.chance(20)) fx.push({ x: at + 1, y: 0, t: 'chroma', p: { power: 1, dur: 0.3 } });
      segsOut.forEach((rows) => out.push(rows));
      out.forEach((rows) => { x += Math.max.apply(null, rows.map((q) => q.length)); });
      n++;
      return { rows: out, fx };
    }
    return { next, get length() { return x; }, get tier() { return tier; } };
  }

  /** Level zum Seed starten und so weit füllen, dass bis 'until' Strecke steht. */
  function fill(gen, level, until, fxOut) {
    while (level.length < until) {
      const piece = gen.next();
      piece.rows.forEach((rows) => E.extendLevel(level, rows));
      if (fxOut) piece.fx.forEach((f) => fxOut.push(f));
    }
  }

  /**
   * Lauf nachspielen (Server): replay = { h0, t: [Schritte, vor denen die Taste wechselt] }.
   * advance(n) rechnet höchstens n Schritte weiter und meldet, ob der Lauf zu Ende ist;
   * result ist dann die erreichte Distanz (ganze Kacheln) beim Tod oder nach maxSteps.
   */
  function replayer(seed, replay, maxSteps, version) {
    const gen = create(seed, version);
    const level = E.endlessLevel({ id: 'infinity' });
    fill(gen, level, AHEAD + 40);
    const s = E.createState();
    const t = (replay && Array.isArray(replay.t)) ? replay.t : [];
    let held = !!(replay && replay.h0);
    s.prevHeld = held;
    let ti = 0;
    const limit = maxSteps || 240 * 60 * 30;   // höchstens 30 Minuten
    let i = 0;
    const api = {
      result: null,
      advance(n) {
        for (const end = Math.min(limit, i + n); i < end && !api.result; i++) {
          while (ti < t.length && t[ti] === i) { held = !held; ti++; }
          if (s.x > level.length - AHEAD) fill(gen, level, s.x + AHEAD + 40);
          E.step(s, level, held, E.C.DT);
          s.events.length = 0;
          if (s.dead) api.result = { distance: Math.floor(s.x), dead: true, steps: i + 1 };
        }
        if (!api.result && i >= limit) api.result = { distance: Math.floor(s.x), dead: false, steps: limit };
        return !!api.result;
      },
    };
    return api;
  }
  /** Ganzen Lauf am Stück nachspielen. */
  function runReplay(seed, replay, maxSteps, version) {
    const r = replayer(seed, replay, maxSteps, version);
    while (!r.advance(1e6)) { /* weiter */ }
    return r.result;
  }

  const Infinite = { VERSION, create, fill, replayer, runReplay, rng, seedFor, daySeed, maxTier, AHEAD, TIER_LEN, PATTERNS: ALL6, TIERS, TIERS6 };
  if (isNode) module.exports = Infinite;
  else root.NeonInfinite = Infinite;
})(this);
