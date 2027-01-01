# Detail-Spezifikation: Start, Titelbild, Anmeldung und Tafel des Wirts

Der Weg vom Laden bis zum ersten Zug: was man sieht, in welcher Reihenfolge, und wo es im Code steht. Die Steuerung aller Bildschirme steht in den [UI/UX-Richtlinien](./bierfest-games-ui-ux-guidelines.md), das Material der Menüs im [Dorfkolorit](./bierfest-games-dorfkolorit.md#4-material-woraus-dialoge-sind).

---

## 1. Laden und Titelbild

**Laden (`STATES.BOOT`, `js/core/App.js`):** eine Systemprüfung, wie sie jeder Rechner von 1988 gemacht hat, nur prüft diese hier ein Dorffest (`BEER: COLD`, `3 JUDGES: BRIBED`). Der Balken ist ein Krug, der voll wird. Ist kein Netz da, sagt sie es und bestellt auf Druck neu. Die letzte Zeile ist **der Keller** (`js/core/Cellar.js`, `sw.js`): Er füllt sich im Hintergrund, und steht dort `FULL`, braucht niemand mehr ein Netz. Danach wartet sie auf einen Tipper, denn erst der schaltet im Browser den Ton frei. Rechts unten geht es zum **Prüfamt** (`js/ui/CheckScreen.js`, auch mit `?check` hinter der Adresse): Es misst, ob das Gerät das Fest aushält, und schreibt einen Bericht zum Kopieren.

**Titelbild (`STATES.START_SCREEN`, `js/ui/TitleScreen.js`):**

```
+-----------------------------------------------------------+
|  BIERFEST GAMES 1988           [Eichhörnchen] ALBHÖRNCHEN |
|~~~~~~~~~~~~~~~~~~~~~~~~~ SCHAUM ~~~~~~~~~~~~~~~~~~~~~~~~~~|
|  o     B I E R F E S T   (weiß-blaue Rauten)        .     |
|     .     [Maß]   G A M E S   [Maß]            o          |
|              THE BEER TENT TOURNAMENT                     |
| Gäste ER [ PRESS SPACE / START TO SIGN UP ]  SIE Gäste    |
|  [GUIDE [G]] [TRAINING [T]] [MUSIC BOX [J]] [INTRO [I]]   |
|  (C) 1988 ALBHÖRNCHEN  ***  Laufschrift  ***  PROST!      |
+-----------------------------------------------------------+
```

> Man blickt in einen Maßkrug: Bier von Rand zu Rand, Schaum oben, aufsteigende Bläschen. Das Logo schunkelt im Takt des Titelwalzers, die Gäste links und rechts mit. Neben den Schildern stehen der Zeremonienmeister und die Maid aus der Eröffnung und prosten, zwinkern und trinken sich über die ganze Breite zu (`twosomeAt()`). Der Farbverlauf besteht aus sechs gerasterten 9-Bit-Farbbändern, bleibt also auf dem Niveau des Atari ST. Unter dem großen Schild hängen vier kleine: `GUIDE` schlägt das Festheft auf (`BookletReader.js`, die Kapelle spielt derweil weiter), dann Training, Musikbox und `INTRO`, das den Anstich noch einmal von vorne spielt. Mit Pfeiltasten oder Steuerkreuz wandert man von Schild zu Schild (`row` in `TitleScreen.js`). Im Bier schwimmen eine Fliege mit Schwimmreifen, eine Breze und fremde dritte Zähne, unten laufen die Durchsagen des Festplatzes. Rechts im Balken sitzt die Firma: **Albhörnchen**, ein rotes Eichhörnchen von der Schwäbischen Alb, das ab und zu an seiner Eichel knabbert. Größer sitzt es auf dem Startbild unter der Selbstprüfung. Zeichnung und Schriftzug: `js/ui/company.js`.
>
> **Zur Anmeldung** steht man im Festbüro: oben das Gästebuch, dahinter Frau Huber mit Stempel und einem Spruch zu jeder Figur (`js/ui/signUpDesk.js`, `js/shared/inn/clerk.js`), Namen schreibt man mit Bierdeckeln.

*   **Farbverlauf:** Das Bier wird von oben nach unten dunkler, in gerasterten Stufen aus der 9-Bit-Palette. Nichts ist durchsichtig.
*   **Musik:** der Titelwalzer (`data/music/title_waltz.json`), vom YM2149-Nachbau live gespielt. Er läuft von der Eröffnung herüber und beginnt neu, wenn man aus einem Menü zurückkommt.
*   **Weiter geht es** mit `Leertaste`, `Enter`, `START` am Gamepad oder einem Tipp irgendwo aufs Bild. Die kleinen Schilder haben eigene Tasten, und mit den Pfeiltasten kommt man von einem zum nächsten.
*   **Ist noch ein Deckel offen**, liegt er unter dem Logo, und das große Schild heißt `CARRY ON` (`js/core/SavedGame.js`).

---

## 2. Spieler-Registrierung & Lobby (Lobby Screen)

Gespielt wird reihum an einem Gerät, mit **1 bis 8 Spielern**. Jeder sucht sich erst eine Figur aus, dann den Sponsor.

```
+-----------------------------------------------------------+
|  WHO ARE YOU?                    PLAYER 3                 |
|  +--------------+  +----------------------------------+   |
|  | Die Figur in |  | Fotowand: 2 x 8 braune Fotos,    |   |
|  | groß, vor    |  | das gewählte in Farbe            |   |
|  | dem Ort, von |  |----------------------------------|   |
|  | dem ihre     |  | Geschichte                       |   |
|  | Geschichte   |  | HERE FOR: warum sie da ist       |   |
|  | erzählt      |  | Trick, Vorteil, Haken            |   |
|  +--------------+  +----------------------------------+   |
|  < TITLE            TAP A FIGURE, THEN PICK               |
+-----------------------------------------------------------+
```

Danach liegt oben das Gästebuch, darunter hängt die Tafel mit dem Sponsor (*Who pays?*). Auf breiten Schirmen stehen links und rechts die acht Plätze der Mannschaft.

> **Aktueller Ablauf:** erst die Figur, dann der Sponsor. 16 Figuren (8 Männer, 8 Frauen), jede nur einmal; daneben hängt in groß ihr Bild, darunter stehen ihre Geschichte und, unter einem Kreidestrich, ihr Trick. Der Spieler übernimmt den Namen der Figur und muss nichts tippen. Umbenannt wird nur bei Bedarf.

> **Die Fotowand:** 16 bunte Köpfe nebeneinander sind ein Wimmelbild, und sucht man darin, findet man nichts. Darum hängen dort 16 braune, stille Fotos mit hellem Rand in zwei geraden Reihen, alle Schultern auf einer Höhe. **Farbe, Goldrahmen und Bewegung hat nur eine: die, um die es gerade geht.** Vergebene Fotos sind umgedreht, auf der Rückseite steht mit Tinte `P3`. So sieht man auf einen Blick dreierlei: wer frei ist, wer weg ist, wo man steht.

### Interaktions- & Animationsablauf

1.  **Figurenwahl:**
    *   Die Spieler wählen nacheinander eine freie Figur. Ihr Name ist damit gesetzt.
    *   Optional: `RENAME` auf dem Sponsor-Bildschirm öffnet eine On-Screen-Tastatur im deutschen **QWERTZ**-Layout mit `Ä Ö Ü ß` (für Touch/Gamepad); die physikalische und die Handy-Tastatur funktionieren ebenso (max. 10 Zeichen).
2.  **Sponsor:**
    *   Acht Parodien (`data/sponsors.json`), jede mit eigener Flagge und eigenen Farben. Rahmen und Schrift nehmen beim Blättern die Farbe des Sponsors an.
3.  **Hymne:**
    *   Solange ein Sponsor gewählt ist, läuft sein Lied in Schleife, und zwar ab dem **Refrain**. Danach spielt das Lied der Anmeldung dort weiter, wo es aufgehört hat.
4.  **Spieler hinzufügen:**
    *   Nach Bestätigung des Sponsors wird der Spieler in die Liste eingetragen, und Spieler 2 ist an der Reihe. Der gesamte Prozess wird wiederholt, bis alle Spieler registriert sind und das Turnier über den Start-Button freigegeben wird.
5.  **Die Tafel des Wirts (`js/ui/ProgrammeScreen.js`):**
    *   Nach `START!` hängt der Wirt eine Schiefertafel auf: *What will it be?* Drei Schilder, darunter für jede Disziplin ein Platz. Was gespielt wird, liegt als **Bierdeckel** da, alles andere steht nur mit Kreide. So sieht man auf einen Blick, was kommt, und liest keine Liste.
    *   **Kurzes Fest** (vorausgewählt): Eine Fliege kommt herein und setzt sich zweimal hin, und wo sie sitzt, liegt ein Deckel. Dazu das Finale. `ASK HER AGAIN` lost neu aus. Was beim letzten Mal dran war, kommt nicht gleich wieder.
    *   **Ganzes Fest:** alles, was es gibt. **Eigene Auswahl:** Deckel antippen; das geht auch direkt vom Kurzen oder Ganzen Fest aus. Der Browser merkt sie sich.
    *   Darunter steht, wie lange es etwa dauert, gerechnet aus den Mitspielern und dem `takes` jeder Disziplin.
    *   Links oben steht für jeden Angemeldeten ein Krug auf dem Regal, in den Farben seines Sponsors.

---

## 3. Die Eingabe (`js/input/UnifiedInput.js`)

Tastatur, Maus, Finger und Gamepad kommen auf dieselben vier Knöpfe: `BUTTON_A`, `BUTTON_B`, `START` und `PAUSE`. Ein Bildschirm fragt nur `isPressed()` und `isJustPressed()` und sagt mit `setCanvasMode()`, was ein Tipp aufs Bild bedeutet:

| Modus | Ein Tipp ins Bild | Wofür |
| :--- | :--- | :--- |
| `'start'` | ist START | Menüs, Tabellen |
| `'split'` | links A, rechts B | die meisten Disziplinen |
| `'two'` | jede Hälfte gehört einem Spieler, Halten zählt | Fingerhakeln, Dosenstechen |
| `'many'` | jeder Finger zählt einzeln (`takeTaps()`) | Tauziehen vor der Jury |

Sehr kurze Tipper gehen nicht verloren, auch wenn sie zwischen zwei Bilder fallen. Verliert das Fenster den Fokus, gilt alles als losgelassen. Alle Tasten, Regeln und Ausnahmen: [UI/UX-Richtlinien](./bierfest-games-ui-ux-guidelines.md#2-unified-input-architecture-jsinputunifiedinputjs).
