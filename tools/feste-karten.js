/*
 * Fest-Level (Feste im Jahr): Karten aus Bausteinen, Farben und Noten. node tools/make-feste.js rechnet einen Weg durch alle
 * besonderen Stellen (c) aus, legt die Sammelsachen auf diesen Weg und schreibt js/feste-karten.js.
 * Melodien: Volksweisen und Stücke, deren Urheber seit weit über 70 Jahren tot sind, oder eigene. Noten wie in tools/compose.js.
 * loot = Sammelsache (Zeichnung in js/feste-bild.js), look.bg 15–20 und look.ground 11–14 sind die Fest-Kulissen.
 */
'use strict';
const Kit = require('../js/kit.js');
const {
  run, pillars, stairs, padTower, orbOver, orbChain, flyer, roller, robot, greens, saws, gate, dashOver, dashChain, dual, volley, geysers, teleSafe,
  switchWalls, hoist, hoists, pendulums, pool, bubbles, cave, rings, flips, lanes, segs, fx, START, END,
} = Kit;
const col = (bgTop, bgBottom, accent, ground) => ({ bgTop, bgBottom, accent, ground });
const Q = (list) => list.map((p) => ['Q', p[0], p[1]]);

module.exports = [
  {
    // Der Schlitten fliegt über die Dächer, durch die Kamine geht es hinauf und hinunter
    id: 'advent', name: 'Bescherung', difficulty: 1, loot: 'paeckli',
    colors: col('#0a1236', '#2c4a86', '#ffe9b0', '#101a40'), look: { bg: 15, bg2: 15, ground: 4, area: 1, area2: 3, particles: 2 },
    song: { bpm: 112, by: 'James Lord Pierpont', arr: [1, 2, 2, 3], unit: 4,
      notes: 'G4 E5 D5 C5 | G4/12 G4/2 G4/2 | G4 E5 D5 C5 | A4/16 | A4 F5 E5 D5 | B4/16 | G5 G5 F5 D5 | E5/8 C5/8 |' +
        'E5 E5 E5/8 | E5 E5 E5/8 | E5 G5 C5/6 D5/2 | E5/16 | F5 F5 F5/6 F5/2 | F5 E5 E5 E5/2 E5/2 | E5 D5 D5 E5 | D5/8 G5/8 |' +
        'E5 E5 E5/8 | E5 E5 E5/8 | E5 G5 C5/6 D5/2 | E5/16 | F5 F5 F5/6 F5/2 | F5 E5 E5 E5/2 E5/2 | G5 G5 F5 D5 | C5/16',
      chords: 'C C C F F G G C  C C C C F C D G  C C C C F C G C' },
    map: segs(START, run('^...........^^............^.......'), pillars([1, 2, 1, 2], { gap: 5 }), run('.....^.........^^.......'), hoist({ put: [['c', 20, 6]] }),
      cave('S', [[14, 4], [28, 6.2], [42, 3.4], [56, 6.2], [68, 4]], 2.7, { put: [['c', 42, 3]] }), run('......^^.........^......'), stairs([1, 2, 3], { spikes: 2, put: [['c', 17, 4]] }), bubbles([1, 1]), run('.....^.........^^.......'),
      cave('X', [[14, 4], [28, 6], [42, 3.6], [54, 5.4]], 2.7), padTower(), run('.....^^.........^.......'), END),
  },
  {
    // Die letzten Sekunden des Jahres: immer schneller, im Ziel schlägt es zwölf
    id: 'silvester', name: 'Countdown', difficulty: 3, loot: 'klee', countdown: true,
    colors: col('#060418', '#3a1a6a', '#ffd84a', '#0c0626'), look: { bg: 16, bg2: 16, ground: 12, area: 3, area2: 1, particles: 4 },
    song: { bpm: 126, by: 'Volksweise aus Schottland', arr: [1, 2, 3], unit: 4,
      notes: '-/12 C5 | F5/6 F5/2 F5 A5 | G5/6 F5/2 G5 A5 | F5/6 F5/2 A5 C6 | D6/12 D6 | C6/6 A5/2 A5 F5 | G5/6 F5/2 G5 A5 | F5/6 D5/2 D5 C5 | F5/12 D6 |' +
        'C6/6 A5/2 A5 F5 | G5/6 F5/2 G5 D6 | C6/6 A5/2 A5 C6 | D6/12 D6 | C6/6 A5/2 A5 F5 | G5/6 F5/2 G5 A5 | F5/6 D5/2 D5 C5 | F5/16 | -/16',
      chords: 'F F C F Bb F C Bb F  F C F Bb F C Bb F F' },
    map: segs(START, run('^^..........^^^...........^^......'), rings([['o', 0, 2], ['o', 3, 3], ['r', 4, 3], ['o', 3, 3]], { put: [['c', 11, 6]] }), run('.....^^........^^^......'), pillars([1, 3, 2, 3], { gap: 4 }),
      cave('S', [[14, 4], [26, 7], [38, 2.8], [50, 7], [60, 4]], 2.1, { put: [['c', 38, 3]] }), run('.....^^^.......^^.......'), dashChain([2, 3], {}), fx('flash', { color: 1, dur: 0.5 }, 0, 5), gate('3'),
      run('........^^............^^^...........^^^.........'), orbChain(4), run('.........^^^............^^............'), gate('2'), cave('W', [[14, 4], [20, 7.4], [27, 2.6], [34, 7.4], [41, 2.6], [48, 5]], 2.1, { put: [['c', 34, 7]] }),
      fx('flash', { color: 1, dur: 0.5 }, 0, 5), gate('4'), run('...............^^.................^^^.................^^..............'), gate('2'), run('........^^^.............'), END),
  },
  {
    // Vier Uhr früh, die Lichter gehen aus: nur Laternen, dann geht es rund
    id: 'fasnacht', name: 'Morgestraich', difficulty: 2, loot: 'larve',
    colors: col('#140a2a', '#7a2a6a', '#8affc8', '#1c0e38'), look: { bg: 17, bg2: 17, ground: 11, area: 4, area2: 2, particles: 8 },
    // eigene Melodie: Marsch für Piccolos
    song: { bpm: 116, by: '', arr: [2, 3, 3], unit: 2, kind: 'x',
      notes: 'D5/3 E5/1 F5 A5 D6 A5 F5 A5 | G5/3 A5/1 G5 F5 E5/4 C5/4 | D5/3 E5/1 F5 A5 C6 Bb5 A5 G5 | F5/3 E5/1 D5 E5 D5/8 |' +
        'A5/3 Bb5/1 A5 F5 D5 F5 A5 D6 | C6/3 Bb5/1 A5 G5 A5/4 E5/4 | F5 F5/1 G5/1 A5 F5 G5 G5/1 A5/1 Bb5 G5 | A5 G5 F5 E5 D5/8 |' +
        'D6/3 C6/1 Bb5 A5 Bb5 D6 G5/4 | C6/3 Bb5/1 A5 G5 A5 C6 F5/4 | Bb5/3 A5/1 G5 F5 E5 G5 C5 E5 | F5 A5 G5 E5 D5/8',
      chords: 'Dm Dm C C Dm Bb Gm Dm  Dm Dm C A Dm Gm A Dm  Gm Gm F F Gm C A Dm' },
    map: segs(START, fx('dark', { power: 0.86, dur: 1.4 }, 8, 7), run('^............^^..........^.......'), orbOver(4, { put: [['c', 12, 4]] }), run('......^^.........^......'),
      fx('dark', { power: 0, dur: 0.6 }, 0, 7), fx('flash', { color: 1, dur: 0.7 }, 0, 5), volley(58, [[8, 0], [19, 0], [20, 0], [31, 2], [42, 0], [43, 0]], { put: [['c', 31, 0]] }), flips([13, 11, 13], { put: [['c', 14, 8]] }),
      run('.....^^.........^^......'), dual({ w: 80, both: [[20, 1], [31, 2], [44, 1]], walls: [[55, 3, 1]] }), fx('mirror', { on: 1, dur: 0.6 }, 2, 7), run('.....^^.........^^^.....'), roller('P', { w: 76, low: [[14, 7], [40, 7]], high: [[27, 7]], put: [['c', 32, 0]] }),
      fx('mirror', { on: 0, dur: 0.6 }, 0, 7), stairs([1, 2, 1, 2], { spikes: 3 }), run('.....^^.........^^......'), END),
  },
  {
    // Hüpfen wie ein Hase; die besten Eier liegen oben
    id: 'ostern', name: 'Eiersuche', difficulty: 1, loot: 'ei',
    colors: col('#3aa0d8', '#c8f0c0', '#2a1650', '#3a7a34'), look: { bg: 18, bg2: 18, ground: 13, area: 1, area2: 4, particles: 3 },
    song: { bpm: 118, by: 'Volksweise', arr: [1, 2, 2], unit: 4,
      notes: 'C5/6 E5/2 G5 C6 | A5 C6/2 A5/2 G5/8 | F5/6 G5/2 E5 C5 | D5/8 C5/8 | G5 G5 F5 F5 | E5 G5/2 E5/2 D5/8 | G5 G5 F5 F5 | E5 G5/2 E5/2 D5/8 | C5/6 E5/2 G5 C6 | A5 C6/2 A5/2 G5/8 | F5/6 G5/2 E5 C5 | D5/8 C5/8',
      chords: 'C C F C F C G C  G F C G G F C G  C C F C F C G C' },
    map: segs(START, run('^...........^.............^.......'), padTower({ put: [['c', 12, 5]] }), run('.....^.........^^.......'), robot({ w: 66, walls: [[14, 3, 2], [40, 3, 3]], low: [[26, 3]], put: [['c', 41, 5]] }), run('.....^^.........^.......'),
      bubbles([1, 2], { put: [['c', 13, 5]] }), pillars([1, 2, 3, 2], { gap: 5, put: [['c', 16, 4]] }), run('.....^.........^^.......'), rings([['r', 0, 2], ['o', 4, 2], ['o', 3, 3]], { put: [['c', 18, 5]] }), hoists(3), run('.....^^.........^.......'),
      cave('F', [[14, 4], [28, 6], [42, 3.6], [54, 5]], 2.7), run('......^.........^^......'), END),
  },
  {
    // Raketen, Feuer auf den Bergen und ein Sprung in den See
    id: 'erster-august', name: 'Höhenfeuer', difficulty: 2, loot: 'lampion',
    colors: col('#0a1440', '#c04a3a', '#fff0b0', '#12204c'), look: { bg: 19, bg2: 19, ground: 13, area: 2, area2: 5, particles: 5 },
    song: { bpm: 152, by: 'Gioachino Rossini', arr: [2, 3, 2, 3], unit: 2, kind: 'r',
      notes: '-/12 G4/1 G4/1 - | G4 G4/1 G4/1 G4 G4/1 G4/1 C5 D5 E5 G4/1 G4/1 | G4 G4/1 G4/1 C5 E5/1 E5/1 D5 B4 G4 G4/1 G4/1 | G4 G4/1 G4/1 G4 G4/1 G4/1 C5 D5 E5 C5/1 E5/1 | G5/6 F5/1 E5/1 D5 C5 E5 C5 |' +
        'G4 G4/1 G4/1 G4 G4/1 G4/1 C5 D5 E5 G4/1 G4/1 | G4 G4/1 G4/1 C5 E5/1 E5/1 D5 B4 G4 G4/1 G4/1 | G4 G4/1 G4/1 G4 G4/1 G4/1 C5 D5 E5 C5/1 E5/1 | G5/6 F5/1 E5/1 D5 C5 E5 C5 |' +
        'A5 A5/1 A5/1 A5 A5/1 A5/1 E5 A5 C6 A5 | G5 G5/1 G5/1 G5 G5/1 G5/1 E5 G5 C6 G5 | F5 F5/1 F5/1 F5 A5 E5 E5/1 E5/1 E5 G5 | D5 E5 F5 D5 G5/4 G4/2 G4/1 G4/1 |' +
        'G4 G4/1 G4/1 G4 G4/1 G4/1 C5 D5 E5 G4/1 G4/1 | G4 G4/1 G4/1 C5 E5/1 E5/1 D5 B4 G4 G4/1 G4/1 | G4 G4/1 G4/1 G4 G4/1 G4/1 C5 D5 E5 C5/1 E5/1 | G5/6 F5/1 E5/1 D5 C5 E5 C5',
      chords: 'C C C C C C G C C C C  C C C C G C C C C  Am Am C C F C G G  C C C C G C C C G C' },
    map: segs(START, run('^^...........^^............^......'), dashOver(7, { put: [['c', 13, 2]] }), run('.....^^.........^.......'), geysers(3, { put: [['c', 14, 6]] }), run('.....^^........^^^......'), cave('W', [[14, 4], [22, 6.8], [31, 3], [40, 6.8], [49, 4]], 2.5, { put: [['c', 31, 3]] }),
      run('......^^.........^......'), pool(70, { h: 3, low: [[20, 3], [36, 3], [52, 3]], put: [['c', 37, 2]] }), pillars([1, 2, 3, 2], { gap: 5 }), cave('S', [[14, 4], [26, 7], [40, 3], [52, 6.6], [62, 4]], 2.4), run('.....^^........^^.......'), orbChain(3), run('.....^^.........^^......'), END),
  },
  {
    // Es spukt: Fledermäuse, falsche Türen und eine Uhr, die dreizehn schlägt
    id: 'halloween', name: 'Geisterstunde', difficulty: 3, loot: 'bonbon',
    colors: col('#0c0418', '#4a1a5a', '#ff9a2b', '#140824'), look: { bg: 20, bg2: 20, ground: 14, area: 5, area2: 2, particles: 7 },
    // eigene Melodie: schleichender Walzer
    song: { bpm: 150, by: '', meter: 12, arr: [1, 2, 3], unit: 4, kind: 'b',
      notes: 'A4 C5 E5 | D#5 E5 - | A5 G#5 E5 | F5 D#5 - | A4 C5 E5 | D#5 E5 G5 | F#5 F5 D5 | E5/12 | D5 F5 A5 | G#5 A5 - | C5 E5 A5 | G5 F#5 F5 | B4 D5 F5 | E5 D#5 E5 | C5 B4 G#4 | A4/12 |' +
        'A5 E5 C6 | B5 A5 - | G#5 E5 B5 | A5 G#5 - | F5 C5 A5 | G#5 F5 D5 | E5 F5 F#5 | G5 G#5 - | A5 E5 C6 | B5 A5 E5 | F5 D5 A5 | G#5 F5 - | E5 A5 C6 | B5 G#5 E5 | A5 E5 C5 | A4/12',
      chords: 'Am E Am F Am C D E  Dm Dm Am F Bb E E Am  Am Am E E F Dm C E  Am Am Dm Bb Am E Am Am' },
    map: segs(START, fx('dark', { power: 0.55, dur: 1.5 }, 4, 7), run('^^...........^^^..........^^......'), lanes([12, 11, 12], [[5], [5, 6], [6]], { put: [['c', 12, 7]] }), run('.....^^........^^.......'), pendulums('YyYy', { put: Q([]) }),
      cave('F', [[13, 4], [23, 6.6], [33, 3], [43, 6.6], [52, 4]], 2.2, { put: [['c', 33, 3]] }), fx('dark', { power: 0.8, dur: 1 }, 0, 7), run('.....^^^.......^^.......'), greens({ put: [['c', 16, 9]] }), fx('dark', { power: 0.45, dur: 1 }, 0, 7), run('.....^^........^^^......'),
      switchWalls('aaeea', { step: 13 }), flyer('F', { w: 80, floor: [[18, 2, 2], [46, 2, 3]], ceil: [[32, 2, 3]], spikes: Q([[25, 2], [25, 7], [39, 5], [53, 2], [53, 7]]) }), run('.....^^^.......^^^......'), teleSafe(), run('.....^^........^^^......'), END),
  },
];
