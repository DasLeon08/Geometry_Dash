// Editor und Online-Level: bauen, schaffen, veröffentlichen, finden, spielen, Server-Neustart
'use strict';
const { until, wait } = require('../env.js');
module.exports = async (t) => {
  const { env } = t;
  const page = await env.open(await env.device());
  const vis = (id, p) => (p || page).evaluate((i) => !document.getElementById(i).classList.contains('hidden'), id);
  const txt = (id, p) => (p || page).evaluate((i) => document.getElementById(i).textContent, id);
  await page.click('#cmBtn');
  await until(async () => /Noch keine Level online|Empfohlen/.test(await txt('cmFindList')), 6000, 'leere Liste');
  t.ok(true, 'Entdecken lädt (noch leer)');
  await page.click('#cmTabMine');
  await page.click('#cmNew');
  await until(() => vis('editor'), 3000, 'Editor');
  // fünf Sprungfelder hoch oben und Münzen: ohne Tippen schaffbar
  await page.evaluate(() => {
    const d = NeonEditor.current;
    const put = (x, y, ch) => { const i = 9 - y; d.rows[i] = d.rows[i].slice(0, x) + ch + d.rows[i].slice(x + 1); };
    for (let k = 0; k < 6; k++) put(8 + k * 3, 0, 'c');
    d.name = 'Testweg'; NeonEditor.saveNow(); NeonEditor.refresh();
  });
  // ein Klick mit dem Werkzeug setzt ein Objekt an die richtige Stelle (erst wenn der Boden fertig eingepasst ist)
  const spot = () => page.evaluate(async () => { await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));   // erst nach gezeichneten Bildern steht die Kamera richtig
    const G = NeonHop.gfx, c = document.getElementById('game').getBoundingClientRect(); const k = c.width / G.viewW; return { x: (G.wx(20) + 20) * k, y: (G.wy(5) + 20) * k }; });
  let cell = await spot();
  await until(async () => { await wait(200); const now = await spot(), still = Math.abs(now.x - cell.x) + Math.abs(now.y - cell.y) < 0.5; cell = now; return still; }, 6000, 'Editor-Ansicht steht still');
  await page.mouse.click(cell.x, cell.y);
  t.ok(await page.evaluate(() => NeonEditor.current.rows[5][20] === '#'), 'Klick setzt einen Block');
  await page.click('#edUndo');
  t.ok(await page.evaluate(() => NeonEditor.current.rows[5][20] === '.'), 'Rückgängig');
  t.eq(await page.evaluate(() => [...document.querySelectorAll('.ed-tool canvas')].filter((c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i]) return false; return true; }).length), 0, 'jedes Werkzeug hat ein Symbol');
  await t.shot(page, 'editor');
  // Bausteine: einfügen (Rest rückt nach hinten), rückgängig
  const rowsNow = () => page.evaluate(() => NeonEditor.current.rows.join('/'));
  const before = await rowsNow();
  await page.click('#edStampBtn');
  await wait(200);
  await t.shot(page, 'bausteine');
  const names = await page.locator('.st-item').count();
  await page.locator('.st-item', { hasText: 'Doppel-Würfel' }).click();
  t.ok(names === 35 && /Z/.test(await rowsNow()) && (await rowsNow()).split('/')[9].endsWith(before.split('/')[9].slice(1)), 'Baustein eingefügt, Rest nach hinten gerückt (' + names + ' Bausteine)');
  await t.shot(page, 'mit-baustein');
  await page.click('#edUndo');
  t.eq(await rowsNow(), before, 'Einfügen lässt sich rückgängig machen');
  await page.click('#edTest');
  await until(() => vis('editor'), 15000, 'Test geschafft');
  await until(() => page.evaluate(() => !document.getElementById('edPublish').disabled), 3000, 'veröffentlichen erlaubt');
  t.ok(true, 'nach dem Schaffen darf man veröffentlichen');
  await page.click('#edPublish');
  await until(() => page.evaluate(() => !!(NeonEditor.current.published)), 5000, 'veröffentlicht');
  t.ok(true, 'Level ist online');
  // anderer Spieler findet und spielt es
  const p2 = await env.open(await env.device());
  await p2.click('#cmBtn');
  await until(async () => /Testweg/.test(await txt('cmFindList', p2)), 6000, 'anderer sieht das Level');
  await p2.locator('.cm-item', { hasText: 'Testweg' }).locator('[aria-label="Spielen"]').click();
  await until(() => p2.evaluate(() => NeonHop.game.scene === 'play' && NeonHop.game.level.def.name === 'Testweg'), 3000, 'spielen');
  t.ok(true, 'ein anderer Spieler findet und spielt es');
  await until(() => vis('community', p2), 15000, 'nach dem Ziel zurück in der Liste');
  await until(async () => /Testweg/.test(await txt('cmFindList', p2)), 4000);
  await p2.locator('.cm-item', { hasText: 'Testweg' }).locator('[aria-label="Gefällt mir"]').click();
  await until(async () => /♥ 1/.test(await txt('cmFindList', p2)), 3000, 'Like');
  t.ok(true, 'Gefällt mir zählt');
  // Server verliert ohne Datenbank alles
  await env.stopServer(); await env.startServer();
  await page.click('#edBack');
  await until(async () => /Nicht mehr online/.test(await txt('cmMineList')), 6000, 'Verlust erkannt');
  t.ok(true, '„Meine Level“ zeigt, dass der Server das Level verloren hat');
  await t.shot(page, 'verloren');
  await page.click('[aria-label="Wieder veröffentlichen"]');
  await until(async () => /Online/.test(await txt('cmMineList')) && !/Nicht mehr/.test(await txt('cmMineList')), 6000, 'wieder online');
  t.eq((await (await fetch(env.api + '/api/levels')).json()).total, 1, 'mit einem Tipp wieder online');
};
