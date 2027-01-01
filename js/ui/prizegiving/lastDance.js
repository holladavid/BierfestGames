import { view } from '../../render/view.js';

/**
 * The script of the last picture: he puts down his beer, for the first time since four o'clock, and takes her hand. Behind the two of them
 * everybody goes home, one after the other, for as long as somebody wants to look at it. Like script.js: nothing in here draws or sounds.
 *
 * The song is data/music/gute_nacht.json: after a verse of a good half minute the band has gone, and only the tuba is left.
 */
const at = (cues, time) => cues.findLast((cue) => time >= cue[0]) ?? cues[0];
const ramp = (time, from, to) => Math.max(0, Math.min(1, (time - from) / (to - from)));

/** s after which somebody can go home. */
export const SIGNS = 4.4;
/** One, two, three at 92 beats a minute; the first bar is only the upbeat. */
export const BAR = (3 * 60) / 92;
const [PUTS, LETS_GO, ASKS, DANCES] = [1.3, 1.75, 2.5, 3.5];

export const FLOOR = 170;
const HE = [[0, 'admire'], [0.7, 'gaze'], [PUTS, 'puts'], [ASKS, 'asks'], [DANCES, 'dance']];
const SHE = [[0, 'stand'], [LETS_GO, 'tense'], [ASKS + 0.3, 'curtsy'], [DANCES, 'dance']];
const APART = 17;         // px between the two of them while they dance

/** The two of them: { he, she: { pose, x, flip }, hers: is she in front?, step: of the waltz }. */
export function coupleAt(time) {
    const [, him] = at(HE, time);
    const [, her] = at(SHE, time);
    if (time < DANCES) {
        const turned = time >= PUTS && time < ASKS;                              // to the podium
        return { he: { pose: him, x: 137, flip: turned }, she: { pose: her, x: 137 + Math.round(42 - 25 * ramp(time, ASKS + 0.3, DANCES)), flip: true }, hers: false, step: 0 };
    }
    const beats = ((time - DANCES) / BAR) * 3;
    const bar = Math.floor(beats / 3);
    const turned = Math.floor(bar / 2) % 2 === 1;                                 // every two bars they change places
    const middle = 160 + [0, 3, 6, 3, 0, -3, -6, -3][bar % 8];
    const left = middle - (APART + 1) / 2;
    const [he, she] = turned ? [left + APART, left] : [left, left + APART];
    return { he: { pose: 'dance', x: he, flip: turned }, she: { pose: 'dance', x: she, flip: !turned }, hers: turned, step: Math.floor(beats) % 6 };
}

/** His Mass: in his hands, on the block of the winner, and then somebody has waited long enough. `left` 1..0. */
export const MASS = { lands: LETS_GO, sniffs: 5.2, drinks: 6.4, empty: 9.6 };
export const massAt = (time) => ({ stands: time >= MASS.lands, lifted: ramp(time, MASS.sniffs, MASS.drinks), left: 1 - ramp(time, MASS.drinks, MASS.empty), gone: time > MASS.empty + 0.5 });

/** The bus, and five who have only wanted to have a look: [x of the bus, x of each of the five], null while they cannot be seen. */
export const BUS = { from: 8, pace: 74, them: 10, runs: 58 };
export function busAt(time) {
    const x = view.left - 90 + (time - BUS.from) * BUS.pace;
    const five = Array.from({ length: 5 }, (_, i) => Math.round(view.left - 30 - i * 24 + (time - BUS.them) * BUS.runs));
    const out = view.right + 100;
    return { bus: time > BUS.from && x < out ? Math.round(x) : null, five: time > BUS.them && five.at(-1) < out ? five : null };
}

/** The door of the loo. For the first time tonight it opens from the inside. */
export const LOO = { opens: 16.5, shuts: 20.5 };
/** The mayor has to sweep: how far his broom has come, 0 to 1, and which stroke that is. */
export const BROOM = { from: 21, to: 31, strokes: 8 };
export function broomAt(time) {
    if (time < BROOM.from || time > BROOM.to) return null;
    const t = ramp(time, BROOM.from, BROOM.to) * BROOM.strokes;
    const push = Math.min(1, (t % 1) * 1.6);
    return { stroke: Math.floor(t), push, reach: Math.min(1, (Math.floor(t) + push) / (BROOM.strokes - 2)), leaves: t > BROOM.strokes - 1 ? t - BROOM.strokes + 1 : 0 };
}

/** In this order they go home. The tuba stays; its player does not. */
export const LEAVE = { drums: 12, trombone: 15.5, trumpet: 19, horn: 22.5, accordion: 26, clarinet: 29.5 };
export const TUBA = { alone: 31, goes: 68, dark: 96 };
const HOME = 30;          // px a second
/** Who of the band is on the way, and how far: [{ part, since }]. */
export const homewards = (time) => [...Object.entries(LEAVE), ['tuba', TUBA.goes]].filter(([, from]) => time >= from && time < from + 6).map(([part, from]) => ({ part, since: time - from, way: Math.round((time - from) * HOME) }));
export const stillThere = (part, time) => time < (part === 'tuba' ? TUBA.goes : LEAVE[part]);

/** What is to be heard once: [s, what]. */
export const NOISES = [[LETS_GO, 'thud'], [ASKS + 0.5, 'curtsy'], [MASS.sniffs, 'moo'], [MASS.drinks, 'slurp'], [MASS.empty + 0.3, 'burp'], [BUS.from, 'honk'], [BUS.from + 0.3, 'engine'], [BUS.them + 0.4, 'wait'], [BUS.them + 1, 'feet'],
    [LOO.opens, 'creak'], [LOO.shuts, 'slam'], ...Array.from({ length: BROOM.strokes - 1 }, (_, i) => [BROOM.from + (i * (BROOM.to - BROOM.from)) / BROOM.strokes, 'sweep']), [TUBA.dark, 'click']].sort((a, b) => a[0] - b[0]);
