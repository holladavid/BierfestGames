# Bierfest Games — The 3 Judges Specification (`Clara`, `Dieter`, `Svetlana`)

This document defines the visual design, personality, animations, scoring formulas, and reveal choreography for our three animated pixel-art judges in *Bierfest Games*.

---

## 1. Drawn in Code

The judges have no image file: they are drawn pixel by pixel in `js/shared/judges/`, like the players' figures.

| File | What it holds |
| :--- | :--- |
| `pixels.js` | The 72 × 72 picture, the 9-bit colours, shapes, hand drawn stamps, the dark rim around a part |
| `limbs.js` | Arms (shoulder, elbow, hand), the hands, the paddle with the score |
| `face.js` | The eyes of the two ladies |
| `clara.js`, `dieter.js`, `svetlana.js` | One judge each: `drawX(pose)` returns `{back, front, card}` |
| `director.js` | What each judge does at which moment, and which sound goes with it (pure functions, tested in `tests/jury.test.mjs`) |
| `lines.js` | What they say: three lines for every judge and level, plus those of an event |
| `sounds.js` | Their voices, thinking, reactions; the band's comment on each card; the high striker |
| `stage.js` | The stand in the tent: desk, cards, speech bubbles, lamps, high striker |
| `effects.js` | Dots, foam, dust, and the players' tricks at the desk |
| `sprites.js` | Turns a pose into two canvases, once, and keeps them |

* **Placement:** the picture sits at `x = judge.x - 36`, `y = 43`. Behind them is the crowd of the tent, in front the first row (`shared/tent/Festzelt.js`). The desk (top edge `y = 107`) covers everything below it in `back`; `front` (hands, mugs, fans, cards) is drawn after the desk and may rest on it.
* **A pose** is a plain object such as `{eyes: 'happy', mouth: 'laugh', left: 'cheer', right: 'cheer', lift: 3}`. Each judge file lists its arm positions (`L` and `R`), faces and extras. `leftFrom` and `leftT` put an arm part of the way between two positions.
* **Speed:** parts that never change (shirt, beard, hat, hair) are drawn once. A new pose takes a few milliseconds even on a slow phone; a pose seen before costs next to nothing.

---

## 2. Character Profiles & Visual Design

### Judge 1: Clara — *"The Sporty Perfectionist"* (Weight: **35%**)
* **Personality:** Energetic, ambitious, fair, and obsessed with clean rhythm and form. Loves players who stay calm under pressure and hates messy choking or sloppy double-taps.
* **Appearance:** Ginger ponytail with a blue scrunchie, sweatband, green club jacket with white racing stripes and a white collar, a whistle on a red cord, freckles, green eyes, a clipboard with split times.
* **Thinking:** taps her pen on the clipboard and looks up · a finger on her chin, eyes wandering · goes through the split times line by line.
* **Reactions:** `wild` jumps with both fists up, ponytail swinging · `happy` thumbs up and a wink · `fair` writes it down · `poor` shakes her head, blows her whistle and shows the **yellow card** · `awful` facepalm, whistle, **red card**.
* **Trick `fart`:** holds her nose while the green cloud drifts past.
* **Says:** "PURE RHYTHM!" · "KEEP TRAINING." · "SHOWER. NOW."

---

### Judge 2: Dieter — *"The Bavarian Beer-Tent Legend"* (Weight: **35%**)
* **Personality:** Warm-hearted, jovial, forgiving, and wildly loyal to beer-tent courage. Barely minds a cough or minor mistake as long as you go fast and commit — and actively **rewards higher promille (BAC)**!
* **Appearance:** Green felt hat with a *Gamsbart* and an edelweiss, a bushy brown beard with a walrus moustache (brown, so nobody takes him for Saint Nicholas), a big red nose, red and white checked shirt with rolled sleeves, leather braces with an embroidered chest panel, and a full *Maß*.
* **Thinking:** strokes his beard · takes a good swig, is left with foam in the beard and wipes it off · nods off and starts up when it is his turn.
* **Reactions:** `wild` pumps the Maß high, foam flying · `happy` Prost, then down the hatch · `fair` strokes his beard and nods · `poor` shakes his head · `awful` sinks down behind the desk.
* **Trick `regular`:** toasts while a second mug clinks against his.
* **Says:** "PROST MEISTER!" · "PASST SCHO." · "I NEED A BEER."

---

### Judge 3: Svetlana — *"The Diva"* (Weight: **30%**)
* **Personality:** Poised, glamorous, brutally strict, and nearly impossible to impress. Deducts harshly for even tiny flaws and guards the legendary `10.0` like a crown jewel.
* **Appearance:** Big platinum waves with a red rose, violet eyeshadow and long lashes, red lips, a beauty spot, ruby drop earrings, a velvet choker, a curvy crimson velvet dirndl with an off-shoulder blouse, red nails and a black and gold fan.
* **Thinking:** inspects her nails, one brow raised · fans herself · yawns behind her hand.
* **Reactions:** `wild` blows kisses · `happy` a hand to her cheek and a wink · `fair` shrugs, then back to the nails · `poor` hides behind her fan · `awful` swoons, keels over and is gone behind the desk, but for two red heels and the fan.
* **Tricks:** `charmer` she melts, hearts rise · `yodel` she covers her ears.
* **Says:** "MAGNIFICENT." · "I YAWNED." · "CATCH ME..."

---

## 3. Exact Scoring Formula (`ScoringScreen.evaluate(result)`)

Every discipline passes a standardized result object:

```json
{
  "player_id": "p1",
  "player_name": "PLAYER 1",
  "raw_value": 4.22,
  "unit": "seconds",
  "calculated_score": 9.8,
  "mistakes": 0,
  "perfects": 9,
  "player_bac": 0.4,
  "promille_added": 0.4
}
```

### Individual Judge Calculation
All scores are clamped to **`[0.0, 10.0]`** and rounded to **1 decimal place** (`round1(v)`):

| Judge | Weight | Formula |
| :--- | :---: | :--- |
| **Clara** | `35%` | `round1(base + (mistakes === 0 ? +0.5 : -mistakes * 0.9))` |
| **Dieter** | `35%` | `round1(base + 0.6 - mistakes * 0.25 + (bac >= 0.8 ? +0.4 : 0.0))` |
| **Svetlana** | `30%` | If `base >= 9.9 && mistakes === 0` → **`10.0`** <br> Else if `base >= 9.7 && mistakes === 0` → **`9.6`** <br> Else → `round1(base - 0.9 - mistakes * 0.65)` |

### Official Weighted Final Score

$$\text{Final Score} = \text{round}_1\!\left(\text{Clara} \cdot 0.35 + \text{Dieter} \cdot 0.35 + \text{Svetlana} \cdot 0.30\right)$$

> **Reaction levels** (`levelOf()` in `director.js`): `>= 9.5` **`wild`** · `>= 8.0` **`happy`** · `>= 5.0` **`fair`** · `>= 3.5` **`poor`** · below that **`awful`**.

Promille does not decide Svetlana's card: a perfect run must be able to score 10.0 for the first drinker too.

### Base Score for *Chug Siphon* (`ChugSiphonRun.scoreForTime`)

`10.0` up to `4.0 s`, then `-0.6` per second, never below `1.0`, rounded to 1 decimal. A flawless rhythm takes about `3.4 s`.

| Time | `3.4 s` | `4.0 s` | `5.0 s` | `6.0 s` | `8.0 s` | `10.0 s` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Base** | `10.0` | `10.0` | `9.4` | `8.8` | `7.6` | `6.4` |

### Base Score for *Mass Lift* (`MassLiftRun.scoreForTime`)

`1.0` plus `0.3` per second for the first ten seconds, then `4.0` plus `0.2` per second, `10.0` from `40 s` on.

| Held | `5 s` | `10 s` | `20 s` | `30 s` | `32 s` | `40 s` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Base** | `2.5` | `4.0` | `6.0` | `8.0` | `8.4` | `10.0` |

### Example Scenarios

| Run Description | Base | Mistakes | Pre-Run BAC | Clara (35%) | Dieter (35%) | Svetlana (30%) | **Final Score** |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Flawless tipsy legend | `10.0` | `0` | `0.4` | `10.0` | `10.0` | `10.0` | **`10.0`** |
| Flawless sober run | `9.8` | `0` | `0.0` | `10.0` | `10.0` | `9.6` | **`9.9`** |
| Fast with 1 cough | `9.2` | `1` | `0.0` | `8.3` | `9.5` | `7.6` | **`8.5`** |
| Solid rookie run | `7.6` | `0` | `0.4` | `8.1` | `8.2` | `6.7` | **`7.7`** |
| Sloppy button-mashing | `4.2` | `3` | `0.8` | `1.5` | `4.5` | `1.4` | **`2.5`** |

---

## 4. Mapping Future Disciplines to Judges

Every upcoming discipline automatically integrates by returning `score` and `mistakes` from `outcome()` (see [`ADDING_A_DISCIPLINE.md`](./ADDING_A_DISCIPLINE.md)):

| Discipline | `base` Metric | What counts as `mistakes`? |
| :--- | :--- | :--- |
| **Chug Siphon** (*Trichter-Exen*) | Finish time (`s`) | Early swallow / wrong key / bubble chokes |
| **Mass Lift** (*Masskrug-Stemmen*) | Held duration (`s`) | Beer over the rim: the mug above the red end of the post, or jerked |
| *Kronkorken-Flippen* (planned) | Landing sector (`1–10`) | Puddle splashes / bounced obstacles |
| *Schlangenlinien-Lauf* (planned) | Distance before fall (`m`) | Curb bumps / barstool collisions |

---

## 5. Reveal Choreography & Sound Design

All the time the judges breathe and blink. While one holds up a card, the others look over.

1. **`0.0 s`:** all three think it over, the lamps search, a clock ticks and a tuba creeps up under it. Each judge picks one of their three ways of thinking at random, with its own sound.
2. **`1.8 s`:** **Clara** holds up her card. The lamp finds her, the band plays what the card is worth (in F), and she says her line in a bubble under the desk, letter by letter in her own voice. The tent cheers or groans.
3. **`3.1 s`:** **Dieter** holds up his (B flat).
4. **`3.7 s`:** drum roll; the tent holds its breath.
5. **`4.6 s`:** **Svetlana** holds up hers (C7, which wants to go home).
6. **`5.7 s`:** the hammer comes down on the **high striker**: the puck climbs to the total, up to 0.85 s, and only then the band brings it home:
   * `>= 9.5`: Tusch, the bell, confetti, the whole tent on the benches.
   * `>= 8.0`: a shorter Tusch and applause.
   * `5.0 – 7.9`: a polite cadence.
   * `< 5.0`: the sad trombone (`playSadTromboneSFX()`) and a groan.
7. **`1.1 s` after each card** (`HOLD`): it goes onto the desk (a thud), with the bonus tag of a trick, and the judge starts their reaction, sound included. A trick that reaches a judge takes the place of that reaction.
8. **Input:** `SPACE` / `START` (or tapping) during the reveal holds up all missing cards at once and swings the hammer; pressing again after `actionLock` goes on to the next challenger or the Standings.

The timing lives in `director.js` (`REVEAL_AT`, `FINAL_AT`, `HOLD`). New sounds go into `sounds.js`; `node tests/e2e/audio.mjs` checks that each of them is loud enough for a phone speaker.

### Card Color Coding
* **Green (`rgb(0, 182, 36)`):** `>= 8.0`
* **Amber/Gold (`rgb(255, 146, 0)`):** `5.0 – 7.9`
* **Red (`rgb(255, 0, 0)`):** `< 5.0`

---

## 6. Changing or Adding Things

* **A new gesture:** add an arm position to `L` or `R` in the judge's file, then use its name in `director.js`.
* **A new way of thinking or a reaction:** add it to `think` or `react` in `director.js`; raise `VARIANTS` if every judge gets a fourth way.
* **Something to say:** `lines.js`, up to 14 characters; longer ones are set small on two lines. Lines that only fit one event belong in its description (`judgeLines`, see [`ADDING_A_DISCIPLINE.md`](./ADDING_A_DISCIPLINE.md)).
* **Looks:** keep the face clear of the card (the paddle sits at the outer edge of the booth) and remember that the desk hides everything below row `64` of `back`.
* **Check:** `npm test` draws every pose the director asks for and looks for every sound.
