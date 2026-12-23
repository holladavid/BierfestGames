# Drinking Games — UI/UX & Multi-Device Control Guidelines (`v0.2.0`)

This document defines the binding UI/UX and input design standards for *Atari ST Drinking Games* across **Desktop (Keyboard + Mouse)**, **Mobile (Portrait & Landscape Touch)**, and **Gamepad**. Every existing screen and every future discipline (`BalanceHold`, `BottleFlip`, `StumbleRun`, etc.) must follow these rules so the game stays effortless to pick up — true to the *Epyx Summer Games* spirit of **"Easy to Learn, Hard to Master"**.

---

## 1. Core UX Principles

1. **Two Actions + Start (`BUTTON_A`, `BUTTON_B`, `START`):** Gameplay is always playable with just two action inputs plus a confirm/start action. No complex combos or hidden magic keys.
2. **Zero Dead Ends:** Every screen must clearly communicate how to proceed, go back, or cancel — regardless of whether the player uses a keyboard, mouse, phone, or controller.
3. **Never Show Irrelevant Control Hints:** Desktop users see `SPACE` / `ENTER` / `[A]` / `[D]` / `ESC`. Mobile touch users (`input.isMobileMode()`) see `TAP`, `START`, `HIT!`, `PICK`, `OK`, or `< / >` — never keyboard keys that do not exist on a phone.
4. **Pixel-Crisp Clarity First:** All scenes live inside the `320x200` (`16:10`) Atari ST canvas using integer coordinates (`Math.floor()`). UI elements must never overlap active characters, sprites, or key props.
5. **Instant Feedback & Transition Safety:** Every interaction gives immediate visual/audio feedback. Screen transitions enforce a short `actionLock` (`0.16s–0.55s`) so held keys or frantic ending taps never skip the next screen accidentally.

---

## 2. Unified Input Architecture (`js/input/UnifiedInput.js`)

All physical input devices map onto three virtual actions with edge detection (`isJustPressed` vs. `isPressed`):

| Virtual Action | Keyboard | Desktop Mouse | Mobile Touch | Gamepad API |
| :--- | :--- | :--- | :--- | :--- |
| **`BUTTON_A`** | `A`, `ArrowLeft` | Left-click left half of canvas (or direct hitbox) | `#btn-touch-a` or tap left half of canvas | D-Pad Left / Button A (`0`) / Left Stick `< -0.5` |
| **`BUTTON_B`** | `D`, `B`, `ArrowRight` | Left-click right half of canvas (or direct hitbox) | `#btn-touch-b` or tap right half of canvas | D-Pad Right / Button B (`1`) / Left Stick `> +0.5` |
| **`START`** | `Space`, `Enter` | Left-click canvas in `canvasMode: 'start'` (or direct hitbox) | `#btn-touch-start` or tap canvas in `canvasMode: 'start'` | Start (`9`) / Select (`8`) / Button X (`2`) |

### Mandatory Input Rules
* **Direct Audio Unlock (`onUserGesture`):** `synth.resume()` MUST be triggered synchronously inside real `pointerdown` / `keydown` handlers so WebAudio unlocks reliably on iOS Safari and Android Chrome.
* **Mouse vs. Touch Separation:**
  * Left mouse clicks (`e.pointerType === 'mouse'`, `e.button === 0`) trigger canvas actions and `onCanvasTap(vx, vy)` just like touch.
  * Mouse clicks MUST **never** call `markTouchActive()`, keeping `#mobile-controls` and `#mobile-name-bar` hidden on desktop.
* **1-Frame Tap Latch (`pendingPulse`):** Fast taps that start and end between two `requestAnimationFrame` ticks are latched for one `update()` cycle so rapid alternating taps (e.g., *Chug Siphon*) are never dropped.
* **Multi-Touch Pointer Tracking:** Touch buttons track active `pointerId`s in a `Set` with `setPointerCapture()`, enabling true simultaneous two-thumb input without stuck buttons or 300ms click delays.
* **Text Entry Protection (`textEntryMode`):** While typing a player name in the Lobby, physical keyboard action bindings (`A`, `D`, `B`, `Space`, `Enter`, arrows) are suppressed so names like `ANNA`, `BOB`, or `DAVE` never trigger navigation. Listeners also ignore events whose target is an `<input>` element to avoid double entry.
* **Direct Canvas Hitboxes (`onCanvasTap(vx, vy)`):** Coordinates are normalized into virtual `320x200` space. If a screen handles the hit directly and returns `true`, `UnifiedInput` suppresses the fallback `BUTTON_A` / `BUTTON_B` / `START` pulse.

---

## 3. Responsive Layout Rules (`index.html`, `css/retro.css`)

### A. Desktop (`pointer: fine` & `hover: hover`, mouse/keyboard)
* Centered `16:10` canvas scaled up cleanly with `image-rendering: pixelated`.
* `cursor: pointer` indicates interactive canvas surfaces.
* `#mobile-controls` and `#mobile-name-bar` stay hidden (`display: none`).
* Physical keyboard, mouse clicks on canvas, and connected gamepads all work simultaneously.

### B. Mobile Portrait (`pointer: coarse`, `hover: none`, or `body.mobile-active`)
* Uses `100dvh` and `viewport-fit=cover` with `env(safe-area-inset-*)` padding (handles notches & home bars).
* Canvas fills viewport width (`max-height: calc(100dvh - 118px)`), leaving room beneath for tactile controls.
* **`#mobile-controls`:** 3 chunky retro Atari-styled buttons (`min-height: 68px`) placed directly in the black space below the canvas — never covering the pixel art.
* **`#mobile-name-bar`:** Replaces `#mobile-controls` during Lobby `NAME` entry (`body.name-entry-active`). Uses **`font-size: 16px`** on `<input>` to prevent iOS Safari auto-zoom on focus.
* `touch-action: manipulation` / `none`, `user-select: none`, and `overscroll-behavior: none` prevent accidental pinch-zoom, double-tap zoom, text selection, and pull-to-refresh.

### C. Mobile Landscape (`orientation: landscape` and `max-height: 520px`)
* Canvas expands to full height (`100dvh`, `16:10` aspect ratio), preserving clean pillarbox borders.
* `#mobile-controls` docks as a compact translucent bar (`min-height: 46px`, `opacity: 0.86`, `pointer-events: none` container so the canvas remains tappable behind gaps).
* `#mobile-name-bar` docks centered at the bottom edge so the native keyboard sits cleanly beneath it.

---

## 4. Screen-by-Screen Control & Label Matrix

`App.updateMobileControls()` acts as the **single source of truth** for `canvasMode` and dynamic mobile button labels:

| State / Sub-State | `canvasMode` | Button `A` | Button `START` | Button `B` | Direct Canvas Click / Tap |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **`BOOT` (loading)** | `'start'` | `...` *(dim)* | `LOADING` *(dim)* | `...` *(dim)* | None |
| **`BOOT` (ready)** | `'start'` | `—` *(dim)* | **`START`** | `—` *(dim)* | Anywhere advances to Intro |
| **`INTRO` (entrance)** | `'split'` | `SKIP` | **`TAP KEG`** | `SKIP` | Anywhere jumps to keg tap |
| **`INTRO` (`TAP_CHALLENGE`)** | `'split'` | **`SWING`** | **`SWING!`** | **`SWING`** | Anywhere swings mallet |
| **`INTRO` (`FOUNTAIN`/`FINALE`)** | `'start'` | `—` *(dim)* | **`ENTER`** | `—` *(dim)* | Anywhere enters Start Screen |
| **`START_SCREEN`** | `'start'` | **`PLAY`** | **`START`** | **`PLAY`** | Anywhere enters Lobby |
| **`LOBBY` (`NAME`)** | `'split'` | **`<`** | **`OK`** | **`>`** | Tap name box → keyboard (mobile); tap grid keys directly |
| **`LOBBY` (`SPONSOR`)** | `'split'` | **`<`** | **`PICK`** | **`>`** | Left/right sides cycle; center locks in sponsor |
| **`LOBBY` (`NEXT`)** | `'split'` | **`<`** | **`OK`** | **`>`** | Tap `+ ADD P<n>`, `DEL PLAYER`, or `START!` directly |
| **`LOBBY` (`DELETE`)** | `'split'` | **`<`** | **`OK`** | **`>`** | 1st tap highlights player, 2nd tap deletes; lower card cancels |
| **`PLAYING` (`INTRO`/`FINISHED`)** | `'start'` | `—` *(dim)* | **`START` / `NEXT`** | `—` *(dim)* | Anywhere starts/continues |
| **`PLAYING` (`COUNTDOWN`)** | `'split'` | `WAIT` *(dim)* | `—` *(dim)* | `WAIT` *(dim)* | Ignored |
| **`PLAYING` (active *Chug Siphon*)** | `'split'` | **`A`** | `—` *(dim)* | **`B`** | Left half = `A`, right half = `B` |
| **`JUDGES_SCORING`** | `'start'` | `—` *(dim)* | **`REVEAL` / `NEXT`** | `—` *(dim)* | Fast-forwards reveal / continues |
| **`SUMMARY`** | `'split'` | **`REMATCH`** | **`PODIUM`** | **`LOBBY`** | Left = Rematch, Right = Lobby |
| **`PODIUM`** | `'split'` | **`REMATCH`** | **`LOBBY`** | **`+0.8‰`** | Left = Rematch, Right = `+0.8‰` Lall-Test |

---

## 5. Visual Design, Readability & Typography Rules

1. **High Contrast Over Animated Backgrounds:** Always wrap text sitting over copperbars or textured pixel scenes in dark plates (`rgba(0, 0, 0, 0.84–0.94)`) or thick solid `#000000` outlines + drop shadows.
2. **Safe Small-Font Characters:** At `6px–8px` canvas monospace, avoid fragile Unicode symbols (`‰`, `◀`, `▶`, emojis). Prefer clean ASCII (`< / >`, `PERMILLE`, `BAC`, `[*]`, `>>>`). Standard Unicode (`‰`) is fine on crisp HTML touch buttons.
3. **Aligned Tabular Data:** Never align scoreboard columns with manual spaces inside a single string. Define one shared column-coordinate object (`col = { ... }`) and use `textAlign: 'right'` for numeric columns (`TIME`, `SCORE`, `BAC`, `ERR`).
4. **Always-Readable Blinking Prompts:** Alternate between bright primary and dimmer shade (e.g., `#00FF00` ↔ `rgb(0, 146, 36)`) rather than toggling completely invisible.
5. **Consistent Semantic Color Coding:**
   * **Good / Ready / High Score (`>= 8.0`):** Bright Atari green (`[0, 7, 1]` / `#00FF00`)
   * **Primary / Highlight / Medium Score (`5.0–7.9`):** Gold / Amber (`[7, 6, 1]` / `[7, 5, 0]`)
   * **Warning / Penalty / Low Score (`< 5.0`):** Red (`[7, 0, 0]` / `[7, 2, 2]`)
   * **Disabled / Wait Controls:** Dimmed (`opacity: 0.35`, `#555555`)
6. **Subtle Tactile Polish:** Gentle haptic tick (`navigator.vibrate?.(8)`) on mobile button press (silently skipped where unsupported).

---

## 6. Lobby & Multi-Player UX Standards

* **No Forced Registration on Return:** Returning to the Lobby with `>= 1` player opens the **`NEXT`** hub with **`START!`** pre-selected so groups can immediately rematch, add players, or delete anyone.
* **Safe Deletion:** Deleting a player uses an explicit blinking red target highlight in the `2x4` roster plus a `CANCEL` option (`ESC` on desktop). Deleting the final player seamlessly returns to `NAME` entry.
* **Full 8-Player Parity:** Always keep **8 unique parody sponsors** available so a full lobby can assign distinct colors, flags, and anthems to every player.

---

## 7. Checklist for Every New Screen or Discipline

Before merging a new discipline (e.g., `BalanceHold.js`, `BottleFlip.js`, `StumbleRun.js`):

- [ ] Extends `BaseDiscipline` (`IDiscipline`) and outputs `{ player_id, raw_value, unit, calculated_score, mistakes/chokes, promille_added }`.
- [ ] Playable using **only `BUTTON_A`, `BUTTON_B`, and `START`** across Keyboard, Mouse, Touch, and Gamepad.
- [ ] Registered in `App.updateMobileControls()` with accurate `canvasMode` and dynamic button captions for every sub-phase (`INTRO`, `COUNTDOWN`, `PLAYING`, `FINISHED`).
- [ ] Canvas copy switches cleanly via `isMobileMode()` (no `SPACE`/`ENTER`/`[D]` hints on touch devices).
- [ ] Full canvas buffer cleared every frame (no ghost pixels at boundaries or animated crowds).
- [ ] Short `actionLock` (`0.3s–0.45s`) after `INTRO` and `FINISHED` phases so frantic taps never skip results.
- [ ] Smoke-tested on Desktop (keyboard + mouse) and Mobile (portrait + landscape, iOS Safari / Android Chrome).