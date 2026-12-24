// Geist vom eigenen Bestlauf, Laden, Boss-Rush
'use strict';
const { until, wait } = require('../env.js');
const { solve } = require('../../verify-levels.js');
const LEVELS = require('../../../js/levels.js');
module.exports = async (t) => {
  const { env } = t;
  const ctx = await env.device({ viewport: { width: 960, height: 540 } }), p = await env.open(ctx);
  const txt = (id) => p.evaluate((i) => document.getElementById(i).textContent, id);
  // nur die eigene Figur unsterblich machen, nicht den Geist
  await p.evaluate(() => {
    const st = Engine.step; window.god = false;
    Engine.step = (s, l, h, dt) => { st(s, l, h, dt); if (window.god && s === NeonHop.game.state && s.dead) { s.dead = false; if (s.twin) s.twin.dead = false; s.events = s.events.filter((e) => e !== 'die'); } return s; };
  });

  // ----- Geist: erster Lauf scheitert, der zweite kommt weiter -----
  const far = LEVELS.findIndex((d) => d.id === 'erster-sprung');
  const sol = solve(LEVELS[far]);
  await p.evaluate((i) => { NeonHop.startLevel(i, false); }, far);
  t.ok(await p.evaluate(() => NeonHop.game.ghost === null), 'ohne früheren Lauf kein Geist');
  // Lauf mit den Tasten der Lösung bis zur Hälfte, dann Schluss
  const cut = sol.t.filter((n) => n < 240 * 9);
  await p.evaluate(([h0, k]) => { const g = NeonHop.game; g.rec = { h0, last: k.length % 2 ? !h0 : h0, steps: 5000, t: k }; g.state.x = 95; NeonHop.goMenu(); }, [sol.h0, cut]);
  t.ok(await p.evaluate(() => { const g = NeonHop.ghosts['erster-sprung']; return !!g && !g.w && g.x === 95 && !!JSON.parse(localStorage.getItem('neonhop.ghosts.v1'))['erster-sprung']; }), 'verlassener Lauf wird zum Geist und gespeichert');
  await p.evaluate((i) => { window.god = true; NeonHop.startLevel(i, false); }, far);
  await until(() => p.evaluate(() => NeonHop.game.state.x > 30), 12000, 'unterwegs');
  t.ok(await p.evaluate(() => { const q = NeonHop.game.ghost; return q && !q.s.dead && Math.abs(q.s.x - NeonHop.game.state.x) < 0.01; }), 'der Geist läuft genau neben einem mit');
  await t.shot(p, 'geist');
  await until(() => p.evaluate(() => NeonHop.game.ghost.s.dead), 20000, 'Geist bleibt hängen');
  await until(async () => /Weiter als dein Geist/.test(await txt('toast')), 3000, 'Meldung');
  t.eq(await p.evaluate(() => [NeonHop.extra.records, !!NeonHop.stats.ach['geist-1'] || NeonHop.extra.records === 1]), [1, true], 'weiter als der Geist: gemeldet und gezählt');

  // ----- Ziel: Rekord mit möglichst wenig Tippern -----
  const finish = async (keys) => {
    await p.evaluate(([i, h0, k]) => { NeonHop.startLevel(i, false); const g = NeonHop.game; g.rec = { h0, last: k.length % 2 ? !h0 : h0, steps: 9000, t: k }; g.state.x = g.level.length - 3; }, [far, sol.h0, keys]);
    await until(() => p.evaluate(() => !document.getElementById('win').classList.contains('hidden')), 8000, 'Ziel');
  };
  const taps = sol.h0 ? 1 + Math.floor(sol.t.length / 2) : Math.ceil(sol.t.length / 2);
  const more = sol.t.concat([sol.t[sol.t.length - 1] + 400, sol.t[sol.t.length - 1] + 410]);
  await finish(more);
  t.ok(new RegExp('Dein Rekord: ' + (taps + 1) + ' Tipper').test(await txt('winRec')), 'erster Lauf im Ziel setzt den Rekord (' + await txt('winRec') + ')');
  await finish(sol.t);
  t.ok(new RegExp('Neuer Rekord: ' + taps + ' Tipper \\(vorher ' + (taps + 1)).test(await txt('winRec')), 'weniger Tipper = neuer Rekord');
  await finish(more);
  t.ok(new RegExp((taps + 1) + ' Tipper · dein Rekord: ' + taps).test(await txt('winRec')), 'schlechterer Lauf ersetzt den Rekord nicht');
  // der gespeicherte Geist kommt wirklich ins Ziel
  t.ok(await p.evaluate((i) => { const g = NeonHop.ghosts['erster-sprung']; let n = 0; const s = g.t.split(',').map((x) => (n += parseInt(x, 36))); return Engine.runReplay(LEVELS[i], { h0: g.h, t: s }).won; }, far), 'der gespeicherte Lauf schafft das Level beim Nachspielen');
  await p.evaluate(() => { NeonHop.goMenu(); });
  t.ok(await p.evaluate((n) => document.querySelector('#levels .card .progress-label b').textContent === '100% · ' + n + ' Tipper', taps), 'Rekord steht auf der Karte');
  await p.reload(); await p.waitForFunction(() => window.NeonCommunity);
  await p.evaluate((i) => NeonHop.startLevel(i, false), far);
  t.ok(await p.evaluate(() => !!NeonHop.game.ghost && NeonHop.game.ghost.g.w), 'nach dem Neuladen ist der Geist noch da');
  await p.click('#pauseBtn'); await p.click('#ghostBtn');
  t.eq(await p.evaluate(() => [NeonHop.game.ghost, JSON.parse(localStorage.getItem('neonhop.extra.v1')).ghostOff]), [null, true], 'Geist lässt sich ausschalten');
  await p.click('#ghostBtn');
  await p.evaluate((i) => { NeonHop.startLevel(i, true); }, far);
  t.ok(await p.evaluate(() => NeonHop.game.ghost === null), 'in der Übung kein Geist');
  // kaputte und veraltete Geister
  await p.evaluate(() => { NeonHop.ghosts['sonnenpfad'] = { h: false, t: '10,5', n: 1, x: 300, w: false, m: 5 }; NeonHop.startLevel(1, false); });
  t.ok(await p.evaluate(() => NeonHop.game.ghost === null), 'Geist zu einem geänderten Level wird nicht gezeigt');
  await p.evaluate(() => { NeonHop.goMenu(); localStorage.setItem('neonhop.ghosts.v1', '{"a b":1,"x":{"t":"<b>"},"y":{"t":5},"z":null}'); localStorage.setItem('neonhop.extra.v1', '[1,2]'); });
  await p.reload(); await p.waitForFunction(() => window.NeonCommunity);
  t.eq(await p.evaluate(() => [Object.keys(NeonHop.ghosts).length, NeonHop.extra.rush, Object.keys(NeonHop.extra.own).length]), [0, 0, 0], 'kaputte Daten werden verworfen');

  // ----- Laden -----
  await p.evaluate(() => { LEVELS.slice(0, 12).forEach((d) => { NeonHop.save.levels[d.id] = { best: 100, practice: 0, attempts: 1, coins: [0, 1, 2], done: true }; }); NeonHop.stats.tasks = 2; NeonHop.stats.bosses = 1; NeonHop.writeSave(); NeonHop.writeStats(); NeonHop.checkAch(); NeonHop.goMenu(); });
  t.eq(await txt('shopBal'), '44', 'Guthaben: 36 Münzen + 2 Aufgaben + 1 Boss');
  await p.click('#shopBtn');
  const item = (key) => p.locator('#shList [data-key="' + key + '"]');
  await item('face43').click();
  t.ok(/fehlen noch 16 Münzen/.test(await txt('toast')) && await p.evaluate(() => Object.keys(NeonHop.extra.own).length === 0), 'zu teuer: wird nicht gekauft');
  await item('face37').click();
  t.ok(await p.evaluate(() => !NeonHop.extra.own.face37), 'einmal tippen fragt nur nach');
  await t.shot(p, 'laden');
  await item('face37').click();
  t.eq(await p.evaluate(() => [NeonHop.extra.own.face37, NeonHop.save.icon, document.getElementById('shLeft').textContent]), [1, 37, '24'], 'gekauft, angezogen, Münzen abgezogen');
  await item('color26').click(); await item('color26').click();
  await p.click('#shClose');
  t.eq(await txt('shopBal'), '14', 'Guthaben im Menü stimmt');
  await p.click('#designBtn');
  t.ok(await p.locator('#dsFaces .ds-item:not(.own)').nth(37).evaluate((e) => !e.classList.contains('locked') && e.classList.contains('on')), 'Gekauftes ist in den Designs frei');
  await p.locator('#dsFaces .ds-item:not(.own)').nth(38).click();
  t.ok(await p.evaluate(() => !document.getElementById('shop').classList.contains('hidden') && document.getElementById('designs').classList.contains('hidden')), 'Gesperrtes aus dem Laden öffnet den Laden');
  await p.click('#shClose');
  await p.reload(); await p.waitForFunction(() => window.NeonCommunity);
  t.eq(await p.evaluate(() => [NeonHop.save.icon, NeonHop.save.color, NeonHop.wallet().left]), [37, 26, 14], 'Einkäufe bleiben nach dem Neuladen');
  // zweiter Tab mit altem Stand überschreibt nichts
  const q = await env.open(ctx);
  await q.evaluate(() => { NeonHop.extra.own = { trail14: 1 }; NeonHop.extra.rush = 3; NeonHop.writeExtra(); });
  t.eq(await q.evaluate(() => { const e = JSON.parse(localStorage.getItem('neonhop.extra.v1')); return [Object.keys(e.own).sort(), e.rush]; }), [['color26', 'face37', 'trail14'], 3], 'zwei Tabs: Einkäufe beider bleiben');
  await q.close();

  // ----- Boss-Rush -----
  t.eq(await p.evaluate(() => NeonHop.extra.rush), 3, 'der erste Tab übernimmt den Bestwert des zweiten');
  await p.evaluate(() => { NeonHop.extra.rush = 0; localStorage.removeItem('neonhop.extra.v1'); NeonHop.writeExtra(); const st = Engine.step; window.god = true; Engine.step = (s, l, h, dt) => { st(s, l, h, dt); if (window.god && s === NeonHop.game.state && s.dead) { s.dead = false; if (s.twin) s.twin.dead = false; s.events = s.events.filter((e) => e !== 'die'); } return s; }; });
  const before = await p.evaluate(() => [NeonHop.stats.bosses, NeonHop.save.infBest]);
  await p.click('#rushBtn');
  await until(() => p.evaluate(() => NeonHop.game.state.x > 50), 12000, 'erster Boss');
  await t.shot(p, 'boss-rush');
  t.ok(await p.evaluate(() => NeonHop.game.infinite.mode === 'rush' && NeonHop.game.infinite.run === null), 'Boss-Rush läuft ohne Rangliste');
  // zum Ende des ersten Kampfs springen
  await p.evaluate(() => { const g = NeonHop.game, hit = g.level.def.extras.filter((e) => e.t === 'boss' && e.p.hp === 0)[0].x; g.state.x = hit - 6; });
  await until(() => p.evaluate(() => NeonHop.game.infinite.bosses === 1), 8000, 'Boss besiegt');
  await until(async () => /Stachelbold besiegt/.test(await txt('toast')), 3000, 'Meldung');
  await p.evaluate(() => { window.god = false; NeonHop.game.state.mode = 'cube'; NeonHop.game.level.cols.forEach((c, i) => { if (i > NeonHop.game.state.x + 2) c.push({ type: 'spike', id: 0, x: i, y: 0, hb: [i, 0, i + 1, 10] }); }); });
  await until(() => p.evaluate(() => !document.getElementById('infResult').classList.contains('hidden')), 8000, 'Ergebnis');
  await t.shot(p, 'boss-rush-ergebnis');
  t.eq(await p.evaluate(() => [document.getElementById('infDist').textContent, document.getElementById('infBest').textContent, NeonHop.extra.rush, document.getElementById('infBoard').classList.contains('hidden')]), ['1 Boss', 'Neuer Bestwert!', 1, true], 'Ergebnis zeigt besiegte Bosse und Bestwert');
  t.eq(await p.evaluate(() => [NeonHop.stats.bosses, NeonHop.save.infBest]), [before[0] + 1, before[1]], 'Boss zählt für Münzen, der Infinity-Bestwert bleibt unberührt');
  await p.click('#infAgain');
  t.ok(await p.evaluate(() => NeonHop.game.infinite.mode === 'rush' && NeonHop.game.scene === 'play'), '„Nochmal“ startet wieder den Boss-Rush');
  await p.evaluate(() => NeonHop.goMenu());
  t.eq(await txt('rushBtnBest'), '1', 'Bestwert steht im Menü');
  // Boss-Level zählt, Übung und eigene Level nicht
  await p.evaluate(() => { const i = LEVELS.findIndex((d) => d.id === 'frostkoenig'); NeonHop.startLevel(i, true); window.god = true; const g = NeonHop.game, hit = LEVELS[i].extras.filter((e) => e.t === 'boss' && e.p.hp === 0)[0].x; g.state.x = hit - 4; });
  await wait(1500);
  t.eq(await p.evaluate(() => NeonHop.stats.bosses), before[0] + 1, 'in der Übung gibt es keine Münzen für Bosse');
};
