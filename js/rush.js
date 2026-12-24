/*
 * Neon Hop – Boss-Rush: alle Bosse hintereinander, ein Leben. Gezählt werden die besiegten Bosse.
 *
 * Jeder Boss hat drei Leben und seine eigenen Muster (drei Schwierigkeiten). Runde 1 geht der Reihe
 * nach durch die Welten; danach wird gemischt, und die Muster werden schwerer. Aufbau wie in
 * js/infinite.js: create(seed).next() liefert { rows, fx }, jeder Abschnitt beginnt und endet am Boden
 * im Würfel-Modus. Prüfen: node tools/verify-rush.js
 */
(function (root) {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const K = isNode ? require('./kit.js') : root.NeonKit;
  const I = isNode ? require('./infinite.js') : root.NeonInfinite;
  const { seg, run, pillars, stairs, orbOver, orbChain, grav, blue, flyer, roller, robot, greens, dashOver, dashChain, dual, volley, lift, geysers, switchWalls, switchBridge, hoists, pendulums, presses, pool, sea, bubbleTower, bubbles, cave, rings, lanes, drift, starGap, starTower, lock } = K;

  const Q = (list) => list.map((p) => ['Q', p[0], p[1]]);
  const rim = (top, low) => {
    const out = [];
    top.forEach(([x, n]) => { for (let i = 0; i < n; i++) out.push(['v', x + i, 9]); });
    low.forEach(([x, n]) => { for (let i = 0; i < n; i++) out.push(['^', x + i, 0]); });
    return out;
  };
  const portal = (ch) => { const s = seg(7); s.put(ch, 3, 1); return s.rows(); };
  /** In anderem Tempo, danach wieder normal. */
  const at = (ch, rows) => [portal(ch), rows, portal('2')];
  const mix = (w, shots, low) => volley(w, shots, { low });

  // Muster je Boss: [leicht, mittel, schwer]
  const LIB = {
    // Stachelbold (Welt 1): Stacheln und Geschosse im Wechsel
    5: [
      [() => mix(60, [[8, 0], [28, 2], [48, 0]], [[18, 1], [38, 2]]), () => mix(56, [[8, 0], [9, 0], [30, 0], [40, 2]], [[19, 1], [48, 1]]), () => stairs([1, 2, 3], { spikes: 2 })],
      [() => mix(66, [[8, 0], [9, 0], [28, 2], [29, 3], [48, 0], [49, 0]], [[18, 2], [38, 2], [58, 1]]), () => orbOver(4, {}), () => stairs([2, 3, 2], { spikes: 3 }), () => pillars([1, 2, 3, 2], { gap: 4 })],
      [() => at('3', mix(84, [[14, 0], [15, 0], [40, 2], [66, 0], [67, 0]], [[27, 3], [53, 3]])), () => orbChain(4, {}), () => pillars([2, 3, 4, 3], {}), () => mix(66, [[8, 0], [9, 0], [10, 0], [28, 2], [47, 0], [48, 0], [49, 0]], [[18, 3], [37, 3], [57, 3]])],
    ],
    // Wandler (Welt 2): in jeder Phase eine andere Figur
    6: [
      [() => roller('B', { w: 60, low: [[14, 6]], high: [[26, 8]], spikes: Q([[36, 0]]) }), () => flyer('F', { w: 68, floor: [[14, 2, 3]], ceil: [[26, 2, 4]], spikes: Q([[34, 2], [42, 6]]).concat(rim([[36, 2]], [[30, 2]])) }), () => robot({ w: 60, walls: [[14, 3, 1], [21, 3, 2], [28, 3, 3]], low: [[17, 4], [24, 4], [31, 5]] })],
      [() => roller('B', { w: 76, low: [[16, 6]], high: [[30, 6]], spikes: Q([[26, 4], [42, 0], [43, 0], [52, 4]]) }), () => flyer('X', { w: 78, floor: [[14, 3, 4]], ceil: [[24, 3, 4]], spikes: Q([[34, 2], [42, 6], [50, 3]]).concat(rim([[36, 2], [52, 2]], [[44, 2]])) }), () => roller('P', { w: 70, low: [[14, 10]], high: [[28, 10]], spikes: Q([[42, 0], [43, 0]]) })],
      [() => roller('B', { w: 50, speed: '3', low: [[12, 6]], high: [[20, 8]] }), () => flyer('W', { w: 54, speed: '3', floor: [[14, 3, 4], [26, 3, 3]], ceil: [[20, 3, 3], [32, 3, 4]] }), () => robot({ w: 54, speed: '3', walls: [[14, 3, 2], [22, 3, 3], [31, 3, 2]], low: [[17, 5], [25, 6], [34, 6]] }), () => roller('P', { w: 60, speed: '3', low: [[12, 10]], high: [[24, 8]], blocks: [[34, 5, 5, 1]] })],
    ],
    // Sternschlund (Welt 3): die Schwerkraft gehört ihm
    7: [
      [() => grav({ w: 60, v: [18], put: Q([[29, 9]]) }), () => greens({}), () => dual({ w: 66, both: [[20, 1]], put: Q([[32, 0], [32, 9]]) })],
      [() => grav({ w: 64, v: [18, 30, 31], put: Q([[41, 9]]) }), () => dual({ w: 78, both: [[18, 2], [44, 2]], put: Q([[30, 0], [31, 0], [30, 9], [31, 9]]) }), () => blue({ v: [6, 26] })],
      [() => dual({ w: 88, mode: 'S', walls: [[20, 3, 1], [50, 3, 1]], blocks: [[27, 4, 3, 2], [42, 4, 3, 2]], put: Q([[35, 0], [35, 9]]) }), () => dual({ w: 92, both: [[22, 1]], put: Q([[34, 0], [34, 9], [44, 0], [45, 0], [44, 9], [45, 9], [56, 4], [56, 5]]) }), () => dual({ w: 80, mode: 'B', both: [[22, 1], [36, 2]], put: Q([[50, 0], [50, 9]]) })],
    ],
    // Zeitfresser (Welt 4): er dreht am Tempo
    8: [
      [() => at('1', mix(44, [[10, 0], [28, 0]], [[19, 2], [37, 1]])), () => at('3', mix(66, [[14, 0], [40, 2], [53, 0]], [[27, 2]])), () => dashOver(8, {})],
      [() => at('3', mix(80, [[14, 0], [15, 0], [40, 2], [54, 0], [55, 0]], [[27, 2], [68, 2]])), () => dashChain([2, 3], {}), () => at('3', orbOver(5, {}))],
      [() => at('4', mix(84, [[16, 0], [50, 0], [51, 0]], [[33, 2], [68, 2]])), () => dashChain([2, 2, 2], {}), () => at('3', mix(86, [[14, 0], [15, 0], [16, 0], [42, 2], [43, 3], [56, 0], [57, 0], [58, 0]], [[28, 3], [71, 3]]))],
    ],
    // Frostkönig (Welt 5)
    1: [
      [() => volley(58, [[6, 0], [16, 2], [26, 0], [27, 0], [37, 0], [47, 2]]), () => dashOver(9, {}), () => volley(56, [[4, 0], [14, 0], [15, 0], [25, 2], [26, 3], [35, 0], [45, 0]])],
      [() => flyer('W', { w: 76, floor: [[14, 3, 3]], ceil: [[14, 3, 3]], spikes: Q([[26, 2], [26, 7], [34, 4], [42, 1], [42, 7]]).concat(rim([[34, 2], [48, 1]], [[30, 2], [52, 1]])) }), () => dashOver(10, { roof: 6 }), () => volley(56, [[4, 0], [5, 0], [15, 2], [16, 3], [25, 0], [34, 0], [35, 0], [45, 2]])],
      [() => flyer('W', { w: 76, speed: '3', floor: [[14, 3, 3]], ceil: [[14, 3, 3]], spikes: Q([[24, 2], [24, 7], [31, 5], [38, 1], [38, 8], [45, 4], [45, 5]]).concat(rim([[31, 2]], [[30, 2], [52, 1]])) }), () => volley(78, [[8, 0], [9, 0], [10, 0], [19, 2], [20, 2], [28, 0], [29, 0], [38, 2], [39, 3], [47, 0], [48, 0], [49, 0], [58, 0], [66, 2]]), () => dashChain([2, 2, 2], {})],
    ],
    // Glutkern (Welt 6)
    2: [
      [() => geysers(3, { put: Q([[23, 8]]) }), () => lift(4, { after: 2 }), () => volley(52, [[6, 0], [16, 0], [17, 0], [27, 2], [37, 0]])],
      [() => geysers(4, { high: [[26, 3]], put: Q([[32, 8]]) }), () => flyer('S', { w: 84, wind: [['A', 24, 0, 6, 10], ['V', 44, 0, 6, 10]], spikes: Q([[20, 2], [20, 7], [36, 8], [36, 4], [56, 5]]).concat(rim([[22, 2], [40, 2]], [[32, 2], [52, 2]])) }), () => lift(5, { spikes: [4], after: 2 })],
      [() => geysers(5, { high: [[26, 3]], put: Q([[41, 8]]) }), () => flyer('S', { w: 88, wind: [['A', 24, 0, 6, 10], ['V', 46, 0, 6, 10]], spikes: Q([[20, 2], [20, 7], [36, 8], [36, 4], [44, 1], [56, 6], [64, 2]]).concat(rim([[22, 2], [40, 2], [60, 2]], [[32, 2], [52, 2]])) }), () => lift(6, { len: 12, spikes: [5, 6], after: 3 })],
    ],
    // Störbild (Welt 7)
    3: [
      [() => switchWalls('ae', { step: 17 }), () => switchBridge(2, {}), () => switchWalls('ea', { step: 17 })],
      [() => switchWalls('aea', { step: 17, put: Q([[21, 0]]) }), () => switchBridge(3, {}), () => roller('B', { w: 76, low: [[16, 6]], high: [[30, 6]], spikes: Q([[26, 4], [42, 0], [43, 0], [52, 4]]) })],
      [() => switchWalls('aeea', { step: 14 }), () => switchBridge(5, { len: 4 }), () => at('3', switchWalls('eae', { step: 17 }))],
    ],
    // Taktgeber (Welt 8)
    4: [
      [() => hoists(2, { put: Q([[21, 9]]) }), () => pendulums('YyY', {}), () => presses(2, {})],
      [() => hoists(4, { put: Q([[23, 9], [30, 1]]) }), () => pendulums('YyYY', { step: 10 }), () => presses(3, { spikes: 2 })],
      [() => hoists(5, { w: 5, put: Q([[21, 9]]) }), () => at('3', pendulums('YyYY', { step: 13 })), () => presses(5, { step: 10, spikes: 2 }), () => pendulums('YyYYyY', { step: 9 })],
    ],
    // Tiefenkrake (Welt 9)
    9: [
      [() => pool(66, { low: [[14, 5]], spikes: Q([[30, 0], [31, 0], [44, 3]]) }), () => bubbles([1, 1], {}), () => bubbleTower(5, {})],
      [() => pool(84, { low: [[14, 7]], spikes: Q([[29, 0], [30, 0], [31, 0], [43, 3], [54, 0], [55, 0], [67, 3]]) }), () => bubbles([1, 2, 1], { put: Q([[24, 8]]) }), () => flyer('X', sea({ w: 92, floor: [[16, 3, 3], [38, 3, 4]], ceil: [[27, 3, 4], [50, 3, 3]], spikes: rim([[36, 2]], [[28, 2], [52, 2]]) }))],
      [() => pool(96, { low: [[14, 8], [48, 8]], spikes: Q([[32, 0], [33, 0], [34, 0], [35, 0], [66, 3], [76, 0], [77, 0], [78, 0]]) }), () => bubbles([1, 2, 1, 2], { put: Q([[24, 8], [46, 8]]) }), () => dual(sea({ w: 96, both: [[22, 2]], spikes: Q([[37, 0], [38, 0], [37, 9], [38, 9], [54, 0], [55, 0], [54, 9], [55, 9]]) }))],
    ],
    // Zampano (Welt 10)
    10: [
      [() => volley(58, [[8, 0], [18, 0], [19, 0], [29, 2], [38, 0], [47, 2]]), () => rings([['r', 0, 2], ['o', 4, 2], ['o', 4, 3]]), () => hoists(2, {})],
      [() => volley(66, [[8, 0], [9, 0], [19, 2], [20, 3], [29, 0], [38, 0], [39, 0], [48, 2], [57, 0]]), () => rings([['o', 0, 2], ['o', 3, 3], ['o', 4, 3], ['o', 4, 4]]), () => lanes([12, 11, 12], [[4, 5], [5], [4, 5]])],
      [() => cave('S', [[16, 4], [28, 7.2], [40, 2.8], [52, 7.2], [62, 4]], 2.2, { speed: '3' }), () => volley(86, [[6, 0], [15, 0], [16, 0], [25, 2], [26, 3], [35, 0], [36, 0], [45, 2], [54, 0], [55, 0], [56, 0], [66, 2], [75, 0], [76, 0]]), () => rings([['o', 0, 2], ['o', 3, 3], ['o', 4, 3], ['o', 4, 3], ['o', 3, 4], ['o', 4, 4]])],
    ],
    // Maestro (Welt 11): seine Noten kommen in gleichmässigem Takt
    11: [
      [() => volley(58, [[8, 0], [16, 0], [24, 0], [32, 0], [40, 0], [48, 0]]), () => rings([['o', 0, 2], ['r', 3, 4], ['r', 3, 4]]), () => pillars([1, 1, 1, 1], { gap: 6 })],
      [() => volley(62, [[8, 0], [15, 0], [22, 0], [23, 0], [30, 0], [37, 0], [44, 0], [45, 0], [52, 0]]), () => roller('P', { w: 66, low: [[14, 5], [30, 5]], high: [[22, 5], [38, 5]] }), () => rings([['o', 0, 2], ['o', 3, 3], ['r', 4, 4], ['r', 4, 3]])],
      [() => roller('P', { w: 84, low: [[14, 4], [26, 4], [38, 4], [50, 4]], high: [[20, 4], [32, 4], [44, 4], [56, 4]] }), () => cave('W', [[14, 4], [19, 7], [25, 3], [31, 7], [37, 3], [43, 7], [47, 4]], 2.3, {}), () => volley(82, [[8, 0], [9, 0], [16, 0], [23, 0], [24, 0], [25, 0], [33, 2], [40, 0], [41, 0], [48, 0], [55, 0], [56, 0], [57, 0], [65, 2], [72, 0]])],
    ],
    // Mondkaiser (Welt 12): er stellt die Schwerkraft ab, wirft Mondsicheln und schliesst Tore
    12: [
      [() => drift({ taps: [11, 24, 37], kinds: 'Q' }), () => volley(56, [[8, 0], [18, 2], [28, 0], [29, 0], [40, 0]]), () => starGap(1, { spikes: Q([[13, 5]]) })],
      [() => drift({ taps: [10, 18, 28, 37, 47], kinds: 'Qz' }), () => starGap(2, { spikes: Q([[18, 4]]) }), () => lock(34, [16, 3], 25, { floor: [[10, 3, 1], [15, 3, 2]] })],
      [() => drift({ taps: [9, 15, 23, 30, 39, 46, 55], kinds: 'zQ' }), () => starGap(3, { len: 14, spikes: Q([[22, 4]]) }), () => lock(42, [18, 4], 31, { floor: [[10, 2, 1], [15, 2, 2]], low: [[17, 5]] }), () => starTower(2, { top: [3], w: 8 })],
    ],
  };
  // Bühne je Boss: Farben eines Levels, Hintergrund, Boden, Teilchen
  const STAGE = {
    5: { theme: 14, bg: 4, ground: 1, part: 1 }, 6: { theme: 29, bg: 2, ground: 3, part: 3 }, 7: { theme: 39, bg: 3, ground: 2, part: 4 }, 8: { theme: 49, bg: 5, ground: 0, part: 1 },
    1: { theme: 61, bg: 7, ground: 4, part: 2 }, 2: { theme: 73, bg: 9, ground: 5, part: 5 }, 3: { theme: 85, bg: 10, ground: 6, part: 6 }, 4: { theme: 98, bg: 11, ground: 7, part: 7 }, 9: { theme: 110, bg: 12, ground: 8, part: 3 }, 10: { theme: 123, bg: 13, ground: 9, part: 8 }, 11: { theme: 136, bg: 14, ground: 10, part: 9 }, 12: { theme: 149, bg: 21, ground: 15, part: 10 },
  };
  const ORDER = [5, 6, 7, 8, 1, 2, 3, 4, 9, 10, 11, 12];
  const HP = 3;

  function flat(out) {
    if (typeof out[0] === 'string') return [out];
    const list = [];
    out.forEach((x) => { if (x && x.length) list.push.apply(list, flat(x)); });
    return list;
  }
  /** Reihenfolge der Bosse in einer Runde (ab der zweiten gemischt, nie zweimal derselbe nacheinander). */
  function orderOf(r, round, last) {
    if (!round) return ORDER.slice();
    const pool = ORDER.slice(), out = [];
    while (pool.length) out.push(pool.splice(r.int(pool.length), 1)[0]);
    if (out[0] === last) out.push(out.shift());
    return out;
  }

  /** Generator für einen Seed; next() liefert einen ganzen Boss-Kampf. */
  function create(seed) {
    const r = I.rng(seed);
    let x = 0, round = 0, queue = orderOf(r, 0, 0), n = 0, last = 0;
    function next() {
      if (!queue.length) { round++; queue = orderOf(r, round, last); }
      const kind = queue.shift(), st = STAGE[kind], rows = [], fx = [];
      last = kind;
      const add = (out) => flat(out).forEach((q) => { rows.push(q); x += Math.max.apply(null, q.map((l) => l.length)); });
      const mark = (dx, y, t, p) => fx.push({ x: x + dx, y, t, p });
      add(run('.'.repeat(n ? 8 : 20)));
      mark(0, 9, 'color', { theme: st.theme, fade: 1 });
      mark(0, 8, 'bg', { style: st.bg, ground: st.ground });
      mark(0, 7, 'particles', { kind: st.part });
      mark(0, 6, 'dark', { power: 0.4, dur: 0.8 });
      mark(1, 5, 'area', { style: 1 + r.int(5) });
      mark(1, 1, 'boss', { kind, hp: HP });
      mark(1, 3, 'shake', { power: 2, dur: 0.8 });
      add(run('.'.repeat(24)));
      mark(0, 6, 'dark', { power: 0, dur: 0.6 });
      if (round) mark(0, 2, 'pulse', { power: Math.min(3, round), dur: 10 });
      let was = -1;
      for (let k = 0; k < HP; k++) {
        const pool = LIB[kind][Math.min(2, round + (k === HP - 1 ? 1 : 0))];
        let i = r.int(pool.length);
        if (i === was) i = (i + 1) % pool.length;       // zwei gleiche Muster nacheinander wären langweilig
        was = k === HP - 2 && !round ? -1 : i;          // letzte Phase kommt in Runde 1 aus einer anderen Liste
        add(pool[i](r));
        if (k < HP - 1) mark(0, 1, 'boss', { kind, hp: HP - 1 - k });
      }
      // letzter Treffer
      add(r.pick([() => dashOver(10, {}), () => dashChain([2, 2], {}), () => orbOver(4, {})])());
      mark(-9, 1, 'boss', { kind, hp: 0 });
      mark(-9, 4, 'flash', { color: r.int(6), dur: 0.5 });
      add(run(r.pick(['......^...............', '.....^^...............', '......^^..............'])));
      n++;
      return { rows, fx, kind, round };
    }
    return { next, get length() { return x; }, get round() { return round; } };
  }

  const Rush = { create, ORDER, LIB, STAGE, HP, flat };
  if (isNode) module.exports = Rush;
  else root.NeonRush = Rush;
})(this);
