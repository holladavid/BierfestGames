# Drinking Games — The 3 Judges Specification (`Clara`, `Dieter`, `Svetlana`)

This document defines the visual design, personality, animation states, spritesheet format, scoring formulas, and reveal choreography for our three animated pixel-art judges in *Atari ST Drinking Games*.

---

## 1. Spritesheet & Technical Format

* **Files:** `assets/gfx/judges/judges_sheet.png` + `assets/gfx/judges/judges_sheet.json`
* **Generator:** `node tools/generate_judges_sheet.mjs` (zero-dependency Node.js script)
* **Format:** Authentic Atari ST **8-bit indexed (`I8`)** PNG with `tRNS` transparency (Index `0` = transparent)
* **Dimensions:** `144 x 192 px` (`3` columns × `3` rows of **`48 x 64 px`** frames)
* **Grid Layout:**
  * **Columns:** `0 = Clara`, `1 = Dieter`, `2 = Svetlana`
  * **Rows:** `0 = idle`, `1 = cheer`, `2 = disappointed`
* **Desk Placement:** Rendered above the shared wooden judges' tribune (`y = 44..108`), while scorecards sit cleanly on the desk front (`y = 111..126`) above dark walnut nameplates (`y = 129..138`) so outfits, beards, and expressions stay **100% unobstructed**.

### Strict 16-Color Atari ST 9-Bit Palette

| Index | 9-Bit RGB | Hex | Usage |
| :---: | :---: | :---: | :--- |
| `0` | — | Transparent | Background Chroma Key (`tRNS`) |
| `1` | `[0,0,0]` | `#000000` | Crisp 1px outer ink outline, pupils, lash lines |
| `2` | `[7,7,7]` | `#FFFFFF` | Blouses, fur trim, eye whites, beer foam, cards, pearls |
| `3` | `[7,5,3]` | `#FFB66D` | Skin light |
| `4` | `[6,4,2]` | `#DB9249` | Skin shadow, natural under-chin shade |
| `5` | `[6,0,1]` | `#DB0024` | Crimson velvet Dirndl (Svetlana), lips, Clara's trim/apron, Dieter's nose |
| `6` | `[4,0,0]` | `#920000` | Deep crimson folds, Clara's back hair shadow |
| `7` | `[7,2,0]` | `#FF4900` | Copper-red hair (Clara) |
| `8` | `[0,4,1]` | `#009224` | Emerald Dirndl (Clara), Dieter's vest & Seppelhut |
| `9` | `[0,2,0]` | `#004900` | Deep emerald shadows, hat band |
| `10` | `[3,5,7]` | `#6DB6FF` | Svetlana's icy-blue irises, checkered shirt, sweat drop |
| `11` | `[1,2,4]` | `#244992` | Navy velvet apron, deep beard whisker shadows, mug shade |
| `12` | `[7,6,1]` | `#FFDB24` | Platinum-blonde hair (Svetlana), golden Mieder lacing, brass |
| `13` | `[5,4,0]` | `#B69200` | Dark blonde hair shadow, lacing eyelets |
| `14` | `[4,2,0]` | `#924900` | Leather suspenders, clipboard |
| `15` | `[5,5,5]` | `#B6B6B6` | Dieter's beard & brows, stoneware mug, wire rims |

---

## 2. Character Profiles & Visual Design

### Judge 1: Clara — *"The Sporty Perfectionist"* (Weight: **35%**)
* **Personality:** Energetic, ambitious, fair, and obsessed with clean rhythm and form. Loves players who stay calm under pressure and hates messy choking or sloppy double-taps.
* **Appearance:**
  * Copper-red hair tied into a high bun with a crimson ribbon.
  * Slim sporty white headband with red stripe and a tiny **Edelweiss pin**.
  * Bright emerald eyes with delicate thin wire-rim glasses.
  * Athletic **emerald-green Dirndl** with white puffed sleeves, classic sweetheart *Ausschnitt*, crimson trim, gold criss-cross *Mieder* lacing, gold choker, red apron with white lace hem.
* **Animation States:**
  * **`idle`:** Holds wooden clipboard against waist and taps a yellow pencil.
  * **`cheer` (`>= 8.0`):** Slight hop (`-2px`), natural dropped elbows raising clipboard & cheering hand, **floating red pixel heart**.
  * **`disappointed` (`< 5.0`):** Palms raised to cheeks in dismay, **animated rolling blue sweat drop**.
* **Comments:**
  * `>= 8.5`: `"CLARA: PURE RHYTHM!"`
  * `5.0 – 8.4`: `"CLARA: FAIR TECHNIQUE."`
  * `< 5.0`: `"CLARA: SO SLOPPY!"`

---

### Judge 2: Dieter — *"The Bavarian Beer-Tent Legend"* (Weight: **35%**)
* **Personality:** Warm-hearted, jovial, forgiving, and wildly loyal to beer-tent courage. Barely minds a cough or minor mistake as long as you go fast and commit — and actively **rewards higher promille (BAC)**!
* **Appearance:**
  * Broad-shouldered traditional Bavarian *Trachtenjanker* (emerald vest with gold stag buttons) over a crisp `2x2` blue-white checkered *Trachtenhemd* with dark-brown leather *Hosenträger* suspenders and brass H-crest.
  * Shaggy, tufted salt-and-pepper ***Rauschebart*** (irregular cascading strands down to `y = 38`, sideburns seamlessly connected to cheeks, deep shadow roots — zero "mask" look!).
  * Curled white handlebar mustache (*Kaiser-Schnauzer*), rosy drinker's nose, twinkling eyes, bushy grey eyebrows.
  * Green Bavarian *Seppelhut* with curved white *Gamsbart* feather.
* **Animation States:**
  * **`idle`:** Left hand resting comfortably on the desk; right hand holding a full stoneware *Maßkrug* with white foam.
  * **`cheer` (`>= 8.0`):** Happy squinting laugh eyes, left fist pumping, right arm hoisting the foaming stein with **flying white foam droplets**.
  * **`disappointed` (`< 5.0`):** Slow sad head-shake (`±1.5px`), furrowed brows, holding a **closed empty stein** low.
* **Comments:**
  * `>= 8.5`: `"DIETER: PROST MEISTER!"`
  * `5.0 – 8.4`: `"DIETER: PASST SCHO!"`
  * `< 5.0`: `"DIETER: MEHR SCHWUNG!"`

---

### Judge 3: Svetlana — *"The Ice-Cold Critic"* (Weight: **30%**)
* **Personality:** Poised, aristocratic, brutally strict, and nearly impossible to impress. Deducts harshly for even tiny flaws and guards the legendary `10.0` like a crown jewel.
* **Appearance:**
  * Sculpted platinum-blonde hair with glossy crown highlight and soft flowing side waves ending cleanly above the shoulders.
  * Bright **icy sky-blue eyes** (no heavy dark sunglasses!) with crisp winged lashes, red lipstick, and arched blonde-brown brows.
  * Glamorous **crimson velvet hourglass Dirndl** (`bustScale = 1`) featuring a tasteful deeper sweetheart *Ausschnitt* with sculpted 3D shading, delicate white pearl necklace around the neck, outer-shoulder white fur trim, gold *Mieder* lacing, and navy velvet apron with delicate white lace hem.
* **Animation States:**
  * **`idle`:** Left hand poised on desk (crimson manicure pixel!), right hand holding a navy/ivory notepad.
  * **`cheer` (`>= 8.0`):** Rare warm smile, graceful low waist-height applause, **floating crimson pixel kiss**.
  * **`disappointed` (`< 5.0`):** Stern arms crossed holding notepad, sharply raised eyebrow, **animated icy frost-sigh cloud** drifting outward.
* **Comments:**
  * `>= 8.5`: `"SVETLANA: ACCEPTABLE."`
  * `5.0 – 8.4`: `"SVETLANA: MEDIOCRE."`
  * `< 5.0`: `"SVETLANA: DISGRACE."`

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

> **Mood Mapping:** `score >= 8.0` → **`cheer`** · `5.0 – 7.9` → **`idle`** · `< 5.0` → **`disappointed`**

Promille does not decide Svetlana's card: a perfect run must be able to score 10.0 for the first drinker too.

### Base Score for *Chug Siphon* (`ChugSiphonRun.scoreForTime`)

`10.0` up to `4.0 s`, then `-0.6` per second, never below `1.0`, rounded to 1 decimal. A flawless rhythm takes about `3.4 s`.

| Time | `3.4 s` | `4.0 s` | `5.0 s` | `6.0 s` | `8.0 s` | `10.0 s` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Base** | `10.0` | `10.0` | `9.4` | `8.8` | `7.6` | `6.4` |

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
| *Masskrug-Stemmen* (planned) | Held duration (`s`) | Brief rim-spill / yellow danger dips |
| *Kronkorken-Flippen* (planned) | Landing sector (`1–10`) | Puddle splashes / bounced obstacles |
| *Schlangenlinien-Lauf* (planned) | Distance before fall (`m`) | Curb bumps / barstool collisions |

---

## 5. Reveal Choreography & Sound Design

1. **`0.00 s`:** All 3 judges appear in `idle` (`"JUDGES ARE DELIBERATING..."`).
2. **`0.85 s`:** **Clara** flips her card onto the desk (`playCardFlipSFX()` + high chime / low buzz).
3. **`1.65 s`:** **Dieter** flips his card onto the desk + switches to reaction mood.
4. **`2.45 s`:** **Svetlana** flips her card onto the desk (dramatic final beat!).
5. **`3.15 s`:** **`FINAL SCORE`** slams into the lower box:
   * `>= 8.0`: Brass triumph triad + `playCrowdCheerSFX()`!
   * `5.0 – 7.9`: Polite two-note brass chord.
   * `< 5.0`: Classic descending **`playSadTromboneSFX()`**!
6. **Input:** Pressing `SPACE` / `START` (or tapping canvas) during the reveal fast-forwards straight to all 3 cards + final score; pressing again after `actionLock` proceeds to the next challenger or Standings.

### Card Color Coding
* **Green (`rgb(0, 182, 36)`):** `>= 8.0`
* **Amber/Gold (`rgb(255, 146, 0)`):** `5.0 – 7.9`
* **Red (`rgb(255, 0, 0)`):** `< 5.0`

---

## 6. Editing & Regeneration Rules

* Never modify `judges_sheet.png` to break the `3 x 3` (`48 x 64 px`) grid without updating `judges_sheet.json`.
* Keep every face and neckline cleanly connected (neck starts behind jaw at `y = 25`) so `autoOutline()` never paints a dark line under a chin.
* After editing `tools/generate_judges_sheet.mjs`, regenerate and hard-reload (`Ctrl+F5` / `Cmd+Shift+R`):

```bash
node tools/generate_judges_sheet.mjs
```
