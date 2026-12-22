// Infinity und Rangliste: abgeben, Name, Neustart des Servers, schlafender Server
'use strict';
const { until, wait } = require('../env.js');
module.exports = async (t) => {
  const { env } = t;
  const ctx = await env.device();
  const page = await env.open(ctx);
  const vis = (id, p) => (p || page).evaluate((i) => !document.getElementById(i).classList.contains('hidden'), id);
  const txt = (id, p) => (p || page).evaluate((i) => document.getElementById(i).textContent, id);
  const run = async (p) => {
    await p.evaluate(() => NeonHop.startInfinity());
    await until(() => vis('infResult', p), 25000, 'Lauf zu Ende');
    return p.evaluate(() => NeonHop.game.infinite.distance);
  };
  await until(() => page.evaluate(() => NeonHop.prefetchInfinity() || true), 1000);
  await wait(500);
  let d = await run(page);
  await until(async () => /Rang heute: 1 · insgesamt: 1/.test(await txt('infRank')), 5000, 'Rang');
  t.ok(true, 'Lauf (' + d + ' m) steht auf Rang 1');
  t.ok(await vis('infNameEdit'), 'ohne Namen fragt das Ergebnis-Fenster danach');
  await t.shot(page, 'ergebnis-name');
  await page.fill('#infNameInput', 'fuck');
  await page.click('#infNameSave');
  await wait(400);
  t.ok(await vis('infNameEdit') && await page.evaluate(() => NeonHop.save.name !== 'fuck'), 'gesperrter Name wird nicht übernommen');
  await page.fill('#infNameInput', 'Nora');
  await page.click('#infNameSave');
  await until(() => vis('infNameShow'), 3000, 'Name gespeichert');
  await page.click('#infBoard');
  await until(async () => /Nora/.test(await txt('bdList')), 4000, 'Name in der Rangliste');
  t.ok(/Dein Rang: 1/.test(await txt('bdMe')), 'Rangliste zeigt Name und eigenen Rang');
  await t.shot(page, 'rangliste');
  await page.click('#bdClose');

  // Server startet neu (ohne Datenbank leer): der Bestwert kommt von selbst zurück
  const best = await page.evaluate(() => NeonHop.save.infBest);
  await page.evaluate(() => NeonHop.goMenu());
  await env.stopServer(); await env.startServer();
  t.eq((await (await fetch(env.api + '/api/infinity/top?range=all')).json()).items.length, 0, 'nach dem Neustart ist die Rangliste leer');
  await page.reload();
  await until(async () => (await (await fetch(env.api + '/api/infinity/top?range=all')).json()).items.length === 1, 8000, 'Bestwert nachgereicht');
  const it = (await (await fetch(env.api + '/api/infinity/top?range=day')).json()).items[0];
  t.eq([it.name, it.distance], ['Nora', best], 'Bestwert und Name sind wieder da (auch in „Heute“)');

  // Lauf, der vor einem Neustart begonnen wurde
  await page.waitForFunction(() => window.NeonCommunity);
  await wait(600);
  await page.evaluate(() => NeonHop.startInfinity());
  await env.stopServer(); await env.startServer();
  await until(() => vis('infResult'), 25000, 'Lauf zu Ende');
  await until(async () => /Rang heute: \d+ · insgesamt: \d+/.test(await txt('infRank')), 6000, 'Rang nach Neustart');
  t.ok(true, 'ein laufender Versuch übersteht den Neustart des Servers');

  // Server schläft beim Start des Spiels, wacht vor dem Ende auf
  await env.stopServer();
  const p2 = await env.open(await env.device());
  await p2.evaluate(() => { NeonHop.save.name = 'Schlafmütze'; });
  await p2.evaluate(() => NeonHop.startInfinity());
  t.ok(await p2.evaluate(() => /^o\d/.test(NeonHop.game.infinite.run)), 'ohne Server startet der Lauf trotzdem');
  await env.startServer();
  await until(() => vis('infResult', p2), 25000, 'Lauf zu Ende');
  await until(async () => /Rang heute: \d+/.test(await txt('infRank', p2)), 6000, 'Rang ohne Start-Verbindung');
  t.ok(true, 'und zählt, sobald der Server wach ist');
  // Server weg beim Abgeben: später nachreichen
  await env.stopServer();
  const p3 = await env.open(await env.device());
  await p3.evaluate(() => { NeonHop.save.name = 'Später'; NeonHop.writeSave(); });
  await run(p3);
  await until(async () => /später nachgereicht/.test(await txt('infRank', p3)), 6000, 'Hinweis ohne Verbindung');
  t.ok(true, 'ohne Verbindung steht da, dass der Lauf nachgereicht wird');
  await env.startServer();
  await p3.reload();
  await until(async () => (await (await fetch(env.api + '/api/infinity/top?range=day')).json()).items.some((x) => x.name === 'Später'), 8000, 'nachgereicht');
  t.ok(true, 'und er kommt beim nächsten Öffnen in die Rangliste');
};
