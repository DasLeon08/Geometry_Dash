// Englisch: Sprache des Browsers, ganze Oberfläche ohne deutsche Reste, umschalten, fremde Namen bleiben
'use strict';
const { until, wait } = require('../env.js');
module.exports = async (t) => {
  const { env } = t;
  const size = { width: 960, height: 540 }, p = await env.open(await env.device({ viewport: size, locale: 'en-US' })), d = await env.open(await env.device({ viewport: size }));
  const txt = (q, s) => q.evaluate((x) => document.querySelector(x).textContent.trim(), s), missing = () => p.evaluate(() => [...NeonSprache.missing]);
  t.eq([await p.evaluate(() => NeonSprache.lang), await d.evaluate(() => NeonSprache.lang), await d.evaluate(() => !!document.querySelector('script[src*="englisch"]'))], ['en', 'de', false], 'englischer Browser: Englisch; deutscher: Deutsch, ohne das Wörterbuch zu laden');
  t.eq([await txt(p, '#mpBtn'), await txt(d, '#mpBtn'), await txt(p, '.card .btn-go'), await p.evaluate(() => document.documentElement.lang)], ['Multiplayer', 'Mehrspieler', 'Play', 'en'], 'Menü übersetzt');
  await t.shot(p, 'menue');
  // einmal quer durch alle Fenster und Modi; was fehlt, steht in NeonSprache.missing
  const open = async (code, ms) => { await p.evaluate((c) => { NeonHop.goMenu(); document.querySelectorAll('.overlay.dim').forEach((e) => e.classList.add('hidden')); (0, eval)(c); }, code); await wait(ms || 180); };
  await p.evaluate(() => { const N = NeonHop; LEVELS.forEach((l, i) => { if (i < 90 || i > 125) N.save.levels[l.id] = { best: 100, practice: 40, attempts: 3, coins: i % 2 ? [0, 1, 2] : [0], done: true }; }); N.stats.bosses = 30; N.stats.jumps = 9000; N.stats.deaths = 1200; N.stats.meters = 20000; N.save.infBest = 2500; N.save.name = 'Rakete'; N.more.konter.won = 4095; N.more.konter.heil = 9; N.more.pets = { glimm: 5000, blip: 9000, kris: 100 }; N.more.regen.best = 1500; N.more.turm.best = 420; N.more.tour.best = 12; N.more.takt = { elise: 92 }; N.more.stars = { sonnenpfad: 31 }; NeonKopfnuss.LIST.slice(0, 30).forEach((q, i) => { N.more.nuss[q.id] = 1 + i % 2; }); N.checkAch(); N.writeSave(); N.writeStats(); N.writeMore(); });
  const halls = await p.evaluate(() => NeonHall.list.length);
  for (let i = 0; i < halls; i++) await open('NeonHall.list[' + i + '].open()', 220);
  for (const id of ['designBtn', 'achBtn', 'taskBtn', 'shopBtn', 'boardBtn', 'optBtn', 'mpBtn', 'hallBtn', 'cmBtn']) await open('document.getElementById("' + id + '").click()', 250);
  for (const c of ['NeonMalen.open(1)', 'NeonKarte.open()', 'NeonPets.open()', 'NeonWerkstatt.openDice()', 'NeonHop.startLevel(0, false)', 'NeonHop.startLevel(127, false)', 'NeonHop.startInfinity({ mode: "tag" })', 'NeonHop.startInfinity({ mode: "rush" })', 'NeonRules.play(2, 2)', 'NeonKopfnuss.play(NeonKopfnuss.LIST[12])', 'NeonFeste.play(NeonFeste.byId("ostern"), true)']) await open(c, 900);
  for (let i = 0; i < 12; i += 3) await open('NeonKonter.play(' + i + ')', 1300);
  await open('NeonRegen.play()', 1500); await open('NeonTurm.play()', 900); await open('NeonDuo.open()', 200);
  // Lektionen: Sätze werden umbrochen gezeichnet
  for (let i = 0; i < 17; i += 4) await open('NeonSchool.open(); document.querySelectorAll("#school .sc-item, #scList button")[' + i + '].click(); (document.getElementById("scGo") || {}).click && document.getElementById("scGo").click()', 1500);
  await t.shot(p, 'lektion');
  // Pause und Editor
  await open('NeonHop.startLevel(3, true)', 500); await p.keyboard.press('Escape'); await wait(250); await t.shot(p, 'pause'); await p.click('#resumeBtn');
  await open('document.getElementById("cmBtn").click(); document.getElementById("cmTabMine").click(); document.getElementById("cmNew").click()', 500); await p.evaluate(() => { document.getElementById('edStampBtn').click(); }); await wait(200); await p.evaluate(() => { document.getElementById('edStampClose').click(); document.getElementById('edSettingsBtn').click(); }); await wait(200); await p.evaluate(() => { document.getElementById('edTune').click(); }); await wait(200);
  await p.evaluate(() => { document.getElementById('meDone').click(); document.getElementById('edSettingsDone').click(); }); await t.shot(p, 'editor'); await p.evaluate(() => document.getElementById('edBack').click());
  t.eq(await missing(), [], 'quer durch alle Fenster und Modi: kein deutscher Text übrig');
  // Stichprobe zusammengesetzter Texte (freie Muster dürfen nichts verschlucken)
  t.eq(await p.evaluate(() => ['Heute 0 von 3 geschafft · neue Aufgaben in 19 h 51 min · insgesamt 0', 'von 151', '1. August · 24. Juli bis 8. August', 'Ringe und Felder 🔒', 'Pia ist im Ziel! (Platz 2)', 'Unentschieden mit 300 m: Pia und Ben', '3 neue Erfolge: Angekommen, Buh!', 'Tipper 5 · Pia 31'].map((x) => NeonSprache.T(x))),
    ['0 of 3 done today · new tasks in 19 h 51 min · 0 in total', 'of 151', '1 August · 24 July to 8 August', 'Rings and pads 🔒', 'Pia has finished! (place 2)', 'Draw at 300 m: Pia and Ben', '3 new achievements: Arrived, Boo!', 'Taps 5 · Pia 31'], 'zusammengesetzte Texte');
  // fremde Namen und Eingaben bleiben, wie sie sind
  t.eq(await p.evaluate(() => { const e = document.createElement('span'), f = document.createElement('span'); e.setAttribute('translate', 'no'); e.textContent = 'Rakete'; f.textContent = 'Rakete'; document.body.append(e, f); return new Promise((r) => setTimeout(() => { const o = [e.textContent, f.textContent]; e.remove(); f.remove(); r(o); }, 30)); }), ['Rakete', 'Rocket'], 'Spielernamen werden nicht übersetzt');
  // umschalten: gespeichert, lädt neu
  await p.evaluate(() => { NeonHop.goMenu(); document.getElementById('optBtn').click(); }); await Promise.all([p.waitForNavigation(), p.click('#opDe')]); await until(() => p.evaluate(() => !!window.NeonHop && !!window.NeonOptionen), 9000, 'neu geladen');
  t.eq([await p.evaluate(() => NeonSprache.lang), await txt(p, '#mpBtn'), await p.evaluate(() => NeonHop.save.name)], ['de', 'Mehrspieler', 'Rakete'], 'umgeschaltet auf Deutsch, Spielstand unverändert');
  await p.reload(); await until(() => p.evaluate(() => !!window.NeonOptionen), 9000, 'neu geladen'); t.eq(await p.evaluate(() => NeonSprache.lang), 'de', 'die Wahl bleibt');
};
