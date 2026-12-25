/*
 * Neon Hop – Sammeln: Erfolge und die Zeichnung von Spuren, Todes-Effekten und neuen Gesichtern.
 * Reine Daten und Zeichen-Funktionen; Speichern und Freischalten macht js/game.js.
 *
 * Erfolg: { id, name, text, goal, value(st, stats, save) } – value liefert den Fortschritt bis goal.
 *   st = designStats() (geschaffte Level, Münzen, Welten …), stats = Statistik, save = Spielstand
 */
(function (root) {
  'use strict';
  const cups = (m, min) => Object.values((m && m.pokal) || {}).filter((q) => Object.values(q).reduce((a, b) => a + b, 0) >= min).length;
  const bits = (m) => { let n = 0; for (let q = m || 0; q; q >>= 1) n += q & 1; return n; };
  const LEVELS = root.LEVELS;
  const count = (w) => LEVELS.filter((d) => d.world === w).length;
  const a = (id, name, text, goal, value) => ({ id, name, text, goal, value });

  /** Sterne aus den Herausforderungen (Bitmuster je Level). */
  const starsOf = (m) => Object.values((m && m.stars) || {}).reduce((n, b) => { for (; b; b &= b - 1) n++; return n; }, 0);

  const festDone = (m, id) => (m && m.feste && m.feste[id] && m.feste[id].done ? 1 : 0);

  const ACHIEVEMENTS = [
    a('ankommen', 'Angekommen', 'Schaffe dein erstes Level', 1, (st) => st.levels),
    a('unterwegs', 'Unterwegs', 'Schaffe 10 Level', 10, (st) => st.levels),
    a('halbzeit', 'Halbzeit', 'Schaffe 30 Level', 30, (st) => st.levels),
    a('welt-1', 'Weltenbummler', 'Schaffe alle Level in Welt 1', count(1), (st) => st.world1),
    a('welt-2', 'Verwandlungskünstler', 'Schaffe alle Level in Welt 2', count(2), (st) => st.world2),
    a('welt-3', 'Sternenreise', 'Schaffe alle Level in Welt 3', count(3), (st) => st.world3),
    a('welt-4', 'Zeitreise', 'Schaffe alle Level in Welt 4', count(4), (st) => st.world4),
    a('welt-5', 'Winterkind', 'Schaffe alle Level in Welt 5', count(5), (st) => st.world5),
    a('welt-6', 'Feuertaufe', 'Schaffe alle Level in Welt 6', count(6), (st) => st.world6),
    a('welt-7', 'Systemadmin', 'Schaffe alle Level in Welt 7', count(7), (st) => st.world7),
    a('welt-8', 'Uhrmacher', 'Schaffe alle Level in Welt 8', count(8), (st) => st.world8),
    a('welt-9', 'Tieftaucher', 'Schaffe alle Level in Welt 9', count(9), (st) => st.world9),
    a('welt-10', 'Stammgast', 'Schaffe alle Level in Welt 10', count(10), (st) => st.world10),
    a('welt-11', 'Konzertreife', 'Schaffe alle Level in Welt 11', count(11), (st) => st.world11),
    a('welt-12', 'Raumfahrer', 'Schaffe alle Level in Welt 12', count(12), (st) => st.world12),
    a('fuenfzig', 'Halbes Hundert', 'Schaffe 50 Level', 50, (st) => st.levels),
    a('alle-level', 'Neon-Legende', 'Schaffe alle Level', LEVELS.length, (st) => st.levels),
    a('eisbrecher', 'Eisbrecher', 'Besiege den Frostkönig', 1, (st, s, save) => (save.levels.frostkoenig && save.levels.frostkoenig.done ? 1 : 0)),
    a('feuerwehr', 'Feuerwehr', 'Besiege den Glutkern', 1, (st, s, save) => (save.levels.glutkern && save.levels.glutkern.done ? 1 : 0)),
    a('fehlerfrei', 'Fehler behoben', 'Besiege das Störbild', 1, (st, s, save) => (save.levels.stoerbild && save.levels.stoerbild.done ? 1 : 0)),
    a('koenig', 'Dreifacher Sieger', 'Besiege in der Königsrunde alle drei Bosse', 1, (st, s, save) => (save.levels.koenigsrunde && save.levels.koenigsrunde.done ? 1 : 0)),
    a('taktgeber', 'Aus dem Takt', 'Besiege den Taktgeber', 1, (st, s, save) => (save.levels.taktgeber && save.levels.taktgeber.done ? 1 : 0)),
    a('hundert', 'Schlag zwölf', 'Schaffe Level 100 mit allen vier Bossen', 1, (st, s, save) => (save.levels.mitternacht && save.levels.mitternacht.done ? 1 : 0)),
    a('krake', 'Krakenbändiger', 'Besiege die Tiefenkrake', 1, (st, s, save) => (save.levels.tiefenkrake && save.levels.tiefenkrake.done ? 1 : 0)),
    a('auftauchen', 'Frische Luft', 'Schaffe Level 112 mit fünf Bossen', 1, (st, s, save) => (save.levels.auftauchen && save.levels.auftauchen.done ? 1 : 0)),
    a('zampano', 'Vorhang zu!', 'Besiege Zampano', 1, (st, s, save) => (save.levels.zampano && save.levels.zampano.done ? 1 : 0)),
    a('parade', 'Ehrenrunde', 'Schaffe Level 125 mit sechs Bossen', 1, (st, s, save) => (save.levels['grosse-parade'] && save.levels['grosse-parade'].done ? 1 : 0)),
    a('mondkaiser', 'Mondlandung', 'Besiege den Mondkaiser', 1, (st, s, save) => (save.levels.mondkaiser && save.levels.mondkaiser.done ? 1 : 0)),
    a('maestro', 'Bravo!', 'Besiege den Maestro', 1, (st, s, save) => (save.levels.toccata && save.levels.toccata.done ? 1 : 0)),
    a('takt-90', 'Taktgefühl', 'Hol im Konzertsaal eine Goldmedaille (90 % im Takt)', 1, (st, s, save, x, m) => Object.values((m && m.takt) || {}).filter((v) => v >= 90).length),
    a('takt-alle', 'Absolutes Gehör', 'Hol in allen Konzert-Leveln mindestens Silber (75 % im Takt)', count(11), (st, s, save, x, m) => Object.values((m && m.takt) || {}).filter((v) => v >= 75).length),
    a('extrem', 'Nerven aus Stahl', 'Schaffe ein extremes Level', 1, (st) => st.extreme),
    a('muenzen-25', 'Sparschwein', 'Sammle 25 Münzen', 25, (st) => st.coins),
    a('muenzen-75', 'Schatzsuche', 'Sammle 75 Münzen', 75, (st) => st.coins),
    a('muenzen-150', 'Drachenhort', 'Sammle 150 Münzen', 150, (st) => st.coins),
    a('muenzen-250', 'Goldrausch', 'Sammle 250 Münzen', 250, (st) => st.coins),
    a('perfekt-1', 'Blitzblank', 'Hol in einem Level alle Münzen', 1, (st) => st.perfect),
    a('perfekt-20', 'Perfektionist', 'Hol in 20 Leveln alle Münzen', 20, (st) => st.perfect),
    a('auf-anhieb', 'Auf Anhieb', 'Schaffe ein Level beim ersten Versuch', 1, (st, s) => s.noDeath),
    a('inf-300', 'Warmgelaufen', 'Lauf in Infinity 300 m weit', 300, (st, s, save) => save.infBest),
    a('inf-600', 'Im Fluss', 'Lauf in Infinity 600 m weit', 600, (st, s, save) => save.infBest),
    a('inf-1200', 'Grenzenlos', 'Lauf in Infinity 1200 m weit', 1200, (st, s, save) => save.infBest),
    a('inf-2000', 'Hinterm Horizont', 'Lauf in Infinity 2000 m weit', 2000, (st, s, save) => save.infBest),
    a('marathon', 'Marathon', 'Lauf auf endlosen Strecken zusammen 10 km', 10000, (st, s) => s.meters),
    a('tag-1', 'Frisch vom Tag', 'Spiele eine Tages-Strecke', 1, (st, s) => s.tagRuns),
    a('serie-3', 'Dranbleiben', 'Spiele die Tages-Strecke 3 Tage in Folge', 3, (st, s) => s.streakBest),
    a('serie-7', 'Wochenserie', 'Spiele die Tages-Strecke 7 Tage in Folge', 7, (st, s) => s.streakBest),
    a('rennen-1', 'Startlinie', 'Fahr ein Mehrspieler-Rennen', 1, (st, s) => s.races),
    a('sieg-1', 'Siegertreppchen', 'Gewinne ein Rennen gegen Freunde', 1, (st, s) => s.raceWins),
    a('sieg-10', 'Champion', 'Gewinne 10 Rennen gegen Freunde', 10, (st, s) => s.raceWins),
    a('baumeister', 'Baumeister', 'Veröffentliche ein eigenes Level', 1, (st, s) => s.published),
    a('sprung-1000', 'Hüpfburg', 'Spring 1000 Mal', 1000, (st, s) => s.jumps),
    a('sprung-10000', 'Känguru', 'Spring 10 000 Mal', 10000, (st, s) => s.jumps),
    a('sprint-50', 'Durchstarter', 'Nutze 50 Sprint-Ringe', 50, (st, s) => s.dashes),
    a('schalter-100', 'Schaltzentrale', 'Schalte 100 Mal Wechsel-Blöcke um', 100, (st, s) => s.switches),
    a('lifts-100', 'Aufzugfahrer', 'Fahr 100 Mal mit einem Lift', 100, (st, s) => s.lifts),
    a('blasen-100', 'Blubb!', 'Lass dich 100 Mal von Luftblasen tragen', 100, (st, s) => s.bubbles),
    a('aufgabe-1', 'Erledigt!', 'Schaffe eine Tagesaufgabe', 1, (st, s) => s.tasks),
    a('aufgabe-30', 'Fleissig', 'Schaffe 30 Tagesaufgaben', 30, (st, s) => s.tasks),
    a('aufgabe-tage', 'Volle Woche', 'Schaffe an 7 Tagen alle drei Aufgaben', 7, (st, s) => s.taskDays),
    a('hartnaeckig', 'Hartnäckig', 'Steh 100 Mal wieder auf', 100, (st, s) => s.deaths),
    a('rush-4', 'Boss-Jäger', 'Besiege im Boss-Rush 4 Bosse in einem Lauf', 4, (st, s, save, x) => x.rush),
    a('rush-8', 'Runde geschafft', 'Besiege im Boss-Rush 8 Bosse in einem Lauf', 8, (st, s, save, x) => x.rush),
    a('rush-16', 'Boss der Bosse', 'Besiege im Boss-Rush 16 Bosse in einem Lauf', 16, (st, s, save, x) => x.rush),
    a('bosse-50', 'Furchtlos', 'Besiege zusammen 50 Bosse', 50, (st, s) => s.bosses),
    a('geist-1', 'Buh!', 'Komm weiter als dein eigener Geist', 1, (st, s, save, x) => x.records),
    a('geist-25', 'Geisterjäger', 'Schlag deinen Geist 25 Mal', 25, (st, s, save, x) => x.records),
    a('kunde', 'Stammkunde', 'Kauf 5 Dinge im Laden', 5, (st, s, save, x) => Object.keys(x.own).length),
    a('stern-1', 'Sternchen', 'Schaffe eine Herausforderung', 1, (st, s, save, x, m) => starsOf(m)),
    a('stern-25', 'Sternenjäger', 'Hol 25 Sterne in Herausforderungen', 25, (st, s, save, x, m) => starsOf(m)),
    a('stern-100', 'Milchstrasse', 'Hol 100 Sterne in Herausforderungen', 100, (st, s, save, x, m) => starsOf(m)),
    a('stern-voll', 'Regelwerk', 'Schaffe ein Level mit allen fünf Regeln', 1, (st, s, save, x, m) => Object.values((m && m.stars) || {}).filter((b) => (b & 31) === 31).length),
    a('duo-1', 'Gute Gesellschaft', 'Spiele einmal zu zweit an einem Gerät', 1, (st, s, save, x, m) => (m && m.duo && m.duo.games) || 0),
    a('duo-600', 'Eingespieltes Team', 'Schafft zu zweit 600 m im Team', 600, (st, s, save, x, m) => (m && m.duo && m.duo.best) || 0),
    a('fest-silvester', 'Prosit Neujahr', 'Schaffe „Countdown“ an Silvester (28. Dezember bis 6. Januar)', 1, (st, s, save, x, m) => festDone(m, 'silvester')),
    a('fest-fasnacht', 'Morgestraich', 'Schaffe das Fest-Level an der Fasnacht', 1, (st, s, save, x, m) => festDone(m, 'fasnacht')),
    a('fest-ostern', 'Eiersuche', 'Schaffe das Fest-Level an Ostern', 1, (st, s, save, x, m) => festDone(m, 'ostern')),
    a('fest-august', 'Höhenfeuer', 'Schaffe das Fest-Level zum 1. August', 1, (st, s, save, x, m) => festDone(m, 'erster-august')),
    a('fest-halloween', 'Geisterstunde', 'Schaffe das Fest-Level an Halloween', 1, (st, s, save, x, m) => festDone(m, 'halloween')),
    a('fest-advent', 'Bescherung', 'Schaffe das Fest-Level im Advent (1. bis 27. Dezember)', 1, (st, s, save, x, m) => festDone(m, 'advent')),
    a('fest-voll', 'Alles eingesammelt', 'Sammle in einem Fest-Level mindestens 90 %', 90, (st, s, save, x, m) => Object.values((m && m.feste) || {}).reduce((n, q) => Math.max(n, q.max ? Math.floor(q.best / q.max * 100) : 0), 0)),
    a('fest-alle', 'Festkalender', 'Schaffe alle sechs Fest-Level', 6, (st, s, save, x, m) => Object.values((m && m.feste) || {}).filter((q) => q.done).length),
    a('pet-3', 'Rasselbande', 'Finde drei Begleiter', 3, (st, s, save, x, m) => Object.keys((m && m.pets) || {}).length),
    a('pet-gross', 'Beste Freunde', 'Lauf mit einem Begleiter, bis er eine Krone trägt', 8000, (st, s, save, x, m) => Math.max(0, ...Object.values((m && m.pets) || {}))),
    a('tour-5', 'Reisefieber', 'Schaffe fünf Abschnitte in einer Zufalls-Tour', 5, (st, s, save, x, m) => (m && m.tour && m.tour.best) || 0),
    a('tour-15', 'Weltenbummler', 'Schaffe 15 Abschnitte in einer Zufalls-Tour', 15, (st, s, save, x, m) => (m && m.tour && m.tour.best) || 0),
    a('regen-300', 'Schirm vergessen', 'Hol 300 Punkte im Münzregen', 300, (st, s, save, x, m) => (m && m.regen && m.regen.best) || 0),
    a('regen-1000', 'Goldgräber', 'Hol 1000 Punkte im Münzregen', 1000, (st, s, save, x, m) => (m && m.regen && m.regen.best) || 0),
    a('duell-1', 'Zurück an Absender', 'Besiege einen Boss im Boss-Duell', 1, (st, s, save, x, m) => bits(m && m.konter && m.konter.won)),
    a('duell-12', 'Duellmeister', 'Besiege alle 12 Bosse im Boss-Duell', 12, (st, s, save, x, m) => bits(m && m.konter && m.konter.won)),
    a('duell-heil', 'Kein Kratzer', 'Besiege 6 Bosse im Duell, ohne ein Herz zu verlieren', 6, (st, s, save, x, m) => bits(m && m.konter && m.konter.heil)),
    a('farbkasten', 'Farbkasten', 'Schaffe ein Level mit einem selbst gemalten Gesicht', 1, (st, s, save, x, m) => (m && m.mal && m.mal.win) || 0),
    a('pokal-1', 'Pokalregal', 'Gewinne einen Wochen-Pokal', 1, (st, s, save, x, m) => cups(m, 5)),
    a('pokal-gold', 'Goldene Woche', 'Gewinne einen Wochen-Pokal in Gold', 1, (st, s, save, x, m) => cups(m, 13)),
    a('pokal-8', 'Pokalsammlung', 'Gewinne 8 Wochen-Pokale', 8, (st, s, save, x, m) => cups(m, 5)),
    a('turm-100', 'Trockene Füsse', 'Klettere 100 m hoch im Endlos-Turm', 100, (st, s, save, x, m) => (m && m.turm && m.turm.best) || 0),
    a('turm-400', 'Über den Wolken', 'Klettere 400 m hoch im Endlos-Turm', 400, (st, s, save, x, m) => (m && m.turm && m.turm.best) || 0),
    a('freunde-1', 'Freundschaftsspiel', 'Gewinne gegen den Lauf eines Freundes', 1, (st, s, save, x, m) => (m && m.freunde && m.freunde.won) || 0),
    a('nuss-8', 'Nussknacker', 'Löse 8 Kopfnüsse', 8, (st, s, save, x, m) => Object.keys((m && m.nuss) || {}).length),
    a('nuss-stern', 'Kluger Kopf', 'Löse 24 Kopfnüsse ohne Tipp', 24, (st, s, save, x, m) => Object.values((m && m.nuss) || {}).filter((n) => n === 2).length),
    a('album-30', 'Geschichtensammler', 'Schau im Sammelalbum 30 Karten an', 30, (st, s, save, x, m) => Object.keys((m && m.album) || {}).length),
    a('nusstag-7', 'Denksportler', 'Löse 7 Tages-Kopfnüsse', 7, (st, s, save, x, m) => (m && m.nusstag && m.nusstag.n) || 0),
    a('schule', 'Schulabschluss', 'Bestehe 15 Lektionen der Schule', 15, (st, s, save, x, m) => Object.keys((m && m.school) || {}).length),
  ];
  const TRAILS = ['Leuchtspur', 'Punkte', 'Regenbogen', 'Glitzer', 'Eis', 'Feuer', 'Geister', 'Sterne', 'Glut', 'Pixel', 'Blitze', 'Blasen', 'Zahnräder', 'Sekunden', 'Noten', 'Herzen', 'Doppelband', 'Konfetti', 'Wellen', 'Luftschlangen', 'Notenlinien', 'Sternschnuppe', 'Girlande', 'Komet'];
  const BOOMS = ['Zerspringen', 'Ringe', 'Konfetti', 'Pixelregen', 'Schneeflocken', 'Supernova', 'Vulkan', 'Systemfehler', 'Herzen', 'Uhrwerk', 'Feuerwerk', 'Schwarzes Loch', 'Münzregen', 'Spukgestalt', 'Platsch', 'Luftballons', 'Schlussakkord', 'Sternenregen', 'Überraschung', 'Urknall'];
  // Belohnungen: welcher Erfolg schaltet was frei (Index 0 bei Spur und Effekt ist frei)
  const REWARDS = {
    face: { 16: 'welt-5', 17: 'eisbrecher', 18: 'hartnaeckig', 19: 'sieg-1', 20: 'inf-600', 21: 'inf-2000', 22: 'serie-3', 23: 'extrem', 24: 'feuerwehr', 25: 'fehlerfrei', 26: 'koenig', 27: 'welt-6', 28: 'welt-7', 29: 'aufgabe-tage', 30: 'sieg-10', 31: 'muenzen-150', 32: 'welt-8', 33: 'taktgeber', 34: 'hundert', 35: 'lifts-100', 44: 'rush-8', 45: 'geist-25', 46: 'welt-9', 47: 'krake', 48: 'welt-10', 49: 'zampano', 50: 'schule', 51: 'welt-11', 52: 'maestro', 53: 'stern-25', 54: 'duo-600', 55: 'fest-advent', 56: 'fest-silvester', 57: 'fest-fasnacht', 58: 'fest-ostern', 59: 'fest-august', 60: 'fest-halloween', 61: 'tour-5', 62: 'welt-12', 63: 'mondkaiser', 64: 'regen-1000', 65: 'duell-12', 66: 'pokal-8', 67: 'turm-400', 68: 'nuss-stern' },
    color: { 12: 'unterwegs', 13: 'welt-2', 14: 'muenzen-75', 15: 'auf-anhieb', 16: 'halbzeit', 17: 'perfekt-20', 18: 'welt-1', 19: 'schalter-100', 20: 'sprint-50', 21: 'aufgabe-1', 22: 'sprung-10000', 23: 'welt-4', 24: 'fuenfzig', 25: 'muenzen-250', 32: 'rush-4', 33: 'rush-16', 34: 'bosse-50', 35: 'kunde', 36: 'blasen-100', 37: 'auftauchen', 38: 'parade', 39: 'welt-10', 40: 'takt-90', 41: 'takt-alle', 42: 'stern-voll', 43: 'duo-1', 44: 'pet-3', 45: 'pet-gross', 46: 'tour-15', 47: 'welt-12', 48: 'regen-300', 49: 'duell-heil', 50: 'farbkasten', 51: 'pokal-gold', 52: 'turm-100', 53: 'freunde-1', 54: 'nuss-8', 55: 'album-30', 56: 'nusstag-7' },
    trail: { 1: 'ankommen', 2: 'welt-3', 3: 'muenzen-25', 4: 'tag-1', 5: 'inf-300', 6: 'marathon', 7: 'serie-7', 8: 'feuerwehr', 9: 'fehlerfrei', 10: 'aufgabe-30', 11: 'halbzeit', 12: 'lifts-100', 13: 'fuenfzig', 18: 'welt-9', 19: 'zampano', 20: 'takt-90', 21: 'stern-1', 22: 'fest-alle', 23: 'mondkaiser' },
    boom: { 1: 'sprung-1000', 2: 'perfekt-1', 3: 'rennen-1', 4: 'baumeister', 5: 'inf-1200', 6: 'welt-6', 7: 'welt-7', 8: 'sieg-1', 9: 'taktgeber', 14: 'krake', 15: 'parade', 16: 'maestro', 17: 'stern-100', 18: 'fest-voll', 19: 'welt-12' },
  };

  /**
   * Laden: Dinge gegen gesammelte Münzen (nur Spielgeld). own = 'face36' usw. steht in neonhop.extra.v1.
   * Preise bestehender Dinge nie erhöhen: das Guthaben wird aus Einnahmen minus Käufen gerechnet.
   */
  const SHOP = [
    ['face', 36, 15, 'Sonnenbrille'], ['face', 37, 20, 'Pinguin'], ['face', 38, 20, 'Kürbis'], ['face', 39, 25, 'Astronaut'],
    ['face', 40, 30, 'Ritter'], ['face', 41, 45, 'Zauberer'], ['face', 42, 50, 'Einhorn'], ['face', 43, 60, 'Drache'],
    ['color', 26, 10, 'Himbeere'], ['color', 27, 10, 'Waldgold'], ['color', 28, 10, 'Silberblau'], ['color', 29, 15, 'Lava-Nacht'], ['color', 30, 15, 'Abendrot'], ['color', 31, 25, 'Pures Gold'],
    ['trail', 14, 30, 'Noten'], ['trail', 15, 30, 'Herzen'], ['trail', 17, 35, 'Konfetti'], ['trail', 16, 45, 'Doppelband'],
    ['boom', 12, 30, 'Münzregen'], ['boom', 13, 35, 'Spukgestalt'], ['boom', 10, 40, 'Feuerwerk'], ['boom', 11, 50, 'Schwarzes Loch'],
  ].map((q) => ({ kind: q[0], i: q[1], key: q[0] + q[1], price: q[2], name: q[3] }));
  // Einnahmen: jede Münze aus den eingebauten Leveln zählt einmal, dazu Aufgaben und Bosse
  const PAY = { task: 3, boss: 2 };

  // ----- Tagesaufgaben: jeden Tag drei, für alle gleich (aus dem Datum gewürfelt) -----
  // key = Zähler des Tages (js/game.js: bump/peak), goals = leicht, mittel, schwer
  const TASKS = [
    { key: 'wins', goals: [1, 2, 3], text: (n) => (n === 1 ? 'Schaffe ein Level' : 'Schaffe ' + n + ' Level') },
    { key: 'coins', goals: [2, 5, 8], text: (n) => 'Bring ' + n + ' Münzen ins Ziel' },
    { key: 'jumps', goals: [60, 150, 300], text: (n) => 'Spring ' + n + ' Mal' },
    { key: 'meters', goals: [300, 800, 2000], text: (n) => 'Lauf auf endlosen Strecken zusammen ' + n + ' m' },
    { key: 'infMax', goals: [100, 250, 450], text: (n) => 'Schaffe ' + n + ' m in einem Infinity-Lauf' },
    { key: 'tagMax', goals: [80, 200, 350], text: (n) => 'Schaffe ' + n + ' m auf der Tages-Strecke' },
    { key: 'tagRuns', goals: [1, 3, 6], text: (n) => (n === 1 ? 'Spiele die Tages-Strecke' : 'Spiele die Tages-Strecke ' + n + ' Mal') },
    { key: 'dashes', goals: [2, 5, 10], text: (n) => 'Nutze ' + n + ' Sprint-Ringe (Welt 5)' },
    { key: 'twins', goals: [1, 2, 4], text: (n) => (n === 1 ? 'Flieg durch ein Doppel-Portal (Welt 5)' : 'Flieg ' + n + ' Mal durch ein Doppel-Portal (Welt 5)') },
    { key: 'switches', goals: [3, 8, 16], text: (n) => 'Schalte ' + n + ' Mal Wechsel-Blöcke um (Welt 7)' },
    // from = erst ab diesem Tag dabei: sonst würden sich die Aufgaben mitten am Tag ändern
    { key: 'lifts', goals: [3, 8, 16], text: (n) => 'Fahr ' + n + ' Mal mit einem Lift (Welt 8)', from: '2026-12-23' },
    { key: 'bosses', goals: [1, 3, 6], text: (n) => (n === 1 ? 'Besiege einen Boss (auch im Boss-Rush)' : 'Besiege ' + n + ' Bosse (auch im Boss-Rush)'), from: '2026-12-25' },
    { key: 'bubbles', goals: [3, 8, 16], text: (n) => 'Lass dich ' + n + ' Mal von Luftblasen tragen (Welt 9)', from: '2026-12-25' },
  ];
  /** Aufgaben eines Tages: eine leichte, eine mittlere, eine schwere. rng = NeonInfinite.rng(seed), date = 'JJJJ-MM-TT' */
  function tasksOf(rng, date) {
    const pool = TASKS.filter((t) => !t.from || date >= t.from), out = [];
    for (let i = 0; i < 3; i++) {
      const t = pool.splice(rng.int(pool.length), 1)[0], goal = t.goals[i];
      out.push({ key: t.key, goal, text: t.text(goal), level: i });
    }
    return out;
  }

  const HUES = ['#ff5a6e', '#ffb03b', '#ffe14a', '#5dff9a', '#5ec8ff', '#b980ff'];
  function star(c, x, y, r, rot, n) {
    c.beginPath();
    for (let k = 0; k < n * 2; k++) { const q = k % 2 ? r * 0.45 : r, w = rot + k * Math.PI / n; c.lineTo(x + Math.cos(w) * q, y + Math.sin(w) * q); }
    c.closePath(); c.fill();
  }
  function flake(c, x, y, r, rot) {
    c.beginPath();
    for (let k = 0; k < 3; k++) { const w = rot + k * Math.PI / 3; c.moveTo(x - Math.cos(w) * r, y - Math.sin(w) * r); c.lineTo(x + Math.cos(w) * r, y + Math.sin(w) * r); }
    c.stroke();
  }
  function heart(c, x, y, r) { c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.7, y - r * 1.2, x, y - r * 0.4); c.bezierCurveTo(x + r * 0.7, y - r * 1.2, x + r * 1.5, y - r * 0.1, x, y + r); c.fill(); }
  /** Kleines Gespenst (Todes-Effekt „Spukgestalt“ und der Geist im Spiel). */
  function spook(c, x, y, r, col, t) {
    c.save(); c.translate(x, y); c.fillStyle = col;
    c.beginPath(); c.arc(0, -r * 0.2, r * 0.75, Math.PI, 0); c.lineTo(r * 0.75, r * 0.8);
    for (let k = 0; k < 3; k++) { const x0 = r * (0.75 - k * 0.5); c.quadraticCurveTo(x0 - r * 0.12, r * (0.45 + 0.1 * Math.sin(t * 8 + k)), x0 - r * 0.25, r * 0.62); c.quadraticCurveTo(x0 - r * 0.38, r * (0.95 + 0.1 * Math.sin(t * 8 + k)), x0 - r * 0.5, r * 0.8); }
    c.closePath(); c.fill();
    c.fillStyle = '#1d1442'; [-1, 1].forEach((s) => { c.beginPath(); c.ellipse(s * r * 0.28, -r * 0.22, r * 0.11, r * 0.17, 0, 0, Math.PI * 2); c.fill(); });
    c.beginPath(); c.ellipse(0, r * 0.14, r * 0.12, r * 0.15, 0, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  /** Länge der Spur in Bildern je nach Stil */
  const TRAIL_LEN = [14, 24, 28, 26, 24, 20, 22, 26, 26, 28, 18, 26, 26, 28, 30, 28, 32, 26, 30, 32, 34, 34, 36, 36];
  /**
   * Spur zeichnen. p = Punkte [{x, y}] in Pixeln (alt -> neu), size = Figurengrösse in Pixeln,
   * ghost(x, y, alpha) zeichnet eine blasse Kopie der Figur (Stil 6).
   */
  function trail(c, p, size, style, cols, time, ghost) {
    const n = p.length;
    if (n < 2) return;
    c.save();
    c.lineCap = 'round'; c.lineJoin = 'round';
    if (style === 1) {
      c.fillStyle = cols[0];
      for (let i = 0; i < n; i += 3) { const k = i / n; c.globalAlpha = 0.8 * k; c.beginPath(); c.arc(p[i].x, p[i].y, size * 0.17 * k + 1, 0, Math.PI * 2); c.fill(); }
    } else if (style === 2) {
      c.lineWidth = size * 0.13;
      HUES.forEach((h, b) => {
        c.strokeStyle = h; c.globalAlpha = 0.75;
        c.beginPath();
        for (let i = 0; i < n; i++) { const y = p[i].y + (b - 2.5) * size * 0.12 + Math.sin(i * 0.5 - time * 14) * size * 0.04; if (i) c.lineTo(p[i].x, y); else c.moveTo(p[i].x, y); }
        c.stroke();
      });
    } else if (style === 3) {
      for (let i = 0; i < n; i += 2) {
        const k = i / n, w = (i * 137.5 + Math.floor(p[i].x) * 0.3) % 6.28, d = size * 0.35;
        c.globalAlpha = k * (0.5 + 0.5 * Math.sin(time * 20 + i)); c.fillStyle = i % 4 ? '#ffffff' : cols[0];
        star(c, p[i].x + Math.cos(w) * d, p[i].y + Math.sin(w) * d, size * 0.16 * k + 1, 0, 4);
      }
    } else if (style === 4) {
      c.strokeStyle = '#d8f4ff'; c.lineWidth = Math.max(1.5, size * 0.045);
      for (let i = 0; i < n; i += 3) { const k = i / n; c.globalAlpha = 0.9 * k; flake(c, p[i].x, p[i].y + Math.sin(i * 2.4) * size * 0.25, size * 0.2 * k + 1.5, i + time); }
    } else if (style === 5) {
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < n; i++) {
        const k = i / n; c.globalAlpha = 0.5 * k; c.fillStyle = k > 0.7 ? '#ffd84a' : k > 0.35 ? '#ff7a1f' : '#c2183a';
        c.beginPath(); c.arc(p[i].x, p[i].y + Math.sin(i * 1.7 + time * 30) * size * 0.12, size * 0.34 * k + 1, 0, Math.PI * 2); c.fill();
      }
    } else if (style === 6 && ghost) {
      for (let i = 0; i < n - 3; i += 5) ghost(p[i].x, p[i].y, 0.08 + 0.3 * i / n);
    } else if (style === 8) {
      // Glut: dunkle Schlacke mit hellem Kern
      for (let i = 0; i < n; i += 2) { const k = i / n, y = p[i].y + Math.sin(i * 2.1) * size * 0.16; c.globalAlpha = 0.85 * k; c.fillStyle = '#3a0c08'; c.beginPath(); c.arc(p[i].x, y, size * 0.24 * k + 1, 0, Math.PI * 2); c.fill(); c.fillStyle = i % 4 ? '#ff7a1f' : '#ffe08a'; c.beginPath(); c.arc(p[i].x, y, size * 0.13 * k * (0.8 + 0.2 * Math.sin(time * 18 + i)), 0, Math.PI * 2); c.fill(); }
    } else if (style === 9) {
      // Pixel: Klötzchen auf festem Raster
      const q = size * 0.2;
      for (let i = 0; i < n; i += 2) { const k = i / n; for (let b = -1; b <= 1; b++) { if ((i * 7 + b * 5 + Math.floor(p[i].x / q)) % 3 === 0) continue; c.globalAlpha = 0.85 * k; c.fillStyle = (i + b) % 3 ? cols[0] : cols[1]; c.fillRect(Math.round(p[i].x / q) * q, Math.round((p[i].y + b * q * 1.2) / q) * q, q * 0.86, q * 0.86); } }
    } else if (style === 10) {
      // Blitze: gezackte Linien, die ständig zucken
      for (let b = 0; b < 2; b++) {
        c.strokeStyle = b ? '#ffffff' : '#7df0ff'; c.lineWidth = size * (b ? 0.05 : 0.13); c.globalAlpha = b ? 0.95 : 0.6;
        c.beginPath(); c.moveTo(p[n - 1].x, p[n - 1].y);
        for (let i = n - 3; i >= 0; i -= 2) c.lineTo(p[i].x, p[i].y + (((i * 37 + Math.floor(time * 24) * 53) % 19) / 19 - 0.5) * size * 0.9);
        c.stroke();
      }
    } else if (style === 12) {
      // Zahnräder, die hinterherrollen
      for (let i = 1; i < n; i += 4) { const k = i / n; c.globalAlpha = 0.9 * k; c.fillStyle = i % 8 < 4 ? '#ffcf6b' : cols[0]; root.NeonScenery.cogPath(c, p[i].x, p[i].y + Math.sin(i * 1.7) * size * 0.16, size * 0.26 * k + 1.5, 8, time * 5 + i, 0.35); c.fill(); }
    } else if (style === 13) {
      // Sekunden: Striche wie auf einem Zifferblatt, jeder fünfte ist lang
      c.lineCap = 'round';
      for (let i = 0; i < n; i += 2) { const k = i / n, big = i % 10 === 0, l = size * (big ? 0.34 : 0.17); c.globalAlpha = 0.95 * k; c.strokeStyle = big ? cols[1] : cols[0]; c.lineWidth = size * (big ? 0.11 : 0.06); c.beginPath(); c.moveTo(p[i].x, p[i].y - l); c.lineTo(p[i].x, p[i].y + l); c.stroke(); }
    } else if (style === 11) {
      // Blasen
      c.lineWidth = Math.max(1.2, size * 0.05); c.strokeStyle = cols[0];
      for (let i = 0; i < n; i += 3) { const k = i / n; c.globalAlpha = 0.9 * k; const r = size * (0.09 + ((i * 5) % 7) * 0.02); c.beginPath(); c.arc(p[i].x, p[i].y + Math.sin(i * 1.3) * size * 0.28 - (1 - k) * size * 0.4, r, 0, Math.PI * 2); c.stroke(); c.fillStyle = '#ffffff'; c.fillRect(p[i].x - r * 0.4, p[i].y + Math.sin(i * 1.3) * size * 0.28 - (1 - k) * size * 0.4 - r * 0.5, r * 0.35, r * 0.35); }
    } else if (style === 14) {
      // Noten, die auf und ab tanzen
      for (let i = 1; i < n; i += 5) {
        const k = i / n, r = size * 0.13 * k + 1.5, x = p[i].x, y = p[i].y + Math.sin(i * 1.4 + time * 6) * size * 0.26;
        c.globalAlpha = 0.95 * k; c.fillStyle = c.strokeStyle = i % 2 ? cols[0] : '#ffffff'; c.lineWidth = Math.max(1.2, r * 0.45);
        c.beginPath(); c.ellipse(x, y, r * 1.25, r * 0.95, -0.4, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + r, y - r * 3.6); c.lineTo(x + r * 2.3, y - r * 2.7); c.stroke();
      }
    } else if (style === 15) {
      for (let i = 0; i < n; i += 4) { const k = i / n; c.globalAlpha = 0.95 * k; c.fillStyle = i % 8 ? '#ff5a86' : cols[0]; heart(c, p[i].x, p[i].y + Math.sin(i * 1.1 + time * 5) * size * 0.2, size * 0.17 * k + 1.5); }
    } else if (style === 16) {
      // Doppelband: zwei Bänder winden sich umeinander
      c.lineWidth = size * 0.12;
      for (let b = 0; b < 2; b++) {
        c.strokeStyle = cols[b];
        for (let i = 1; i < n; i++) {
          const f = (q) => p[q].y + Math.sin(q * 0.45 - time * 9 + b * Math.PI) * size * 0.34;
          c.globalAlpha = 0.95 * i / n; c.beginPath(); c.moveTo(p[i - 1].x, f(i - 1)); c.lineTo(p[i].x, f(i)); c.stroke();
        }
      }
    } else if (style === 18) {
      // Wellen mit Schaumkronen
      for (let b = 0; b < 3; b++) {
        c.strokeStyle = ['#0f7fd0', '#5ec8ff', '#ffffff'][b]; c.lineWidth = size * [0.3, 0.16, 0.06][b];
        for (let i = 1; i < n; i++) { const f = (q) => p[q].y + Math.sin(q * 0.55 - time * 11) * size * 0.2 - b * size * 0.09; c.globalAlpha = 0.8 * i / n; c.beginPath(); c.moveTo(p[i - 1].x, f(i - 1)); c.lineTo(p[i].x, f(i)); c.stroke(); }
      }
    } else if (style === 23) {
      // Komet: Eisschweif, der auffächert, mit Glut am Kopf
      c.lineCap = 'round';
      [-1, 0, 1].forEach((k) => { for (let i = 1; i < n; i++) { const q = i / n, w = (1 - q) * size * 0.34 * k; c.globalAlpha = 0.5 * q * q; c.strokeStyle = k ? '#7af0ff' : '#ffffff'; c.lineWidth = size * (0.1 + 0.24 * q); c.beginPath(); c.moveTo(p[i - 1].x, p[i - 1].y + w * 1.08); c.lineTo(p[i].x, p[i].y + w); c.stroke(); } });
      for (let i = 3; i < n; i += 4) { const h = Math.abs(Math.floor(p[i].x / 17)), q = i / n; c.globalAlpha = 0.8 * q; c.fillStyle = h % 3 ? '#e8fdff' : '#ffd84a'; c.beginPath(); c.arc(p[i].x, p[i].y + ((h % 7) - 3) * size * 0.07 * (1.4 - q), size * 0.05 + (h % 3) * 0.6, 0, Math.PI * 2); c.fill(); }
    } else if (style === 22) {
      // Girlande: Schnur mit bunten Fähnchen und Lichtern
      c.globalAlpha = 0.8; c.strokeStyle = '#1d1442'; c.lineWidth = 2; c.beginPath(); p.forEach((q, i) => c.lineTo(q.x, q.y + Math.sin(i * 0.9) * size * 0.08)); c.stroke();
      for (let i = 1; i < n - 1; i += 3) { const q = p[i], h = Math.abs(Math.floor(q.x / 23)), k = i / n; c.globalAlpha = 0.35 + 0.65 * k; c.fillStyle = HUES[h % HUES.length]; if (h % 2) { c.beginPath(); c.moveTo(q.x - size * 0.13, q.y); c.lineTo(q.x + size * 0.13, q.y); c.lineTo(q.x + Math.sin(time * 6 + i) * size * 0.05, q.y + size * 0.32); c.closePath(); c.fill(); } else { c.beginPath(); c.arc(q.x, q.y + size * 0.1, size * 0.09, 0, Math.PI * 2); c.fill(); } }
    } else if (style === 21) {
      // Sternschnuppe: heller Kopf, langer Schweif, kleine Sterne fallen ab
      c.lineCap = 'round';
      for (let i = 1; i < n; i++) { const k = i / n; c.globalAlpha = 0.75 * k * k; c.strokeStyle = k > 0.7 ? '#fff6c8' : cols[0]; c.lineWidth = size * 0.34 * k + 1; c.beginPath(); c.moveTo(p[i - 1].x, p[i - 1].y); c.lineTo(p[i].x, p[i].y); c.stroke(); }
      for (let i = 2; i < n; i += 5) { const k = i / n, h = Math.abs(Math.floor(p[i].x / 19)); c.globalAlpha = 0.9 * k; c.fillStyle = h % 3 ? '#ffe066' : '#ffffff'; star(c, p[i].x, p[i].y + (1 - k) * size * 0.9 + ((h % 5) - 2) * size * 0.1, size * 0.11 + k * 1.5, time * 3 + h, 5); }
    } else if (style === 20) {
      // Notenlinien: fünf Linien, darauf tanzen Noten
      c.lineWidth = Math.max(1, size * 0.035); c.strokeStyle = cols[0];
      for (let b = 0; b < 5; b++) { c.beginPath(); for (let i = 0; i < n; i++) { const y = p[i].y + (b - 2) * size * 0.15 + Math.sin(i * 0.3 - time * 6) * size * 0.05; if (i) c.lineTo(p[i].x, y); else c.moveTo(p[i].x, y); } c.globalAlpha = 0.6; c.stroke(); }
      for (let i = 3; i < n - 2; i += 6) {
        const k = i / n, h = Math.abs(Math.floor(p[i].x / 23)), y = p[i].y + ((h % 5) - 2) * size * 0.15 + Math.sin(i * 0.3 - time * 6) * size * 0.05;
        c.globalAlpha = 0.95 * k; c.fillStyle = h % 2 ? cols[1] : '#ffffff';
        c.beginPath(); c.ellipse(p[i].x, y, size * 0.1, size * 0.075, -0.35, 0, Math.PI * 2); c.fill(); c.fillRect(p[i].x + size * 0.07, y - size * 0.36, size * 0.032, size * 0.36);
      }
    } else if (style === 19) {
      // Luftschlangen: gekringelte Bänder
      c.lineWidth = Math.max(1.5, size * 0.07);
      for (let b = 0; b < 3; b++) {
        c.strokeStyle = HUES[b * 2]; c.beginPath();
        for (let i = 0; i < n; i++) { const k = i / n, w = i * 0.8 + b * 2 - time * 5, x = p[i].x + Math.cos(w) * size * 0.13, y = p[i].y + (b - 1) * size * 0.26 + Math.sin(w) * size * 0.17 + (1 - k) * size * 0.25; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
        c.globalAlpha = 0.85; c.stroke();
      }
    } else if (style === 17) {
      for (let i = 0; i < n; i += 2) {
        const k = i / n, h = Math.floor(p[i].x / 9);
        c.save(); c.globalAlpha = 0.95 * k; c.translate(p[i].x, p[i].y + (((h * 29) % 17) / 17 - 0.5) * size * 0.8 + (1 - k) * size * 0.3); c.rotate(h + time * 4);
        c.fillStyle = HUES[((h % 6) + 6) % 6]; c.fillRect(-size * 0.09, -size * 0.045, size * 0.18, size * 0.09); c.restore();
      }
    } else if (style === 7) {
      for (let i = 0; i < n; i += 4) { const k = i / n; c.globalAlpha = 0.95 * k; c.fillStyle = i % 8 ? '#ffe14a' : cols[0]; star(c, p[i].x, p[i].y + Math.sin(i * 1.9) * size * 0.2, size * 0.24 * k + 1.5, time * 3 + i, 5); }
    } else {
      c.strokeStyle = cols[0];
      for (let i = 1; i < n; i++) {
        const k = i / n; c.globalAlpha = 0.35 * k; c.lineWidth = size * 0.5 * k;
        c.beginPath(); c.moveTo(p[i - 1].x, p[i - 1].y); c.lineTo(p[i].x, p[i].y); c.stroke();
      }
    }
    c.restore();
  }
  /** Kleines Bild eines Todes-Effekts für die Auswahl (Mitte 0,0, Radius r). */
  function boomIcon(c, style, r, cols) {
    c.save(); c.lineCap = 'round';
    const ring = (k, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(0, 0, r * k, 0, Math.PI * 2); c.stroke(); };
    if (style === 1) { ring(0.9, cols[0], r * 0.12); ring(0.58, '#1d1442', r * 0.1); ring(0.28, cols[1], r * 0.14); }
    else if (style === 2) { for (let i = 0; i < 14; i++) { const w = i * 2.4, d = r * (0.3 + (i % 5) * 0.16); c.save(); c.translate(Math.cos(w) * d, Math.sin(w) * d); c.rotate(i); c.fillStyle = HUES[i % 6]; c.fillRect(-r * 0.12, -r * 0.06, r * 0.24, r * 0.12); c.restore(); } }
    else if (style === 3) { for (let i = 0; i < 22; i++) { c.fillStyle = cols[i % 2]; const x = ((i * 37) % 19) / 9.5 - 1, y = ((i * 53) % 23) / 11.5 - 1; c.fillRect(x * r * 0.85, y * r * 0.85, r * 0.16, r * 0.16); } }
    else if (style === 4) { c.strokeStyle = '#5ec8ff'; c.lineWidth = r * 0.09; [[-0.4, -0.3, 0.4], [0.45, 0.1, 0.45], [-0.25, 0.5, 0.32], [0.3, -0.6, 0.26]].forEach((f, i) => flake(c, f[0] * r, f[1] * r, f[2] * r, i)); }
    else if (style === 5) { for (let i = 0; i < 12; i++) { const w = i * Math.PI / 6; c.strokeStyle = i % 2 ? '#ffe14a' : '#ff7a1f'; c.lineWidth = r * 0.1; c.beginPath(); c.moveTo(Math.cos(w) * r * 0.35, Math.sin(w) * r * 0.35); c.lineTo(Math.cos(w) * r * (i % 2 ? 0.95 : 0.7), Math.sin(w) * r * (i % 2 ? 0.95 : 0.7)); c.stroke(); } c.fillStyle = '#fff6c4'; c.beginPath(); c.arc(0, 0, r * 0.28, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#1d1442'; c.lineWidth = r * 0.05; c.stroke(); }
    else if (style === 6) { c.fillStyle = '#3a0c08'; c.beginPath(); c.moveTo(-r * 0.7, r * 0.8); c.lineTo(-r * 0.2, 0); c.lineTo(r * 0.2, 0); c.lineTo(r * 0.7, r * 0.8); c.closePath(); c.fill(); for (let i = 0; i < 9; i++) { const w = -Math.PI / 2 + (i - 4) * 0.22, d = r * (0.35 + (i % 3) * 0.27); c.fillStyle = i % 2 ? '#ff7a1f' : '#ffe08a'; c.beginPath(); c.arc(Math.cos(w) * d, Math.sin(w) * d, r * 0.13, 0, Math.PI * 2); c.fill(); } }
    else if (style === 7) { for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#ff2bd6' : '#2bf0ff'; c.fillRect(-r * 0.7 + ((i * 7) % 5 - 2) * r * 0.1, -r * 0.75 + i * r * 0.26, r * 1.3, r * 0.16); } c.fillStyle = '#1d1442'; c.fillRect(-r * 0.09, -r * 0.5, r * 0.18, r * 0.6); c.fillRect(-r * 0.09, r * 0.25, r * 0.18, r * 0.18); }
    else if (style === 9) { [[0, 0.05, 0.5, '#ffcf6b'], [-0.62, -0.5, 0.3, '#d98a3a'], [0.6, -0.45, 0.34, '#fff0c0'], [0.55, 0.62, 0.26, '#d98a3a']].forEach((q, i) => { c.fillStyle = q[3]; root.NeonScenery.cogPath(c, q[0] * r, q[1] * r, q[2] * r, 8 + i, i, 0.35); c.fill(); }); }
    else if (style === 10) { [[-0.25, -0.2, 0.6, '#ff5ec8'], [0.45, -0.45, 0.4, '#ffe14a'], [0.35, 0.45, 0.45, '#5ee6ff']].forEach((q) => { c.strokeStyle = q[3]; c.lineWidth = r * 0.09; for (let k = 0; k < 8; k++) { const w = k * Math.PI / 4; c.beginPath(); c.moveTo((q[0] + Math.cos(w) * q[2] * 0.35) * r, (q[1] + Math.sin(w) * q[2] * 0.35) * r); c.lineTo((q[0] + Math.cos(w) * q[2]) * r, (q[1] + Math.sin(w) * q[2]) * r); c.stroke(); } }); }
    else if (style === 11) { ring(0.92, '#b980ff', r * 0.1); ring(0.68, '#ff8a5a', r * 0.12); c.fillStyle = '#0a0018'; c.beginPath(); c.arc(0, 0, r * 0.52, 0, Math.PI * 2); c.fill(); }
    else if (style === 12) { [[-0.45, -0.4, 0.34], [0.4, -0.5, 0.28], [0, 0.15, 0.42], [-0.6, 0.5, 0.26], [0.6, 0.45, 0.3]].forEach((q) => { c.fillStyle = '#ffd84a'; c.strokeStyle = '#8a5a00'; c.lineWidth = r * 0.07; c.beginPath(); c.arc(q[0] * r, q[1] * r, q[2] * r, 0, Math.PI * 2); c.fill(); c.stroke(); c.beginPath(); c.arc(q[0] * r, q[1] * r, q[2] * r * 0.5, 0, Math.PI * 2); c.stroke(); }); }
    else if (style === 15) { [[-0.4, -0.25, 0.36, '#ff5a6e'], [0.42, -0.35, 0.32, '#ffd84a'], [0, 0.12, 0.4, '#5ec8ff']].forEach((q) => { c.strokeStyle = '#1d1442'; c.lineWidth = r * 0.04; c.beginPath(); c.moveTo(q[0] * r, (q[1] + q[2]) * r); c.quadraticCurveTo(q[0] * r * 0.4, r * 0.7, 0, r); c.stroke(); c.fillStyle = q[3]; c.beginPath(); c.ellipse(q[0] * r, q[1] * r, q[2] * r * 0.85, q[2] * r, 0, 0, Math.PI * 2); c.fill(); }); }
    else if (style === 14) { c.fillStyle = '#5ec8ff'; [[0, -0.1, 0.42], [-0.55, 0.2, 0.26], [0.5, 0.15, 0.3], [-0.25, 0.62, 0.18], [0.3, 0.66, 0.16]].forEach((q) => { c.beginPath(); c.moveTo(q[0] * r, (q[1] - q[2] * 1.7) * r); c.quadraticCurveTo((q[0] + q[2]) * r, (q[1] - q[2] * 0.2) * r, (q[0] + q[2] * 0.7) * r, (q[1] + q[2] * 0.6) * r); c.arc(q[0] * r, (q[1] + q[2] * 0.3) * r, q[2] * r * 0.78, 0.35, Math.PI - 0.35); c.closePath(); c.fill(); }); ring(0.94, '#bff0ff', r * 0.07); }
    else if (style === 19) { [[0.95, '#7a5aff'], [0.66, '#ff6fd1'], [0.4, '#ffe066'], [0.2, '#ffffff']].forEach((q) => { c.fillStyle = q[1]; star(c, 0, 0, r * q[0], q[0] * 2, 9); }); }
    else if (style === 18) { c.fillStyle = '#e0314f'; c.fillRect(-r * 0.62, -r * 0.2, r * 1.24, r * 0.95); c.fillStyle = '#ffe066'; c.fillRect(-r * 0.12, -r * 0.2, r * 0.24, r * 0.95); c.save(); c.rotate(-0.25); c.fillStyle = '#c0203c'; c.fillRect(-r * 0.7, -r * 0.62, r * 1.4, r * 0.24); c.fillStyle = '#ffe066'; c.fillRect(-r * 0.12, -r * 0.62, r * 0.24, r * 0.24); c.restore(); [[-0.6, -0.8, 1], [0.1, -0.95, 2], [0.7, -0.55, 3]].forEach((q) => { c.fillStyle = HUES[q[2]]; star(c, q[0] * r, q[1] * r, r * 0.2, q[2], 5); }); }
    else if (style === 17) { [[0, -0.1, 0.5], [-0.6, 0.45, 0.24], [0.58, 0.5, 0.28], [0.62, -0.6, 0.2], [-0.62, -0.5, 0.22]].forEach((q, i) => { c.fillStyle = i ? HUES[i] : '#ffe066'; star(c, q[0] * r, q[1] * r, q[2] * r, i, 5); }); }
    else if (style === 16) { ring(0.92, '#ffd84a', r * 0.1); [[-0.34, 0.2], [0.36, -0.02]].forEach((q, k) => { c.fillStyle = k ? cols[0] : '#1d1442'; c.beginPath(); c.ellipse(q[0] * r, (q[1] + 0.2) * r, r * 0.2, r * 0.15, -0.35, 0, Math.PI * 2); c.fill(); c.fillRect(q[0] * r + r * 0.13, (q[1] - 0.55) * r, r * 0.08, r * 0.75); }); c.fillStyle = '#1d1442'; c.beginPath(); c.moveTo(-0.21 * r, -0.35 * r); c.lineTo(0.57 * r, -0.57 * r); c.lineTo(0.57 * r, -0.36 * r); c.lineTo(-0.21 * r, -0.14 * r); c.closePath(); c.fill(); }
    else if (style === 13) spook(c, 0, 0, r * 0.85, '#a994f0', 0.4);
    else if (style === 8) { [[0, 0, 0.42], [-0.55, -0.45, 0.22], [0.55, -0.4, 0.26], [0.45, 0.55, 0.2], [-0.5, 0.5, 0.24]].forEach((q, i) => { c.fillStyle = i % 2 ? '#ff8ab0' : '#e0314f'; heart(c, q[0] * r, q[1] * r, q[2] * r); }); }
    else { for (let i = 0; i < 9; i++) { const x = (i % 3) - 1, y = Math.floor(i / 3) - 1; c.save(); c.translate(x * r * 0.62, y * r * 0.62); c.rotate(x * 0.5 + y * 0.4); c.fillStyle = cols[i % 2]; c.fillRect(-r * 0.2, -r * 0.2, r * 0.4, r * 0.4); c.strokeStyle = '#1d1442'; c.lineWidth = r * 0.07; c.strokeRect(-r * 0.2, -r * 0.2, r * 0.4, r * 0.4); c.restore(); } }
    c.restore();
  }

  // Gesichter, die oben über den Würfel ragen (in der Auswahl etwas kleiner zeichnen)
  const TALL = { 13: 1, 15: 1, 16: 1, 21: 1, 22: 1, 23: 1, 24: 1, 26: 1, 27: 1, 30: 1, 34: 1, 35: 1, 41: 1, 42: 1, 43: 1, 44: 1, 49: 1, 50: 1, 55: 1, 56: 1, 57: 1, 58: 1, 61: 1, 62: 1, 63: 1, 64: 1, 65: 1, 66: 1, 67: 1, 68: 1, 51: 1, 52: 1 };
  /**
   * Gesichter 16–35 auf den fertigen Würfel zeichnen (Mitte 0,0).
   * h = halbe Grösse, lw = Linienbreite, e = Augengrösse, eyes(y, höhe) zeichnet zwei Augen.
   */
  function face(c, f, size, cols, h, lw, e, eyes) {
    c.lineJoin = 'round';
    switch (f) {
      case 16:  // Wintermütze
        eyes(-size * 0.02, e * 1.3); c.fillRect(-size * 0.12, size * 0.19, size * 0.24, e * 0.6);
        c.fillStyle = '#e0314f'; c.beginPath(); c.moveTo(-h * 0.95, -h * 0.72); c.quadraticCurveTo(-h * 0.7, -h * 1.75, h * 0.25, -h * 1.55); c.quadraticCurveTo(h * 0.95, -h * 1.35, h * 0.95, -h * 0.72); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#ffffff'; c.beginPath(); c.rect(-h * 1.08, -h * 0.95, h * 2.16, h * 0.42); c.fill(); c.stroke();
        c.beginPath(); c.arc(h * 0.3, -h * 1.58, h * 0.24, 0, Math.PI * 2); c.fill(); c.stroke();
        break;
      case 17:  // Schneemann
        c.fillStyle = '#ffffff'; c.fillRect(-size * 0.3, -size * 0.3, size * 0.6, size * 0.6); c.strokeRect(-size * 0.3, -size * 0.3, size * 0.6, size * 0.6);
        c.fillStyle = '#000'; c.beginPath(); c.arc(-size * 0.14, -size * 0.1, e * 0.5, 0, Math.PI * 2); c.arc(size * 0.14, -size * 0.1, e * 0.5, 0, Math.PI * 2); c.fill();
        for (let k = -2; k <= 2; k++) { c.beginPath(); c.arc(k * size * 0.08, size * (0.21 - Math.abs(k) * 0.02), size * 0.025, 0, Math.PI * 2); c.fill(); }
        c.fillStyle = '#ff8a2b'; c.beginPath(); c.moveTo(-size * 0.02, -size * 0.03); c.lineTo(size * 0.26, size * 0.05); c.lineTo(-size * 0.02, size * 0.1); c.closePath(); c.fill(); c.lineWidth = lw * 0.6; c.stroke();
        break;
      case 18:  // Pirat
        c.fillRect(size * 0.2 - e / 2, -size * 0.12, e, e * 1.5);
        c.beginPath(); c.arc(-size * 0.17, -size * 0.06, size * 0.13, 0, Math.PI * 2); c.fill();
        c.lineWidth = lw * 1.1; c.beginPath(); c.moveTo(-size * 0.3, -size * 0.24); c.lineTo(size * 0.3, -size * 0.12); c.stroke();
        c.beginPath(); c.moveTo(-size * 0.12, size * 0.19); c.lineTo(size * 0.04, size * 0.21); c.lineTo(size * 0.16, size * 0.14); c.stroke();
        break;
      case 19:  // verliebt
        c.fillStyle = '#e0314f';
        [-1, 1].forEach((s) => { const x = s * size * 0.16, y = -size * 0.06, r = size * 0.075; c.beginPath(); c.moveTo(x, y + r * 1.7); c.bezierCurveTo(x - r * 2.4, y, x - r, y - r * 1.8, x, y - r * 0.5); c.bezierCurveTo(x + r, y - r * 1.8, x + r * 2.4, y, x, y + r * 1.7); c.fill(); });
        c.lineWidth = lw * 1.2; c.beginPath(); c.arc(0, size * 0.09, size * 0.12, 0.1 * Math.PI, 0.9 * Math.PI); c.stroke();
        break;
      case 20:  // Blitz
        c.beginPath(); c.moveTo(size * 0.06, -size * 0.28); c.lineTo(-size * 0.17, size * 0.04); c.lineTo(-size * 0.01, size * 0.04); c.lineTo(-size * 0.07, size * 0.28); c.lineTo(size * 0.18, -size * 0.05); c.lineTo(size * 0.02, -size * 0.05); c.closePath(); c.fill();
        break;
      case 21:  // Ausserirdischer
        [-1, 1].forEach((s) => {
          c.save(); c.translate(s * size * 0.15, -size * 0.02); c.rotate(s * -0.5); c.beginPath(); c.ellipse(0, 0, size * 0.07, size * 0.14, 0, 0, Math.PI * 2); c.fill(); c.restore();
          c.lineWidth = lw; c.beginPath(); c.moveTo(s * h * 0.4, -h); c.lineTo(s * h * 0.62, -h * 1.42); c.stroke();
          c.fillStyle = '#7dff9a'; c.beginPath(); c.arc(s * h * 0.62, -h * 1.48, h * 0.15, 0, Math.PI * 2); c.fill(); c.stroke(); c.fillStyle = '#000';
        });
        c.fillRect(-size * 0.05, size * 0.2, size * 0.1, e * 0.4);
        break;
      case 22:  // Kopfhörer
        eyes(-size * 0.1, e * 0.45);
        c.lineWidth = lw * 1.1; c.beginPath(); c.arc(0, size * 0.05, size * 0.13, 0.1 * Math.PI, 0.9 * Math.PI); c.stroke();
        c.lineWidth = lw * 2.2; c.strokeStyle = '#1d1442'; c.beginPath(); c.arc(0, -h * 0.35, h * 1.08, Math.PI * 1.02, Math.PI * 1.98); c.stroke();
        c.lineWidth = lw; c.strokeStyle = '#000'; c.fillStyle = '#ff5ec8';
        [-1, 1].forEach((s) => { c.beginPath(); c.rect(s * h * 1.08 - h * 0.2, -h * 0.5, h * 0.4, h * 0.8); c.fill(); c.stroke(); });
        break;
      case 24:  // Flamme
        eyes(-size * 0.06, e * 1.2); c.fillRect(-size * 0.12, size * 0.16, size * 0.24, e * 0.6);
        [[1.75, '#ff5a1f', 0.95], [1.38, '#ffd84a', 0.6]].forEach(([t, col, w]) => { c.fillStyle = col; c.beginPath(); c.moveTo(-h * w, -h); c.quadraticCurveTo(-h * w, -h * 1.3, -h * w * 0.55, -h * (t - 0.12)); c.quadraticCurveTo(-h * w * 0.35, -h * 1.22, -h * 0.02, -h * t); c.quadraticCurveTo(h * w * 0.25, -h * 1.2, h * w * 0.6, -h * (t - 0.2)); c.quadraticCurveTo(h * w, -h * 1.25, h * w, -h); c.closePath(); c.fill(); if (w > 0.9) c.stroke(); });
        break;
      case 25: { // Störung: verrutschte Streifen
        const q = size * 0.6 / 6;
        for (let i = 0; i < 6; i++) { c.fillStyle = ['#2bf0ff', '#ff2bd6', '#000', '#fff', '#ff2bd6', '#2bf0ff'][i]; c.fillRect(-size * 0.3 + [0, 3, -4, 2, -2, 4][i] * size * 0.012, -size * 0.3 + i * q, size * 0.6, q * 0.72); }
        c.fillStyle = '#000'; eyes(-size * 0.14, e * 1.5);
        break;
      }
      case 26:  // Doppelkrone mit Edelsteinen
        c.fillStyle = '#ffd84a'; c.beginPath(); c.moveTo(-h, -h * 0.8); [[-1.05, -1.5], [-0.62, -1.12], [-0.4, -1.72], [0, -1.18], [0.4, -1.72], [0.62, -1.12], [1.05, -1.5], [1, -0.8]].forEach((q) => c.lineTo(q[0] * h, q[1] * h)); c.closePath(); c.fill(); c.stroke();
        [['#6cc4ff', -0.55], ['#ff5a1f', 0], ['#ff2bd6', 0.55]].forEach(([col, x]) => { c.fillStyle = col; c.beginPath(); c.arc(x * h, -h * 0.98, h * 0.13, 0, Math.PI * 2); c.fill(); });
        c.fillStyle = '#000'; eyes(-size * 0.08, e * 1.4); c.lineWidth = lw * 1.2; c.beginPath(); c.arc(0, size * 0.06, size * 0.14, 0.1 * Math.PI, 0.9 * Math.PI); c.stroke();
        break;
      case 27:  // Vulkan
        eyes(-size * 0.04, e * 1.2); c.fillRect(-size * 0.1, size * 0.17, size * 0.2, e * 0.6);
        c.fillStyle = '#4a2a2a'; c.beginPath(); c.moveTo(-h * 0.8, -h); c.lineTo(-h * 0.3, -h * 1.5); c.lineTo(h * 0.3, -h * 1.5); c.lineTo(h * 0.8, -h); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#ff7a1f'; c.beginPath(); c.moveTo(-h * 0.3, -h * 1.5); c.lineTo(-h * 0.12, -h * 1.22); c.lineTo(h * 0.02, -h * 1.4); c.lineTo(h * 0.16, -h * 1.16); c.lineTo(h * 0.3, -h * 1.5); c.closePath(); c.fill();
        c.beginPath(); c.arc(0, -h * 1.62, h * 0.1, 0, Math.PI * 2); c.fill();
        break;
      case 28:  // Bildschirm mit >_
        c.fillStyle = '#06140e'; c.fillRect(-size * 0.28, -size * 0.24, size * 0.56, size * 0.48); c.strokeRect(-size * 0.28, -size * 0.24, size * 0.56, size * 0.48);
        c.strokeStyle = '#2bffa0'; c.lineWidth = lw * 1.4; c.beginPath(); c.moveTo(-size * 0.19, -size * 0.12); c.lineTo(-size * 0.05, 0); c.lineTo(-size * 0.19, size * 0.12); c.moveTo(0, size * 0.13); c.lineTo(size * 0.18, size * 0.13); c.stroke(); c.strokeStyle = '#000';
        break;
      case 29:  // Fuchs
        c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(-size * 0.3, size * 0.02); c.quadraticCurveTo(0, size * 0.1, size * 0.3, size * 0.02); c.lineTo(size * 0.3, size * 0.3); c.lineTo(-size * 0.3, size * 0.3); c.closePath(); c.fill();
        c.fillStyle = '#000'; [-1, 1].forEach((s) => { c.beginPath(); c.moveTo(s * size * 0.26, -size * 0.12); c.lineTo(s * size * 0.08, -size * 0.02); c.lineTo(s * size * 0.22, size * 0.04); c.closePath(); c.fill(); });
        c.beginPath(); c.arc(0, size * 0.12, size * 0.06, 0, Math.PI * 2); c.fill();
        break;
      case 30:  // Pokal
        eyes(-size * 0.02, e * 1.1); c.lineWidth = lw * 1.1; c.beginPath(); c.arc(0, size * 0.1, size * 0.12, 0.1 * Math.PI, 0.9 * Math.PI); c.stroke();
        c.fillStyle = '#ffd84a'; c.lineWidth = lw; c.beginPath(); c.moveTo(-h * 0.42, -h * 1.75); c.lineTo(h * 0.42, -h * 1.75); c.quadraticCurveTo(h * 0.4, -h * 1.25, h * 0.1, -h * 1.2); c.lineTo(h * 0.1, -h * 1.05); c.lineTo(h * 0.3, -h); c.lineTo(-h * 0.3, -h); c.lineTo(-h * 0.1, -h * 1.05); c.lineTo(-h * 0.1, -h * 1.2); c.quadraticCurveTo(-h * 0.4, -h * 1.25, -h * 0.42, -h * 1.75); c.closePath(); c.fill(); c.stroke();
        break;
      case 31:  // Schatztruhe
        c.fillStyle = '#8a4a1f'; c.fillRect(-size * 0.28, -size * 0.2, size * 0.56, size * 0.42); c.strokeRect(-size * 0.28, -size * 0.2, size * 0.56, size * 0.42);
        c.fillStyle = '#ffd84a'; c.fillRect(-size * 0.28, -size * 0.04, size * 0.56, size * 0.05); c.fillRect(-size * 0.06, -size * 0.08, size * 0.12, size * 0.15); c.strokeRect(-size * 0.06, -size * 0.08, size * 0.12, size * 0.15);
        c.fillStyle = '#000'; c.fillRect(-size * 0.02, -size * 0.03, size * 0.04, size * 0.06);
        break;
      case 32: {  // Zifferblatt
        c.fillStyle = '#fff6dc'; c.beginPath(); c.arc(0, 0, size * 0.32, 0, Math.PI * 2); c.fill(); c.stroke();
        c.beginPath(); for (let i = 0; i < 12; i++) { const w = i * Math.PI / 6, q = i % 3 ? 0.27 : 0.23; c.moveTo(Math.cos(w) * size * q, Math.sin(w) * size * q); c.lineTo(Math.cos(w) * size * 0.3, Math.sin(w) * size * 0.3); } c.stroke();
        c.lineWidth = lw * 1.5; c.beginPath(); c.moveTo(-size * 0.09, -size * 0.12); c.lineTo(0, 0); c.lineTo(0, -size * 0.22); c.stroke();
        c.fillStyle = '#ff4f4f'; c.beginPath(); c.arc(0, 0, size * 0.045, 0, Math.PI * 2); c.fill();
        break;
      }
      case 33: {  // Zahnrad-Augen
        [-1, 1].forEach((s) => { c.fillStyle = '#ffcf6b'; c.beginPath(); for (let i = 0; i < 16; i++) { const w = i * Math.PI / 8 + (s > 0 ? 0.2 : 0), q = size * (i % 2 ? 0.17 : 0.125); c.lineTo(s * size * 0.17 + Math.cos(w) * q, -size * 0.06 + Math.sin(w) * q); } c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#000'; c.beginPath(); c.arc(s * size * 0.17, -size * 0.06, size * 0.055, 0, Math.PI * 2); c.fill(); });
        c.fillStyle = '#000'; c.fillRect(-size * 0.18, size * 0.18, size * 0.36, e * 0.7);
        for (let i = 0; i < 3; i++) { c.fillStyle = '#fff'; c.fillRect(-size * 0.14 + i * size * 0.1, size * 0.18, size * 0.05, e * 0.7); }
        break;
      }
      case 34:  // Zylinder und Monokel
        eyes(-size * 0.04, e * 1.2); c.beginPath(); c.arc(size * 0.17, 0, size * 0.12, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.moveTo(size * 0.27, size * 0.06); c.lineTo(size * 0.3, size * 0.28); c.stroke();
        c.beginPath(); c.moveTo(-size * 0.16, size * 0.2); c.quadraticCurveTo(-size * 0.05, size * 0.12, 0, size * 0.19); c.quadraticCurveTo(size * 0.05, size * 0.12, size * 0.16, size * 0.2); c.lineWidth = lw * 1.4; c.stroke();
        c.lineWidth = lw; c.fillStyle = '#1b1830'; c.fillRect(-h * 0.62, -h * 1.75, h * 1.24, h * 0.72); c.strokeRect(-h * 0.62, -h * 1.75, h * 1.24, h * 0.72);
        c.fillStyle = '#ffcf6b'; c.fillRect(-h * 0.62, -h * 1.26, h * 1.24, h * 0.16);
        c.fillStyle = '#1b1830'; c.fillRect(-h * 1.02, -h * 1.1, h * 2.04, h * 0.16); c.strokeRect(-h * 1.02, -h * 1.1, h * 2.04, h * 0.16);
        break;
      case 35:  // Kuckuck unterm Dach
        eyes(-size * 0.1, e * 1.3); c.fillStyle = '#ff9b3b'; c.beginPath(); c.moveTo(-size * 0.1, size * 0.04); c.lineTo(size * 0.1, size * 0.04); c.lineTo(0, size * 0.24); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#8a4a1f'; c.beginPath(); c.moveTo(-h * 1.2, -h * 0.78); c.lineTo(0, -h * 1.75); c.lineTo(h * 1.2, -h * 0.78); c.lineTo(h * 0.95, -h * 0.62); c.lineTo(0, -h * 1.38); c.lineTo(-h * 0.95, -h * 0.62); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#ffcf6b'; c.beginPath(); c.arc(0, -h * 1.12, h * 0.12, 0, Math.PI * 2); c.fill();
        break;
      case 36:  // Sonnenbrille
        c.fillRect(-size * 0.3, -size * 0.17, size * 0.6, size * 0.05);
        [-1, 1].forEach((s) => { c.fillStyle = '#10142e'; c.beginPath(); c.moveTo(s * size * 0.29, -size * 0.17); c.lineTo(s * size * 0.03, -size * 0.17); c.lineTo(s * size * 0.06, size * 0.02); c.lineTo(s * size * 0.24, size * 0.02); c.closePath(); c.fill(); c.fillStyle = '#7dd8ff'; c.beginPath(); c.moveTo(s * size * 0.16 - size * 0.06, -size * 0.13); c.lineTo(s * size * 0.16 - size * 0.01, -size * 0.13); c.lineTo(s * size * 0.16 - size * 0.05, -size * 0.02); c.lineTo(s * size * 0.16 - size * 0.09, -size * 0.02); c.closePath(); c.fill(); });
        c.lineWidth = lw * 1.2; c.beginPath(); c.moveTo(-size * 0.1, size * 0.17); c.quadraticCurveTo(size * 0.06, size * 0.24, size * 0.16, size * 0.12); c.stroke();
        break;
      case 37:  // Pinguin
        c.fillStyle = '#20284a'; c.fillRect(-size * 0.3, -size * 0.3, size * 0.6, size * 0.6); c.strokeRect(-size * 0.3, -size * 0.3, size * 0.6, size * 0.6);
        c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(-size * 0.12, -size * 0.03, size * 0.13, size * 0.17, 0, 0, Math.PI * 2); c.ellipse(size * 0.12, -size * 0.03, size * 0.13, size * 0.17, 0, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(0, size * 0.2, size * 0.2, size * 0.13, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#000'; [-1, 1].forEach((s) => { c.beginPath(); c.arc(s * size * 0.12, -size * 0.06, e * 0.42, 0, Math.PI * 2); c.fill(); });
        c.fillStyle = '#ff9b3b'; c.beginPath(); c.moveTo(-size * 0.09, size * 0.03); c.lineTo(size * 0.09, size * 0.03); c.lineTo(0, size * 0.15); c.closePath(); c.fill(); c.lineWidth = lw * 0.6; c.stroke();
        break;
      case 38:  // Kürbis
        c.fillStyle = '#ff8a1f'; c.beginPath(); [-1, 0, 1].forEach((k) => { c.moveTo(k * size * 0.13 + size * 0.17, size * 0.02); c.ellipse(k * size * 0.13, size * 0.02, size * 0.17, size * 0.27, 0, 0, Math.PI * 2); }); c.fill();
        c.fillStyle = '#3a8a2a'; c.fillRect(-size * 0.03, -size * 0.33, size * 0.07, size * 0.1);
        c.fillStyle = '#2a0a00'; [-1, 1].forEach((s) => { c.beginPath(); c.moveTo(s * size * 0.2, -size * 0.02); c.lineTo(s * size * 0.06, -size * 0.02); c.lineTo(s * size * 0.13, -size * 0.14); c.closePath(); c.fill(); });
        c.beginPath(); c.moveTo(-size * 0.2, size * 0.06); [[-0.12, 0.12], [-0.05, 0.07], [0, 0.13], [0.05, 0.07], [0.12, 0.12], [0.2, 0.06], [0.1, 0.22], [-0.1, 0.22]].forEach((q) => c.lineTo(q[0] * size, q[1] * size)); c.closePath(); c.fill();
        break;
      case 39:  // Astronaut
        c.fillStyle = '#eef2ff'; c.beginPath(); c.arc(0, 0, size * 0.36, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = '#14204a'; c.beginPath(); c.ellipse(0, size * 0.01, size * 0.26, size * 0.21, 0, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = '#ffd84a'; c.globalAlpha *= 0.9; c.beginPath(); c.ellipse(-size * 0.1, -size * 0.07, size * 0.08, size * 0.045, -0.5, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#7dffea'; [-1, 1].forEach((s) => c.fillRect(s * size * 0.09 - e * 0.25, -size * 0.01, e * 0.5, e * 0.8));
        break;
      case 40:  // Ritter
        c.fillStyle = '#b8c4d8'; c.fillRect(-size * 0.32, -size * 0.32, size * 0.64, size * 0.64); c.strokeRect(-size * 0.32, -size * 0.32, size * 0.64, size * 0.64);
        c.fillStyle = '#10142e'; c.fillRect(-size * 0.25, -size * 0.12, size * 0.5, size * 0.1); c.fillRect(-size * 0.035, -size * 0.12, size * 0.07, size * 0.38);
        c.fillStyle = '#ff4f4f'; [-1, 1].forEach((s) => c.fillRect(s * size * 0.14 - e * 0.25, -size * 0.1, e * 0.5, e * 0.5));
        c.fillStyle = '#5a6a8a'; [-1, 1].forEach((s) => { for (let k = 0; k < 3; k++) c.fillRect(s * size * 0.17 - size * 0.05, size * (0.05 + k * 0.07), size * 0.1, size * 0.03); });
        break;
      case 41:  // Zauberer
        eyes(-size * 0.08, e * 1.1); c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(-size * 0.24, size * 0.08); c.quadraticCurveTo(0, size * 0.16, size * 0.24, size * 0.08); c.lineTo(size * 0.1, size * 0.36); c.lineTo(0, size * 0.44); c.lineTo(-size * 0.1, size * 0.36); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#4a2ac0'; c.beginPath(); c.moveTo(-h * 0.85, -h * 0.86); c.quadraticCurveTo(-h * 0.2, -h * 1.3, h * 0.35, -h * 1.95); c.quadraticCurveTo(h * 0.4, -h * 1.3, h * 0.85, -h * 0.86); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#ffd84a'; star(c, -h * 0.1, -h * 1.1, h * 0.2, 0.3, 5); star(c, h * 0.32, -h * 1.42, h * 0.13, 0.8, 5);
        c.fillStyle = '#6a4ae8'; c.beginPath(); c.ellipse(0, -h * 0.86, h * 1.15, h * 0.17, 0, 0, Math.PI * 2); c.fill(); c.stroke();
        break;
      case 42:  // Einhorn
        eyes(-size * 0.1, e * 1.3); c.lineWidth = lw * 1.1; c.beginPath(); c.arc(0, size * 0.1, size * 0.1, 0.1 * Math.PI, 0.9 * Math.PI); c.stroke(); c.lineWidth = lw;
        c.fillStyle = '#fff2b8'; c.beginPath(); c.moveTo(-h * 0.24, -h); c.lineTo(0, -h * 1.95); c.lineTo(h * 0.24, -h); c.closePath(); c.fill(); c.stroke();
        c.strokeStyle = '#ff8ae0'; c.beginPath(); c.moveTo(-h * 0.17, -h * 1.2); c.lineTo(h * 0.15, -h * 1.34); c.moveTo(-h * 0.1, -h * 1.48); c.lineTo(h * 0.08, -h * 1.6); c.stroke(); c.strokeStyle = '#000';
        [['#ff5a6e', -0.95], ['#ffb03b', -0.72], ['#5dff9a', -0.5]].forEach((q) => { c.fillStyle = q[0]; c.beginPath(); c.ellipse(h * q[1], -h * 1.02, h * 0.16, h * 0.32, -0.3, 0, Math.PI * 2); c.fill(); });
        [['#5ec8ff', 0.5], ['#b980ff', 0.72], ['#ff8ae0', 0.95]].forEach((q) => { c.fillStyle = q[0]; c.beginPath(); c.ellipse(h * q[1], -h * 1.02, h * 0.16, h * 0.32, 0.3, 0, Math.PI * 2); c.fill(); });
        break;
      case 43:  // Drache
        c.fillStyle = '#2a9a5a'; [-0.6, -0.2, 0.2, 0.6].forEach((q, k) => { c.beginPath(); c.moveTo((q - 0.24) * h, -h); c.lineTo(q * h, -h * (k % 3 ? 1.6 : 1.35)); c.lineTo((q + 0.24) * h, -h); c.closePath(); c.fill(); c.stroke(); });
        c.fillStyle = '#ffd84a'; [-1, 1].forEach((s) => { c.beginPath(); c.ellipse(s * size * 0.16, -size * 0.08, size * 0.1, size * 0.08, s * 0.4, 0, Math.PI * 2); c.fill(); c.stroke(); });
        c.fillStyle = '#000'; [-1, 1].forEach((s) => c.fillRect(s * size * 0.16 - size * 0.02, -size * 0.15, size * 0.04, size * 0.14));
        [-1, 1].forEach((s) => { c.beginPath(); c.arc(s * size * 0.06, size * 0.08, size * 0.025, 0, Math.PI * 2); c.fill(); });
        c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(-size * 0.22, size * 0.16); [[-0.15, 0.27], [-0.08, 0.16], [0, 0.25], [0.08, 0.16], [0.15, 0.27], [0.22, 0.16]].forEach((q) => c.lineTo(q[0] * size, q[1] * size)); c.closePath(); c.fill(); c.lineWidth = lw * 0.7; c.stroke();
        break;
      case 44:  // Boss-Schädel mit Krone (Boss-Rush)
        c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, -size * 0.05, size * 0.26, Math.PI * 0.85, Math.PI * 0.15); c.lineTo(size * 0.14, size * 0.27); c.lineTo(-size * 0.14, size * 0.27); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#000'; [-1, 1].forEach((s) => { c.beginPath(); c.arc(s * size * 0.11, -size * 0.04, size * 0.075, 0, Math.PI * 2); c.fill(); }); c.beginPath(); c.moveTo(0, size * 0.03); c.lineTo(-size * 0.035, size * 0.1); c.lineTo(size * 0.035, size * 0.1); c.closePath(); c.fill();
        c.lineWidth = lw * 0.8; c.beginPath(); [-0.06, 0, 0.06].forEach((x) => { c.moveTo(x * size, size * 0.17); c.lineTo(x * size, size * 0.27); }); c.stroke(); c.lineWidth = lw;
        c.fillStyle = '#ff4f9a'; c.beginPath(); c.moveTo(-h * 0.8, -h); [[-0.8, -1.55], [-0.4, -1.2], [0, -1.7], [0.4, -1.2], [0.8, -1.55], [0.8, -1]].forEach((q) => c.lineTo(q[0] * h, q[1] * h)); c.closePath(); c.fill(); c.stroke();
        break;
      case 45:  // Gespenst (Geisterjäger)
        spook(c, 0, 0, size * 0.33, '#ffffff', 0.3);
        break;
      case 46:  // Taucherhelm
        c.fillStyle = '#d98a3a'; c.beginPath(); c.arc(0, 0, size * 0.37, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = '#ffcf6b'; [-1, 1].forEach((s) => { c.beginPath(); c.arc(s * size * 0.34, size * 0.02, size * 0.08, 0, Math.PI * 2); c.fill(); c.stroke(); });
        c.fillStyle = '#0c3a5a'; c.beginPath(); c.arc(0, 0, size * 0.24, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = '#eafcff'; eyes(-size * 0.07, e * 1.1); c.fillRect(-size * 0.08, size * 0.11, size * 0.16, e * 0.4);
        c.strokeStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.arc(0, 0, size * 0.18, Math.PI * 1.15, Math.PI * 1.45); c.stroke(); c.strokeStyle = '#000';
        break;
      case 47:  // Krake
        c.strokeStyle = '#000'; c.lineCap = 'round';
        [-0.28, -0.1, 0.1, 0.28].forEach((x, k) => { [[lw * 4, '#000'], [lw * 2.4, '#e85aa8']].forEach((q) => { c.lineWidth = q[0]; c.strokeStyle = q[1]; c.beginPath(); c.moveTo(x * size, size * 0.1); c.quadraticCurveTo((x + (k % 2 ? 0.1 : -0.1)) * size, size * 0.24, x * size, size * 0.36); c.stroke(); }); });
        c.strokeStyle = '#000'; c.lineWidth = lw; c.fillStyle = '#e85aa8'; c.beginPath(); c.arc(0, -size * 0.04, size * 0.3, Math.PI * 0.95, Math.PI * 0.05); c.quadraticCurveTo(0, size * 0.28, -size * 0.297, size * 0.007); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#fff'; [-1, 1].forEach((s) => { c.beginPath(); c.arc(s * size * 0.12, -size * 0.06, size * 0.085, 0, Math.PI * 2); c.fill(); }); c.fillStyle = '#000'; [-1, 1].forEach((s) => { c.beginPath(); c.arc(s * size * 0.12 + size * 0.02, -size * 0.05, size * 0.04, 0, Math.PI * 2); c.fill(); });
        break;
      case 48:  // Clown
        c.fillStyle = '#ff5a1f'; [-1, 1].forEach((s) => { [[0.86, -0.5, 0.36], [1.02, -0.08, 0.32], [0.72, -0.88, 0.34]].forEach((q) => { c.beginPath(); c.arc(s * h * q[0], h * q[1], h * q[2], 0, Math.PI * 2); c.fill(); c.stroke(); }); });
        c.fillStyle = '#fff6ee'; c.beginPath(); c.arc(0, 0, size * 0.32, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = '#5ec8ff'; [-1, 1].forEach((s) => { c.beginPath(); c.moveTo(s * size * 0.12, -size * 0.24); c.lineTo(s * size * 0.19, -size * 0.08); c.lineTo(s * size * 0.12, size * 0.06); c.lineTo(s * size * 0.05, -size * 0.08); c.closePath(); c.fill(); });
        c.fillStyle = '#000'; [-1, 1].forEach((s) => { c.beginPath(); c.arc(s * size * 0.12, -size * 0.08, size * 0.045, 0, Math.PI * 2); c.fill(); });
        c.fillStyle = '#e0314f'; c.beginPath(); c.arc(0, size * 0.04, size * 0.075, 0, Math.PI * 2); c.fill(); c.stroke();
        c.lineWidth = lw * 1.4; c.strokeStyle = '#e0314f'; c.beginPath(); c.arc(0, size * 0.06, size * 0.17, 0.12 * Math.PI, 0.88 * Math.PI); c.stroke(); c.strokeStyle = '#000';
        break;
      case 49:  // Zampano: Zylinder und Schnauz
        eyes(-size * 0.12, e * 1.2); c.beginPath(); c.moveTo(0, size * 0.06); c.quadraticCurveTo(size * 0.12, size * 0.02, size * 0.2, size * 0.12); c.quadraticCurveTo(size * 0.28, size * 0.14, size * 0.3, size * 0.03); c.quadraticCurveTo(size * 0.32, size * 0.2, size * 0.18, size * 0.2); c.quadraticCurveTo(size * 0.08, size * 0.18, 0, size * 0.12); c.quadraticCurveTo(-size * 0.08, size * 0.18, -size * 0.18, size * 0.2); c.quadraticCurveTo(-size * 0.32, size * 0.2, -size * 0.3, size * 0.03); c.quadraticCurveTo(-size * 0.28, size * 0.14, -size * 0.2, size * 0.12); c.quadraticCurveTo(-size * 0.12, size * 0.02, 0, size * 0.06); c.closePath(); c.fill();
        c.fillStyle = '#c02038'; c.beginPath(); c.moveTo(-h * 0.58, -h * 0.98); c.lineTo(-h * 0.68, -h * 1.85); c.lineTo(h * 0.68, -h * 1.85); c.lineTo(h * 0.58, -h * 0.98); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#ffd84a'; c.fillRect(-h * 0.6, -h * 1.26, h * 1.2, h * 0.2);
        c.fillStyle = '#c02038'; c.beginPath(); c.ellipse(0, -h * 0.96, h * 1.08, h * 0.15, 0, 0, Math.PI * 2); c.fill(); c.stroke();
        break;
      case 50:  // Doktorhut (Schule)
        eyes(-size * 0.1, e * 1.3); c.lineWidth = lw * 1.3; c.beginPath(); c.arc(0, size * 0.04, size * 0.16, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); c.lineWidth = lw;
        c.strokeStyle = '#000'; [-1, 1].forEach((s) => { c.beginPath(); c.arc(s * size * 0.2, -size * 0.02, size * 0.13, 0, Math.PI * 2); c.stroke(); }); c.beginPath(); c.moveTo(-size * 0.07, -size * 0.02); c.lineTo(size * 0.07, -size * 0.02); c.stroke();
        c.fillStyle = '#2a2350'; c.beginPath(); c.moveTo(-h * 0.62, -h * 0.98); c.lineTo(-h * 0.62, -h * 1.34); c.lineTo(h * 0.62, -h * 1.34); c.lineTo(h * 0.62, -h * 0.98); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#3b3270'; c.beginPath(); c.moveTo(0, -h * 1.9); c.lineTo(h * 1.25, -h * 1.5); c.lineTo(0, -h * 1.1); c.lineTo(-h * 1.25, -h * 1.5); c.closePath(); c.fill(); c.stroke();
        c.strokeStyle = '#ffd84a'; c.lineWidth = lw * 1.1; c.beginPath(); c.moveTo(0, -h * 1.5); c.lineTo(h * 0.95, -h * 1.42); c.lineTo(h * 0.95, -h * 0.95); c.stroke(); c.strokeStyle = '#000'; c.lineWidth = lw;
        c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(h * 0.95, -h * 0.86, size * 0.07, 0, Math.PI * 2); c.fill(); c.stroke();
        break;
      case 51:  // Komponist mit Perücke
        eyes(-size * 0.1, e * 1.2); c.lineWidth = lw; c.beginPath(); c.moveTo(-size * 0.08, size * 0.17); c.lineTo(size * 0.08, size * 0.17); c.stroke();
        c.fillStyle = '#f4f0ff'; c.beginPath(); c.moveTo(-h * 0.9, h * 0.1);
        [[-1.35, -0.1], [-1.15, -0.55], [-1.3, -1], [-0.8, -1.35], [-0.3, -1.6], [0.3, -1.6], [0.8, -1.35], [1.3, -1], [1.15, -0.55], [1.35, -0.1], [0.9, 0.1], [0.75, -0.6], [0, -0.82], [-0.75, -0.6]].forEach((q) => c.quadraticCurveTo(q[0] * h * 1.04, q[1] * h * 0.94 - h * 0.04, q[0] * h, q[1] * h)); c.closePath(); c.fill(); c.stroke();
        c.strokeStyle = '#b8aede'; c.lineWidth = lw * 0.7; [-1, 1].forEach((s) => { [[1.05, -0.12, 0.16], [1.02, -0.6, 0.16], [0.86, -1.02, 0.15]].forEach((q) => { c.beginPath(); c.arc(s * h * q[0], h * q[1], h * q[2], 0, Math.PI * 1.5); c.stroke(); }); }); c.strokeStyle = '#000'; c.lineWidth = lw;
        break;
      case 52:  // Maestro
        c.fillStyle = '#efeaff'; c.beginPath(); for (let i = 0; i <= 12; i++) { const a = Math.PI + i / 12 * Math.PI, q = h * (i % 2 ? 1.02 : 1.62); c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, -h * 0.5 + Math.sin(a) * q * 0.86); } c.closePath(); c.fill(); c.stroke();
        c.fillStyle = cols[0]; c.fillRect(-h + lw, -h * 0.98, size - lw * 2, h * 0.3); c.fillStyle = '#000'; eyes(-size * 0.08, e * 1.1);
        c.strokeStyle = '#c9a24a'; [-1, 1].forEach((s) => { c.beginPath(); c.arc(s * size * 0.2, -size * 0.02, size * 0.13, 0, Math.PI * 2); c.stroke(); }); c.beginPath(); c.moveTo(-size * 0.07, -size * 0.02); c.lineTo(size * 0.07, -size * 0.02); c.stroke(); c.strokeStyle = '#000';
        c.lineWidth = lw * 1.5; [-1, 1].forEach((s) => { c.beginPath(); c.moveTo(s * size * 0.32, -size * 0.25); c.lineTo(s * size * 0.1, -size * 0.18); c.stroke(); }); c.lineWidth = lw;
        c.fillStyle = '#4a0a18'; c.beginPath(); c.ellipse(0, size * 0.2, size * 0.09, size * 0.06, 0, 0, Math.PI * 2); c.fill();
        break;
      case 53:  // Sternenbrille
        [-1, 1].forEach((s) => { c.fillStyle = '#ffe066'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = size * (i % 2 ? 0.095 : 0.2); c.lineTo(s * size * 0.19 + Math.cos(a) * q, -size * 0.06 + Math.sin(a) * q); } c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#2b1b6b'; c.beginPath(); c.arc(s * size * 0.19, -size * 0.05, size * 0.075, 0, Math.PI * 2); c.fill(); });
        c.lineWidth = lw * 1.4; c.beginPath(); c.arc(0, size * 0.1, size * 0.15, 0.1 * Math.PI, 0.9 * Math.PI); c.stroke(); c.lineWidth = lw;
        break;
      case 54:  // Doppelgänger: linke und rechte Hälfte verschieden
        c.fillStyle = cols[1]; c.beginPath(); c.rect(0, -h + lw / 2, h - lw / 2, size - lw); c.fill();
        c.beginPath(); c.moveTo(0, -h); c.lineTo(0, h); c.stroke();
        c.fillStyle = '#1d1442'; c.beginPath(); c.arc(-size * 0.2, -size * 0.07, size * 0.09, 0, Math.PI * 2); c.fill();
        c.lineWidth = lw * 1.4; c.lineCap = 'round'; c.beginPath(); c.arc(size * 0.2, -size * 0.04, size * 0.09, 1.1 * Math.PI, 1.9 * Math.PI); c.stroke();
        c.beginPath(); c.arc(0, size * 0.1, size * 0.2, 0.12 * Math.PI, 0.88 * Math.PI); c.stroke(); c.lineWidth = lw;
        break;
      case 55:  // Rentier
        c.strokeStyle = '#7a4a22'; c.lineWidth = lw * 1.5; c.lineCap = 'round';
        [-1, 1].forEach((s) => { c.beginPath(); c.moveTo(s * size * 0.22, -h); c.quadraticCurveTo(s * size * 0.3, -h * 1.5, s * size * 0.5, -h * 1.7); c.moveTo(s * size * 0.27, -h * 1.3); c.lineTo(s * size * 0.46, -h * 1.25); c.moveTo(s * size * 0.34, -h * 1.52); c.lineTo(s * size * 0.28, -h * 1.82); c.stroke(); });
        c.strokeStyle = '#000'; c.lineWidth = lw; eyes(-size * 0.17, e * 1.2);
        c.fillStyle = '#ff3a3a'; c.beginPath(); c.arc(0, size * 0.1, size * 0.12, 0, Math.PI * 2); c.fill(); c.stroke(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(-size * 0.04, size * 0.06, size * 0.03, 0, Math.PI * 2); c.fill();
        break;
      case 56:  // Partyhut und Luftrüssel
        c.fillStyle = '#ff6fa8'; c.beginPath(); c.moveTo(-size * 0.27, -h); c.lineTo(size * 0.02, -h * 1.95); c.lineTo(size * 0.29, -h); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#ffe066'; [[-0.09, -1.18], [0.1, -1.3], [0.01, -1.55]].forEach((q) => { c.beginPath(); c.arc(size * q[0], h * q[1], size * 0.045, 0, Math.PI * 2); c.fill(); }); c.beginPath(); c.arc(size * 0.02, -h * 1.95, size * 0.09, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = '#000'; eyes(-size * 0.17, e * 1.2);
        c.fillStyle = '#5ee6ff'; c.beginPath(); c.rect(size * 0.02, size * 0.1, size * 0.42, size * 0.1); c.fill(); c.stroke(); c.fillStyle = '#ff5a6e'; c.beginPath(); c.arc(size * 0.47, size * 0.15, size * 0.09, 0, Math.PI * 2); c.fill(); c.stroke();
        break;
      case 57:  // Waggis: wilde Haare, grosse Nase
        c.fillStyle = '#ffd23a'; for (let i = 0; i < 7; i++) { c.beginPath(); c.ellipse((i - 3) * size * 0.16, -h * (1.02 + 0.14 * (1 - Math.abs(i - 3) / 3)), size * 0.14, size * 0.17, 0, 0, Math.PI * 2); c.fill(); c.stroke(); }
        c.fillStyle = '#ffffff'; [-1, 1].forEach((s) => { c.beginPath(); c.arc(s * size * 0.17, -size * 0.13, size * 0.11, 0, Math.PI * 2); c.fill(); c.stroke(); }); c.fillStyle = '#000'; [-1, 1].forEach((s) => { c.beginPath(); c.arc(s * size * 0.15, -size * 0.12, size * 0.045, 0, Math.PI * 2); c.fill(); });
        c.fillStyle = '#ff5a3a'; c.beginPath(); c.moveTo(-size * 0.1, -size * 0.08); c.quadraticCurveTo(size * 0.42, -size * 0.06, size * 0.32, size * 0.16); c.quadraticCurveTo(size * 0.06, size * 0.24, -size * 0.12, size * 0.1); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#a01a3a'; c.fillRect(-size * 0.17, size * 0.2, size * 0.34, e * 0.7);
        break;
      case 58:  // Hase
        [-1, 1].forEach((s) => { c.save(); c.translate(s * size * 0.2, -h * 0.96); c.rotate(s * 0.16); c.fillStyle = '#f6ece4'; c.beginPath(); c.ellipse(0, -size * 0.26, size * 0.11, size * 0.3, 0, 0, Math.PI * 2); c.fill(); c.stroke(); c.fillStyle = '#ffb0c8'; c.beginPath(); c.ellipse(0, -size * 0.24, size * 0.05, size * 0.2, 0, 0, Math.PI * 2); c.fill(); c.restore(); });
        c.fillStyle = '#000'; eyes(-size * 0.15, e * 1.3);
        c.fillStyle = '#ff7aa0'; c.beginPath(); c.moveTo(-size * 0.06, size * 0.05); c.lineTo(size * 0.06, size * 0.05); c.lineTo(0, size * 0.12); c.closePath(); c.fill();
        c.fillStyle = '#ffffff'; c.lineWidth = lw * 0.8; c.beginPath(); c.rect(-size * 0.09, size * 0.15, size * 0.09, size * 0.12); c.rect(0, size * 0.15, size * 0.09, size * 0.12); c.fill(); c.stroke(); c.lineWidth = lw;
        break;
      case 59:  // Schweizerkreuz
        c.fillStyle = '#e0202a'; c.fillRect(-h + lw / 2, -h + lw / 2, size - lw, size - lw);
        c.fillStyle = '#ffffff'; c.fillRect(-size * 0.1, -size * 0.33, size * 0.2, size * 0.66); c.fillRect(-size * 0.33, -size * 0.1, size * 0.66, size * 0.2);
        c.fillStyle = '#000'; c.fillRect(-size * 0.24, -size * 0.06, e * 0.9, e * 1.05); c.fillRect(size * 0.24 - e * 0.9, -size * 0.06, e * 0.9, e * 1.05); c.lineWidth = lw * 1.2; c.beginPath(); c.arc(0, size * 0.1, size * 0.09, 0.1 * Math.PI, 0.9 * Math.PI); c.stroke(); c.lineWidth = lw;
        break;
      case 60:  // Vampir
        c.fillStyle = '#17131f'; c.beginPath(); c.moveTo(-h + lw / 2, -h + lw / 2); c.lineTo(h - lw / 2, -h + lw / 2); c.lineTo(h - lw / 2, -size * 0.16); c.lineTo(size * 0.2, -size * 0.3); c.lineTo(0, -size * 0.12); c.lineTo(-size * 0.2, -size * 0.3); c.lineTo(-h + lw / 2, -size * 0.16); c.closePath(); c.fill();
        c.fillStyle = '#e0203a'; c.fillRect(-size * 0.25, -size * 0.1, e * 1.1, e * 0.9); c.fillRect(size * 0.25 - e * 1.1, -size * 0.1, e * 1.1, e * 0.9);
        c.fillStyle = '#17131f'; c.fillRect(-size * 0.17, size * 0.12, size * 0.34, e * 0.45); c.fillStyle = '#ffffff'; [-1, 1].forEach((s) => { c.beginPath(); c.moveTo(s * size * 0.14, size * 0.15); c.lineTo(s * size * 0.05, size * 0.15); c.lineTo(s * size * 0.095, size * 0.29); c.closePath(); c.fill(); });
        break;
      case 61:  // Entdeckerhut
        c.fillStyle = '#c9a06a'; c.beginPath(); c.ellipse(0, -h * 0.98, size * 0.68, size * 0.13, 0, 0, Math.PI * 2); c.fill(); c.stroke();
        c.beginPath(); c.moveTo(-size * 0.38, -h * 1.02); c.quadraticCurveTo(-size * 0.36, -h * 1.72, 0, -h * 1.7); c.quadraticCurveTo(size * 0.36, -h * 1.72, size * 0.38, -h * 1.02); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#6a3a1a'; c.fillRect(-size * 0.37, -h * 1.2, size * 0.74, size * 0.09);
        c.fillStyle = '#000'; eyes(-size * 0.16, e * 1.3); c.lineWidth = lw * 1.3; c.beginPath(); c.arc(size * 0.03, size * 0.06, size * 0.16, 0.1 * Math.PI, 0.8 * Math.PI); c.stroke(); c.lineWidth = lw;
        break;
      case 62:  // Ausserirdischer
        [-1, 1].forEach((s) => { c.lineWidth = lw; c.beginPath(); c.moveTo(s * size * 0.2, -h); c.quadraticCurveTo(s * size * 0.24, -h * 1.4, s * size * 0.36, -h * 1.55); c.stroke(); c.fillStyle = '#7dff9a'; c.beginPath(); c.arc(s * size * 0.36, -h * 1.6, size * 0.08, 0, Math.PI * 2); c.fill(); c.stroke(); });
        c.fillStyle = '#7dff9a'; c.beginPath(); c.ellipse(0, 0, size * 0.34, size * 0.32, 0, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = '#0c1a14'; [-1, 1].forEach((s) => { c.beginPath(); c.ellipse(s * size * 0.14, -size * 0.04, size * 0.1, size * 0.14, s * 0.45, 0, Math.PI * 2); c.fill(); }); c.fillStyle = '#ffffff'; [-1, 1].forEach((s) => { c.beginPath(); c.arc(s * size * 0.14 - size * 0.03, -size * 0.09, size * 0.03, 0, Math.PI * 2); c.fill(); });
        c.lineWidth = lw; c.beginPath(); c.arc(0, size * 0.14, size * 0.07, 0.1 * Math.PI, 0.9 * Math.PI); c.stroke();
        break;
      case 63:  // Mondgesicht mit Krone
        c.fillStyle = '#ffd84a'; c.beginPath(); [[-0.34, -1], [-0.38, -1.62], [-0.17, -1.28], [0, -1.78], [0.17, -1.28], [0.38, -1.62], [0.34, -1]].forEach((q) => c.lineTo(size * q[0], h * q[1])); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#fff2b8'; c.beginPath(); c.arc(0, 0, size * 0.33, 0, Math.PI * 2); c.fill(); c.stroke(); c.fillStyle = 'rgba(160,122,48,0.35)'; [[0.17, -0.14, 0.05], [0.2, 0.1, 0.035], [-0.2, 0.16, 0.04]].forEach((q) => { c.beginPath(); c.arc(size * q[0], size * q[1], size * q[2], 0, Math.PI * 2); c.fill(); });
        c.fillStyle = '#000'; c.fillRect(-size * 0.17, -size * 0.1, e, e * 1.1); c.fillRect(size * 0.05, -size * 0.1, e, e * 1.1); c.fillStyle = '#8f8fb8'; c.beginPath(); c.moveTo(-size * 0.2, size * 0.08); c.quadraticCurveTo(0, size * 0.02, size * 0.2, size * 0.08); c.quadraticCurveTo(size * 0.1, size * 0.18, 0, size * 0.12); c.quadraticCurveTo(-size * 0.1, size * 0.18, -size * 0.2, size * 0.08); c.fill(); c.lineWidth = lw * 0.8; c.stroke(); c.lineWidth = lw;
        break;
      case 64:  // Goldgräber: Helm mit Lampe, Goldzahn
        c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(0, -h * 0.94, size * 0.46, Math.PI, 0); c.closePath(); c.fill(); c.stroke(); c.fillRect(-size * 0.56, -h * 1.02, size * 1.12, size * 0.09); c.strokeRect(-size * 0.56, -h * 1.02, size * 1.12, size * 0.09);
        c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, -h * 1.42, size * 0.12, 0, Math.PI * 2); c.fill(); c.stroke(); c.fillStyle = '#5ee6ff'; c.beginPath(); c.arc(0, -h * 1.42, size * 0.06, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#000'; eyes(-size * 0.17, e * 1.2); c.beginPath(); c.arc(0, size * 0.06, size * 0.2, 0.08 * Math.PI, 0.92 * Math.PI); c.closePath(); c.fill(); c.fillStyle = '#ffffff'; c.fillRect(-size * 0.09, size * 0.09, size * 0.07, size * 0.07); c.fillStyle = '#ffd84a'; c.fillRect(size * 0.01, size * 0.09, size * 0.08, size * 0.07);
        break;
      case 65:  // Fechtmaske: Gitter und roter Kragen
        c.fillStyle = '#f4f4ff'; c.beginPath(); c.ellipse(0, -h * 0.04, size * 0.42, size * 0.46, 0, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = '#2a2f55'; c.beginPath(); c.ellipse(0, -h * 0.1, size * 0.33, size * 0.32, 0, 0, Math.PI * 2); c.fill();
        c.save(); c.strokeStyle = '#aab2dd'; c.lineWidth = size * 0.025; c.beginPath(); c.ellipse(0, -h * 0.1, size * 0.33, size * 0.32, 0, 0, Math.PI * 2); c.clip(); c.beginPath(); for (let i = -4; i <= 4; i++) { c.moveTo(i * size * 0.085, -size); c.lineTo(i * size * 0.085, size); c.moveTo(-size, i * size * 0.085 - h * 0.1); c.lineTo(size, i * size * 0.085 - h * 0.1); } c.stroke(); c.restore();
        c.fillStyle = '#ffe066'; eyes(-size * 0.16, e * 0.9);
        c.fillStyle = '#e03a5f'; c.beginPath(); c.moveTo(-size * 0.4, size * 0.3); c.quadraticCurveTo(0, size * 0.56, size * 0.4, size * 0.3); c.lineTo(size * 0.34, size * 0.48); c.lineTo(-size * 0.34, size * 0.48); c.closePath(); c.fill(); c.stroke();
        break;
      case 66:  // Siegerkranz: Lorbeer und Sternchen in den Augen
        c.strokeStyle = '#1f7a3a'; c.lineWidth = size * 0.05; c.beginPath(); c.arc(0, -h * 0.5, size * 0.47, Math.PI * 0.78, Math.PI * 2.22); c.stroke();
        for (let i = 0; i < 12; i++) { const a = Math.PI * (0.8 + i * 1.4 / 11), x = Math.cos(a) * size * 0.47, y = -h * 0.5 + Math.sin(a) * size * 0.47; c.save(); c.translate(x, y); c.rotate(a + (i < 6 ? 0.5 : -0.5) + Math.PI / 2); c.fillStyle = i % 2 ? '#5dd66a' : '#3aa84a'; c.beginPath(); c.ellipse(0, 0, size * 0.1, size * 0.045, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
        c.fillStyle = '#000'; [-1, 1].forEach((s) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = size * (i % 2 ? 0.045 : 0.105); c.lineTo(s * size * 0.17 + Math.cos(a) * r, -size * 0.04 + Math.sin(a) * r); } c.closePath(); c.fill(); });
        c.beginPath(); c.arc(0, size * 0.09, size * 0.15, 0.05 * Math.PI, 0.95 * Math.PI); c.closePath(); c.fill();
        break;
      case 67:  // Taucherbrille mit Schnorchel
        c.strokeStyle = '#ff8a3b'; c.lineWidth = size * 0.1; c.lineCap = 'round'; c.beginPath(); c.moveTo(size * 0.24, size * 0.26); c.quadraticCurveTo(size * 0.54, size * 0.3, size * 0.52, -h * 0.5); c.lineTo(size * 0.52, -h * 1.45); c.stroke(); c.strokeStyle = '#ffffff'; c.beginPath(); c.moveTo(size * 0.52, -h * 1.3); c.lineTo(size * 0.52, -h * 1.45); c.stroke(); c.lineCap = 'butt';
        c.fillStyle = '#1d5a8a'; c.strokeStyle = '#000'; c.lineWidth = Math.max(1.5, size / 16); c.beginPath(); c.moveTo(-size * 0.36, -size * 0.26); c.lineTo(size * 0.36, -size * 0.26); c.lineTo(size * 0.36, size * 0.06); c.lineTo(size * 0.08, size * 0.1); c.lineTo(0, 0); c.lineTo(-size * 0.08, size * 0.1); c.lineTo(-size * 0.36, size * 0.06); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#bff0ff'; c.fillRect(-size * 0.3, -size * 0.2, size * 0.24, size * 0.2); c.fillRect(size * 0.06, -size * 0.2, size * 0.24, size * 0.2); c.fillStyle = '#000'; c.fillRect(-size * 0.21, -size * 0.15, size * 0.08, size * 0.13); c.fillRect(size * 0.13, -size * 0.15, size * 0.08, size * 0.13);
        c.beginPath(); c.arc(0, size * 0.18, size * 0.13, 0.1 * Math.PI, 0.9 * Math.PI); c.stroke();
        break;
      case 68:  // Glühbirne auf dem Kopf, nachdenkliche Augen
        c.save(); c.translate(0, -h * 1.42); c.shadowColor = '#ffe066'; c.shadowBlur = size * 0.35; c.fillStyle = '#ffe066'; c.beginPath(); c.arc(0, -size * 0.06, size * 0.17, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0; c.stroke(); c.fillStyle = '#9aa0b8'; c.fillRect(-size * 0.08, size * 0.08, size * 0.16, size * 0.12); c.strokeRect(-size * 0.08, size * 0.08, size * 0.16, size * 0.12); c.strokeStyle = '#b87a00'; c.lineWidth = Math.max(1, size * 0.025); c.beginPath(); c.moveTo(-size * 0.05, size * 0.06); c.lineTo(-size * 0.03, -size * 0.06); c.lineTo(size * 0.03, -size * 0.06); c.lineTo(size * 0.05, size * 0.06); c.stroke(); c.restore();
        c.fillStyle = '#000'; c.fillRect(-size * 0.26, -size * 0.13, size * 0.17, size * 0.15); c.fillRect(size * 0.09, -size * 0.13, size * 0.17, size * 0.15); c.fillStyle = '#ffffff'; c.fillRect(-size * 0.17, -size * 0.13, size * 0.07, size * 0.07); c.fillRect(size * 0.18, -size * 0.13, size * 0.07, size * 0.07); c.fillStyle = '#000'; c.fillRect(-size * 0.27, -size * 0.23, size * 0.19, size * 0.045); c.fillRect(size * 0.08, -size * 0.27, size * 0.19, size * 0.045); c.fillRect(size * 0.0, size * 0.15, size * 0.15, size * 0.06);
        break;
      default:  // 23: Hörnchen
        c.fillStyle = '#ff4f4f';
        [-1, 1].forEach((s) => { c.beginPath(); c.moveTo(s * h * 0.9, -h); c.quadraticCurveTo(s * h * 1.05, -h * 1.5, s * h * 0.55, -h * 1.7); c.quadraticCurveTo(s * h * 0.7, -h * 1.3, s * h * 0.35, -h); c.closePath(); c.fill(); c.stroke(); });
        c.fillStyle = '#000';
        [-1, 1].forEach((s) => { c.beginPath(); c.moveTo(s * size * 0.28, -size * 0.18); c.lineTo(s * size * 0.08, -size * 0.06); c.lineTo(s * size * 0.12, size * 0.04); c.lineTo(s * size * 0.26, size * 0.02); c.closePath(); c.fill(); });
        c.beginPath(); c.moveTo(-size * 0.2, size * 0.12); c.lineTo(size * 0.2, size * 0.12); c.lineTo(size * 0.08, size * 0.24); c.lineTo(0, size * 0.17); c.lineTo(-size * 0.08, size * 0.24); c.closePath(); c.fill();
    }
  }

  root.NeonCollect = { ACHIEVEMENTS, SHOP, PAY, spook, TASKS, tasksOf, TRAILS, BOOMS, REWARDS, TRAIL_LEN, TALL, trail, boomIcon, face };
})(this);
