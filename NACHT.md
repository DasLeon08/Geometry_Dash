# Nachtschicht

Branch `nacht/neon-hop-content`, gestartet am 24.12.2026 vom Live-Stand 8.0 (`d6d8ad5`).
Auf diesem Branch wird nichts live gestellt: Toki und Render hängen am Branch
`claude/compassionate-davinci-odqgxy`. Zum Veröffentlichen diesen Branch dorthin mergen und pushen.

## Ideenliste

Sortiert nach Nutzen für die Spieler. Offen = noch nicht gebaut.

1. ✅ Schule
2. ✅ Vorspielen und Zeitlupe
3. ✅ Welt 11 im Takt
4. ✅ Herausforderungen
5. ✅ Zu zweit an einem Gerät
6. ✅ Begleiter
7. ✅ Level finden
8. ✅ Feste im Jahr
9. ✅ Musikbox
10. ✅ Zufalls-Tour
11. ✅ Münzregen
12. ✅ Spielerpass
13. ✅ Editor: eigene Melodie
14. ✅ Welt 12 „Weltall“
15. ✅ Tipps nach mehreren Toden
16. ✅ Bedienung
17. ✅ Wochen-Pokal
18. ✅ Englische Oberfläche
19. **Wochen-Rangliste für Münzregen und Zufalls-Tour**, damit man sich auch dort mit anderen misst.
20. **Tägliche Überraschung:** ein kleines Geschenk pro Tag (Drehrad mit Münzen, Designs, Begleiter-Metern), ohne Zeitdruck und ohne Käufe.
21. ✅ Boss-Kämpfe zum Zurückschlagen
22. ✅ Eigene Würfel malen
23. ✅ Geister-Rennen gegen Freunde
24. ✅ Rätsel-Parcours
25. ✅ Endlos-Turm
26. **Wetter in den Welten:** Regen, Schnee, Sturm und Sternschnuppen wechseln beim Spielen, nur Optik.
27. ✅ Sammelalbum
28. **Schatten-Lauf:** Eine zweite Figur wiederholt den eigenen Lauf mit drei Sekunden Abstand; wer sich selbst trifft, verliert. Beim Stopp nur angefangen und wieder herausgenommen. Erkenntnis: Weil alle gleich schnell laufen, holt ein Schatten einen nie ein. Es braucht einen Saal, in dem man an den Wänden umkehrt und sich so selbst begegnet.
29. **Fotomodus:** Pause, Kamera frei verschieben, Bild mit Rahmen speichern.
30. ✅ Tages-Kopfnuss

## Erledigt

- **Schule** (Menü → Spielhalle): 15 Lektionen. Beim ersten Hindernis hält das Spiel an, zeigt den Weg und wartet auf den richtigen Tipp. Wer zweimal an derselben Stelle scheitert, bekommt wieder Hilfe. Belohnung: Doktorhut.
- **Vorspielen und Zeitlupe:** Pause → „Vorspielen“ zeigt für jedes der 125 Level einen Lauf ins Ziel mit eingezeichnetem Weg; „Ab hier üben“ übernimmt an derselben Stelle. Im Übungsmodus „Weg zeigen“ und Tempo 100/75/50 % (Taste T). Zählt nirgends.
- **Welt 11 „Konzertsaal“** (Level 126–138): Jeder Tipp ist ein Ton. 13 berühmte, gemeinfreie Melodien von „Bruder Jakob“ bis Bachs Toccata, eigene Musik-Begleitung, Klavierboden mit leuchtenden Tasten, Takt-Wertung mit Medaillen, Boss Maestro, 4 Erfolge mit Belohnungen. Musik und Spiel laufen auf etwa 5 ms genau gleich.
- **Herausforderungen** (Spielhalle): jedes geschaffte Level nochmals mit Spiegel, Kopfüber, Taschenlampe, Turbo oder Gedächtnis. 690 Sterne zum Sammeln, jeder ist eine Münze im Laden wert; nach jedem Sieg wird die nächste Regel angeboten.
- **Zu zweit an einem Gerät** (Spielhalle): zwei Figuren auf derselben endlosen Strecke. Handy: linke und rechte Hälfte, Tastatur: W/Leertaste gegen Pfeile/Enter. Duell (je drei Herzen) oder Team (fünf gemeinsame Herzen); wer stirbt, steigt beim anderen wieder ein. Zwei Erfolge, Gesicht „Doppelgänger“.
- **Feste im Jahr**: sechs Fest-Level (Advent, Silvester, Fasnacht, Ostern, 1. August, Halloween), jedes mit eigener Kulisse, eigenem Lied, 34–38 Sammelsachen und einem Gesicht als Geschenk. Festkalender in der Spielhalle, geschmücktes Menü während des Fests. Silvester zählt die Sekunden bis Mitternacht herunter. Zum Ausprobieren ausserhalb der Zeit: `?fest=halloween` an die Adresse hängen (speichert nichts).
- **Begleiter**: zwölf kleine Figuren (eine pro Welt, dazu ein Gespenst für Infinity) fliegen hinter dem Würfel her und reagieren auf Münzen, Bosse und Stürze. Sie wachsen mit den gemeinsam gelaufenen Metern (Halstuch, Krone). Eigenes Fenster mit Streicheln, Knopf unten im Menü. Nebenbei behoben: Speicherten zwei Tabs in derselben Millisekunde, konnte Fortschritt des einen verloren gehen.
- **Level-Übersicht**: Tipp auf „1–3 von 138“ im Menü. Alle Level auf einen Blick mit Fortschritt, Filter (offen, fast geschafft, Münzen fehlen, Stufen), Suche auch nach Inhalt („Welle“, „Boss“) und „Weiter“ mit dem passenden nächsten Level. Das Menü öffnet jetzt beim zuletzt angefangenen Level.
- **Musikbox** (Spielhalle): alle schon gehörten Lieder (147 insgesamt) anhören, mit drei Bildern zur Musik (Disco mit tanzenden Begleitern, Kreis, Welle), Zufall, Wiederholen und Tempo. Jedes Lied lässt sich als Menü-Musik wählen.
- **Zufalls-Tour** (Spielhalle): kurze Abschnitte aus allen Leveln, nach jedem wählt man eine von drei Karten mit Ziel und Belohnung (Herz, Schutzengel, Sanduhr, Abkürzung, Karte, Schatz). Drei Herzen, jede fünfte Runde ein Boss. Schätze geben Münzen für den Laden.
- **Einstellungen** (Menü unten rechts und in der Pause): Musik und Effekte getrennt regeln, eigene Sprung-Taste, starker Kontrast, kein Blitzen und Wackeln, Vibration, Ausgleich für Funk-Kopfhörer. Der alte Knopf „Effekte: voll“ ist jetzt dort drin.
- **Welt 12 „Weltall“** (Level 139–151) mit drei neuen Spielteilen: Schwerelos-Zonen (man treibt schräg, prallt ab, Tippen kehrt um), Sterne (Extra-Sprung in der Luft, wann man will) und Schlüssel mit Toren. Boss Mondkaiser, Weltall-Kulisse, eigener Musikstil, Infinity Version 6, neue Muster im Boss-Rush, zwei Schul-Lektionen, neue Teile und Bausteine im Editor.
- **Tipps beim Festhängen:** Nach vier Stürzen an derselben Stelle sagt das Spiel, was zu ändern ist („etwas später“, „halte länger“, „hier fehlt ein Tipp“). Es vergleicht dafür den eigenen Tipp mit dem geprüften Lauf. Nach acht Stürzen zeigt ein Ring die Stelle. Abschaltbar in den Einstellungen.
- **Münzregen** (Spielhalle): 60 Sekunden so viele Münzen wie möglich. Hohe Münzen zählen mehr, wer dranbleibt, vervielfacht bis ×5, alle 15 Sekunden ist Goldrausch. Ein Sturz kostet nur drei Sekunden. Medaillen ab 300, 600 und 1000 Punkten.
- **Boss-Duell** (Spielhalle): goldene Kugeln mit einem Sprung zum Boss zurückschlagen, dunklen ausweichen. Genau in der Mitte getroffen zählt doppelt; sonst spielen spätere Bosse den Ball zurück, jedes Mal schneller. Zwölf Bosse mit eigener Kampfart (Strahlen, Schlangenlinien, unsichtbare Kugeln, gedrehte Schwerkraft …), drei Herzen, Stern für Siege ohne Kratzer. Drei Erfolge, Gesicht „Fechtmaske“.
- **3. Runde Fehler, Leistung, Handy:** Alle Fenster im Menü laufen im Test mit 60 statt 35 Bildern pro Sekunde (das bewegte Menübild dahinter steht jetzt still). Knopf im Boss-Duell auf kleinen Handys repariert. Rund 4700 zufällige Aktionen (Computer, Handy, kaputter, gesperrter und voller Speicher) ohne Fehler.
- **Selber malen** (Designs → Stift): eigenes Gesicht auf 12 × 12 Feldern mit Stift, Füllen, Spiegeln, Zurück und acht Vorlagen, sechs Plätze. Der Würfel trägt es überall im Spiel. Erfolg „Farbkasten“ mit eigener Farbe.
- **Escape schliesst jedes Fenster im Menü** (vorher ging das nirgends).
- **Spielerpass** (Spielhalle): Karte mit Figur, Begleiter, Titel, sechs Zahlen und Fortschritt je Welt, als Bild zum Speichern oder Teilen. 19 Titel und zwölf Hintergründe zum Freispielen, dazu die gelaufenen Meter der letzten 14 Tage. Das Bild entsteht auf dem Gerät, es wird nichts verschickt.
- **Wochen-Pokal** (Spielhalle, erste Kachel): jede Woche fünf Stationen quer durch alle Modi, je bis zu drei Stempel. Ab 5, 9 und 13 Stempeln gehört der Pokal der Woche in Bronze, Silber oder Gold für immer ins Regal und bringt 3, 6 oder 10 Münzen Guthaben. Alle Spieler haben dieselben Stationen; es zählt jede Runde, egal von wo gestartet. Drei Erfolge, Gesicht „Siegerkranz“.
- **Werkstatt im Editor:** „Level würfeln“ baut aus geprüften Mustern ein fertiges Level (Härte, Länge und zwölf Figuren und Themen wählbar), das man danach frei umbaut. „Eigene Melodie“ (Einstellungen im Editor): 32 Achtel malen oder würfeln, die Begleitung kommt aus dem gewählten Lied. Veröffentlichte Level nehmen die Melodie mit.
- **Einfrieren behoben:** Auf langsamen Geräten konnte das Bild gleich nach dem Start für immer stehen bleiben (steckte schon in der Live-Version 8.0, sehr selten).
- **Endlos-Turm** (Spielhalle): von Wand zu Wand nach oben springen, unten steigt das Wasser. In der Luft darf man einmal umkehren, Münzen drücken das Wasser zurück. 15 Etappen mit Stacheln, Sägen, Sperren, Eis und Federn, sechs Gegenden vom alten Brunnen bis zur Sternwarte, drei Herzen, Medaillen ab 100, 250 und 450 Metern. Zwei Erfolge, Gesicht „Taucherbrille“.
- **4. Runde Fehler, Leistung, Handy:** In der Spielhalle sieht man jetzt alle Kacheln auf einen Blick (drei Spalten, auf dem Handy ohne Beschreibung). Malen, Musikbox und Begleiter laufen im Test mit 55 statt 37 Bildern pro Sekunde. Rund 11 400 zufällige Aktionen, davon die Hälfte gezielt in den neuen Teilen, ohne Fund. Ladezeit gegenüber der Live-Version: etwa 0,3 s mehr auf einem stark gebremsten Gerät.
- **Freunde fordern** (Spielhalle und Ziel-Fenster): den eigenen Lauf als kurzen Code verschicken. Der Freund fügt ihn ein und läuft gegen den Geist mit Name, Farbe und Gesicht. Mehr Münzen gewinnen, bei Gleichstand weniger Tipper. Geht ohne Server; Codes werden nachgespielt und lassen sich nicht fälschen. Erfolg „Freundschaftsspiel“.
- **Kopfnüsse** (Spielhalle): Denken statt Reaktion. Die ganze Strecke ist zu sehen, man setzt eine begrenzte Zahl Marken, an denen die Figur springt, und drückt Start. 36 Karten in vier Kapiteln; ein Programm hat über 10 000 Strecken gewürfelt und nur solche behalten, bei denen die kleinste Zahl Marken feststeht und jede Marke etwas Spielraum hat. Tipp-Knopf, Flugbahn des letzten Laufs, Stern für „ohne Tipp“. Zwei Erfolge, Gesicht „Geistesblitz“.
- **Englische Oberfläche:** Das ganze Spiel gibt es jetzt auch auf Englisch, samt Levelnamen, Schule, Erfolgen, Editor und Server-Meldungen (über 2200 Texte). Es richtet sich nach der Sprache des Browsers und lässt sich in den Einstellungen umschalten. Deutsche Spieler laden das Wörterbuch gar nicht erst. Spielernamen und Online-Level bleiben, wie sie sind.
- **Schriften und ein Titel repariert:** In den neuen Fenstern waren viele Knöpfe zu dünn und zu klein beschriftet. Der Titel „Schlaukopf“ im Spielerpass liess sich nicht freispielen.
- **Sammelalbum** (Spielhalle): 44 Karten mit kleinen Geschichten zu Welten, Bossen, Begleitern und Figuren, zweisprachig. Eine Karte bekommt man automatisch, sobald man das Gezeigte geschafft oder gefunden hat; bisheriger Fortschritt zählt. Erfolg „Geschichtensammler“ mit eigener Farbe.
- **Tages-Kopfnuss:** jeden Tag eine Kopfnuss, für alle dieselbe, montags leicht und am Wochenende schwer. Mit Serie, Erfolg „Denksportler“ und einem Text zum Teilen, der die Lösung nicht verrät. Der Vorrat reicht für 182 Tage und beginnt danach von vorne.

## Fragen an Leon

- Neue Spieler sehen statt des Untertitels einen gelben Knopf „Neu hier? Zur Schule“. Annahme: kein Zwang, man kann direkt losspielen. Soll die Schule beim allerersten Start von selbst aufgehen?
- Das Vorspiel ist ab dem ersten Versuch offen. Annahme: Es hilft mehr, als es Spannung nimmt. Soll es erst nach z.B. 10 Toden erscheinen? (Eine Zeile in js/game.js bei watchBtn.)
- Welt 11 benutzt bekannte Melodien (Beethoven, Mozart, Grieg, Brahms, Strauss, Vivaldi, Offenbach, Bach und Volkslieder). Alle sind gemeinfrei, Satz und Begleitung sind eigene. Annahme: Das passt zur Regel „Musik eigenständig“, die sich auf Geometry Dash bezieht. Falls nicht, lassen sich in `tools/partituren.js` andere Noten eintragen und mit einem Befehl neu bauen.
- Fest-Level sind nur während des Fests offen und bleiben danach für alle, die sie gespielt haben. Annahme: Das macht sie besonders. Sollen sie lieber immer offen sein? (Eine Zeile: `playable` in js/feste.js.)
- Advent geht bis 27. Dezember, Silvester vom 28. Dezember bis 6. Januar. Damit Silvester in diesem Jahr etwas bringt, müsste der Nacht-Branch vorher live gehen.
- **Selbst gemalte Gesichter im Mehrspieler zeigen?** Annahme: nein. Mitspieler sehen das normale Gesicht, weil sonst Fremde ungeprüft Bilder an andere (auch Kinder) schicken könnten. Für Räume, die man nur mit Code betritt, liesse sich das später einschalten.
- **Adresse auf dem Spielerpass:** Unten auf der Karte steht „neon-hop.playtoki.app“, damit Freunde das Spiel finden. Annahme: Das ist die richtige Adresse. Ändern in `js/pass.js` (eine Zeile).
- **Wochen-Pokal: Wochenwechsel am Montag um 0 Uhr UTC** (in der Schweiz 1 Uhr, im Sommer 2 Uhr). Annahme: passt so, weil die Tages-Strecke gleich rechnet. Verpasste Pokale kann man nicht nachholen.
- **Eigene Melodie braucht den neuen Server.** Der Render-Server startet beim Zusammenführen von selbst neu (Server-Dateien geändert). Bis dahin würden Online-Level ohne Melodie gespeichert. Annahme: in Ordnung, es geht nichts kaputt.
- **Direkter Link statt Code?** Das Spiel versteht auch die Adresse „…/#NH1-…“. Annahme: vorerst nur der Code in der Nachricht, weil ich nicht prüfen konnte, ob Toki diesen Teil der Adresse ins Spiel weitergibt.
- **Sprache nach dem Browser wählen?** Annahme: ja. Wer einen englischen Browser hat, sieht beim ersten Start Englisch, auch wenn er in der Schweiz wohnt. Umschalten in den Einstellungen; für alle fest Deutsch wäre eine Zeile in `js/sprache.js`.
- **Englische Bossnamen:** Ich habe sie frei übersetzt (Stachelbold = Spikester, Störbild = Glitchface, Sternschlund = Star Maw …). Annahme: passt so. Ändern in `js/englisch.js`.
- **Geschichten im Sammelalbum:** Ich habe mir eine kleine Hintergrundgeschichte ausgedacht (eine Stadt ohne Licht, ein Würfel, der weiterleuchtet). Annahme: passt zum Spiel. Texte ändern in `js/album.js`, die englischen in `js/englisch.js`.

## Probleme

- Im Konzertsaal haben fünf Töne nur 17–33 ms Spielraum nach hinten (Bergkönig 3, Frühling 2), weil die Figur dort schnell an einem Ring vorbeifällt. Zu früh tippen geht mit über 100 ms. Machbar geprüft, aber knapp.
- Die Commits `4e4c032` (Welt 12) und `a555ac1` (Tipps) sind einzeln nicht lauffähig, erst zusammen mit `05661aa` (Münzregen). Ich hatte die drei Features gleichzeitig in Arbeit und beim Aufteilen ein paar gemeinsame Zeilen falsch zugeordnet. Beim Zurücknehmen also alle drei zusammen nehmen; der Stand ab `05661aa` ist vollständig geprüft.
- Behoben: Mit dem Commit `63eb50f` (Selber malen) speicherten zwei gleichzeitig offene Tabs endlos abwechselnd. Es ging nichts verloren. Aufgefallen ist es erst beim nächsten Feature, weil ich nach dem Malen nur die betroffenen Test-Gruppen laufen liess. Seither läuft vor jedem Feature-Commit wieder der volle Browser-Lauf.
