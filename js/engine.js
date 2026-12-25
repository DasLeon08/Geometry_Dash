/*
 * Neon Hop – Spiel-Physik.
 * Reine Logik ohne Browser-Abhängigkeiten, damit sie auch in Node
 * (tools/verify-levels.js) laufen kann. Alle Einheiten sind in Kacheln.
 */
(function (root) {
  'use strict';

  const C = {
    SPEED: 10.4,        // Kacheln pro Sekunde
    GRAVITY: 86.9,      // Kacheln / s²
    JUMP_V: 19.6,       // Sprunggeschwindigkeit (≈ 2.2 Kacheln hoch)
    PAD_V: 28.0,        // Sprungfeld (≈ 4.5 Kacheln hoch)
    ORB_V: 18.4,        // gelber Ring
    BLUE_ORB_V: 8,      // blauer Ring (Schwerkraft-Wechsel)
    BLUE_PAD_V: 12,     // blaues Sprungfeld (Schwerkraft-Wechsel)
    BLACK_ORB_V: 24,    // schwarzer Ring: schnell nach unten
    SHIP_UP: 50,        // Rakete: Beschleunigung beim Halten
    SHIP_DOWN: 40,      // Rakete: Beschleunigung beim Loslassen
    SHIP_MAX: 9,        // Rakete: max. vertikale Geschwindigkeit
    MAX_FALL: 26,
    ROOF: 10,           // Decke der Welt (Kacheln über dem Boden)
    DT: 1 / 240,        // fester Simulationsschritt
    BUFFER: 0.1,        // Klick-Puffer für Ringe (Sekunden)
    SNAP: 0.4,          // wie weit man auf eine Kante "hochrutschen" darf
    INNER: 0.3,         // Rand der inneren Hitbox (Kollision mit Blöcken)
    HAZ: 0.12,          // Rand der Hitbox gegen Stacheln
    PINK: 0.72,         // rosa Sprungfeld / Ring: kleinerer Sprung
    MINI_SIZE: 0.5,     // Mini-Würfel: halbe Grösse
    MINI_JUMP: 0.82,    // Mini-Würfel springt etwas weniger hoch
    BALL_G: 0.85,       // Kugel: Anteil der normalen Schwerkraft
    BALL_PUSH: 4,       // Kugel: Anschub beim Umdrehen
    UFO_G: 0.55,        // Ufo: Anteil der normalen Schwerkraft
    UFO_V: 11,          // Ufo: Sprung in der Luft
    UFO_MAX: 14,        // Ufo: max. Fallgeschwindigkeit
    ROBOT_V: 12,        // Roboter: Steiggeschwindigkeit
    ROBOT_T: 0.2,       // Roboter: so lange trägt der Schub beim Halten
    SWING_G: 40,        // Schaukel: Beschleunigung Richtung Schwerkraft
    DASH_T: 1.2,        // Sprint-Ring: so lange fliegt man beim Halten höchstens geradeaus
    WIND: 130,          // Aufwind/Fallwind: Beschleunigung
    WIND_MAX: 10,       // so schnell trägt der Wind höchstens
    LIFT_H: 3,          // bewegte Blöcke und Sägen: so hoch fahren sie
    LIFT_P: 16,         // … und nach so vielen Kacheln Weg sind sie wieder am selben Ort
    WATER_G: 0.4,       // im Wasser: Anteil der Schwerkraft (man schwebt) …
    WATER_V: 0.74,      // … Anteil der Sprungkraft (≈ 3 Kacheln hoch, fast doppelt so weit) …
    WATER_MAX: 8,       // … und so schnell sinkt man höchstens
    WATER_ACC: 0.7,     // Rakete und Schaukel sind im Wasser träger
    BUB_V: 6,           // Luftblase: so schnell trägt sie …
    BUB_T: 1.3,         // … und so lange hält sie, wenn man sie nicht vorher antippt
    ZERO_V: 7.2,        // schwerelos: so schnell treibt der Würfel hinauf oder hinunter; antippen kehrt um
    STAR_MAX: 3,        // so viele Sterne (Extra-Sprünge in der Luft) kann man tragen
    STAR_V: 18.6,       // Extra-Sprung mit einem Stern
    PORTAL_DROP: 22,    // verdreht ins Würfel-Portal: so schnell geht es zurück auf den Boden
  };
  // Spielmodi; die Nummer wird im Mehrspieler verschickt
  const MODES = ['cube', 'ship', 'ball', 'ufo', 'wave', 'robot', 'spider', 'swing'];
  // Flieger gleiten an Blöcken oben und unten entlang
  const FLYERS = { ship: 1, ufo: 1, wave: 1, swing: 1 };
  // Wind wirkt auf Flieger schwächer (sie sind leichter zu steuern), die Welle spürt ihn nicht
  const WIND_K = { ship: 0.35, swing: 0.35, ufo: 0.5, wave: 0 };
  // Tempo-Portale: langsam, normal, schnell, sehr schnell
  const SPEEDS = { speed1: 0.8, speed2: 1, speed3: 1.3, speed4: 1.6 };

  const CHAR_TYPES = {
    '#': 'block',
    '^': 'spike',
    'v': 'spikeDown',
    'm': 'mini',
    '_': 'pad',
    'o': 'orb',
    'b': 'gorb',
    'c': 'coin',
    'S': 'ship',
    'C': 'cube',
    'U': 'gravUp',
    'D': 'gravDown',
    'p': 'padPink',
    'r': 'orbPink',
    '1': 'speed1',
    '2': 'speed2',
    '3': 'speed3',
    '4': 'speed4',
    'K': 'miniPortal',
    'N': 'bigPortal',
    'B': 'ball',
    'F': 'ufo',
    'W': 'wave',
    'R': 'robot',
    'P': 'spider',
    'X': 'swing',
    'g': 'orbGreen',
    'n': 'orbBlack',
    'u': 'padBlue',
    'T': 'teleIn',
    't': 'teleOut',
    'z': 'saw',
    'd': 'orbDash',
    'Z': 'twinPortal',
    'E': 'soloPortal',
    'Q': 'shot',
    'A': 'windUp',
    'V': 'windDown',
    'a': 'blockA',
    'e': 'blockB',
    'w': 'orbSwitch',
    'q': 'padSwitch',
    'M': 'liftUp',
    'L': 'liftDown',
    'Y': 'sawUp',
    'y': 'sawDown',
    'h': 'waterIn',
    'i': 'waterOut',
    'O': 'bubble',
    '0': 'zeroIn',
    '9': 'zeroOut',
    's': 'star',
    'k': 'key',
    'G': 'gate',
  };

  const HAZARDS = { spike: 1, spikeDown: 1, mini: 1, saw: 1, shot: 1, sawUp: 1, sawDown: 1 };
  // Bewegte Objekte: Startpunkt im Auf und Ab, wenn man sie erreicht (0 = unten und steigt, 0.5 = oben und sinkt,
  // 0.75 = halb oben und sinkt: die Säge saust herab, während man unter ihr durchläuft)
  const MOVERS = { liftUp: 0, liftDown: 0.5, sawUp: 0, sawDown: 0.75 };
  const PORTALS = {
    ship: 1, cube: 1, ball: 1, ufo: 1, wave: 1, robot: 1, spider: 1, swing: 1,
    gravUp: 1, gravDown: 1, speed1: 1, speed2: 1, speed3: 1, speed4: 1, miniPortal: 1, bigPortal: 1,
    twinPortal: 1, soloPortal: 1,
  };

  // Spielmodus-Portale wirken über die ganze Höhe: man kann sie nicht umfliegen
  const MODE_PORTALS = { ship: 1, cube: 1, ball: 1, ufo: 1, wave: 1, robot: 1, spider: 1, swing: 1 };
  // auch Doppel- und Einzel-Portal gelten für die ganze Spalte
  const FULL_PORTALS = Object.assign({ twinPortal: 1, soloPortal: 1 }, MODE_PORTALS);
  // so stark wird die senkrechte Geschwindigkeit beim Wechsel in den Modus gedämpft
  const MODE_DAMP = { ship: 0.4, cube: 1, ball: 0.5, ufo: 0.5, wave: 1, robot: 1, spider: 1, swing: 0.4 };
  // Modi, in denen man die Schwerkraft selbst umdreht, und Läufer, für die sie danach wieder normal ist.
  // Sonst liefe man nach dem Portal bis ins Ziel an der Decke.
  const OWN_GRAVITY = { ball: 1, swing: 1, spider: 1 };
  const RUNNERS = { cube: 1, robot: 1 };

  function hitbox(type, x, y) {
    if (FULL_PORTALS[type]) return [x + 0.1, 0, x + 0.9, C.ROOF];
    switch (type) {
      case 'block':
      case 'blockA':
      case 'blockB':
      case 'liftUp':
      case 'liftDown':
      case 'gate':
      case 'windUp':
      case 'windDown': return [x, y, x + 1, y + 1];
      case 'spike': return [x + 0.3, y, x + 0.7, y + 0.55];
      case 'spikeDown': return [x + 0.3, y + 0.45, x + 0.7, y + 1];
      case 'mini': return [x + 0.3, y, x + 0.7, y + 0.3];
      case 'sawUp':
      case 'sawDown':
      case 'saw': return [x + 0.15, y + 0.15, x + 0.85, y + 0.85];
      case 'shot': return [x + 0.2, y + 0.2, x + 0.8, y + 0.8];
      case 'pad':
      case 'padPink':
      case 'padSwitch':
      case 'padBlue': return [x + 0.05, y, x + 0.95, y + 0.3];
      case 'orb':
      case 'orbPink':
      case 'orbGreen':
      case 'orbBlack':
      case 'orbDash':
      case 'orbSwitch':
      case 'bubble':
      case 'gorb': return [x - 0.1, y - 0.1, x + 1.1, y + 1.1];
      // Wasser beginnt bzw. endet in der ganzen Spalte; bei waterIn sagt die Höhe, wie hoch es steht
      case 'zeroIn':
      case 'zeroOut':
      case 'waterIn':
      case 'waterOut': return [x + 0.1, 0, x + 0.9, C.ROOF];
      case 'star':
      case 'key':
      case 'coin': return [x + 0.1, y + 0.1, x + 0.9, y + 0.9];
      default: return [x + 0.1, y - 1, x + 0.9, y + 2]; // Portale: 3 Kacheln hoch
    }
  }

  /**
   * Tore: jedes gehört zum letzten Schlüssel davor (need = dessen Nummer + 1). Ein Tor ohne Schlüssel davor steht offen.
   * list ist nach x sortiert, before = Schlüssel aus dem Stück davor (endlose Strecken).
   */
  function markGates(list, before) {
    let need = before || 0;
    list.forEach((o) => { if (o.type === 'key') need = o.id + 1; else if (o.type === 'gate') o.need = need; });
    return need;
  }
  /**
   * Bewegte Blöcke und Sägen. Zusammenhängende Stücke derselben Art bewegen sich gemeinsam; ax = linke
   * Kante des Stücks. Die Höhe hängt nur davon ab, wie weit die Spielfigur (x) davon entfernt ist, nicht
   * von der Zeit: so ist jeder Lauf nachspielbar, auch ab einem Checkpoint oder mitten im Level.
   */
  function markMovers(list) {
    const at = new Map();
    list.forEach((o) => { if (MOVERS[o.type] !== undefined) at.set(o.type + o.x + ',' + o.y, o); });
    at.forEach((first) => {
      if (first.ax !== undefined) return;
      const group = [], open = [first];
      first.ax = first.x;
      while (open.length) {
        const o = open.pop();
        group.push(o);
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
          const n = at.get(o.type + (o.x + dx) + ',' + (o.y + dy));
          if (n && n.ax === undefined) { n.ax = 0; open.push(n); }
        });
      }
      const ax = group.reduce((m, o) => Math.min(m, o.x), Infinity);
      group.forEach((o) => { o.ax = ax; });
    });
  }
  /** Wie hoch ist das bewegte Objekt gerade über seinem Platz (0 bis LIFT_H), wenn die Figur bei x ist? */
  function rise(o, x) {
    let p = (x - o.ax) / C.LIFT_P + MOVERS[o.type];
    p -= Math.floor(p);
    const u = p < 0.5 ? 2 * p : 2 - 2 * p;
    return C.LIFT_H * u * u * (3 - 2 * u);     // unten und oben sanft umkehren
  }
  /** Trefferfläche jetzt (bewegte Objekte sind verschoben). */
  function boxAt(o, x) {
    if (o.ax === undefined) return o.hb;
    const up = rise(o, x), b = o.hb;
    return [b[0], b[1] + up, b[2], b[3] + up];
  }

  const BLOCKS = { block: 1, blockA: 1, blockB: 1, windUp: 1, windDown: 1, liftUp: 1, liftDown: 1 };
  /** Gleichartige Nachbarn von Blöcken und Windfeldern merken (für schönere Umrisse beim Zeichnen). */
  function markNeighbours(list) {
    const at = new Set();
    list.forEach((o) => { if (BLOCKS[o.type]) at.add(o.type + o.x + ',' + o.y); });
    list.forEach((o) => {
      if (!BLOCKS[o.type]) return;
      const has = (x, y) => at.has(o.type + x + ',' + y);
      o.n = { up: has(o.x, o.y + 1), down: has(o.x, o.y - 1), left: has(o.x - 1, o.y), right: has(o.x + 1, o.y) };
    });
  }

  /**
   * Level-Definition -> Spielobjekte.
   * def.map ist eine Liste von Abschnitten; jeder Abschnitt ist eine Liste
   * von Zeilen (oben -> unten, letzte Zeile = Boden). Abschnitte werden
   * horizontal aneinandergehängt.
   */
  function parseLevel(def) {
    const objects = [];
    let offset = 0;
    def.map.forEach((rows, segIndex) => {
      if (rows.length > C.ROOF) {
        throw new Error(def.id + ': Abschnitt ' + segIndex + ' hat mehr als ' + C.ROOF + ' Zeilen');
      }
      const width = Math.max.apply(null, rows.map((r) => r.length));
      rows.forEach((row, i) => {
        const y = rows.length - 1 - i;
        for (let j = 0; j < row.length; j++) {
          const ch = row[j];
          if (ch === '.' || ch === ' ') continue;
          const type = CHAR_TYPES[ch];
          if (!type) throw new Error(def.id + ': unbekanntes Zeichen "' + ch + '" in Abschnitt ' + segIndex);
          const x = offset + j;
          objects.push({ type, x, y, hb: hitbox(type, x, y) });
        }
      });
      offset += width;
    });

    objects.sort((a, b) => a.x - b.x || a.y - b.y);
    objects.forEach((o, i) => { o.id = i; });
    // Teleport: jeder Eingang führt zum nächsten Ausgang rechts davon (gleiche Spalte zählt)
    // (von rechts nach links in einem Durchgang; pro Spalte zählt der unterste Ausgang)
    for (let i = objects.length - 1, out = null; i >= 0;) {
      let from = i;
      while (from > 0 && objects[from - 1].x === objects[i].x) from--;
      for (let k = i; k >= from; k--) if (objects[k].type === 'teleOut') out = objects[k];
      if (out) for (let k = i; k >= from; k--) if (objects[k].type === 'teleIn') { objects[k].dest = out.y; objects[k].destX = out.x; }
      i = from - 1;
    }

    // Nachbarn von Blöcken merken (für schönere Umrisse beim Zeichnen)
    markNeighbours(objects);
    markMovers(objects);
    markGates(objects);

    const length = offset;
    const cols = [];
    for (let i = 0; i <= length + 4; i++) cols.push([]);
    objects.forEach((o) => {
      const a = Math.max(0, Math.floor(o.hb[0]));
      const b = Math.min(cols.length - 1, Math.floor(o.hb[2]));
      for (let c = a; c <= b; c++) cols[c].push(o);
    });

    return {
      def,
      objects,
      cols,
      length,
      coinCount: objects.filter((o) => o.type === 'coin').length,
    };
  }

  /**
   * Infinity-Modus: einen Abschnitt (10 Zeilen) hinten an ein laufendes Level hängen.
   * Objekte, Spalten, Länge und Teleport-Ziele werden ergänzt; bestehende Objekte bleiben,
   * darum ändert sich am bisherigen Lauf nichts.
   */
  function extendLevel(level, rows) {
    const offset = level.length;
    const width = Math.max.apply(null, rows.map((r) => r.length));
    const fresh = [];
    rows.forEach((row, i) => {
      const y = rows.length - 1 - i;
      for (let j = 0; j < row.length; j++) {
        const ch = row[j];
        if (ch === '.' || ch === ' ') continue;
        const type = CHAR_TYPES[ch];
        if (!type) throw new Error('unbekanntes Zeichen "' + ch + '"');
        const x = offset + j;
        fresh.push({ type, x, y, hb: hitbox(type, x, y) });
      }
    });
    fresh.sort((a, b) => a.x - b.x || a.y - b.y);
    markNeighbours(fresh);
    markMovers(fresh);
    fresh.forEach((o) => {
      o.id = level.objects.length;
      level.objects.push(o);
      if (o.type === 'teleIn') {
        const out = fresh.find((q) => q.type === 'teleOut' && q.x >= o.x);
        if (out) { o.dest = out.y; o.destX = out.x; }
      }
      if (o.type === 'coin') level.coinCount++;
    });
    level.lastKey = markGates(fresh, level.lastKey);
    level.length = offset + width;
    while (level.cols.length <= level.length + 4) level.cols.push([]);
    fresh.forEach((o) => {
      const a = Math.max(0, Math.floor(o.hb[0]));
      const b = Math.min(level.cols.length - 1, Math.floor(o.hb[2]));
      for (let c = a; c <= b; c++) level.cols[c].push(o);
    });
    return level;
  }
  /** Leeres, endloses Level (Infinity-Modus); Abschnitte kommen mit extendLevel dazu. */
  function endlessLevel(def) {
    return { def, objects: [], cols: [[], [], [], [], []], length: 0, coinCount: 0, endless: true };
  }

  function createState() {
    return {
      x: 0, y: 0, vy: 0,
      gs: 1,              // 1 = normale Schwerkraft, -1 = umgekehrt
      mode: 'cube',       // siehe MODES
      boost: 0,           // Roboter: verbleibende Schub-Zeit
      dash: 0,            // Sprint-Ring: verbleibende Zeit geradeaus
      wind: 0,            // 1 = im Aufwind, -1 = im Fallwind
      sw: 0,              // Wechsel-Blöcke: 0 = Farbe A fest, 1 = Farbe B fest
      wl: 0,              // Wasserstand (Kacheln über dem Boden), 0 = kein Wasser
      wet: false,         // Figur ist gerade im Wasser
      bub: 0,             // Luftblase: verbleibende Zeit
      zg: 0,              // schwerelos: 1 = treibt hinauf, -1 = hinunter, 0 = normale Schwerkraft
      star: 0,            // gesammelte Sterne: Extra-Sprünge in der Luft
      key: 0,             // zuletzt gefundener Schlüssel (Nummer + 1), öffnet die Tore dahinter
      ride: null,         // bewegter Block, auf dem die Figur gerade steht (sie fährt mit)
      size: 1,            // 1 = normal, 0.5 = Mini
      speed: 1,           // Tempo-Faktor (Tempo-Portale)
      onGround: true,
      prevHeld: false,
      buffer: 0,
      dead: false,
      won: false,
      twin: null,         // zweite Figur nach dem Doppel-Portal (gleicher Aufbau, isTwin)
      time: 0,
      used: new Set(),    // benutzte Ringe / Sprungfelder
      coins: new Set(),
      events: [],
    };
  }

  function cloneState(s) {
    const c = Object.assign({}, s);
    c.used = new Set(s.used);
    c.coins = new Set(s.coins);
    c.events = [];
    if (s.twin) {
      c.twin = Object.assign({}, s.twin);
      c.twin.used = new Set(s.twin.used);
      c.twin.coins = c.coins;
      c.twin.events = [];
    }
    return c;
  }

  /** Doppel-Portal: Spiegelbild der Figur mit umgekehrter Schwerkraft. */
  function makeTwin(s) {
    const t = createState();
    t.isTwin = true;
    t.x = s.x; t.y = C.ROOF - s.size - s.y; t.vy = -s.vy; t.gs = -s.gs;
    t.mode = s.mode; t.boost = s.boost; t.dash = s.dash; t.sw = s.sw; t.wl = s.wl; t.zg = -s.zg; t.star = s.star; t.key = s.key; t.size = s.size; t.speed = s.speed;
    t.onGround = s.onGround; t.prevHeld = s.prevHeld; t.buffer = 0; t.time = s.time;
    t.coins = s.coins;    // Münzen zählen gemeinsam
    return t;
  }

  function overlap(ax0, ay0, ax1, ay1, b) {
    const e = 1e-6;
    return ax0 < b[2] - e && ax1 > b[0] + e && ay0 < b[3] - e && ay1 > b[1] + e;
  }

  /** Ist das Objekt gerade ein fester Block? */
  function solid(type, s, o) { return type === 'block' || type === 'liftUp' || type === 'liftDown' || (type === 'blockA' && !s.sw) || (type === 'blockB' && !!s.sw) || (type === 'gate' && !!o && !!o.need && s.key !== o.need); }

  /**
   * Spinne: springt sofort an die nächste Fläche gegenüber (Unterseite eines
   * Blocks darüber oder die Decke; bei umgekehrter Schwerkraft nach unten).
   */
  function spiderJump(s, level, z) {
    const e = 1e-6;
    const x0 = s.x + e, x1 = s.x + z - e;
    const c0 = Math.max(0, Math.floor(s.x)), c1 = Math.min(level.cols.length - 1, Math.floor(s.x + z));
    let target = s.gs === 1 ? C.ROOF : 0;
    for (let c = c0; c <= c1; c++) {
      const col = level.cols[c];
      for (let k = 0; k < col.length; k++) {
        const b = boxAt(col[k], s.x);
        if (!solid(col[k].type, s, col[k]) || b[2] <= x0 || b[0] >= x1) continue;
        if (s.gs === 1 && b[1] >= s.y + z - e && b[1] < target) target = b[1];
        if (s.gs === -1 && b[3] <= s.y + e && b[3] > target) target = b[3];
      }
    }
    const from = s.y;
    s.y = s.gs === 1 ? target - z : target;
    s.gs = -s.gs;
    s.vy = 0;
    s.buffer = 0;
    s.onGround = true;
    s.spiderFrom = from;
    s.events.push('spider');
  }

  /** Einen festen Zeitschritt simulieren. held = Taste/Finger gedrückt. */
  function step(s, level, held, dt) {
    if (s.dead || s.won) return s;
    const w = s.twin, x0 = s.x, speed0 = s.speed;
    moveBody(s, level, held, dt);
    if (s.dead) return s;
    if (w && s.twin === w) {
      // zweite Figur: gleiche Taste, gleicher Weg nach rechts, eigene Höhe und Schwerkraft
      w.events.length = 0;
      w.x = x0; w.speed = speed0;
      const sw0 = s.sw, key0 = s.key;
      w.sw = sw0;                // Wechsel-Blöcke schalten für beide
      w.key = key0;              // Schlüssel gelten für beide
      moveBody(w, level, held, dt);
      if (w.dead) { s.dead = true; s.events.push('die'); return s; }
      // ein Tempo-Portal, das nur eine der beiden trifft, gilt für beide
      if (s.speed === speed0) s.speed = w.speed;
      if (w.sw !== sw0) s.sw = w.sw;
      if (w.key !== key0) s.key = w.key;
    }
    if (!level.endless && s.x >= level.length) {
      s.won = true;
      s.events.push('win');
    }
    return s;
  }

  /** Eine Figur einen Schritt bewegen (Taste, Schwerkraft, Blöcke, Objekte). */
  /** Kommt die Figur in der Zeit des Klick-Puffers auf festem Boden an? Dann gilt ein Tipp dem Sprung dort, nicht dem Stern. */
  function landsSoon(s, level, z) {
    const v = -s.vy * s.gs;
    if (v <= 0) return false;
    const d = v * C.BUFFER + 0.5 * C.GRAVITY * C.BUFFER * C.BUFFER;
    if (s.gs === 1 ? s.y - d <= 0 : s.y + z + d >= C.ROOF) return true;
    const x0 = s.x, x1 = s.x + z + C.SPEED * s.speed * C.BUFFER;
    const c0 = Math.max(0, Math.floor(x0)), c1 = Math.min(level.cols.length - 1, Math.floor(x1));
    for (let c = c0; c <= c1; c++) {
      const col = level.cols[c];
      for (let k = 0; k < col.length; k++) {
        if (!solid(col[k].type, s, col[k])) continue;
        const b = boxAt(col[k], s.x);
        if (b[2] <= x0 || b[0] >= x1) continue;
        if (s.gs === 1 ? b[3] <= s.y + C.SNAP && b[3] >= s.y - d : b[1] >= s.y + z - C.SNAP && b[1] <= s.y + z + d) return true;
      }
    }
    return false;
  }

  function moveBody(s, level, held, dt) {
    const pressed = held && !s.prevHeld;
    s.prevHeld = held;
    s.buffer = pressed ? C.BUFFER : Math.max(0, s.buffer - dt);
    s.time += dt;

    const z = s.size, x0 = s.x;
    s.x += C.SPEED * s.speed * dt;
    // auf einem bewegten Block mitfahren
    const ride = s.ride;
    if (ride) {
      if (s.onGround) s.y += rise(ride, s.x) - rise(ride, x0);
      s.ride = null;
    }
    const y0 = s.y, inAir = !s.onGround;

    const mini = z < 1 ? C.MINI_JUMP : 1;
    const mode = s.mode;
    const wet = s.wl > 0 && s.y + z / 2 < s.wl;
    if (wet !== s.wet) { s.wet = wet; s.events.push('splash'); }
    const wg = wet ? C.WATER_G : 1, wv = wet ? C.WATER_V : 1, wa = wet ? C.WATER_ACC : 1, fall = wet ? C.WATER_MAX : C.MAX_FALL;
    if (s.dash > 0) s.dash = held ? Math.max(0, s.dash - dt) : 0;
    if (s.bub > 0) {
      // Luftblase: trägt gleichmässig nach oben (gegen die Schwerkraft); antippen lässt sie platzen und man springt ab
      s.bub = Math.max(0, s.bub - dt);
      s.vy = s.gs * C.BUB_V;
      s.boost = 0;
      if (pressed) { s.bub = 0; s.buffer = 0; s.vy = s.gs * C.ORB_V * wv * (mode === 'ship' || mode === 'swing' ? 0.5 : 1); s.events.push('pop'); }
      else if (!s.bub) { s.vy = 0; s.events.push('pop'); }
    } else if (s.dash > 0) {
      s.vy = 0;                         // Sprint-Ring: geradeaus, solange gehalten wird
    } else if (mode === 'cube' && s.zg) {
      // schwerelos: gleichmässig schräg treiben, antippen kehrt um, an Flächen prallt man ab
      if (pressed) { s.zg = -s.zg; s.events.push('flip'); }
      s.buffer = 0;
      s.vy = s.zg * C.ZERO_V;
    } else if (mode === 'cube') {
      if (s.onGround && (held || s.buffer > 0)) {
        s.vy = s.gs * C.JUMP_V * mini * wv;
        s.onGround = false;
        s.buffer = 0;
        s.events.push('jump');
      }
      s.vy -= s.gs * C.GRAVITY * wg * dt;
      if (s.vy * s.gs < -fall) s.vy = -s.gs * fall;
    } else if (mode === 'ship') {
      const acc = held ? C.SHIP_UP : -C.SHIP_DOWN;
      s.vy += s.gs * acc * wa * dt;
      if (s.vy > C.SHIP_MAX) s.vy = C.SHIP_MAX;
      if (s.vy < -C.SHIP_MAX) s.vy = -C.SHIP_MAX;
    } else if (mode === 'ball') {
      // am Boden tippen: Schwerkraft umdrehen und zur anderen Seite rollen
      if (s.onGround && (pressed || s.buffer > 0)) {
        s.gs = -s.gs;
        s.vy = -s.gs * C.BALL_PUSH;
        s.onGround = false;
        s.buffer = 0;
        s.events.push('flip');
      }
      s.vy -= s.gs * C.GRAVITY * C.BALL_G * wg * dt;
      if (s.vy * s.gs < -fall) s.vy = -s.gs * fall;
    } else if (mode === 'ufo') {
      // jedes Tippen ein kleiner Sprung, auch in der Luft (Ringe dürfen denselben Tipp noch nutzen)
      if (pressed) { s.vy = s.gs * C.UFO_V * mini * wv; s.onGround = false; s.events.push('jump'); }
      s.vy -= s.gs * C.GRAVITY * C.UFO_G * wg * dt;
      if (s.vy * s.gs < -Math.min(fall, C.UFO_MAX)) s.vy = -s.gs * Math.min(fall, C.UFO_MAX);
    } else if (mode === 'wave') {
      // schräg hoch beim Halten, schräg runter beim Loslassen; Mini doppelt so steil
      const w = C.SPEED * s.speed * (z < 1 ? 2 : 1);
      s.vy = held ? s.gs * w : -s.gs * w;
    } else if (mode === 'robot') {
      if (s.onGround && (held || s.buffer > 0)) {
        s.boost = C.ROBOT_T;
        s.onGround = false;
        s.buffer = 0;
        s.events.push('jump');
      }
      if (s.boost > 0 && held) {
        // je länger gehalten, desto höher
        s.vy = s.gs * C.ROBOT_V * mini * wv;
        s.boost -= dt;
      } else {
        s.boost = 0;
        s.vy -= s.gs * C.GRAVITY * wg * dt;
        if (s.vy * s.gs < -fall) s.vy = -s.gs * fall;
      }
    } else if (mode === 'spider') {
      if (s.onGround && (pressed || s.buffer > 0)) {
        spiderJump(s, level, z);
      } else {
        s.vy -= s.gs * C.GRAVITY * wg * dt;
        if (s.vy * s.gs < -fall) s.vy = -s.gs * fall;
      }
    } else if (mode === 'swing') {
      if (pressed) { s.gs = -s.gs; s.events.push('flip'); }
      s.vy -= s.gs * C.SWING_G * wa * dt;
      if (s.vy > C.SHIP_MAX) s.vy = C.SHIP_MAX;
      if (s.vy < -C.SHIP_MAX) s.vy = -C.SHIP_MAX;
    }
    if (s.wind && !(s.dash > 0) && !(s.bub > 0)) {
      // Wind aus dem letzten Schritt: beschleunigt bis WIND_MAX, bremst aber nichts Schnelleres ab
      const k = WIND_K[mode] === undefined ? 1 : WIND_K[mode], v = s.vy * s.wind;
      if (k && v < C.WIND_MAX) s.vy = s.wind * Math.min(C.WIND_MAX, v + C.WIND * k * dt);
    }
    s.y += s.vy * dt;
    s.onGround = false;

    const float = mode === 'cube' && s.zg !== 0 && !(s.bub > 0) && !(s.dash > 0);
    const ship = !!FLYERS[mode] || s.bub > 0 || float;      // gleitet oben und unten (auch in einer Luftblase und schwerelos)
    const air = mode === 'ship' || mode === 'swing';   // Sprungfelder/Ringe wirken schwächer
    const c0 = Math.max(0, Math.floor(s.x) - 1);
    const c1 = Math.min(level.cols.length - 1, Math.floor(s.x) + 2);
    const seen = [];

    // Blöcke
    let push = null;     // bewegter Block, der die Figur gerade verschoben hat
    for (let c = c0; c <= c1; c++) {
      const col = level.cols[c];
      for (let k = 0; k < col.length; k++) {
        const o = col[k];
        if (!solid(o.type, s, o) || seen.indexOf(o) !== -1) continue;
        seen.push(o);
        const b = boxAt(o, s.x);
        if (!overlap(s.x, s.y, s.x + z, s.y + z, b)) continue;
        const top = b[3];
        const bottom = b[1];
        // Bewegt sich der Block, zählt das Tempo dazu: wer langsamer wegfliegt, als der Lift nachkommt, wird
        // mitgenommen statt zerquetscht. Bei festen Blöcken ist mv = 0.
        const mv = o.ax === undefined ? 0 : (rise(o, s.x) - rise(o, x0)) / dt;
        if ((s.gs === 1 || ship) && s.vy <= Math.max(0, mv) && y0 >= top - C.SNAP) {
          s.y = top;
          if (s.vy <= 0) s.vy = 0;
          if (o.ax !== undefined) push = o;
          if (s.gs === 1) { s.onGround = true; if (o.ax !== undefined) s.ride = o; }
        } else if ((s.gs === -1 || ship) && s.vy >= Math.min(0, mv) && y0 + z <= bottom + C.SNAP) {
          s.y = bottom - z;
          if (s.vy >= 0) s.vy = 0;
          if (o.ax !== undefined) push = o;
          if (s.gs === -1) { s.onGround = true; if (o.ax !== undefined) s.ride = o; }
        } else if (overlap(s.x + C.INNER * z, s.y + C.INNER * z, s.x + z - C.INNER * z, s.y + z - C.INNER * z, b)) {
          s.dead = true;
          s.events.push('die');
          return s;
        }
      }
    }

    if (s.ride && (!ride || ride.ax !== s.ride.ax)) s.events.push('lift');

    // Boden und Decke
    if (s.y < 0) {
      s.y = 0;
      if (s.vy < 0) s.vy = 0;
      if (s.gs === 1) s.onGround = true;
    }
    if (s.y > C.ROOF - z) {
      s.y = C.ROOF - z;
      if (s.vy > 0) s.vy = 0;
      if (s.gs === -1) s.onGround = true;
    }

    // schwerelos an Boden, Decke oder Block gestossen: abprallen
    if (float) {
      if (s.vy === 0) { s.zg = -s.zg; s.vy = s.zg * C.ZERO_V; s.events.push('bounce'); }
      s.onGround = false; s.ride = null;
    }

    // Blase stösst oben an: sie platzt
    if (s.bub > 0 && s.vy * s.gs <= 0) { s.bub = 0; s.events.push('pop'); }

    // Kein Platz mehr zwischen Lift und Decke, Boden oder einem festen Block: zerquetscht
    if (push && overlap(s.x + C.INNER * z, s.y + C.INNER * z, s.x + z - C.INNER * z, s.y + z - C.INNER * z, boxAt(push, s.x))) {
      s.dead = true;
      s.events.push('die');
      return s;
    }

    // Alles andere
    let wind = 0;
    const hx0 = s.x + C.HAZ * z, hy0 = s.y + C.HAZ * z, hx1 = s.x + z - C.HAZ * z, hy1 = s.y + z - C.HAZ * z;
    for (let c = c0; c <= c1; c++) {
      const col = level.cols[c];
      for (let k = 0; k < col.length; k++) {
        const o = col[k];
        const t = o.type;
        if (t === 'block' || t === 'blockA' || t === 'blockB' || t === 'liftUp' || t === 'liftDown' || t === 'gate') continue;
        if (HAZARDS[t]) {
          if (overlap(hx0, hy0, hx1, hy1, boxAt(o, s.x))) {
            s.dead = true;
            s.events.push('die');
            return s;
          }
          continue;
        }
        if (!overlap(s.x, s.y, s.x + z, s.y + z, o.hb)) continue;
        if (t === 'coin') {
          if (!s.coins.has(o.id)) { s.coins.add(o.id); s.events.push('coin'); }
        } else if (t === 'windUp' || t === 'windDown') {
          wind = t === 'windUp' ? 1 : -1;
        } else if (t === 'waterIn') {
          s.wl = o.y + 1;
        } else if (t === 'waterOut') {
          s.wl = 0;
        } else if (t === 'zeroIn') {
          if (!s.zg) { s.zg = s.gs; s.onGround = false; s.boost = 0; s.events.push('zero'); }
        } else if (t === 'zeroOut') {
          if (s.zg) { s.zg = 0; s.vy *= 0.5; s.events.push('zeroOut'); }
        } else if (t === 'star') {
          if (!s.used.has(o.id)) { s.used.add(o.id); s.star = Math.min(C.STAR_MAX, s.star + 1); s.events.push('star'); }
        } else if (t === 'key') {
          if (!s.used.has(o.id)) { s.used.add(o.id); s.key = o.id + 1; s.events.push('key'); }
        } else if (t === 'bubble') {
          if (!s.used.has(o.id)) {
            s.used.add(o.id);
            s.bub = C.BUB_T; s.vy = s.gs * C.BUB_V;
            s.buffer = 0; s.dash = 0; s.boost = 0; s.onGround = false;
            s.events.push('bubble');
          }
        } else if (t === 'padSwitch') {
          if (!s.used.has(o.id)) {
            s.used.add(o.id);
            s.sw = s.sw ? 0 : 1;
            s.events.push('switch');
          }
        } else if (t === 'padBlue') {
          if (!s.used.has(o.id)) {
            s.used.add(o.id);
            s.gs = -s.gs;
            s.vy = -s.gs * C.BLUE_PAD_V;
            s.onGround = false;
            s.dash = 0; s.bub = 0;
            s.events.push('pad');
          }
        } else if (t === 'teleIn') {
          if (!s.used.has(o.id) && o.dest !== undefined) {
            s.used.add(o.id);
            s.tpFrom = s.y;
            s.y = Math.max(0, Math.min(C.ROOF - z, o.dest + 0.5 - z / 2));
            s.events.push('teleport');
          }
        } else if (t === 'pad' || t === 'padPink') {
          if (!s.used.has(o.id)) {
            s.used.add(o.id);
            s.vy = s.gs * C.PAD_V * wv * (air ? 0.5 : 1) * (t === 'padPink' ? C.PINK : 1);
            s.onGround = false;
            s.dash = 0; s.bub = 0;
            s.events.push('pad');
          }
        } else if (t === 'orb' || t === 'orbPink' || t === 'gorb' || t === 'orbGreen' || t === 'orbBlack' || t === 'orbDash' || t === 'orbSwitch') {
          if (!s.used.has(o.id) && s.buffer > 0) {
            s.used.add(o.id);
            s.buffer = 0;
            s.onGround = false;
            s.dash = 0;
            if (t === 'orbDash') {
              s.dash = C.DASH_T;
              s.vy = 0;
              s.boost = 0;
            } else if (t === 'orbSwitch') {
              s.sw = s.sw ? 0 : 1;
              s.vy = s.gs * C.ORB_V * wv * (air ? 0.6 : 1);
              s.events.push('switch');
            } else if (t === 'orb' || t === 'orbPink') {
              s.vy = s.gs * C.ORB_V * wv * (air ? 0.6 : 1) * (t === 'orbPink' ? C.PINK : 1);
            } else if (t === 'orbGreen') {
              // abspringen wie beim gelben Ring, dann dreht die Schwerkraft: schnell zur anderen Seite
              s.vy = s.gs * C.ORB_V * (air ? 0.6 : 1);
              s.gs = -s.gs;
            } else if (t === 'orbBlack') {
              // kräftig nach unten (Richtung Schwerkraft)
              s.vy = -s.gs * C.BLACK_ORB_V;
            } else {
              s.gs = -s.gs;
              s.vy = -s.gs * C.BLUE_ORB_V;
            }
            s.events.push(t === 'orbDash' ? 'dash' : 'orb');
          }
        } else if (PORTALS[t]) {
          if (MODE_PORTALS[t]) {
            if (s.mode !== t) {
              // zwei Figuren laufen absichtlich oben und unten, dort bleibt die Schwerkraft
              const reset = s.gs === -1 && OWN_GRAVITY[s.mode] && RUNNERS[t] && !s.twin && !s.isTwin;
              s.mode = t; s.vy *= MODE_DAMP[t]; s.boost = 0; s.bub = 0; s.events.push('portal');
              if (reset) { s.gs = 1; s.vy = -C.PORTAL_DROP; s.onGround = false; }
            }
          } else if (t === 'gravUp' && s.gs === 1) {
            s.gs = -1; s.vy *= 0.5; s.onGround = false; s.events.push('portal');
          } else if (t === 'gravDown' && s.gs === -1) {
            s.gs = 1; s.vy *= 0.5; s.onGround = false; s.events.push('portal');
          } else if (SPEEDS[t] && s.speed !== SPEEDS[t]) {
            s.speed = SPEEDS[t]; s.events.push('portal');
          } else if (t === 'miniPortal' && s.size === 1) {
            s.size = C.MINI_SIZE;
            if (s.gs === -1) s.y += 1 - C.MINI_SIZE;   // an der Decke: oben bündig bleiben
            s.events.push('portal');
          } else if (t === 'bigPortal' && s.size !== 1) {
            if (s.gs === -1) s.y -= 1 - s.size;
            s.size = 1;
            s.events.push('portal');
          } else if (t === 'twinPortal' && !s.twin && !s.isTwin) {
            s.twin = makeTwin(s);
            s.events.push('twin');
          } else if (t === 'soloPortal' && s.twin) {
            s.twin = null;
            s.events.push('solo');
          }
        }
      }
    }

    // Stern: Extra-Sprung in der Luft, wenn der Tipp nichts anderem galt (Ring, Boden gleich darunter)
    if (pressed && inAir && s.star > 0 && s.buffer > 0 && !s.onGround && (mode === 'cube' || mode === 'robot') && !s.zg && !(s.bub > 0) && !(s.dash > 0) && !landsSoon(s, level, z)) {
      s.star--;
      s.buffer = 0;
      s.boost = 0;
      s.vy = s.gs * C.STAR_V * mini * wv;
      s.events.push('starjump');
    }
    s.wind = wind;
    return s;
  }

  /**
   * Einen aufgezeichneten Lauf nachspielen (Beweis, dass ein Level geschafft wurde).
   * replay = { h0: Taste am Anfang gedrückt?, t: [Schritte, vor denen die Taste wechselt] }
   * Weil die Physik ohne Zufall mit festem Zeitschritt rechnet, ergibt dieselbe
   * Eingabe überall exakt denselben Lauf.
   */
  function runReplay(def, replay, maxSteps) {
    const level = parseLevel(def);
    const s = createState();
    const t = (replay && Array.isArray(replay.t)) ? replay.t : [];
    let held = !!(replay && replay.h0);
    s.prevHeld = held;
    let ti = 0;
    const limit = maxSteps || Math.ceil((level.length / (C.SPEED * SPEEDS.speed1) + 5) / C.DT);
    for (let i = 0; i < limit; i++) {
      while (ti < t.length && t[ti] === i) { held = !held; ti++; }
      step(s, level, held, C.DT);
      s.events.length = 0;
      if (s.won) return { won: true, steps: i + 1, coins: s.coins.size };
      if (s.dead) return { won: false, dead: true, steps: i + 1, x: s.x };
    }
    return { won: false, steps: limit, x: s.x };
  }

  /**
   * Effekt-Trigger (nur Optik, keine Physik). Werden beim Laden und auf dem Server
   * mit denselben Regeln geprüft: unbekannte Arten fliegen raus, Werte werden begrenzt.
   *   color: Farben eines eingebauten Levels (theme) mit Übergang (fade, s)
   *   shake: Wackeln (power 1–3, dur s)   flash: Blitz (color 0–5, dur s)
   *   pulse: Puls im Takt (power 1–3, dur s)   zoom: Heranzoomen (zoom 1–1.3, dur s)
   *   tilt: Kamera neigen (angle −15…15 Grad, dur s)   mirror: Bild spiegeln (on 0/1, dur s)
   *   dark: Dunkel mit Licht um die Spielfigur (power 0–1, 0 = wieder hell; dur s)
   *   shock: Schockwelle (power 1–3)   chroma: Farbversatz (power, dur)
   *   glitch: Bildstörung (power, dur)   blur: Zoom-Unschärfe (power, dur)
   *   camera: Kamera hoch/runter (y −3…3 Kacheln, dur s)
   *   area: Einflug der Objekte ab hier (style 0 aus, 1 von unten, 2 von oben, 3 Zoom, 4 Drehen, 5 Einblenden)
   *   bg: Hintergrund (style 0–14) und Boden (ground 0–10)
   *   particles: Umgebung (kind 0 aus, 1 Funken, 2 Schnee, 3 Blasen, 4 Glühwürmchen, 5 Glut, 6 Daten, 7 Dampf, 8 Konfetti, 9 Noten)
   *   boss: Boss fliegt mit (kind 0 weg, 1–11 Art; hp Lebenspunkte, 0 = er zerspringt)
   */
  const FX = {
    color: { theme: [0, 150, 0, true], fade: [0, 3, 1] },
    shake: { power: [1, 3, 2, true], dur: [0.1, 2, 0.6] },
    flash: { color: [0, 5, 0, true], dur: [0.1, 1.5, 0.5] },
    pulse: { power: [1, 3, 2, true], dur: [0.5, 10, 4] },
    zoom: { zoom: [1, 1.3, 1.15], dur: [0.1, 3, 1] },
    tilt: { angle: [-15, 15, 8, true], dur: [0, 3, 1] },
    mirror: { on: [0, 1, 1, true], dur: [0, 2, 0.6] },
    dark: { power: [0, 1, 0.75], dur: [0, 3, 1] },
    shock: { power: [1, 3, 2, true] },
    chroma: { power: [1, 3, 2, true], dur: [0.1, 3, 0.6] },
    glitch: { power: [1, 3, 2, true], dur: [0.1, 3, 0.5] },
    blur: { power: [1, 3, 2, true], dur: [0.1, 3, 0.8] },
    camera: { y: [-3, 3, 1], dur: [0, 3, 1] },
    area: { style: [0, 5, 1, true] },
    bg: { style: [0, 21, 1, true], ground: [0, 15, 0, true] },
    particles: { kind: [0, 10, 1, true] },
    boss: { kind: [0, 12, 1, true], hp: [0, 9, 3, true] },
  };
  const MAX_EXTRAS = 200;
  function fxDefaults(t) {
    const out = {};
    Object.keys(FX[t]).forEach((k) => { out[k] = FX[t][k][2]; });
    return out;
  }
  /** Zahl aus fremden Daten; Objekte und Listen werden nie umgewandelt (das kann Fehler werfen). */
  function plain(v) { return typeof v === 'number' || typeof v === 'string' ? Number(v) : NaN; }
  /** Eigene Melodie eines Levels: 32 Zeichen, '.' oder 0–9, mindestens ein Ton; sonst ''. */
  function cleanTune(v) { return typeof v === 'string' && /^[.0-9]{32}$/.test(v) && /[0-9]/.test(v) ? v : ''; }
  function cleanExtras(list, maxX) {
    if (!Array.isArray(list)) return [];
    const out = [];
    const seen = new Set();
    for (const e of list.slice(0, MAX_EXTRAS)) {
      if (!e || typeof e !== 'object' || typeof e.t !== 'string' || !Object.prototype.hasOwnProperty.call(FX, e.t)) continue;
      const x = Math.floor(plain(e.x)), y = Math.floor(plain(e.y));
      if (!isFinite(x) || !isFinite(y) || x < 0 || x > (maxX || 1012) || y < 0 || y > 9) continue;
      if (seen.has(x + ',' + y)) continue;
      seen.add(x + ',' + y);
      const p = {};
      const src = e.p && typeof e.p === 'object' ? e.p : {};
      Object.keys(FX[e.t]).forEach((k) => {
        const [lo, hi, def, int] = FX[e.t][k];
        let v = plain(src[k]);
        if (!isFinite(v)) v = def;
        v = Math.max(lo, Math.min(hi, v));
        p[k] = int ? Math.round(v) : Math.round(v * 100) / 100;
      });
      out.push({ x, y, t: e.t, p });
    }
    return out.sort((a, b) => a.x - b.x || a.y - b.y);
  }

  const Engine = { C, MODES, FLYERS, MODE_PORTALS, FULL_PORTALS, solid, rise, boxAt, parseLevel, extendLevel, endlessLevel, createState, cloneState, step, runReplay, CHAR_TYPES, SPEEDS, FX, fxDefaults, cleanTune, cleanExtras, MAX_EXTRAS };
  if (typeof module !== 'undefined' && module.exports) module.exports = Engine;
  else root.Engine = Engine;
})(this);
