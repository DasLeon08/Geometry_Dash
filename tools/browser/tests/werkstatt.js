// Würfel-Werkstatt und eigene Melodie: würfeln, übernehmen, Töne malen, veröffentlichen, bei anderen hören
'use strict';
const { until, wait } = require('../env.js');
module.exports = async (t) => {
  const { env } = t;
  const p = await env.open(await env.device({ viewport: { width: 960, height: 540 } }));
  await p.click('#cmBtn'); await p.click('#cmTabMine'); await p.click('#cmDice'); await wait(400);
  await t.shot(p, 'wuerfel');
  const rows = () => p.evaluate(() => NeonWerkstatt.card.rows.join('/'));
  const a = await rows(); await p.click('#wuRoll'); t.ok(a !== await rows(), 'jeder Wurf gibt ein anderes Level');
  // Auswahl wirkt
  await p.locator('#wuKinds button', { hasText: /^Rakete$/ }).click(); await p.locator('#wuKinds button', { hasText: /^Kugel$/ }).click(); await p.locator('#wuKinds button', { hasText: /^Wasser$/ }).click(); await p.locator('#wuKinds button', { hasText: /^Würfel$/ }).click();
  t.ok(await p.evaluate(() => { const r = NeonWerkstatt.card.rows.join(''); return /[hO]/.test(r) && !/[SBFWRPX]/.test(r); }), 'nur Wasser gewählt: Wasser kommt vor, keine Rakete');
  await p.locator('#wuKinds button', { hasText: /^Wasser$/ }).click(); t.eq(await p.locator('#wuKinds button.on').count(), 1, 'eine Figur bleibt immer gewählt');
  await p.locator('#wuLevel button', { hasText: 'Schwer' }).click(); await p.locator('#wuLength button', { hasText: 'Lang' }).click();
  t.ok(await p.evaluate(() => NeonWerkstatt.card.difficulty === 3 && NeonWerkstatt.card.rows[0].length > 600), 'Härte und Länge wirken'); await t.shot(p, 'lang');
  await p.locator('#wuLength button', { hasText: 'Kurz' }).click(); await p.locator('#wuLevel button', { hasText: 'Leicht' }).click();
  await p.click('#wuTake'); await until(() => p.evaluate(() => NeonHop.game.scene === 'editor'), 6000, 'Editor');
  t.ok(await p.evaluate(() => NeonEditor.drafts.length === 1 && NeonEditor.current.rows.join('/').startsWith(NeonWerkstatt.card.rows[0].slice(0, 100)) && document.getElementById('wuerfel').classList.contains('hidden')), 'gewürfeltes Level ist ein normaler Entwurf'); await wait(300); await t.shot(p, 'editor');
  // Melodie malen
  await p.click('#edSettingsBtn'); await p.click('#edTune'); await wait(400);
  const at = async (x, y) => { const b = await p.locator('#meGrid').boundingBox(); return [b.x + b.width * (x + 0.5) / 32, b.y + b.height * (9.5 - y) / 10]; };
  const m = async (x, y) => { const q = await at(x, y); await p.mouse.move(q[0], q[1]); };
  await m(0, 0); await p.mouse.down(); await m(1, 1); await m(2, 2); await m(3, 3); await p.mouse.up();
  await m(8, 9); await p.mouse.down(); await p.mouse.up();
  t.eq(await p.evaluate(() => NeonEditor.current.tune), '0123....9.......................', 'Töne malen, ein Ton je Spalte');
  await m(8, 9); await p.mouse.down(); await p.mouse.up(); t.eq(await p.evaluate(() => NeonEditor.current.tune[8]), '.', 'nochmals tippen löscht');
  await p.click('#mePlay'); await wait(700); await t.shot(p, 'melodie');
  t.ok(await p.evaluate(() => document.getElementById('mePlay').textContent === 'Stopp' && GameAudio.isPlaying()), 'Anhören spielt');
  await p.click('#meRoll'); const tune = await p.evaluate(() => NeonEditor.current.tune); t.ok(/^[.0-9]{32}$/.test(tune) && tune !== '0123............................', 'Melodie würfeln (' + tune + ')');
  await p.keyboard.press('Escape'); t.ok(await p.evaluate(() => document.getElementById('melodie').classList.contains('hidden') && !document.getElementById('edSettings').classList.contains('hidden') && /♪/.test(document.getElementById('edTune').textContent)), 'Escape schliesst nur die Melodie');
  await p.click('#edSettingsDone');
  t.eq(await p.evaluate(() => { const d = NeonEditor.buildDef(NeonEditor.current); return [d.music.tune, d.music.bpm === LEVELS[NeonEditor.current.music].music.bpm]; }), [tune, true], 'Level spielt die eigene Melodie');
  // Melodie für jedes Lied möglich, auch für die Klassik-Stücke
  t.eq(await p.evaluate(() => LEVELS.map((l) => GameAudio.withTune(l.music, '5'.repeat(32))).filter((q) => q.tune !== '5'.repeat(32) || q.style || !q.prog || !q.scale || !(q.bpm > 40)).length), 0, 'geht mit jedem Lied');
  // veröffentlichen: ein leeres Level mit Zahlen im Replay wäre ungültig, darum wirklich schaffen
  await p.evaluate(() => { const d = NeonEditor.current; d.rows = d.rows.map((r, i) => (i === 7 ? '.'.repeat(8) + 'c.c.c.c.c.c' : '').padEnd(60, '.')); d.name = 'Mit Melodie'; NeonEditor.saveNow(); document.getElementById('edTest').click(); });
  await until(() => p.evaluate(() => NeonHop.game.scene === 'win'), 25000, 'Ziel im Test');
  await p.evaluate(async () => { const d = NeonEditor.drafts.find((x) => x.name === 'Mit Melodie'); await NeonCommunity.publish(d); });
  const online = (await (await fetch(env.api + '/api/levels')).json()).items[0];
  t.eq([online.name, online.tune], ['Mit Melodie', tune], 'Server speichert die Melodie');
  // anderer Spieler: spielt das Level, hört die Melodie
  const q = await env.open(await env.device({ viewport: { width: 960, height: 540 } }));
  await q.click('#cmBtn'); await until(() => q.evaluate(() => /Mit Melodie/.test(document.getElementById('cmFindList').textContent)), 8000, 'Level in der Liste');
  await q.locator('#cmFindList .cm-item, #cmFindList .on-card, #cmFindList > *').filter({ hasText: 'Mit Melodie' }).first().locator('button').first().click();
  await until(() => q.evaluate(() => NeonHop.game.scene === 'play'), 8000, 'gestartet');
  t.eq(await q.evaluate(() => NeonHop.game.level.def.music.tune), tune, 'andere hören die Melodie');
  // Änderung der Melodie macht die Online-Version alt; kaputte Melodie wird verworfen
  t.eq(await p.evaluate(() => { const d = NeonEditor.drafts.find((x) => x.name === 'Mit Melodie'), h = NeonEditor.contentHash(d); const e = Object.assign({}, d, { tune: '1'.repeat(32) }), f = Object.assign({}, d, { tune: '' }); return [NeonEditor.contentHash(e) !== h, NeonEditor.contentHash(f) !== h, NeonEditor.levelHash(e) === NeonEditor.levelHash(d)]; }), [true, true, true], 'andere Melodie = neue Version, bleibt aber geschafft');
  await p.evaluate(() => { const k = 'neonhop.editor.v1', o = JSON.parse(localStorage.getItem(k)); o.drafts.forEach((d) => { d.tune = '<b>böse</b>'; }); localStorage.setItem(k, JSON.stringify(o)); });
  await p.reload(); await until(() => p.evaluate(() => !!window.NeonWerkstatt), 9000, 'neu geladen');
  t.eq(await p.evaluate(() => NeonEditor.drafts.map((d) => d.tune)), ['']. concat([]), 'kaputte Melodie wird verworfen');
};
