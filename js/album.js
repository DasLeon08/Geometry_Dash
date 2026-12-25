/*
 * Neon Hop – Sammelalbum: 44 Karten mit kurzen Geschichten zu Welten, Bossen, Begleitern und Figuren. Eine Karte kommt ins Album,
 * sobald man das Gezeigte im Spiel geschafft oder gefunden hat; das wird aus dem vorhandenen Fortschritt berechnet. Gespeichert wird
 * nur, welche Karten man schon angeschaut hat (more.album). Reihenfolge und Kennungen nie ändern.
 */
(function () {
  'use strict';
  const N = window.NeonHop, A = window.GameAudio, G = N.gfx, SC = window.NeonScenery, P = window.NeonPets, L = window.LEVELS, $ = (id) => document.getElementById(id);
  const WORLD = window.NeonKarte.WORLD, bossKinds = window.NeonKonterRules.BOSSES.map((b) => b.kind), BOSS_LEVEL = [15, 30, 40, 50, 62, 74, 86, 99, 111, 124, 137, 150];
  const T_WORLD = [
    'Hier fing alles an. Eines Nachts ging in der Stadt das Licht aus, und nur ein einziger Würfel leuchtete weiter. Seither hüpft er, damit es hell bleibt.',
    'In der alten Fabrik am Stadtrand kann man werden, was man will: Kugel, Ufo oder Welle. Man muss nur durch das richtige Portal.',
    'Über den Dächern beginnt ein zweiter Himmel. Die Wolken sind so dicht, dass man darauf liegen und der Musik zuhören kann.',
    'So weit draussen vergeht die Zeit nicht überall gleich schnell. Mancher Stern, den du siehst, ist längst weitergezogen.',
    'Hier dauert die längste Nacht des Jahres ein ganzes Jahr. Zum Glück hängt jemand überall Laternen auf.',
    'Der Boden knackt, die Luft flimmert. Die Schmiede am Vulkan arbeitet Tag und Nacht, aber niemand weiss, für wen.',
    'Ein Programm hat sich verrechnet und eine ganze Welt daraus gemacht. Manche Wände sind nur da, wenn man hinschaut.',
    'Tausend Zahnräder und eine einzige Feder. Angeblich bleibt die Zeit stehen, wenn hier etwas klemmt. Bitte nichts anfassen.',
    'Unten ist es still, bis auf das Blubbern. Die Fische kennen den Weg, verraten ihn aber nur, wenn man langsam sinkt.',
    'Einmal im Jahr? Von wegen. Dieser Jahrmarkt zieht nie weiter, weil niemand das Licht ausmachen mag.',
    'Hier klingt jeder Schritt. Die grossen Meister haben ihre Melodien dagelassen, spielen musst du sie selbst.',
    'Keine Luft, kein Oben, kein Unten. Dafür die schönste Aussicht auf die kleine Stadt, in der alles anfing.',
  ];
  const T_BOSS = [
    'Eigentlich will er nur umarmt werden. Weil das nie klappt, ist er schlecht gelaunt.',
    'Er war schon alles einmal, nur noch nie zufrieden. Frag ihn nicht, wie er wirklich aussieht. Er weiss es selbst nicht mehr.',
    'Er hat nicht Hunger, er ist Hunger. Die Ringe sind Reste vom Abendessen.',
    'Kennst du das, wenn ein Nachmittag plötzlich vorbei ist? Das war er.',
    'Seine Krone schmilzt nie, sein Herz schon ein wenig. Im Sommer hat er Ferien, und niemand weiss, wo.',
    'Das Herz des Vulkans. Er meint es nicht böse, er ist einfach sehr, sehr warm.',
    'Ein Auge, das alles sieht, aber nichts scharf. Es starrt dich an, weil es dich für einen Fehler hält.',
    'Seit zweihundert Jahren kein einziger Schlag zu spät. Ferien findet er unpünktlich.',
    'Acht Arme, acht Meinungen. Nur beim Zupacken sind sich alle einig.',
    'Meine Damen und Herren! Er kann jonglieren, zaubern und verschwinden. Nur verlieren kann er nicht gut.',
    'Er hört jeden falschen Ton, auch die gedachten. Wer im Takt bleibt, den lässt er vorbei.',
    'Er regiert über Staub und Stille und findet beides herrlich. Besuch ist er nicht gewohnt.',
  ];
  const T_PET = {
    glimm: 'Leuchtet, wenn es sich freut. Also fast immer.', blip: 'Ist auf der falschen Erde gelandet und findet sie besser als die richtige.', kris: 'Kam aus der Kristallhöhle mit. Klingt ganz leise, wenn man dagegenstupst.', nova: 'Ein Stern, der noch übt. Abends klappt das Strahlen schon recht gut.',
    flocke: 'Kann nicht fliegen, rutscht aber allen davon.', glutzi: 'Niest Funken. Taschentücher sind zwecklos.', bitti: 'Besteht aus vierundsechzig Punkten und kennt jeden davon beim Namen.', tick: 'Einmal aufziehen reicht bis zum Abend. Träumt von einem Rennen gegen sich selbst.',
    blubb: 'Bläst sich auf, wenn es spannend wird. Bei Bossen ist Blubb kugelrund.', knoten: 'Bitte in seiner Nähe keine Stacheln erwähnen.', mezzo: 'Singt immer knapp daneben und trifft damit genau.', huiuh: 'Erschrickt vor dem eigenen Spiegelbild. Zum Glück hat es keins.',
  };
  const FORMS = [
    ['cube', 'Würfel', 'Vier Ecken, kein Plan, viel Mut. Er springt lieber einmal zu viel als einmal zu wenig.', 'springen'], ['ship', 'Rakete', 'Eine Badewanne mit Antrieb, sagt der Würfel. Ein Raumschiff, sagt die Rakete.', 'rakete'],
    ['ball', 'Kugel', 'Hat oben und unten nie auseinandergehalten und daraus eine Kunst gemacht.', 'kugel'], ['ufo', 'Ufo', 'Hüpft in der Luft, als wäre dort ein Boden. Vielleicht ist dort einer.', 'ufo'],
    ['wave', 'Welle', 'Kennt nur schräg. Geradeaus findet sie langweilig.', 'welle'], ['robot', 'Roboter', 'Die Beine sind für hohe Sprünge gebaut, das Gesicht für Höflichkeit.', 'roboter'],
    ['spider', 'Spinne', 'Braucht keinen Sprung. Sie ist einfach schon drüben.', 'spinne'], ['swing', 'Schaukel', 'Weiss nie, ob es gerade hinauf oder hinunter geht, und lacht trotzdem.', 'schaukel'],
  ];
  const levelDone = (i) => { const q = N.save.levels[L[i].id]; return !!(q && q.done); }, inWorld = (w) => L.some((d, i) => d.world === w && levelDone(i));
  const withTag = (name) => L.some((d, i) => levelDone(i) && window.NeonKarte.tags[i].includes(name));
  const CARDS = [].concat(
    WORLD.slice(1, 13).map((name, i) => ({ id: 'w' + (i + 1), page: 0, name, sub: 'Welt ' + (i + 1), text: T_WORLD[i], how: 'Schaffe ein Level in Welt ' + (i + 1), has: () => inWorld(i + 1), paint: (c, w, h) => world(c, w, h, i + 1) })),
    bossKinds.map((k, i) => ({ id: 'b' + k, page: 1, name: SC.BOSS_NAMES[k], sub: 'Boss', text: T_BOSS[i], how: 'Besiege diesen Boss im Level, im Boss-Rush oder im Duell', has: () => levelDone(BOSS_LEVEL[i] - 1) || !!(N.more.konter.won & (1 << i)) || N.extra.rush > i, paint: (c, w, h, t) => boss(c, w, h, k, i, t) })),
    P.PETS.map((p) => ({ id: 'p' + p.id, page: 2, name: p.name, sub: p.kind || 'Begleiter', text: T_PET[p.id], how: 'Finde diesen Begleiter', has: () => N.more.pets[p.id] !== undefined, paint: (c, w, h, t) => pet(c, w, h, p, t) })),
    FORMS.map(([m, name, text, lesson]) => ({ id: 'f' + m, page: 3, name, sub: 'Figur', text, how: 'Schaffe ein Level oder eine Lektion mit dieser Figur', has: () => (m === 'cube' ? L.some((d, i) => levelDone(i)) : withTag(name)) || !!N.more.school[lesson], paint: (c, w, h, t) => form(c, w, h, m, t) })));
  const PAGES = ['Welten', 'Bosse', 'Begleiter', 'Figuren'];
  const owned = () => CARDS.filter((q) => q.has()), fresh = () => owned().filter((q) => !N.more.album[q.id]).length;

  // ----- Bilder ---------------------------------------------------------------------------------------------------------------
  function back(c, w, h, a, b) { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, w, h); }
  const art = {};
  function world(c, w, h, n) {
    const i = L.findIndex((d) => d.world === n) + 2; if (!art[n]) { const cv = document.createElement('canvas'); cv.width = 480; cv.height = 300; cv.style.width = '240px'; cv.style.height = '150px'; const def = L[i]; N.drawCardArt(cv, def, window.Engine.parseLevel(def)); art[n] = cv; }
    c.drawImage(art[n], 0, 0, w, h);
  }
  function boss(c, w, h, k, i, t) { const d = L[BOSS_LEVEL[i] - 1].colors; back(c, w, h, d.bgTop, d.bgBottom); c.save(); c.translate(w / 2, h / 2 + Math.sin(t * 1.7) * h * 0.03); SC.boss(c, k, h * 0.27, t, 0.3 + 0.3 * Math.sin(t * 5), 0, 0); c.restore(); }
  function pet(c, w, h, p, t) { back(c, w, h, '#cfe6ff', '#f3e6ff'); c.fillStyle = 'rgba(29,20,66,0.12)'; c.beginPath(); c.ellipse(w / 2, h * 0.82, h * 0.24, h * 0.05, 0, 0, Math.PI * 2); c.fill(); P.paint(c, p, w / 2, h * 0.52 + Math.sin(t * 2.6) * h * 0.04, h * 0.25, { t, stage: N.more.pets[p.id] === undefined ? 0 : P.stageOf(p), mood: 'happy' }); }
  function form(c, w, h, m, t) {
    back(c, w, h, '#1b2a6b', '#3b66e0'); c.fillStyle = '#8adcff'; c.fillRect(0, h * 0.8, w, 2.5); const cam = G.camX, z = h / 150;
    c.save(); c.translate(w / 2, h * 0.5 + (m === 'cube' ? -Math.abs(Math.sin(t * 3)) * h * 0.16 + h * 0.14 : Math.sin(t * 2.4) * h * 0.06)); c.scale(z * 1.7, z * 1.7); G.camX = 0; c.translate(-G.TS / 2, -G.groundY + G.TS / 2);
    G.drawAvatar(0, 0, m === 'cube' ? 0 : m === 'ball' ? t * 3 : Math.cos(t * 2.4) * -0.18, m, 1, G.playerColors(), false, 1, N.face); c.restore(); G.camX = cam;
  }

  // ----- Fenster --------------------------------------------------------------------------------------------------------------
  let page = 0, sel = null, raf = 0;
  function live() {
    if ($('album').classList.contains('hidden') || !sel) { raf = 0; return; }
    const have = sel.has(), t = N.save.fxReduced ? 0.4 : performance.now() / 1000;
    G.paintOn($('alPic'), 280, 190, (c, W, H) => { if (have) sel.paint(c, W, H, t); else { back(c, W, H, '#cfc9e6', '#aea6cf'); c.fillStyle = 'rgba(29,20,66,0.45)'; c.font = '700 84px ' + G.FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', W / 2, H / 2 + 4); } }, { keep: true });
    raf = have && !N.save.fxReduced && sel.page ? requestAnimationFrame(live) : 0;
  }
  function pick(q) {
    sel = q; const have = q.has(); if (have && !N.more.album[q.id]) { N.more.album[q.id] = 1; N.writeMore(); N.checkAch(); }
    $('alName').textContent = have ? q.name : '???'; $('alSub').textContent = q.sub; $('alText').textContent = have ? q.text : q.how + '.'; render(); if (!raf) raf = requestAnimationFrame(live);
  }
  function render() {
    const all = owned(); $('alCount').textContent = all.length + ' von ' + CARDS.length + ' Karten';
    const tabs = $('alTabs'); tabs.textContent = '';
    PAGES.forEach((name, i) => { const b = document.createElement('button'), n = all.filter((q) => q.page === i && !N.more.album[q.id]).length; b.textContent = name; b.className = i === page ? 'on' : ''; if (n) { const e = document.createElement('i'); e.textContent = n; b.appendChild(e); } b.onclick = () => { A.sfx('click'); page = i; const list = CARDS.filter((q) => q.page === i); pick(list.find((q) => q.has()) || list[0]); }; tabs.appendChild(b); });
    const box = $('alGrid'); box.textContent = '';
    CARDS.filter((q) => q.page === page).forEach((q) => {
      const b = document.createElement('button'), cv = document.createElement('canvas'), have = q.has(); b.className = 'al-card' + (q === sel ? ' on' : '') + (have ? '' : ' shut'); b.id = 'al-' + q.id; b.setAttribute('aria-label', have ? q.name : 'Noch nicht gefunden');
      G.paintOn(cv, 84, 57, (c) => { if (have) q.paint(c, 84, 57, 0.6); else { back(c, 84, 57, '#cfc9e6', '#aea6cf'); c.fillStyle = 'rgba(29,20,66,0.4)'; c.font = '700 28px ' + G.FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 42, 30); } });
      b.appendChild(cv); if (have && !N.more.album[q.id]) { const e = document.createElement('i'); e.textContent = 'neu'; b.appendChild(e); } b.onclick = () => { A.sfx('click'); pick(q); }; box.appendChild(b);
    });
  }
  function open() {
    const first = owned().find((q) => !N.more.album[q.id]) || owned()[0] || CARDS[0]; page = first.page; N.openWindow('album', true); pick(first);
  }
  $('alClose').onclick = () => { A.sfx('click'); N.openWindow('album', false); N.buildMenu(); };
  window.NeonAlbum = { open, CARDS, owned, fresh };
  window.NeonHall.add({
    id: 'album', name: 'Sammelalbum', text: 'Karten und Geschichten zu allem, was du geschafft hast', open, badge: () => { const n = fresh(); return n ? n + ' neu' : owned().length + '/' + CARDS.length; },
    paint: (cv) => G.paintOn(cv, 60, 60, (c) => { c.strokeStyle = G.INK; c.lineWidth = 3; c.lineJoin = 'round'; [[-0.16, 17, '#ffb0d0'], [0.13, 42, '#b0e0ff']].forEach(([r, x, col]) => { c.save(); c.translate(x, 32); c.rotate(r); c.fillStyle = '#fff8ec'; c.beginPath(); c.rect(-13, -19, 26, 38); c.fill(); c.stroke(); c.fillStyle = col; c.fillRect(-9, -15, 18, 17); c.fillStyle = 'rgba(29,20,66,0.35)'; c.fillRect(-9, 6, 18, 3); c.fillRect(-9, 11, 12, 3); c.restore(); }); c.save(); c.translate(15, 26); c.rotate(-0.16); G.cubeOn(c, 12, G.playerColors(), N.face); c.restore(); c.save(); c.translate(43, 26); SC.boss(c, 5, 6, 0.3, 0, 0, 0); c.restore(); }),
  });
})();
