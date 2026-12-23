# Atari ST Drinking Games (`v0.2.0`)

A turn-based retro party game inspired by the golden era of Epyx classics like *Summer Games*, *Winter Games*, and *World Games* — rebuilt in crisp **320x200 Atari ST pixel style** right in your browser. Zero build step needed, zero external audio files, playable on **desktop (keyboard, mouse, gamepad)** and **phones/tablets (touch)**, with up to **8 players** on one screen!

> **Heads-up:** `v0.2.0` builds on our first playable slice with full **mobile touch controls**, **native phone keyboard input**, **desktop mouse clicks**, refined judges pixel art, and a polished standings board. Three more disciplines are next on the roadmap!

---

## What's Working Right Now (`v0.2.0`)

* **Atari ST Style Engine (`320x200`):** Double-buffered HTML5 Canvas, 9-bit RGB palette helpers, stepped horizontal raster copperbars, checkerboard dither spotlights, and CRT scanlines.
* **100% Procedural YM2149 Audio:** Pure WebAudio API chiptune synth & tracker (square waves + filtered noise drums, flat/sharp notes, sample-accurate loops, clean instant stop, gesture-safe unlock on iOS/Android) — no `.mp3`, `.wav`, or `.mod` files anywhere.
* **Mobile-First Touch & Desktop Mouse Support:**
  * Dedicated chunky retro touch buttons (**`A`**, **`START`**, **`B`**) appear automatically on touch devices (below the canvas in portrait, compact translucent bar in landscape) while staying hidden on desktop.
  * Dynamic context-sensitive button labels (`SKIP | TAP KEG`, `< | PICK | >`, `A | — | B`, `REMATCH | PODIUM | LOBBY`, `REMATCH | LOBBY | +0.8‰`).
  * Multi-touch `pointerId` tracking + 1-frame tap latch so rapid alternating taps never drop.
  * Native mobile keyboard bar (`font-size: 16px`, no iOS auto-zoom) for fast name entry in the lobby.
  * Left-click **desktop mouse** support directly on menus, lobby buttons/grid, and split `A`/`B` gameplay (without popping up mobile buttons).
* **Interactive Bierzelt Opening Ceremony:** Bavarian march polka, a 12-frame Lederhosen athlete, a cheering/clapping Dirndl lady who looks left while he enters and turns right once he passes her, a timing-bar keg tap (1–3 tries or auto-tap fallback), pouring Masskrug, Tusch fanfare, chasing rafter lights, dithered spotlights, crowd mugs, and a beer-vs-Dirndl double-take gag.
* **Boot & Demoscene Title Screen:** Centered TOS-style boot loader (`v0.2.0`) with system checks and a 20-block segmented progress bar, followed by a title screen with parallax starfield, stepped copperbars, metallic 5x7 bitmap logo, flanking pixel beer mugs, and scrolltext.
* **8-Player Pass-and-Play Lobby:**
  * 2x4 roster with mini flags, text-safe keyboard typing, retro on-screen character grid, AND direct canvas tap/click hitboxes.
  * Optional return menu (`START!` pre-selected) and interactive **Delete Player** mode (blinking red highlight in the roster + `CANCEL` / `ESC`).
  * **8 trademark-safe parody sponsors:** *Grinness*, *Heineklon*, *Jagerkleister*, *Mack Damion's No.8*, *Caronas Extra*, *Budweicher*, *Schmirnoffski*, and *Tyger Brew* — each with a live 9-bit palette swap, waving `48x24` flag, custom `16x16` parody logo, and 3-channel chiptune anthem preview.
* **Event 1 — Chug Siphon (*Trichter-Exen*):** Built on `BaseDiscipline` (`IDiscipline`). Alternate `A`/`B` cleanly to drain `1.50 L` as fast as possible! Double-tapping or frantic slamming triggers a coughing choke penalty (`1.35s` + beer spray). Adds `+0.4` promille (BAC) for later drunk effects.
* **Animated 3-Judge Scoring Panel:** Custom 16-color `I8` spritesheet (`144x192`, 9 frames) for **Clara** (35%, rhythm), **Dieter** (35%, power & beer spirit — bonus at `>= 0.8` BAC), and **Svetlana** (30%, icy critic). Sequential desk scorecards keep Tracht & Dirndl outfits unobstructed!
* **Festive Event Standings:** Pixel-aligned scoreboard with Bavarian pennants, brass rivets, zebra rows, medals, confetti, leader trophy strip with judge breakdown (`C / D / S`), and clean `1 PLAYER` / `X PLAYERS` grammar.
* **Epyx-Style Victory Podium:** Stepped twilight sky, top 3 athletes & medals, waving sponsor flag hoisting to a double-length anthem, fireworks, camera flashes, and the real-time **drunken "Lall-Effekt"** — hit **`B`** (or `+0.8‰` on mobile) to cycle demo BAC (`0.0` to `3.0‰`) and hear the anthem get sloppier!

---

## Controls

| Action | Keyboard | Desktop Mouse | Mobile Touch | Gamepad |
| :--- | :--- | :--- | :--- | :--- |
| Left / Button A / Rematch | `A` or `Left Arrow` | Left-click left half / button | `#btn-touch-a` or tap left half | D-Pad Left / Button A |
| Right / Button B / Lobby / `+0.8‰` | `D`, `B`, or `Right Arrow` | Left-click right half / button | `#btn-touch-b` or tap right half | D-Pad Right / Button B |
| Start / Confirm / Tap / Continue | `Space` or `Enter` | Left-click canvas / button | `#btn-touch-start` or tap canvas | Start / Button X |
| Type Name (Lobby) | Physical keyboard | Click name box or grid | Native keyboard bar (`#mobile-name-bar`) or tap grid | Grid navigation |
| Cancel (Lobby add/delete) | `Esc` | Click cancel / lower card | Virtual `CANCEL` | — |

See [`doc/drinking-games-ui-ux-guidelines.md`](./doc/drinking-games-ui-ux-guidelines.md) for the full screen-by-screen control matrix.

---

## Quick Start (Local Dev)

### Option 1: VS Code Live Server (also great for phone testing on Wi-Fi!)
1. Open the repo folder in VS Code.
2. Start **Live Server** (pre-configured in `.vscode/settings.json` for port **`5501`**).
3. Open `http://127.0.0.1:5501` in your browser (or your machine's local IP with `:5501` on your phone) and tap/press `START` once loaded.

### Option 2: Vite Dev Server
```bash
npm install
npm run dev