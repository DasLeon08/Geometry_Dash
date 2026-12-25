// Sammelalbum: Karten nach Fortschritt, „neu“-Zeichen, Geschichten, Merken
'use strict';
const { until, wait } = require('../env.js');
module.exports = async (t) => {
  const { env } = t;
  const p = await env.open(await env.device({ viewport: { width: 960, height: 540 } }));
  const txt = (id) => p.evaluate((i) => document.getElementById(i).textContent, id);
  t.eq(await p.evaluate(() => { const C = NeonAlbum.CARDS; return [C.length, new Set(C.map((q) => q.id)).size, C.every((q) => q.name && q.text && q.text.length > 25 && q.how), NeonAlbum.owned().filter((q) => q.page < 2).length]; }), [44, 44, true, 0], '44 Karten mit Geschichte, am Anfang keine Welt und kein Boss');
  await p.click('#hallBtn'); await p.click('#hall-album'); await wait(300); await t.shot(p, 'leer');
  t.ok(await p.evaluate(() => document.querySelectorAll('.al-card').length === 12), 'Album öffnet');
  await p.evaluate(() => { document.querySelectorAll('#alTabs button')[0].click(); document.getElementById('al-w5').click(); }); t.eq([await txt('alName'), await txt('alText')], ['???', 'Schaffe ein Level in Welt 5.'], 'gesperrte Karte sagt, wie man sie bekommt');
  // Fortschritt schaltet frei: Level, Bosse auf drei Wegen, Begleiter, Figuren
  await p.evaluate(() => { const N = NeonHop, S = N.save.levels, done = (i) => { S[LEVELS[i].id] = { best: 100, practice: 0, attempts: 1, coins: [], done: true }; }; [0, 16, 61].forEach(done); N.more.konter.won = 2; N.extra.rush = 1; N.more.school.spinne = 1; N.more.pets.nova = 5; NeonAlbum.open(); });
  const have = await p.evaluate(() => NeonAlbum.owned().map((q) => q.id));
  t.ok(['w1', 'w2', 'w5', 'b5', 'b6', 'b1', 'pnova', 'fcube', 'fspider'].every((k) => have.includes(k)) && !have.includes('w3') && !have.includes('b7'), 'Level, Duell, Boss-Rush, Schule und Begleiter bringen Karten (' + have.join(' ') + ')');
  t.ok(/Eines Nachts/.test(await txt('alText')) && await p.evaluate(() => NeonHop.more.album.w1 === 1 && document.querySelectorAll('.al-card i').length === 2), 'erste neue Karte ist aufgeschlagen, die übrigen tragen „neu“'); await wait(300); await t.shot(p, 'welten');
  for (const [i, name] of [[1, 'bosse'], [2, 'begleiter'], [3, 'figuren']]) { await p.evaluate((k) => document.querySelectorAll('#alTabs button')[k].click(), i); await wait(350); await t.shot(p, name); }
  t.eq(env.errors.length, 0, 'alle Seiten ohne Fehler');
  // alle Karten mit vollem Stand zeichnen
  await p.evaluate(() => { const N = NeonHop; LEVELS.forEach((l) => { N.save.levels[l.id] = { best: 100, practice: 0, attempts: 1, coins: [], done: true }; }); NeonPets.PETS.forEach((q) => { N.more.pets[q.id] = 9000; }); });
  t.eq(await p.evaluate(async () => { for (let i = 0; i < 4; i++) { document.querySelectorAll('#alTabs button')[i].click(); for (const b of Array.from(document.querySelectorAll('.al-card')).map((x) => x.id)) { document.getElementById(b).click(); await new Promise((r) => requestAnimationFrame(r)); } } return [NeonAlbum.owned().length, NeonAlbum.fresh(), Object.keys(NeonHop.more.album).length, !!NeonHop.stats.ach['album-30']]; }), [44, 0, 44, true], 'alle 44 angeschaut, Erfolg'); await t.shot(p, 'voll');
  await p.keyboard.press('Escape'); await p.reload(); await until(() => p.evaluate(() => !!window.NeonAlbum), 9000, 'neu geladen'); t.eq(await p.evaluate(() => Object.keys(NeonHop.more.album).length), 44, 'bleibt gespeichert');
};
