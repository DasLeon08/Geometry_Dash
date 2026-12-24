/*
 * Neon Hop – Bausteine für Level-Abschnitte.
 * Wird von js/levels.js (eingebaute Level) und js/infinite.js (Infinity-Modus) benutzt
 * und läuft auch in Node (tools/verify-levels.js, Server).
 * Ein Abschnitt ist eine Liste von 10 Textzeilen (oben -> unten), Zeichen wie in js/levels.js.
 */
(function (root) {
  'use strict';

  // Hilfsfunktion für Abschnitte, die man leichter per Code baut
  // (z.B. lange Raketen-Tunnel). Koordinaten: x nach rechts, y nach oben.
  function seg(width) {
    const g = [];
    for (let i = 0; i < 10; i++) g.push(new Array(width).fill('.'));
    const api = {
      put(ch, x, y) { g[9 - y][x] = ch; return api; },
      fill(ch, x, y, w, h) {
        for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) api.put(ch, x + i, y + j);
        return api;
      },
      floor(x, w, h) { return api.fill('#', x, 0, w, h); },
      ceil(x, w, h) { return api.fill('#', x, 10 - h, w, h); },
      rows() { return g.map((r) => r.join('')); },
    };
    return api;
  }

  // ====================================================================
  // Bausteine für weitere Level. Jeder Baustein beginnt und endet am Boden
  // im Würfel-Modus mit normaler Schwerkraft. Mit o.put = [[zeichen, x, y]]
  // lassen sich Extras (z.B. Münzen) einfügen.
  // ====================================================================
  function finish(s, o) {
    (o.put || []).forEach((p) => s.put(p[0], p[1], p[2]));
    return s.rows();
  }
  /** Eine Bodenzeile als Text, z.B. '....^...^^...'. */
  function run(str) { return [str]; }
  /** Einzelne Säulen mit Höhen hs. */
  function pillars(hs, o = {}) {
    const gap = o.gap || 4, w = o.w || 1, lead = 4;
    const s = seg(lead + hs.length * (w + gap) + 4);
    let x = lead;
    hs.forEach((h) => { if (h > 0) s.floor(x, w, h); x += w + gap; });
    return finish(s, o);
  }
  /** Treppe aus Blöcken, danach o.spikes Stacheln. */
  function stairs(hs, o = {}) {
    const w = o.w || 3, gap = o.gap || 3, n = o.spikes || 0;
    const s = seg(4 + hs.length * (w + gap) + n + 6);
    let x = 4;
    hs.forEach((h) => { s.floor(x, w, h); x += w + gap; });
    s.fill('^', x - gap + 1, 0, n, 1);
    return finish(s, o);
  }
  /** Sprungfeld vor einem Turm (Höhe o.h), Münze optional oben drauf. */
  function padTower(o = {}) {
    const h = o.h || 3;
    const s = seg(24);
    s.put('_', 8, 0).floor(11, 4, h);
    if (o.spike !== false) s.put('^', 20, 0);
    if (o.coin) s.put('c', 13, h + 2);
    return finish(s, o);
  }
  /** n Stacheln mit einem gelben Ring darüber. */
  function orbOver(n, o = {}) {
    const s = seg(n + 14);
    s.fill('^', 7, 0, n, 1).put('o', 6 + n, 2);
    return finish(s, o);
  }
  /** k gelbe Ringe über einem langen Stachelfeld. */
  function orbChain(k, o = {}) {
    const end = 14 + 4 * (k - 1) + 2;
    const s = seg(end + 8);
    s.fill('^', 12, 0, end - 11, 1);
    for (let i = 0; i < k; i++) s.put('o', 14 + 4 * i, 2);
    if (o.coin) s.put('c', 16 + 4 * (k - 2), 4);
    return finish(s, o);
  }
  /** Plattformen: [x, Länge, Höhe, [Stacheln oben drauf (x)]]. */
  function plats(list, o = {}) {
    let width = 0;
    list.forEach((p) => { width = Math.max(width, p[0] + p[1] + 6); });
    const s = seg(width);
    list.forEach((p) => {
      s.floor(p[0], p[1], p[2]);
      (p[3] || []).forEach((x) => s.put('^', x, p[2]));
    });
    return finish(s, o);
  }
  /** Raketen-Tunnel. Am Ende senkt sich die Decke, damit man sicher ins Würfel-Portal fliegt. */
  function ship(o) {
    const s = seg(o.w);
    s.put('S', 4, 1);
    (o.floor || []).forEach((f) => s.floor(f[0], f[1], f[2]));
    (o.ceil || []).forEach((c) => s.ceil(c[0], c[1], c[2]));
    (o.spikes || []).forEach((p) => s.put(p[0], p[1], p[2]));
    s.ceil(o.w - 12, 12, 6);
    s.put('C', o.w - 6, 1);
    return finish(s, o);
  }
  /** Schwerkraft-Abschnitt: an der Decke laufen, Stacheln am Boden. */
  function grav(o) {
    const w = o.w;
    const s = seg(w);
    s.put('U', 4, 1).fill('^', 6, 0, w - 22, 1);
    (o.v || []).forEach((x) => s.put('v', x, 9));
    (o.ceil || []).forEach((c) => {
      s.ceil(c[0], c[1], c[2]);
      if (c[3] !== undefined) s.put('v', c[3], 9 - c[2]);
    });
    s.put('D', w - 14, 8);
    return finish(s, o);
  }
  /** Zwei blaue Ringe: hoch an die Decke und wieder runter. */
  function blue(o = {}) {
    const a = seg(26);
    a.fill('^', 6, 0, 20, 1).put('b', 9, 2);
    const b = seg(40);
    b.fill('^', 0, 0, 17, 1);
    (o.v || [6]).forEach((x) => b.put('v', x, 9));
    b.put('b', 14, 6);
    if (o.coin) b.put('c', 10, 8);
    const c = seg(33);
    c.fill('v', 0, 9, 33, 1).floor(11, 3, 2).floor(23, 3, 2);
    c.put('^', 7, 0).put('^', 18, 0).put('^', 28, 0).put('^', 29, 0);
    return [a.rows(), b.rows(), c.rows()];
  }
  // ====================================================================
  // Bausteine für Welt 2 (neue Modi). Auch sie beginnen und enden am Boden
  // im Würfel-Modus mit normaler Schwerkraft.
  // ====================================================================
  /**
   * Flieger-Tunnel für Rakete (S), Ufo (F), Welle (W) oder Schaukel (X).
   * Am Ende wird der Gang 3 Kacheln niedrig; dort stehen Schwerkraft-, Tempo-
   * und Würfel-Portal, die den ganzen Gang abdecken (man landet sicher am Boden).
   */
  function flyer(ch, o) {
    const s = seg(o.w);
    s.put(ch, 4, 1);
    if (o.speed) s.put(o.speed, 6, 1);
    (o.floor || []).forEach((f) => s.floor(f[0], f[1], f[2]));
    (o.ceil || []).forEach((c) => s.ceil(c[0], c[1], c[2]));
    (o.wind || []).forEach((b) => s.fill(b[0], b[1], b[2], b[3], b[4]));       // ['A' oder 'V', x, y, Breite, Höhe]
    (o.switches || []).forEach((b) => s.fill(b[0], b[1], b[2], b[3], b[4]));   // ['a' oder 'e', x, y, Breite, Höhe]
    (o.blocks || []).forEach((b) => s.fill('#', b[0], b[1], b[2], b[3]));
    (o.movers || []).forEach((b) => s.fill(b[0], b[1], b[2], b[3], b[4]));     // ['M' oder 'L', x, y, Breite, Höhe]
    (o.spikes || []).forEach((p) => s.put(p[0], p[1], p[2]));
    s.ceil(o.w - 12, 12, 7);
    s.put('D', o.w - 10, 1);
    if (o.speed) s.put('2', o.w - 8, 1);
    s.put('C', o.w - 6, 1);
    return finish(s, o);
  }
  /**
   * Kugel (B) oder Spinne (P): rollt/läuft am Boden oder an der Decke.
   * low = Stachelreihen am Boden [x, n], high = an der Decke [x, n].
   * Die letzten 14 Kacheln hängen Stacheln an der Decke: man muss unten ankommen.
   */
  function roller(ch, o) {
    const w = o.w, s = seg(w);
    s.put(ch, 4, 1);
    if (o.speed) s.put(o.speed, 6, 1);
    (o.low || []).forEach((r) => s.fill('^', r[0], 0, r[1], 1));
    (o.high || []).forEach((r) => s.fill('v', r[0], 9, r[1], 1));
    (o.blocks || []).forEach((b) => s.fill('#', b[0], b[1], b[2], b[3]));
    (o.spikes || []).forEach((p) => s.put(p[0], p[1], p[2]));
    s.fill('v', w - 14, 9, 14, 1);
    if (o.speed) s.put('2', w - 8, 1);
    s.put('C', w - 6, 1);
    return finish(s, o);
  }
  /** Roboter-Strecke: walls = [x, Breite, Höhe], low = Stachelreihen [x, n]. */
  function robot(o) {
    const s = seg(o.w);
    s.put('R', 4, 1);
    if (o.speed) s.put(o.speed, 6, 1);
    (o.walls || []).forEach((b) => s.floor(b[0], b[1], b[2]));
    (o.low || []).forEach((r) => s.fill('^', r[0], 0, r[1], 1));
    (o.spikes || []).forEach((p) => s.put(p[0], p[1], p[2]));
    if (o.speed) s.put('2', o.w - 8, 1);
    s.put('C', o.w - 6, 1);
    return finish(s, o);
  }
  /** Teleport über ein Stachelfeld: hinauf auf eine Plattform und am Ende wieder runter. */
  function tele(o = {}) {
    const len = o.len || 16, s = seg(len + 18);
    s.put('T', 6, 1).put('t', 8, 6);
    s.fill('#', 7, 4, len, 1);
    s.fill('^', 9, 0, len, 1);
    s.put('T', 6 + len, 6).put('t', 8 + len, 1);
    (o.top || []).forEach((x) => s.put('^', x, 5));
    if (o.coin) s.put('c', 7 + Math.round(len / 2), 7);
    return finish(s, o);
  }
  /** Wie tele, aber ohne Stacheln direkt unter dem Ausgang (für Level; Infinity-Muster sind eingefroren). */
  function teleSafe(o = {}) {
    const rows = tele(o).slice(), len = o.len || 16;
    rows[9] = rows[9].slice(0, 6 + len) + '...' + rows[9].slice(9 + len);
    return rows;
  }
  /** Grüne Ringe: an die Decke und wieder runter über ein langes Stachelfeld. */
  function greens(o = {}) {
    const s = seg(46);
    s.fill('^', 8, 0, 17, 1).put('g', 9, 2);
    s.fill('v', 23, 9, 14, 1).put('g', 21, 8);
    (o.v || []).forEach((x) => s.put('v', x, 9));
    if (o.coin) s.put('c', 16, 9);
    return finish(s, o);
  }
  /** Sägeblätter am Boden und in der Luft. saws = [x, y]. */
  function saws(o) {
    const s = seg(o.w);
    (o.saws || []).forEach((p) => s.put('z', p[0], p[1]));
    (o.walls || []).forEach((b) => s.floor(b[0], b[1], b[2]));
    (o.spikes || []).forEach((p) => s.put(p[0], p[1], p[2]));
    return finish(s, o);
  }

  // ====================================================================
  // Bausteine mit Sprint-Ring und Doppel-Portal (Welt 5)
  // ====================================================================
  /**
   * Sprint-Ring vor einem langen, hohen Stachelfeld: springen, Ring antippen und halten.
   * len = Länge des Feldes (höchstens 11), o.roof = Höhe einer Decke über dem Feld.
   */
  function dashOver(len, o = {}) {
    const s = seg(len + 22);
    s.floor(10, len, 1).fill('^', 10, 1, len, 1).put('d', 8, 2);
    if (o.roof) s.fill('#', 11, o.roof, len - 2, 1).fill('v', 11, o.roof - 1, len - 2, 1);
    return finish(s, o);
  }
  /** Mehrere Sprint-Ringe nacheinander über einem Feld: loslassen und neu antippen. ys = Höhe je Ring. */
  function dashChain(ys, o = {}) {
    const step = o.step || 10, end = 10 + ys.length * step;
    const s = seg(end + 14);
    s.floor(10, end - 10, 1).fill('^', 10, 1, end - 10, 1);
    ys.forEach((y, i) => s.put('d', 8 + i * step, y));
    return finish(s, o);
  }
  /**
   * Doppel-Strecke: zwei Figuren, unten und oben gespiegelt, eine Taste.
   * o.mode = Modus-Zeichen (leer = Würfel), both = Stachelreihen [x, n] unten und oben,
   * low/high = nur unten/oben, walls = Blöcke [x, Breite, Höhe] unten und oben, floor/ceil einzeln.
   */
  function dual(o) {
    const w = o.w, s = seg(w);
    if (o.mode) s.put(o.mode, 4, 1);
    if (o.speed) s.put(o.speed, 6, 1);
    s.put('Z', 8, 1);
    (o.walls || []).forEach((b) => s.floor(b[0], b[1], b[2]).ceil(b[0], b[1], b[2]));
    (o.floor || []).forEach((f) => s.floor(f[0], f[1], f[2]));
    (o.ceil || []).forEach((c) => s.ceil(c[0], c[1], c[2]));
    (o.blocks || []).forEach((b) => s.fill('#', b[0], b[1], b[2], b[3]));
    (o.both || []).forEach((r) => s.fill('^', r[0], 0, r[1], 1).fill('v', r[0], 9, r[1], 1));
    (o.low || []).forEach((r) => s.fill('^', r[0], 0, r[1], 1));
    (o.high || []).forEach((r) => s.fill('v', r[0], 9, r[1], 1));
    (o.spikes || []).forEach((p) => s.put(p[0], p[1], p[2]));
    // wieder allein: der Gang wird eng, unten wartet das Würfel-Portal
    s.put('E', w - 21, 1).ceil(w - 12, 12, 7).put('D', w - 10, 1);
    if (o.speed) s.put('2', w - 8, 1);
    s.put('C', w - 6, 1);
    return finish(s, o);
  }

  // ====================================================================
  // Bausteine mit Wind und Wechsel-Blöcken (Welt 6 und 7)
  // ====================================================================
  /** Geschosse auf freier Strecke: shots = [x, y], dazu low (Stacheln [x, n]), floor, put. */
  function volley(w, shots, o = {}) {
    const s = seg(w);
    shots.forEach((p) => s.put('Q', p[0], p[1]));
    (o.low || []).forEach((r) => s.fill('^', r[0], 0, r[1], 1));
    (o.floor || []).forEach((f) => s.floor(f[0], f[1], f[2]));
    return finish(s, o);
  }
  /** Geysir vor einem hohen Turm: er trägt hinauf (h = Höhe 4–6), oben o.spikes = Stacheln [x auf dem Turm]. */
  function lift(h, o = {}) {
    const len = o.len || 8, s = seg(len + 26);
    s.fill('A', 8, 0, 4, h + 2).floor(12, len, h);
    (o.spikes || []).forEach((x) => s.put('^', 12 + x, h));
    s.fill('^', 12 + len + 2, 0, o.after === undefined ? 0 : o.after, 1);
    return finish(s, o);
  }
  /** Lavafeld mit n Geysiren: von einem zum nächsten getragen werden. o.high = hängende Stacheln [x, n]. */
  function geysers(n, o = {}) {
    const step = o.step || 9, w = o.width || 4, end = 8 + n * step;
    const s = seg(end + 14);
    s.fill('^', 8, 0, (n - 1) * step + w + 3, 1);
    for (let i = 0; i < n; i++) s.fill('A', 8 + i * step, 0, w, o.h || 5);
    (o.high || []).forEach((r) => s.fill('v', r[0], 9, r[1], 1));
    return finish(s, o);
  }
  /**
   * Wechsel-Tore: vor jeder farbigen Wand liegt ein Wechsel-Feld. Ist die Wand fest, muss man darüber
   * laufen, sonst darüber springen. walls = Folge aus 'a' und 'e'. Geht in jedem Schaltzustand auf.
   */
  function switchWalls(walls, o = {}) {
    const step = o.step || 15, s = seg(6 + walls.length * step + 6);
    walls.split('').forEach((ch, i) => { s.put('q', 8 + i * step, 0).fill(ch, 15 + i * step, 0, 2, o.h || 10); });
    return finish(s, o);
  }
  /**
   * Brücke aus Wechsel-Blöcken über Stacheln: jeder Wechsel-Ring macht die nächste Platte fest.
   * Davor steht ein Wechsel-Tor in Farbe B: wer durchkommt, hat sicher Farbe A geschaltet. So geht
   * die Brücke immer auf, egal was vorher geschaltet wurde. (put zählt ab der Startplatte.)
   */
  function switchBridge(n, o = {}) {
    const P = 14, len = o.len || 5, step = len + 6, s = seg(P + 10 + n * step + 14);
    s.put('q', 4, 0).fill('e', 11, 0, 2, 10);
    s.floor(P + 6, 5, 1).fill('^', P + 11, 0, n * step + 2, 1);
    for (let i = 0; i < n; i++) s.put('w', P + 13 + i * step, 3).fill(i % 2 ? 'a' : 'e', P + 17 + i * step, 1, len, 1);
    return finish(s, { put: (o.put || []).map((p) => [p[0], p[1] + P, p[2]]) });
  }

  /** Ein einzelnes Portal am Boden (z.B. 'N' = wieder gross, '2' = normales Tempo). */
  function gate(ch) {
    const s = seg(10);
    s.put(ch, 4, 1);
    return s.rows();
  }

  /** Abschnitte zusammenfügen (Bausteine dürfen mehrere Abschnitte liefern). */
  function segs() {
    const out = [];
    for (let i = 0; i < arguments.length; i++) {
      const it = arguments[i];
      if (it.fx || typeof it[0] === 'string') out.push(it);
      else it.forEach((x) => out.push(x));
    }
    return out;
  }
  /**
   * Effekt-Trigger zwischen Abschnitten: fx('color', { theme: 3, fade: 1 }, dx, y).
   * Wird beim Laden in def.extras umgewandelt (x = Spalte, an der er steht, + dx).
   */
  function fx(t, p, dx, y) { return { fx: true, t, p: p || {}, dx: dx || 0, y: y === undefined ? 5 : y }; }

  /** Effekt-Marken aus der Karte holen und als extras ablegen. */
  function takeFx(def) {
    const map = [], extras = [];
    let x = 0;
    def.map.forEach((it) => {
      if (it.fx) { extras.push({ x: x + it.dx, y: it.y, t: it.t, p: it.p }); return; }
      map.push(it);
      x += Math.max.apply(null, it.map((r) => r.length));
    });
    def.map = map;
    if (extras.length) def.extras = (def.extras || []).concat(extras);
  }

  // ====================================================================
  // Bausteine mit bewegten Teilen (Welt 8): M steigt, L sinkt, während man darauf steht (3 Kacheln in
  // 8 Kacheln Weg). Y = Säge unten (springen), y = Säge saust herab (unten bleiben). Jedes Stück bewegt
  // sich nach seiner eigenen linken Kante, darum verhält sich ein Baustein überall gleich.
  // ====================================================================
  /** Aufzug auf einen Turm der Höhe 4: aufspringen, hochfahren, weiterlaufen. o.spikes = Stacheln auf dem Turm. */
  function hoist(o = {}) {
    const len = o.len || 8, s = seg(16 + len + 14);
    s.fill('M', 8, 0, 8, 1).floor(16, len, 4);
    (o.spikes || []).forEach((x) => s.put('^', 16 + x, 4));
    s.fill('^', 16 + len + 2, 0, o.after || 0, 1);
    return finish(s, o);
  }
  /** Kette aus n Liften über einem Stachelfeld: abwechselnd hinauf und hinunter. */
  function hoists(n, o = {}) {
    const w = o.w || 7, step = w + (o.gap || 2), from = 9, end = from + n * step;
    const s = seg(end + 14);
    s.floor(5, 3, 1).fill('^', 8, 0, n * step, 1);
    for (let i = 0; i < n; i++) s.fill(i % 2 ? 'L' : 'M', from + i * step, 1, w, 1);
    (o.high || []).forEach((r) => s.fill('v', r[0], 9, r[1], 1));
    return finish(s, o);
  }
  /** Pendelsägen: Folge aus 'Y' (springen) und 'y' (unten bleiben). */
  function pendulums(list, o = {}) {
    const step = o.step || 11, s = seg(8 + list.length * step + 4);
    list.split('').forEach((ch, i) => { s.put(ch, 10 + i * step, 0); });
    return finish(s, o);
  }
  /** Pressen: offen, wenn man ankommt, und zu, wenn man durch ist. Dazwischen Stacheln; unter der Presse nicht springen. */
  function presses(n, o = {}) {
    const step = o.step || 12, s = seg(8 + n * step + 8);
    for (let i = 0; i < n; i++) {
      s.fill('L', 9 + i * step, 0, 2, 7);
      if (i < n - 1 || o.last) s.fill('^', 9 + i * step + 7, 0, o.spikes || 1, 1);
    }
    return finish(s, o);
  }
  /** Ein langer Lift (w Kacheln) schaukelt auf und ab; hang = feste Stacheln darüber [x, y, Anzahl]. */
  function swell(w, hang, o = {}) {
    const s = seg(9 + w + 12);
    s.fill('M', 8, 0, w, 1);
    (hang || []).forEach((r) => s.fill('v', r[0], r[1], r[2], 1));
    return finish(s, o);
  }

  // ====================================================================
  // Bausteine mit Wasser und Luftblasen (Welt 9). h = Wasser beginnt (die Höhe des Zeichens ist der
  // Wasserstand), i = Wasser endet, O = Luftblase. Im Wasser springt man 3 Kacheln hoch und gut 8 weit.
  // ====================================================================
  /** Becken: o.h = Wasserstand (10 = bis oben), dazu low/high (Stacheln [x, n]), floor/ceil [x, Breite, Höhe], blocks, movers, spikes. */
  function pool(w, o = {}) {
    const s = seg(w);
    s.put('h', 3, (o.h || 10) - 1).put('i', w - 5, 0);
    (o.low || []).forEach((r) => s.fill('^', r[0], 0, r[1], 1));
    (o.high || []).forEach((r) => s.fill('v', r[0], 9, r[1], 1));
    (o.floor || []).forEach((f) => s.floor(f[0], f[1], f[2]));
    (o.ceil || []).forEach((c) => s.ceil(c[0], c[1], c[2]));
    (o.blocks || []).forEach((b) => s.fill('#', b[0], b[1], b[2], b[3]));
    (o.movers || []).forEach((b) => s.fill(b[0], b[1], b[2], b[3] || 1, b[4] || 1));
    (o.spikes || []).forEach((p) => s.put(p[0], p[1], p[2]));
    return finish(s, o);
  }
  /**
   * Zusatz für flyer, roller, robot und dual: der Abschnitt liegt unter Wasser. Es endet vor dem engen Ausgang:
   * dort wieder als Würfel spränge man im Wasser sonst gegen die niedrige Decke.
   */
  function sea(o) { return Object.assign({}, o, { put: (o.put || []).concat([['h', 1, 9], ['i', o.w - 13, 0]]) }); }
  /** Blase vor einem hohen Turm (h = 5 oder 6): hochtragen lassen, oben abspringen. o.spikes = Stacheln auf dem Turm. */
  function bubbleTower(h, o = {}) {
    const len = o.len || 7, s = seg(16 + len + 13);
    s.put('O', 7, 0).floor(16, len, h);
    (o.spikes || []).forEach((x) => s.put('^', 16 + x, h));
    s.fill('^', 16 + len + 2, 0, o.after || 0, 1);
    return finish(s, o);
  }
  /** Kette aus Blasen über einem Stachelfeld: ys = Höhe je Blase; vor der nächsten platzen lassen. */
  function bubbles(ys, o = {}) {
    const step = o.step || 11, end = 8 + ys.length * step, s = seg(end + 15);
    s.fill('^', 10, 0, end - 6, 1);
    ys.forEach((y, i) => s.put('O', 8 + i * step, y));
    (o.high || []).forEach((r) => s.fill('v', r[0], 9, r[1], 1));
    return finish(s, o);
  }

  // ====================================================================
  // Bausteine für Abwechslung (Welt 3, 4 und 10): Höhlen, Ring-Treppen, Sprungfeld-Ketten, Schwerkraft-Hüpfer, Labyrinthe
  // ====================================================================
  /**
   * Höhle: Flug (ch = S, F, W oder X) durch einen gewundenen Gang. pts = Stützpunkte [x, Höhe der Mitte], gap = halbe
   * Höhe des Gangs. Decke und Boden folgen der Linie stufenweise; o.speed, o.spikes, o.put wie bei flyer.
   * o.mini = als Mini hinein und wieder gross heraus.
   */
  function cave(ch, pts, gap, o = {}) {
    const last = pts[pts.length - 1][0], w = o.w || last + 22, s = seg(w);
    s.put(ch, 4, 1);
    if (o.mini) s.put('K', 2, 1).put('N', w - 3, 1);
    if (o.speed) s.put(o.speed, 6, 1);
    for (let x = pts[0][0]; x <= last; x++) {
      let k = 0;
      while (k < pts.length - 2 && x > pts[k + 1][0]) k++;
      const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], y = y0 + (y1 - y0) * (x - x0) / (x1 - x0);
      const low = Math.max(0, Math.min(8, Math.round(y - gap))), top = Math.max(low + 2, Math.min(10, Math.round(y + gap)));
      if (low > 0) s.floor(x, 1, low);
      if (top < 10) s.ceil(x, 1, 10 - top);
    }
    (o.spikes || []).forEach((p) => s.put(p[0], p[1], p[2]));
    s.ceil(w - 12, 12, 7).put('D', w - 10, 1);
    if (o.speed) s.put('2', w - 8, 1);
    s.put('C', w - 6, 1);
    return finish(s, o);
  }
  /** Ringe als Treppe über Stacheln: list = [[Zeichen, Abstand zum vorherigen, Höhe]], z.B. [['o', 0, 2], ['r', 4, 3]]. */
  function rings(list, o = {}) {
    let x = 9;
    const at = list.map((p) => { x += p[1]; return [p[0], x, p[2]]; });
    const s = seg(x + 12);
    s.fill('^', 7, 0, x - 4, 1);
    at.forEach((p) => s.put(p[0], p[1], p[2]));
    return finish(s, o);
  }
  /** Blaue Felder: abwechselnd an Decke und Boden laufen. lens = Längen der Läufe; Stacheln auf der anderen Seite. */
  function flips(lens, o = {}) {
    const w = 8 + lens.reduce((n, q) => n + q, 0) + 14, s = seg(w);
    let x = 7, up = false;
    s.put('u', x, 0);
    lens.forEach((len, i) => {
      up = !up;
      s.fill(up ? '^' : 'v', x + 2, up ? 0 : 9, len - 1, 1);
      x += len;
      if (up) s.put('b', x, 7); else if (i < lens.length - 1) s.put('u', x, 0);
    });
    if (up) s.fill('v', x + 3, 9, w - x - 3, 1);      // wer oben bleibt, soll nicht einfach an der Decke weiterlaufen
    (o.spikes || []).forEach((p) => s.put(p[0], p[1], p[2]));
    return finish(s, o);
  }
  /**
   * Teleport-Labyrinth: abwechselnd unten und auf einer Plattform (Höhe 5) laufen. lens = Längen der Läufe,
   * traps = je Lauf Stachelstellen (Abstand vom Beginn des Laufs).
   */
  function lanes(lens, traps, o = {}) {
    const w = 10 + lens.reduce((n, q) => n + q + 2, 0) + 8, s = seg(w);
    let x = 6, high = false;
    s.put('T', x, 1);
    lens.forEach((len, i) => {
      high = !high;
      const from = x + 2;
      s.put('t', from, high ? 6 : 1);
      if (high) s.fill('#', from - 1, 4, len + 3, 1).fill('^', from + 1, 0, len, 1);
      (traps[i] || []).forEach((d) => s.put('^', from + d, high ? 5 : 0));
      x = from + len;
      if (i < lens.length - 1 || high) s.put('T', x, high ? 6 : 1);
    });
    if (high) s.put('t', x + 2, 1);
    return finish(s, o);
  }

  // ====================================================================
  // Bausteine fürs Weltall (Welt 12). 0 = schwerelos ab hier, 9 = wieder normale Schwerkraft (beide gelten für die ganze Spalte),
  // s = Stern (ein Extra-Sprung in der Luft), k = Schlüssel, G = Tor (öffnet mit dem letzten Schlüssel davor).
  // ====================================================================
  const extras = (s, o) => {
    (o.floor || []).forEach((f) => s.floor(f[0], f[1], f[2]));
    (o.ceil || []).forEach((c) => s.ceil(c[0], c[1], c[2]));
    (o.blocks || []).forEach((b) => s.fill('#', b[0], b[1], b[2], b[3]));
    (o.low || []).forEach((r) => s.fill('^', r[0], 0, r[1], 1));
    (o.high || []).forEach((r) => s.fill('v', r[0], 9, r[1], 1));
    (o.spikes || []).forEach((p) => s.put(p[0], p[1], p[2]));
    return finish(s, o);
  };
  /**
   * Schwerelos-Strecke: man treibt schräg hinauf und hinunter und prallt an Boden und Decke ab; Tippen kehrt um.
   * o.taps = x-Stellen, an denen man tippen soll. Daraus entsteht der Weg, und dort, wo man ohne den Tipp weitergetrieben wäre,
   * steht ein Hindernis: o.kinds = Folge aus z (Säge), Q (Geschoss), # (Block 2×2), am Rand immer Stacheln.
   * o.coin / o.key = Nummer des Tipps: Münze liegt ein Stück weiter (spät tippen), Schlüssel genau auf dem Weg.
   * o.gate = Spalte eines Tors, o.speed = Tempo-Zeichen (davor und danach stehen die Tempo-Portale).
   */
  const TEMPO = { 1: 0.8, 3: 1.3, 4: 1.6 };
  function drift(o) {
    const taps = o.taps, last = taps[taps.length - 1], w = o.w || last + 22, s = seg(w), slope = 7.2 / (10.4 * (TEMPO[o.speed] || 1)), kinds = o.kinds || 'z';
    s.put('0', 4, 0).put('9', w - 9, 0);
    if (o.speed) s.put(o.speed, 2, 1).put('2', w - 5, 1);
    // Weg in Zehntel-Kacheln (linke untere Ecke der Figur), dazu Lage und Richtung bei jedem Tipp
    const way = [], at = [];
    let y = 0, dir = 1, n = 0;
    for (let i = 31; i <= (w - 9) * 10; i++) {
      if (n < taps.length && i >= taps[n] * 10) { at.push([i / 10, y, dir]); dir = -dir; n++; }
      way[i] = y;
      y += dir * slope / 10;
      if (y >= 9) { y = 9; dir = -1; } else if (y <= 0) { y = 0; dir = 1; }
    }
    // Abstand eines Punktes (Mitte) zum Weg (Mitte der Figur)
    const near = (cx, cy) => { let m = 99; for (let i = Math.max(31, Math.floor(cx * 10) - 30); i < cx * 10 + 20 && i < way.length; i++) { if (way[i] === undefined) continue; const dx = i / 10 + 0.5 - cx, dy = way[i] + 0.5 - cy; m = Math.min(m, Math.max(Math.abs(dx), Math.abs(dy))); } return m; };
    at.forEach(([x, y0, d], i) => {
      const kind = kinds[i % kinds.length], room = kind === '#' ? 1.75 : 1.3;
      for (let far = 2.4; far < 8; far += 0.25) {
        const cx = x + 0.5 + far, cy = y0 + 0.5 + d * far * slope;
        if (cy < 0.9 || cy > 9.1) {
          // ohne Tipp prallte man hier ab: Stacheln an Decke oder Boden
          const edge = Math.floor(cx) - 1;
          for (let q = 0; q < 4; q++) if (near(edge + q + 0.5, d > 0 ? 9.6 : 0.4) > 1.05) s.put(d > 0 ? 'v' : '^', edge + q, d > 0 ? 9 : 0);
          break;
        }
        const bx = Math.floor(cx), by = Math.floor(cy);
        if (kind === '#') { if (near(bx + 1, by + 1) < room || by > 8) continue; s.fill('#', bx, by, 2, 2); break; }
        if (near(bx + 0.5, by + 0.5) < room) continue;
        s.put(kind, bx, by);
        break;
      }
    });
    // Auch wer an anderer Stelle tippt, soll nicht lange ohne Tipp durchtreiben: jede der möglichen Zickzack-Linien (Phase p)
    // absuchen und in zu lange freie Stücke eine Säge stellen, wo sie dem geplanten Weg nicht in die Quere kommt
    const rows = () => s.rows(), hit = (g, x, y0) => { for (let cx = Math.floor(x); cx <= Math.floor(x + 1); cx++) for (let cy = Math.floor(y0); cy <= Math.floor(y0 + 1); cy++) { const ch = cy >= 0 && cy < 10 ? g[9 - cy][cx] : '.'; if (ch === 'z' || ch === 'Q' || ch === '#') { if (Math.abs(x - cx) < 0.7 && Math.abs(y0 - cy) < 0.7) return true; } else if ((ch === '^' && y0 < cy + 0.4 || ch === 'v' && y0 > cy - 0.4) && Math.abs(x - cx) < 0.55) return true; } return false; };
    const loop = 18 / slope, most = (o.rest || 24) * (TEMPO[o.speed] || 1);
    for (let p = 0; p < loop; p += 0.75) {
      const line = (x) => { const q = (((x - p) % loop) + loop) % loop; return q < loop / 2 ? q * slope : 18 - q * slope; };
      let from = 4, g = rows();
      for (let x = 4; x < w - 9; x += 0.25) {
        if (hit(g, x, line(x))) { from = x; continue; }
        if (x - from < most) continue;
        // Mitte des freien Stücks zuerst, dann nach aussen
        for (let d = 0; d < most / 2 - 3; d += 0.5) {
          const c = [x - most / 2 + d, x - most / 2 - d].find((q) => { const cx = Math.floor(q + 0.5), cy = Math.round(line(q)); return cx > 8 && cx < w - 12 && cy >= 0 && cy < 10 && g[9 - cy][cx] === '.' && near(cx + 0.5, cy + 0.5) > 1.45; });
          if (c === undefined) continue;
          s.put(kinds.replace(/#/g, '')[0] || 'z', Math.floor(c + 0.5), Math.round(line(c)));
          g = rows(); break;
        }
        from = x;
      }
    }
    const spot = (i, d) => { const q = at[i]; return [Math.floor(q[0] + 0.5 + d), Math.max(0, Math.min(9, Math.floor(q[1] + 0.5 + q[2] * d * slope)))]; };
    if (o.key !== undefined) { const q = spot(o.key, 0); s.put('k', q[0], q[1]); }
    if (o.gate) s.fill('G', o.gate, 0, 1, 10);
    extras(s, o);
    if (o.coin !== undefined) { const q = spot(o.coin, 1.6); s.put('c', q[0], q[1]); }
    return s.rows();
  }
  /** Stachelfeld, für das man n Sterne braucht (1 bis 3); sie liegen davor. */
  function starGap(n, o = {}) {
    const len = o.len || [0, 7, 10, 14][n], from = 9 + n * 2, s = seg(from + len + 10);
    for (let i = 0; i < n; i++) s.put('s', 4 + i * 2, 0);
    s.fill('^', from, 0, len, 1);
    return extras(s, o);
  }
  /** Turm, auf den man nur mit n Sternen kommt (Höhe 3 oder 5), oben o.top = Stacheln [x auf dem Turm]. */
  function starTower(n, o = {}) {
    const h = [0, 3, 5][n], from = 10 + n * 2, w = o.w || 7, s = seg(from + w + 12);
    for (let i = 0; i < n; i++) s.put('s', 4 + i * 2, 0);
    s.floor(from, w, h);
    (o.top || []).forEach((x) => s.put('^', from + x, h));
    return extras(s, o);
  }
  /** Schlüssel bei key = [x, y], Tor über die ganze Höhe bei gateX. */
  function lock(w, key, gateX, o = {}) {
    const s = seg(w);
    s.put('k', key[0], key[1]).fill('G', gateX, 0, 1, 10);
    return extras(s, o);
  }

  const START = run('..................');
  const END = run('................................');

  const Kit = {
    seg, finish, run, pillars, stairs, padTower, orbOver, orbChain, plats, ship, grav, blue,
    flyer, roller, robot, tele, teleSafe, greens, saws, gate, dashOver, dashChain, dual, volley, lift, geysers, switchWalls, switchBridge, hoist, hoists, pendulums, presses, swell, pool, sea, bubbleTower, bubbles, cave, rings, flips, lanes, drift, starGap, starTower, lock, segs, fx, takeFx, START, END,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Kit;
  else root.NeonKit = Kit;
})(this);
