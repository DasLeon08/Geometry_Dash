// Handy im Querformat: alle Fenster passen, Knöpfe erreichbar, Tippen springt, Qualität passt sich an
'use strict';
const { until, wait } = require('../env.js');
module.exports = async (t) => {
  const { env } = t;
  for (const [name, w, h] of [['gross', 844, 390], ['klein', 667, 375]]) {
    const page = await env.open(await env.device({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }));
    await page.evaluate(() => { NeonHop.save.infBest = 918; NeonHop.save.name = 'Mira'; NeonHop.stats.tag = { date: new Date().toISOString().slice(0, 10), best: 412 }; NeonHop.goMenu(); });
    await wait(400);
    // Knopf sichtbar (bei Bedarf im Fenster gescrollt) und wirklich oben auf
    const reach = (id) => page.evaluate((i) => {
      const b = document.getElementById(i);
      b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      const hit = document.elementFromPoint(x, y);
      return r.width > 0 && x > 0 && y > 0 && x < innerWidth && y < innerHeight && !!hit && (hit === b || b.contains(hit));
    }, id);
    const flat = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.overlay:not(.hidden) > .panel')].every((p) => { const r = p.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1; }));
    const check = async (label, ids) => {
      const bad = [];
      for (const id of ids) if (!(await reach(id))) bad.push(id);
      t.ok(!bad.length && await flat(), name + ': ' + label + (bad.length ? ' – nicht erreichbar: ' + bad.join(', ') : ''));
    };
    await t.shot(page, name + '-menue');
    await check('Menü', ['cmBtn', 'mpBtn', 'hallBtn', 'soundBtn', 'world1', 'world5', 'infBtn', 'dayBtn', 'rushBtn', 'boardBtn', 'world12', 'designBtn', 'taskBtn', 'achBtn', 'shopBtn', 'optBtn']);
    for (const [label, open, close, extra] of [
      ['Designs', 'designBtn', 'dsDone', []], ['Erfolge', 'achBtn', 'acClose', ['acTabTasks', 'acTabAch']], ['Aufgaben', 'taskBtn', 'acClose', []], ['Rangliste', 'boardBtn', 'bdClose', ['bdDay', 'bdAll', 'bdTag']],
      ['Laden', 'shopBtn', 'shClose', []], ['Spielhalle', 'hallBtn', 'hlClose', ['hall-pokal', 'hall-school', 'hall-rules', 'hall-duo', 'hall-feste', 'hall-musik', 'hall-tour', 'hall-regen', 'hall-konter', 'hall-turm', 'hall-pass', 'hall-freunde', 'hall-nuss', 'hall-album']], ['Schule', 'schoolHint', 'scClose', ['scGo']], ['Herausforderungen', 'hall-rules', 'ruClose', []], ['Zu zweit', 'hall-duo', 'duClose', ['duGo']], ['Feste', 'hall-feste', 'feClose', []], ['Wochen-Pokal', 'hall-pokal', 'poClose', ['po-0', 'po-4']], ['Spielerpass', 'hall-pass', 'paClose', ['paSave', 'paTitleNext', 'paBgNext', 'paBars']], ['Level würfeln', 'cmDice', 'wuClose', ['wuTake', 'wuRoll', 'wuLevel', 'wuLength', 'wuKinds']], ['Selber malen', 'dsPaint', 'mlClose', ['mlPen', 'mlFill', 'mlMirror', 'mlUndo', 'mlSample', 'mlClear', 'mlPad']], ['Endlos-Turm', 'hall-turm', 'tuClose', ['tuGo']], ['Sammelalbum', 'hall-album', 'alClose', ['alTabs', 'alGrid']], ['Kopfnüsse', 'hall-nuss', 'knClose', ['knGo', 'knDay', 'knList']], ['Freunde fordern', 'hall-freunde', 'foClose', ['foIn', 'foGo']], ['Boss-Duell', 'hall-konter', 'koClose', ['koGo', 'ko-0', 'ko-11']], ['Münzregen', 'hall-regen', 'rgClose', ['rgGo']], ['Zufalls-Tour', 'hall-tour', 'toEnd', ['toAgain']], ['Musikbox', 'hall-musik', 'mbClose', ['mbPlay', 'mbNext', 'mbMenu', 'mbRate']], ['Einstellungen', 'optBtn', 'opClose', ['opMusic', 'opSfx', 'opLag', 'opKey', 'opContrast', 'opCalm', 'opTips', 'fxBtn']], ['Begleiter', 'petBtn', 'peClose', ['pet-none']], ['Übersicht', 'pgLabel', 'kaClose', ['kaNext', 'kaPlay', 'kaPrac', 'kaSearch']], ['Bauen', 'cmBtn', 'cmBack', ['cmTabFind', 'cmTabMine']], ['Mehrspieler', 'mpBtn', 'mpBack', ['mpCreate', 'mpJoin']]]) {
      if (open === 'dsPaint') await page.evaluate(() => NeonHop.designs());
      await page.evaluate((i) => document.getElementById(i).click(), open);
      await wait(350);
      await t.shot(page, name + '-' + open);
      await check(label, extra.concat(close));
      await page.evaluate((i) => document.getElementById(i).click(), close);
      if (open === 'dsPaint') await page.evaluate(() => document.getElementById('dsDone').click());
      await wait(100);
    }
    await page.evaluate(() => NeonHop.startInfinity({ mode: 'tag' }));
    await until(() => page.evaluate(() => !document.getElementById('infResult').classList.contains('hidden')), 25000, 'Ergebnis');
    await wait(500);
    await t.shot(page, name + '-ergebnis');
    await check('Ergebnis', ['infNameChange', 'infAgain', 'infBoard', 'infMenu']);
    await page.click('#infNameChange');
    await check('Ergebnis mit Namensfeld', ['infNameInput', 'infNameSave', 'infAgain', 'infMenu']);
    await page.evaluate(() => { NeonHop.goMenu(); document.getElementById('cmBtn').click(); document.getElementById('cmTabMine').click(); document.getElementById('cmNew').click(); });
    await wait(400);
    await t.shot(page, name + '-editor');
    await check('Editor', ['edBack', 'edUndo', 'edSettingsBtn', 'edStampBtn', 'edTestHere', 'edTest', 'edPublish']);
    await page.evaluate(() => { document.getElementById('edSettingsBtn').click(); document.getElementById('edTune').click(); }); await wait(350);
    await t.shot(page, name + '-melodie'); await check('Eigene Melodie', ['meGrid', 'mePlay', 'meRoll', 'meClear', 'meDone']);
    await page.evaluate(() => { document.getElementById('meDone').click(); document.getElementById('edSettingsDone').click(); });
    await page.click('#edBack');
  }
  // Leiste mit Welten und Modi: alles ohne Schieben sichtbar, auch mit langen Bestwerten
  const bar = await env.open(await env.device({ viewport: { width: 1280, height: 720 } }));
  await bar.evaluate(() => { NeonHop.save.infBest = 12840; NeonHop.extra.rush = 27; NeonHop.stats.tag = { date: new Date().toISOString().slice(0, 10), best: 1637, v: NeonInfinite.VERSION }; NeonHop.goMenu(); });
  const cut = [];
  for (const [w, h] of [[1920, 1080], [1280, 720], [1100, 700], [1024, 768], [1000, 600], [900, 500], [844, 390], [740, 360], [667, 375], [568, 320]]) {
    await bar.setViewportSize({ width: w, height: h });
    await wait(120);
    for (const k of [1, 5, 10, 12]) {
      const over = await bar.evaluate((n) => { for (let i = 1; i <= 12; i++) document.getElementById('world' + i).classList.toggle('on', i === n); const b = document.getElementById('worlds'); return b.scrollWidth - b.clientWidth; }, k);
      if (over > 1) cut.push(w + ' px, Welt ' + k + ': ' + over + ' zu breit');
    }
  }
  // Handy quer und Laptop: das ganze Menü ist ohne Scrollen zu sehen; Karten sind überall gleich hoch
  const low = [];
  for (const [w, h] of [[667, 375], [740, 360], [844, 390], [932, 430], [1280, 720], [1366, 660]]) {
    await bar.setViewportSize({ width: w, height: h });
    await wait(120);
    const end = await bar.evaluate(() => Math.round(document.querySelector('.menu-bottom').getBoundingClientRect().bottom));
    if (end > h) low.push(w + 'x' + h + ': ' + (end - h) + ' unter dem Rand');
  }
  t.ok(!low.length, 'das Menü passt ohne Scrollen auf Handy und Laptop' + (low.length ? ' – ' + low.join('; ') : ''));
  // Karten bleiben stehen: geänderter Bestwert erscheint, Bilder ausser Sicht sind freigegeben
  const el = await bar.evaluateHandle(() => document.querySelector('#levels .card'));
  await bar.evaluate(async () => { const w = document.getElementById('levels'); for (let x = 0; x < w.scrollWidth; x += 600) { w.scrollLeft = x; await new Promise((r) => setTimeout(r, 40)); } NeonHop.save.levels['erster-sprung'] = { best: 63, practice: 0, attempts: 2, coins: [1], done: false }; NeonHop.goMenu(); });
  await wait(300);
  t.ok(await bar.evaluate((e) => e.isConnected && /63%/.test(e.textContent) && e.querySelectorAll('.mini-coins .got').length === 1 && e.querySelectorAll('button').length === 2, el), 'Karte wird aufgefrischt statt neu gebaut');
  t.ok(await bar.evaluate(() => [...document.querySelectorAll('#levels canvas')].filter((c) => c.width > 400 || (c.width > 0 && c.width !== 300)).length < 30), 'nur Kartenbilder in Sichtweite belegen Speicher');
  t.ok(!cut.length, 'Leiste mit Welten und Modi passt in jeder Breite' + (cut.length ? ' – ' + cut.join('; ') : ''));
  // Tippen auf den Bildschirm springt
  const page = await env.open(await env.device({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, quality: 'auto' }));
  await page.evaluate(() => NeonHop.startLevel(0, false));
  await wait(300);
  await page.touchscreen.tap(400, 200);
  await until(() => page.evaluate(() => NeonHop.game.jumps > 0), 2500, 'Sprung nach einem kurzen Tipp');
  t.ok(true, 'ein Tipp von nur einer Millisekunde springt');
  // zu langsame Bilder: Qualität geht von selbst runter und bleibt für die Sitzung
  await page.evaluate(() => { const st = Engine.step; Engine.step = (s, l, h, dt) => { st(s, l, h, dt); s.dead = false; s.events = s.events.filter((e) => e !== 'die'); return s; }; (function busy() { const e = performance.now() + 45; while (performance.now() < e); requestAnimationFrame(busy); })(); });
  await until(() => page.evaluate(() => NeonHop.quality() >= 1), 15000, 'Qualität sinkt');
  t.ok(true, 'langsames Gerät: Qualität passt sich an');
  t.ok(await page.evaluate(() => !Object.keys(localStorage).some((k) => /quality/.test(k))), 'und wird nicht auf andere Geräte übertragen');
};
