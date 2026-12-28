# Bierfest Games - Technical & Programming Conventions (v5)

What everybody who works on Bierfest Games agrees on. It is short on purpose; the details are in the documents it links to.

---

## 1. The Scout Rule (Pfadfinder-Regel)

> **Leave every place a little prettier than you found it.**

Whoever comes by somewhere, because of a feature, a bug or a test, looks around and puts at least one thing right that catches the eye. Nobody needs an order for that. Most of what makes the village feel like one place has come about this way.

### 1.1 What to look at

| Question | Found this way |
| :--- | :--- |
| **Is it clear?** Does somebody who sees it for the first time know what to do? | The barrel turns gold when it is time to press, instead of a rule nobody can remember |
| **Does it belong to the village?** Or could it be in any other game? | Black boxes became wooden boards, a progress bar became a throat, `LOBBY` became `SIGN-UP` |
| **Would an ST do it like that?** Whole pixels, nine bits, few phases, nothing see-through ([section 3](#3-the-look-and-the-sound-of-an-st)) | Veils over the tent became other palettes |
| **Is anybody at home?** One small movement, one habit, one sound | The first row were boxes with hats; now somebody has sparrows nesting on his |
| **Is anything cut off, covered or floating?** On 4:3 and on a wide phone | Prize cows stand *on* the podium, not next to it |
| **Does it sound right?** Every special thing has a picture *and* a sound | The certificate is stamped, and one can hear it |
| **Is the code still true?** Dead code, copies, a comment about yesterday | Six ways to draw a shadow became `castShadow()` |
| **Is the document still true?** | This file: it described raster interrupts that nobody had ever built |

### 1.2 How far it goes

*   **On the way, not a journey.** Something that lies beside what you are doing anyway, and that is done in a sitting. Anything bigger goes on the list in [`bierfest-games-dorfkolorit.md`, section 12](./bierfest-games-dorfkolorit.md#12-noch-nicht-aus-einem-guss), with a suggestion.
*   **A commit of its own.** Never hidden in the feature: `style`, `refactor`, `docs` or `feat(ui)`, so that it can be read, and taken back, by itself.
*   **Prettier, not different.** Rules, balance, world records, saved data and the meaning of buttons stay as they are. If one of them has to change, that is a feature and has to be said.
*   **Look at it before and after**, as a picture, on 4:3 (1000 × 800) and wide (1600 × 640). The tests stay green; what can be tested gets a test.
*   **Say so.** The report or the pull request names what was tidied up, and what was seen and left alone.

### 1.3 Before every commit

- [ ] I have looked round where I was working, and one thing there is better than before.
- [ ] It is in a commit of its own.
- [ ] What I have seen but not done is on the list.
- [ ] Documents and comments say what the code does now.

---

## 2. Documentation

*   New rules, findings and decisions go into the document they belong to, in the same pull request as the code. Code and documents do not drift apart.
*   In-game texts and most documents are in English, the design documents about the village in German.
*   Documentation has commits of its own: `docs(specs): describe the light in the tent`.

---

## 3. The look and the sound of an ST

The game is new, the look is from 1988. The full specification is in [`bierfest-games-pixel-art-specifications.md`](./bierfest-games-pixel-art-specifications.md) and [`bierfest-games-sponsors-audio.md`](./bierfest-games-sponsors-audio.md).

*   **320 × 200 pixels**, up to 110 more on both sides of a wide screen (`js/render/view.js`). Only whole ones: every `fillRect` and `drawImage` has integers, and the tests insist on it.
*   **Nine bits:** a colour is `rgb([r, g, b])` with 0 to 7 each (`js/render/palette.js`). No gradients: two colours are mixed by dithering.
*   **Nothing is see-through.** An ST has no alpha channel. `rgba()`, `globalAlpha`, blur and shadows of the canvas are not allowed; `tests/light.test.mjs` finds them. Instead there is:
    | What it should look like | What to use |
    | :--- | :--- |
    | Lamps up or down, night, blue light, somebody turning green | another palette: `inLight(ctx, 'lower', draw)` |
    | The cone of a lamp | the same picture in another palette, inside a cone: `inCone()` |
    | A shadow on the ground | `castShadow()`, every second dot |
    | The glow round a lamp | `halo()` and `raster()`, every second or fourth dot, painted once |
*   **Two exceptions**, both of them about the whole screen: the lines of the monitor (`AtariRenderer.js`), and the screen going dark behind a dialog (`drawNight()`), which is nothing but the whole palette being turned down.
*   **A rim goes round a body, not through it.** Whoever draws a hand on an arm or a finger on a hand draws the joint without a line: `limb(…, { grows })` in `closeUp.js` leaves it out, and the hands of the jury grow together with their arms (`limbs.js`).
*   **Few phases.** Two to four drawn pictures per movement, switched, not faded or turned; whatever moves by a formula moves twelve times a second (`drawn()` in `js/render/phases.js`).
*   **Paint once, copy often:** `painted()`, `litPainted()`, `litWide()`, `piece()` and `stamp()` keep what does not change.
*   **All sound comes out of the YM2149** (`js/audio/Ym2149.js`) or out of short Web Audio effects in its spirit (`ChiptuneSynth.js`). No audio files are loaded.

---

## 4. Texts and parody

*   Everything in the game is in **English**, with the Bavarian words everybody knows. Short, dry, and never at the expense of somebody who cannot help it.
*   Drinks, sponsors, crests and flags are parodies: a similar sound, never the real name, logo or motif. No political or religious signs, and no red cross.
*   Melodies are in the public domain or our own. The table of rights is in the audio specification.

---

## 5. Architecture

*   **One state machine** (`js/core/StateMachine.js`, the states are registered in `js/core/App.js`) decides which screen is on. Screens do not call each other.
*   **An event is a folder** in `js/disciplines/` with a description and a run, entered in `registry.js`. It knows nothing about the tournament: [`ADDING_A_DISCIPLINE.md`](./ADDING_A_DISCIPLINE.md). What two events need moves to `js/shared/`.
*   **Rules without a canvas.** What decides about winning is in classes of its own that a test can run without a page; drawing only reads them.
*   **No build step.** The browser loads the modules as they are.
*   `npx eslint js tests tools --max-warnings 0` and `node --test` are clean before every commit.

---

## 6. Commits

**Conventional Commits**, checked by a hook:

```
<type>(<scope>): <description>
```

*   `feat`: something new (`feat(disciplines): add the Fair Run`)
*   `fix`: a bug (`fix(audio): keep the title track playing`)
*   `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`: what they say

The scope is in lower case. The body says why, if the first line does not.
