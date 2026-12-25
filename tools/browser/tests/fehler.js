// Behobene Fehler (5.2): jeder Block stellt einen gemeldeten oder gefundenen Fehler nach
'use strict';
const { until, wait } = require('../env.js');
module.exports = async (t) => {
  const { env } = t;
  const page = await env.open(await env.device({ viewport: { width: 1100, height: 640 } }));
  const hidden = (id, p) => (p || page).evaluate((i) => document.getElementById(i).classList.contains('hidden'), id);
  const key = (type, code, repeat) => page.evaluate(([ty, c, r]) => window.dispatchEvent(new KeyboardEvent(ty, { code: c, repeat: !!r, bubbles: true, cancelable: true })), [type, code, repeat]);
  const nearGoal = (p) => (p || page).evaluate(() => { const g = NeonHop.game; Object.assign(g.state, { x: g.level.length - 2, y: 0, vy: 0, mode: 'cube', gs: 1, twin: null }); });

  // 1. Sprungtaste im Ziel gehalten oder getippt: das Ziel-Fenster muss trotzdem kommen
  await page.evaluate(() => NeonHop.startLevel(0, false));
  await nearGoal();
  await key('keydown', 'Space');
  await until(() => page.evaluate(() => NeonHop.game.scene === 'win'), 4000, 'Ziel');
  await key('keydown', 'Space', true); await key('keyup', 'Space'); await key('keydown', 'Space'); await key('keyup', 'Space');
  await until(async () => !(await hidden('win')), 4000, 'Ziel-Fenster trotz Sprungtaste');
  t.ok(true, 'Sprungtaste im Ziel startet das Level nicht neu');
  await key('keydown', 'Space'); await key('keyup', 'Space');
  t.ok(await page.evaluate(() => NeonHop.game.scene === 'play' && NeonHop.game.levelIndex === 0), 'im offenen Ziel-Fenster heisst Leertaste „Nochmal“');

  // eigenes Level: der geschaffte Lauf ging dabei verloren
  await page.evaluate(() => { window.exit = null; NeonHop.startCustom(Object.assign({}, LEVELS[0], { id: 'eigen', name: 'Eigen' }), { onExit: (r) => { window.exit = r; NeonHop.goMenu(); } }); });
  await nearGoal();
  await until(() => page.evaluate(() => NeonHop.game.scene === 'win'), 4000);
  await key('keydown', 'Enter'); await key('keyup', 'Enter');
  const exit = await until(() => page.evaluate(() => window.exit), 4000, 'Ergebnis des eigenen Levels');
  t.ok(exit.won === true && !!exit.replay, 'eigenes Level: geschafft zählt, auch mit Tippen im Ziel');

  // 2. Escape gehalten flackerte, Knöpfe im Pausen-Fenster gingen nicht mit der Tastatur
  await page.evaluate(() => NeonHop.startLevel(0, false));
  await key('keydown', 'Escape'); for (let i = 0; i < 5; i++) await key('keydown', 'Escape', true); await key('keyup', 'Escape');
  t.ok(await page.evaluate(() => NeonHop.game.paused), 'Escape gehalten: Pause bleibt offen');
  await page.focus('#menuBtn'); await page.keyboard.press('Enter');
  t.ok(await page.evaluate(() => NeonHop.game.scene === 'menu'), 'Enter drückt den ausgewählten Knopf im Pausen-Fenster');

  // 3. Zwei Finger: der auf „Checkpoint“ darf den auf dem Spielfeld nicht loslassen
  await page.evaluate(() => NeonHop.startLevel(3, true));
  const two = await page.evaluate(async () => {
    const c = document.getElementById('game'), f = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const ev = (el, type, id) => el.dispatchEvent(new PointerEvent(type, { pointerId: id, bubbles: true, cancelable: true }));
    ev(c, 'pointerdown', 11); await f();
    ev(document.getElementById('cpAdd'), 'pointerdown', 12); ev(document.getElementById('cpAdd'), 'pointerup', 12); await f();
    const still = NeonHop.game.state.prevHeld; ev(c, 'pointerup', 11); await f();
    return [still, NeonHop.game.state.prevHeld];
  });
  t.eq(two, [true, false], 'zweiter Finger auf einem Knopf lässt den ersten nicht los');

  // 4. Automatischer Checkpoint direkt vor dem Tod wird nicht gesetzt
  const cp = await page.evaluate(async () => {
    NeonHop.startLevel(0, true); const g = NeonHop.game, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    g.state.time = 5; g.lastAutoCp = 0; const end = performance.now() + 3000;
    while (!g.cpWait && performance.now() < end) await sleep(5);
    const waiting = !!g.cpWait && g.checkpoints.length === 0;
    g.state.dead = true; g.deathTimer = 0.05; await sleep(400);
    const after = g.checkpoints.length;
    g.state.time = 5; g.lastAutoCp = 0; g.state.x = 0; await sleep(1100);
    return [waiting, after, g.checkpoints.length >= 1 || g.attempts > 2];
  });
  t.eq(cp, [true, 0, true], 'automatischer Checkpoint zählt erst, wenn man danach noch lebt');

  // 5. Effekt-Einstellungen im Editor: jede Änderung zählt, nicht nur die erste
  await page.evaluate(() => { NeonHop.goMenu(); });
  await page.click('#cmBtn'); await page.click('#cmTabMine'); await page.click('#cmNew');
  await until(async () => !(await hidden('editor')), 3000, 'Editor');
  const fx = await page.evaluate(() => {
    const d = NeonEditor.current; d.extras = [{ x: 12, y: 3, t: 'zoom', p: { zoom: 1.1, dur: 1 } }]; NeonEditor.refresh();
    return typeof NeonEditor.openFx;
  });
  if (fx === 'function') {
    const val = await page.evaluate(() => {
      NeonEditor.openFx(NeonEditor.current.extras[0]);
      const r = document.querySelector('#edFxBody input[type=range]');
      for (const v of ['1', '1.15', '1.3']) { r.value = v; r.dispatchEvent(new Event('input')); }
      return [NeonEditor.current.extras[0].p.zoom, document.querySelector('#edFxBody b').textContent];
    });
    t.eq(val, [1.3, '1.3'], 'Effekt-Regler speichert den letzten Wert');
    // Rückgängig bei offenem Fenster: der Effekt ist weg, das Fenster auch
    const undone = await page.evaluate(async () => {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const c = document.getElementById('game'), G = NeonHop.gfx, tool = document.querySelectorAll('.ed-tool');
      [...tool].find((b) => /Blitz|Wackeln|Puls/.test(b.title + b.textContent)).click();
      const r = c.getBoundingClientRect(), k = r.width / G.viewW, at = { clientX: (G.wx(18) + 20) * k, clientY: (G.wy(6) + 20) * k, pointerId: 5, bubbles: true, cancelable: true }, n = NeonEditor.current.extras.length;
      c.dispatchEvent(new PointerEvent('pointerdown', at)); c.dispatchEvent(new PointerEvent('pointerup', at));
      const placed = NeonEditor.current.extras.length - n;
      if (document.getElementById('edFx').classList.contains('hidden')) NeonEditor.openFx(NeonEditor.current.extras.find((e) => e.t !== 'zoom'));
      const range = document.querySelector('#edFxBody input[type=range], #edFxBody button');
      document.getElementById('edUndo').click();
      if (range.tagName === 'INPUT') { range.value = '1'; range.dispatchEvent(new Event('input')); } else range.click();
      return [placed, NeonEditor.current.extras.length - n, document.getElementById('edFx').classList.contains('hidden')];
    });
    t.eq(undone, [1, 0, true], 'Rückgängig bei offenem Effekt-Fenster schliesst es ohne Fehler');
  } else t.ok(false, 'Editor bietet openFx für Tests an');
  await page.evaluate(() => { document.getElementById('edFx').classList.add('hidden'); });

  // 6. Veröffentlichen, während man weiterbaut; neue Version ersetzt die alte
  const pub = await page.evaluate(async () => {
    const d = NeonEditor.current, put = (x, y, ch) => { const i = 9 - y; d.rows[i] = d.rows[i].slice(0, x) + ch + d.rows[i].slice(x + 1); };
    d.name = 'Zweimal'; for (let k = 0; k < 6; k++) put(8 + k * 3, 0, 'c');
    const verify = () => { d.verified = { hash: 'x', replay: { h0: false, t: [] } }; };
    verify(); const p1 = NeonCommunity.publish(d); put(30, 8, 'c'); await p1;
    const first = d.published.id, fresh = d.published.hash === NeonEditor.contentHash(d);
    verify(); await NeonCommunity.publish(d); await new Promise((r) => setTimeout(r, 400));
    return { first, second: d.published.id, fresh };
  });
  const online = await (await fetch(env.api + '/api/levels')).json();
  t.ok(pub.fresh === false, 'wer beim Senden weiterbaut, sieht danach „ältere Version online“');
  t.ok(pub.first === pub.second && online.total === 1 && online.items[0].id === pub.second && /c/.test(online.items[0].rows[1]), 'die neue Version ersetzt die alte unter derselben Kennung (' + online.total + ' online)');
  // Zwei gleiche Entwürfe teilen sich eine Online-Version: der geänderte bekommt eine eigene, die andere bleibt
  const twins = await page.evaluate(async () => {
    const a = NeonEditor.current, b = JSON.parse(JSON.stringify(a)); b.id = 'zwilling-1'; NeonEditor.drafts.push(b);
    b.rows[2] = b.rows[2].slice(0, 25) + 'c' + b.rows[2].slice(26); b.verified = { hash: 'x', replay: { h0: false, t: [] } };
    await NeonCommunity.publish(b); return [a.published.id, b.published.id];
  });
  const both = await (await fetch(env.api + '/api/levels')).json();
  t.ok(twins[0] !== twins[1] && both.total === 2 && both.items.some((x) => x.id === twins[0]), 'eine Kopie zu veröffentlichen löscht das Level der anderen nicht');

  // Aufgaben: springt das Datum wegen einer falschen Uhr hin und her, bleibt der Stand
  const days = await page.evaluate(() => {
    const D = Date, real = NeonHop.stats.today; NeonHop.tasksToday(); NeonHop.stats.today.done = [0, 2]; NeonHop.stats.today.n.jumps = 42;
    const shift = (h) => { window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + h * 36e5); } static now() { return D.now() + h * 36e5; } }; };
    shift(24); NeonHop.tasksToday(); const next = NeonHop.stats.today.done.length; window.Date = D; NeonHop.tasksToday();
    const out = [next, NeonHop.stats.today.done.length, NeonHop.stats.today.n.jumps]; NeonHop.stats.today.done = []; return out;
  });
  t.eq(days, [0, 2, 42], 'Tagesaufgaben überstehen eine Uhr, die kurz den falschen Tag zeigt');
  // Musik startet nie in einem versteckten Tab
  t.eq(await page.evaluate(() => {
    let resumed = 0; const orig = AudioContext.prototype.resume; AudioContext.prototype.resume = function () { resumed++; return orig.call(this); };
    Object.defineProperty(document, 'hidden', { value: true, configurable: true }); GameAudio.pauseAll(); GameAudio.unlock(); NeonHop.goMenu();
    delete document.hidden; AudioContext.prototype.resume = orig; return resumed;
  }), 0, 'im Hintergrund startet keine Musik');

  // 7. Rangliste: schnelles Wechseln der Reiter mischt nichts
  await page.evaluate(() => NeonHop.goMenu());
  for (const n of ['Ada', 'Bo']) {
    const pk = 'test-schluessel-' + n + '-000000', s = await (await fetch(env.api + '/api/infinity/start', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ v: require('../../../js/infinite.js').VERSION, player: pk }) })).json();
    await fetch(env.api + '/api/infinity/submit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ run: s.run, replay: { h0: false, t: [] }, name: n, playerKey: pk }) });
  }
  await page.evaluate(() => { ['bdDay', 'bdAll', 'bdDay', 'bdAll', 'bdDay'].forEach((id) => document.getElementById(id).click()); });
  await wait(900);
  t.eq(await page.locator('#bdList li').count(), 2, 'Rangliste zeigt jeden nur einmal');
  await page.click('#bdClose');

  // 8. Falsch gehende Uhr (+3 Stunden) und gesperrter Speicher: Läufe zählen trotzdem
  const odd = async (init) => {
    const ctx = await env.device({ viewport: { width: 640, height: 360 } }); await ctx.addInitScript(init);
    const p = await env.open(ctx);
    await wait(700);
    const same = await p.evaluate(() => NeonCommunity.playerKey() === NeonCommunity.playerKey());
    await p.evaluate(() => NeonHop.startInfinity({ mode: 'tag' }));
    await until(async () => !(await hidden('infResult', p)), 40000, 'Lauf zu Ende');
    const text = await until(() => p.evaluate(() => { const x = document.getElementById('infRank').textContent; return /eingetragen/.test(x) ? '' : x; }), 6000, 'Antwort der Rangliste');
    await ctx.close();
    return { same, text };
  };
  const [clock, blocked] = await Promise.all([
    odd('{ const D = Date, off = 3 * 36e5; window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } }; }'),
    odd('Object.defineProperty(window, "localStorage", { get() { throw new DOMException("gesperrt", "SecurityError"); } });'),
  ]);
  t.ok(/^Rang auf der heutigen Strecke: \d/.test(clock.text), 'Uhr geht 3 Stunden vor: der Lauf zählt (' + clock.text + ')');
  t.ok(blocked.same && /^Rang auf der heutigen Strecke: \d/.test(blocked.text), 'gesperrter Speicher: der Lauf zählt (' + blocked.text + ')');

  // 9. Zeitstempel des ersten Bildes liegt vor dem Start (langsames Gerät): Zeit wird nie negativ, ein Zeichenfehler hält das Spiel nicht an
  const slow = await env.device({ viewport: { width: 640, height: 360 } });
  await slow.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); let n = 0; window.low = 0; window.requestAnimationFrame = (fn) => raf((ts) => { fn(n++ < 6 ? ts - 400 : ts); if (window.NeonHop) window.low = Math.min(window.low, NeonHop.now()); }); });
  const early = await env.open(slow); await wait(400);
  t.eq(await early.evaluate(() => window.low), 0, 'die Spielzeit läuft nie rückwärts');
  const goes = await early.evaluate(async () => {
    const P = CanvasRenderingContext2D.prototype, real = P.setTransform; let thrown = 0; const quiet = (e) => { if (/Probe/.test(e.message)) { e.preventDefault(); e.stopImmediatePropagation(); } }; window.addEventListener('error', quiet, true);
    P.setTransform = function (...a) { if (thrown++ < 1) throw new Error('Probe'); return real.apply(this, a); };
    await new Promise((r) => setTimeout(r, 200)); P.setTransform = real; const a = NeonHop.now(); await new Promise((r) => setTimeout(r, 300)); return thrown > 0 && NeonHop.now() > a;
  });
  t.ok(goes, 'nach einem Fehler beim Zeichnen läuft das Spiel weiter'); env.errors.splice(0, env.errors.length, ...env.errors.filter((e) => !/Probe/.test(e))); await slow.close();
};
