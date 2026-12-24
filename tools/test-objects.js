#!/usr/bin/env node
/*
 * Prüft die Spielobjekte aus Etappe 3: Tempo-Portale, rosa Sprungfeld/Ring,
 * Mini- und Normal-Portal.   node tools/test-objects.js
 */
'use strict';
const path = require('path');
const E = require(path.join(__dirname, '..', 'js', 'engine.js'));

let failed = 0;
function ok(cond, text) { console.log((cond ? 'OK     ' : 'FEHLER ') + text); if (!cond) failed++; }

function rowsWith(cols, items) {
  const g = [];
  for (let i = 0; i < 10; i++) g.push(new Array(cols).fill('.'));
  items.forEach(([ch, x, y]) => { g[9 - y][x] = ch; });
  return g.map((r) => r.join(''));
}
/** Simulieren, bis x erreicht ist; liefert Zustand und höchste Höhe. */
function run(rows, untilX, heldFn) {
  const lvl = E.parseLevel({ map: [rows] });
  const s = E.createState();
  let maxY = 0, steps = 0;
  while (s.x < untilX && !s.dead && !s.won && steps < 20000) {
    E.step(s, lvl, heldFn ? heldFn(s) : false, E.C.DT);
    s.events.length = 0;
    maxY = Math.max(maxY, s.y);
    steps++;
  }
  return { s, maxY, steps };
}
const jumpHeight = (rows) => run(rows, 30, (s) => s.x > 8 && s.x < 8.2).maxY;

// Tempo
for (const [ch, k] of [['1', 0.8], ['2', 1], ['3', 1.3], ['4', 1.6]]) {
  const r = run(rowsWith(40, [[ch, 5, 1]]), 20);
  ok(r.s.speed === k, 'Tempo-Portal ' + ch + ' setzt Tempo ' + k);
}
const slow = run(rowsWith(60, [['1', 3, 1]]), 50).steps, fast = run(rowsWith(60, [['4', 3, 1]]), 50).steps;
ok(slow > fast * 1.8, 'langsam braucht deutlich länger als sehr schnell (' + slow + ' vs ' + fast + ' Schritte)');

// Sprungfelder und Ringe
const padH = run(rowsWith(40, [['_', 10, 0]]), 25).maxY;
const pinkH = run(rowsWith(40, [['p', 10, 0]]), 25).maxY;
ok(padH > 4 && pinkH > 1.5 && pinkH < padH * 0.6, 'rosa Sprungfeld springt niedriger (' + pinkH.toFixed(2) + ' statt ' + padH.toFixed(2) + ')');
const orbAt = (ch) => run(rowsWith(40, [[ch, 10, 2]]), 25, (s) => (s.x > 6.0 && s.x < 6.05) || (s.x > 9.4 && s.x < 9.45)).maxY;
const yH = orbAt('o'), pH = orbAt('r');
ok(pH < yH - 0.5, 'rosa Ring springt niedriger als gelber (' + pH.toFixed(2) + ' statt ' + yH.toFixed(2) + ')');

// Mini
const normalJump = jumpHeight(rowsWith(40, []));
const miniJump = jumpHeight(rowsWith(40, [['K', 3, 1]]));
ok(miniJump < normalJump * 0.75, 'Mini-Würfel springt niedriger (' + miniJump.toFixed(2) + ' statt ' + normalJump.toFixed(2) + ')');
const m = run(rowsWith(40, [['K', 3, 1]]), 10);
ok(m.s.size === 0.5, 'Mini-Portal macht den Würfel halb so gross');
// Hängende Stacheln in der Bodenreihe reichen bis 0.45 über den Boden: Mini (0.5 hoch) läuft drunter durch
const tunnel = [['K', 3, 1]];
for (let x = 10; x < 20; x++) tunnel.push(['v', x, 0]);
const tm = run(rowsWith(30, tunnel), 25), tn = run(rowsWith(30, tunnel.slice(1)), 25);
ok(!tm.s.dead && tn.s.dead, 'Mini passt unter tiefen Stacheln durch, normal nicht');
const back = run(rowsWith(40, [['K', 3, 1], ['N', 12, 1]]), 20);
ok(back.s.size === 1, 'Normal-Portal macht wieder gross');
// Mini an der Decke (umgekehrte Schwerkraft) bleibt oben bündig
const roof = run(rowsWith(40, [['U', 3, 1], ['K', 12, 8]]), 25);
ok(roof.s.size === 0.5 && Math.abs(roof.s.y + roof.s.size - E.C.ROOF) < 1e-9 && !roof.s.dead, 'Mini an der Decke liegt oben an');

// Fehler aus dem Video: Rakete fliegt an der Decke bzw. am Boden am Würfel-Portal vorbei
{
  const items = [['S', 2, 1]];
  for (let x = 4; x < 32; x++) for (let y = 4; y < 10; y++) items.push(['#', x, y]);    // tiefe Decke wie am Ende von ship()
  items.push(['C', 26, 1]);
  const ceil = run(rowsWith(40, items), 35, () => true);           // immer halten: klebt an der Decke
  ok(!ceil.s.dead && ceil.s.mode === 'cube', 'Rakete an der Decke wird am Ende zum Würfel');
  const floor = run(rowsWith(40, items), 35, () => false);         // nie halten: rutscht am Boden
  ok(!floor.s.dead && floor.s.mode === 'cube', 'Rakete am Boden wird am Ende zum Würfel');
  const high = run(rowsWith(40, [['S', 2, 1], ['C', 26, 1]]), 35, () => true);
  ok(high.s.mode === 'cube', 'Würfel-Portal wirkt auch hoch oben (ganze Spalte)');
}

// ---- Neue Spielmodi ----
const modeRun = (ch, untilX, heldFn, extra) => run(rowsWith(60, [[ch, 2, 1]].concat(extra || [])), untilX, heldFn);
// Kugel: einmal tippen am Boden -> Schwerkraft dreht, rollt an die Decke
{
  const r = modeRun('B', 20, (s) => s.x > 6 && s.x < 6.1);
  ok(r.s.mode === 'ball' && r.s.gs === -1 && Math.abs(r.s.y + 1 - E.C.ROOF) < 1e-9, 'Kugel rollt nach einem Tipp an die Decke');
  const r2 = modeRun('B', 30, (s) => (s.x > 6 && s.x < 6.1) || (s.x > 16 && s.x < 16.1));
  ok(r2.s.gs === 1 && r2.s.y === 0, 'Kugel kommt mit dem zweiten Tipp wieder runter');
}
// Ufo: mehrmals tippen -> steigt immer höher
{
  const taps = (n) => modeRun('F', 4 + n * 2 + 1, (s) => { const k = (s.x - 4) / 2; return k >= 0 && k < n && (s.x - 4) % 2 < 0.15; }).s.y;
  const one = modeRun('F', 9, (s) => s.x > 4 && s.x < 4.15).maxY, three = modeRun('F', 13, (s) => s.x > 4 && (s.x - 4) % 2 < 0.15 && s.x < 9).maxY;
  ok(three > one + 1.5, 'Ufo steigt mit mehreren Tipps höher (' + three.toFixed(2) + ' statt ' + one.toFixed(2) + ')');
  void taps;
}
// Welle: beim Halten genau 1 Kachel hoch pro Kachel vorwärts
{
  const lvl = E.parseLevel({ map: [rowsWith(40, [['W', 2, 1]])] });
  const s = E.createState();
  while (s.x < 5) E.step(s, lvl, false, E.C.DT);
  const x0 = s.x, y0 = s.y;
  while (s.x < x0 + 3) E.step(s, lvl, true, E.C.DT);
  ok(s.mode === 'wave' && Math.abs((s.y - y0) - (s.x - x0)) < 0.05, 'Welle steigt 1:1 (' + (s.y - y0).toFixed(2) + ' auf ' + (s.x - x0).toFixed(2) + ')');
  while (s.x < x0 + 6) E.step(s, lvl, false, E.C.DT);
  ok(s.y < 0.5 + (y0 + 3) - 2.9, 'Welle sinkt beim Loslassen wieder');
}
// Roboter: kurz tippen = kleiner Sprung, lange halten = hoher Sprung
{
  const shortJ = modeRun('R', 20, (s) => s.x > 6 && s.x < 6.05).maxY;
  const longJ = modeRun('R', 20, (s) => s.x > 6 && s.x < 9).maxY;
  ok(shortJ > 0.5 && shortJ < 1.3 && longJ > shortJ + 1.5, 'Roboter springt bei langem Halten höher (' + longJ.toFixed(2) + ' statt ' + shortJ.toFixed(2) + ')');
}
// Spinne: Tipp -> sofort an der Decke bzw. unter einem Block
{
  const lvl = E.parseLevel({ map: [rowsWith(40, [['P', 2, 1]])] });
  const s = E.createState();
  while (s.x < 6) E.step(s, lvl, false, E.C.DT);
  E.step(s, lvl, true, E.C.DT);
  ok(s.mode === 'spider' && s.gs === -1 && Math.abs(s.y + 1 - E.C.ROOF) < 1e-9, 'Spinne springt in einem Schritt an die Decke');
  const items = [['P', 2, 1]];
  for (let x = 4; x < 16; x++) items.push(['#', x, 5]);
  const r = run(rowsWith(40, items), 12, (s) => s.x > 6 && s.x < 6.05);
  ok(r.s.gs === -1 && Math.abs(r.s.y - 4) < 1e-9 && !r.s.dead, 'Spinne hängt unter dem Block');
}
// Schaukel: ohne Tippen fällt sie, ein Tipp dreht die Richtung
{
  const r = modeRun('X', 9, (s) => s.x > 6 && s.x < 6.05);
  ok(r.s.mode === 'swing' && r.s.gs === -1 && r.s.vy > 0 && r.s.y > 0.5, 'Schaukel dreht mit einem Tipp nach oben');
}
// Gemeldeter Fehler: verdreht ins Würfel-Portal, danach lief man bis ins Ziel an der Decke
{
  const tapAt = (x) => (s) => s.x > x && s.x < x + 0.05;
  for (const [ch, name] of [['B', 'Kugel'], ['X', 'Schaukel'], ['P', 'Spinne']]) for (const [to, mode, text] of [['C', 'cube', 'Würfel'], ['R', 'robot', 'Roboter']]) {
    const before = modeRun(ch, 19.8, tapAt(14), [[to, 21, 1]]), after = modeRun(ch, 27, tapAt(14), [[to, 21, 1]]);
    ok(before.s.gs === -1 && before.s.y > 3.5 && after.s.mode === mode && after.s.gs === 1 && after.s.y === 0 && after.s.onGround && !after.s.dead, name + ' kommt verdreht ins ' + text + '-Portal und landet auf dem Boden');
    const calm = modeRun(ch, 27, null, [[to, 21, 1]]);
    ok(calm.s.mode === mode && calm.s.gs === 1 && calm.s.y === 0, name + ' unten im ' + text + '-Portal: nichts ändert sich');
  }
  // der Fall trifft auch auf Blöcke richtig
  const step = []; for (let x = 20; x < 40; x++) step.push(['#', x, 2]);
  const on = modeRun('X', 30, tapAt(8), [['C', 21, 1]].concat(step));
  ok(!on.s.dead && on.s.y === 3 && on.s.gs === 1, 'auf Blöcken unter dem Portal landet man oben drauf');
  // absichtlich gebaut: Schwerkraft-Portal, dann Rakete, Ufo oder Welle
  for (const [ch, name] of [['S', 'Rakete'], ['F', 'Ufo'], ['W', 'Welle']]) {
    const r = run(rowsWith(60, [['U', 3, 1], [ch, 12, 1], ['C', 22, 1]]), 32);
    ok(r.s.mode === 'cube' && r.s.gs === -1 && r.s.y + 1 === E.C.ROOF, name + ' nach dem Schwerkraft-Portal: der Würfel bleibt an der Decke');
  }
  const again = modeRun('X', 34, tapAt(14), [['C', 21, 1], ['U', 26, 1]]);
  ok(again.s.gs === -1 && again.s.y + 1 === E.C.ROOF, 'ein Schwerkraft-Portal danach dreht wie immer um');
  const two = modeRun('B', 30, tapAt(10), [['Z', 6, 1], ['C', 21, 1]]);
  ok(two.s.twin && two.s.mode === 'cube' && two.s.gs === -1 && two.s.twin.gs === 1, 'zwei Figuren behalten ihre Seiten');
}
// Alle Modus-Portale über die ganze Höhe
ok(Object.keys(E.MODE_PORTALS).every((t) => {
  const ch = Object.keys(E.CHAR_TYPES).find((c) => E.CHAR_TYPES[c] === t);
  const o = E.parseLevel({ map: [rowsWith(10, [[ch, 3, 1]])] }).objects[0];
  return o.hb[1] === 0 && o.hb[3] === E.C.ROOF;
}), 'alle 8 Modus-Portale reichen vom Boden bis zur Decke');
// Ganzer Lauf durch alle Modi lässt sich nachspielen (Determinismus)
{
  const items = [['B', 5, 1], ['F', 15, 1], ['W', 25, 1], ['R', 35, 1], ['P', 45, 1], ['X', 55, 1], ['C', 70, 1]];
  const lv = { map: [rowsWith(90, items)] };
  const lvl = E.parseLevel(lv);
  const s = E.createState();
  const t = [];
  let held = false, i = 0;
  while (!s.won && !s.dead && i < 20000) {
    const want = Math.floor(i / 37) % 3 === 0;
    if (want !== held) { t.push(i); held = want; }
    E.step(s, lvl, held, E.C.DT); s.events.length = 0; i++;
  }
  const rr = E.runReplay(lv, { h0: false, t });
  ok(s.won && rr.won && rr.steps === i, 'Lauf durch alle Modi ist nachspielbar (' + i + ' Schritte)');
}

// ---- Neue Ringe, Felder, Teleport, Säge ----
{
  const tap = (s) => (s.x > 6.0 && s.x < 6.05) || (s.x > 9.4 && s.x < 9.45);
  const g = run(rowsWith(40, [['g', 10, 2]]), 25, tap);
  ok(g.s.gs === -1 && g.s.y + 1 === E.C.ROOF, 'grüner Ring: Absprung und Schwerkraft dreht (landet an der Decke)');
  // schwarzer Ring: nach einem Sprung schneller wieder am Boden
  const land = (items) => { const lvl = E.parseLevel({ map: [rowsWith(40, items)] }); const st = E.createState(); let n = 0, jumped = false;
    while (st.x < 25) { const h = (st.x > 8 && st.x < 8.05) || (st.x > 9.4 && st.x < 9.45); E.step(st, lvl, h, E.C.DT); if (st.y > 0.5) jumped = true; if (jumped && st.y === 0) break; n++; } return st.x; };
  ok(land([['n', 10, 2]]) < land([]) - 0.8, 'schwarzer Ring drückt schnell nach unten (' + land([['n', 10, 2]]).toFixed(2) + ' statt ' + land([]).toFixed(2) + ')');
  const u = run(rowsWith(40, [['u', 8, 0]]), 20);
  ok(u.s.gs === -1 && u.s.y + 1 === E.C.ROOF, 'blaues Sprungfeld schickt an die Decke');
  const tp = run(rowsWith(40, [['T', 8, 1], ['t', 8, 7]]), 12);
  ok(tp.maxY > 6.5 && tp.maxY < 7.6 && !tp.s.dead, 'Teleport bringt auf die Höhe des Ausgangs (y=' + tp.maxY.toFixed(2) + ')');
  const tpNo = run(rowsWith(40, [['T', 8, 1]]), 12);
  ok(tpNo.maxY < 0.01, 'Teleport ohne Ausgang tut nichts');
  const saw = run(rowsWith(40, [['z', 10, 0]]), 20);
  ok(saw.s.dead, 'Sägeblatt ist tödlich');
  const sawOver = run(rowsWith(40, [['z', 10, 0]]), 20, (s) => s.x > 7.6 && s.x < 7.7);
  ok(!sawOver.s.dead, 'über das Sägeblatt springen geht');
}

// ---- Sprint-Ring, Doppel-Portal, Geschoss ----
{
  const tap = (s) => s.x > 6.0 && s.x < 6.05;
  // Ring bei x=10, y=2: antippen und halten = geradeaus; loslassen = fallen
  const at = (items, x, heldFn) => run(rowsWith(60, items), x, heldFn);
  const hold = (s) => tap(s) || s.x > 9.0;
  const a = at([['d', 10, 2]], 11, hold), b = at([['d', 10, 2]], 18, hold);
  ok(a.s.dash > 0 && a.s.vy === 0 && a.s.y > 0.3 && a.s.y === b.s.y, 'Sprint-Ring: beim Halten geradeaus (y=' + a.s.y.toFixed(2) + ')');
  const c = at([['d', 10, 2]], 18, (s) => tap(s) || (s.x > 9.0 && s.x < 12));
  ok(c.s.dash === 0 && c.s.y === 0 && !c.s.dead, 'Loslassen beendet den Sprint');
  // Höchstdauer: nach DASH_T fällt man, auch wenn man weiter hält
  let end = null;
  { const lvl = E.parseLevel({ map: [rowsWith(60, [['d', 10, 2]])] }); const s = E.createState(); let from = null;
    while (s.x < 50) { E.step(s, lvl, hold(s), E.C.DT); if (s.dash > 0 && from === null) from = s.time; if (from !== null && s.dash === 0) { end = s.time - from; break; } } }
  ok(end !== null && Math.abs(end - E.C.DASH_T) < 0.02, 'Sprint dauert höchstens ' + E.C.DASH_T + ' s (' + (end || 0).toFixed(2) + ')');
  const field = []; for (let x = 11; x < 21; x++) field.push(['^', x, 0], ['^', x, 1]);
  ok(at([['d', 10, 2]].concat(field), 24, (s) => tap(s) || (s.x > 9.0 && s.x < 21.4)).s.dead === false && at(field, 24, (s) => tap(s)).s.dead, 'mit dem Sprint-Ring kommt man über ein hohes Stachelfeld');
}
{
  const two = [['Z', 4, 1]];
  const r = run(rowsWith(40, two), 10);
  ok(r.s.twin && r.s.twin.gs === -1 && Math.abs(r.s.twin.y + 1 - E.C.ROOF) < 1e-9 && r.s.y === 0 && r.s.twin.x === r.s.x, 'Doppel-Portal: zweite Figur läuft an der Decke mit');
  const j = run(rowsWith(40, two), 9.2, (s) => s.x > 8 && s.x < 8.1);
  ok(j.s.y > 1 && Math.abs(j.s.y - (E.C.ROOF - 1 - j.s.twin.y)) < 1e-9, 'beide springen gleichzeitig, gespiegelt');
  ok(run(rowsWith(40, two.concat([['v', 12, 9]])), 16).s.dead, 'stirbt die zweite Figur, ist der Versuch vorbei');
  ok(!run(rowsWith(40, two.concat([['E', 10, 1], ['v', 14, 9]])), 18).s.dead, 'nach dem Einzel-Portal ist man wieder allein');
  const coin = run(rowsWith(40, two.concat([['c', 12, 9]])), 16);
  ok(coin.s.coins.size === 1, 'Münzen der zweiten Figur zählen');
  const fast = run(rowsWith(60, two.concat([['3', 12, 8]])), 25);
  ok(fast.s.speed === 1.3 && fast.s.twin.speed === 1.3 && fast.s.x === fast.s.twin.x, 'Tempo-Portal gilt für beide, sie bleiben nebeneinander');
  const st = run(rowsWith(40, two), 10).s, cl = E.cloneState(st);
  const lvl = E.parseLevel({ map: [rowsWith(40, two)] });
  for (let i = 0; i < 60; i++) E.step(cl, lvl, true, E.C.DT);
  ok(cl.twin !== st.twin && st.twin.x < cl.twin.x && cl.twin.coins === cl.coins && st.twin.y !== cl.twin.y, 'Checkpoint-Kopie enthält die zweite Figur unabhängig');
  const ship = run(rowsWith(60, [['S', 3, 1]].concat([['Z', 6, 1]])), 14, (s) => s.x > 7);
  ok(ship.s.vy > 0 && ship.s.twin.vy < 0 && Math.abs(ship.s.vy + ship.s.twin.vy) < 1e-9, 'Doppel-Rakete fliegt gespiegelt');
  ok(run(rowsWith(40, two.concat([['Z', 14, 1]])), 20).s.twin.twin === null, 'zweites Doppel-Portal macht keine dritte Figur');
}
// ---- Aufwind und Wechsel-Blöcke ----
{
  const field = (ch, x, y, w, h) => { const out = []; for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) out.push([ch, x + i, y + j]); return out; };
  const g = run(rowsWith(40, field('A', 8, 0, 5, 9)), 13);
  ok(g.maxY > 2.5 && !g.s.dead, 'Aufwind hebt den Würfel vom Boden (' + g.maxY.toFixed(2) + ')');
  ok(run(rowsWith(40, field('A', 8, 0, 5, 9)), 30).s.y === 0, 'danach fällt er wieder');
  const calm = run(rowsWith(60, [['S', 2, 1]]), 14, (s) => s.x < 9), wind = run(rowsWith(60, [['S', 2, 1]].concat(field('V', 9, 0, 6, 10))), 14, (s) => s.x < 9);
  ok(wind.s.y < calm.s.y - 0.3, 'Fallwind drückt die Rakete nach unten (' + wind.s.y.toFixed(2) + ' statt ' + calm.s.y.toFixed(2) + ')');
  const w1 = run(rowsWith(40, [['W', 2, 1]].concat(field('A', 8, 0, 5, 9))), 13), w0 = run(rowsWith(40, [['W', 2, 1]]), 13);
  ok(w1.s.y === w0.s.y, 'die Welle spürt den Wind nicht');
  // Wechsel-Blöcke
  ok(run(rowsWith(40, field('a', 12, 0, 2, 3)), 20).s.dead && !run(rowsWith(40, field('e', 12, 0, 2, 3)), 20).s.dead, 'am Anfang ist Farbe A fest, Farbe B durchlässig');
  const q = [['q', 6, 0]];
  ok(!run(rowsWith(40, q.concat(field('a', 12, 0, 2, 3))), 20).s.dead && run(rowsWith(40, q.concat(field('e', 12, 0, 2, 3))), 20).s.dead, 'Wechsel-Feld vertauscht die Farben');
  ok(!run(rowsWith(60, q.concat([['q', 9, 0]], field('e', 14, 0, 2, 3))), 25).s.dead, 'zweimal schalten hebt sich auf');
  const orb = run(rowsWith(60, [['w', 10, 2]].concat(field('a', 16, 0, 2, 3))), 24, (s) => (s.x > 6.0 && s.x < 6.05) || (s.x > 9.4 && s.x < 9.45));
  ok(orb.s.sw === 1 && orb.maxY > 2.6 && !orb.s.dead, 'Wechsel-Ring schaltet und springt (' + orb.maxY.toFixed(2) + ')');
  const two = run(rowsWith(60, [['Z', 3, 1], ['q', 10, 9]].concat(field('a', 16, 0, 2, 3))), 24);
  ok(!two.s.dead && two.s.sw === 1, 'die zweite Figur schaltet für beide');
  const land = run(rowsWith(60, field('a', 9, 0, 12, 1)), 15, (s) => s.x > 6.6 && s.x < 6.7);
  ok(land.s.onGround && Math.abs(land.s.y - 1) < 1e-9, 'auf festen Wechsel-Blöcken kann man laufen');
  const sp = run(rowsWith(40, [['P', 2, 1]].concat(field('e', 4, 5, 12, 1))), 12, (s) => s.x > 6 && s.x < 6.05);
  ok(sp.s.y + 1 === E.C.ROOF, 'die Spinne springt durch durchlässige Wechsel-Blöcke');
}
// ---- Bewegte Blöcke (Lifte) und Sägen ----
{
  const field = (ch, x, y, w, h) => { const out = []; for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) out.push([ch, x + i, y + j]); return out; };
  const hop = (x) => (s) => s.x > x && s.x < x + 0.1;
  const lv = E.parseLevel({ map: [rowsWith(60, field('M', 10, 0, 8, 1).concat(field('L', 30, 2, 4, 1), [['Y', 40, 0], ['Y', 42, 0], ['y', 50, 0]]))] });
  const at = (type, x) => lv.objects.find((o) => o.type === type && (x === undefined || o.x === x));
  ok(lv.objects.filter((o) => o.type === 'liftUp').every((o) => o.ax === 10) && at('sawUp', 40).ax === 40 && at('sawUp', 42).ax === 42, 'zusammenhängende Blöcke bewegen sich gemeinsam');
  ok(E.rise(at('liftUp'), 10) === 0 && E.rise(at('liftUp'), 18) === E.C.LIFT_H && Math.abs(E.rise(at('liftUp'), 26)) < 1e-9 && E.rise(at('liftDown'), 30) === E.C.LIFT_H && E.rise(at('liftUp'), -6) === 0, 'Lift: unten beim Erreichen, nach halbem Weg oben');
  // aufspringen, hochfahren, nie den Boden unter den Füssen verlieren
  const lift = E.parseLevel({ map: [rowsWith(60, field('M', 10, 0, 9, 1))] }), s = E.createState(); let air = 0, top = 0, on = 0;
  while (s.x < 18.8) { E.step(s, lift, hop(8)(s), E.C.DT); if (s.x > 12.5) { if (!s.onGround) air++; on++; top = Math.max(top, s.y); } }
  ok(on > 100 && air === 0 && top > 3.9 && !s.dead, 'auf dem Lift fährt man mit nach oben (y=' + top.toFixed(2) + ', ' + air + ' Schritte in der Luft)');
  const down = E.parseLevel({ map: [rowsWith(60, field('#', 4, 0, 5, 1).concat(field('#', 9, 0, 5, 2), field('#', 14, 0, 4, 4), field('L', 18, 0, 12, 1)))] }), d = E.createState(); let gap = 0;
  d.x = 14.5; d.y = 4; while (d.x < 26) { E.step(d, down, false, E.C.DT); if (d.x > 19.5 && !d.onGround) gap++; }
  ok(gap === 0 && !d.dead && d.y < 1.3, 'auch abwärts bleibt man auf dem Lift stehen (y=' + d.y.toFixed(2) + ', ' + gap + ' Schritte in der Luft)');
  const jump = run(rowsWith(60, field('M', 10, 0, 9, 1)), 17, (q) => hop(8)(q) || hop(14)(q));
  ok(jump.maxY > 4.2, 'vom fahrenden Lift kann man abspringen (' + jump.maxY.toFixed(2) + ')');
  ok(run(rowsWith(60, field('M', 10, 0, 4, 1)), 20).s.dead, 'gegen die Seite des Lifts laufen ist tödlich');
  // Decke: umgekehrte Schwerkraft fährt genauso mit
  const roof = E.parseLevel({ map: [rowsWith(60, [['U', 3, 1]].concat(field('L', 10, 6, 9, 1)))] }), r = E.createState(); let off = 0;
  while (r.x < 18) { E.step(r, roof, hop(7.6)(r), E.C.DT); if (r.x > 13 && r.x < 17 && !r.onGround) off++; }
  ok(!r.dead && off === 0, 'an der Unterseite des Lifts hängt man auch (y=' + r.y.toFixed(2) + ')');
  // Sägen: Y ist beim Vorbeilaufen unten (springen), y oben (drunter durch)
  ok(run(rowsWith(60, [['Y', 20, 0]]), 30).s.dead && !run(rowsWith(60, [['Y', 20, 0]]), 30, hop(17.6)).s.dead, 'Säge Y: unten, man muss springen');
  ok(!run(rowsWith(60, [['y', 20, 0]]), 30).s.dead && run(rowsWith(60, [['y', 20, 0]]), 30, hop(17.6)).s.dead, 'Säge y: saust herab, wer springt, trifft sie');
  // Endlos-Strecke und Nachspielen
  const rows = rowsWith(60, field('M', 10, 0, 8, 1).concat([['Y', 30, 0]])), endless = E.endlessLevel({ id: 'e' });
  E.extendLevel(endless, rowsWith(20, [])); E.extendLevel(endless, rows);
  ok(endless.objects.filter((o) => o.type === 'liftUp').every((o) => o.ax === 30), 'auch auf endlosen Strecken');
  const spot = (level, x0) => { const q = E.createState(); q.x = x0; const ys = []; while (q.x < x0 + 18) { E.step(q, level, q.x - x0 > 8 && q.x - x0 < 8.1, E.C.DT); ys.push(Math.round(q.y * 1e6)); } return ys.join(); };
  ok(spot(E.parseLevel({ map: [rows] }), 0) === spot(E.parseLevel({ map: [rowsWith(32, []), rows] }), 32), 'gleiches Verhalten an jeder Stelle im Level');
  // Von einem Lift wegfliegen, der hinterherkommt, darf nie töten (Rakete, Ufo, Schaukel; oben und unten)
  let died = 0, tries = 0;
  for (const mode of ['ship', 'ufo', 'swing', 'robot']) for (const mini of [1, 0.5]) for (const speed of [1, 1.3, 1.6]) for (const [ch, y0, gs] of [['M', 1, 1], ['L', 1, 1], ['M', 6, -1], ['L', 6, -1]]) for (let off = 1; off < 15; off += 0.7) {
    const wide = E.parseLevel({ map: [rowsWith(60, field(ch, 10, y0 === 1 ? 0 : 6, 22, 1))] }), q = E.createState(), o = wide.objects[0];
    Object.assign(q, { x: 10 + off, mode, size: mini, speed, gs, prevHeld: gs === -1 && mode === 'ship', onGround: false });
    q.y = gs === 1 ? E.boxAt(o, q.x)[3] : E.boxAt(o, q.x)[1] - mini;
    if (mode === 'ship') q.gs = 1;
    const on = mode === 'ship' ? gs === -1 : false;                       // Rakete: oben kleben = halten
    for (let i = 0; i < 24; i++) E.step(q, wide, on, E.C.DT);
    if (q.dead) continue;
    tries++;
    for (let i = 0; i < 90 && !q.dead && q.x < 31; i++) E.step(q, wide, mode === 'swing' ? i === 0 : mode === 'ship' ? !on : i < 30, E.C.DT);
    if (q.dead) died++;
  }
  ok(tries > 500 && died === 0, 'wegfliegen von einem Lift, der hinterherkommt, tötet nie (' + died + ' von ' + tries + ')');
  const squash = E.parseLevel({ map: [rowsWith(60, field('M', 10, 6, 12, 1))] }), sq = E.createState(); let inside = 0;
  Object.assign(sq, { x: 11, y: 9, mode: 'ship', onGround: false });
  while (!sq.dead && sq.x < 21) { E.step(sq, squash, true, E.C.DT); if (!sq.dead && E.boxAt(squash.objects[0], sq.x)[3] - sq.y > 0.35) inside++; }
  ok(sq.dead && inside === 0, 'zwischen Lift und Decke wird man zerquetscht, statt im Block weiterzuleben');
  const kept = E.cloneState(s); E.step(kept, lift, false, E.C.DT); ok(kept.y !== undefined && s.ride && kept !== s, 'Checkpoint-Kopie merkt sich den Lift');
}
ok(run(rowsWith(40, [['Q', 10, 0]]), 20).s.dead && !run(rowsWith(40, [['Q', 10, 3]]), 20).s.dead, 'Geschoss trifft nur auf seiner Höhe');

// Wasser und Luftblasen (Welt 9)
{
  const evs = (items, untilX, keys, cols) => {
    const lvl = E.parseLevel({ map: [rowsWith(cols || 80, items)] }), s = E.createState(), log = [];
    let top = 0, sink = 0;
    while (s.x < untilX && !s.dead && !s.won) { E.step(s, lvl, keys ? keys(s) : false, E.C.DT); s.events.forEach((e) => log.push(e)); s.events.length = 0; top = Math.max(top, s.y); if (s.twin) { s.twin.events.forEach((e) => log.push('2' + e)); s.twin.events.length = 0; } sink = Math.min(sink, s.vy); }
    return { s, log, top, sink };
  };
  const tap = (x) => (s) => s.x > x && s.x < x + 0.3;
  const air = evs([], 60, tap(20)), sea = evs([['h', 5, 9]], 60, tap(20));
  ok(sea.top > air.top + 0.6 && sea.top < 3.1 && sea.sink >= -E.C.WATER_MAX - 1e-9, 'im Wasser springt man höher und sinkt langsam (' + sea.top.toFixed(2) + ' statt ' + air.top.toFixed(2) + ' Kacheln)');
  ok(sea.log.filter((e) => e === 'splash').length === 1 && evs([['h', 5, 9], ['i', 40, 0]], 60).log.filter((e) => e === 'splash').length === 2, 'Eintauchen und Auftauchen werden je einmal gemeldet');
  ok(evs([['h', 5, 9], ['i', 15, 0]], 60, tap(20)).top === air.top, 'nach dem Wasser ist alles wie vorher');
  const low = evs([['h', 5, 1]], 60, tap(20));
  ok(low.top > air.top * 0.7 && low.top < sea.top && low.log.filter((e) => e === 'splash').length === 3, 'flaches Wasser: oben springt man heraus (' + low.top.toFixed(2) + ')');
  ok(evs([['h', 5, 1], ['h', 12, 9]], 14).s.wl === 10, 'der Wasserstand kann steigen');
  // Blasen
  const ride = evs([['O', 20, 0]], 60), pop = evs([['O', 20, 0]], 60, tap(25));
  ok(ride.log.join() === 'bubble,pop' && ride.top > 7 && ride.top < 8.2, 'eine Blase trägt hinauf und platzt von selbst (' + ride.top.toFixed(1) + ')');
  ok(pop.log.join() === 'bubble,pop' && pop.top < ride.top && pop.top > 5, 'antippen lässt sie platzen, dabei springt man ab (' + pop.top.toFixed(1) + ')');
  ok(evs([['O', 20, 0]], 60, (s) => s.x > 18.4).log.filter((e) => e === 'bubble').length === 1 && evs([['O', 20, 0]], 24, (s) => s.x > 18.4).s.bub > 0, 'gehaltene Taste lässt die Blase nicht platzen');
  const roof = evs([['O', 20, 0]].concat(Array.from({ length: 14 }, (_, k) => ['#', 22 + k, 4])), 34);
  ok(!roof.s.dead && roof.top <= 3 + 1e-9 && roof.log.join() === 'bubble,pop', 'stösst die Blase oben an, platzt sie, ohne dass man stirbt');
  ok(evs([['O', 20, 0], ['^', 26, 3], ['^', 27, 4]], 60).s.dead, 'Stacheln treffen auch in der Blase');
  ok(evs([['O', 20, 0], ['S', 23, 1]], 24).s.bub === 0, 'ein Modus-Portal beendet die Blase');
  const both = evs([['h', 2, 9], ['Z', 5, 1], ['O', 20, 0], ['O', 20, 9]], 24);
  ok(both.s.bub > 0 && both.s.twin.bub > 0 && both.s.twin.wl === 10 && both.s.twin.y < 7, 'zwei Figuren: Wasser und Blasen gelten für beide');
  for (const m of ['S', 'B', 'F', 'W', 'R', 'P', 'X']) { const r = evs([['h', 3, 9], [m, 8, 1], ['i', 50, 0]], 60, (s) => Math.floor(s.x) % 7 < 2); if (r.s.dead || !isFinite(r.s.y)) ok(false, 'Figur ' + m + ' im Wasser'); }
  // Kopie (Checkpoint) mitten in der Blase läuft gleich weiter
  const lvl = E.parseLevel({ map: [rowsWith(80, [['h', 3, 9], ['O', 20, 0]])] }), a = E.createState(); while (a.x < 23) { E.step(a, lvl, false, E.C.DT); a.events.length = 0; }
  const b = E.cloneState(a); for (let i = 0; i < 400; i++) { E.step(a, lvl, i > 90 && i < 99, E.C.DT); E.step(b, lvl, i > 90 && i < 99, E.C.DT); } ok(a.y === b.y && a.wl === b.wl && a.bub === b.bub, 'Checkpoint mitten in der Blase rechnet gleich weiter');
}

// Nachspielen mit neuen Objekten
const lv = { map: [rowsWith(60, [['3', 4, 1], ['p', 14, 0], ['c', 25, 2], ['K', 30, 1], ['c', 40, 1], ['N', 45, 1], ['c', 50, 2]])] };
const rr = E.runReplay(lv, { h0: false, t: [] });
ok(rr.won, 'Level mit neuen Objekten lässt sich nachspielen');
{
  const lv2 = { map: [rowsWith(90, [['Z', 5, 1], ['B', 20, 1], ['S', 40, 1], ['E', 60, 1], ['D', 62, 1], ['C', 64, 1], ['d', 70, 2]])] };
  const lvl = E.parseLevel(lv2), s = E.createState(), t = [];
  let held = false, i = 0;
  while (!s.won && !s.dead && i < 20000) { const want = Math.floor(i / 41) % 3 === 0; if (want !== held) { t.push(i); held = want; } E.step(s, lvl, held, E.C.DT); s.events.length = 0; i++; }
  const r2 = E.runReplay(lv2, { h0: false, t });
  ok(s.won && r2.won && r2.steps === i, 'Lauf mit zwei Figuren und Sprint-Ring ist nachspielbar (' + i + ' Schritte)');
}

// Fremde Effekt-Daten (Online-Level): Unsinn fliegt raus, ohne Fehler zu werfen
{
  const odd = { toString: 0, valueOf: 0 };
  const out = E.cleanExtras([{ x: odd, y: 1, t: 'zoom' }, { x: 3, y: 1, t: 'zoom', p: { zoom: odd, dur: [2] } }, { x: 4, y: 1, t: 'constructor' }, { x: 5, y: 1, t: odd }, null, 7]);
  ok(out.length === 1 && out[0].p.zoom === E.fxDefaults('zoom').zoom, 'absurde Effekt-Daten werden sauber aussortiert');
}
// ----- Weltall: schwerelos, Sterne, Schlüssel und Tore -----
{
  const tap = (xs) => (s) => xs.some((x) => s.x >= x && s.x < x + 0.12);
  // schwerelos: abheben, an der Decke und am Boden abprallen, nach dem Ende wieder fallen
  const lvl = E.parseLevel({ map: [rowsWith(90, [['0', 5, 0], ['9', 60, 0]])] });
  const s = E.createState(), seen = { bounce: 0, high: 0 }; let vs = new Set();
  while (s.x < 59) { E.step(s, lvl, false, E.C.DT); s.events.forEach((e) => { if (e === 'bounce') seen.bounce++; }); s.events.length = 0; seen.high = Math.max(seen.high, s.y); if (s.x > 6) vs.add(Math.abs(s.vy)); }
  ok(seen.high === E.C.ROOF - 1 && seen.bounce >= 3 && vs.size === 1 && !s.onGround, 'schwerelos treibt man gleichmässig und prallt an Boden und Decke ab (' + seen.bounce + ' Mal)');
  while (s.x < 75) { E.step(s, lvl, false, E.C.DT); s.events.length = 0; }
  ok(s.zg === 0 && s.y === 0 && s.onGround, 'am Ende der Zone fällt man wieder auf den Boden');
  const up = run(rowsWith(60, [['0', 5, 0]]), 11).s, flip = run(rowsWith(60, [['0', 5, 0]]), 11, tap([9])).s;
  ok(up.zg === 1 && flip.zg === -1 && flip.y < up.y - 1, 'antippen kehrt die Richtung um');
  ok(run(rowsWith(60, [['0', 5, 0]]), 11, (q) => q.x > 8.9).s.zg === -1, 'halten kehrt nur einmal um');
  const blk = []; for (let x = 9; x < 20; x++) blk.push(['#', x, 6]);
  ok(run(rowsWith(60, [['0', 5, 0]].concat(blk)), 19).s.y <= 5 && !run(rowsWith(60, [['0', 5, 0]].concat(blk)), 19).s.dead, 'auch an der Unterseite von Blöcken prallt man ab');
  ok(run(rowsWith(60, [['0', 5, 0], ['v', 17, 9], ['v', 18, 9], ['v', 19, 9]]), 30).s.dead, 'Stacheln tun auch schwerelos weh');

  // Sterne: ein Tipp in der Luft springt nochmals, einer pro Stern
  const jump2 = (stars, xs) => run(rowsWith(60, stars.map((x) => ['s', x, 0])), 40, tap(xs));
  const one = jump2([], [10, 11.8]), two = jump2([5], [10, 11.8]), three = jump2([5, 6], [10, 11.8, 13.6]);
  ok(two.maxY > one.maxY + 1 && three.maxY > two.maxY + 0.8, 'Stern-Sprung in der Luft (' + [one, two, three].map((r) => r.maxY.toFixed(2)).join(' < ') + ')');
  ok(two.s.star === 0 && jump2([5], [10]).s.star === 1, 'jeder Extra-Sprung kostet einen Stern, normale Sprünge nicht');
  ok(jump2([4, 5, 6, 7, 8], []).s.star === E.C.STAR_MAX, 'höchstens drei Sterne');
  ok(jump2([5], [10, 14.25]).s.star === 1, 'kurz vor der Landung getippt: normaler Sprung, der Stern bleibt');
  ok(run(rowsWith(60, [['s', 5, 0], ['o', 12, 2]]), 40, tap([10, 12.1])).s.star === 1, 'ein Ring geht vor');
  const plat = [['s', 5, 0]]; for (let x = 13; x < 24; x++) plat.push(['#', x, 0], ['#', x, 1]);
  ok(run(rowsWith(60, plat), 22, tap([10, 12.7])).s.star === 1, 'auch kurz vor der Landung auf einem Block bleibt der Stern');

  // Schlüssel und Tore
  const gate = (x) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((y) => ['G', x, y]);
  ok(run(rowsWith(60, [['k', 10, 3]].concat(gate(20))), 30).s.dead, 'ohne Schlüssel bleibt das Tor zu');
  ok(!run(rowsWith(60, [['k', 10, 0]].concat(gate(20))), 30).s.dead, 'mit Schlüssel ist es offen');
  ok(run(rowsWith(80, [['k', 10, 0], ['k', 25, 4]].concat(gate(20), gate(35))), 50).s.dead && !run(rowsWith(80, [['k', 10, 0], ['k', 25, 0]].concat(gate(20), gate(35))), 50).s.dead, 'jedes Tor braucht den Schlüssel davor');
  ok(!run(rowsWith(60, gate(20)), 30).s.dead, 'ein Tor ohne Schlüssel davor steht offen (kein unlösbares Level)');
  ok(!run(rowsWith(80, [['Z', 5, 5], ['k', 14, 9]].concat(gate(24))), 34).s.dead, 'zwei Figuren: ein Schlüssel gilt für beide');
  // endlose Strecke: Schlüssel im einen Stück, Tor im nächsten
  const inf = E.endlessLevel({ id: 'x' }); E.extendLevel(inf, rowsWith(20, [['k', 10, 5]])); E.extendLevel(inf, rowsWith(20, gate(5)));
  ok(inf.objects.filter((o) => o.type === 'gate').every((o) => o.need === inf.objects.find((q) => q.type === 'key').id + 1), 'Tore finden ihren Schlüssel auch über Stücke hinweg');
}
console.log(failed ? failed + ' Test(s) fehlgeschlagen' : 'Alle Objekt-Tests bestanden');
process.exit(failed ? 1 : 0);
