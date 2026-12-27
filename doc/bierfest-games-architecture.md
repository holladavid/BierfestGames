# Bierfest Games - Main Software Architecture Specification (Version 3)
## Master Developer Document for Atari ST-Style WebApp Implementation

This document serves as the **Master Software Architecture Specification** for the retro-inspired, turn-based party game *Bierfest Games* [cite: 39, 42]. This design takes direct technical inspiration from the legendary Atari ST home computer and its classic gaming catalogue, particularly Epyx's *Summer Games* and *World Games* [cite: 36, 1421].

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
       |  - Tournament State Machine (BOOT -> LOBBY -> PLAY)   |
       |  - Unified Input Controller (Gamepad, Keyboard, Touch)|
       |  - Modular Discipline Loader (Strategy Pattern)       |
       +----------------------------+--------------------------+
                                    |
                                    v
       +-------------------------------------------------------+
       |                      DATA LAYER                       |
       |  - sponsors-parody.json (Trademark-Safe Configurations)|
       |  - GameState / Leaderboard Store (In-Memory / Local)  |
       +-------------------------------------------------------+
```

### Querverweise auf Detail-Spezifikationen
*   **Marken & Sound:** Siehe [bierfest-games-sponsors-audio.md](bierfest-games-sponsors-audio.md) für Detailangaben zu Sponsorendaten und der Audio-Engine.
*   **Disziplinen:** Siehe [bierfest-games-disciplines.md](bierfest-games-disciplines.md) für exakte Gameplay-Mechaniken der Mini-Spiele.
*   **Neue Disziplinen:** Siehe [ADDING_A_DISCIPLINE.md](ADDING_A_DISCIPLINE.md) (seit v0.4.0: `DisciplineRunner` mit Registry, Turnierwertung in `js/core/Tournament.js`).
*   **Schiedsrichter:** Siehe [bierfest-games-judges.md](bierfest-games-judges.md) für Details zur Punkteberechnung und den Richter-Animationen.
*   **Bedienung & UI:** Siehe [bierfest-games-ui-lobby.md](bierfest-games-ui-lobby.md) für den Unified Input Controller (Gamepad, Touch, Tasten) und die Lobby.
*   **Code-Richtlinien:** Siehe [bierfest-games-programming-conventions.md](bierfest-games-programming-conventions.md) für Coding-Conventions und Git Conventional Commit-Regeln.

---

## 2. Legally Safe Parody System (Verballhornungen)

To guarantee that the game does **not violate any copyrights or trademarks** of famous drink producers, all in-game sponsors are designed as parodies (Verballhornungen) [cite: 14]. This design successfully communicates the brand's aesthetic (through exact colors and beverage types) while protecting the project legally:

1.  **Strict Name Distortion:** Names are altered into humorous, phonetically close parodies (e.g., *Guinness* $\rightarrow$ **Grinness**, *Heineken* $\rightarrow$ **Heineklon**, *Jägermeister* $\rightarrow$ **Jägerkleister**, *Jack Daniel's* $\rightarrow$ **Mack Damion's**, *Corona* $\rightarrow$ **Caronas**, *Budweiser* $\rightarrow$ **Budweicher**, *Smirnoff* $\rightarrow$ **Schmirnoffski**).
2.  **Logo Redesign:** Any trademarked logo symbols are replaced by legally distinct parodies that play on the name (e.g., a grin with a foam moustache for *Grinness*, two cloned sheep for *Heineklon*) [cite: 14].
3.  **Modified Flags:** Flag color configurations and geometric splits are altered to avoid copying official corporate flags while maintaining the iconic color association.

All brand parameters are decoupled into the external configuration file `sponsors-parody.json` (as described in the Sponsors & Audio Specification).

---

## 3. Emulated Atari ST Video Hardware (Shifter)

The game graphics are rendered to a single HTML5 `<canvas>` element. Rather than using modern high-resolution techniques, the rendering engine software-emulates the limitations of the **Atari ST Shifter video chip** [cite: 1457]:

### A. Resolution Splits & Display Modes
*   **Active Disciplines:** Rendered in **Atari Low-Res Mode (320x200 pixels)**. This mode allows up to 16 simultaneous colors from the global 512-color hardware palette [cite: 1457].
*   **UI, Menus & Tables:** Rendered in **Atari Medium-Res Mode (640x200 pixels)**. This mode limits the display to 4 simultaneous colors, ensuring extremely crisp and readable pixel-art text [cite: 1457, 1460].

### B. Hardware Raster-Interrupt Emulation (Palette-Splits)
To break the 16-color barrier on a single screen without introducing graphical artifacts, the renderer simulates horizontal scanline raster interrupts [cite: 1457, 1458]:
1.  During each frame's redraw loop, the `CanvasRenderingContext2D` pixel buffer (`ImageData`) is compiled row-by-row.
2.  For each individual vertical row (Y-coordinate), the active 16-color lookup table is dynamically swapped (palette-splitting) [cite: 1459, 1460].
3.  This allows smooth color gradients (e.g., copperbars in the background or smooth liquid fills in beer mugs) while strictly keeping only 16 colors active per row [cite: 1459, 1460].

### C. Pillarbox Flicker-Masking
On physical Atari hardware, shifting palette colors in the middle of a scanline causes a visible flicker [cite: 1461].
*   The game emulates this by rendering in a **4:3 aspect-ratio box (Pillarbox)** inside the modern browser window, leaving black side borders [cite: 1461].
*   The virtual electron beam performs the color palette change inside the black border area *before* reaching the active 320px image viewport [cite: 1461].
*   By setting the first color register of every scanline palette to `#000` (black), the hardware color transition remains completely invisible to the player [cite: 1461].

---

## 4. WebAudio YM2149 Chiptune Sound Synthesis

The game completely avoids external audio files. The music comes from a software model of the **Yamaha YM2149** (the sound chip of the Atari ST); the sound effects are built from Web Audio nodes.

### A. Chip and Replayer
*   **`js/audio/Ym2149.js`:** three square-wave voices, one noise generator, one envelope generator, the measured logarithmic DAC, plus "SID voice" (timer-switched volume) and digidrums. It runs 8x oversampled and knows nothing about Web Audio.
*   **`js/audio/YmReplayer.js`:** reads a track from `data/music/` and writes the chip's registers 50 times a second, the way an ST replay routine does: melody on voice A, second voice or chord arpeggio on B, bass, offbeat chords and drums on C.
*   **`js/audio/MusicPlayer.js`:** streams the rendered sound in pieces of 0.1 s, two seconds ahead of the speakers. The audio thread only ever plays ready-made buffers, so weak phones keep up. `setPace()` makes a song faster or slower while it plays, without changing its pitch; an event that uses it starts the song with a short `lookAhead`, or the change is heard two seconds late (Finger Pull). A song started with `muffled` comes through the canvas of the tent, and `setMuffled()` opens or shuts it at once (Can Stab).

### B. Drunken Anthem Engine ("Lall-Effekt")
During the medal ceremony, the player's customized national chiptune anthem is synthesized [cite: 349]. If the winning player's character has a high **Promillewert (BAC)**, two real-time audio distortions are introduced to simulate a drunken performance [cite: 349]:
1.  **Pitch Bending:** every note is a little out of tune, slides up and then sags, creating an amusingly slurring tone [cite: 349].
2.  **Speed Bending (Tempo Stumbling):** the song is stretched and its notes wobble in length, a performance that stumbles, hesitates, and drags behind the beat.
