// Spielablauf: Menü, Level, Pause, Sterben, Ziel, Münzen, Übung, Designs, alle Level laden
'use strict';
const { until, wait } = require('../env.js');
module.exports = async (t) => {
  const { env } = t;
  const page = await env.open(await env.device({ quality: 0 }));   // hier wird alles in voller Qualität gezeichnet
  const vis = (id) => page.evaluate((i) => !document.getElementById(i).classList.contains('hidden'), id);
  await wait(500);
  await t.shot(page, 'menue');
  const n = await page.evaluate(() => LEVELS.length);
  t.eq(await page.locator('.card').count(), n, 'jede Karte im Menü ist da (' + n + ')');
  // Welten-Tabs
  const worlds = await page.evaluate(() => Math.max(...LEVELS.map((l) => l.world)));
  for (let w = 1; w <= worlds; w++) {
    await page.click('#world' + w);
    await wait(700);
    t.ok(await page.evaluate((k) => document.getElementById('world' + k).classList.contains('on'), w), 'Tab Welt ' + w + ' springt hin');
  }
  // Level starten, sterben, Pause
  await page.evaluate(() => NeonHop.startLevel(0, false));
  await wait(300);
  t.ok(await vis('hud') && !(await vis('menu')), 'Level 1 startet');
  await page.keyboard.press('Escape');
  t.ok(await vis('pause'), 'Pause geht auf');
  const x1 = await page.evaluate(() => NeonHop.game.state.x);
  await wait(300);
  t.eq(await page.evaluate(() => NeonHop.game.state.x), x1, 'in der Pause steht das Spiel');
  await page.click('#resumeBtn');
  await until(() => page.evaluate(() => NeonHop.game.attempts > 1), 8000, 'neuer Versuch');
  t.ok(true, 'nach dem Sterben beginnt ein neuer Versuch');
  t.ok(await page.evaluate(() => NeonHop.save.levels['erster-sprung'].best > 0), 'Bestwert wird gespeichert');
  // Ziel mit Münzen
  await page.evaluate(() => { const g = NeonHop.game, s = g.state; g.level.objects.filter((o) => o.type === 'coin').forEach((o) => s.coins.add(o.id)); s.x = g.level.length - 4; s.y = 0; });
  await until(() => vis('win'), 6000, 'Ziel-Fenster');
  await t.shot(page, 'ziel');
  t.eq(await page.evaluate(() => { const s = NeonHop.save.levels['erster-sprung']; return [s.best, s.done, s.coins.length]; }), [100, true, 3], 'Ziel: 100 %, geschafft, 3 Münzen');
  await page.click('#nextBtn');
  await wait(200);
  t.eq(await page.evaluate(() => NeonHop.game.levelIndex), 1, 'Nächstes Level startet');
  // Übungsmodus
  await page.evaluate(() => NeonHop.startLevel(2, true));
  await wait(200);
  await page.keyboard.press('z');
  t.ok(await page.evaluate(() => NeonHop.game.checkpoints.length === 1), 'Checkpoint im Übungsmodus');
  // Designs
  await page.evaluate(() => NeonHop.goMenu());
  await page.click('#designBtn');
  await wait(150);
  await t.shot(page, 'designs');
  t.ok(await page.evaluate(() => /Münzen: 3 /.test(document.getElementById('dsStats').textContent)), 'Designs zählen die Münzen');
  await page.click('#dsDone');
  // Gemeldeter Fehler: als Schaukel nach oben ins Würfel-Portal, danach lief man an der Decke bis ins Ziel
  const swing = await page.evaluate(async () => {
    const i = LEVELS.findIndex((l) => l.id === 'schneekugel');
    NeonHop.startLevel(i, false);
    const g = NeonHop.game, portal = g.level.objects.filter((o) => o.type === 'cube').map((o) => o.x).sort((a, b) => b - a)[0];
    // im engen Gang hinter dem Schwerkraft-Portal, dann mit der echten Taste nach oben tippen
    Object.assign(g.state, { x: portal - 1.8, y: 0.5, vy: 0, mode: 'swing', gs: 1, twin: null, onGround: false });
    const key = (type) => window.dispatchEvent(new KeyboardEvent(type, { code: 'Space', key: ' ', bubbles: true }));
    key('keydown');
    const s = g.state, end = performance.now() + 5000;
    let up = false, released = false;
    while (performance.now() < end && !s.dead && !(s.mode === 'cube' && s.onGround)) {
      await new Promise((r) => requestAnimationFrame(r));
      if (s.mode === 'swing' && s.gs === -1) up = true;
      if (up && !released) { key('keyup'); released = true; }
    }
    return { up, mode: s.mode, gs: s.gs, dead: s.dead, low: s.y < 1.5, near: s.x < portal + 5 };
  });
  t.eq(swing, { up: true, mode: 'cube', gs: 1, dead: false, low: true, near: true }, 'Schaukel fliegt verdreht ins Würfel-Portal (Level 56) und landet auf dem Boden');
  // Lift (Welt 8): im echten Spiel aufspringen, mitfahren, Fahrt zählt in der Statistik
  const ride = await page.evaluate(async () => {
    NeonHop.startLevel(LEVELS.findIndex((l) => l.id === 'aufgezogen'), false);
    const g = NeonHop.game, lift = g.level.objects.find((o) => o.type === 'liftUp'), before = NeonHop.stats.lifts, s = g.state;
    Object.assign(s, { x: lift.x - 1, y: 1.05, vy: 0, onGround: false });
    let top = 0; const end = performance.now() + 5000;
    while (performance.now() < end && !s.dead && s.x < lift.x + 6.5) { await new Promise((r) => requestAnimationFrame(r)); if (s.onGround) top = Math.max(top, s.y); }
    return { dead: s.dead, rode: top > 3, counted: NeonHop.stats.lifts - before };
  });
  t.eq(ride, { dead: false, rode: true, counted: 1 }, 'Lift trägt die Figur hinauf und zählt als eine Fahrt');
  // Fortschrittsbalken: bei jedem Level gut sichtbar, im Menü und im Spiel
  await page.evaluate(() => NeonHop.goMenu());
  const pale = await page.evaluate(() => {
    const light = (h) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const cards = document.querySelectorAll('.card');
    return LEVELS.map((l, i) => {
      const c = NeonHop.barColor(l.colors), shown = cards[i].style.getPropertyValue('--c');
      return /^#[0-9a-f]{6}$/i.test(c) && shown === c && [light('#fff8ec'), light('#e6dccb')].every((bg) => (bg + 0.05) / (light(c) + 0.05) > 1.35) ? 0 : (i + 1) + ' ' + c;
    }).filter(Boolean);
  });
  t.eq(pale, [], 'Fortschrittsbalken sind bei allen ' + n + ' Leveln gut sichtbar');
  // Escape schliesst jedes Fenster im Menü
  const stuck = await page.evaluate(async () => {
    const out = [], hall = NeonHall.list.map((q) => [q.id, () => q.open()]), more = ['designBtn', 'achBtn', 'taskBtn', 'boardBtn', 'shopBtn', 'hallBtn', 'optBtn', 'cmBtn'].map((id) => [id, () => document.getElementById(id).click()]);
    const seen = () => Array.from(document.querySelectorAll('.overlay:not(.hidden)')).filter((e) => e.id !== 'menu').map((e) => e.id);
    NeonHop.goMenu();
    for (const [name, open] of hall.concat(more, [['malen', () => NeonMalen.open()], ['karte', () => NeonKarte.open()], ['begleiter', () => NeonPets.open()]])) {
      open(); await new Promise((r) => setTimeout(r, 40)); if (!seen().length) out.push(name + ' geht nicht auf');
      for (let i = 0; i < 3 && seen().length; i++) { document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); await new Promise((r) => setTimeout(r, 40)); }
      if (seen().length) { out.push(name + ': ' + seen().join('+')); document.querySelectorAll('.overlay.dim').forEach((e) => e.classList.add('hidden')); }
    }
    return out;
  });
  t.eq(stuck, [], 'Escape schliesst jedes Fenster im Menü');
  // alle Level kurz unverwundbar durchfahren: keine Fehler beim Zeichnen
  const bad = await page.evaluate(async () => {
    const out = [];
    const step = Engine.step;
    Engine.step = (s, l, h, dt) => { step(s, l, h, dt); if (s.dead) { s.dead = false; if (s.twin) s.twin.dead = false; s.events = s.events.filter((e) => e !== 'die'); } return s; };
    try {
      for (let i = 0; i < LEVELS.length; i++) {
        NeonHop.startLevel(i, false);
        const g = NeonHop.game;
        for (const k of [0.15, 0.5, 0.85]) { g.state.x = g.level.length * k; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); }
        if (!isFinite(g.state.x) || !isFinite(g.state.y)) out.push(i + 1);
      }
    } finally { Engine.step = step; }
    NeonHop.goMenu();
    return out;
  });
  t.eq(bad, [], 'alle ' + n + ' Level lassen sich zeichnen');
};
