/**
 * The script of the second half of the prize-giving, where people get something. Like script.js: nothing in here draws or
 * sounds, and seconds count from the beginning of each picture.
 *
 *   3  Certificates (desk.js): from the last one to the fourth, each with something that has really happened
 *      (certificates.js). Whoever is last gets the red lantern as well, and it is lit.
 *   4  The podium (VictoryPodium.js): three of them are standing there already, below tablecloths. Third, second, silence,
 *      first; three cheers; the winner gets what it says in the sign-up book (wishes/); and then the flag.
 */

// --- 3  Certificates --------------------------------------------------------------------------------------------------

/** Within the seconds that belong to one of them: when they are there, when the stamp lands, when the lantern changes hands. */
export const TURN = { comes: 0.4, stamp: 1.0, lantern: 1.9, leaves: 0.25 };
const EACH = 3.2;
const WITH_LANTERN = 4.9;
const ON_ONE_SHEET = 4.2;
/** The podium has three places. */
export const PLACES = 3;

/** `many`: results; `atOnce`: all of them on one sheet. { starts: [s], lasts }, the last one of the table first. */
export function deskPlan(many, { atOnce = false } = {}) {
    const guests = Math.max(0, many - PLACES);
    const starts = [];
    let time = 0;
    for (let i = 0; i < (atOnce ? Math.min(1, guests) : guests); i++) {
        starts.push(time);
        time += atOnce ? ON_ONE_SHEET : i ? EACH : WITH_LANTERN;
    }
    return { starts, lasts: time, atOnce, guests };
}

/** Whose turn it is: { i, since, left: s until the next one }, i counts from the last place. */
export function turnAt(time, { starts, lasts }) {
    const i = Math.max(0, starts.findLastIndex((start) => time >= start));
    return { i, since: time - starts[i], left: (starts[i + 1] ?? lasts) - time };
}

/** One stamp each; for all of them at once as many as there are, one after the other. */
export const stampsOf = ({ atOnce, guests }) => (atOnce ? Array.from({ length: guests }, (_, i) => TURN.stamp + i * 0.24) : [TURN.stamp]);

// --- 4  The podium -----------------------------------------------------------------------------------------------------

/** What happens after a name has been called: the hands come from behind, the medal is above the head, on the chest, a pat, gone. */
export const HANDS = { reach: 0.4, above: 0.62, down: 1.05, pat: 1.45, gone: 1.7 };
/** The echo lives behind the Alps, and it answers from both ends of the valley: [from when on, how loud]. */
export const ECHO = [[0.75, 1], [1.55, 0.5]];
export const FACT = 1.55;           // s after the call until there is something to read about them
const DROP = 34;                    // px from above the head to the chest
/** Three cheers: beats of data/music/hoch.json on which everybody is in the air, and after how many the anthem follows. */
export const CHEERS = [0, 4, 10];
export const HOCH = { bpm: 126, beats: 12 };
const SINGS = (HOCH.beats * 60) / HOCH.bpm;

/**
 * calls: [first, second, third] in s; rolls: [from, to]; hush: nobody breathes; hoch: they sing; wish: the winner gets it;
 * hoist: the flag. `wish`: s that it takes (wishes/index.js).
 */
export function honoursOf({ short = false, wish = 0 } = {}) {
    if (short) {
        const calls = [5.6, 3.4, 1.2];
        return { calls, rolls: calls.map((call) => [call - 0.6, call]), hush: [0, 0], hoch: 7.2, wish: 7.2 + SINGS, hoist: 7.2 + SINGS + wish };
    }
    const calls = [12.6, 5.8, 1.7];
    return { calls, rolls: [[11.0, 12.6], [4.9, 5.8], [0.8, 1.7]], hush: [9.4, 11.0], hoch: 14.9, wish: 14.9 + SINGS, hoist: 14.9 + SINGS + wish };
}

/** Everything that happens once, in order: [{ at, what, rank }]; `sounds` of the wish: [{ at: s after it has begun, play }]. */
export function cuesOf({ calls, rolls, hush, hoch, wish, hoist }, sounds = []) {
    const cues = calls.flatMap((call, rank) => [
        { at: rolls[rank][0], what: 'roll', rank }, { at: call, what: 'call', rank }, { at: call + HANDS.down, what: 'medal', rank },
        ...ECHO.map(([after], i) => ({ at: call + after, what: 'echo', rank, i })), { at: call + FACT, what: 'fact', rank }
    ]);
    if (hush[1] > hush[0]) cues.push({ at: hush[0], what: 'hush' });
    cues.push(...CHEERS.map((beat, i) => ({ at: hoch + (beat * 60) / HOCH.bpm, what: 'cheer', i })), { at: hoch, what: 'hoch' }, { at: hoist, what: 'hoist' });
    if (hoist > wish) cues.push({ at: wish, what: 'wish' }, ...sounds.map(({ at, play }) => ({ at: wish + at, what: 'sound', play })));
    return cues.sort((a, b) => a.at - b.at || (a.what === 'hoch' ? -1 : 0));
}

/** How far above the chest the medal is, `since` seconds after the call; null while there is none. */
export function medalHeight(since) {
    if (since < HANDS.reach) return null;
    if (since >= HANDS.down) return 0;
    if (since < HANDS.above) return DROP;
    const t = (since - HANDS.above) / (HANDS.down - HANDS.above);
    return Math.round(DROP * (1 - t * t));
}

/** How far up her hands are, 0 (behind the shoulders) to 1 (where the medal is), or null when there are none. */
export function handsAt(since) {
    if (since < HANDS.reach - 0.18 || since >= HANDS.gone) return null;
    if (since < HANDS.reach) return (since - HANDS.reach + 0.18) / 0.18;
    return since < HANDS.pat ? 1 : 1 - (since - HANDS.pat) / (HANDS.gone - HANDS.pat);
}

/** Which beat of the three cheers was the last one, and how many seconds ago: { i, since } or null. */
export function cheerAt(time, { hoch, wish }) {
    if (time < hoch || time >= wish) return null;
    const i = CHEERS.findLastIndex((beat) => time >= hoch + (beat * 60) / HOCH.bpm);
    return { i, since: time - hoch - (CHEERS[i] * 60) / HOCH.bpm };
}
