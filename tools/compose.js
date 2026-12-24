/*
 * Komponist für die Takt-Level (Welt 11): macht aus Noten ein Level, in dem jeder Tipp genau auf einem Ton liegt.
 *
 * Eine Partitur besteht aus Teilen: { mode, notes, … }. notes = Noten mit Dauer in Sechzehnteln, z.B. 'E5/2 D#5/2 -/4 (A4/2)':
 * jede Note ist ein Tipp, Klammern = die Note erklingt von selbst, - = Pause, unit = Dauer ohne Angabe. Das Werkzeug spielt die
 * Tipps mit der echten Physik (js/engine.js) auf die Hundertstelsekunde genau und baut die Hindernisse um den Weg herum:
 * Stacheln und Blöcke unter die Sprünge, Ringe dorthin, wo man in der Luft tippt (steigt die Melodie, steigt man mit), Gänge
 * um die Flüge. Rakete und Welle folgen der Tonhöhe (range = [tief, hoch]). tube = Höhe des Gangs für Kugel und Spinne.
 *
 * haz (Würfel) = Hindernis je Tipp am Boden, der Reihe nach wiederholt: 1 2 3 Stacheln, z Säge, Q Geschoss, i Säule, u Stufe
 * hinauf, d wieder hinunter.
 */
'use strict';
const E = require('../js/engine.js');
const DT = E.C.DT, SPEED = E.C.SPEED, ROOF = E.C.ROOF;
const PORTAL = { cube: 'C', ship: 'S', ball: 'B', ufo: 'F', wave: 'W', robot: 'R', spider: 'P', swing: 'X' };
const FLY = { ship: 1, ufo: 1, wave: 1, swing: 1 };

const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11, H: 11 };
/** 'E5/2 (D#5/2) -/4' -> [{ n, len, midi, tap }] und die Länge in Sechzehnteln. */
function readNotes(text, unit) {
  const out = [];
  let n = 0;
  text.replace(/\|/g, ' ').trim().split(/\s+/).forEach((tok) => {
    const m = /^(\()?(?:([A-H])([#b]?)(\d)|-)(?:\/(\d+))?\)?$/.exec(tok);
    if (!m) throw new Error('Note „' + tok + '“ nicht verstanden');
    const len = Number(m[5] || unit || 4);
    if (m[2]) out.push({ n, len, midi: 12 * (Number(m[4]) + 1) + NAMES[m[2]] + (m[3] === '#' ? 1 : m[3] === 'b' ? -1 : 0), tap: !m[1] });
    n += len;
  });
  return { list: out, len: n };
}

function compose(score) {
  const warn = [], cells = new Map(), hits = [], music = [], chords = [], arr = [], toggles = [], ground = [];
  const perBar = score.meter || 16;
  // Tempo kann mit Tempo-Portalen wechseln: dann bleiben die Kacheln pro Schlag gleich
  const tempo = [{ at: 0, bpm: score.bpm }];
  let clock = 0, total = 0;
  const parts = score.parts.map((p) => {
    const q = Object.assign({ haz: '1' }, p), notes = readNotes(p.notes, p.unit);
    if (notes.len % perBar && !p.loose) warn.push('Teil ' + p.mode + ' mit ' + notes.len + ' Schritten ist kein ganzer Takt');
    q.from = total; total += notes.len; q.list = notes.list; q.to = total;
    if (p.bpm) tempo.push({ at: q.from, bpm: p.bpm });
    return q;
  });
  /** Zeit (Sekunden ab Levelstart) des Schritts n; vor den Noten liegt ein leerer Takt. */
  const when = (n) => {
    let t = perBar * 60 / tempo[0].bpm / 4;
    if (n < 0) return t + n * 60 / tempo[0].bpm / 4;
    for (let i = 0; i < tempo.length; i++) { const end = i + 1 < tempo.length ? Math.min(n, tempo[i + 1].at) : n; if (end > tempo[i].at) t += (end - tempo[i].at) * 60 / tempo[i].bpm / 4; }
    return t;
  };
  const at = (n) => Math.round(when(n) / DT);

  const put = (ch, x, y) => { if (y >= 0 && y < ROOF && x >= 0) cells.set(x + ',' + y, ch); };
  const free = (x, y) => !cells.has(x + ',' + y) && y >= h(x);
  const h = (x) => { let v = 0; for (const g of ground) if (g.x <= x) v = g.h; return v; };
  /** Oberkante des festen Bodens in dieser Spalte (Stufen und Mauern). */
  const topAt = (x) => { let y = h(x); while (cells.get(x + ',' + y) === '#') y++; return y; };
  const LV = score.difficulty || 2, MARGIN = { 1: 0.95, 2: 0.6, 3: 0.25, 4: 0.06 }[LV], GAP = { 1: 2, 2: 1.6, 3: 1.25, 4: 1.05 }[LV];
  let width = Math.ceil(when(total) * SPEED * 1.7) + 60;
  function build(extra) {
    const g = Array.from({ length: ROOF }, () => new Array(width).fill('.'));
    for (let x = 0; x < width; x++) for (let y = 0, top = h(x); y < top; y++) g[ROOF - 1 - y][x] = '#';
    const set = (k, ch) => { const [x, y] = k.split(',').map(Number); if (x < width) g[ROOF - 1 - y][x] = ch; };
    cells.forEach((ch, k) => set(k, ch));
    (extra || []).forEach((q) => { if (q[1] < width && q[2] >= 0 && q[2] < ROOF) g[ROOF - 1 - q[2]][q[1]] = q[0]; });
    return g.map((r) => r.join(''));
  }
  const parse = (extra) => E.parseLevel({ id: 'x', map: [build(extra)] });

  let s = E.createState(), step = 0, held = false, level = null, path = [];
  const sim = (st, lv, h2, n, rec) => { for (let i = 0; i < n && !st.dead && !st.won; i++) { E.step(st, lv, h2, DT); st.events.length = 0; if (rec) rec.push([st.x, st.y, st.size, st.onGround, st.gs]); } return st; };
  /** Bis zum Schritt n laufen, Taste nach Plan. */
  function advance(n) {
    while (step < n && !s.dead) {
      while (toggles.length > ti && toggles[ti] === step) { held = !held; ti++; }
      sim(s, level, held, 1, path); step++;
    }
    if (s.dead) { warn.push('tot bei Spalte ' + s.x.toFixed(1) + ' (' + s.mode + ')'); return false; }
    return true;
  }
  let ti = 0, lastOff = 0;
  const OWN = { ball: 1, spider: 1, swing: 1 }, leadOf = (a, b) => (FLY[b] ? 60 : a === 'cube' || a === 'robot' ? 60 : 190);
  /** Fenster für einen Tipp: wie viel früher und später darf er kommen (Sekunden)? hold in Schritten, bis = Prüfende (Schritt). */
  function windowOf(st, n0, n, hold, until, lv, good) {
    const ok = (d) => {
      const c = E.cloneState(st), a = n + d;
      sim(c, lv, false, a - n0); sim(c, lv, true, hold); sim(c, lv, false, Math.max(0, until + Math.max(0, d) - a - hold));
      return !c.dead && (!good || good(c));
    };
    let lo = 0, hi = 0;
    if (!ok(0)) return null;
    while (lo > -72 && ok(lo - 4)) lo -= 4;
    while (hi < 72 && ok(hi + 4)) hi += 4;
    return [lo * DT, hi * DT];
  }

  // bis kurz vor das nächste Portal (die Karte dahinter steht noch nicht)
  const nextStart = (pi) => { const q = parts[pi + 1]; return q ? Math.max(lastOff + 1, at(q.from) - (q.mode !== parts[pi].mode ? leadOf(parts[pi].mode, q.mode) : 60) - 41) : at(parts[pi].to); };
  parts.forEach((p, pi) => {
    const mode = p.mode, taps = [];
    p.list.forEach((q) => { const e = { n: p.from + q.n, len: q.len, midi: q.midi }; if (q.tap) taps.push(e); music.push([e.n, q.len, q.midi, q.tap ? 1 : 0, mode]); });
    if (p.second) { const v = readNotes(p.second, p.unit); if (v.len !== p.to - p.from) warn.push('zweite Stimme im Teil ' + (pi + 1) + ': ' + v.len + ' statt ' + (p.to - p.from) + ' Schritte'); v.list.forEach((q) => music.push([p.from + q.n, q.len, q.midi, 2, mode])); }
    const ch = (p.chords || 'C').replace(/\|/g, ' ').trim().split(/\s+/);
    ch.forEach((c, i) => { const m = /^([A-H])([#b]?)(m?)$/.exec(c); if (!m) throw new Error('Akkord „' + c + '“ nicht verstanden'); chords.push([p.from + Math.round((p.to - p.from) * i / ch.length), (NAMES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? 11 : 0)) % 12, m[3] ? 1 : 0]); });
    arr.push([p.from, p.arr === undefined ? 2 : p.arr]);
    const lowNote = Math.min(...taps.map((q) => q.midi)), highNote = Math.max(...taps.map((q) => q.midi)), range = p.range || [2, 7];
    const target = (q) => (q && highNote > lowNote ? range[0] + (q.midi - lowNote) / (highNote - lowNote) * (range[1] - range[0]) : (range[0] + range[1]) / 2);
    // Portal an die Stelle, an der der Teil beginnt
    level = parse();
    // Portal vor dem ersten Ton: nach Flug, Kugel und Spinne so früh, dass die Figur wieder am Boden steht
    const prev = pi ? parts[pi - 1].mode : 'cube', change = mode !== prev, start = at(p.from), lead = change ? leadOf(prev, mode) : 60;
    const gate = Math.max(lastOff + 16, start - lead);
    level = parse();
    if (!advance(Math.min(start - 40, Math.max(step, gate - 40)))) return;
    const x0 = Math.floor(sim(E.cloneState(s), level, held, Math.max(0, gate - step)).x);
    if (change) {
      put(PORTAL[mode], x0, 1);
      // Kugel, Spinne und Schaukel können verdreht sein; Würfel und Roboter stellt die Physik selbst zurück
      if (OWN[prev] && mode !== 'cube' && mode !== 'robot') { put('D', x0 + 1, 1); put('D', x0 + 1, 4); put('D', x0 + 1, 8); }
    }
    if (p.speed) put(p.speed, x0 - 1, 1);
    const wasMini = pi ? !!parts[pi - 1].mini : false;
    if (!!p.mini !== wasMini) put(p.mini ? 'K' : 'N', x0 + (change ? 2 : 0), 1);
    if (p.tube) {
      // enger Gang für Kugel und Spinne: schneller drüben, darum gehen auch kurze Noten
      const lo = 0, a = Math.floor(sim(E.cloneState(s), level, held, Math.max(0, start - step)).x) - 1, b = Math.floor(when(p.to) * SPEED * 1.6) + 40;
      p.wall = { lo, hi: lo + p.tube, a };
      for (let x = a; x < b; x++) { for (let y = 0; y < lo; y++) put('#', x, y); for (let y = lo + p.tube; y < ROOF; y++) put('#', x, y); }
    }
    const first = path.length, startX = sim(E.cloneState(s), parse(), held, Math.max(0, start - step)).x;
    let hz = 0, airFrom = -1;
    taps.forEach((q, k) => {
      if (s.dead) return;
      const n = at(q.n), nextPart = parts[pi + 1], stop = nextPart && nextPart.mode !== mode ? Math.max(n + 40, at(p.to) - leadOf(mode, nextPart.mode)) : at(p.to), next = k + 1 < taps.length ? at(taps[k + 1].n) : stop, gapSteps = next - n;
      level = parse();
      if (!advance(n - 72 > step ? n - 72 : step)) return;
      const early = E.cloneState(s), n0 = step, probe = sim(E.cloneState(s), level, false, n - step);
      const code = p.haz[hz % p.haz.length];
      let hold = 14;
      if (mode === 'robot') hold = q.len <= 2 ? 10 : q.len <= 4 ? 28 : 48;
      if ((mode === 'ship' || mode === 'wave') && !p.free) {
        // so lange halten, dass man beim nächsten Ton auf dessen Höhe ist
        const to = target(taps[k + 1] || q);
        let best = null;
        for (let u = 14; u <= gapSteps - 20; u += 2) {      // höchstens so lange, dass man bequem loslassen und neu drücken kann
          const c = E.cloneState(probe), rec = [];
          sim(c, level, true, u, rec); sim(c, level, false, gapSteps - u, rec);
          const lo = Math.min(...rec.map((e) => e[1])), hi = Math.max(...rec.map((e) => e[1]));
          const cost = Math.abs(c.y - to) + Math.max(0, 0.8 - lo) * 4 + Math.max(0, hi - 8.2) * 4 + (mode === 'ship' ? Math.abs(c.vy) * 0.12 : 0);
          if (!best || cost < best.cost) best = { cost, u };
        }
        if (best) hold = best.u;
      }
      hits.push([when(q.n), hold, q.midi, mode]);
      if ((mode === 'cube' || mode === 'robot') && probe.onGround) {
        hz++;
        const c0 = Math.floor(probe.x), g0 = Math.round(probe.y), until = Math.min(next - 6, n + hold + 170);
        const vars = [];
        const num = /[123]/.test(code) ? Number(code) : 0;
        if (code === 'u' || code === 'U') for (let d = 1; d <= 4; d++) vars.push({ g: { x: c0 + d, h: g0 + (code === 'U' ? 2 : 1) } });
        else if (code === 'd') for (let d = 1; d <= 3; d++) vars.push({ g: { x: c0 + d, h: 0 }, cells: [] });
        else if (mode === 'robot') for (let w = 1; w <= 3; w++) for (let hh = 1; hh <= 3; hh++) for (let d = 1; d <= 5; d++) { const e = []; for (let i = 0; i < w; i++) for (let j = 0; j < hh; j++) e.push(['#', c0 + d + i, topAt(c0 + d + i) + j]); vars.push({ cells: e, worth: hh * 2 + w }); }
        else if (code === 'i') for (let hh = 1; hh <= 2; hh++) for (let d = 2; d <= 4; d++) vars.push({ cells: Array.from({ length: hh }, (_, j) => ['#', c0 + d, topAt(c0 + d) + j]), worth: hh });
        else for (let d = 1; d <= 4; d++) vars.push({ cells: Array.from({ length: Math.max(1, num) }, (_, i) => [num ? '^' : code === 'Q' ? 'Q' : code === 'm' ? 'm' : 'z', c0 + d + i, topAt(c0 + d + i)]) });
        let best = null;
        vars.forEach((v) => {
          if (v.g) ground.push(v.g);
          const w = windowOf(early, n0, n, hold, until, parse(v.cells));
          if (v.g) ground.pop();
          // sinnlos, wenn man gar nicht tippen müsste
          if (!w) return;
          if (v.g) ground.push(v.g);
          const idle = sim(E.cloneState(early), parse(v.cells), false, Math.min(until, n + 130) - n0);
          if (v.g) ground.pop();
          if (!idle.dead && code !== 'd') return;
          if (mode === 'robot') {
            // darüber hinweg, nicht oben drauf landen: sonst hängt der nächste Ton an der Mauer
            const q2 = E.cloneState(early), lv2 = parse(v.cells);
            sim(q2, lv2, false, n - n0); sim(q2, lv2, true, hold);
            for (let i = 0; i < 200 && !q2.onGround && !q2.dead; i++) sim(q2, lv2, false, 1);
            if (q2.y > h(Math.floor(q2.x)) + 0.01) return;
          }
          const mis = Math.abs(w[0] + w[1]), wide = w[1] - w[0], cost = mis * 1.6 + Math.max(0, 0.11 - wide) * 3 + Math.max(0, wide - 0.3) * 0.5 - (v.worth || 0) * 0.02 + Math.max(0, 0.07 - Math.min(-w[0], w[1])) * 9;
          if (!best || cost < best.cost) best = { v, w, cost };
        });
        if (!best && mode === 'robot') for (let n2 = 3; n2 >= 1 && !best; n2--) for (let d = 1; d <= 5; d++) {
          const v = { cells: Array.from({ length: n2 }, (_, i) => ['^', c0 + d + i, topAt(c0 + d + i)]) }, w = windowOf(early, n0, n, hold, until, parse(v.cells));
          if (w && (!best || Math.abs(w[0] + w[1]) < Math.abs(best.w[0] + best.w[1]))) best = { v, w };
        }
        if (!best) { warn.push('kein Hindernis „' + code + '“ passt im Teil ' + (pi + 1) + ' bei Schritt ' + (q.n - p.from) + ' (Spalte ' + c0 + ')'); }
        else { if (best.v.g) ground.push(best.v.g); (best.v.cells || []).forEach((c) => put(c[0], c[1], c[2])); q.w = best.w; }
      } else if (mode === 'cube' || (mode === 'robot')) {
        // in der Luft: Ring genau hier. Welcher? Der Melodie nach (hinauf = gelb, sonst rosa), aber die nächsten Töne müssen gehen
        const rx = Math.round(probe.x), ry = Math.max(0, Math.round(probe.y)), up = taps[k + 1] ? taps[k + 1].midi - q.midi : 0;
        const plan = (st, i, depth) => {
          // st = Lage beim Ton i (in der Luft); liefert Kosten der besten Ringfolge oder null
          let bestR = null;
          for (const ch of ['o', 'r']) {
            const c = E.cloneState(st), v = E.C.ORB_V * (ch === 'r' ? E.C.PINK : 1), nt = i + 1 < taps.length ? at(taps[i + 1].n) : at(p.to), dy = i + 1 < taps.length ? taps[i + 1].midi - taps[i].midi : 0;
            c.vy = v; c.onGround = false;
            let land = -1;
            for (let z = 0; z < nt - at(taps[i].n) && !c.dead; z++) { E.step(c, level, z < 14 && z > 0, DT); c.events.length = 0; if (c.onGround && land < 0) land = z; }
            if (c.dead) continue;
            const wait = land < 0 ? 0 : nt - at(taps[i].n) - land;
            let cost = (ch === 'o') === (dy > 0) ? 0 : 1;
            if (c.y > 7.5) cost += (c.y - 7.5) * 3;
            if (land >= 0 && wait < 5) cost += 3;                         // gerade erst gelandet: unsicher
            if (land < 0) {
              if (c.y < 0.7) cost += 4;
              if (i + 1 < taps.length && depth > 0) { const sub = plan(c, i + 1, depth - 1); if (!sub) continue; cost += sub.cost * 0.9; }
            }
            if (!bestR || cost < bestR.cost) bestR = { ch, cost };
          }
          return bestR;
        };
        const pick = plan(probe, k, 5) || { ch: up > 0 ? 'o' : 'r' };
        // unter den Feldern ringsum das mit dem grössten und mittigsten Zeitfenster
        let spot = null;
        for (const dx of [0, 1, -1]) for (const dy of [0, 1, -1]) {
          const x = rx + dx, y = ry + dy;
          if (y < h(x) || y > 9 || cells.has(x + ',' + y)) continue;
          const w = windowOf(early, n0, n, 14, n + 20, parse([[pick.ch, x, y]]), (c) => c.used.size > early.used.size);
          if (!w) continue;
          const v = Math.min(0.12, -w[0]) + 1.6 * Math.min(0.1, w[1]) - (Math.abs(dx) + Math.abs(dy)) * 0.004;
          if (!spot || v > spot.v) spot = { v, x, y };
        }
        if (!spot) { warn.push('kein Platz für einen Ring im Teil ' + (pi + 1) + ' bei Schritt ' + (q.n - p.from)); spot = { x: rx, y: ry }; }
        put(pick.ch, spot.x, spot.y);
        // Fällt man schnell daran vorbei, hilft ein zweiter Ring darunter oder dahinter
        const used = (c) => c.used.size > early.used.size, late = (extra) => { const w = windowOf(early, n0, n, 14, n + 20, parse(extra), used); return w ? w[1] : 0; };
        const now = late([]), need = { 1: 0.1, 2: 0.09, 3: 0.075, 4: 0.06 }[score.difficulty || 2];
        if (now < need) {
          let more = null;
          for (const [dx, dy] of [[0, -1], [1, -1], [1, 0], [0, 1], [1, 1], [1, -2], [0, -2]]) {
            const x = spot.x + dx, y = spot.y + dy;
            if (y < h(x) || y > 9 || cells.has(x + ',' + y)) continue;
            const v = late([[pick.ch, x, y]]);
            if (v > now + 0.015 && (!more || v > more.v + 0.01)) more = { v, x, y };
          }
          if (more) put(pick.ch, more.x, more.y);
        }
        if (airFrom < 0) airFrom = probe.x;
        q.ring = true;
      } else if ((mode === 'ball' || mode === 'spider') && !probe.onGround) warn.push('Tipp bei Schritt ' + (q.n - p.from) + ' im Teil ' + (pi + 1) + ' kommt, bevor die ' + mode + ' wieder steht');
      toggles.push(n, n + hold); lastOff = n + hold;
      level = parse();
      advance(Math.min(Math.max(next, n + hold + 1), n + hold + 1));
      q.x = probe.x; q.y = probe.y;
      if (p.coin && p.coin.indexOf(k) !== -1) q.coin = n + (p.coinAt || 40);
    });
    if (!advance(nextStart(pi))) return;

    if (p.wall) cells.forEach((ch, key) => { if (Number(key.split(',')[0]) >= Math.floor(s.x) + 3 && ch === '#') cells.delete(key); });
    // Weg dieses Teils spaltenweise
    const cols = new Map();
    path.slice(first).forEach((q) => { for (let x = Math.floor(q[0] - 0.05); x <= Math.floor(q[0] + q[2] + 0.05); x++) { const c = cols.get(x) || { lo: 99, hi: -9, ground: true }; c.lo = Math.min(c.lo, q[1]); c.hi = Math.max(c.hi, q[1] + q[2]); c.ground = c.ground && q[3]; cols.set(x, c); } });
    const end = Math.floor(s.x);
    if (FLY[mode]) {
      const gap = p.gap || GAP, from = Math.max(x0 + 2, Math.floor(startX) - (p.lead || 1)), to = end - (p.tail === undefined ? 2 : p.tail);
      for (let x = from; x <= to; x++) {
        const c = cols.get(x);
        if (!c) continue;
        const near = [x - 1, x, x + 1].map((i) => cols.get(i)).filter(Boolean), lo = Math.min(...near.map((q) => q.lo)), hi = Math.max(...near.map((q) => q.hi));
        const f = Math.max(0, Math.floor(lo - gap + 0.35)), t = Math.min(ROOF, Math.ceil(hi + gap - 0.35));
        for (let y = 0; y < f; y++) put('#', x, y);
        for (let y = t; y < ROOF; y++) put('#', x, y);
        // wo der Gang bis an den Rand reicht: Stacheln, sonst käme man klebend durch
        const far = [-2, -1, 0, 1, 2].map((i) => cols.get(x + i)).filter(Boolean), m = 0.75 + MARGIN * 0.5;
        if (!f && Math.min(...far.map((q) => q.lo)) > m) put('^', x, 0);
        if (t === ROOF && Math.max(...far.map((q) => q.hi)) < ROOF - m) put('v', x, 9);
      }
    } else if (mode === 'ball' || mode === 'spider') {
      // Stacheln überall dort, wo die Figur gerade auf der anderen Seite ist (margin = Spielraum in Kacheln)
      const pts = path, m = 0.58 + (p.margin === undefined ? MARGIN : p.margin) * ({ 1: 0.8, 3: 1.3, 4: 1.6 }[p.speed] || 1);
      let i0 = 0;
      for (let x = x0 + 3; x <= end - 2; x++) {
        while (i0 < pts.length && pts[i0][0] < x - m) i0++;
        let lo = 99, hi = -9;
        for (let i = i0; i < pts.length && pts[i][0] <= x + m; i++) { lo = Math.min(lo, pts[i][1]); hi = Math.max(hi, pts[i][1] + pts[i][2]); }
        if (lo > 50) continue;
        const top = p.wall && x >= p.wall.a ? p.wall.hi : ROOF;
        if (lo > 0.75 && free(x, 0)) put('^', x, 0);
        if (hi < top - 0.75 && free(x, top - 1)) put('v', x, top - 1);
      }
    } else {
      // Stacheln unter Ring-Ketten
      const rings = taps.filter((q) => q.ring);
      if (rings.length) cols.forEach((c, x) => {
        if (x < x0 + 1 || c.ground) return;
        const near = [x - 1, x, x + 1].map((i) => cols.get(i)).filter(Boolean);
        const inChain = rings.some((q) => x > q.x - 4 && x < q.x + 5);
        if (inChain && near.length === 3 && !near.some((q) => q.ground) && Math.min(...near.map((q) => q.lo)) > h(x) + 0.75 && free(x, h(x))) put('^', x, h(x));
      });
    }
    taps.forEach((q) => { if (q.coin) { const i = Math.min(path.length - 1, q.coin); const c = path[i]; if (c && free(Math.round(c[0]), Math.round(c[1]))) put('c', Math.round(c[0]), Math.max(0, Math.min(9, Math.round(c[1])))); } });
    if (p.mode !== 'cube' && p.mode !== 'robot') { /* Schwerkraft steht am Portal wieder normal (Physik) */ }
    if (h(end + 1) > 0 && p.stay !== true) ground.push({ x: end + 1, h: 0 });
    p.taps = taps;
  });

  /** Zu knappe Stellen entschärfen: Was einen trifft, wenn man um d Sekunden daneben liegt, kommt weg (Ringe ausgenommen). */
  function relax(d) {
    const D = Math.round(d / DT), all = [].concat(...parts.map((p) => p.taps || []));
    let removed = 0;
    for (let j = 0; j < all.length; j++) {
      if (all[j].ring) continue;
      // mehrere Runden: ein entferntes Feld kann eine andere Abweichung gefährlicher machen
      for (let round = 0, before = -1; round < 5 && before !== removed; round++) for (let e = 4, start = (before = removed); e <= D + 3 && start >= 0; e += 4) for (const side of [-e, e]) for (let guard = 0; guard < 30; guard++) {
        const t = toggles.slice(), a = 2 * j;
        t[a] += side; if (t[a + 1] - toggles[a] < 40) t[a + 1] += side;
        if ((a && t[a] <= t[a - 1]) || t[a] >= t[a + 1]) break;
        const lv = parse(), q = E.createState(), until = Math.max(t[a + 1], toggles[a]) + 170;
        let on = false, k = 0;
        for (let i = 0; i < until && !q.dead && !q.won; i++) { while (k < t.length && t[k] === i) { on = !on; k++; } E.step(q, lv, on, DT); q.events.length = 0; }
        if (!q.dead) break;
        // Feld, das die Figur am stärksten berührt
        let hit = null;
        cells.forEach((ch, key) => {
          if (!/[#^vzQm]/.test(ch)) return;
          const [x, y] = key.split(',').map(Number), ox = Math.min(q.x + q.size, x + 1) - Math.max(q.x, x), oy = Math.min(q.y + q.size, y + 1) - Math.max(q.y, y);
          if (ox > 0 && oy > 0 && (!hit || ox * oy > hit.o)) hit = { o: ox * oy, x, y, ch };
        });
        if (!hit) break;
        const gone = [[hit.x + ',' + hit.y, hit.ch]];
        if (hit.ch === '#') {
          // was darauf steht bzw. darunter hängt, mitnehmen (nichts soll schweben)
          let low = true;
          for (let y = hit.y - 1; y >= 0; y--) if (cells.get(hit.x + ',' + y) !== '#') { low = false; break; }
          for (let y = hit.y + (low ? 1 : -1); y >= 0 && y < ROOF; y += low ? 1 : -1) { const key = hit.x + ',' + y; if (!cells.has(key) || !/[#^v]/.test(cells.get(key))) break; gone.push([key, cells.get(key)]); }
        }
        gone.forEach((g) => cells.delete(g[0]));
        // der Lauf auf den Tönen muss weiter aufgehen
        if (!E.runReplay({ id: 'x', map: [build()] }, { h0: false, t: toggles }).won) { gone.forEach((g) => cells.set(g[0], g[1])); break; }
        removed += gone.length;
      }
    }
    return removed;
  }

  // Auslauf: wieder Würfel, normales Tempo, dann das Ziel
  const lastMode = parts[parts.length - 1].mode, xe = Math.ceil(s.x) + 1;
  if (lastMode !== 'cube') put('C', xe, 1);
  width = xe + 30;
  const mild = { 1: 0.1, 2: 0.084, 3: 0.06, 4: 0.045 }[score.difficulty || 2];
  relax(mild);
  const map = build();
  const rep = { h0: false, t: toggles.slice() }, def = { id: score.id, map: [map] }, res = E.runReplay(def, rep);
  if (!res.won) warn.push('Partitur kommt nicht ins Ziel: ' + JSON.stringify(res));
  const lv = E.parseLevel(def);
  const steps = [];
  { const q = E.createState(); let j = 0, d = false; for (let i = 0; !q.dead && !q.won && i < 60000; i++) { while (j < rep.t.length && rep.t[j] === i) { d = !d; j++; } steps.push(q.x); E.step(q, lv, d, DT); q.events.length = 0; } }
  const beatX = (n) => steps[Math.max(0, Math.min(steps.length - 1, at(n)))];
  return { beatX, partFrom: parts.map((q) => q.from), path, map, hits, music, chords, arr, total, rep, warn, seconds: res.steps * DT, tempo, when, won: res.won, perBar, coins: res.coins };
}

/** Wie genau muss jeder Tipp kommen? Die übrigen Tipps bleiben auf dem Ton. Liefert [[früher, später] in ms]. */
function windows(def, rep) {
  const level = E.parseLevel(def), snaps = [], out = [];
  const s = E.createState();
  let held = rep.h0, k = 0;
  for (let i = 0; !s.dead && !s.won; i++) {
    if (k < rep.t.length && rep.t.indexOf(i + 60, k) !== -1 && rep.t.indexOf(i + 60) % 2 === 0) snaps.push([rep.t.indexOf(i + 60), E.cloneState(s), i, held]);
    while (k < rep.t.length && rep.t[k] === i) { held = !held; k++; }
    E.step(s, level, held, DT); s.events.length = 0;
  }
  snaps.forEach(([j, st, i0, h0]) => {
    const ok = (d) => {
      const t = rep.t.slice(); t[j] += d; if (t[j + 1] - rep.t[j] < 40) t[j + 1] += d;
      if (j && t[j] <= t[j - 1]) return false;
      const c = E.cloneState(st), until = Math.max(t[j + 1], rep.t[j]) + 170;
      let h = h0, q = 0;
      while (q < t.length && t[q] < i0) q++;
      if (h !== (q % 2 === 1) !== rep.h0) h = q % 2 === 1;
      for (let i = i0; i < until && !c.dead && !c.won; i++) { while (q < t.length && t[q] === i) { h = !h; q++; } E.step(c, level, h, DT); c.events.length = 0; }
      return !c.dead;
    };
    let lo = 0, hi = 0;
    while (lo > -56 && ok(lo - 4)) lo -= 4;
    while (hi < 56 && ok(hi + 4)) hi += 4;
    out.push([Math.round(-lo * DT * 1000), Math.round(hi * DT * 1000)]);
  });
  return out;
}
module.exports = { compose, windows, readNotes };
