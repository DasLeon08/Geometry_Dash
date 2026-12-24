// Level-Übersicht: Weiter spielen, Filter, Suche, zuletzt gespieltes Level
'use strict';
const { until, wait } = require('../env.js');
module.exports = async (t) => {
  const { env } = t;
  const p = await env.open(await env.device({ viewport: { width: 1280, height: 720 } }));
  const cells = () => p.locator('#kaList .ka-cell').count();
  await p.click('#pgLabel');
  t.eq([await cells(), await p.locator('#kaNextName').textContent()], [await p.evaluate(() => LEVELS.length), 'Weiter: 1 Erster Sprung'], 'alle Level auf einen Blick, neue Spieler beginnen bei Level 1');
  await p.click('#kaClose');
  await p.evaluate(() => {
    const done = (i, c) => { NeonHop.save.levels[LEVELS[i].id] = { best: 100, practice: 0, attempts: 3, coins: c, done: true }; };
    done(0, [0, 1, 2]); done(1, [0]); done(3, [0, 1, 2]); NeonHop.save.levels[LEVELS[7].id] = { best: 64, practice: 0, attempts: 9, coins: [], done: false }; NeonHop.writeSave();
  });
  // angefangenes Level zuerst
  await p.evaluate(() => NeonHop.startLevel(7, false)); await wait(200); await p.evaluate(() => NeonHop.goMenu());
  t.eq(await p.evaluate(() => { const n = NeonKarte.next(); return [n.i, n.why, NeonHop.more.last === LEVELS[7].id]; }), [7, 'schon 64 %', true], '„Weiter“ schlägt das angefangene Level vor');
  await p.evaluate(() => { NeonHop.save.levels[LEVELS[7].id].done = true; NeonHop.save.levels[LEVELS[7].id].best = 100; });
  t.eq(await p.evaluate(() => NeonKarte.next().i), 8, 'ist es geschafft, kommt das nächste offene');
  await p.click('#pgLabel');
  const by = async (id) => { await p.click('.ka-chip[data-id="' + id + '"]'); return cells(); };
  const n = await p.evaluate(() => LEVELS.length);
  t.eq([await by('offen'), await by('muenzen'), await by('fast'), await by('s4')], [n - 4, 2, 0, await p.evaluate(() => LEVELS.filter((d) => d.difficulty === 4).length)], 'Filter: offen, Münzen fehlen, fast geschafft, Extrem');
  await by('alle');
  // Suche: Name, Nummer, Inhalt, Umlaute, unbekannt
  const find = (q) => p.evaluate((x) => { const r = NeonKarte.search(x); return [r.length, LEVELS[r[0]] && LEVELS[r[0]].id]; }, q);
  t.eq([(await find('glutkern'))[1], (await find('für elise'))[1], (await find('fuer elise'))[1], (await find('Level 57'))[1], (await find('qqq'))[0]], ['glutkern', 'fuer-elise', 'fuer-elise', await p.evaluate(() => LEVELS[56].id), 0], 'Suche nach Name, Umlaut und Nummer');
  t.ok(await p.evaluate(() => { const has = (i, ch) => LEVELS[i].map.some((rows) => rows.some((r) => r.indexOf(ch) !== -1)); return NeonKarte.search('spinne').length > 5 && NeonKarte.search('spinne').every((i) => has(i, 'P')) && NeonKarte.search('wasser').every((i) => has(i, 'h') || /wasser/i.test(LEVELS[i].name)); }), 'Suche nach dem, was im Level vorkommt');
  await p.evaluate(() => { document.getElementById('kaSearch').value = ''; });
  await p.fill('#kaSearch', 'boss maestro'); await p.fill('#kaSearch', 'toccata');
  t.eq([await cells(), await p.locator('#kaName').textContent()], [1, 'Toccata'], 'der Treffer ist gleich ausgewählt');
  await t.shot(p, 'suche');
  await p.keyboard.press('Enter');
  await until(() => p.evaluate(() => NeonHop.game.scene === 'play' && NeonHop.game.level.def.id === 'toccata'), 5000, 'gestartet');
  t.ok(await p.evaluate(() => document.getElementById('karte').classList.contains('hidden') && !NeonHop.game.practice), 'Eingabetaste startet das gefundene Level');
  await wait(300);
  // nach dem Neuladen steht das Menü beim angefangenen Level
  await p.evaluate(() => NeonHop.goMenu()); await p.reload(); await p.waitForFunction(() => window.NeonKarte); await wait(400);
  t.ok(await p.evaluate(() => { const i = LEVELS.findIndex((d) => d.id === 'toccata') + 1, m = document.getElementById('pgLabel').textContent.match(/(\d+)–(\d+)/); return i >= Number(m[1]) && i <= Number(m[2]); }), 'nach dem Neuladen zeigt das Menü das zuletzt angefangene Level');
  // Herausforderungen und fremde Level ändern „zuletzt gespielt“ nicht
  await p.evaluate(() => { NeonRules.play(1, 0); }); await wait(200);
  t.eq(await p.evaluate(() => NeonHop.more.last), 'toccata', 'Herausforderungen ändern „zuletzt gespielt“ nicht');
  await p.evaluate(() => NeonHop.goMenu());
  await p.click('#pgLabel'); await p.locator('#kaList .ka-cell').nth(4).click(); await p.click('#kaPrac');
  t.ok(await p.evaluate(() => NeonHop.game.practice && NeonHop.game.levelIndex === 4), 'Üben aus der Übersicht');
};
