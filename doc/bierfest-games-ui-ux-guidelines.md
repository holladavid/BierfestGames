# Bierfest Games — UI/UX & Multi-Device Control Guidelines (`v1.0.0`)

This document defines the binding UI/UX and input design standards for *Bierfest Games* across **Desktop (Keyboard + Mouse)**, **Mobile (Portrait & Landscape Touch)**, and **Gamepad**. Every existing screen and every future discipline must follow these rules so the game stays effortless to pick up — true to the *Epyx Summer Games* spirit of **"Easy to Learn, Hard to Master"**.

---

## 1. Core UX Principles

1. **Two Actions + Start (`BUTTON_A`, `BUTTON_B`, `START`):** Gameplay is always playable with just two action inputs plus a confirm/start action. No complex combos or hidden magic keys. A fourth action, `PAUSE`, is never needed to play.
2. **Zero Dead Ends:** Every screen must clearly communicate how to proceed, go back, or cancel — regardless of whether the player uses a keyboard, mouse, phone, or controller.
3. **Never Show Irrelevant Control Hints:** Desktop users see `SPACE` / `ENTER` / `[A]` / `[D]` / `ESC`. Mobile touch users (`input.isMobileMode()`) see `TAP`, `START`, `HIT!`, `PICK`, `OK`, or `< / >` — never keyboard keys that do not exist on a phone.
4. **Pixel-Crisp Clarity First:** All scenes live on a `320x200` (`16:10`) Atari ST stage using integer coordinates (`Math.floor()`). Wider screens show more beside it (section 3 D), never anything that is needed to play. UI elements must never overlap active characters, sprites, or key props.
5. **Instant Feedback & Transition Safety:** Every interaction gives immediate visual/audio feedback. Screen changes wipe for `0.25s` (`js/render/Transition.js`) while the new screen already takes input; result screens add a short `actionLock` (`0.16s–0.55s`) so held keys or frantic ending taps never skip them accidentally.

---

## 2. Unified Input Architecture (`js/input/UnifiedInput.js`)

All physical input devices map onto four virtual actions with edge detection (`isJustPressed` vs. `isPressed`):

| Virtual Action | Keyboard | Desktop Mouse | Mobile Touch | Gamepad API |
| :--- | :--- | :--- | :--- | :--- |
| **`BUTTON_A`** | `A`, `ArrowLeft` | Left-click left half of canvas (or direct hitbox) | Barrel `A`, `#btn-touch-a` or tap left half of canvas | D-Pad Left / Button A (`0`) / Left Stick `< -0.5` |
| **`BUTTON_B`** | `D`, `B`, `ArrowRight` | Left-click right half of canvas (or direct hitbox) | Barrel `B`, `#btn-touch-b` or tap right half of canvas | D-Pad Right / Button B (`1`) / Left Stick `> +0.5` |
| **`START`** | `Space`, `Enter` | Left-click canvas in `canvasMode: 'start'` (or direct hitbox) | `#btn-touch-start` or tap canvas in `canvasMode: 'start'` | Start (`9`) / Button X (`2`) |
| **`PAUSE`** | `Escape`, `P` | `#btn-pause` | `#btn-pause` | Select / Back (`8`) |

### Mandatory Input Rules
* **Everybody at Once (`canvasMode: 'many'`):** the phone lies on the table and the whole round hammers on it. Taps are counted one by one (`input.takeTaps()`), A and B are not pressed meanwhile. On a keyboard the left half pulls left and the right half right, by position and not by letter; only `Space`, `Enter`, `Esc` and `P` keep their jobs. The shortcuts `F` and `M` are off (`input.lettersTaken`), also for 1.5 s after it, and a screen that follows must not take the last taps for a "next".
* **Direct Audio Unlock (`onUserGesture`):** `synth.resume()` MUST be triggered synchronously inside real `pointerdown` / `keydown` handlers so WebAudio unlocks reliably on iOS Safari and Android Chrome.
* **Mouse vs. Touch Separation:**
  * Left mouse clicks (`e.pointerType === 'mouse'`, `e.button === 0`) trigger canvas actions and `onCanvasTap(vx, vy)` just like touch.
  * Mouse clicks MUST **never** call `markTouchActive()`, keeping `#mobile-controls` and `#mobile-name-bar` hidden on desktop.
* **1-Frame Tap Latch (`pendingPulse`, `keyPulse`):** Fast taps and key presses that start and end between two `requestAnimationFrame` ticks are latched for one `update()` cycle so rapid alternating taps (e.g., *Chug Siphon*) are never dropped.
* **No Stuck Buttons (`releaseAll`):** When the window loses focus or the tab is hidden, every held key and pointer is released, because the matching "up" event may never arrive.
* **Gamepads (`readPads`):** all connected ones count, in whichever slot they are; one that was unplugged often comes back in another. In a duel (`canvasMode: 'two'`) with two pads the first plays on the left and the second on the right, whatever is pressed on them. With one pad for two it is left and right on that pad.
* **Keys with Ctrl, Cmd or Alt** belong to the browser: no shortcut listens to them. Behind an open card (`menu.isOpen`) no shortcut works at all.
* **Title Screen:** a click or a tap is where it is. One of the small signs opens that one, anywhere else is `SIGN UP`, whatever the arrow keys have chosen.
* **Multi-Touch Pointer Tracking:** Touch buttons track active `pointerId`s in a `Set` with `setPointerCapture()`, enabling true simultaneous two-thumb input without stuck buttons or 300ms click delays.
* **Text Entry Protection (`textEntryMode`):** While renaming a player in the Lobby, physical keyboard action bindings (`A`, `D`, `B`, `Space`, `Enter`, arrows) are suppressed so names like `ANNA`, `BOB`, or `DAVE` never trigger navigation. Listeners also ignore events whose target is an `<input>` element to avoid double entry.
* **Direct Canvas Hitboxes (`onCanvasTap(vx, vy)`):** Coordinates are normalized into the `320x200` space of the stage; in the wings x is below `0` or above `319`. If a screen handles the hit directly and returns `true`, `UnifiedInput` suppresses the fallback `BUTTON_A` / `BUTTON_B` / `START` pulse.

---

## 3. Responsive Layout Rules (`index.html`, `css/retro.css`)

### A. Desktop (`pointer: fine` & `hover: hover`, mouse/keyboard)
* Centered canvas, as wide as the window (section D), scaled up cleanly with `image-rendering: pixelated`.
* `cursor: pointer` indicates interactive canvas surfaces.
* `#mobile-controls` and `#mobile-name-bar` stay hidden (`display: none`).
* Physical keyboard, mouse clicks on canvas, and connected gamepads all work simultaneously.

### B. Mobile Portrait (`pointer: coarse`, `hover: none`, or `body.mobile-active`)
* Uses `100dvh` and `viewport-fit=cover` with `env(safe-area-inset-*)` padding (handles notches & home bars).
* Canvas fills viewport width (`max-height: calc(100dvh - 118px)`), leaving room beneath for tactile controls.
* **`#mobile-controls`:** 3 chunky wooden buttons (`min-height: 68px`) placed directly in the black space below the canvas — never covering the pixel art.
* **`#mobile-name-bar`:** Replaces `#mobile-controls` while renaming a player (lobby mode `NAME`, `body.name-entry-active`). Uses **`font-size: 16px`** on `<input>` to prevent iOS Safari auto-zoom on focus.
* `touch-action: manipulation` / `none`, `user-select: none`, and `overscroll-behavior: none` prevent accidental pinch-zoom, double-tap zoom, text selection, and pull-to-refresh.
* **`#rotate-hint`:** Portrait phones (`max-width: 520px`, coarse pointer) see "Turn your phone sideways" once. `PLAY UPRIGHT` dismisses it; `TURN IT FOR ME` (where the browser can) goes to the full screen and locks it to landscape, which also helps people whose rotation is locked. Turning upright during a run pauses the game.

### C. Mobile Landscape (`orientation: landscape` and `max-height: 520px`)
* The picture fills the screen from edge to edge, on every screen of the game, and **everything is pressed in the picture itself**. `#mobile-controls` is not there (`view.thumbs` says so to whoever draws).
* **Events:** the barrels `A` and `B` stand out at the edges, under the thumbs, but clear of the camera (`env(safe-area-inset-*)`). Every tap in the left or right half counts as well, so nobody has to aim.
* **Menus:** whatever the `START` button does in portrait needs a place in the picture. In the lobby that is the `PICK >` pill at the bottom right; elsewhere a tap anywhere, or a button drawn on the canvas.
* `#mobile-name-bar` docks at the **top**: the native keyboard takes the bottom half, and the lobby's back button and hints live there.
* `SOUND` and full screen sit top right (`#corner`), `PAUSE` top left, on the beam of the header. Where they would touch its text, the text makes way (`view.title`, `view.info`).

### D. Wide Pictures (`js/render/view.js`)
* The stage is always `320x200`. What a screen has to spare beyond `16:10` becomes two equal **wings** of up to `110` pixels: more tables, more guests, hearts and pretzels. Beyond that the margins are black.
* What is in the wings of each screen:

  | Screen | In the wings | Drawn in |
  | :--- | :--- | :--- |
  | Opening ceremony | The hall again, bay by bay, behind a post with a trophy or the way to the WC on it; the same tables, other guests | `shared/tent/bays.js`, `SchunkelCrowd.js`, `ui/opening/oddities.js` |
  | Title | More beer, and a longer bench | `ui/TitleScreen.js` |
  | Lobby | The team: a seat for each of the eight, nodding to the music. In `DELETE` mode they can be tapped | `ui/wings.js` |
  | Jukebox | Loudspeakers that move with treble, middle and bass | `ui/wings.js` |
  | Events, judging | Tables, guests, more of the first row, hearts and pretzels | `shared/tent/Festzelt.js`, `firstRow.js`, `hangings.js` |
  | Tables | The best on a beer crate, the last with the red lantern | `ui/wings.js` |
  | Prize-giving | The fairground in the morning: swing carousel, a beer tent, more lights, one of the fire brigade beside his barrow, and the country youth at both ends of the first row | `ui/fairground.js`, `ui/ceremonyStage.js`, `ui/prizegiving/` |
* Turning the phone or resizing the window takes effect at once.
* Nobody and nothing in the wings may be cut in two by the edge: `neighbours()` in `Festzelt.js` seats only as many guests as fit whole, and `placesFor(width)` in `ui/wings.js` gives a place only to what fits.
* On a monitor the barrels stay near the stage, because there they are signals and not buttons.

### E. Full Screen (`js/core/FullScreen.js`, `js/ui/FullScreenButton.js`)

| Device | `way` | What the button does |
| :--- | :--- | :--- |
| Android, iPad, computers | `button` | Fills the screen and leaves it again (`F` on a keyboard). Phones and tablets are turned to landscape, unless the player chose `PLAY UPRIGHT`. |
| iPhone in a browser | `home` | Opens a card with the three steps to the home screen, the entries named as on the phone (`fullScreenHelp.js`: English, German). Only while booting and on the title screen: world records stay in the browser, so nobody is sent away in the middle of a tournament. |
| Installed, or no way to do it | `none` | There is no button. |

* The browser decides by what it offers, never by its name; only the iPhone's card looks at the name.
* It has to happen in a `click` or `keydown`: a `pointerdown` of a finger does not count for browsers. The button must not keep the focus, or `SPACE` would press it again.
* If the picture changes its size while the clock runs or counts in, the game pauses. That also covers `Esc` and the back gesture, which end the full screen without asking the game.
* One line on the boot screen points to the button. It never opens anything by itself.
* Installed (`manifest.webmanifest`) the game starts in the full screen and in landscape on Android. iPhones ignore both and open it without browser bars.

### F. Without a Network (`js/core/Cellar.js`)

* The boot screen has one line for it: `THE CELLAR`, then `...`, `FILLING 42%`, `FULL. NO NETWORK NEEDED` or `NOT FULL YET`. It is information, not a question: nobody has to wait for it. Where a browser has no service workers there is no line.
* A new version never interrupts anybody. On the boot screen the page opens again by itself, before the first tap; later the loudspeaker on the title screen says that it will be there at the next start.

---

## 4. Screen-by-Screen Control & Label Matrix

`App.updateMobileControls()` acts as the **single source of truth** for `canvasMode` and dynamic mobile button labels. While a turn is running it takes both from the discipline (`runner.controls()`):

| State / Sub-State | `canvasMode` | Button `A` | Button `START` | Button `B` | Direct Canvas Click / Tap |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **`BOOT` (loading)** | `'start'` | `...` *(dim)* | `LOADING` *(dim)* | `...` *(dim)* | None |
| **`BOOT` (ready)** | `'start'` | *(hidden)* | **`START`** | *(hidden)* | Anywhere advances to Intro; the small print at the lower right leads to the testing office |
| **`CHECK` (testing office)** | `'start'`; `'two'` for the thumbs, `'split'` for the ear | `NOT NOW` / `TITLE`; `A`; `NOTHING` | `GO AHEAD` / `REPORT` | *(hidden)* / `AGAIN`; `B`; `HEARD IT` | Only its signs; while he looks at a scene only `STOP` |
| **`INTRO` (entrance)** | `'split'` | `SKIP` | **`TAP KEG`** | `SKIP` | Anywhere jumps to keg tap |
| **`INTRO` (`TAP_CHALLENGE`)** | `'split'` | **`SWING`** | **`HIT!`** | **`SWING`** | Anywhere swings mallet |
| **`INTRO` (`FOUNTAIN`/`FINALE`)** | `'start'` | *(hidden)* | **`ENTER`** | *(hidden)* | Anywhere enters Start Screen |
| **`START_SCREEN`** | `'start'` | **`PLAY`** | **`START`** | **`PLAY`** | The four small signs open the festival booklet (on top of the title screen, `BookletReader.js`), the training, the Jukebox and the intro once more, anywhere else enters Lobby |
| **`TRAINING`** | `'split'` | **`◀`** | **`TRAIN!`** | **`▶`** | A beer mat picks the event; the arrows beside the name, the head and the friend change them; a tap on the figure does the same; `TRAIN!`, `< TITLE`. Taps elsewhere are ignored. On a keyboard up and down choose the line |
| **`JUKEBOX`** | `'split'` | **`PREV`** | **`+0.8 BAC`** | **`NEXT`** | Track card, SFX pads, `BAC`, `EXIT` |
| **`LOBBY` (`FIGURE`)** | `'split'` | **`<`** | **`PICK`** | **`>`** | Tap a figure, tap it again (or the big one) to take it |
| **`LOBBY` (`SPONSOR`)** | `'split'` | **`<`** | **`PICK`** | **`>`** | The arrows at both edges cycle; the flag or the text locks the sponsor in; `RENAME` opens the keyboard |
| **`LOBBY` (`NAME`)** | `'split'` | **`<`** | **`OK`** | **`>`** | Tap the name box → phone keyboard (mobile); tap the QWERTZ keys directly |
| **`LOBBY` (`NEXT`)** | `'split'` | **`<`** | **`OK`** | **`>`** | Tap `+ ADD P<n>`, `DEL PLAYER`, or `START!` directly |
| **`LOBBY` (`DELETE`)** | `'split'` | **`<`** | **`OK`** | **`>`** | 1st tap highlights player, 2nd tap deletes; lower card cancels |
| **`PROGRAMME`** | `'split'` | **`◀`** | **`START!`** | **`▶`** | The four signs; a beer mat puts an event in or takes it out, and the feast is `YOUR CHOICE` from then on (on the `KIDS' DAY` it stays theirs); `ASK HER AGAIN` (short feast only), `< SIGN-UP`. Taps elsewhere are ignored. On a keyboard left and right change the sign, down leads to the mats and further to `START!`. Nobody has to touch any of it: `START!` plays the short feast |
| **`PLAYING` (`INTRO`/`FINISHED`)** | `'start'` | *(hidden)* | **`START` / `NEXT`** | *(hidden)* | Anywhere starts/continues |
| **`PLAYING` (`WARMUP`)** | `'start'` | *(hidden)* | **`SKIP`** | *(hidden)* | Anywhere goes on to the countdown |
| **`PLAYING` (`COUNTDOWN`, count-in after pause)** | `'split'` | `WAIT` *(dim)* | *(hidden)* | `WAIT` *(dim)* | Ignored |
| **`PLAYING` (active *Chug Siphon*)** | `'split'` | **`A`** | *(hidden)* | **`B`** | Left half = `A`, right half = `B` |
| **`PLAYING` (active *Mass Lift*)** | `'split'` | **`LIFT`** (hold) | *(hidden)* | **`BREATHE`** / `WAIT` *(dim)* | Left half held = lift, right half = breathe |
| **`PLAYING` (rules card of a duel)** | `'two'` | **`READY?`** | *(hidden)* | **`READY?`** | Each player taps their half; it starts when both have. Against the house there is one player, `'start'`, and any tap will do |
| **`PLAYING` (`WARMUP` of a duel, both rituals at once)** | `'start'` | *(hidden)* | **`SKIP`** | *(hidden)* | Anywhere goes on to the table |
| **`PLAYING` (active *Finger Pull*)** | `'two'` | **`PULL`** (hold) / `WAIT` *(dim)* | *(hidden)* | **`PULL`** (hold) / `WAIT` *(dim)* | Each player holds down their half; both at once are not `START`. The barrel turns gold while a jerk is possible (`JERK!`, or `AGAIN!` if the button has to come up first); the accordion below it is the breath. On a computer each has a half of the keyboard |
| **`PLAYING` (active *Table Four*)** | `'split'` | `WAIT` *(dim)*, **`LEFT`**, **`DRINK`** (hold) | *(hidden)*, **`SKIP`** during a ritual | `WAIT` *(dim)*, **`RIGHT`** | Left half = the left mat, right half = the right one, then the left half held = drink, both halves at once with Mr Tanaka. A golden bubble is the signal, a white one never is. Afterwards a golden barrel means that thumb, and says what it should do; `STOP!` wants it off (**`LET GO`**). The barrels hang lower than elsewhere, or they would hide the first and the last guest |
| **`PLAYING` (active *Bottle Caps*)** | `'split'` | **`HOLD`** (hold) / `WAIT` *(dim)* | *(hidden)*, **`SKIP`** during a ritual | **`BLOW`** *(dim while nothing slides)* | Left half held and let go = flick, right half = blow. The phone goes round after every cap, or stays in the middle of the table |
| **`PLAYING` (active *Can Stab*)** | `'two'` | **`STAB`**, **`DRINK`** (hold), **`CRUSH`** / `STILL`, `WAIT`, `DONE` *(dim)* | *(hidden)* | the same | Each player has a half, as at *Finger Pull*. Below the barrels it says what the thumb should do now |
| **`PLAYING` (active *The Fair Run*)** | `'split'` | **`RUN`** (hold) | *(hidden)* | **`JUMP`** | The rim of barrel A is the pulse, that of barrel B the bladder, below them is what the thumb should do. A `B` hangs above the next thing to jump over and turns green, as does the barrel, for as long as a jump gets over it. Near a WC sign a green B hops on top of it, for as long as turning off makes sense. On a narrow screen both barrels hang in the sky at the sides, so that nothing on the way hides behind them. At the wheat beer, the cans, the sausage and on the chairoplane a frame opens in the middle (`stations/panel.js`), below the board with the news and between the barrels; the words below the barrels are the only instructions there are |
| **`PLAYING` (in training, after a go)** | `'start'` | **`AGAIN`** | **`AGAIN`** | **`ENOUGH`** | Anywhere = again, `ENOUGH` in the picture = back to the training screen. While the finish still plays a tap opens the card, and the card ignores taps for its first 0.7 s |
| **`JUDGES_SCORING` (two or more players, cards going up)** | `'many'` | **`CHEER`** | *(hidden)* | **`BOO`** | Left half = pull for the contestant, right half = against; after a duel each half is for one of the two and carries the name. Every finger counts. `Space` shows all scores at once |
| **`JUDGES_SCORING` (alone, or the total is up)** | `'start'` | *(hidden)* | **`REVEAL` / `NEXT`** | *(hidden)* | Fast-forwards reveal / continues |
| **`SUMMARY`** | `'start'` | **`REMATCH`** | **`PRIZE-GIVING`** (with several events also `TOTALS` / `NEXT`) | **`SIGN-UP`** | `REMATCH` / `SIGN-UP` buttons in the picture; anywhere else continues |
| **`PODIUM`** (until the last dance; after a rematch until the flag is up) | `'many'` | **`CLAP`** | **`SHORTER`** | **`CLAP`** | Every tap is applause, but for the silence before gold (and while Resi speaks or Toni sleeps): there it earns a `PSSST!`. Only `SHORTER, PLEASE` goes on, first to the point of the picture (all certificates on one sheet; the name of the winner; their wish; the flag at the top; the flash), then to the next one |
| **`PODIUM`** (the flag) | `'many'` | **`PULL`** | **`SHORTER`** | **`PULL`** | Every tap is a pair of hands on the rope. Six in one round are as much as anybody can do, and without any it takes a few seconds longer |
| **`PODIUM`** (the last dance) | `'start'` | **`REMATCH`** | **`SIGN-UP`** | **`SLATE`** | The four signs and the easel, for a moment after they have appeared not even those; anywhere else wishes the two of them well. The fourth sign, `PHOTO`, is `Up` on a keyboard or a gamepad. After a rematch there are three signs on the podium, and anywhere else is still applause |
| **`PODIUM`** (the photograph) | `'start'` | **`BACK`** | **`TAKE IT`** | **`BACK`** | `TAKE IT HOME` / `BACK` in the picture; anywhere else takes it away again. Sharing has to begin right in the tap, or no browser allows it (`prizegiving/takeHome.js`) |
| **`PODIUM`** (the final slate) | `'start'` | **`REMATCH`** | **`BACK`** | **`SIGN-UP`** | `REMATCH` / `SIGN-UP` buttons in the picture; anywhere else takes the slate away again |
| **Menu / Question open** | `'start'` | **`<`** | **`OK`** | **`>`** | Tap a choice; taps elsewhere are ignored |

### Pause, Skip, Abort, Rematch
* `PAUSE` works while playing and while the judges score. Hiding the tab or turning the phone upright pauses too.
* The pause menu offers **Resume** (preselected), **Skip Player** (**Skip Duel** where two are playing, **Skip Table** for a whole table; only while a run is unfinished) and **Abort Event** (`END GAME` when there are several events). Resuming mid-run counts in for 1.5 s.
* With several events, leaving early (**Abort**, or **Sign-Up** on a table) asks `CLOSING TIME?`, and says that nobody has to do that who only wants to go on later: closing the game is enough.
* **The tab** (`js/core/SavedGame.js`): on entering a turn, the judges, a table or the prize-giving the tournament is written to the browser. While there is one, the title screen shows it on a beer mat, the big sign says `CARRY ON` (and so does a tap anywhere), a smaller one `NEW SIGN-UP` (`N`), and the first screen leads there without the intro. After twelve hours it is the other way round: the big sign is for signing up, `CARRY ON` (`C`) the smaller one. Signing up tears up nothing yet; that takes a new tournament, `END IT`, or the end of the prize-giving. A turn that was being played starts again.
* **Skip**, **Abort** and **Rematch** ask first, with the harmless answer preselected. A tap on a result screen only ever means "continue".
* In training the menu offers **Resume**, **Start Over** and **Enough**, and asks nothing: there is nothing to lose.
* A new menu ignores input for `0.25s`, so the press that opened it cannot pick an option.

---

## 5. Visual Design, Readability & Typography Rules

0. **Everything Is a Thing:** No screen may look like a computer menu. Whatever carries text is something that lies about in a beer tent: a beam, a board with two nails, a slate, a note, a beer mat. Which one is for what, and the functions that draw them, is in the design document on the village ([`bierfest-games-dorfkolorit.md`](./bierfest-games-dorfkolorit.md#4-material-woraus-dialoge-sind), German). A joke may stand in a headline or an aside, never on a button that somebody has to understand in a hurry.
1. **High Contrast Over Animated Backgrounds:** Text over a textured scene stands on slate, paper or a board, or has a solid `#000000` drop shadow as on the beam.
2. **Own Pixel Fonts Only:** All canvas text goes through `drawText()` (`js/render/PixelFont.js`), never `ctx.fillText()`: `3x5` capitals up to `7px`, `5x7` from `8px`, doubled and tripled for large sizes. A character without a glyph shows as `?` (no emojis). Give text in a fixed box a `maxWidth`.
3. **Aligned Tabular Data:** Never align scoreboard columns with manual spaces inside a single string. Define one shared column-coordinate object (`col = { ... }`) and use `textAlign: 'right'` for numeric columns (`TIME`, `SCORE`, `BAC`, `ERR`).
4. **Always-Readable Blinking Prompts:** Alternate between bright primary and dimmer shade (e.g., `#00FF00` ↔ `rgb(0, 146, 36)`) rather than toggling completely invisible.
5. **Consistent Semantic Color Coding:**
   * **Good / Ready / High Score (`>= 8.0`):** Bright Atari green (`[0, 7, 1]` / `#00FF00`)
   * **Primary / Highlight / Medium Score (`5.0–7.9`):** Gold / Amber (`[7, 6, 1]` / `[7, 5, 0]`)
   * **Warning / Penalty / Low Score (`< 5.0`):** Red (`[7, 0, 0]` / `[7, 2, 2]`)
   * **Now or never:** a **gold barrel** with a word in it (`JERK!`, `NOW!`, `GULP!`), through `calls` of `drawActionButtons()`. Gold means the same everywhere, so nothing else may turn a barrel gold. It also **sounds** the same everywhere: `playGold(synth, pan)` in `js/shared/trickSounds.js`, once, at the moment it turns, on the side of the thumb it is for. What the button does otherwise is on the wooden board below it (`subs`).
   * **Disabled / Wait Controls:** Dimmed (`opacity: 0.35`, `#555555`)
6. **Subtle Tactile Polish:** Gentle haptic tick (`navigator.vibrate?.(8)`) on mobile button press (silently skipped where unsupported).

---

## 6. Lobby & Multi-Player UX Standards

* **Figure First:** Figure, then sponsor. 16 figures (`js/shared/athlete/looks.js`), each only once, and the player takes over the figure's name, so nobody has to type. `A` / `D` step through the free ones, arrow up/down switch the row. The story and trick of the highlighted figure show below the grid.
* **Rename Only If Wanted:** `RENAME` on the sponsor screen (arrow up, D-pad up) opens the on-screen keyboard in the German **QWERTZ** layout with `Ä Ö Ü ß` (`js/ui/nameKeyboard.js`); a physical or the phone's own keyboard works too. The figure's name starts selected, so the first letter replaces it. `OK` keeps the new name (empty falls back to the figure's), `Esc` / `< BACK` drops it.
* **Way Back:** Every lobby mode has a `< TITLE` / `< BACK` button bottom left (`Esc` on desktop). It steps back one mode; only the keyboard's own changes are dropped.
* **No Forced Registration on Return:** Returning to the Lobby with `>= 1` player opens the **`NEXT`** hub with **`START!`** pre-selected so groups can immediately rematch, add players, or delete anyone.
* **What Is Played Comes After Who Plays:** `START!` leads to the innkeeper's slate (`js/core/Programme.js`, `js/ui/ProgrammeScreen.js`): a **short feast** (two events that are drawn, and the finale), the **whole feast**, or **your choice**. The fourth sign is the **kids' day**, with four events of its own. The slate always opens with the short one, whatever it was last time, and only after a kids' day with that again: whoever is eight years old must not land among the grown-ups by pressing `START` twice. It says how long it will take with so many people, and does not draw what was played last. `?event=` in the address skips it.
* **Whoever Knows an Event Reads Less:** once everybody of a turn has played it (`player.knows`, kept while they are in the book), the card before it shows its two lines of `brief` in large letters and what there is to beat.
* **Safe Deletion:** `CROSS OUT` shows the red pencil on the name in the book first, and there is always `KEEP EVERYBODY` (`ESC` on desktop). Deleting the final player seamlessly returns to the figure picker.
* **Full 8-Player Parity:** Always keep **8 unique parody sponsors** available so a full lobby can assign distinct colors, flags, and anthems to every player.

---

## 7. Checklist for Every New Screen or Discipline

Before merging a new discipline:

- [ ] Belongs to the village: the checklist in [`bierfest-games-dorfkolorit.md`](./bierfest-games-dorfkolorit.md#prüfliste) is done.
- [ ] Built as described in [`ADDING_A_DISCIPLINE.md`](./ADDING_A_DISCIPLINE.md): a run class extending `DisciplineRun`, listed in `registry.js`.
- [ ] Playable using **only `BUTTON_A`, `BUTTON_B`, and `START`** across Keyboard, Mouse, Touch, and Gamepad.
- [ ] `controls()` returns the right `mode` and button captions while playing (rules card, countdown and result card are handled by `DisciplineRunner`).
- [ ] Canvas copy switches cleanly via `isMobileMode()` (no `SPACE`/`ENTER`/`[D]` hints on touch devices).
- [ ] Full canvas buffer cleared every frame (no ghost pixels at boundaries or animated crowds).
- [ ] Short `actionLock` (`0.3s–0.45s`) after `INTRO` and `FINISHED` phases so frantic taps never skip results.
- [ ] The clock stops while paused, nothing runs on `setTimeout` that pausing would miss, and `destroy()` stops any loop or timer the run started.
- [ ] `npm run lint`, `npm run test:all` and `npm run test:e2e` pass.
- [ ] Smoke-tested on Desktop (keyboard + mouse) and Mobile (portrait + landscape, iOS Safari / Android Chrome).
