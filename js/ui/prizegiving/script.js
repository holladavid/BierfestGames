/**
 * The script of the prize-giving: who does what, and when. Nothing in here draws or sounds; poses of the leads are those
 * of opening/leads.js, seconds count from the beginning of each picture.
 *
 *   1  The morning after. Everybody lies where they have fallen, a flute is awake, a hen is supposed to crow, and
 *      somebody cannot find his hat. Then he finds the empty keg.
 *   2  The entrance: everybody who has taken part, one after the other, and the village claps.
 *   3  The podium (VictoryPodium.js).
 */

/** [from which second on, what] */
const at = (cues, time) => cues.reduce((now, cue) => (time >= cue[0] ? cue : now), cues[0]);
const ramp = (time, from, to) => Math.max(0, Math.min(1, (time - from) / (to - from)));

// --- 1  The morning after -------------------------------------------------------------------------------------------

/** s until the mallet comes down: exactly where the flute would have had her last note (data/music/morgenstimmung.json). */
export const BOOM = 7.5;
export const MORNING_LASTS = 9.1;
/** Where things are: the cow with his hat, the empty keg, and the line on which he walks, behind those who sleep. */
export const MEADOW = { cow: 116, keg: 199, path: 151 };
const HER_FACE = 101;    // where he stands when they look at each other
const AT_THE_KEG = 180;
const STEP_IN = 45;      // px a second

/** Everybody has found a place of their own; the first ones are in the middle of the picture. (x, y) is where they lie. */
export const BEDS = [
    { x: 118, y: 189 }, { x: 78, y: 165 }, { x: 72, y: 189 }, { x: 126, y: 165 }, { x: 164, y: 189 }, { x: 30, y: 165 }, { x: 26, y: 189 }, { x: 210, y: 189 }
];
/** Who lies where: `looks` in the order of the beds. Whoever brings a chair needs room above, and that there is only at the back. */
export function bedsFor(looks) {
    const at = looks.indexOf('sepp');
    const back = BEDS.findIndex(({ y }, i) => i < looks.length && y < 170);
    if (at < 0 || back < 0 || BEDS[at].y < 170) return looks;
    const swapped = [...looks];
    [swapped[at], swapped[back]] = [looks[back], looks[at]];
    return swapped;
}

const HE = [ // from when, pose, and where he goes meanwhile: [x at the beginning, x at the end]
    [0, 'march', null],
    [5.0, 'misses', [HER_FACE, HER_FACE]],
    [5.95, 'salute', [HER_FACE, HER_FACE]],
    [6.3, 'march', [HER_FACE, AT_THE_KEG]],
    [7.0, 'spit', [AT_THE_KEG, AT_THE_KEG]],
    [7.24, 'wind', [AT_THE_KEG, AT_THE_KEG]],
    [BOOM, 'strike', [AT_THE_KEG, AT_THE_KEG]],
    [8.2, 'stand', [AT_THE_KEG, AT_THE_KEG]]
];
const FINDS_IT = 5.95;

/** He, `time` seconds into the morning: { pose, x, hatless, quick: he is in a hurry }. */
export function masterAt(time) {
    const cue = at(HE, time);
    const [from, pose, way] = cue;
    if (!way) return { pose, x: HER_FACE - STEP_IN * (HE[1][0] - time), hatless: true, quick: 1 };
    const until = HE[HE.indexOf(cue) + 1]?.[0] ?? Infinity;
    const x = way[0] === way[1] ? way[0] : way[0] + (way[1] - way[0]) * ramp(time, from, until);
    return { pose, x: Math.round(x), hatless: time < FINDS_IT, quick: way[0] === way[1] ? 1 : 2 };
}
/** The cow does not say how she came by it. */
export const cowHasHat = (time) => time < FINDS_IT;

/** She is paid for this. [from when, what she does, what she says] */
const HEN = [[0, 'sits', null], [1.5, 'stands', null], [2.0, 'flutters', 'COCK-A...'], [2.7, 'stands', 'COCK-A...'], [3.1, 'pecks', '...DOODLE...'], [3.9, 'sits', '...WHATEVER.'], [5.0, 'sits', null], [BOOM, 'flutters', null]];
export const CROWS = 2.0;
export const GIVES_UP = 3.9;
export function henAt(time) {
    const [, kind, says] = at(HEN, time);
    return { kind, says, up: time > BOOM ? Math.round(Math.abs(Math.sin((time - BOOM) * 9)) * 12 * Math.max(0, 1 - (time - BOOM))) : 0 };
}

/** What is said on the meadow: [from, to, who, what]. */
const WORDS = [[5.15, 6.25, 'he', 'MADAM. MY HAT.']];
export const wordsAt = (time) => WORDS.find(([from, to]) => time >= from && time < to) ?? null;

/** How it gets light: a name of render/light.js, and how much mist there still is, 0 to 1. */
export const lightAt = (time) => (time < 2.4 ? 'fair6' : time < 5 ? 'fair7' : time < BOOM ? 'fair8' : null);
export const mistAt = (time) => 1 - ramp(time, 1, 7);

/** Whoever has slept: { up: px off the ground, pose, awake }. `i`: some are quicker than others. */
export function sleeperAt(time, i) {
    const since = time - BOOM - (i % 4) * 0.05;
    if (since < 0) return { pose: 'back', up: 0, awake: false };
    if (since < 0.5) return { pose: 'up_0', up: Math.round(Math.sin((since / 0.5) * Math.PI) * 22), awake: true };
    return { pose: 'dizzy', up: 0, awake: true };
}

// --- 2  The entrance ----------------------------------------------------------------------------------------------------

/** Where the two leads stop, and between which marks the athletes stand; the ground they walk on. */
export const MARKS = { master: 203, maid: 180, middle: 87, room: 148, ground: 168 };
/** s that the trumpets take before the march begins (data/music/radetzky.json: eight beats at 104). */
export const CALL = (8 * 60) / 104;
const WIDEST = 30;        // px from one athlete to the next
const PACE = 46;          // px a second
export const AT_ONCE = 1.2;      // promille from which nobody walks straight any more
export const BARROW_FROM = 2;    // ...and from which nobody walks

/**
 * The entrance of `many` athletes: { marks: x of everybody, arrives: s, lasts, calls: from which second on the march plays }.
 * `short`: this village has seen them march in before.
 */
export function entranceOf(many, { short = false } = {}) {
    const step = many > 1 ? Math.min(WIDEST, MARKS.room / (many - 1)) : 0;
    const right = MARKS.middle + (step * (many - 1)) / 2;
    const first = short ? 2.4 : CALL + 1.2;
    const apart = short ? 0.4 : many < 4 ? 1.7 : many < 6 ? 1.3 : 1;
    const arrives = Array.from({ length: many }, (_, i) => first + i * apart);
    return {
        short, apart, arrives,
        marks: arrives.map((_, i) => Math.round(right - i * step)), // the first one goes furthest
        leads: short ? 1.4 : CALL - 0.3,
        lasts: arrives.at(-1) + (short ? 1.6 : 2.4)
    };
}

/** How far somebody has got who has to be at `mark` at `arrives`: { x, walks, since: s since they stand there, or below 0 }. */
export const walkAt = (time, mark, arrives, pace = PACE) => ({ x: Math.round(mark - pace * Math.max(0, arrives - time)), walks: time < arrives, since: time - arrives });

/** The two in front. He bows to the people, she shows them what there is to win. */
export function leadsAt(time, { leads }) {
    const he = walkAt(time, MARKS.master, leads, 60);
    const she = walkAt(time, MARKS.maid, leads + 0.25, 60);
    const since = time - leads;
    return {
        he: { ...he, pose: he.walks ? 'march' : since < 1.9 ? 'salute' : 'stand' },
        she: { ...she, pose: she.walks ? 'carry' : 'present' },
        says: since > 0.15 && since < 2.4 ? 'LADIES AND GENTLEMEN: THE SURVIVORS!' : null
    };
}

/** Whose name is on the board: the last one who has come in, or null. */
export function calledAt(time, { arrives, apart }) {
    const last = arrives.findLastIndex((when) => time >= when - Math.min(0.5, apart / 2));
    return last < 0 ? null : last;
}

/** Everybody is there: from now on they cheer. */
export const allThere = (time, { arrives }) => time > arrives.at(-1) + 0.7;
