/*
 * Neon Hop – Schule: kurze Lektionen für alle Fähigkeiten und die wichtigsten Teile.
 *
 * Bei den ersten Tipps einer Lektion hält das Spiel an, zeigt den Weg, den die Figur nehmen wird, und wartet auf die
 * richtige Eingabe. Danach zeigt nur noch ein Ring, wo man tippen kann, und am Ende macht man es allein. Wer an einer
 * Stelle zweimal scheitert, bekommt dort wieder Hilfe.
 *
 * cues = alle Tipps der Lektion, mit tools/verify-school.js ausgerechnet (--write trägt sie hier ein):
 *   [Spalte, Schritte]  antippen und so viele Schritte halten
 *   [Spalte, 1] / [Spalte, 0]  drücken und halten / loslassen (Rakete und Welle)
 * stop = so viele Tipps mit Anhalten, show = so viele mit Ring. say = [[Spalte, Text]]: dort anhalten und erklären.
 */
(function (root) {
  'use strict';
  const K = typeof module !== 'undefined' && module.exports ? require('./kit.js') : root.NeonKit;
  const { run, pillars, stairs, padTower, orbOver, orbChain, flyer, roller, robot, dashOver, dual, switchWalls, hoist, hoists, pool, bubbleTower, lift, blue, greens, drift, starGap, starTower, lock } = K;
  const START = K.run('....................'), END = K.run('................................');
  const segs = (...parts) => K.segs(START, ...parts, END);
  const col = (bgTop, bgBottom, accent, ground) => ({ bgTop, bgBottom, accent, ground });
  const song = (bpm, root, scale, prog, lead) => ({ bpm, root, scale, prog, lead });
  const PENTA = [0, 2, 4, 7, 9], DUR = [0, 2, 4, 5, 7, 9, 11];

  // Schwerkraft: Feld hinauf, an der Decke über zwei Hindernisse, Portal zurück
  const CEILING = (function () {
    const g = K.seg(46);
    g.put('u', 7, 0).fill('^', 9, 0, 27, 1).put('v', 18, 9).fill('v', 28, 9, 2, 1).put('D', 36, 8);
    return g.rows();
  })();
  const LESSONS = [
    { id: 'springen', name: 'Springen', icon: 'cube', colors: col('#1b2a6b', '#3b66e0', '#8adcff', '#1a2f8a'), music: song(112, 48, PENTA, [0, 3, 4, 0], [0, 2, 4, 2, 3, 2, 1, 0]),
      stop: 2, show: 2, say: [[3, 'Dein Würfel läuft von selbst. Du musst nur springen.']],
      map: segs(run('......^............^............^^...........^............^^...........^^^......')) },
    { id: 'bloecke', name: 'Blöcke', icon: 'blocks', colors: col('#0b3a3a', '#1f9f8a', '#b8ffe0', '#0d4640'), music: song(114, 50, PENTA, [0, 4, 3, 0], [0, 1, 2, 4, 2, 1, 3, 0]),
      stop: 2, show: 3, say: [[3, 'Auf Blöcken kannst du laufen. Nur von vorne darfst du nicht dagegen laufen.']],
      map: segs(run('....'), ['..................###......', '........####......###......'], stairs([1, 2, 3], { gap: 4 }), pillars([1, 2, 1], { gap: 5 }), run('.....^^.......')) },
    { id: 'felder', name: 'Felder und Ringe', icon: 'pad', colors: col('#3b0f5c', '#a838b0', '#ffd84a', '#4a0f66'), music: song(116, 45, PENTA, [0, 5, 3, 4], [0, 2, 4, 5, 4, 2, 3, 1]),
      stop: 3, show: 3, say: [[3, 'Gelbe Felder werfen dich von selbst hoch. Hier musst du nichts tun.'], [47, 'Ringe brauchen einen Tipp: springen und in der Luft nochmals tippen, sobald du im Ring bist.']],
      map: segs(padTower({ spike: false }), orbOver(4), orbChain(2), orbChain(4)) },
    { id: 'rakete', name: 'Rakete', icon: 'ship', colors: col('#0f3b5c', '#3aa0d8', '#fff07a', '#0f3550'), music: song(120, 45, DUR, [0, 5, 3, 4], [0, 2, 4, 6, 4, 2, 5, 1]),
      stop: 4, show: 4, say: [[3, 'Gleich kommt ein Raketen-Portal. Halten = steigen, loslassen = sinken.']],
      map: segs(flyer('S', { w: 108, floor: [[18, 3, 3], [46, 3, 4], [72, 3, 3]], ceil: [[32, 3, 4], [60, 3, 3], [84, 3, 4]] })) },
    { id: 'kugel', name: 'Kugel', icon: 'ball', colors: col('#5c1030', '#d0406a', '#ffd0dc', '#6a1236'), music: song(118, 43, DUR, [0, 3, 5, 4], [0, 4, 2, 5, 3, 1, 2, 0]),
      stop: 3, show: 3, say: [[3, 'Die Kugel springt nicht. Jeder Tipp dreht die Schwerkraft um: vom Boden an die Decke und zurück.']],
      map: segs(roller('B', { w: 112, low: [[16, 6], [44, 7], [74, 6]], high: [[30, 6], [58, 8], [88, 4]] })) },
    { id: 'ufo', name: 'Ufo', icon: 'ufo', colors: col('#123a1a', '#3aa85a', '#e8ff8a', '#134020'), music: song(116, 47, PENTA, [0, 4, 5, 3], [0, 2, 3, 4, 2, 1, 4, 0]),
      stop: 3, show: 4, say: [[3, 'Das Ufo hüpft mit jedem Tipp ein Stück höher, auch in der Luft.']],
      map: segs(flyer('F', { w: 100, floor: [[18, 3, 2], [42, 3, 3], [68, 3, 3]], ceil: [[30, 3, 4], [56, 3, 3], [78, 3, 4]] })) },
    { id: 'welle', name: 'Welle', icon: 'wave', colors: col('#0a0a3a', '#3a6ad0', '#7dffea', '#0a1440'), music: song(122, 43, DUR, [0, 2, 3, 4], [0, 2, 4, 2, 3, 4, 1, 3]),
      stop: 4, show: 4, say: [[3, 'Die Welle fliegt im Zickzack. Halten = schräg hoch, loslassen = schräg hinunter.']],
      map: segs(flyer('W', { w: 104, floor: [[20, 4, 3], [48, 4, 3], [76, 4, 3]], ceil: [[34, 4, 4], [62, 4, 4]] })) },
    { id: 'roboter', name: 'Roboter', icon: 'robot', colors: col('#1a1a22', '#6a6a80', '#ffb03b', '#202028'), music: song(114, 41, DUR, [0, 3, 4, 0], [0, 2, 3, 4, 2, 0, 4, 3]),
      stop: 3, show: 3, say: [[3, 'Beim Roboter zählt, wie lange du drückst: kurz für kleine, lange für hohe Sprünge.']],
      map: segs(robot({ w: 92, walls: [[16, 3, 1], [28, 3, 3], [42, 3, 2], [68, 3, 3]], low: [[55, 4], [71, 5]] })) },
    { id: 'spinne', name: 'Spinne', icon: 'spider', colors: col('#160a2a', '#5a2a9a', '#c8ff5a', '#1c0e34'), music: song(120, 42, DUR, [0, 5, 3, 4], [0, 3, 1, 4, 2, 5, 3, 0]),
      stop: 3, show: 3, say: [[3, 'Die Spinne springt mit jedem Tipp sofort an die andere Seite, ohne zu fliegen.']],
      map: segs(roller('P', { w: 104, low: [[16, 9], [44, 10], [72, 8]], high: [[30, 8], [58, 9]] })) },
    { id: 'schaukel', name: 'Schaukel', icon: 'swing', colors: col('#2a1a00', '#c07a1a', '#fff0a0', '#342004'), music: song(118, 46, PENTA, [0, 3, 1, 4], [0, 4, 2, 3, 1, 2, 4, 0]),
      stop: 4, show: 4, say: [[3, 'Die Schaukel fliegt immer: Jeder Tipp wechselt zwischen hinauf und hinunter.']],
      map: segs(flyer('X', { w: 100, floor: [[20, 3, 3], [46, 3, 4], [72, 3, 3]], ceil: [[33, 3, 4], [59, 3, 3]] })) },
    { id: 'schwerkraft', name: 'Schwerkraft', icon: 'flip', colors: col('#062a4a', '#2a80c0', '#8affff', '#0c4068'), music: song(118, 44, DUR, [0, 4, 1, 5], [0, 4, 6, 4, 2, 4, 1, 0]),
      stop: 3, show: 3, say: [[3, 'Blau dreht die Schwerkraft um: Das Feld am Boden macht das von selbst. An der Decke springst du nach unten.'], [73, 'Der blaue Ring braucht einen Tipp in der Luft. Der grüne kann dasselbe und gibt dir noch Schwung.']],
      map: segs(CEILING, run('........'), blue({ v: [6] }).slice(0, 2), run('..........'), greens({})) },
    { id: 'sprint', name: 'Sprint und Doppel', icon: 'dash', colors: col('#4a1d0f', '#e0662a', '#ffd27a', '#5a230d'), music: song(122, 43, PENTA, [0, 5, 3, 4], [0, 2, 4, 5, 4, 2, 1, 2]),
      stop: 3, show: 3, say: [[3, 'Der orange Sprint-Ring trägt dich geradeaus, solange du hältst.'], [58, 'Hinter dem rosa Portal bist du zu zweit: eine Taste für beide, unten und oben gespiegelt.']],
      map: segs(dashOver(7), run('..............'), dual({ w: 88, both: [[22, 1], [36, 2], [50, 1]] })) },
    { id: 'schalter', name: 'Schalter und Lifte', icon: 'switch', colors: col('#0a2a26', '#1a7a70', '#ffb04a', '#0c332e'), music: song(116, 45, DUR, [0, 3, 5, 4], [0, 2, 3, 5, 4, 2, 1, 3]),
      stop: 3, show: 3, say: [[3, 'Farbige Wände sind mal fest, mal offen. Das Feld am Boden schaltet um: Lauf darüber, wenn die Wand zu ist, sonst spring darüber.'], [72, 'Lifte fahren los, sobald du darauf stehst.']],
      map: segs(switchWalls('aae'), run('.........'), hoist({ len: 9 }), run('....'), hoists(2)) },
    { id: 'wasser', name: 'Wasser und Wind', icon: 'bubble', colors: col('#04202e', '#0f7f9a', '#9dffe8', '#06303e'), music: song(112, 47, DUR, [0, 3, 4, 5], [0, 2, 4, 6, 4, 2, 3, 1]),
      stop: 3, show: 3, say: [[3, 'Im Wasser springst du höher und weiter und sinkst langsam.'], [62, 'Blasen tragen dich hinauf, bis du tippst. Und Aufwind hebt dich ganz von selbst.']],
      map: segs(pool(44, { low: [[14, 5], [28, 5]] }), bubbleTower(5, { len: 9 }), lift(5, { len: 8 })) },
    { id: 'schwerelos', name: 'Schwerelos', icon: 'zero', colors: col('#04061a', '#2a2a7a', '#bfe8ff', '#0a0e2c'), music: song(112, 45, DUR, [0, 4, 5, 3], [0, 4, 2, 6, 4, 2, 5, 4]),
      stop: 4, show: 4, say: [[3, 'In dieser Zone gibt es keine Schwerkraft. Du treibst schräg hinauf, jeder Tipp kehrt um. An Boden und Decke prallst du ab.']],
      map: segs(drift({ taps: [11, 25, 38, 51], rest: 40 }), run('........'), drift({ taps: [13, 24, 36, 48], rest: 40, kinds: '#' })) },
    { id: 'sterne', name: 'Sterne und Schlüssel', icon: 'starjump', colors: col('#10062a', '#6a2a9a', '#ffe066', '#180a38'), music: song(116, 41, PENTA, [0, 3, 5, 4], [0, 3, 4, 2, 4, 3, 1, 2]),
      stop: 4, show: 4, say: [[3, 'Ein Stern ist ein Extra-Sprung: springen und in der Luft nochmals tippen, wann du willst.'], [62, 'Tore öffnen sich nur mit dem Schlüssel davor. Hol ihn dir!']],
      map: segs(starGap(1), run('........'), starTower(1), run('......'), lock(30, [11, 2], 20, { low: [[9, 2]] }), run('......'), starGap(2)) },
    { id: 'pruefung', name: 'Abschlussprüfung', icon: 'cap', colors: col('#14102e', '#4a38a0', '#ffe066', '#1c1640'), music: song(128, 45, DUR, [0, 5, 3, 4], [0, 4, 2, 6, 4, 7, 5, 2]),
      stop: 0, show: 0, say: [[3, 'Jetzt kommt alles nochmals, ohne Hilfe. Bestehst du, gehört der Doktorhut dir.']],
      map: segs(run('....^^...........'), stairs([1, 2, 3], { spikes: 2 }), orbChain(2), flyer('S', { w: 62, floor: [[18, 3, 3]], ceil: [[32, 3, 3]] }), roller('B', { w: 58, low: [[16, 6]], high: [[30, 5]] }),
        robot({ w: 50, walls: [[14, 3, 3], [25, 3, 1]] }), flyer('W', { w: 60, floor: [[18, 4, 3]], ceil: [[32, 4, 3]] }), dashOver(6), run('.....^^^......')) },
  ];
  // CUES: von tools/verify-school.js --write
  const CUES = {
    springen: [[23.65,14],[36.7,14],[50.18,14],[62.7,14],[76.18,14],[89.65,14]],
    bloecke: [[28.77,14],[38.26,14],[51.82,14],[59.23,14],[64.3,14],[82.81,14],[88.74,14],[95.46,14],[111.19,14]],
    felder: [[49.48,14],[52.65,14],[72.02,14],[74.92,14],[78.78,14],[99.97,14],[102.87,14],[106.81,14],[110.93,14],[115.22,14]],
    rakete: [[29.03,1],[42.33,0],[56.42,1],[70.93,0],[83.02,1],[94.33,0]],
    kugel: [[28.94,14],[42.85,14],[56.85,14],[71.28,14],[86.84,14],[100.83,14]],
    ufo: [[30.07,14],[33.49,14],[53.56,14],[56.2,14],[58.58,14],[79.6,14],[82.24,14],[84.63,14]],
    welle: [[31.71,1],[45.28,0],[59.71,1],[73.27,0],[87.7,1],[101.7,0]],
    roboter: [[31.8,48],[43.63,48],[57.63,48],[73.27,48],[83.63,48],[89.57,48]],
    spinne: [[29.2,14],[46.93,14],[60.4,14],[75.44,14],[88.92,14],[104.47,14]],
    schaukel: [[30.93,14],[43.37,14],[56.33,14],[69.89,14],[82.94,14],[96.67,14]],
    schwerkraft: [[35.7,14],[46.15,14],[78.52,14],[81.68,14],[103.65,14],[170.68,14],[171.77,14]],
    sprint: [[27.21,14],[28.55,200],[82.68,14],[97.19,14],[110.67,14]],
    schalter: [[40.64,14],[90.78,14],[130.69,14],[135.24,14],[143.43,14]],
    wasser: [[31.37,14],[45.37,14],[107.72,14]],
    schwerelos: [[27.9,14],[35.57,14],[44.37,14],[54.9,14],[110.41,14],[120.68,14],[131.12,14]],
    sterne: [[29.63,14],[32.71,14],[61.96,14],[64.35,14],[100.18,14],[139.4,14],[142.39,14],[146.25,14]],
    pruefung: [[22.18,14],[37.83,14],[42.38,14],[48.83,14],[53.9,14],[77,14],[79.9,14],[83.85,14],[104.08,1],[117.91,0],[165.87,14],[179.87,14],[224.63,48],[236.2,48],[274.73,1],[288.72,0],[332.19,14],[333.53,200],[356.63,14]],
  };
  LESSONS.forEach((l) => { l.cues = CUES[l.id] || []; l.difficulty = 1; l.level = Object.assign({ look: { bg: 2, ground: 0, area: 0, particles: 0 } }, l, { id: 'draft:schule-' + l.id }); });

  /**
   * Lektion allein nach den Tipps durchspielen (E = Engine). Liefert Endzustand und je Tipp die Lage der Figur; daraus
   * werden im Spiel die Ringe gezeichnet, und tools/verify-school.js prüft damit, dass jede Lektion aufgeht.
   */
  function follow(E, l) {
    const level = E.parseLevel(l.level), s = E.createState(), at = [];
    let k = 0, held = false, off = -1, step = 0, bad = '';
    while (!s.dead && !s.won && step < 60000) {
      if (off >= 0 && step >= off) { held = false; off = -1; }
      if (k < l.cues.length && s.x >= l.cues[k][0]) {
        const hold = l.cues[k][1];
        if (hold > 1 && held) bad = 'Tipp ' + (k + 1) + ' kommt, während noch gehalten wird';
        held = hold !== 0; off = hold > 1 ? step + hold : -1;
        at.push({ x: s.x, y: s.y, size: s.size, mode: s.mode });
        k++;
      }
      if (off >= 0 && l.cues[k - 1][1] > 100 && step > off - l.cues[k - 1][1] + 14 && !(s.dash > 0)) off = step;   // Sprint-Ring zu Ende
      E.step(s, level, held && off !== step, E.C.DT);
      s.events.length = 0;
      step++;
    }
    return { s, at, k, bad, length: level.length };
  }

  if (typeof module !== 'undefined' && module.exports) { module.exports = { LESSONS, follow }; return; }

  // ====================================================================
  // Im Spiel
  // ====================================================================
  const N = root.NeonHop, E = root.Engine, A = root.GameAudio, G = N.gfx, $ = (id) => document.getElementById(id);
  const TOUCH = 'ontouchstart' in root || (root.matchMedia && root.matchMedia('(pointer: coarse)').matches);
  const TEACHER = ['#fff1c9', '#7a4fd0'];
  const done = () => LESSONS.filter((l) => N.more.school[l.id]).length;

  /** Spielregeln einer Lektion (game.mod, siehe js/game.js). */
  function lesson(l) {
    const ref = follow(E, l).at, cues = l.cues, fails = cues.map(() => 0), said = new Set();
    let k = 0, act = null, stop = null, early = -9, after = false, help = [-1, -1];
    const guided = (i) => i < cues.length && (i < l.stop || (i >= help[0] && i <= help[1]));
    const cue = (i) => ({ kind: cues[i][1] === 0 ? 'release' : cues[i][1] > 20 || cues[i][1] === 1 ? 'hold' : 'tap', steps: cues[i][1] });
    const freeze = (what) => { if (!stop || stop.id !== what.id) { stop = Object.assign({ at: N.now() }, what); stop.path = what.cue === undefined ? null : preview(what.cue); } return true; };
    /** Weg der Figur nach dem richtigen Tipp, als Punkte. */
    function preview(i) {
      const s = E.cloneState(N.game.state), level = N.game.level, c = cue(i), pts = [], next = cues[i + 1];
      for (let q = 0; q < 330 && !s.dead && !s.won; q++) {
        if (next && q > 4 && s.x >= next[0] && (c.kind !== 'tap' || !s.onGround)) break;
        if (c.kind === 'tap' && q > 30 && s.onGround) break;
        E.step(s, level, c.steps > 1 ? q < c.steps && !(c.steps > 100 && q > 14 && !(s.dash > 0)) : c.steps === 1, E.C.DT);
        if (q % 9 === 4) pts.push([s.x + s.size / 2, s.y + s.size / 2]);
      }
      return pts;
    }
    return {
      label: l.name, noBar: true, lesson: l,
      /** Worauf wartet das Spiel gerade? (null = es läuft) */
      get waiting() { return stop; },
      start(s) {
        k = 0; while (k < cues.length && cues[k][0] < s.x - 0.001) k++;
        act = null; stop = null; after = false;
        // zweimal an derselben Stelle gescheitert: bis dorthin wieder führen
        const j = fails.findIndex((n, i) => n >= 2 && i >= k);
        help = j < 0 ? [-1, -1] : [k, j];
      },
      die(s) {
        let j = -1;
        cues.forEach((c, i) => { if (c[0] < s.x + 0.5) j = i; });
        for (let i = Math.max(0, k - 1); i <= j; i++) if (i === j || cues[i][0] > s.x - 7) fails[i]++;
        stop = null;
      },
      /** Muss das Spiel gerade auf den Spieler warten? */
      wait(s, input) {
        if (s.dead || s.won) { stop = null; return false; }
        for (let i = 0; i < l.say.length; i++) {
          if (said.has(i) || s.x < l.say[i][0]) continue;
          if (stop && stop.id === 'say' + i && N.now() - stop.at > 0.3 && input.pressed()) { said.add(i); stop = null; A.sfx('click'); after = true; return false; }
          if (stop && N.now() - stop.at <= 0.3) input.clear();
          return freeze({ id: 'say' + i, say: l.say[i][1] });
        }
        if (act && !(k < cues.length && s.x >= cues[k][0])) {
          // halten bzw. loslassen: Die Zeit läuft nur, solange der Spieler das Richtige tut
          if (act.kind === 'hold' && !input.held) return freeze({ id: 'more' + act.i, text: 'Weiter halten!', press: true });
          if (act.kind === 'release' && input.held) return freeze({ id: 'less' + act.i, text: 'Loslassen!' });
        }
        if (k < cues.length && s.x >= cues[k][0]) {
          if (!guided(k)) { k++; stop = null; return false; }
          const c = cue(k);
          const ok = c.kind === 'release' ? !input.held : input.pressed() || (N.now() - early < 0.3 && (c.kind === 'tap' || input.held));
          if (!ok) return freeze({ id: 'cue' + k, cue: k, press: c.kind !== 'release', text: c.kind === 'tap' ? 'Tippen!' : c.kind === 'hold' ? 'Halten!' : 'Loslassen!' });
          act = { i: k, kind: c.kind, steps: c.steps, n: 0 };
          k++; early = -9;
        }
        stop = null;
        return false;
      },
      /** Taste vorgeben, solange geführt wird. null = der Spieler steuert selbst. */
      input(s, input) {
        if (act) {
          act.n++;
          if (act.steps > 1) {
            const over = act.n > act.steps || (act.steps > 100 && act.n > 14 && !(s.dash > 0));
            if (!over) return true;
            act = null; after = true;
          } else if (k < cues.length && guided(k)) { if (input.pressed()) early = N.now(); return act.steps === 1; }
          else { act = null; return null; }
        }
        if (k < cues.length && guided(k)) { if (input.pressed()) early = N.now(); return false; }
        // nach einem geführten Tipp erst loslassen, sonst springt man gleich nochmals
        if (after && input.held) return false;
        after = false;
        return null;
      },
      world() {
        const s = N.game.state, ctx = G.ctx, t = N.now();
        for (let i = k; i < cues.length && i < k + 3; i++) {
          if (!ref[i] || !(guided(i) || i < l.stop + l.show || fails[i] > 0)) continue;
          const x = G.wx(ref[i].x + ref[i].size / 2), y = G.wy(ref[i].y + ref[i].size / 2), near = Math.max(0, 1 - Math.max(0, ref[i].x - s.x) / 6), c = cue(i);
          if (x > G.viewW + 40) break;
          ctx.save();
          ctx.globalAlpha = 0.35 + near * 0.6;
          ctx.lineWidth = 7; ctx.strokeStyle = G.INK; ctx.beginPath(); ctx.arc(x, y, G.TS * (0.62 + (1 - near) * 0.5), 0, Math.PI * 2); ctx.stroke();
          ctx.lineWidth = 3.5; ctx.strokeStyle = c.kind === 'release' ? '#ff9ad0' : '#ffe066'; ctx.stroke();
          if (c.kind === 'hold') { ctx.fillStyle = 'rgba(255,224,102,0.25)'; ctx.fill(); }
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          if (!stop) G.outlinedText(c.kind === 'tap' ? 'Tippen' : c.kind === 'hold' ? 'Halten' : 'Loslassen', x, y - G.TS * 1.35, 15, '#fff', 4);
          ctx.restore();
        }
        if (stop && stop.path) {
          ctx.save();
          stop.path.forEach((p, i) => { const on = ((t * 14) % (stop.path.length + 6)) - i; ctx.globalAlpha = 0.9 - i / stop.path.length * 0.5; ctx.fillStyle = on > 0 && on < 4 ? '#ffe066' : '#ffffff'; ctx.strokeStyle = G.INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(G.wx(p[0]), G.wy(p[1]), 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); });
          ctx.restore();
        }
      },
      hud() {
        if (!stop) return false;
        if (stop.say) speech(stop.say, N.now() - stop.at); else prompt(stop, N.now() - stop.at);
        return false;
      },
    };
  }

  function wrap(ctx, text, max) {
    const out = [], S = window.NeonSprache;
    let line = '';
    // zuerst den ganzen Satz übersetzen, dann umbrechen; die Stücke nicht nochmals nachschlagen
    S.T(text).split(' ').forEach((w) => { const t = S.known(line ? line + ' ' + w : w); if (line && ctx.measureText(t).width > max) { out.push(line); line = S.known(w); } else line = t; });
    out.push(line);
    return out;
  }
  /** Sprechblase von Professor Hop, unten „Tippen für weiter“. */
  function speech(text, age) {
    const ctx = G.ctx, W = G.viewW, w = Math.min(620, W - 60), x = (W - w) / 2, y = 58, pop = Math.min(1, age / 0.18);
    ctx.save();
    ctx.globalAlpha = pop;
    ctx.translate(0, (1 - pop) * -14);
    ctx.font = '600 20px ' + G.FONT;
    const lines = wrap(ctx, text, w - 130), h = Math.max(92, 46 + lines.length * 25);
    ctx.fillStyle = G.INK; G.roundRect(x, y + 6, w, h, 22); ctx.fill();
    ctx.fillStyle = '#fff8ec'; ctx.strokeStyle = G.INK; ctx.lineWidth = 4; G.roundRect(x, y, w, h, 22); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.translate(x + 56, y + h / 2 + 10 + Math.sin(N.now() * 5) * 2); ctx.rotate(Math.sin(N.now() * 2.4) * 0.05); G.cubeOn(ctx, 50, TEACHER, 50); ctx.restore();
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = '600 20px ' + G.FONT; ctx.fillStyle = G.INK;
    lines.forEach((t, i) => ctx.fillText(t, x + 108, y + 26 + i * 25));
    ctx.font = '700 14px ' + G.FONT; ctx.fillStyle = '#6a5f8a';
    if (age > 0.3) { ctx.globalAlpha = 0.6 + 0.4 * Math.sin(N.now() * 6); ctx.fillText((TOUCH ? 'Tippen' : 'Leertaste oder Klick') + ' für weiter', x + 108, y + h - 17); }
    ctx.restore();
  }
  /** Grosse Aufforderung über der Figur mit Finger bzw. Taste. */
  function prompt(q, age) {
    const ctx = G.ctx, s = N.game.state, x = Math.max(190, G.wx(s.x + 0.5)), y = Math.max(150, G.wy(s.y + 0.5) - 118), k = Math.min(1, age / 0.15), press = q.press && Math.sin(N.now() * 9) > 0;
    ctx.save();
    ctx.globalAlpha = k;
    ctx.fillStyle = 'rgba(20,10,60,0.35)'; ctx.fillRect(0, 0, G.viewW, G.viewH);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    G.outlinedText(q.text, x, y, 38, '#ffe066', 8);
    const by = y + 40 + (press ? 3 : 0), label = TOUCH ? 'Finger drauf' : 'Leertaste', w = TOUCH ? 126 : 118;
    if (q.press) {
      ctx.fillStyle = G.INK; G.roundRect(x - w / 2, y + 28 + 6, w, 30, 9); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.strokeStyle = G.INK; ctx.lineWidth = 3; G.roundRect(x - w / 2, by - 12, w, 30, 9); ctx.fill(); ctx.stroke();
      ctx.font = '700 15px ' + G.FONT; ctx.fillStyle = G.INK; ctx.fillText(label, x, by + 4);
    }
    ctx.restore();
  }

  // ----- Fenster ---------------------------------------------------------
  function play(i) {
    const l = LESSONS[i];
    N.openWindow('school', false); N.openWindow('hall', false);
    N.startCustom(l.level, {
      label: 'Schule', practice: true, mod: lesson(l),
      onExit(r) {
        N.goMenu();
        if (r && r.won) {
          const first = !N.more.school[l.id];
          N.more.school[l.id] = 1;
          N.writeMore(); N.checkAch();
          open(first ? i : -1);
        } else open();
      },
    });
  }
  const me = () => G.colors[N.save.color];
  // Symbole: 60 × 60 Pixel, Mitte bei (30, 30)
  const ICONS = {
    blocks: (c) => { [[8, 36], [22, 36], [36, 36], [36, 22]].forEach((q) => { c.fillStyle = '#2a2350'; c.strokeStyle = '#4cc9f0'; c.lineWidth = 2; c.fillRect(q[0], q[1], 14, 14); c.strokeRect(q[0], q[1], 14, 14); }); av(c, 16, 22, 0, 'cube', 0.62); },
    pad: (c) => { c.fillStyle = '#ffc21f'; c.strokeStyle = G.INK; c.lineWidth = 2.5; c.beginPath(); c.ellipse(30, 52, 17, 8, 0, Math.PI, 0); c.closePath(); c.fill(); c.stroke(); ring(c, 30, 23, 15, '#ffd84a', '#fff'); },
    flip: (c) => { c.fillStyle = '#4cc9f0'; c.fillRect(4, 6, 52, 4); av(c, 30, 28, Math.PI, 'cube', 0.8); c.strokeStyle = '#2a8fd0'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(30, 57); c.lineTo(30, 49); c.moveTo(25, 53); c.lineTo(30, 48); c.lineTo(35, 53); c.stroke(); },
    dash: (c) => { ring(c, 26, 30, 18, '#ff8a3b', '#fff'); c.fillStyle = '#fff'; c.strokeStyle = G.INK; c.lineWidth = 2; c.beginPath(); c.moveTo(20, 20); c.lineTo(36, 30); c.lineTo(20, 40); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = '#ff8a3b'; c.lineWidth = 3; c.lineCap = 'round'; [[22, 0], [30, 5], [38, 0]].forEach((q) => { c.beginPath(); c.moveTo(48 + q[1], q[0]); c.lineTo(54 + q[1] / 2, q[0]); c.stroke(); }); },
    switch: (c) => { [['#4cc9f0', 9], ['#ff9b3b', 33]].forEach((q, k) => { c.fillStyle = k ? 'rgba(255,155,59,0.15)' : q[0]; c.strokeStyle = k ? q[0] : G.INK; c.lineWidth = 3; c.setLineDash(k ? [5, 4] : []); c.fillRect(q[1], 10, 17, 40); c.strokeRect(q[1], 10, 17, 40); }); c.setLineDash([]); },
    zero: (c) => { c.strokeStyle = '#5ec8ff'; c.lineWidth = 3; c.lineCap = 'round'; c.setLineDash([4, 6]); c.beginPath(); c.moveTo(5, 50); c.lineTo(24, 12); c.lineTo(46, 48); c.lineTo(56, 28); c.stroke(); c.setLineDash([]); av(c, 30, 26, 0.5, 'cube', 0.62); },
    starjump: (c) => { c.fillStyle = '#e8fdff'; c.strokeStyle = '#1a6ab0'; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 6.5 : 14; c.lineTo(42 + Math.cos(a) * q, 17 + Math.sin(a) * q); } c.closePath(); c.stroke(); c.fill(); av(c, 22, 38, -0.2, 'cube', 0.75); },
    bubble: (c) => { c.fillStyle = 'rgba(120,220,255,0.35)'; c.strokeStyle = '#2a8fd0'; c.lineWidth = 3; c.beginPath(); c.arc(30, 30, 25, 0, Math.PI * 2); c.fill(); c.stroke(); av(c, 30, 30, 0.2, 'cube', 0.72); c.strokeStyle = '#fff'; c.beginPath(); c.arc(30, 30, 18, Math.PI * 1.1, Math.PI * 1.4); c.stroke(); },
    cap: (c) => { c.save(); c.translate(30, 37); G.cubeOn(c, 32, TEACHER, 50); c.restore(); },
  };
  function ring(c, x, y, r, col, core) { c.fillStyle = col; c.strokeStyle = G.INK; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.stroke(); c.fillStyle = core; c.beginPath(); c.arc(x, y, r * 0.5, 0, Math.PI * 2); c.fill(); }
  /** Figur mit Mitte (x, y) Pixel, z = Grösse. */
  function av(c, x, y, rot, mode, z) { G.drawAvatar(x / G.TS - z / 2, (60 - y) / G.TS - z / 2, rot, mode, 1, me(), false, z, N.face); }
  function paint(cv, name) {
    G.paintOn(cv, 60, 60, (c) => { if (ICONS[name]) ICONS[name](c); else av(c, 30, name === 'robot' ? 33 : 30, name === 'ship' || name === 'wave' ? -0.35 : 0, name, 1.12); });
  }
  /** Fenster öffnen; fresh = Nummer der eben geschafften Lektion (−1 = schon früher geschafft). */
  function open(fresh) {
    const list = $('scList'), n = done(), next = LESSONS.findIndex((l) => !N.more.school[l.id]);
    list.textContent = '';
    $('scStats').textContent = fresh !== undefined ? (n === LESSONS.length ? 'Alles bestanden! Der Doktorhut liegt unter „Designs“.' : 'Geschafft! ' + n + ' von ' + LESSONS.length + ' Lektionen')
      : n ? n + ' von ' + LESSONS.length + ' Lektionen geschafft' : 'In ein paar Minuten lernst du alles, was in den Leveln vorkommt.';
    LESSONS.forEach((l, i) => {
      const b = document.createElement('button'), cv = document.createElement('canvas'), name = document.createElement('b');
      b.className = 'sc-item' + (N.more.school[l.id] ? ' done' : '') + (i === fresh ? ' fresh' : '') + (i === next ? ' next' : '');
      paint(cv, l.icon);
      name.textContent = l.name;
      b.append(cv, name);
      if (N.more.school[l.id]) { const c = document.createElement('i'); c.innerHTML = N.icon('check'); b.appendChild(c); }
      b.onclick = () => play(i);
      list.appendChild(b);
    });
    const go = next < 0 ? 0 : next;
    $('scGo').lastChild.textContent = next < 0 ? 'Nochmals von vorne' : (n ? 'Weiter: ' : 'Los: ') + LESSONS[go].name;
    $('scGo').onclick = () => play(go);
    N.openWindow('school', true);
  }
  $('scClose').onclick = () => { A.sfx('click'); N.openWindow('school', false); N.buildMenu(); };
  $('schoolHint').onclick = () => { A.sfx('click'); open(); };

  root.NeonSchool = { LESSONS, follow, open, play, done, paint };
})(this);
