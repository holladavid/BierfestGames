# Bierfest Games - Main Software Architecture Specification (Version 3)
## Master Developer Document for Atari ST-Style WebApp Implementation

This document serves as the **Master Software Architecture Specification** for the retro-inspired, turn-based party game *Bierfest Games*. This design takes direct technical inspiration from the legendary Atari ST home computer and its classic gaming catalogue, particularly Epyx's *Summer Games* and *World Games*.

---

## 1. System Architecture Overview

The system uses a highly modular **Three-Tier Architecture** implemented entirely in client-side JavaScript (ES6 Modules) to allow file-less operation in VS Code and direct execution in any modern web browser.

```
       +-------------------------------------------------------+
       |                  PRESENTATION LAYER                   |
       |  - HTML5 Canvas Renderer (Atari ST Shifter Emulator) |
       |  - Web Audio API Chiptune Engine (YM2149 Emulation)   |
       +----------------------------+--------------------------+
                                    |
                                    v
       +-------------------------------------------------------+
       |                      LOGIC LAYER                      |
       |  - State Machine (BOOT -> LOBBY -> PROGRAMME -> PLAY)  |
       |  - Unified Input Controller (Gamepad, Keyboard, Touch)|
       |  - Modular Discipline Loader (Strategy Pattern)       |
       +----------------------------+--------------------------+
                                    |
                                    v
       +-------------------------------------------------------+
       |                      DATA LAYER                       |
       |  - data/sponsors.json, data/music/*.json                |
       |  - Records, Training, SavedGame, Programme (Browser)   |
       |  - The cellar: sw.js, every file for a night offline  |
       +-------------------------------------------------------+
```

### Ohne Netz: der Keller (`sw.js`, `js/core/Cellar.js`)

Ein Service Worker hält alle Dateien bereit. Vier Entscheidungen, die man dem Code nicht ansieht:

1.  **Nur veröffentlicht, nie beim Arbeiten.** Die Liste der Dateien schreibt erst `tools/collect_site.mjs` in die Datei. Ohne Liste löst sich der Keller auf, auch ein alter an derselben Adresse. Darum zeigt ein Neuladen beim Entwickeln immer den letzten Stand.
2.  **Eine Seite, eine Ausgabe.** Alles kommt aus dem Keller, sobald er voll ist, und zwar aus derselben Ausgabe. Eine neue übernimmt erst, wenn sie vollständig ist und das Spiel fertig geladen hat; dann gilt sie ab dem nächsten Start. Wer noch auf dem Startbildschirm steht, bekommt sie sofort, höchstens einmal je Fenster.
3.  **Jede Datei wird gewogen.** Der Browser vergleicht die Prüfsumme (`integrity`). Die Anmeldeseite eines Hotels oder ein halb erneuerter Server kommt nicht hinunter.
4.  **Die Prüfsumme steht auf dem Etikett.** Eine neue Ausgabe holt nur, was sich geändert hat, und eine abgebrochene Leitung macht dort weiter, wo sie war.

### Querverweise auf Detail-Spezifikationen
*   **Marken & Sound:** Siehe [bierfest-games-sponsors-audio.md](bierfest-games-sponsors-audio.md) für Detailangaben zu Sponsorendaten und der Audio-Engine.
*   **Disziplinen:** Siehe [bierfest-games-disciplines.md](bierfest-games-disciplines.md) für exakte Gameplay-Mechaniken der Mini-Spiele.
*   **Neue Disziplinen:** Siehe [ADDING_A_DISCIPLINE.md](ADDING_A_DISCIPLINE.md) (seit v0.4.0: `DisciplineRunner` mit Registry, Turnierwertung in `js/core/Tournament.js`).
*   **Schiedsrichter:** Siehe [bierfest-games-judges.md](bierfest-games-judges.md) für Details zur Punkteberechnung und den Richter-Animationen.
*   **Bedienung & UI:** Siehe [bierfest-games-ui-lobby.md](bierfest-games-ui-lobby.md) für den Unified Input Controller (Gamepad, Touch, Tasten) und die Lobby.
*   **Code-Richtlinien:** Siehe [bierfest-games-programming-conventions.md](bierfest-games-programming-conventions.md) für die **Pfadfinder-Regel**, Coding-Conventions und Commit-Regeln.

---

## 2. Legally Safe Parody System (Verballhornungen)

To guarantee that the game does **not violate any copyrights or trademarks** of famous drink producers, all in-game sponsors are designed as parodies (Verballhornungen). This design successfully communicates the brand's aesthetic (through exact colors and beverage types) while protecting the project legally:

1.  **Strict Name Distortion:** Names are altered into humorous, phonetically close parodies (e.g., *Guinness* $\rightarrow$ **Grinness**, *Heineken* $\rightarrow$ **Heineklon**, *Jägermeister* $\rightarrow$ **Jägerkleister**, *Jack Daniel's* $\rightarrow$ **Mack Damion's**, *Corona* $\rightarrow$ **Caronas**, *Budweiser* $\rightarrow$ **Budweicher**, *Smirnoff* $\rightarrow$ **Schmirnoffski**).
2.  **Logo Redesign:** Any trademarked logo symbols are replaced by legally distinct parodies that play on the name (e.g., a grin with a foam moustache for *Grinness*, two cloned sheep for *Heineklon*).
3.  **Modified Flags:** Flag color configurations and geometric splits are altered to avoid copying official corporate flags while maintaining the iconic color association.

All brand parameters are decoupled into the external configuration file `data/sponsors.json` (as described in the Sponsors & Audio Specification).

---

## 3. The Look of an Atari ST

The picture is drawn on one HTML5 `<canvas>` of **320 × 200 pixels**, plus up to 110 on both sides of a wide screen (`js/render/view.js`), and copied to the visible one as large as it fits, never blurred or stretched (`js/render/AtariRenderer.js`).

*   **Colours** have nine bits, 0 to 7 for red, green and blue: 512 of them. The limit of 16 at a time is a guideline for each picture (a figure, a crest, a backdrop), not something the renderer enforces; an ST got beyond it with raster interrupts, line by line.
*   **Light is another palette** (`js/render/light.js`): `inLight()` draws the same things in other colours, `inCone()` does so where a lamp points. Shadows and glow are dots (`js/render/raster.js`). Nothing is see-through.
*   **The monitor** darkens the lower edge of every row. That is the last step, over the finished picture.

The rules for all this are in the [pixel art specification](bierfest-games-pixel-art-specifications.md#14-licht-ist-ein-palettenwechsel) and in the [conventions](bierfest-games-programming-conventions.md#3-the-look-and-the-sound-of-an-st).

---

## 4. WebAudio YM2149 Chiptune Sound Synthesis

The game completely avoids external audio files. The music comes from a software model of the **Yamaha YM2149** (the sound chip of the Atari ST); the sound effects are built from Web Audio nodes.

### A. Chip and Replayer
*   **`js/audio/Ym2149.js`:** three square-wave voices, one noise generator, one envelope generator, the measured logarithmic DAC, plus "SID voice" (timer-switched volume) and digidrums. It runs 8x oversampled and knows nothing about Web Audio.
*   **`js/audio/YmReplayer.js`:** reads a track from `data/music/` and writes the chip's registers 50 times a second, the way an ST replay routine does: melody on voice A, second voice or chord arpeggio on B, bass, offbeat chords and drums on C.
*   **`js/audio/MusicPlayer.js`:** streams the rendered sound in pieces of 0.1 s, two seconds ahead of the speakers. The audio thread only ever plays ready-made buffers, so weak phones keep up. `setPace()` makes a song faster or slower while it plays, without changing its pitch; an event that uses it starts the song with a short `lookAhead`, or the change is heard two seconds late (Finger Pull). A song started with `muffled` comes through the canvas of the tent, and `setMuffled()` opens or shuts it at once (Can Stab).

### B. Drunken Anthem Engine ("Lall-Effekt")
During the medal ceremony, the player's customized national chiptune anthem is synthesized. If the winning player's character has a high **Promillewert (BAC)**, two real-time audio distortions are introduced to simulate a drunken performance:
1.  **Pitch Bending:** every note is a little out of tune, slides up and then sags, creating an amusingly slurring tone.
2.  **Speed Bending (Tempo Stumbling):** the song is stretched and its notes wobble in length, a performance that stumbles, hesitates, and drags behind the beat.
