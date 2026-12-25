# Projekt-Kontext

- Der Besitzer betreibt **Toki**, eine eigene Browser-Spieleseite (ähnlich wie Poki):
  https://toki-ashy.vercel.app (gehostet auf Vercel). Es gibt dort einen Dev-Account
  für das Hochladen/Verwalten von Spielen. Zugangsdaten nie im Chat oder im Repo ablegen.
- Dieses Repo enthält **Neon Hop**, einen eigenen Rhythmus-Runner (Genre wie
  „Geometry Dash“), der auf Toki veröffentlicht werden soll. Name, Grafik, Musik und
  Level sind eigenständig – keine Inhalte, Namen oder Grafiken aus Geometry Dash
  übernehmen.
- Sprache: Der Besitzer schreibt Deutsch (Schweiz); UI-Texte und Kommentare auf Deutsch.

# Technik

- Reines HTML/CSS/JS ohne Abhängigkeiten oder Build-Schritt; `index.html` lädt `js/*.js`.
- `js/engine.js` ist reine Logik (auch in Node nutzbar); Einheiten in Kacheln, fester
  Zeitschritt `C.DT = 1/240`.
- Nach jeder Änderung an Physik oder Leveln: `node tools/verify-levels.js`
  (muss für alle Level „OK“ und alle Münzen erreichbar melden).
- Nach Änderungen an Leveln auch `node tools/audit-levels.js [von-bis]` (ergibt das Level Sinn: Härte passt zur Stufe, kein
  Leerlauf, keine Blindfallen, Kopien oder doppelten Lieder). `tighten()` in `js/levels.js` kürzt leere Strecken in allen
  eingebauten Leveln automatisch; Positionen im Spiel stimmen darum nicht mit den Baustein-Längen überein. Bausteine in
  `js/kit.js`, die Infinity benutzt, nie ändern, sondern eine neue Variante anlegen (z. B. `teleSafe` statt `tele`).
- Schwerkraft am Portal: aus Kugel/Schaukel/Spinne (`OWN_GRAVITY`) in Würfel/Roboter wird `gs` immer 1
  und man fällt mit `C.PORTAL_DROP` (nicht bei zwei Figuren). Nach Änderungen an Physik, Leveln oder
  Mustern auch `node tools/verify-portals.js` (niemand verdreht, keine Sackgasse) und
  `node tools/verify-flights.js` (kein Flug, durch den man ohne Steuern kommt; `rim()` in world5/67).
- Mehrspieler: eigener WebSocket-Server in `server/` (Node.js + `ws`, Räume, Weiterleitung,
  Tests mit `npm test`), Verbindung im Spiel in `js/multiplayer.js`, Lobby und Rennen in
  `js/game.js` (Abschnitt „Mehrspieler“). Server-Adresse in `js/config.js`. Hosting über
  Render (`render.yaml`) oder `server/Dockerfile`; Vercel kann keine WebSockets.
  Nachrichten von Mitspielern sind nicht vertrauenswürdig: immer prüfen und nur per
  `textContent` anzeigen. Raumcode an Toki über `window.toki.room(code)`.
- Toki: Spiel wird über `toki.json` (Repo-Wurzel) beschrieben; Toki-Skript v6 im `<head>`
  (`toki.score`, `toki.room`, `toki.onHost`, `toki.onName`). Gleicher Aufbau wie im Repo
  `DasLeon08/Scam_with_your_bros`, das ebenfalls einen eigenen Render-Server nutzt.
- Editor/Online-Level: `js/editor.js` (Entwürfe in localStorage `neonhop.editor.v1`), `js/community.js`,
  Server `server/levels.js` + `server/store.js` (Postgres über `DATABASE_URL`, sonst Arbeitsspeicher).
  Veröffentlichen nur mit Replay, das `Engine.runReplay` ins Ziel bringt – darum muss `js/engine.js`
  deterministisch bleiben (kein `Math.random`, keine Trigonometrie, fester Zeitschritt).
- Spielmodi (`E.MODES`): cube, ship, ball, ufo, wave, robot, spider, swing. Modus-Portale
  (`E.MODE_PORTALS`) wirken über die ganze Höhe. Neue Level nur hinten an `ORDER` in
  `js/levels.js` anhängen (Farb-Trigger und Entwürfe benutzen Level-Nummern; Server-Grenze
  `THEMES` in `server/levels.js`). Effekte in eingebauten Leveln über `fx()`-Marken oder `autoFx`.
- Fortschrittsbalken immer über `barColor(def.colors)` färben (Level-Farben sind oft zu blass für den hellen Balken).
- Designs: `FACE_COUNT`, `PLAYER_COLORS`, `UNLOCKS` in `js/game.js`; Gesicht wird über
  `cubeOn()` gezeichnet und im Mehrspieler als `icon` mitgeschickt (geprüft).
- Optik: Trigger `shock/chroma/glitch/blur/camera/area/bg/particles` (nur Renderer), Grundstimmung
  `def.look`, Effekt-Drehbuch im Takt `autoFx2` in `js/levels.js`. Fortschritt zurücksetzen nur über
  einen neuen Schlüssel `SAVE_KEY` (`neonhop.save.vN`) in `js/game.js`, nie über Felder im alten
  Stand (alte Versionen schreiben sie ohne das Feld zurück, Toki synchronisiert das).
- Neue Fortschritts-Felder gehören in `neonhop.stats.v1` (`stats` in `js/game.js`), nicht in den
  Spielstand v2: alte Versionen schreiben unbekannte Felder sonst weg. Erfolge, Spuren und
  Todes-Effekte: `js/collect.js` (Bedingungen bestehender Belohnungen nie ändern, sonst verlieren
  Spieler etwas). Tagesaufgaben: `TASKS` dort, Zähler über `bump`/`peak` in `js/game.js`. Landschaften und Bosse (nur Zeichnung): `js/scenery.js`.
- Bewegte Objekte (`MOVERS` in `js/engine.js`: M/L Lifte, Y/y Sägen): Lage = `rise(o, s.x)`, nur aus dem Abstand
  zur linken Kante des Stücks (`o.ax`), nie aus der Zeit. Trefferfläche immer über `boxAt(o, s.x)`, mitfahren über
  `s.ride`. Neue Tagesaufgaben brauchen `from: 'JJJJ-MM-TT'` (sonst wechseln die Aufgaben mitten am Tag).
- Welt 3/4 in `js/world34.js`, Welt 5 in `js/world5.js`, Welt 6/7 in `js/world67.js`, Welt 8 in `js/world8.js`, Welt 9 in `js/world9.js`, Welt 10 in `js/world10.js`, Welt 11 siehe unten. Wind = `s.wind` (Objekte A/V), Wechsel-Blöcke =
  `s.sw` (a/e, umgeschaltet mit w/q). Muster mit Wechsel-Blöcken müssen in jedem Schaltzustand
  aufgehen (sonst Sackgasse): `switchWalls`/`switchBridge` benutzen. Reine
  Wechsel-Folgen (`ae`, `aea`) gehen ohne Tippen auf, darum gleiche Farben hintereinander (`aae`). Neue Level: `THEMES` in
  `server/levels.js`, `FX.color.theme` in `js/engine.js` und `WORLDS` in `js/game.js` mitziehen. Doppel-Portal = `s.twin` (zweiter Körper im selben `step`), Sprint-Ring =
  `s.dash`. Nach Änderungen an der Physik: `node tools/compare-engine.js <alte engine.js>`.
- Spielstand: immer über `writeSave()`/`writeStats()` bzw. `saveNow()` (Editor) schreiben. Die führen mit dem Stand
  aus anderen Tabs zusammen (`store`, `mergeSave`, `mergeStats`, `mergeDrafts`); neue Felder dort mit aufnehmen.
  Wer einen laufenden Versuch abbricht, ruft vorher `bankRun()` (Bestwert und Meter zählen dann trotzdem).
- Mehrspieler-Ergebnisse: Zeit läuft ab `beginRace` (nicht ab „LOS“), Siege nur über `countWin()`, Gast schickt sein
  Ergebnis über `sendFin()` (wiederholt bis zur Bestätigung). Online-Level werden mit `replaces` ersetzt, nie gelöscht
  und neu angelegt.
- Behobene Fehler bleiben als Test (`stand.js` = Fortschritt bleibt erhalten): `tools/browser/tests/fehler.js` (allein) und `fehlermp.js` (Mehrspieler); neue
  dort ergänzen. Zeitangaben für Läufe und Tageswechsel im Spiel immer über `nowMs()`/`utcDay()` (Serveruhr).
  Fenster vor einem Rennen/Menü über `leaveScreens()` schliessen. Server: Begrenzungen pro Spieler-Schlüssel
  eng, pro Adresse weit (`limiter` in `server/levels.js`).
- Browser-Tests: `node tools/browser/run.js [gruppe …]` (Spiel, echter Server, Toki-Nachbau), vor jedem
  Push laufen lassen. Jeder Push geht sofort live; Render startet nur bei Server-Dateien neu
  (`buildFilter` in `render.yaml`; neue vom Server benutzte `js/`-Dateien dort eintragen).
- Wasser (`h` beginnt, Höhe des Zeichens = Wasserstand; `i` endet) = `s.wl`/`s.wet`, Luftblase (`O`) = `s.bub`. Gilt für die ganze
  Spalte, darum muss jeder Baustein sein Wasser wieder ablassen (`i`), sonst schwimmt das nächste Muster. Fläche: `waters()` in `js/game.js`.
- Boss-Rush: Generator `js/rush.js` (nur im Browser, keine Rangliste), läuft als `game.infinite.mode === 'rush'`; nach
  Änderungen `node tools/verify-rush.js`. Bosse: Zeichnung und Namen in `js/scenery.js` (`BOSS_NAMES`, `BOSS_COLORS`,
  `shot`), Anzahl in `FX.boss.kind` (`js/engine.js`), Hinweis im Editor.
- Geist, Laden, Boss-Rush-Bestwert: eigene Schlüssel `neonhop.ghosts.v1` und `neonhop.extra.v1` (`extra`), weil ältere
  Versionen unbekannte Felder in anderen Schlüsseln löschen. Guthaben wird nie gespeichert, sondern in `wallet()` aus
  Einnahmen minus Käufen gerechnet: Preise in `CO.SHOP` nie erhöhen, Einnahmen nie senken.
- Alle laufen gleich schnell: „Zeit“ ist kein Rekord. Es zählen Weite, Tipper oder besiegte Bosse.
- Spielhalle: `js/hall.js` (`NeonHall.add({id, name, text, paint, badge, open})`). Modi mit eigenen Regeln laufen über
  `game.mod` (Haken in `js/game.js`: `wait`, `input`, `step`, `world`, `hud`, `die`, `label` …) und `NeonHop.startCustom(def, { mod })`.
  Eigene Level der Modi haben `id: 'draft:…'`, damit sie nicht im Spielstand landen. Neue Speicherfelder kommen in
  `neonhop.more.v1` (`MORE` in `js/game.js`: `clean` + `merge`); unbekannte Felder bleiben dort erhalten.
- Vorspielen: `js/watch.js`, Läufe in `js/solutions.js` (erst bei Bedarf geladen). Nach Änderungen an Karten oder Physik
  `node tools/make-solutions.js` (rechnet nur veraltete neu; ein Lauf gilt nur, wenn der Fingerabdruck der Karte passt).
  Zeitlupe = `game.rate`, wirkt nur über `rateNow()`; was nicht zählen darf, prüft `scoring()`.
- Herausforderungen: `js/regeln.js` (`RULES`), Sterne als Bitmuster in `more.stars` (Bits nie umnummerieren). Regeln ändern nur Bild und Tempo
  (`mod.mirror/flip/dark/fade/rate`), nie die Physik. `mod.noLevel` = zählt nicht für den Level-Fortschritt (`forLevel()`).
- Zu zweit an einem Gerät: `js/duo.js`, eigene Rechnung über `game.mod.simulate` (nicht `simulate()`), Tasten über `mod.key`, Finger über
  `mod.pointer`. Strecke = Infinity Version 2 (keine Wechsel-Blöcke). Browser-Tests, die von selbst spielen sollen: `tools/browser/bot.js`.
- Feste im Jahr: `js/feste.js` (Daten in `FESTE`, Stand `more.feste`), Karten in `tools/feste-karten.js` → `node tools/make-feste.js` schreibt
  `js/feste-karten.js` (nie von Hand ändern). `def.loot` = Sammelsache statt Münze, Kulissen `bg` 15–20 und Böden 11–14 in `js/feste-bild.js`. Fest-Level
  stehen nicht in `LEVELS`; Prüfskripte nehmen sie hinter den Welten mit. Neue Lieder dort auch nur gemeinfrei oder selbst geschrieben.
- Begleiter: `js/begleiter.js` (`PETS`: Bedingungen nie verschärfen), Meter in `more.pets`, Wahl in `more.pet`. Nur Zeichnung; Anschluss über `PET` in
  `js/game.js` (`on`, `frame`, `world`, `flush` in `bankRun`). Beim Laden wird `NeonPets.menu()` aus `buildMenu` aufgerufen.
- Musikbox: `js/musikbox.js`; Menü-Musik über `A.setMenuSong`/`isMenuSong` (Wahl in `more.song`), Bilddaten aus `A.spectrum()`. Neue Lieder erscheinen
  von selbst (Level, `NeonFesteKarten`).
- Zufalls-Tour: `js/tour.js`; Abschnitte = Stück eines Levels zwischen zwei ruhigen Stellen des Laufs aus `js/solutions.js` (`calm`, `section`), Anfangszustand als
  Kopie. `more.tour.gold` zählt zum Guthaben (nie senken).
- Einstellungen: `js/optionen.js`, Werte in `more.opt` (Grenzen in `MORE.opt`). Neue Effekte beachten `save.fxReduced` und `more.opt.calm` (kein Blitzen/Wackeln);
  alles, was tötet, bekommt bei `more.opt.contrast` `DANGER` bzw. `dangerRing(o)`.
- Tipps beim Festhängen: `js/tipps.js` (Anschluss `TIP` in `js/game.js`: `step`, `start`, `death`, `world`), vergleicht mit `NeonWatch.wayOf`. Nur in normalen Level-Läufen.
- Boss-Duell: `js/konter.js`, oberer Teil = Regeln ohne Browser (Angriffe als Zeichenkette, ein Zeichen = ein Achtel, Zeichen steht bei der Ankunft), unterer Teil = Bild. Nach Änderungen `node tools/verify-konter.js`. Siege als Bitmuster in `more.konter` (Reihenfolge der Bosse nie ändern).
- Selbst gemalte Gesichter: `js/malen.js`, Stand in `more.mal` (je Platz gewinnt das höhere `t`), gezeichnet von `pixelCube` in `js/game.js`. Die eigene Figur immer mit `myFace()` bzw. `N.face` zeichnen (Zahl oder 144 Zeichen), `save.icon` nur zum Speichern und Verschicken: Bilder gehen nie an andere Spieler.
- Spielerpass: `js/pass.js`. Titel (`TITLES`) nur an Zahlen knüpfen, die nie sinken; Bedingungen nie verschärfen. Meter pro Tag zählt `walk()`/`bankWalk()` in `js/game.js` (`more.tage`), Wahl in `more.pass`.
- Wochen-Pokal: `js/pokal.js`. Ergebnisse kommen über die Meldestelle `report(art, daten)`/`N.onResult` in `js/game.js`; neue Modi melden ihr Ergebnis dort. Stationen entstehen aus der Wochennummer: `STATIONS`, `ANIMALS` und die Auswahl nie ändern (Neues nur ab einer bestimmten Woche). `more.pokal` zählt zum Guthaben (nie senken).
- Werkstatt: `js/werkstatt.js` (Level würfeln aus `NeonInfinite.PATTERNS`, danach `node tools/verify-wuerfel.js`; eigene Melodie). Melodie = `tune` im Entwurf, 32 Zeichen `.0-9`, immer über `Engine.cleanTune` prüfen (Editor, Online-Level, Server) und über `A.withTune` spielen. Auf dem Server steht sie im JSON-Feld `data`.
- Endlos-Turm: `js/turm.js`, oberer Teil = Regeln ohne Browser (`PARTS` = Etappen, `TIERS` = Stufen alle 60 m), unterer Teil malt das ganze Bild selbst (`mod.world`, eigene Kamera). Nach Änderungen `node tools/verify-turm.js`.
- Freunde fordern: `js/fordern.js`, Code `NH1-…` (bei Änderungen am Aufbau neue Kennung `NH2-`, alte weiter lesen). Codes sind fremder Text: `decode` prüft alles und spielt den Lauf nach. Der fremde Geist läuft über `game.friend` → `ghostRun()`; `goMenu()` setzt ihn zurück.
- Kopfnüsse: Karten in `js/kopfnuss-karten.js` sind erzeugt (`node tools/make-kopfnuss.js`), nie von Hand ändern; der Stand hängt an der Kennung der Karte, darum neue nur hinten anfügen. Nach Änderungen an der Physik `node tools/make-kopfnuss.js --check`. Tages-Kopfnuss: Vorrat `js/kopfnuss-tage.js` (`--tage`, 26 Wochen, beginnt montags), Reihenfolge und Länge nie ändern (sonst wechselt die Karte mitten am Tag), neuen Vorrat ab einem Datum umschalten. Stand `more.nusstag` (`d` = gelöste Tage, daraus wird die Serie gerechnet).
- Sprache: Texte im Code immer deutsch schreiben; `js/sprache.js` übersetzt am Ausgang (Seite und Zeichenfläche), Wörterbuch `js/englisch.js` (`deutsch ⇒ englisch`, `#` = Zahl, `„~“` = Name, `{}` = beliebig). Nach neuen Texten: `NEONHOP_TEXTE=datei node tools/browser/run.js [gruppe]`, dann `node tools/sprache-pruefen.js datei` (zeigt, was fehlt) und `node tools/sprache-pruefen.js`. Fremder Text (Namen, Online-Level) bekommt `translate="no"`. Wer Text auf der Zeichenfläche selbst umbricht, übersetzt zuerst den ganzen Satz (`NeonSprache.T`, `known`). Browser-Tests laufen auf `de-CH`.
- Sammelalbum: `js/album.js` (`CARDS`, Kennungen nie ändern; ob man eine Karte hat, wird aus dem Fortschritt berechnet). Achtung bei `more.*`: `school`, `album`, `pets` sind Tabellen (`{ kennung: 1 }`), keine Listen.
- CSS: `font: 700 14px/1 inherit` ist ungültig und wird verworfen; `font-weight`, `font-size`, `line-height` und `font-family: inherit` einzeln schreiben.
- Münzregen: `js/regen.js` (eigene Rechnung über `mod.simulate`, Münzen über `mod.coin` gezeichnet), Muster `PARTS`; danach `node tools/verify-regen.js`.
- Welt 11 „Konzertsaal“: `js/world11.js` ist erzeugt aus `tools/partituren.js` (`node tools/make-klang.js`, dann `make-solutions.js`), nie von
  Hand ändern. Nur gemeinfreie Melodien. Musikstil `klang` in `js/audio.js` hängt über `A.sync(state.time)` an der Spielzeit; Wertung in
  `js/takt.js` (`game.takt`, bester Wert in `more.takt`). `def.takt` = Lauf genau auf den Tönen; `tighten`/`autoFx2` gelten dort nicht.
- Welt 12 „Weltall“ in `js/world12.js`: Schwerelos-Zone (`0`/`9`, ganze Spalte) = `s.zg` (Richtung, nur Würfel), Stern (`s`) = `s.star` (Extra-Sprung in der Luft;
  gilt nicht, wenn ein Ring oder der Boden im Klick-Puffer liegt, `landsSoon`), Schlüssel/Tor (`k`/`G`) = `s.key` und `o.need` (Tor gehört zum letzten Schlüssel davor,
  ohne Schlüssel offen). `solid(type, s, o)` braucht für Tore das Objekt. Bausteine `drift` (Hindernisse entstehen aus `taps`), `starGap`, `starTower`, `lock`.
- Schule: `js/school.js`. Nach Änderungen an Lektionen oder Physik `node tools/verify-school.js` (`--write` = Tipps neu ausrechnen).
- Infinity-Generator hat Versionen: bestehende Muster/Stufen nie ändern, neue `VERSION` anlegen.
- Infinity: Bausteine in `js/kit.js`, Generator `js/infinite.js` (eigener Zufall aus dem Seed,
  deterministisch), `Engine.extendLevel`; Rangliste `server/infinity.js`. Nach Änderungen an
  Mustern: `node tools/verify-infinite.js`. Toki-Score = bester Infinity-Lauf.
