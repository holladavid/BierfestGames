# Atari ST Drinking Games (`v0.1.0`)

A turn-based retro party game inspired by the golden era of Epyx classics like *Summer Games*, *Winter Games*, and *World Games* — rebuilt in crisp **320x200 Atari ST pixel style** right in your browser. Zero build step needed, zero external audio files, and up to **8 players** on one screen!

> **Heads-up:** `v0.1.0` is our first playable vertical slice! You can run the full loop from the interactive Bierzelt opening ceremony all the way to the drunken medal ceremony, with **Chug Siphon** (*Trichter-Exen*) as our first playable event. Three more disciplines are on the roadmap.

---

## What's Working Right Now (`v0.1.0`)

* **Atari ST Style Engine (`320x200`):** Double-buffered HTML5 Canvas, 9-bit RGB palette helpers, stepped horizontal raster copperbars, checkerboard dither spotlights, and CRT scanlines.
* **100% Procedural YM2149 Audio:** Pure WebAudio API chiptune synth & tracker (square waves + filtered noise drums, flat/sharp notes, sample-accurate loops, clean instant stop) — no `.mp3`, `.wav`, or `.mod` files anywhere.
* **Interactive Bierzelt Opening Ceremony:** Bavarian march polka, a 12-frame Lederhosen athlete, a cheering/clapping Dirndl lady who tracks him across the stage, a timing-bar keg tap (1–3 tries or auto-tap fallback), pouring Masskrug, Tusch fanfare, chasing rafter lights, sweeping spotlights, and a cheeky beer-vs-Dirndl double-take gag.
* **Demoscene Title Screen:** Parallax starfield, stepped copperbars, chunky metallic 5x7 bitmap logo, flanking pixel beer mugs, and a classic bottom scroller.
* **8-Player Pass-and-Play Lobby:**
  * 2x4 roster with mini flags, text-safe keyboard typing, AND a retro on-screen grid (works great on touch/gamepad too).
  * Optional add, interactive **Delete Player** mode (highlights straight on the roster), and instant `START!` when returning from a match.
  * **8 trademark-safe parody sponsors:** *Grinness*, *Heineklon*, *Jagerkleister*, *Mack Damion's No.8*, *Caronas Extra*, *Budweicher*, *Schmirnoffski*, and *Tyger Brew* — each with a live 9-bit palette swap, waving `48x24` flag, custom `16x16` parody logo, and 3-channel chiptune anthem preview.
* **Event 1 — Chug Siphon (*Trichter-Exen*):** Alternate `A` / `B` cleanly to drain 1.50 L as fast as you can! Double-tapping or frantic slamming triggers a coughing choke penalty (`1.35s` + beer spray). Adds `+0.4` promille (BAC) to the player for later drunk effects.
* **Animated 3-Judge Scoring Panel:** Meet **Clara** (35%, loves clean rhythm), **Dieter** (35%, loves speed & gives a bonus at `>= 0.8` BAC), and **Svetlana** (30%, notoriously tough critic). Custom 16-color `I8` pixel-art portraits with sequential scorecard reveals, comments, and mood animations.
* **Festive Standings Board:** Aligned scoreboard with Bavarian pennants, medals, leader trophy strip, and judge breakdown (`C / D / S`).
* **Epyx-Style Victory Podium:** Stepped twilight sky, podium with top 3 athletes & medals, waving sponsor flag hoisting to a double-length anthem, fireworks, camera flashes, and the **real-time drunken "Lall-Effekt"** (tempo stumbling, pitch wobble, swaying winner, `"HIC!"` bubbles). Hit **`B`** on the podium anytime to add `+0.8` demo BAC and hear the anthem get sloppier!
* **Unified Input:** Keyboard (`A`/`D`/`B`, arrows, `Space`/`Enter`), split-screen Touch, and HTML5 Gamepad API.

---

## Controls

| Action | Keyboard | Touch | Gamepad |
| :--- | :--- | :--- | :--- |
| Left / Button A / Rematch | `A` or `Left Arrow` | Tap left half | D-Pad Left / Button A |
| Right / Button B / Lobby / `+0.8` Lall-Test | `D`, `B`, or `Right Arrow` | Tap right half | D-Pad Right / Button B |
| Start / Confirm / Tap Keg / Continue | `Space` or `Enter` | Tap both sides | Start / Button X |
| Cancel (Lobby add/delete) | `Esc` | Virtual `CANCEL` | — |

---

## Quick Start (Local Dev)

### Option 1: VS Code Live Server
1. Open the repo folder in VS Code.
2. Start **Live Server** (pre-configured in `.vscode/settings.json` for port **`5501`**).
3. Open `http://127.0.0.1:5501` in your browser and hit `Space` once loaded.

### Option 2: Vite Dev Server
```bash
npm install
npm run dev