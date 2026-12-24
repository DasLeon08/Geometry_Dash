// Zu zweit an einem Gerät: Tasten, Finger, Herzen, Wiedereinstieg, Duell und Team
'use strict';
const { until, wait } = require('../env.js');
const bot = require('../bot.js');
module.exports = async (t) => {
  const { env } = t;
  const p = await env.open(await env.device({ viewport: { width: 960, height: 540 } }));
  await bot(p);
  // Mitspieler, die von selbst fahren: k = Spieler, off = lässt absichtlich los
  await p.evaluate(() => {
    window.DRIVE = [true, true]; NeonDuo.seed = 77;
    const wrap = () => {
      const m = NeonHop.game.mod;
      if (!m || !m.duo || m.driven) return;
      m.driven = true;
      const sim = m.simulate.bind(m), st = [{ plan: [], n: 0 }, { plan: [], n: 0 }];
      m.simulate = (dt) => {
        m.players.forEach((q, k) => {
          const a = st[k];
          if (!DRIVE[k] || q.out > 0 || q.gone || m.over) { a.plan = []; a.n = 0; return; }
          if (a.n % BOT.STEP === 0) { if (!a.plan.length || a.n >= 40) { a.plan = BOT.plan(m.level, q.s, q.held); a.n = 0; } m.press(k, !!a.plan.shift()); }
          a.n++;
        });
        sim(dt);
      };
    };
    setInterval(wrap, 5);
  });
  await p.evaluate(() => { NeonHall.open(); });
  await p.click('#hall-duo');
  await t.shot(p, 'fenster');
  await p.click('#duTeam');
  await p.click('#duGo');
  await wait(1200);
  await t.shot(p, 'start');
  t.ok(await p.evaluate(() => NeonHop.game.scene === 'play' && NeonHop.game.mod.duo && document.getElementById('duo').classList.contains('hidden')), 'Team-Spiel startet');
  await until(() => p.evaluate(() => NeonHop.game.state.x > 90), 25000, '90 m');
  t.ok(await p.evaluate(() => NeonHop.game.mod.players.every((q) => !q.s.dead) && NeonHop.game.mod.players[0].s.x === NeonHop.game.mod.players[1].s.x), 'beide laufen gleichauf');
  await t.shot(p, 'team');
  // Spieler 2 stirbt: Herz weg, steigt beim anderen wieder ein
  const falls = await p.evaluate(() => { const m = NeonHop.game.mod; m.players[1].safe = 0; m.players[1].s.dead = true; return m.players[1].falls; });
  await until(() => p.evaluate(() => NeonHop.game.mod.players[1].out > 0), 3000, 'ausgesetzt');
  await wait(250); await t.shot(p, 'aus');
  t.ok(await p.evaluate((n) => { const m = NeonHop.game.mod; return m.players[1].falls === n + 1 && m.pool === 5 - m.players[0].falls - m.players[1].falls; }, falls), 'Sturz kostet ein gemeinsames Herz');
  await until(() => p.evaluate(() => { const [a, b] = NeonHop.game.mod.players; return b.out === 0 && b.safe > 0 && !b.s.dead && Math.abs(a.s.x - b.s.x) < 1e-9; }), 4000, 'wieder da');
  t.ok(true, 'steigt beim anderen wieder ein und ist kurz geschützt');
  await until(() => p.evaluate(() => { const m = NeonHop.game.mod; if (m.pool < 3) throw new Error('Strecke 77 zu schwer für den Test-Mitspieler'); return m.players.every((q) => !q.out); }), 3000, 'beide da');
  // beide zugleich weg: zurück an eine ruhige Stelle
  const now = await p.evaluate(() => { const m = NeonHop.game.mod; const before = m.pool; m.players.forEach((q) => { q.safe = 0; q.s.dead = true; }); return [before, NeonHop.game.state.x]; });
  await until(() => p.evaluate((a) => NeonHop.game.mod.pool === a - 2 && NeonHop.game.mod.players.every((q) => !q.s.dead && q.safe > 0), now[0]), 4000, 'zurückgesetzt');
  t.ok(await p.evaluate((x) => NeonHop.game.state.x < x && NeonHop.game.state.x > x - 60 && !NeonHop.game.state.dead, now[1]), 'beide zugleich: ein Stück zurück, weiter geht es');
  // Pause mit gehaltener Taste
  await p.evaluate(() => { DRIVE[0] = DRIVE[1] = false; });
  await p.keyboard.down('KeyW'); await p.keyboard.press('Escape'); await wait(150);
  t.ok(await p.evaluate(() => NeonHop.game.paused && / m$/.test(document.getElementById('pausePct').textContent) && document.getElementById('watchBtn').classList.contains('hidden')), 'Pause zeigt Meter, kein Vorspielen');
  await t.shot(p, 'pause');
  await p.evaluate(() => { DRIVE[0] = DRIVE[1] = true; });
  await p.keyboard.press('Escape'); await p.keyboard.up('KeyW');
  // bis zum Ende
  await p.evaluate(() => { DRIVE[0] = DRIVE[1] = false; });
  await until(() => p.evaluate(() => !document.getElementById('duo').classList.contains('hidden')), 60000, 'Ergebnis');
  t.ok(await p.evaluate(() => /im Team/.test(document.getElementById('duTitle').textContent) && NeonHop.more.duo.best > 80 && NeonHop.more.duo.games === 1 && NeonHop.stats.ach['duo-1'] && NeonHop.save.infBest === 0), 'Team-Ergebnis gespeichert, Infinity-Bestwert unberührt');
  // Duell mit echten Tasten
  await p.click('#duDuell'); await p.evaluate(() => { DRIVE[0] = true; DRIVE[1] = false; });
  await p.click('#duGo'); await wait(400);
  await p.keyboard.down('ArrowUp');
  await until(() => p.evaluate(() => NeonHop.game.mod.players[1].held && !NeonHop.game.mod.players[1].s.onGround), 3000, 'Sprung');
  t.ok(await p.evaluate(() => !NeonHop.game.mod.players[0].want), 'Pfeiltaste bewegt nur Spieler 2');
  await p.keyboard.up('ArrowUp');
  await until(() => p.evaluate(() => !document.getElementById('duo').classList.contains('hidden')), 60000, 'Duell zu Ende');
  await t.shot(p, 'sieg');
  t.ok(await p.evaluate(() => document.getElementById('duTitle').textContent === 'Spieler 1 gewinnt!' && document.getElementById('duBox0').classList.contains('win') && /1 : 0/.test(document.getElementById('duText').textContent)), 'Spieler 1 gewinnt das Duell, Stand 1 : 0');
  // abbrechen: zurück zur Auswahl
  await p.click('#duGo'); await wait(300); await p.keyboard.press('Escape'); await p.click('#menuBtn'); await wait(200);
  t.ok(await p.evaluate(() => NeonHop.game.scene === 'menu' && !NeonHop.game.mod && !document.getElementById('duo').classList.contains('hidden')), 'Abbrechen führt zurück zur Auswahl');
  await p.click('#duBox1');
  t.ok(await p.evaluate(() => { const d = NeonHop.more.duo; return NeonHop.unlocked('color', d.color) && NeonHop.unlocked('face', d.face) && d.color !== NeonHop.save.color; }), 'Aussehen von Spieler 2: nur Freigeschaltetes');
  await p.click('#duClose');
  // Handy: linke und rechte Hälfte, zwei Finger gleichzeitig
  const h = await env.open(await env.device({ viewport: { width: 740, height: 360 }, hasTouch: true, isMobile: true }));
  await h.evaluate(() => NeonDuo.open()); await t.shot(h, 'handy-fenster');
  t.ok(await h.evaluate(() => { const r = document.querySelector('#duo .panel').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && /Hälfte/.test(document.getElementById('duKey0').textContent); }), 'Handy: Fenster passt, Seiten erklärt');
  await h.tap('#duGo'); await wait(500);
  const fire = (type, id, x) => h.evaluate(([a, b, c]) => document.getElementById('game').dispatchEvent(new PointerEvent(a, { pointerId: b, clientX: c, clientY: 200, bubbles: true, pointerType: 'touch', isPrimary: b === 1, button: 0 })), [type, id, x]);
  await fire('pointerdown', 1, 100); await fire('pointerdown', 2, 600); await wait(100);
  t.eq(await h.evaluate(() => NeonHop.game.mod.players.map((q) => q.held)), [true, true], 'zwei Finger gleichzeitig: beide springen');
  await fire('pointerup', 1, 100); await wait(60);
  t.eq(await h.evaluate(() => NeonHop.game.mod.players.map((q) => q.held)), [false, true], 'ein Finger los: nur diese Seite');
  await t.shot(h, 'handy');
};
