# Adding a discipline

A tournament plays every entry of `js/disciplines/registry.js`, in that order. A discipline
only has to implement the game itself. Everything around it already exists:

| You get for free | From |
| :--- | :--- |
| Rules card, warm-up, countdown, result card, status header, toast line, name plate | `DisciplineRunner` |
| The habit of each figure before it starts, and the close-up of the hand (with `grip` and three lines in the scene, section 3) | `shared/WarmUp.js` |
| World record: shown before and during the turn, saved and celebrated when beaten | `DisciplineRunner`, `core/Records.js` |
| Pause menu, skip and abort, "get ready" after a pause | `App` |
| The player's chosen figure: on the rules card, in the tables, above the judges, on the podium | `shared/athlete/` |
| Promille bookkeeping, turn order, ranking | `Tournament` |
| Judges panel, event table, overall table, podium | `ScoringScreen`, `Standings`, `PrizeGiving`, `VictoryPodium` |

The smallest complete example is `tests/fixtures/tap-sprint.js`. The full ones are
`js/disciplines/chug-siphon/` (rhythm, one button after the other) and
`js/disciplines/mass-lift/` (balance, a button that is held). For an event in which two meet, see
[section 10](#10-two-at-a-time) and `js/disciplines/finger-pull/`, or `js/disciplines/can-stab/`, which does not take place on the stage of the tent but behind it.

Before the first line of code, find the event its place in the village: where it happens, which
regular or animal takes part, which running joke goes on. The recipe is in
[`bierfest-games-dorfkolorit.md`](./bierfest-games-dorfkolorit.md#11-rezept-für-eine-neue-disziplin)
(German).

## 1. Files

```
js/disciplines/<name>/
  index.js        the description (below)
  <Name>Run.js    one turn, extends DisciplineRun
  coach.js        what the training needs: a picture and grandpa's advice (section 12)
  scene.js, hud.js, sounds.js   optional, once the run class gets long
```

Then register it, and nothing else needs to change:

```js
// js/disciplines/registry.js
import chugSiphon from './chug-siphon/index.js';
import massLift from './mass-lift/index.js';
import bottlecap from './bottlecap/index.js';

export const DISCIPLINES = [chugSiphon, massLift, bottlecap];
```

## 2. The description (`index.js`)

```js
export default {
    id: 'masskrug_stemmen',      // unique, stored with every result
    name: 'MASS LIFT',           // header and table titles
    short: 'LIFT',               // column in the overall table, up to 5 characters
    title: 'MASSKRUG LIFT',      // rules card
    rules: [                     // 1 to 4 lines
        { text: '1. HOLD [A] = LIFT, LET GO = SINK', color: '#CCCCCC' }  // fits up to 186px (about 46 characters)
    ],
    brief: [                     // two lines in large letters for whoever has played it before: up to 178px, in a duel 104, at a table 126
        { text: '[A] = LIFT. STAY AT THE CORD', color: '#00FF49' }
    ],
    takes: 40,                   // seconds for each player, from the card to the result: the slate of the innkeeper adds them up
    metric: { label: 'HOLD', unit: 's', decimals: 1, better: 'higher' },
    record: 32,                  // world record to beat until a player does better, in the metric's unit
    mistakes: 'SPILLS',          // what the judges call them
    judgeLines: {                // optional: what only makes sense here, up to 14 characters a line
        clara: { wild: ['STEADY HANDS!'], awful: ['WEAK WRISTS.'] } // wild, happy, fair, poor, awful
    },
    promille: -0.1,              // what a run does to the blood: above 0 only where somebody drinks
    counts: 2,                   // optional: how often its scores count in the overall table; for a finale
    memory: { take, give },      // optional: what all turns of an evening share, as plain data; it is on the tab (core/SavedGame.js) and comes back after an empty battery
    needs: ['strength', 'stamina', 'balance'], // what it is about, of TRAITS in shared/promille.js
    party: 'bier_her',           // optional: the song for a good result, instead of the waltz
    tricks: {},                  // optional: what the figures' tricks do here (section 7)
    trickTexts: {},              // optional: { fart: { pro: '...', con: '...' } } for the rules card
    grip: { kind: 'handle', after: 0.8 }, // optional: the warm-up (section 3); 'handle' or 'hose'
    coach: COACH,                // from coach.js: the training (section 12)
    createRun: (context) => new MassLiftRun(context)
};
```

`metric.better` decides who wins when two judges' scores are equal, and what counts as a
better result for the world record.

Pick `record` so that a good run beats it and an average one does not; bots like the ones in
`tests/chug.test.mjs` tell you what is possible. The runner does the rest: `outcome().value`
is compared with the record (unless the run has set `this.official = false`, because it was played under other
conditions: the Fair Run does so on its short course, which it takes if `context.field` says that many take part), and only a strictly better result, as displayed with
`metric.decimals`, replaces it. Keep the `id` once players have records under it. If you change the
rules so much that old results say nothing any more, add `recordId: '<id>_2'`: the records start anew.

## 3. One turn (`DisciplineRun`)

The constructor receives `{ player, synth, renderer, say, isMobile, musicPlayer, best, record }`.
`best` is the longest or fastest of this event so far, `{ value, name }` or `null`, and `record`
the world record: something to chase while the clock runs.
`player.promille` is the value **before** this run. What it does to the body is the same in every
event: `bodyAt(player.promille)` in `js/shared/promille.js` returns factors for `strength`,
`stamina`, `balance` and `technique`, 1 being sober. Apply those the event is about and list them as
`needs`: from the second event on the players can have a drink before their turn, and the slate
behind the tent shows them what it would change for this event (`js/ui/BreakScreen.js`). One or two
may help, three strong ones never should (three weak ones may, as long as nothing comes after it); `tests/drinks.test.mjs` shows how to measure that with bots.
`say(text, seconds)` puts a short message under the header.

| Method | When | Must |
| :--- | :--- | :--- |
| `animate(dt)` | every frame, rules card to result | call `super.animate(dt)` if you override it |
| `takeHold()` | the ritual is over, or was skipped: the hand goes to what it will hold | |
| `hold` (getter) | during the warm-up | where that hand is on the screen, for the close-up |
| `countIn(step)` | "Oans" (0), "zwoa" (1), "drei" (2) | |
| `begin()` | "G'suffa!": the countdown is over | |
| `play(dt, input)` | every frame of play | **required**, return `true` once the run is over |
| `outcome()` | once, right after that | **required**, see below |
| `celebrate(dt, time)` | every frame after the run | |
| `render(ctx)` | every frame | **required**, draw scene and readouts |
| `controls()` | while playing | labels of the touch buttons |
| `alarmed` (getter) | while playing | `true` turns the status line red |
| `finale` (getter) | after the run | seconds until the first card opens, if 2.55 are not enough |
| `signY` (getter) | count-in | where the sign with the number hangs, if 72 is in the way |
| `onPause()` | pause menu opens | |
| `destroy()` | the turn ends: finished, skipped or aborted | stop loops and timers you started |

`outcome()` returns:

```js
{
    value: 12.4,          // raw result, in the unit of metric
    score: 8.5,           // 1.0 to 10.0, the base score the judges start from
    mistakes: 1,          // lowers the judges' scores
    rating: 'IRON ARM!',  // result card
    details: 'SPILLS:1',  // result card, after the rating
    tricks: { fart: 2 }   // optional: what a trick did, the judges may react (section 7)
}
```

Keep the score curve a `static` function of the run class so that it can be tested.

### The warm-up

With `grip` in the description a turn has a warm-up between the rules card and the countdown (`{ kind: null }`: the ritual without the close-up of a hand):
first the habit of the figure (`shared/athlete/rituals/`), then its hand from close up, which takes
hold of a `'handle'` or a `'hose'` finger by finger (`shared/athlete/closeUp.js`). `after` is the
time the event needs in between, for a waitress or a few steps. For another thing to hold add a
picture to `things` in `closeUp.js`. From a contestant's second turn on only the best two seconds
are shown (`highlight` of the ritual), and the hand closes at once.

While it goes on, `run.warmUp` is there, and as long as it is `acting` it draws the contestant:

```js
if (run.warmUp?.acting) return run.warmUp.drawFigure(ctx, x, GROUND);
```

Leave out the buttons while `run.warmUp` is set: the close-up needs the place, and there is nothing
to press. A tap skips the whole warm-up, so nothing that matters may happen in it: `takeHold()`
is called in any case, once, before `countIn(0)`.

## 4. Input

`input.isJustPressed(action)` for taps, `input.isPressed(action)` for holding.

| Action | Keyboard | Touch | Gamepad |
| :--- | :--- | :--- | :--- |
| `BUTTON_A` | A, ← | barrel A, left half of the picture | A, d-pad left |
| `BUTTON_B` | D, B, → | barrel B, right half of the picture | B, d-pad right |
| `START` | Enter, Space | middle button, both halves at once | Start |

`PAUSE` belongs to the app. `controls()` returns for example:

```js
{ mode: 'split', labels: { a: 'UP', start: '—', b: 'DOWN', startDim: true } }
```

`mode: 'split'` maps the two halves of the picture to A and B, `mode: 'start'` makes any tap
on the picture START. (`'two'` gives each of two players a half of the picture or keyboard, section 10. `'many'` counts every single tap for a whole table, see
`input.takeTaps()`; the tug of war in front of the jury uses it.) A label of `—` hides that button. On a phone in landscape there are no
buttons with labels: there the barrels of `drawActionButtons` are the buttons, so draw them, with a caption.

## 5. Drawing

The stage is 320 × 200. Use whole pixels. A screen wider than 16:10 shows more of the tent on both
sides, see [Wide screens](#wide-screens); what you draw stays at x 0 to 319 all the same.

*   **Areas:** y 0–23 is the header, y 26–40 the status line. While playing, the bottom
    strip below y 172 is free for your own controls; otherwise the name plate sits there.
*   **Text:** `drawText(ctx, text, x, y, maxWidth)` from `render/PixelFont.js`, never
    `ctx.fillText`. Set colour, alignment and size on the context as usual; only the number
    in `ctx.font` matters:

    | Size | Face | Width per character |
    | :--- | :--- | :--- |
    | up to 7px | 3 × 5, capitals | 4 px (M, N, W: 6 px) |
    | 8–11px | 5 × 7 | 6 px |
    | 12–17px | 5 × 7, doubled | 12 px |
    | from 18px | 5 × 7, tripled | 18 px |

    Text wider than `maxWidth` is set in the next smaller face, and shortened as a last resort.
*   **Colours:** `rgb([r, g, b])` from `render/palette.js`, each channel 0 to 7.
*   **Nothing is see-through:** no `rgba()`, no `globalAlpha`. Light is another palette (`inLight`, `inCone` from `render/light.js`),
    shadows and glow are dots (`castShadow`, `halo` from `render/raster.js`). `tests/light.test.mjs` finds whatever is not.
*   **Shared parts** in `js/shared/`: the tent (below), `board` (the slate every readout is
    written on), `drawActionButtons`, `drawMiniFlag`, `drawWavingFlag`, `this.particles`.
*   **Many pixels that never change:** `painted(width, height, paint)` from `render/painted.js`
    paints them once.
*   **Shake:** set `this.shakeTimer` and draw the scene inside `this.withShake(ctx, draw)`.

### Wide screens

`view` from `render/view.js` says how much can be seen: from `view.left` (0, or down to −110) to
`view.right` (320, or up to 430). The tent, the barrels and the confetti look after themselves.
For your own parts:

*   Everything the player must see or read stays on the stage, x 0 to 319.
*   Whatever covers the whole picture (a flash, a dark hall, a beam of light) goes from
    `view.left` and is `view.width` wide.
*   Whoever leaves at the side goes on to `view.right + width`, or they vanish in mid-air.
*   A background of your own: `paintedWide(height, (ctx, from, to) => { ... })` from
    `render/painted.js` paints it once per width.

Try it with a browser window of 1600 × 640, and with 1000 × 800, where there are no wings.

### The tent

Nearly every event takes place on the stage of the same tent: `shared/tent/Festzelt.js` brings the
guests, the brass band, the crowd and their voices. The middle, x 102 to 218 above the boards at
y 172, belongs to the event.

```js
constructor(context) {
    super(context);
    this.tent = new Festzelt({ player: this.player, early: this.early }); // early: training
    this.tent.hum.start(this.synth);
}
animate(dt) {
    super.animate(dt);
    this.tent.update(dt, { heat: this.heat(), notes: null }); // 0..1: how exciting is it?
}
render(ctx) {
    this.tent.drawBack(ctx);
    // ... the event ...
    this.tent.drawFront(ctx);    // the first row, from behind
    // ... the readouts ...
}
onPause() { super.onPause(); this.tent.hum.setHeat(0); }
destroy() { this.tent.hum.stop(); }
```

*   `tent.pulse()`: something was done well. They clap, nod and chant on it.
*   `tent.react(act, seconds, 'WHOA!!')`: something happened. `ACTS` lists what they can do, from
    `toast` to `count`; the text is optional. The matching voices are in `tentSounds.js`.
*   `tent.tint = 'blue'`: another light for the whole tent, whoever is on the stage excepted. `null` turns it off.
*   `tent.absent = ['waitress', 'dog']`: whoever is on the stage cannot be at the tables as well.
*   An event outside does without `Festzelt` and brings a place of its own; `shared/tent/outside.js` has the sky, the meadow and
    the canvas with the shadows on it, by night and by day (`can-stab/yard.js`). The band is then heard through the canvas: `playTrack(..., { muffled: 750 })` and `setMuffled()`.
*   `notes` is what the band plays: `{ melody, second, low, drum }`, as `MusicPlayer.getNotes()`
    returns it. With `beat` as well, everybody sways to the song.

## 6. The player's figure

Every player picks one of 16 figures in the lobby. `player.look` holds its id, and
`getLook()` turns that into the description (`js/shared/athlete/looks.js`). Draw the figure
the player chose, never a fixed one.

```js
import { getLook } from '../../shared/athlete/looks.js';
import { drawFrontFigure } from '../../shared/athlete/front.js';

drawFrontFigure(ctx, getLook(this.player.look), x, groundY, {
    mood: 'normal',   // normal, choking, asleep, burpSwell, burpBlast, done
    arms: 'hold'      // rest, or hold: the right hand is raised to the mouth
});
```

The figure is about 80px tall, `x` is its middle and `groundY` the line it stands on. With
`arms: 'hold'` the right hand is raised to `x + 18`, `groundY - 61` and the mouth waits at
`x + 4`, `groundY - 56`: draw the hose or the mug between the two. Further settings: `bob`, `belly`, `puff`, `swallowing`, `gulp`, `lift`, `tilt`,
`time` and `sweat` (see the file).

With `arms: 'stretch'` the right arm goes straight out to the side, `angle` up or down; `free`
puts the left hand anywhere, `eyes`, `brows` and `mouth` replace the figure's own (`effort.js` has
the strained ones), and `crouch`, `knees`, `sway`, `air` and `neck` move the rest.
The sixteen are not equally tall (`shared/athlete/builds.js`). If your event has something at a fixed
height, pass `level: 'mouth'` or `level: 'shoulders'`: then these are where the plain figure has them,
`mouth` 56 px and the middle of a stretched arm 45 px above the ground. Long figures bend their knees for that, small
ones are lifted, and the crate under them is yours to draw: `drawCrate(ctx, x, groundY,
levelled(look, 'mouth').crate)` from `shared/athlete/footing.js`. With `rises` 0..1 they get there bit by
bit, `playFooting()` in `takeHold()` is how that sounds. If there is no such thing in your event,
leave `level` out and let them be as tall as they are.

`drawFrontFigure` returns where head, mouth, fist, hand and belt have ended up, so that whatever
you draw on top stays with the figure. `mass-lift/figure.js` turns the state of a run into such a
pose, and that is all there is to its animations.

For a figure seen from the side (running, striking, cheering), `athleteSheet(look)` from
`sheet.js` returns a 12-pose sprite sheet and its frames. Somebody who is not on the list of players brings poses and
a drawing of their own: `ui/opening/leads.js` with `ui/opening/Actor.js` shows how. For a list,
`drawPortrait(ctx, look, x, y)` draws a 9 × 9 head.

A new hairstyle, hat or colour belongs in `looks.js` and in the three files that draw it
(`front.js`, `sideSheet.js`, `portrait.js`). `tests/athlete.test.mjs` checks that the
figures of one row stay easy to tell apart.

## 7. Tricks

Every figure has one of eight tricks (`perk` in `looks.js`; a man and a woman share it).
`js/shared/athlete/perks.js` holds what the player reads and what works in every event:

*   `judges(cards, turn)` changes the cards the judges hold up.
*   `judge` names the judge who reacts: the judges' screen draws and plays it at that desk,
    and the judge acts it out (`TRICK_HOLD` and `TRICK_REACT` in `shared/judges/director.js`).
*   `promille` multiplies the discipline's promille where it is above 0, and that of their own drinks.

A trick that changes how you play (`turbo`, and those marked `onPlay`) only exists where
the event implements it. The description lists those under `tricks`, keyed by the perk's
id, and the run reads its own with `perkIdOf(this.player)`:

```js
// mass-lift/tricks.js
export const TRICKS = {
    turbo: { at: 11, sip: 0.07, hiccups: 5, shake: 1.5 },   // whatever this event means by it
    fart: { at: [11, 20.5], push: 0.4, light: 1.6 }
    // ...
};
```

`outcome().tricks` says what actually happened (`{ fart: 2 }`), so that Clara only holds
her nose if there was something to smell. The rules card announces a trick only where it
does something. The texts in `perks.js` are written about drinking; `trickTexts` of the
description replaces them where they do not fit. Chug Siphon's side is `chug-siphon/tricks.js` (numbers) and
`ChugSiphonRun.js`; `tests/tricks.test.mjs` checks each trick, and `tests/balance.test.mjs` and
`tests/mass-balance.test.mjs` let bots of four skill levels play with and without it, so that
none becomes the obvious choice (`tests/duel-balance.test.mjs` counts who wins as well). `tests/bots.mjs` has the dice and the hands for that.

Every trick should be seen and heard when it acts, and a trick that only counts at the
judges' desk gets a moment of its own during the turn (`flourish()` in `ChugSiphonRun.js`:
it changes nothing and stays out of `outcome().tricks`). The pictures that several screens
share are in `js/shared/trickArt.js`, the sounds in `js/shared/trickSounds.js` (Xaver hiccups the
same way wherever he is: `playHic(synth, pan)`); an event
draws its own moments on top (`chug-siphon/effects.js`).

## 8. Sound

Put the sounds of an event next to it (`sounds.js`) and synthesise them with
`synth.playTone(freq, startTime, duration, volume, detune, instrument)`.
The synth has ready-made `playSelectSFX()`, `playConfirmSFX()` and `playErrorSFX()`.

A phone speaker plays little below about 400 Hz: a signal the player has to react to needs
a high tone. When a barrel turns gold, `playGold(synth, pan)` from `js/shared/trickSounds.js` rings
on that side: it is the same in every event, so nobody has to learn it twice. Add new feedback
sounds to the list in `tests/e2e/audio.mjs`, which measures how loud they are.

## 9. Tests

*   To try it yourself, open the game with `?event=3` (its place in the registry): a tournament of that event alone.
*   Keep the game logic free of DOM access, so a bot can play it in Node with a simulated
    clock. See `tests/chug.test.mjs`: it checks the score curve, a perfect run, a poor run
    and that the frame rate makes no difference.
*   `tests/runner.test.mjs` checks every registered description for completeness.
*   `npm test` should be over in less than half a minute. A test that plays hundreds of evenings or paints every
    picture gets `SLOW` from `tests/slow.mjs` as its second argument; then only `npm run test:all` and CI run it.
*   The [festival booklet](../guide/index.html) needs a double page for it, a story on the left and the rules on the right:
    pictures in `tools/guide/motifs.js`, taken with `node tools/capture_guide.mjs <name>`; every number in an element with
    `data-fact`, and what the game says about it in `FACTS` or `POINTS` of `tests/guide.test.mjs`. A booklet has a multiple of
    four pages, so something else has to make room, or two pages more need two pages more.
*   Last of all comes the round of the [Scout Rule](./bierfest-games-programming-conventions.md#1-the-scout-rule-pfadfinder-regel): look about where you have been working, and leave one thing prettier than it was.
*   `npm run test:e2e` clicks through the whole game in a browser. It plays each turn with
    the steps written for Chug Siphon, so a new event needs its own steps in
    `tests/e2e/smoke.mjs`.

## 10. Two at a time

With `chase: true` everybody runs alone, but the last one of the overall table starts first and the leader last: the finale.

With `duel: true` in the description a turn belongs to two players, and `opponent` says who sits
down with whoever is left over:

```js
duel: true,
opponent: { id: 'house_smith', name: 'THE SMITH', look: 'smith', sponsor: null, promille: 0, house: true },
```

`Tournament` pairs neighbours of the overall table, the best two last. A player with `house: true` has
no bottle, sets no records and appears in no table; how they play is up to the event
(`finger-pull/smith.js`). What is different for the run:

*   The constructor receives `players` as well, left and right. `player` is the one on the left.
*   `loses` in the description, up to 18 letters, is what the result card says about whoever has not won, instead of `IS LYING THERE.`
*   Both say that they are ready, then both do the best two seconds of their ritual side by side. While
    that goes on, `run.rituals` holds the two of them; draw each with `drawFigure(ctx, x, y)` as long
    as it is `acting`. There is no close-up of the grip and no countdown: then comes `begin()`, and
    the start signal is the event's own business, because a duel may need several of them.
*   `controls()` returns `mode: 'two'`. Then `BUTTON_A` is the left half of the picture or keyboard and
    `BUTTON_B` the right one, both can be held at the same time without that being `START`, and the
    letters are no shortcuts. Read them with `isPressed()`.
*   `outcome()` returns an array of two, and each entry says `won: true` or `false` as well.
*   `drawFrontFigure(..., { mirrored: true })` turns a figure to the other side; what is written on it
    can still be read. `seat: 15` lets it sit that many pixels above the ground, and `fist` puts the fist
    of a stretched arm at a height of your choice, however tall somebody is.
*   Tricks: read both with `perkIdOf(player)` (a house player has none), return `tricks` with each of the two
    outcomes, and let every trick come once in a duel. The one it hits has to be able to see what has
    happened and still be able to win. The rules card shows the `pro` line of both, 118 px wide.
*   `leaning()` in `render/leaning.js` bends a drawing to the side while its feet stay where they are.

The cards before and after (`shared/DuelViews.js`), two cards per judge, the rope between the two and
the tables need nothing from you. Two buttons on one phone: say with the picture whose side is whose, and
never let one player's fault cost the other anything.

## 11. A whole table

With `table: 4` in the description a turn belongs to up to four players, who take turns inside the run
(`bottle-caps/`, `table-four/`). `Tournament` makes as few tables as possible, all of about the same size; whoever is last
in the overall table begins, and the best table comes last. What is different for the run:

*   The constructor receives `players` in the order they play. One player alone is possible.
*   After the rules card comes `begin()` at once: no ritual, no countdown. Let everybody do theirs when they
    first step up (`new WarmUp({ look, kind: null, short: true, synth })`), and let any button skip it.
*   `get headline()` is what the header says while they play: whose turn it is.
*   `outcome()` returns an array, one entry for each player.
*   Read held buttons only after they have been up once: the last player may still have a thumb on `A`.
*   Keep a turn short. With four at the table everybody else waits for it.

The cards before and after are in `shared/TableViews.js`. The jury looks at two results at a time
(`Tournament.jury`).

## 12. Training

Every event can be trained (`core/Training.js`, `ui/TrainingScreen.js`), and it does not have to know much
about it. It is the same run in the same tent, only in the morning, before it opens
(`shared/tent/morning.js`):

*   `this.early` is true. Pass it on to `Festzelt`, which then sends the guests home and turns off the
    lamps. The voices in `tentSounds.js` become one or two by themselves.
*   `this.again` is true from the second go on: no rules card, no ritual, no close-up of the grip, straight to the
    countdown, or to `begin()` where there is none. If your run lets anybody do a ritual by itself (section 11),
    leave it out then.
*   A duel is against the `opponent` or a friend, a table seats one or two.
*   `coached()` is called when the card opens. Grandpa sits in front of it, asleep: if he is anywhere else in your
    picture, take him away.
*   World records are not touched, and what the run does to the blood is forgotten.

`coach.js` has what is only true for your event:

```js
export const COACH = {
    icon: ['.....kkk.....', ...],                   // 17 rows of 17 to 21 pixels on the beer mat, colours in shared/training/icons.js
    boast: ['IN 58 I HELD IT', 'UNTIL 59.'],       // on the training screen, two lines up to 92 px
    mistakes: [['SHORT PRESSES.', 'QUICK BEER IS WET BEER.']], // after a go with mistakes, up to 104 px
    low: [['STAY AT THE CORD.', 'THERE IT WEIGHS LESS.']],     // below a score of 7
    high: [['KEEP A BREATH', 'FOR THE WASP.']]                 // from 7 on
};
```

Every tip has to be **true**: first what to do, then the joke. Two in each list, so that he does not repeat himself.
`tests/training.test.mjs` measures the lines and plays every event through.

## 13. On the children's day

Some events can be played by children as well: `js/disciplines/kids.js` has a list of them, each made from the
description of the grown-ups' event with a record of its own. Put yours in if nobody has to drink anything in it. An
event in which the drinking is the game stays out.

*   `promille` is 0 there, whatever your description says, and `context.kids` is true, if something has to be different.
*   **The colour of a drink** goes through `poured()` (`render/occasion.js`), whether children are ever going to see it or
    not. Beer comes out as beer, and as raspberry on their day.
*   **What is said** needs nothing: `drawText()` asks the dictionary of `shared/kids/words.js`. Only whoever wraps a line
    or says it letter by letter has to ask first, with `spoken(text)`.
*   `tests/kids.test.mjs` reads every line in the village. If it does not like one of yours, write another one for the
    children into `words.js`.
