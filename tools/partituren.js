/*
 * Partituren für Welt 11 „Konzertsaal“. Alle Melodien sind gemeinfrei (Volkslieder und Komponisten, die seit weit über 70 Jahren
 * tot sind), Satz und Begleitung sind eigene. Schreibweise: siehe tools/compose.js. chords = Akkorde, gleichmässig auf den Teil
 * verteilt; arr = Dichte der Begleitung (0 nur Flächen … 3 voll). Danach: node tools/make-klang.js
 */
'use strict';
const STERN = 'C4 C4 G4 G4 | A4 A4 G4/8 | F4 F4 E4 E4 | D4 D4 C4/8', STERN2 = 'G4 G4 F4 F4 | E4 E4 D4/8 | G4 G4 F4 F4 | E4 E4 D4/8';
const FREUDE = 'E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4', FREUDE_CH = 'C G C G C G C G';
const BERG = 'B3 C#4 D4 E4 F#4 D4 F#4/4 | F4 C#4 F4/4 E4 C4 E4/4 | B3 C#4 D4 E4 F#4 D4 F#4 B4 | A4 F#4 D4 F#4 A4/8';
const ELISE = 'E5 (D#5) E5 (D#5) E5 (B4) D5 (C5)';

module.exports = [
  { id: 'sternenlied', colors: ['#0a0e34', '#2a3a8a', '#ffe9a0', '#0e1446'], name: 'Sternenlied', by: 'Volksweise', difficulty: 1, bpm: 96, parts: [
    { mode: 'cube', unit: 4, notes: STERN, haz: '1', chords: 'C C F C G C G C', arr: 1 },
    { mode: 'ball', unit: 4, notes: STERN2, chords: 'C G C G C G C G', arr: 2, coin: [5] },
    { mode: 'cube', unit: 4, notes: STERN2, haz: 'u1d1', chords: 'C G C G C G C G', arr: 1, coin: [2] },
    { mode: 'ship', unit: 4, notes: STERN, range: [1.5, 6.5], chords: 'C C F C G C G C', arr: 3, coin: [9] },
  ] },
  { id: 'bruder-jakob', colors: ['#2a1206', '#a05a2a', '#ffdf8a', '#341a0a'], name: 'Bruder Jakob', by: 'Volkslied', difficulty: 1, bpm: 104, parts: [
    { mode: 'cube', unit: 4, notes: 'F4 G4 A4 F4 | F4 G4 A4 F4 | A4 Bb4 C5/8 | A4 Bb4 C5/8', haz: '1112', chords: 'F C F F C F F F', arr: 1 },
    { mode: 'robot', unit: 4, notes: 'C5/2 (D5/2) (C5/2) (Bb4/2) A4 F4 | C5/2 (D5/2) (C5/2) (Bb4/2) A4 F4 | F4 C4 F4/8 | F4 C4 F4/8', chords: 'F F F F C F C F', arr: 2, coin: [3] },
    { mode: 'ball', unit: 4, notes: 'F4 G4 A4 F4 | F4 G4 A4 F4 | A4 Bb4 C5/8 | A4 Bb4 C5/8', second: '-/32 F3 G3 A3 F3 F3 G3 A3 F3', chords: 'F C F F C F F F', arr: 2, coin: [8] },
    { mode: 'cube', unit: 4, notes: 'C5/2 (D5/2) C5/2 (Bb4/2) A4 F4 | C5/2 (D5/2) C5/2 (Bb4/2) A4 F4 | F4 C4 F4/8 | F4 C4 F4/8', second: 'F3 G3 A3 F3 F3 G3 A3 F3 A3 Bb3 C4/8 A3 Bb3 C4/8', haz: '1', chords: 'F F F F C F C F', arr: 3, coin: [1] },
  ] },
  { id: 'freude', colors: ['#3a0a14', '#b02a3a', '#ffe0b0', '#4a0e1a'], name: 'Ode an die Freude', by: 'Ludwig van Beethoven', difficulty: 2, bpm: 104, parts: [
    { mode: 'cube', unit: 4, notes: FREUDE + ' | E4/6 D4/2 D4/8', haz: '1112', chords: FREUDE_CH, arr: 1 },
    { mode: 'ball', unit: 4, notes: FREUDE + ' | D4/6 C4/2 C4/8', tube: 5, chords: FREUDE_CH, arr: 2, coin: [6] },
    { mode: 'ship', unit: 4, notes: 'D4 D4 E4 C4 | D4 E4/2 (F4/2) E4 C4 | D4 E4/2 (F4/2) E4 D4 | C4 D4 G3/8', chords: 'G C G C G E Am G', arr: 2, coin: [8] },
    { mode: 'wave', unit: 4, notes: FREUDE + ' | D4/6 C4/2 C4/8', chords: FREUDE_CH, arr: 3, coin: [3] },
  ] },
  { id: 'morgenstimmung', colors: ['#1a2a4a', '#e08a5a', '#fff0c0', '#24345a'], name: 'Morgenstimmung', by: 'Edvard Grieg', difficulty: 2, bpm: 92, meter: 12, feel: 'wiegend', parts: [
    { mode: 'ship', unit: 2, notes: 'B4 (G#4) (F#4) E4 (F#4) (G#4) | B4 (G#4) (F#4) E4 (F#4) (G#4) | B4 (G#4) B4 C#5 (G#4) C#5 | B4 (G#4) (F#4) E4/6', range: [2, 7.4], chords: 'E E A E', arr: 0, coin: [6] },
    { mode: 'cube', unit: 2, notes: 'B4 G#4 (F#4) E4 (F#4) (G#4) | B4 G#4 (F#4) E4 (F#4) (G#4) | B4 G#4 (B4) C#5 (G#4) C#5 | B4 (G#4) F#4 E4/6', haz: '1', chords: 'E E A E', arr: 1 },
    { mode: 'wave', unit: 2, notes: 'D#5 (B4) (A#4) G#4 (A#4) (B4) | D#5 (B4) (A#4) G#4 (A#4) (B4) | D#5 (B4) D#5 (E5) B4 E5 | D#5 (B4) (A#4) G#4/6', range: [2, 7.4], chords: 'G#m G#m E G#m', arr: 2, coin: [4] },
    { mode: 'swing', unit: 2, notes: 'B4 (G#4) F#4 E4 (F#4) G#4 | B4 (G#4) F#4 E4 (F#4) G#4 | B4 (G#4) B4 C#5 (G#4) C#5 | B4 (G#4) F#4 E4/6', chords: 'E E A E', arr: 3, coin: [7] },
  ] },
  { id: 'wiegenlied', colors: ['#0c1a2e', '#3a5a8a', '#d8e8ff', '#12243c'], name: 'Wiegenlied', by: 'Johannes Brahms', difficulty: 2, bpm: 92, meter: 12, parts: [
    { mode: 'swing', unit: 4, notes: '-/8 E4/2 E4/2 | G4/6 E4/2 E4/4 | G4/8 E4/2 G4/2 | C5/4 B4/6 (A4/2) | A4/4 G4/4 D4/2 E4/2 | F4/6 D4/2 D4/2 E4/2 | F4/8 D4/2 F4/2 | B4/2 (A4/2) G4/4 B4/4', chords: 'C C C G G G G G', arr: 0, coin: [9] },
    { mode: 'cube', unit: 4, notes: 'C5/8 C4/2 C4/2 | C5/8 A4/2 F4/2 | G4/8 E4/2 C4/2 | F4/4 G4/4 A4/4 | G4/8 C4/2 C4/2 | C5/8 A4/2 F4/2 | G4/8 E4/2 C4/2 | F4/4 E4/4 D4/4', haz: '112', chords: 'C F C F C F C G', arr: 1, coin: [11] },
    { mode: 'swing', unit: 4, notes: 'C4/8 E4/2 E4/2 | G4/6 E4/2 E4/4 | G4/8 E4/2 G4/2 | C5/4 B4/6 (A4/2) | A4/4 G4/4 D4/2 E4/2 | F4/6 D4/2 D4/2 E4/2 | F4/8 D4/2 F4/2 | B4/2 (A4/2) G4/4 B4/4 | C5/12', chords: 'C C C C G G G G C', arr: 2, coin: [12] },
  ] },
  { id: 'donauwalzer', colors: ['#04203a', '#2a7ab0', '#e0f6ff', '#082c4c'], name: 'Donauwalzer', by: 'Johann Strauss (Sohn)', difficulty: 2, bpm: 168, meter: 12, parts: [
    { mode: 'cube', unit: 4, notes: '-/8 D4 | D4 F#4 A4 | A4 (A5) (A5) | - (F#5) (F#5) | - - D4 | D4 F#4 A4 | A4 (A5) (A5) | - (G5) (G5) | - - C#4', haz: '1', chords: 'D D D D D D D A A', arr: 1, coin: [3] },
    { mode: 'robot', unit: 4, notes: 'C#4 (E4) B4 | B4 (B5) (B5) | - (G5) (G5) | - - C#4 | C#4 (E4) B4 | B4 (B5) (B5) | - (F#5) (F#5) | - - D4', chords: 'A A A A A A D D', arr: 2 },
    { mode: 'cube', unit: 4, notes: 'D4 F#4 A4 | D5 (D6) (D6) | - A5 A5 | - - D4 | D4 F#4 A4 | D5 (D6) (D6) | - B5 B5 | - - (E4)', haz: '12', chords: 'D D D D D D G G', arr: 2, coin: [10] },
    { mode: 'ball', unit: 4, notes: 'E4 (G4) B4 | B4/12 | G#4/4 (A4/4) - | F#5/12 | D5/8 (F#4/4) | F#4/8 E4/4 | (B4/4) A4/8 | D4/12', tube: 6, chords: 'G G A D D A A D', arr: 3, coin: [6] },
  ] },
  { id: 'fuer-elise', colors: ['#241434', '#7a4a8a', '#ffd0ea', '#2e1a42'], name: 'Für Elise', by: 'Ludwig van Beethoven', difficulty: 2, bpm: 78, meter: 12, feel: 'wiegend', parts: [
    { mode: 'spider', unit: 1, notes: '-/10 E5 (D#5) | E5 (D#5) E5 (B4) D5 (C5) | A4/2 -/1 C4 (E4) (A4) | B4/2 -/1 E4 (G#4) (B4) | C5/2 -/1 E4 E5 (D#5) | E5 (D#5) E5 (B4) D5 (C5) | A4/2 -/1 C4 (E4) (A4) | B4/2 -/1 E4 (C5) (B4) | A4/6', chords: 'Am Am Am E Am Am E Am', arr: 1, coin: [14], loose: true },
    { mode: 'cube', unit: 1, notes: '-/3 B4 (C5) (D5) | E5/3 G4 (F5) (E5) | D5/3 F4 (E5) (D5) | C5/3 E4 (D5) (C5) | B4/4 -/2 | E4/3 (E5/3) | E4/3 (E5/3) | -/6', haz: '1', chords: 'C G Am E E', arr: 2, coin: [3], loose: true },
    { mode: 'spider', unit: 1, notes: 'E5 (D#5) E5 (D#5) E5 (D#5) | E5 (D#5) E5 (B4) D5 (C5) | A4/2 -/1 C4 (E4) (A4) | B4/2 -/1 E4 (G#4) (B4) | C5/2 -/1 E4 E5 (D#5) | E5 (D#5) E5 (B4) D5 (C5) | A4/2 -/1 C4 (E4) (A4) | B4/2 -/1 E4 (C5) (B4) | A4/6 | -/6', chords: 'Am Am E Am Am E Am Am', arr: 3, coin: [18], loose: true },
  ] },
  { id: 'fruehling', colors: ['#0e3018', '#5aa04a', '#fff7a0', '#143c1e'], name: 'Frühling', by: 'Antonio Vivaldi', difficulty: 3, bpm: 126, parts: [
    { mode: 'cube', unit: 4, notes: '-/12 E4 | G#4 G#4 G#4 F#4/2 E4/2 | B4/12 B4/2 A4/2 | G#4 G#4 G#4 F#4/2 E4/2 | B4/12 B4/2 A4/2 | G#4 A4/2 B4/2 A4 G#4 | F#4/8 - E4', haz: '1221', chords: 'E E E E E B B', arr: 1, coin: [7] },
    { mode: 'ufo', unit: 4, notes: 'G#4/2 G#4/2 G#4 G#4 F#4 | B4 B4 B4 A4 | G#4/2 G#4/2 G#4 G#4 F#4 | B4 B4 B4 A4 | G#4 A4 B4 A4 | G#4 F#4 F#4/8', chords: 'E E E E E B', arr: 2, coin: [8] },
    { mode: 'spider', unit: 4, notes: 'B4 G#4/2 (B4/2) A4 F#4 | B4/2 (A4/2) G#4 F#4/8 | B4 G#4/2 (B4/2) A4 F#4 | G#4 F#4 E4/8', chords: 'E B E B E B B E', arr: 2, coin: [5] },
    { mode: 'cube', unit: 4, notes: '-/12 E4 | G#4 G#4 G#4 F#4/2 E4/2 | B4/12 B4/2 A4/2 | G#4 A4/2 B4/2 A4 G#4 | F#4 F#4 E4/8', haz: '2121', chords: 'E E E E B', arr: 3 },
  ] },
  { id: 'bergkoenig', colors: ['#0a0a0a', '#5a3a1a', '#ffb04a', '#14100a'], name: 'Halle des Bergkönigs', by: 'Edvard Grieg', difficulty: 3, bpm: 84, parts: [
    { mode: 'ball', unit: 2, speed: '1', notes: BERG, tube: 4, margin: 0.5, chords: 'Bm Bm F# C Bm Bm D D', arr: 0, coin: [12] },
    { mode: 'cube', unit: 2, speed: '2', bpm: 105, notes: BERG, haz: '1', chords: 'Bm Bm F# C Bm Bm D D', arr: 1, coin: [9] },
    { mode: 'spider', unit: 2, speed: '3', bpm: 136.5, notes: BERG.replace(/B3 C#4 D4 E4/g, 'B4 C#5 (D5) E5').replace(/F#4 D4 F#4\/4/, 'F#5 (D5) F#5/4').replace('F4 C#4 F4/4 E4 C4 E4/4', 'F5 (C#5) F5/4 E5 (C5) E5/4').replace('F#4 D4 F#4 B4', 'F#5 (D5) F#5 B5').replace('A4 F#4 D4 F#4 A4/8', 'A5 (F#5) D5 (F#5) A5/8'), chords: 'Bm Bm F# C Bm Bm D D', arr: 2, coin: [8] },
    { mode: 'wave', unit: 2, speed: '4', bpm: 168, notes: 'F#5 (E5) D5 (C#5) F#5 (D5) F#5/4 | F5 (C#5) F5/4 E5 (C5) E5/4 | F#5 (E5) D5 (C#5) F#5 (D5) F#5/4 | B5/4 B4/4 B4/8', range: [2.4, 6.6], chords: 'Bm Bm F# C Bm Bm Bm Bm', arr: 3 },
  ] },
  { id: 'galopp', colors: ['#3a0430', '#d02a7a', '#fff27a', '#4a083c'], name: 'Höllengalopp', by: 'Jacques Offenbach', difficulty: 3, bpm: 150, parts: [
    { mode: 'cube', mini: true, unit: 2, notes: 'C4/8 D4/4 F4/4 | G4/8 G4/4 (A4/2) (E4/2) | D4/8 D4/4 F4/4 | C4/4 (B4/2) (A4/2) G4/4 (E4/2) (D4/2) | C4/8 D4/4 F4/4 | G4/8 G4/4 (A4/2) (E4/2) | D4/4 (F4/2) (E4/2) D4/4 G4/4 | C4/8 -/8', haz: '1212', chords: 'C C G C C C G C', arr: 1, coin: [6] },
    { mode: 'spider', unit: 2, notes: 'C5/8 D5 (F5) E5 (D5) | G5/4 G5/4 G5 (A5) E5 (F5) | D5/4 D5/4 D5 (F5) E5 (D5) | C5 (C6) B5 (A5) G5 (F5) E5 (D5) | C5/8 D5 (F5) E5 (D5) | G5/4 G5/4 G5 (A5) E5 (F5) | D5/4 D5/4 D5 (F5) E5 (D5) | C5/8 -/8', chords: 'C C G C C C G C', arr: 2, coin: [13] },
    { mode: 'ball', unit: 2, notes: 'G4/4 (G4) (F#4) E4/4 (D4) (C4) | G4/4 (G4) (F#4) E4/4 (D4) (C4) | A4/4 (A4) (G4) F4/4 (E4) (D4) | G4/8 G4/8', tube: 5, chords: 'C C C C F Dm G G', arr: 2, coin: [3] },
    { mode: 'wave', unit: 2, notes: 'C5/8 D5 (F5) E5 (D5) | G5/4 G5/4 G5 (A5) E5 (F5) | D5/4 D5/4 D5 (F5) E5 (D5) | C5 (C6) B5 (A5) G5 (F5) E5 (D5) | C5/8 C5/8', range: [2, 7], chords: 'C C G C C', arr: 3 },
  ] },
  { id: 'tuerkischer-marsch', colors: ['#2a0a04', '#c04a1a', '#ffe28a', '#380e06'], name: 'Türkischer Marsch', by: 'Wolfgang Amadeus Mozart', difficulty: 4, bpm: 124, parts: [
    { mode: 'spider', unit: 1, notes: '-/12 B4 (A4) G#4 (A4) | C5/4 D5 (C5) B4 (C5) E5/4 F5 (E5) D#5 (E5) | B5 (A5) G#5 (A5) B5 (A5) G#5 (A5) C6/8 | A5/2 C6/2 B5/2 A5/2 (G5/2) A5/2 B5/2 A5/2 | (G5/2) A5/2 B5/2 A5/2 (G5/2) (F#5/2) E5/4', chords: 'Am Am Am Am E E E E', arr: 1, coin: [11], loose: true },
    { mode: 'cube', unit: 2, notes: '-/12 E4 F4 | G4 G4 (A4/1) (G4/1) (F4/1) (E4/1) D4/4 E4 F4 | G4 G4 (A4/1) (G4/1) (F4/1) (E4/1) D4/4 C4 D4 | E4 E4 (F4/1) (E4/1) (D4/1) (C4/1) B3/4 C4 D4 | E4 E4 (F4/1) (E4/1) (D4/1) (C4/1) B3/8', haz: '12', chords: 'C C G C G Am E Am E', arr: 2, coin: [7] },
    { mode: 'wave', unit: 1, notes: '-/4 B4 (A4) G#4 (A4) C5/4 D5 (C5) B4 (C5) | E5/4 F5 (E5) D#5 (E5) B5 (A5) G#5 (A5) B5 (A5) G#5 (A5) | C6/8 A5/4 C6/4 | A5/2 E5/2 F5/2 D5/2 C5/4 B4/4 | A4/8 -/8', range: [2.4, 6.8], chords: 'Am Am Am Am F E Am Am', arr: 2 },
    { mode: 'spider', unit: 2, notes: 'C#5 D5 E5/4 C#5 D5 E5 (D5) | C#5 B4 A4 B4 C#5 D5 B4 (E4) | C#5 D5 E5/4 C#5 D5 E5 (D5) | C#5 B4 A4 B4 A4/8', chords: 'A A A E A A E A', arr: 3, coin: [16] },
  ] },
  { id: 'toccata', colors: ['#08040c', '#3a1440', '#ff6a7a', '#100818'], name: 'Toccata', by: 'Johann Sebastian Bach', difficulty: 4, bpm: 112, boss: true, parts: [
    { mode: 'cube', unit: 1, notes: 'A5/2 (G5) (A5/5) -/8 | G5/2 (F5) (E5) (D5) (C#5) (D5/6) -/4 | A4/2 (G4) (A4/5) -/8 | E4/2 (F4) (C#4/2) (D4/7) -/4', haz: 'Q', chords: 'Dm Dm Dm Dm', arr: 0 },
    { mode: 'cube', unit: 2, notes: 'D4/4 E4/4 F4/4 G4/4 | A4/4 G4/4 F4/4 E4/4 | F4/4 A4/4 D5/4 A4/4 | G4/4 E4/4 C#4/4 A4/4 | D4/8 -/8', haz: 'Q2QQ', chords: 'Dm Dm Dm A Dm', arr: 2, coin: [5] },
    { mode: 'ship', unit: 2, notes: 'A4/4 G4/4 F4/4 E4/4 | D4/4 C#4/4 D4/4 E4/4 | F4/4 G4/4 A4/4 Bb4/4 | A4/8 A4/8', range: [2.2, 6.6], chords: 'Dm A Dm A Dm Gm A A', arr: 2, coin: [9] },
    { mode: 'spider', unit: 1, notes: 'A4 (A4) G4 (A4) F4 (A4) E4 (A4) D4 (A4) C#4 (A4) D4 (A4) E4 (A4) | F4 (A4) A4 (A4) Bb4 (A4) A4 (A4) G4 (A4) F4 (A4) E4 (A4) D4 (A4) | C#4 (A4) D4 (A4) E4 (A4) F4 (A4) G4 (A4) F4 (A4) E4 (A4) C#4 (A4) | D4/8 -/8', chords: 'Dm A Dm Dm A A Dm Dm', arr: 3, coin: [15] },
    { mode: 'wave', unit: 2, notes: 'D5/4 C5/4 Bb4/4 A4/4 | G4/4 F4/4 E4/4 A4/4 | D5/2 A4/2 F4/2 D4/2 C#4/4 A4/4 | D4/16', range: [2, 7], chords: 'Dm Gm C A Bb A Dm Dm', arr: 3 },
  ] },
  { id: 'zugabe', colors: ['#1a0838', '#6a2ac0', '#ffe066', '#240c4a'], name: 'Zugabe', by: 'alle zusammen', difficulty: 4, bpm: 126, parts: [
    { mode: 'cube', unit: 4, notes: 'E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | E4/6 D4/2 D4/8', haz: '1212', chords: FREUDE_CH, arr: 2, coin: [7] },
    { mode: 'spider', unit: 2, notes: 'C5/8 D5 (F5) E5 (D5) | G5/4 G5/4 G5 (A5) E5 (F5) | D5/4 D5/4 D5 (F5) E5 (D5) | C5 (C6) B5 (A5) G5 (F5) E5 (D5) | C5/8 -/8', chords: 'C C G C C', arr: 3 },
    { mode: 'ufo', unit: 4, notes: 'C4/2 C4/2 C4 G4 G4 | A4 A4 G4 (G4) | F4 F4 E4 E4 | D4 D4 C4/8', chords: 'C C F C G C G C', arr: 2, coin: [6] },
    { mode: 'ball', unit: 2, notes: 'B3/4 D4/4 F#4/4 F#4/4 | F4/4 F4/4 E4/4 E4/4 | B3/4 D4/4 F#4/4 B4/4 | A4/4 D4/4 A4/8', tube: 5, chords: 'Bm Bm F# C Bm Bm D D', arr: 2 },
    { mode: 'wave', unit: 1, notes: 'B4 (A4) G#4 (A4) C5/4 D5 (C5) B4 (C5) E5/4 | F5 (E5) D#5 (E5) B5 (A5) G#5 (A5) B5 (A5) G#5 (A5) C6/4 | A5/8 A4/8', range: [2.4, 6.8], chords: 'Am Am E Am Am Am', arr: 2 },
    { mode: 'ship', unit: 4, notes: 'F4 G4 A4 F4 | F4 G4 A4 F4 | A4 Bb4 C5/8 | A4 Bb4 C5/8', second: '-/32 F3 G3 A3 F3 F3 G3 A3 F3', range: [1.8, 7], chords: 'F C F F C F F F', arr: 2, coin: [9] },
    { mode: 'cube', unit: 4, notes: 'G4 G4 E4 G4 | A4/2 B4/2 C5 G4/8 | E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4/6 C4/2 C4/8', haz: '1221', chords: 'C C F C C G C G C G C C', arr: 3 },
  ] },
];
