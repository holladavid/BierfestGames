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
│       └── evening.yml          # Vor einem Release oder auf Wunsch: der ganze Abend mit acht Spielern (50 Minuten)
├── .husky/                      # Git-Hooks (z.B. pre-commit zur Prüfung von Commit-Messages)
│   ├── _/
│   └── commit-msg               # Hook-Skript zur Validierung der Conventional Commits
├── assets/                      # Statische Grafik- und Audio-Assets
│   ├── fonts/
│   │   └── atari-classic.woff2  # Atari ST Systemfont (8x8 Monospace-Pixel-Schriftart)
│   └── gfx/                     # Bild-Assets im indizierten Atari ST Farbraum (max. 16 Farben)
│       ├── background/
│       │   └── intro.png        # Startbildschirm (320x200 Pixel)
│       └── sprites/
│           ├── athletes_sheet.png # Spritesheet der Athleten (Animationsphasen)
│           └── ui_sheet.png     # UI-Elemente, Flaggen-Muster, Ladebalken
├── css/                         # Stylesheets
│   └── retro.css                # CRT-Scanline-Simulation, Pixelated Rendering, CSS Grid
├── data/                        # JSON-Konfigurationsdateien (Datenschicht)
│   └── sponsors.json            # Marken-Parodien, 9-Bit-Paletten und Chiptune-Noten-Arrays
├── js/                          # JavaScript-Quellcode (ES6 Module)
│   ├── audio/
│   │   ├── Ym2149.js            # Yamaha-YM2149-Emulator (ohne Web Audio)
│   │   ├── YmReplayer.js        # Verteilt die Songs auf die 3 Chip-Stimmen (50 Hz)
│   │   ├── ymInstruments.js     # Klänge und Digidrums
│   │   ├── MusicPlayer.js       # Streamt die Musik an die Lautsprecher
│   │   └── ChiptuneSynth.js     # Mischpult & Soundeffekte (Web Audio API)
│   ├── core/
│   │   ├── App.js               # Einstiegspunkt & Initialisierung (bootstrap)
│   │   ├── AssetLoader.js       # Asynchroner Preloader für Grafiken und Fonts
│   │   ├── GameLoop.js          # Präzises Delta-Time-Timing (Atari ST 50Hz/60Hz V-Sync)
│   │   ├── FullScreen.js        # Vollbild: was der Browser kann, hinein, hinaus, Querformat
│   │   ├── Programme.js         # Was gespielt wird: Kurzes Fest, Ganzes Fest, eigene Auswahl (ohne Bild und Ton)
│   │   ├── SavedGame.js         # Der Deckel: das Turnier nach jedem Zug im Browser gesichert, und wieder gelesen
│   │   ├── Training.js          # Eine Disziplin üben: Auswahl, Versuche, Bestwert (ohne Bild und Ton)
│   │   └── StateMachine.js      # Globaler Zustands-Manager (Lobby -> Spieldurchlauf)
│   ├── disciplines/             # siehe doc/ADDING_A_DISCIPLINE.md
│   │   ├── registry.js          # Liste aller Disziplinen in Spielreihenfolge
│   │   ├── DisciplineRunner.js  # Regelkarte, Anzählen, Ergebniskarte für jede Disziplin
│   │   ├── DisciplineRun.js     # Basisklasse für einen Auftritt (ein Spieler, im Duell zwei, an einem Tisch bis zu vier)
│   │   ├── chug-siphon/         # Disziplin: Trichter-Exen (ein Ordner je Disziplin; karl.js = der Goldfisch)
│   │   ├── mass-lift/           # Disziplin: Masskrug-Stemmen (Arm.js = Kräftemodell, visitors.js = wer dabei stört)
│   │   ├── table-four/          # Disziplin: Zuprosten, bis zu vier an einem Tisch mit fünf Gästen (Toast.js = Regeln eines Trinkspruchs, customs.js = was zu jedem der fünf dazugehört, evening.js = wer wen wann ruft, guests.js = die fünf, company.js = was sie miteinander treiben, gossip.js = was sie dazu sagen, fly.js = die Fliege, tricks.js/trickPoses.js/trickViews.js/trickNoises.js = die acht Tricks, table.js/bigVessels.js/scene.js/hud.js = was man sieht)
│   │   ├── bottle-caps/         # Disziplin: Kronkorkenschnippen, bis zu vier an einem Tisch (Table.js = Physik und Punkte, Finger.js = die Hand, perspective.js/board.js/things.js/cast.js/hand.js = was man sieht, tricks.js/moments.js/acts.js/trickPoses.js/trickViews.js/trickNoises.js = die acht Tricks: Zahlen, Zeitpunkt, Ablauf, Posen, Bilder, Geräusche)
│   │   ├── can-stab/            # Disziplin: Dosenstechen, Duell hinter dem Zelt (Drinker.js/Patrol.js/Round.js = Regeln, burgl.js = die Gegnerin, yard.js/visitors.js/youth.js/drinkers.js/can.js/hud.js = was man sieht, tricks.js/trickPoses.js/trickViews.js/trickNoises.js = die acht Tricks: Zahlen und Texte, Posen, Bilder, Geräusche)
│   │   ├── fair-run/            # Das Finale: Volksfestlauf (course.js/Runner.js = Regeln, FairRun.js = Ablauf, scene.js = das ganze Bild aus shared/fair/backdrop.js, rides.js/stalls.js/sights.js/ground.js/things.js/folk.js, hud.js, sounds.js, finish.js = hinter der Ziellinie, tricks.js/trickViews.js/trickNoises.js = die acht Tricks: Zahlen und Texte, Bilder, Geräusche; stations/ = Weizenstand, Dosenwerfen, Würstchen, Lukas, Kettenkarussell und das Klo: Regeln in Wheat/Alley/Grill/Striker/Ride/Loo.js, wo man sich versteckt in spots.js, Nahaufnahmen in *View.js (heavenView.js = das Häusl vom Engel), was draußen zu sehen ist in outside.js)
│   │   └── finger-pull/         # Disziplin: Fingerhakeln, das erste Duell (Bout.js = Regeln einer Runde, smith.js = der Schmied, stage.js/pullers.js/crew.js/finale.js = was man sieht, tricks.js/trickPoses.js/effects.js = die acht Tricks)
│   ├── input/
│   │   └── UnifiedInput.js      # Tastatur-, Touchscreen-Zweizonen- & HTML5-Gamepad-Mapper
│   ├── render/
│   │   ├── AtariRenderer.js     # Canvas-Renderer mit Scanline-Rasterung & Palette-Splits
│   │   ├── PixelFont.js         # Eigene Bitmap-Schrift (Zeichen in glyphs.js)
│   │   ├── view.js              # Wie viel vom Zelt ein breiter Schirm neben der Bühne zeigt
│   │   ├── phases.js            # Zwölf Bilder in der Sekunde: drawn()
│   │   ├── painted.js           # Einmal gemalte, danach nur noch kopierte Bilder
│   │   ├── light.js             # Licht = andere Palette: inLight(), Lichtkegel inCone(), litPainted(), litWide()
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
│   │   ├── inn/                 # Das Wirtshaus: Papier & Bierdeckel, Frau Huber, Wirt & Häusl, Durchsagen, Töne
│   │   ├── tent/                # Das Festzelt (outside.js = Plane, Himmel und Wiese von draußen): Tisch (frontTable.js), Gäste, Stammgäste (regulars.js), Leben an den Tischen (tableLife.js), erste Reihe von hinten (firstRow.js), das Volk hinten im Dunkeln (farCrowd.js), Zwischenrufe, Bedienung, Blaskapelle, Stimmen (Festzelt.js = Bühne der Disziplinen, morning.js = dasselbe am Vormittag, grandpa.js, cow.js)
│   │   ├── judges/              # Die drei Schiedsrichter: im Code gezeichnet, Regie, Sprüche, Töne, ihr Stand im Zelt
│   │   ├── training/            # Das Training: Karte nach jedem Versuch, Bierdeckel-Bilder, Töne
│   │   └── tug/                 # Das Tauziehen vor der Jury: Regeln, die beiden Mannschaften, Szene, Töne
│   └── ui/
│       ├── FullScreenButton.js  # Knopf neben SOUND, Taste F, „TURN IT FOR ME“
│       ├── opening/             # Eröffnung: Drehbuch (script.js), die zwei Hauptrollen (leads.js, Actor.js), Bühnenlicht (painting.js), Saal (hall.js), Herzen (feelings.js), Kauziges (oddities.js), Tierstimmen
│       ├── backdrops/           # Woher die Figuren kommen: die Kulissen in der Auswahl
│       ├── ProgrammeScreen.js   # Die Tafel des Wirts dazu, mit der Fliege als Losfee
│       ├── photos.js            # Kopf und Schultern jeder Figur, für Fotowand und Mannschaft
│       ├── TrainingScreen.js    # Training: Disziplin, Figur, Pegel und Gegner aussuchen
│       ├── BreakScreen.js       # Zwischen den Disziplinen: trinken oder weiter
│       ├── behindTheTent.js     # Der Ort dazu: Zeltplane von hinten, Schatten, Kuh, Kiste
│       ├── wings.js             # Neben der Bühne: das Team, Lautsprecher, der Beste und die Rote Laterne
│       ├── fairground.js        # Rummel der Siegerehrung: Riesenrad, Kettenkarussell, Bierzelt
│       ├── ceremonyStage.js     # Schauplatz der Siegerehrung am Morgen danach: Podest, Kapelle, Zuschauer, Waldi
│       ├── GoldenBeer.js        # Die Krüge mit dem flüssigen Gold
│       ├── fullScreenHelp.js    # Hinweis beim Start & iPhone-Karte „Zum Home-Bildschirm“
│       ├── LobbyManager.js      # Spieler-Registrierung, Sponsoren-Auswahl & sample-Trigger
│       ├── signUpDesk.js        # Anmeldetisch: Gästebuch, Festbüro, Bierdeckel als Tasten
│       ├── standingsBoard.js    # Die große Schiefertafel im Zelt, auf die Standings.js schreibt
│       ├── inTheBeer.js         # Was im Bier des Titelbilds schwimmt
│       ├── nameKeyboard.js      # QWERTZ-Bildschirmtastatur: Tasten, Cursor, erlaubte Zeichen
│       ├── ScoringScreen.js     # Visualisierung der Schiedsrichter-Noten & Animationen
│       └── VictoryPodium.js     # Siegerehrungs-Ablauf, Flaggen-Hissen & verlangsamtes Audio
├── docs/                        # Technische Spezifikationen (Markdown)
│   ├── bierfest-games-architecture.md
│   ├── bierfest-games-asset-workflow.md
│   ├── bierfest-games-disciplines.md
│   ├── bierfest-games-dorfkolorit.md   # Designdokument: Ort, Bewohner, Material, Humor, Dosierung
│   ├── bierfest-games-judges.md
│   ├── bierfest-games-pixel-art-specifications.md
│   ├── bierfest-games-programming-conventions.md
│   ├── bierfest-games-sponsors-audio.md
│   └── bierfest-games-ui-lobby.md
├── .gitignore                   # Git-Ausschlussregeln
├── index.html                   # HTML-Grundgerüst mit `<canvas>`
├── package.json                 # Node-Konfiguration (ausschließlich für lokale Dev-Server & Linter)
└── README.md                    # Projekt-Dokumentation für GitHub
```

---

## 2. Essenzielle Konfigurationsdateien

### 2.1 `.gitignore`
Diese Datei verhindert das Committen von unnötigen VS Code Workspace-Caches, Node-Paketen oder temporären Dateien.

```ini
# .gitignore

# Dependencies
node_modules/

# IDEs and Editors
.vscode/
.idea/
*.suo
*.ntvs*
*.njsproj
*.sln
*.swp

# OS-specific files
.DS_Store
Thumbs.db

# Build/Dist (Falls später hinzugefügt)
dist/
build/
```

### 2.2 `package.json`
Verwendet ausschließlich moderne, ressourcenschonende Tools für die lokale Entwicklung. Als lokaler Web-Server wird **Vite** empfohlen, da er native ES6-Module direkt unterstützt, ohne das Projekt in eine unlesbare Bundle-Datei (wie Webpack) umzuwandeln.

Es gilt die Datei im Repo, hier steht keine Kopie, die veralten kann. Was die Skripte tun, steht in der [README](../README.md#checks). Die `package-lock.json` gehört ins Repo: Mit `npm ci` bekommt jeder dieselben Versionen, auch die CI.

### 2.3 Husky Commit-Msg Hook (`.husky/commit-msg`)
Dieser Git-Hook erzwingt, dass jedes Teammitglied die *Conventional Commit*-Konventionen einhält. Falls eine Commit-Nachricht nicht den Regeln entspricht, bricht der Commit mit einer Fehlermeldung ab.

Erstelle die Datei `.husky/commit-msg` mit folgendem Inhalt:

```bash
#!/bin/sh
. "$(dirname "$0")/_/husky.sh"

# Regex zur Validierung der Conventional Commits
commit_message="$(cat "$1")"
pattern="^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([a-z0-9\-]+\))?: .+"

if ! echo "$commit_message" | grep -iqE "$pattern"; then
  echo "\n\033[31m[ERROR] Ungültiges Commit-Nachrichten-Format!\033[0m"
  echo "Erwartet wird ein Format wie:"
  echo "  \033[32mfeat(audio): implement native square wave synth\033[0m"
  echo "  \033[32mfix(sponsors): correct 9-bit palette for Grinness\033[0m"
  echo "  \033[32mdocs(specs): update disciplines documentation\033[0m"
  echo "Bitte lies 'docs/bierfest-games-programming-conventions.md' für Details.\n"
  exit 1
fi
```

---

## 3. Einbindung in Visual Studio Code (VS Code)

Damit das Team optimal in VS Code arbeiten kann, wird die Erstellung einer `.vscode/settings.json` empfohlen. **Diese Datei sollte nicht global ignoriert, sondern ins Repository eingecheckt werden**, um einheitliche Editor-Einstellungen zu garantieren:

Erstelle `.vscode/settings.json`:
```json
{
  "editor.tabSize": 2,
  "editor.insertSpaces": true,
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "files.eol": "\n",
  "files.trimTrailingWhitespace": true,
  "files.insertFinalNewline": true,
  "eslint.workingDirectories": [
    "./"
  ]
}
```

---

## 4. Workflows zur Sponsoren- und Disziplinen-Erweiterung

*   **Neuen Sponsor hinzufügen:**
    1. Trage die Parodie-Marke in `data/sponsors.json` ein (Name, 9-Bit-Atari-Farbpalette, Symbole, Chiptune-Akkorde).
    2. Füge das neue Flaggen-Icon in das Spritesheet `assets/gfx/sprites/ui_sheet.png` ein.
    3. Committe die Anpassung mit: `feat(sponsors): add Caronas Extra parody brand`
*   **Neue Disziplin hinzufügen:**
    1. Erstelle die neue Klasse (z.B. `MyNewGame.js`) im Ordner `js/disciplines/` und implementiere das `IDiscipline`-Interface.
    2. Registriere die Klasse in der globalen Spiel-Ladeliste in `js/core/StateMachine.js`.
    3. Committe die Anpassung mit: `feat(disciplines): implement MyNewGame physics and controls`
