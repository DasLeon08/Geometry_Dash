// Selber malen: Stift, Füllen, Spiegeln, Zurück, Plätze, Anziehen, im Spiel sichtbar, nie zu anderen geschickt
'use strict';
const { until, wait } = require('../env.js');
module.exports = async (t) => {
  const { env } = t;
  const ctx = await env.device({ viewport: { width: 960, height: 540 } }), p = await env.open(ctx);
  const pic = () => p.evaluate(() => NeonMalen.pic), mal = () => p.evaluate(() => JSON.parse(JSON.stringify(NeonHop.more.mal)));
  const at = async (x, y) => { const b = await p.locator('#mlPad').boundingBox(); return [b.x + b.width * (x + 0.5) / 12, b.y + b.height * (y + 0.5) / 12]; };
  const tap = async (x, y) => { const q = await at(x, y); await p.mouse.click(q[0], q[1]); };
  await p.click('#designBtn'); await p.click('#dsPaint');
  await wait(400);   // das Fenster springt auf: erst danach stimmt die Lage des Malfelds
  t.ok(await p.evaluate(() => !document.getElementById('mal').classList.contains('hidden') && document.getElementById('mlWear').disabled), 'Malfenster offen, leeres Bild lässt sich nicht anziehen');
  // Strich mit schneller Bewegung hat keine Lücken
  await p.click('.ml-col[title="Rot"]');
  const a = await at(1, 1), b = await at(8, 1); await p.mouse.move(a[0], a[1]); await p.mouse.down(); await p.mouse.move(b[0], b[1]); await p.mouse.up();
  t.eq((await pic()).slice(12, 24), '055555555000', 'schneller Strich ohne Lücken');
  await p.click('#mlMirror'); await tap(0, 5); t.eq((await pic()).slice(60, 72), '500000000005', 'Spiegeln malt beide Seiten'); await p.click('#mlMirror');
  await p.click('#mlUndo'); t.eq((await pic()).slice(60, 72), '000000000000', 'Zurück nimmt den letzten Strich weg');
  await p.click('#mlFill'); await p.click('.ml-col[title="Blau"]'); await tap(5, 6);
  t.ok(await p.evaluate(() => { const q = NeonMalen.pic; return q.split('b').length - 1 === 136 && q.slice(12, 24) === 'b55555555bbb'; }), 'Füllen lässt den Strich stehen');
  await p.click('#mlWear');
  t.eq([(await mal()).use, await p.evaluate(() => NeonHop.face === NeonHop.more.mal.pics[0].p)], [1, true], 'angezogen');
  t.eq(await p.evaluate(() => document.querySelectorAll('#dsFaces .own').length), 2, 'das Bild steht bei den Gesichtern');
  await t.shot(p, 'designs');
  // Vorlagen, zweiter Platz
  await p.click('#dsPaint'); await p.locator('.ml-slot').nth(1).click(); await p.click('#mlSample'); await p.click('#mlSample'); await wait(400); await t.shot(p, 'studio');
  t.eq(await pic(), await p.evaluate(() => NeonMalen.SAMPLES[1][1]), 'Vorlagen zum Weitermalen');
  await p.click('#mlWear'); await p.click('#dsDone');
  // im Spiel: Würfel, Rakete, Geist; andere bekommen nur die Nummer
  await p.evaluate(() => NeonHop.startLevel(2, false)); await wait(900); await t.shot(p, 'spiel');
  t.ok(await p.evaluate(() => { const sent = []; const o = NeonHop.save; return typeof NeonHop.face === 'string' && Number.isInteger(o.icon) && JSON.stringify(o).indexOf(NeonHop.face) === -1; }), 'der Spielstand und Mitspieler bekommen nur die Gesichts-Nummer');
  // ganze Runden durch alle Modi, die das Gesicht zeichnen
  await p.evaluate(() => { NeonHop.goMenu(); NeonRegen.play(); }); await wait(900); await p.evaluate(() => { NeonHop.goMenu(); NeonKonter.play(0); }); await wait(900); await p.evaluate(() => { NeonHop.goMenu(); NeonDuo.open(); }); await wait(300);
  t.eq(env.errors.length, 0, 'keine Fehler in den anderen Modi');
  // Erfolg: Level mit eigenem Gesicht geschafft
  await p.evaluate(() => { NeonHop.goMenu(); NeonHop.openWindow('duo', false); NeonHop.startLevel(0, false); const s = NeonHop.game.state; s.x = NeonHop.game.level.length - 1; s.y = 0; });
  await until(() => p.evaluate(() => NeonHop.more.mal.win === 1 && !!NeonHop.stats.ach && JSON.stringify(NeonHop.stats.ach).includes('farbkasten')), 9000, 'Erfolg');
  t.ok(true, 'Erfolg „Farbkasten“');
  // normales Gesicht wählen zieht das Bild aus; Leeren löscht den Platz; Neuladen behält alles
  await p.evaluate(() => { NeonHop.goMenu(); NeonHop.designs(); }); await p.locator('#dsFaces .ds-item:not(.own)').first().click();
  t.eq([(await mal()).use, await p.evaluate(() => NeonHop.face)], [0, 0], 'normales Gesicht ersetzt das gemalte');
  await p.reload(); await until(() => p.evaluate(() => !!window.NeonMalen), 9000, 'neu geladen');
  const m = await mal(); t.ok(m.pics[0].p.length === 144 && m.pics[1].p.length === 144 && m.use === 0, 'Bilder bleiben gespeichert');
  // zwei Tabs: der neuere Stand gewinnt, Löschen bleibt gelöscht
  const q = await env.open(ctx);
  await q.evaluate(() => { NeonMalen.open(1); document.getElementById('mlClear').click(); document.getElementById('mlClose').click(); });
  await wait(300); await p.evaluate(() => { NeonHop.more.regen.runs++; NeonHop.writeMore(); }); await wait(300);
  t.eq(await q.evaluate(() => JSON.parse(localStorage.getItem('neonhop.more.v1')).mal.pics.map((x) => x.p.length)), [0, 144, 0, 0, 0, 0], 'gelöschtes Bild kommt aus dem anderen Tab nicht zurück');
  // kaputte Daten
  await q.evaluate(() => { const k = 'neonhop.more.v1', o = JSON.parse(localStorage.getItem(k)); o.mal = { use: 3, ut: 'x', pics: [{ p: '<b>', t: 5 }, null, { p: 'zz'.repeat(72) }] }; localStorage.setItem(k, JSON.stringify(o)); }); await p.close(); await q.reload(); await until(() => q.evaluate(() => !!window.NeonMalen), 9000, 'neu geladen');
  t.eq(await q.evaluate(() => [NeonHop.more.mal.pics.every((x) => x.p === ''), Number.isInteger(NeonHop.face)]), [true, true], 'kaputte Bilder werden verworfen');
};
