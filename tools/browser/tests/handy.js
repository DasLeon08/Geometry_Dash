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
    await check('Menü', ['cmBtn', 'mpBtn', 'soundBtn', 'world1', 'world5', 'infBtn', 'dayBtn', 'boardBtn', 'world8', 'designBtn', 'taskBtn', 'achBtn', 'fxBtn']);
    for (const [label, open, close, extra] of [
      ['Designs', 'designBtn', 'dsDone', []], ['Erfolge', 'achBtn', 'acClose', ['acTabTasks', 'acTabAch']], ['Aufgaben', 'taskBtn', 'acClose', []], ['Rangliste', 'boardBtn', 'bdClose', ['bdDay', 'bdAll', 'bdTag']],
      ['Bauen', 'cmBtn', 'cmBack', ['cmTabFind', 'cmTabMine']], ['Mehrspieler', 'mpBtn', 'mpBack', ['mpCreate', 'mpJoin']]]) {
      await page.evaluate((i) => document.getElementById(i).click(), open);
      await wait(350);
      await t.shot(page, name + '-' + open);
      await check(label, extra.concat(close));
      await page.evaluate((i) => document.getElementById(i).click(), close);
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
    await page.click('#edBack');
  }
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
