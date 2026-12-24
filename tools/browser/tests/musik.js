// Musikbox: Lieder freischalten, abspielen, weiterschalten, Lied fürs Menü
'use strict';
const { until, wait } = require('../env.js');
module.exports = async (t) => {
  const { env } = t;
  const p = await env.open(await env.device({ viewport: { width: 1280, height: 720 } }));
  const st = () => p.evaluate(() => NeonMusik.state());
  await p.click('#hallBtn'); await p.click('#hall-musik');
  t.eq(await p.evaluate(() => [NeonMusik.SONGS.length === LEVELS.length + 9, document.querySelectorAll('#mbList .mb-song:not(.locked)').length, NeonMusik.SONGS.every((s) => s.def && s.def.bpm && GameAudio.songLength(s.def) > 15)]), [true, 1, true], 'ein Lied pro Level, Fest und Modus; am Anfang ist nur das Menü-Lied offen');
  await p.locator('#mbList .mb-song').nth(3).click();
  await until(async () => /Spiel zuerst Level 1/.test(await p.evaluate(() => document.getElementById('toast').textContent)), 4000, 'Hinweis');
  t.eq((await st()).id, 'menu', 'gesperrtes Lied spielt nicht und sagt, was fehlt');
  await p.click('#mbClose');
  await p.evaluate(() => { ['erster-sprung', 'sonnenpfad', 'fuer-elise'].forEach((id) => { NeonHop.save.levels[id] = { best: 20, practice: 0, attempts: 2, coins: [], done: false }; }); NeonHop.writeSave(); NeonMusik.open(); });
  await p.locator('#mbList .mb-song[data-id="sonnenpfad"]').click();
  await until(() => p.evaluate(() => GameAudio.songTime() > 1), 9000, 'spielt');
  const s1 = await p.evaluate(() => { const d = GameAudio.spectrum(); return [Math.max(...d.freq), Math.max(...d.wave) - Math.min(...d.wave)]; });
  t.ok(s1[0] > 40 && s1[1] > 3, 'es klingt, und das Bild bekommt die Töne (' + s1.join(', ') + ')');
  await t.shot(p, 'disco');
  await p.click('#mbView'); await p.click('#mbView'); await wait(300);
  t.eq((await st()).view, 2, 'Tippen wechselt das Bild');
  // am Ende kommt das nächste Lied, mit Wiederholen dasselbe
  const jump = () => p.evaluate(() => { window.LEN = window.LEN || GameAudio.songLength; GameAudio.songLength = () => GameAudio.songTime() + 0.6; });
  await jump(); await p.evaluate(() => { const id = NeonMusik.state().id; window.WAS = id; GameAudio.songLength = () => 3; });
  await until(async () => (await st()).id !== 'sonnenpfad', 9000, 'nächstes Lied');
  t.eq((await st()).id, 'fuer-elise', 'nach einem Durchgang kommt das nächste offene Lied');
  await p.click('#mbRepeat'); await wait(5200);
  t.eq(await p.evaluate(() => [NeonMusik.state().id, GameAudio.songTime() < 3.4]), ['fuer-elise', true], 'Wiederholen bleibt beim Lied und beginnt von vorne');
  await p.evaluate(() => { GameAudio.songLength = window.LEN; });
  // Tempo
  await p.click('#mbRate');
  const a = await p.evaluate(() => [GameAudio.songTime(), performance.now()]); await wait(1500); const b = await p.evaluate(() => [GameAudio.songTime(), performance.now()]);
  const pace = (b[0] - a[0]) / ((b[1] - a[1]) / 1000);
  t.ok(pace > 1.12 && pace < 1.38, 'Tempo 125 % (' + pace.toFixed(2) + ')');
  // Lied fürs Menü
  await p.click('#mbMenu'); await p.click('#mbPlay');
  t.ok(await p.evaluate(() => !GameAudio.isPlaying() && NeonHop.more.song === 'fuer-elise'), 'Pause hält an, Lied fürs Menü gemerkt');
  await p.click('#mbClose');
  t.ok(await p.evaluate(() => GameAudio.isPlaying() && GameAudio.isMenuSong() && GameAudio.position() !== null), 'nach dem Schliessen läuft das gewählte Lied im Menü');
  const c = await p.evaluate(() => [GameAudio.songTime(), performance.now()]); await wait(1200); const d = await p.evaluate(() => [GameAudio.songTime(), performance.now()]);
  t.ok(Math.abs((d[0] - c[0]) / ((d[1] - c[1]) / 1000) - 1) < 0.12, 'wieder in normalem Tempo');
  await p.reload(); await p.waitForFunction(() => window.NeonMusik); await p.mouse.click(5, 5); await wait(500);
  t.ok(await p.evaluate(() => { return GameAudio.isMenuSong() && GameAudio.position() !== null; }), 'auch nach dem Neuladen');
  // Im Level läuft das Lied des Levels, zurück im Menü wieder das gewählte
  await p.evaluate(() => NeonHop.startLevel(1, false)); await wait(300);
  t.ok(await p.evaluate(() => !GameAudio.isMenuSong() && GameAudio.position() === null), 'im Level spielt das Lied des Levels');
  await p.evaluate(() => { NeonHop.goMenu(); NeonMusik.open(); NeonMusik.start(NeonMusik.byId('menu')); });
  await p.click('#mbMenu'); await p.click('#mbClose');
  t.eq(await p.evaluate(() => [NeonHop.more.song, GameAudio.isMenuSong(), GameAudio.position()]), ['', true, null], 'zurück zum Original');
};
