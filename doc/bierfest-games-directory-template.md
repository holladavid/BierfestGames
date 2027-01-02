# Bierfest Games – Verzeichnisstruktur & Projekt-Template

Dieses Dokument definiert das standardisierte Dateisystem und die Verzeichnisstruktur für *Bierfest Games*, ein Partyspiel mit Pixelgrafik und Sound auf dem Niveau des Atari ST. Es stellt sicher, dass die Applikation modular, leicht erweiterbar (durch neue Drink-Sponsoren und Spieldisziplinen) und optimal für die Entwicklung in **Visual Studio Code** vorbereitet ist.

---

## 1. Verzeichnisbaum (Directory Tree)

Die WebApp wird als rein clientseitige Anwendung (Single Page Application - SPA) strukturiert, die ohne aufwendige Build-Pipelines auskommt, indem sie **native ES6-Module** verwendet.

```text
bierfest-games/
├── .git/                        # Git-Versionsverwaltung
├── .github/                     # GitHub-spezifische Konfigurationen
│   └── workflows/
│       ├── ci.yml               # Bei jedem Push: Lint, alle Unit-Tests, Bildschirme und Lautstärke (wenige Minuten)
│       ├── evening.yml          # Vor einem Release oder auf Wunsch: der ganze Abend mit acht Spielern (50 Minuten)
│       ├── browsers.yml         # Vor einem Release oder auf Wunsch: ein Rundgang in Firefox und WebKit (Safari)
│       └── pages.yml            # Bei jedem Push auf main: das Spiel auf GitHub Pages
├── .husky/                      # Git-Hooks (z.B. pre-commit zur Prüfung von Commit-Messages)
│   ├── _/
│   └── commit-msg               # Hook-Skript zur Validierung der Conventional Commits
├── assets/
│   ├── gfx/background/
│   │   └── stadium_intro.png    # Das eine gemalte Bild: das Zelt der Eröffnung
│   └── icons/                   # App-Symbole (tools/generate_app_icons.mjs)
├── aseprite/                    # Woraus das gemalte Bild entstanden ist
├── css/                         # Stylesheets
│   └── retro.css                # CRT-Scanline-Simulation, Pixelated Rendering, CSS Grid
├── data/                        # JSON-Dateien (Datenschicht)
│   ├── sponsors.json            # Marken-Parodien: Farben, Flagge, Hymne
│   └── music/                   # Die Lieder (tools/generate_music.mjs), Hymnen in anthems/
├── guide/                       # Das Festheft: eine eigene Webseite (index.html, booklet.css), auch auf A5 zu drucken
│   ├── fonts/                   # Vier freie Schriften mit ihrer Lizenz (OFL.txt)
│   └── pictures/                # Bilder aus dem laufenden Spiel (tools/capture_guide.mjs)
├── js/                          # JavaScript-Quellcode (ES6 Module)
│   ├── audio/
│   │   ├── Ym2149.js            # Yamaha-YM2149-Emulator (ohne Web Audio)
│   │   ├── YmReplayer.js        # Verteilt die Songs auf die 3 Chip-Stimmen (50 Hz)
│   │   ├── ymInstruments.js     # Klänge und Digidrums
│   │   ├── MusicPlayer.js       # Streamt die Musik an die Lautsprecher
│   │   └── ChiptuneSynth.js     # Mischpult & Soundeffekte (Web Audio API)
│   ├── core/
│   │   ├── App.js               # Einstiegspunkt: lädt alles, kennt alle Bildschirme und führt von einem zum nächsten
│   │   ├── AssetLoader.js       # Lädt die Bilder
│   │   ├── GameLoop.js          # Ein Schritt und ein Bild je Bild des Bildschirms
│   │   ├── Meter.js             # Wie gut ein Gerät mitkommt: Bilder je Sekunde, Arbeit je Bild, Note
│   │   ├── Cellar.js            # Fragt nach dem Keller (sw.js): Ist alles da, gibt es eine neue Fassung?
│   │   ├── FullScreen.js        # Vollbild: was der Browser kann, hinein, hinaus, Querformat
│   │   ├── Programme.js         # Was gespielt wird: Kurzes Fest, Ganzes Fest, eigene Auswahl (ohne Bild und Ton)
│   │   ├── SavedGame.js         # Der Deckel: das Turnier nach jedem Zug im Browser gesichert, und wieder gelesen
│   │   ├── Training.js          # Eine Disziplin üben: Auswahl, Versuche, Bestwert (ohne Bild und Ton)
│   │   └── StateMachine.js      # Globaler Zustands-Manager (Lobby -> Spieldurchlauf)
│   ├── disciplines/             # siehe doc/ADDING_A_DISCIPLINE.md
│   │   ├── registry.js          # Liste aller Disziplinen in Spielreihenfolge
│   │   ├── kids.js              # Die vier Disziplinen des Kindertags: dieselben, ohne Bier, mit eigenen Rekorden
│   │   ├── DisciplineRunner.js  # Regelkarte, Anzählen, Ergebniskarte für jede Disziplin
│   │   ├── DisciplineRun.js     # Basisklasse für einen Auftritt (ein Spieler, im Duell zwei, an einem Tisch bis zu vier)
│   │   ├── chug-siphon/         # Disziplin: Trichter-Exen (ein Ordner je Disziplin; karl.js = der Goldfisch)
│   │   ├── mass-lift/           # Disziplin: Masskrug-Stemmen (Arm.js = Kräftemodell, visitors.js = wer dabei stört)
│   │   ├── table-four/          # Disziplin: Zuprosten, bis zu vier an einem Tisch mit fünf Gästen (Toast.js = Regeln eines Trinkspruchs, customs.js = was zu jedem der fünf dazugehört, evening.js = wer wen wann ruft, guests.js = die fünf, company.js = was sie miteinander treiben, gossip.js = was sie dazu sagen, fly.js = die Fliege, tricks.js/trickPoses.js/trickViews.js/trickNoises.js = die acht Tricks, table.js/bigVessels.js/scene.js/hud.js = was man sieht)
│   │   ├── bottle-caps/         # Disziplin: Kronkorkenschnippen, bis zu vier an einem Tisch (Table.js = Physik und Punkte, Finger.js = die Hand, perspective.js/board.js/things.js/cast.js/hand.js = was man sieht, tricks.js/moments.js/acts.js/trickPoses.js/trickViews.js/trickNoises.js = die acht Tricks: Zahlen, Zeitpunkt, Ablauf, Posen, Bilder, Geräusche)
│   │   ├── can-stab/            # Disziplin: Dosenstechen, Duell hinter dem Zelt (Drinker.js/Patrol.js/Round.js = Regeln, burgl.js = die Gegnerin, yard.js/visitors.js/youth.js/drinkers.js/can.js/hud.js = was man sieht, tricks.js/trickPoses.js/trickViews.js/trickNoises.js = die acht Tricks: Zahlen und Texte, Posen, Bilder, Geräusche)
│   │   ├── fair-run/            # Das Finale: Volksfestlauf (course.js/Runner.js = Regeln, FairRun.js = Ablauf, scene.js = das ganze Bild aus shared/fair/backdrop.js, rides.js/stalls.js/sights.js/ground.js/things.js, hud.js, sounds.js, finish.js = hinter der Ziellinie, village.js = was das Dorf für die Läufer aufgestellt hat: Zielband, Publikum, Clara, Henne, Haltestelle, Zettel, und wer wo steht, tricks.js/trickViews.js/trickNoises.js = die acht Tricks: Zahlen und Texte, Bilder, Geräusche; stations/ = Weizenstand, Dosenwerfen, Würstchen, Lukas, Kettenkarussell und das Klo: Regeln in Wheat/Alley/Grill/Striker/Ride/Loo.js, wo man sich versteckt in spots.js, Nahaufnahmen in *View.js (heavenView.js = das Häusl vom Engel), was draußen zu sehen ist in outside.js)
│   │   └── finger-pull/         # Disziplin: Fingerhakeln, das erste Duell (Bout.js = Regeln einer Runde, smith.js = der Schmied, stage.js/pullers.js/crew.js/finale.js = was man sieht, tricks.js/trickPoses.js/effects.js = die acht Tricks)
│   ├── input/
│   │   └── UnifiedInput.js      # Tastatur-, Touchscreen-Zweizonen- & HTML5-Gamepad-Mapper
│   ├── render/
│   │   ├── AtariRenderer.js     # Malt das Bild in 320x200 und kopiert es groß auf den Schirm, mit Bildzeilen
│   │   ├── PixelFont.js         # Eigene Bitmap-Schrift (Zeichen in glyphs.js)
│   │   ├── view.js              # Wie viel vom Zelt ein breiter Schirm neben der Bühne zeigt
│   │   ├── phases.js            # Zwölf Bilder in der Sekunde: drawn()
│   │   ├── painted.js           # Einmal gemalte, danach nur noch kopierte Bilder
│   │   ├── light.js             # Licht = andere Palette: inLight(), Lichtkegel inCone(), litPainted(), litWide()
│   │   ├── occasion.js          # Was für ein Tag ist: am Kindertag ist Himbeer im Krug (poured()) und es wird anders geredet (spoken())
│   │   ├── raster.js            # Schatten und Schein aus Punkten statt Durchsichtigkeit
│   │   ├── plate.js             # Bilder aus Farbnummern: anderes Licht = andere Palette, einmal gemalt
│   │   ├── woodwork.js          # Woraus die Menüs sind: Balken, Bretter, Schiefer, Holzwand
│   │   ├── spun.js              # Gedrehte Bilder in ganzen Pixeln
│   │   ├── leaning.js           # Geneigte Bilder: Streifen für Streifen um einen Pixel versetzt
│   │   └── Transition.js        # Jalousie-Übergang zwischen den Bildschirmen
│   ├── shared/                  # Von allen Disziplinen genutzt: HUD, Karten, Flaggen, Figuren
│   │   ├── DuelViews.js         # Regel- und Ergebniskarte für zwei
│   │   ├── Waldi.js             # Der Dackel, wenn er auf der Bühne ist
│   │   ├── WarmUp.js            # Vor dem Start: erst die Macke, dann der Griff in Nahaufnahme
│   │   ├── athlete/             # Die 16 Figuren: Aussehen, vier Körperformen (builds.js), Markenzeichen, Macken (rituals/), Lieblingsgetränke (drinks/), Hand (closeUp.js)
│   │   ├── promille.js          # Was Alkohol mit Kraft, Ausdauer, Balance und Technik macht
│   │   ├── kids/                # Der Kindertag: wann er ist (day.js) und was das Dorf dann sagt (words.js)
│   │   ├── inn/                 # Das Wirtshaus: Papier & Bierdeckel, Frau Huber, Wirt & Häusl, Durchsagen, Töne
│   │   ├── tent/                # Das Festzelt (outside.js = Plane, Himmel und Wiese von draußen): Tisch (frontTable.js), Gäste, Stammgäste (regulars.js), Leben an den Tischen (tableLife.js), erste Reihe von hinten (firstRow.js), das Volk hinten im Dunkeln (farCrowd.js), Zwischenrufe, Bedienung, Blaskapelle, Stimmen (Festzelt.js = Bühne der Disziplinen, morning.js = dasselbe am Vormittag, grandpa.js, cow.js)
│   │   ├── fair/                # Das Volksfest draußen: Himmel und Berge (backdrop.js), alle von der Seite (folk.js), wer da ist und wer was verkauft (guests.js), Tischdecken und Schubkarre (tablecloths.js)
│   │   ├── judges/              # Die drei Schiedsrichter: im Code gezeichnet, Regie, Sprüche, Töne, ihr Stand im Zelt
│   │   ├── training/            # Das Training: Karte nach jedem Versuch, Bierdeckel-Bilder, Töne
│   │   └── tug/                 # Das Tauziehen vor der Jury: Regeln, die beiden Mannschaften, Szene, Töne
│   └── ui/
│       ├── FullScreenButton.js  # Knopf neben SOUND, Taste F, „TURN IT FOR ME“
│       ├── opening/             # Eröffnung: Drehbuch (script.js), die zwei Hauptrollen (leads.js, Actor.js), Bühnenlicht (painting.js), Saal (hall.js), Herzen (feelings.js), Kauziges (oddities.js), Tierstimmen
│       ├── backdrops/           # Woher die Figuren kommen: die Kulissen in der Auswahl
│       ├── BookletReader.js     # Das Festheft vor dem Titelbild: aufschlagen, blättern, weglegen
│       ├── CheckScreen.js       # Das Prüfamt: Hält das Gerät ein Fest aus? (`?check`)
│       ├── check/               # Der Prüfer (inspector.js), was er sich anschaut (scenes.js), sein Bericht (report.js, reportSheet.js)
│       ├── ProgrammeScreen.js   # Die Tafel des Wirts dazu, mit der Fliege als Losfee
│       ├── photos.js            # Kopf und Schultern jeder Figur, für Fotowand und Mannschaft
│       ├── TrainingScreen.js    # Training: Disziplin, Figur, Pegel und Gegner aussuchen
│       ├── BreakScreen.js       # Zwischen den Disziplinen: trinken oder weiter
│       ├── behindTheTent.js     # Der Ort dazu: Zeltplane von hinten, Schatten, Kuh, Kiste
│       ├── wings.js             # Neben der Bühne: das Team, Lautsprecher, der Beste und die Rote Laterne
│       ├── fairground.js        # Rummel der Siegerehrung: Riesenrad, Kettenkarussell, Bierzelt
│       ├── PrizeGiving.js       # Siegerehrung: ein Bild nach dem anderen, Klatschen, „SHORTER, PLEASE“
│       ├── prizegiving/         # Drehbuch (script.js), der Morgen (meadow.js), der Einzug (parade.js, gaits.js), Applaus (Applause.js, FlyingHats.js), erste Reihe (villagers.js), Töne;
│       │                        # Drehbuch der Ehrung (honours.js), Urkunden (certificates.js, desk.js), Tischtücher und die Hände der Maid (covers.js), Ausrufer und Echo (call.js),
│       │                        # was der Sieger sich gewünscht hat (Wish.js; wishes/ mit men.js, women.js, things.js, sounds.js),
│       │                        # und das Ende (Farewell.js): die Fahne am Seil (Heave.js, flagPicture.js), das Gruppenfoto (groupPhoto.js, photoPicture.js, takeHome.js), der letzte Tanz
│       │                        # (lastDance.js, dancePicture.js); dazu Schilder (Signs.js), Feuerwerk (Fireworks.js), das Podest von weitem (smallPodium.js), die Jury mit ihren Schinken (tribune.js), Maß und Breze (standIns.js)
│       ├── coveredSlate.js      # Der Endstand unter dem Tischtuch, und die Katze
│       ├── lantern.js           # Die rote Laterne, bei der Ehrung und neben der Tafel
│       ├── ceremonyStage.js     # Schauplatz dazu: Festplatz, Podest, Kapelle, Tisch mit Waldi
│       ├── GoldenBeer.js        # Die Krüge mit dem flüssigen Gold
│       ├── fullScreenHelp.js    # Hinweis beim Start & iPhone-Karte „Zum Home-Bildschirm“
│       ├── LobbyManager.js      # Anmeldung: Figur, Sponsor, Name
│       ├── signUpDesk.js        # Anmeldetisch: Gästebuch, Festbüro, Bierdeckel als Tasten
│       ├── standingsBoard.js    # Die große Schiefertafel im Zelt, auf die Standings.js schreibt
│       ├── inTheBeer.js         # Was im Bier des Titelbilds schwimmt
│       ├── nameKeyboard.js      # QWERTZ-Bildschirmtastatur: Tasten, Cursor, erlaubte Zeichen
│       ├── ScoringScreen.js     # Visualisierung der Schiedsrichter-Noten & Animationen
│       └── VictoryPodium.js     # Das Podest: Enthüllung, Medaillen, drei Hochrufe, der Wunsch; nach einer Revanche auch Fahne und lallende Hymne
├── doc/                         # Spezifikationen; eine Liste mit einem Satz zu jeder steht in der README
│   ├── pictures/                # Die Bilder der README (tools/capture_guide.mjs readme-)
│   └── releases/                # Release Notes, Pull-Request-Texte, HOWTO-release.md
├── tests/                       # Unit-Tests für `node --test`; e2e/ spielt im echten Browser
├── tools/                       # Musik, Symbole, und was ins Netz geht (collect_site.mjs)
│   ├── capture_guide.mjs        # Fotografiert das Spiel für das Festheft (guide/: Motive, Dunkelkammer, PNG)
│   └── print_guide.mjs          # Das Festheft als PDF
├── .gitignore                   # Git-Ausschlussregeln
├── index.html                   # HTML-Grundgerüst mit `<canvas>`
├── sw.js                        # Der Keller (Service Worker): alles für einen Abend ohne Netz. Die Liste dazu schreibt collect_site.mjs
├── package.json                 # Node-Konfiguration (ausschließlich für lokale Dev-Server & Linter)
└── README.md                    # Projekt-Dokumentation für GitHub
```

---

## 2. Essenzielle Konfigurationsdateien

### 2.1 `.gitignore`
Es gilt die Datei im Repo. Draußen bleiben Node-Pakete, Editor-Dateien und `_site/`, der Ordner, in dem `tools/collect_site.mjs` das Spiel fürs Netz zusammenstellt.

### 2.2 `package.json`
Verwendet ausschließlich moderne, ressourcenschonende Tools für die lokale Entwicklung. Als lokaler Web-Server wird **Vite** empfohlen, da er native ES6-Module direkt unterstützt, ohne das Projekt in eine unlesbare Bundle-Datei (wie Webpack) umzuwandeln.

Es gilt die Datei im Repo, hier steht keine Kopie, die veralten kann. Was die Skripte tun, steht in der [README](../README.md#checks). Die `package-lock.json` gehört ins Repo: Mit `npm ci` bekommt jeder dieselben Versionen, auch die CI.

### 2.3 Husky Commit-Msg Hook (`.husky/commit-msg`)
Dieser Git-Hook erzwingt, dass jedes Teammitglied die *Conventional Commit*-Konventionen einhält. Falls eine Commit-Nachricht nicht den Regeln entspricht, bricht der Commit mit einer Fehlermeldung ab.

Erlaubt sind `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore` und `revert`, dahinter auf Wunsch der Bereich in Klammern: `feat(prize-giving): certificates for everybody`. Was wann passt, steht in den [Programmierrichtlinien](./bierfest-games-programming-conventions.md).

---

## 3. Einbindung in Visual Studio Code (VS Code)

Im Repo liegt eine kleine `.vscode/settings.json` mit dem Port für **Live Server**. Damit öffnet auch ein Handy im selben WLAN das Spiel, siehe [README](../README.md#quick-start-local-dev).

---

## 4. Workflows zur Sponsoren- und Disziplinen-Erweiterung

*   **Neuen Sponsor hinzufügen:** Marke in `data/sponsors.json` eintragen, Wappen in `js/shared/flagArt.js` zeichnen, Hymne in `tools/generate_music.mjs` setzen. Regeln für Namen, Zeichen und Rechte: [Sponsoren & Audio](./bierfest-games-sponsors-audio.md).
*   **Neue Disziplin hinzufügen:** ein Ordner unter `js/disciplines/` und eine Zeile in `registry.js`. Schritt für Schritt: [`ADDING_A_DISCIPLINE.md`](./ADDING_A_DISCIPLINE.md).
