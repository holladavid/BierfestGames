# Atari ST Drinking Games (`v0.3.0`)

A turn-based retro party game inspired by the golden era of Epyx classics like *Summer Games*, *Winter Games*, and *World Games* — rebuilt in crisp **320x200 Atari ST pixel style** right in your browser. Zero build step needed, zero external audio files, playable on **desktop (keyboard, mouse, gamepad)** and **phones/tablets (touch)**, with up to **8 players** on one screen!

> **Heads-up:** `v0.3.0` is our big **Audio, Anthems & Chug Siphon v2** release! Every parody sponsor now has its own full 32-beat looping 4-channel YM2149 anthem, there's a live CRT-oscilloscope **Jukebox**, *Chug Siphon* got a real swallow-rhythm overhaul with sloshing beer waves, a growing beer belly, and an elk-roar burp — and Dieter finally ditched his "FFP-mask" beard for a proper Bavarian *Rauschebart*.

---

## What's Working Right Now (`v0.3.0`)

* **Atari ST Style Engine (`320x200`):** Double-buffered HTML5 Canvas, 9-bit RGB palette helpers, stepped horizontal raster copperbars, checkerboard dither spotlights, and CRT scanlines.
* **Upgraded Procedural YM2149 / SID-Inspired Audio:**
  * Pure WebAudio API synthesis with exact Fourier `PeriodicWave` pulse widths (`12.5%`, `25%`, `50%`), gentle 16-step `WaveShaper` retro warmth, `DynamicsCompressor` limiter, stereo panning, and a warm slapback echo send bus.
  * Regional instruments (`whistle` with grace cuts, `accordion`, `horn`/`brass`, `trumpet`, `banjo`/`pluck`, tremolo `balalaika`, `marimba`, bowed `erhu`) + percussion (`kick`, `snare`, `hat`, `shaker`, `rim`, `woodblock`, `clap`, shimmering **`gong`**).
  * Groove engine with per-song swing, beat velocity accents, Chorus energy boosts, **1-channel chip arpeggios**, and an in-note **drunken "Lall-Effekt"**.
  * Built-in `AnalyserNode` (live FFT spectrum + time-domain oscilloscope waveform) and a global **Mute toggle** (`M` key or top-right button — safe while typing player names!).
* **8 Full Looping Sponsor Anthems (100% GEMA-Free):**
  * **Grinness:** Irish pub reel (`whistle` + lute + bagpipe fifth drone under Chorus)
  * **Heineklon:** Original Dutch carnival march (`accordion` + brass + claps)
  * **Jagerkleister:** Original Alpine hunting march + yodel-leap Chorus (`horn` + `woodblock`)
  * **Mack Damion's No.8:** *Oh! Susanna* (1848 public domain, country `banjo` shuffle)
  * **Caronas Extra:** *La Cucaracha* (19th-c. traditional, dual mariachi `trumpet` + shakers)
  * **Budweicher:** *When Johnny Comes Marching Home* (1863 public domain, parade march + fife)
  * **Schmirnoffski:** *Kalinka* (Larionov, d. 1889, tremolo `balalaika` + accelerating **`accelerando`**!)
  * **Tyger Brew:** Original Asian pentatonic festival (`erhu` + `marimba` + lion-dance **`gong`**!)
* **YM2149 Jukebox (`J` key or button on Title Screen):** Browse all 10 tracks (8 anthems + *Bierzelt Polka* + *Drunken Sailor*) with a live green CRT oscilloscope, 16-band FFT spectrum, waving flags, live `VERSE`/`CHORUS` tags, **`BAC 0.0–3.0`** Lall-Mode toggle, and 6 clickable/tappable SFX pads (`1–6`).
* **Mobile-First Touch & Desktop Mouse Support:** Dedicated retro `A / START / B` buttons on touch devices (dynamic labels incl. `HOLD` during Chug Siphon swallowing), portrait & landscape layouts, native mobile keyboard bar (`font-size: 16px`, no iOS zoom), multi-touch 1-frame tap latch, direct WebAudio unlock, and full desktop left-click mouse support.
* **Interactive Bierzelt Opening Ceremony:** Bavarian march polka, 12-frame Lederhosen athlete, Dirndl cheerleader tracking him left-to-right, timing-bar keg tap, pouring Masskrug, Tusch fanfare, chasing rafter lights, dithered spotlights, crowd mugs, and beer-vs-Dirndl finale gag.
* **Boot & Demoscene Title Screen:** Centered TOS-style boot loader (`v0.3.0`) with checks & 20-block bar; title screen with parallax starfield, stepped copperbars, metallic 5x7 bitmap logo, beer mugs, clickable **`JUKEBOX [J]`** pill, and scrolltext.
* **8-Player Pass-and-Play Lobby:** 2x4 roster with mini flags, text-safe typing, retro grid, direct canvas hitboxes, optional `START!` return menu, interactive `DELETE` mode, live 9-bit palette swap, waving `48x24` flags + `16x16` parody logos, Chorus-start looping anthem preview, and a real **8-band FFT equalizer**.
* **Event 1 — Chug Siphon v2.1 (*Trichter-Exen*):**
  * Alternate `A`/`B` around a smooth **Swallow Phase** (red `HOLD` lockout -> green `OK!` boost -> safe open). Pressing ANY button during `HOLD` triggers coughing (`1.25s` penalty).
  * Progressive curve from `0%` to `100%` (variable swallow times, heartbeat kick, 2 telegraphed **`BUBBLE!`** traps in the final 30%, subtle player `BAC` jitter).
  * Multi-harmonic sloshing **beer waves** + splash droplets, seamless steel/brass funnel-to-hose clamp collar, **progressively swelling beer belly**, and a guttural WebAudio **Elk-Roar MEGA BURP** + relieved C-major victory jingle (`2.55s` pause before the score card!).
* **Animated 3-Judge Scoring Panel:** Refined 16-color `I8` portraits (`Clara` 35%, `Dieter` 35% with shaggy *Rauschebart*, `Svetlana` 30% in crimson velvet Dirndl), sequential desk scorecards, mood particles, card-flip/cheer/sad-trombone SFX. See [`doc/drinking-games-judges.md`](./doc/drinking-games-judges.md).
* **Festive Standings & Epyx-Style Victory Podium:** Pixel-aligned scoreboard with medals, confetti, and leader breakdown; twilight podium with top 3 athletes, waving flag hoist to full looping `VERSE -> CHORUS` anthems, bass-reactive horizon glow, fireworks, camera clicks, and `[B]` **`+0.8‰`** Lall-Test!

---

## Controls

| Action | Keyboard | Desktop Mouse | Mobile Touch | Gamepad |
| :--- | :--- | :--- | :--- | :--- |
| Left / Button A / Rematch / Prev | `A` or `Left Arrow` | Left-click left half / button | `#btn-touch-a` or tap left half | D-Pad Left / Button A |
| Right / Button B / Lobby / Next / `+0.8‰` | `D`, `B`, or `Right Arrow` | Left-click right half / button | `#btn-touch-b` or tap right half | D-Pad Right / Button B |
| Start / Confirm / Tap / Continue | `Space` or `Enter` | Left-click canvas / button | `#btn-touch-start` or tap canvas | Start / Button X |
| Open Jukebox (Title Screen) | `J` | Click `JUKEBOX [J]` | Tap `JUKEBOX / SFX` | — |
| Mute / Unmute Audio | `M` | Click `SFX: ON` / `MUTE` | Tap `SFX: ON` / `MUTE` | — |
| Jukebox SFX Pads | `1`–`6` | Click pad | Tap pad | — |
| Cancel (Lobby / Jukebox) | `Esc` | Click cancel / `EXIT` | Virtual `CANCEL` / `EXIT` | — |

See [`doc/drinking-games-ui-ux-guidelines.md`](./doc/drinking-games-ui-ux-guidelines.md) for the full control matrix.

---

## Quick Start (Local Dev)

### Option 1: VS Code Live Server (great for Wi-Fi phone testing!)
1. Open the repo folder in VS Code.
2. Start **Live Server** (configured in `.vscode/settings.json` for port **`5501`**).
3. Open `http://127.0.0.1:5501` in your browser (or your machine's local IP with `:5501` on your phone).

### Option 2: Vite Dev Server
```bash
npm install
npm run dev
```

---

## Regenerating Pixel-Art Spritesheets (Zero Dependencies)

```bash
node tools/generate_athlete_sheet.mjs   # 12-frame Bavarian athlete (192x144)
node tools/generate_dirndl_sheet.mjs    # 6-frame Dirndl cheerleader (192x48)
node tools/generate_judges_sheet.mjs    # 9-frame judges panel (144x192, 16 colors)
```

---

## Project Layout

```text
drinking-games/
├── index.html                        # 320x200 canvas, mute button, mobile touch & name bars
├── css/retro.css                     # 16:10 pixel-crisp scaling & responsive layouts
├── data/
│   ├── sponsors.json                 # 8 parody sponsors, palettes & anthem_file links
│   └── music/
│       ├── bierzelt_polka.json       # Opening ceremony march polka
│       ├── intro_theme.json          # Drunken Sailor classic
│       └── anthems/                  # 8 full 32-beat 4-channel sponsor anthems
├── assets/gfx/                       # Backgrounds & I8 spritesheets + Aseprite JSONs
├── tools/                            # Zero-dependency Node spritesheet generators
├── js/
│   ├── audio/                        # ChiptuneSynth.js, MusicPlayer.js
│   ├── core/                         # App.js, AssetLoader.js, GameLoop.js, StateMachine.js
│   ├── disciplines/                  # BaseDiscipline.js, ChugSiphon.js (+ placeholders)
│   ├── input/                        # UnifiedInput.js
│   ├── render/                       # AtariRenderer.js, AthleteAnimator.js
│   └── ui/                           # Intro, Lobby, Jukebox, Scoring, VictoryPodium
└── doc/
    ├── drinking-games-*.md           # Specs incl. judges & UI/UX guidelines
    └── releases/                     # Release notes, PR docs & HOWTO-release.md
```

---

## Docs & Specs

* [`doc/drinking-games-judges.md`](./doc/drinking-games-judges.md) — Clara, Dieter & Svetlana design, animations & scoring formulas
* [`doc/drinking-games-ui-ux-guidelines.md`](./doc/drinking-games-ui-ux-guidelines.md) — desktop, mouse, mobile & gamepad UX rules
* [`doc/drinking-games-architecture.md`](./doc/drinking-games-architecture.md) — overall architecture & Atari ST Shifter notes
* [`doc/drinking-games-disciplines.md`](./doc/drinking-games-disciplines.md) — specs for all 4 planned disciplines
* [`doc/drinking-games-sponsors-audio.md`](./doc/drinking-games-sponsors-audio.md) — parody branding rules & YM2149 Lall-Effekt
* [`doc/drinking-games-spritesheet-rules.md`](./doc/drinking-games-spritesheet-rules.md) — Aseprite JSON & pivot guidelines
* [`doc/drinking-games-programming-conventions.md`](./doc/drinking-games-programming-conventions.md) — code style & Conventional Commits
* [`doc/releases/HOWTO-release.md`](./doc/releases/HOWTO-release.md) — step-by-step release process

---

## What's Next (Roadmap)

* **Discipline 2:** `BalanceHold.js` (*Masskrug-Stemmen*)
* **Discipline 3:** `BottleFlip.js` (*Kronkorken-Flippen*)
* **Discipline 4:** `StumbleRun.js` (*Schlangenlinien-Lauf* with BAC-driven input lag)
* Event selector (`DISCIPLINE_SELECT`) & multi-event championship standings
* Custom `8x8` pixel bitmap font across UI menus
* GitHub Actions CI & GitHub Pages deploy (`.github/workflows/ci.yml`)

---

## License & Parody Note

All sponsor names, logos, and flags are tongue-in-cheek parodies, and all music tracks are either public-domain traditional folklore or original compositions. Licensed under the team's repository terms (see `package.json`).