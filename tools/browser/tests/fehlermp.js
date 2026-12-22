// Behobene Mehrspieler-Fehler (5.2)
'use strict';
const { until, wait } = require('../env.js');
module.exports = async (t) => {
  const { env } = t;
  const small = { viewport: { width: 640, height: 360 } }, pages = [];
  for (const name of ['Host', 'Anna', 'Ben']) {
    const p = await env.open(await env.device(small));
    await p.evaluate((n) => { NeonHop.save.name = n; NeonHop.save.nameTyped = true; NeonHop.writeSave(); window.said = []; const el = document.getElementById('toast'); new MutationObserver(() => window.said.push(el.textContent)).observe(el, { childList: true }); }, name);
    pages.push(p);
  }
  const [host, a, b] = pages;
  const tap = (p, id) => p.evaluate((i) => document.getElementById(i).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })), id);
  const hidden = (p, id) => p.evaluate((i) => document.getElementById(i).classList.contains('hidden'), id);
  const finish = (p) => p.evaluate(() => { const g = NeonHop.game; g.state = Engine.createState(); g.state.x = g.level.length - 3; g.deathTimer = 0; });
  const wins = (p) => p.evaluate(() => NeonHop.stats.raceWins);

  // 1. „Zurück“ während des Verbindens: kein Raum im Hintergrund
  await host.click('#mpBtn');
  await host.evaluate(() => { document.getElementById('mpCreate').click(); document.getElementById('mpBack').click(); });
  await wait(900);
  t.eq(await host.evaluate(() => [NeonHop.mp.inRoom, NeonHop.mp.busy, window.Net.connected]), [false, false, false], '„Zurück“ bricht das Erstellen des Raums ab');

  // 2. Gast sitzt im Infinity-Ergebnis bzw. im Editor, wenn der Host startet
  await host.click('#mpBtn'); await host.click('#mpCreate');
  const code = await until(() => host.evaluate(() => NeonHop.mp.code), 6000, 'Raum nach dem Abbruch');
  for (const p of [a, b]) await p.evaluate((k) => NeonHop.joinRoom(k), code);
  await until(() => host.evaluate(() => NeonHop.mp.players.length === 3), 6000, 'drei Spieler');
  await a.evaluate(() => { document.getElementById('mpBack').click(); NeonHop.startInfinity(); NeonHop.game.state.dead = true; NeonHop.game.deathTimer = 0.01; NeonHop.game.infinite.distance = 5; });
  await until(async () => !(await hidden(a, 'infResult')), 4000, 'Ergebnis offen');
  await b.evaluate(() => { document.getElementById('mpBack').click(); document.getElementById('cmBtn').click(); document.getElementById('cmTabMine').click(); document.getElementById('cmNew').click(); });
  await until(async () => !(await hidden(b, 'editor')), 3000, 'Editor offen');
  await host.evaluate(() => { NeonHop.mp.level = 0; document.getElementById('mpLvlNext').click(); document.getElementById('mpModeGo').click(); });
  await host.click('#mpStart2');
  for (const p of [a, b]) await until(() => p.evaluate(() => NeonHop.game.scene === 'play' && NeonHop.game.race && NeonHop.game.levelIndex === 1), 5000, 'im Rennen');
  t.ok((await hidden(a, 'infResult')) && (await hidden(b, 'editor')) && await b.evaluate(() => NeonHop.game.groundOverride === null), 'offene Fenster verdecken das Rennen nicht');

  // 3. Host erfährt, wer im Ziel ist; Siege zählen einmal; „Weiterspielen“ bleibt im selben Level
  await wait(3300);
  await finish(a);
  await until(() => host.evaluate(() => window.said.some((x) => /^Anna ist im Ziel/.test(x))), 5000, 'Host sieht Anna im Ziel');
  t.ok(true, 'der Host sieht, wer im Ziel ist');
  await until(async () => !(await hidden(a, 'finishBar')), 5000, 'Leiste nach dem Ziel');
  await tap(host, 'mpToLobby');
  await until(() => host.evaluate(() => NeonHop.game.scene === 'menu'), 3000);
  await host.evaluate(() => { NeonHop.mp.level = 0; document.getElementById('mpLvlPrev').click(); });    // Infinity für das nächste Rennen
  await until(() => a.evaluate(() => NeonHop.mp.level === -1), 3000, 'neue Auswahl beim Gast');
  await tap(a, 'mpAgain');
  await wait(300);
  t.ok(await a.evaluate(() => NeonHop.game.scene === 'play' && NeonHop.game.levelIndex === 1), '„Weiterspielen“ bleibt im selben Level, auch wenn der Host schon anders wählt');
  await finish(a);
  await until(async () => !(await hidden(a, 'finishBar')), 6000, 'zweites Mal im Ziel');
  t.eq(await wins(a), 1, 'ein Rennen zählt höchstens einen Sieg');
  for (const p of [a, b]) await tap(p, 'mpToLobby');

  // 4. „Rennen endet beim Ersten“: nur einer gewinnt, auch wenn zwei fast gleichzeitig ankommen
  await host.evaluate(() => { NeonHop.mp.level = 0; document.getElementById('mpLvlNext').click(); document.getElementById('mpModeEnd').click(); });
  await wait(300);
  await host.click('#mpStart2');
  await until(() => b.evaluate(() => NeonHop.game.scene === 'play' && NeonHop.game.race), 5000, 'zweites Rennen');
  await wait(3300);
  const before = await Promise.all(pages.map(wins));
  await Promise.all([finish(host), finish(b)]);
  await until(() => host.evaluate(() => NeonHop.game.scene === 'menu'), 7000, 'zurück in der Lobby');
  await until(() => b.evaluate(() => NeonHop.game.scene === 'menu'), 7000);
  const after = await Promise.all(pages.map(wins));
  t.eq(after.reduce((x, y) => x + y, 0) - before.reduce((x, y) => x + y, 0), 1, 'Rennen bis zum Ersten: genau ein Sieg');

  // 5. Infinity-Rennen: Host schon in der Lobby, der Letzte fliegt raus -> das Rennen endet trotzdem
  await host.evaluate(() => { NeonHop.mp.level = 0; document.getElementById('mpLvlPrev').click(); });
  await wait(300);
  await host.click('#mpStart2');
  await until(() => b.evaluate(() => NeonHop.game.scene === 'play' && !!NeonHop.game.infinite), 5000, 'Infinity-Rennen');
  await wait(3300);
  await b.evaluate(() => { const s = Engine.step; Engine.step = (st, ...r) => { s(st, ...r); if (st.dead) { st.dead = false; st.events = st.events.filter((e) => e !== 'die'); } return st; }; });
  await tap(host, 'mpToLobby').catch(() => {});
  await host.evaluate(() => { if (NeonHop.game.scene === 'play') { document.getElementById('pauseBtn').click(); document.getElementById('menuBtn').click(); } });
  await until(() => a.evaluate(() => NeonHop.game.state.dead), 25000, 'Anna ist raus');
  await b.context().close();
  await until(() => a.evaluate(() => NeonHop.game.scene === 'menu'), 9000, 'Rennen zu Ende');
  t.ok(true, 'Infinity-Rennen endet, auch wenn der letzte Läufer die Verbindung verliert');

  // Weitere Rennen zu zweit
  const c = await env.open(await env.device(small));
  await c.evaluate(() => { NeonHop.save.name = 'Cleo'; NeonHop.save.nameTyped = true; NeonHop.writeSave(); });
  await c.evaluate((k) => NeonHop.joinRoom(k), code);
  await until(() => host.evaluate(() => NeonHop.mp.players.some((p) => p.name === 'Cleo')), 6000, 'Cleo ist da');
  // Design und Name im Raum ändern: die anderen sehen es
  await c.evaluate(() => { document.getElementById('mpBack').click(); document.getElementById('designBtn').click(); const s = [...document.querySelectorAll('#dsColors .swatch:not(.locked), #designs .swatch:not(.locked)')]; s[3].click(); document.getElementById('dsDone').click(); });
  await until(() => a.evaluate(() => (NeonHop.mp.players.find((p) => p.name === 'Cleo') || {}).color === 3), 5000, 'neue Farbe bei Anna');
  t.ok(true, 'neues Design im Raum kommt bei allen an');
  // Ergebnis kommt erst, wenn die Gewinnerin schon in der Lobby ist; im Countdown pausiert: nur ein Sieg
  await host.evaluate(() => { NeonHop.mp.level = 0; document.getElementById('mpLvlNext').click(); document.getElementById('mpModeGo').click(); });
  await wait(300);
  const w0 = await Promise.all([host, a, c].map(wins));
  await host.click('#mpStart2');
  await until(() => c.evaluate(() => NeonHop.game.scene === 'play' && NeonHop.game.race), 5000, 'Rennen zu dritt');
  await a.evaluate(() => document.getElementById('pauseBtn').click());
  await until(() => host.evaluate(() => NeonHop.game.countdown === 0), 9000, 'los');
  await finish(host);
  await until(() => host.evaluate(() => NeonHop.mp.finishedMs !== null), 6000, 'Host im Ziel');
  await a.evaluate(() => document.getElementById('resumeBtn').click());
  await until(() => a.evaluate(() => NeonHop.game.countdown === 0), 9000, 'Anna los');
  await finish(a); await finish(c);
  await until(() => host.evaluate(() => NeonHop.mp.results.length === 3), 9000, 'alle im Ziel');
  await wait(400);
  const w1 = await Promise.all([host, a, c].map(wins));
  t.eq(w1.map((x, i) => x - w0[i]), [1, 0, 0], 'im Countdown pausiert: die Uhr läuft weiter, nur der Erste gewinnt');
  for (const p of [host, a, c]) await tap(p, 'mpToLobby');
  // Infinity: „fin“ geht verloren und ein Gast mit alter Version läuft nicht mit – das Rennen endet trotzdem
  await host.evaluate(() => { NeonHop.mp.level = 0; document.getElementById('mpLvlPrev').click(); });
  await wait(300);
  await c.evaluate(() => { const send = window.Net.send; window.Net.send = (m, e) => { if (m && (m.t === 's' || m.t === 'fin')) return; send(m, e); }; });      // schickt nichts, wie eine alte Version
  await a.evaluate(() => { const send = window.Net.send; let lost = 0; window.Net.send = (m, e) => { if (m && m.t === 'fin' && lost++ < 1) return; send(m, e); }; });
  await host.click('#mpStart2');
  await until(() => a.evaluate(() => NeonHop.game.scene === 'play' && !!NeonHop.game.infinite), 5000, 'Infinity zu dritt');
  await until(() => a.evaluate(() => NeonHop.game.scene === 'menu' && NeonHop.mp.results.length >= 2), 40000, 'Infinity-Rennen endet');
  t.ok(true, 'Infinity-Rennen endet, auch wenn ein Ergebnis verloren geht oder jemand gar nicht mitläuft');
  await c.context().close();

  // 6. Allein spielen, während der Raum offen ist: bricht der Server weg, läuft der Lauf weiter
  await a.evaluate(() => { document.getElementById('mpBack').click(); NeonHop.startLevel(0, true); window.said.length = 0; });
  await env.stopServer();
  await until(() => a.evaluate(() => window.said.some((x) => /Verbindung/.test(x))), 6000, 'Hinweis');
  t.ok(await a.evaluate(() => NeonHop.game.scene === 'play' && document.getElementById('mp').classList.contains('hidden')), 'Verbindung weg: wer allein spielt, spielt weiter');
};
