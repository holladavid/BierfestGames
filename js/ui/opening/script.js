/**
 * The script of the opening ceremony: who does what, and when. Nothing in here draws or sounds; poses are
 * those of leads.js, seconds count from the beginning of each act.
 *
 *   1  The entrance, cut to data/music/einzug.json (one bar per second): he marches in, takes his hat off to the
 *      people, and passes a lady.
 *   2  The keg. The needle moves, and he with it.
 *   3  The fountain.
 *   4  Beer or Dirndl? He cannot make up his mind. In the end she does it for him.
 */

/** The parts of the entrance in seconds: the last chord finds him at the keg, where he stands for the rest of its bar. */
export const ENTRANCE = { OPENING: 3, RUN_IN: 3.75, CLIMB: 1.5, STAGE_WALK: 3.75 };
/** On the top step he stops for the lady, for so many seconds of his way over the stage; the last chord takes one. */
export const STOPS = 0.85;
const LAST_CHORD = 1;
/** 0 at the stairs, 1 at the keg, `time` seconds after he has come up. */
export const crossingAt = (time) => Math.max(0, Math.min(1, (time - STOPS) / (ENTRANCE.STAGE_WALK - LAST_CHORD - STOPS)));
export const ENTRANCE_ENDS = Object.values(ENTRANCE).reduce((sum, seconds) => sum + seconds, 0);

/** [from which second on, pose] */
const HE_ENTERS = [[0, 'march'], [3.6, 'greet'], [5.2, 'march'], [6.75, 'climb'], [8.25, 'greet'], [9.1, 'march'], [11, 'stand']];
const SHE_WAITS = [[0, 'tidy'], [1.6, 'stand'], [2.4, 'wave'], [6.6, 'clap'], [8.3, 'curtsy'], [9.5, 'clap'], [11.3, 'stand']];
const at = (cues, time) => cues.reduce((now, [from, pose]) => (time >= from ? pose : now), cues[0][1]);

/** Act 1, `time` seconds after the curtain. */
export const entranceAt = (time) => ({ he: at(HE_ENTERS, time), she: at(SHE_WAITS, time) });

const SPITS = 1.1;       // s: a man has to prepare himself
const PEEKS = 1.0;       // s that she cannot look
const HOPS = 0.5;

/**
 * Act 2. marker -1 to 1 is the needle, 0 the green in the middle: the closer, the further back goes the mallet.
 * sinceMiss, sinceHit: s since the last bad and the last good blow.
 */
export function tappingAt({ time, marker, sinceMiss = Infinity, sinceHit = Infinity }) {
    const off = Math.abs(marker);
    const he = time < SPITS && sinceHit > time ? 'spit' : off > 0.72 ? 'lift' : off > 0.44 ? 'wind' : 'tremble';
    return { he, she: sinceMiss < PEEKS ? 'peek' : sinceHit < HOPS ? 'jump' : 'tense' };
}

/** Act 3: first it hits him in the face. */
export const fountainAt = (time) => ({ he: time < 0.8 ? 'soak' : 'cheer', she: time < 1.1 ? 'jump' : 'clap' });

/** Where she stands, and where one has to stand to get at his beer. */
export const HER_PLACE = 194;
export const AT_HIS_SIDE = 233;
const WALKS = 1.4;

/**
 * Act 4: [seconds, his pose, is he looking at her?, what he feels, her pose]. The first half is his, and as long as
 * he looks at her his cheeks get redder; the second half is hers.
 */
const FINALE = [
    [0.9, 'cheer', false, null, 'jump'],
    [1.0, 'admire', false, null, 'clap'],
    [1.3, 'gaze', true, 'heart_red', 'flirt'],
    [1.3, 'gaze', true, 'heart_red', 'kiss'],
    [1.0, 'sip', false, 'heart_gold', 'huff'],
    [1.1, 'puzzled', true, 'question', 'flirt'],
    [0.6, 'puzzled', false, 'question', 'huff'],
    [1.5, 'bow', true, 'heart_red', 'twirl'],
    [1.3, 'gaze', true, 'heart_red', 'curtsy'],
    [0.8, 'admire', false, null, 'huff'],
    [WALKS, 'sip', false, 'heart_gold', 'walk'],       // enough is enough
    [0.5, 'admire', true, 'heart_red', 'grab'],         // for me?
    [2.1, 'empty', true, null, 'drink'],
    [1.4, 'empty', true, 'question', 'ahh'],
    [WALKS, 'gaze_empty', true, 'heart_red', 'strut']   // what a woman
];
export const FINALE_LASTS = FINALE.reduce((sum, [seconds]) => sum + seconds, 0);
const SHE_WALKS = { walk: [0, 1], grab: [1, 1], drink: [1, 1], ahh: [1, 1], strut: [1, 0] };

/**
 * { he, atHer, emote, she, x, back: she has turned her back on him, part: s since this began, beat: its number, first: is it
 * the first time? } `time` seconds into the finale; then it begins again: there is enough beer.
 */
export function finaleAt(time) {
    let left = time % FINALE_LASTS;
    for (const [beat, [seconds, he, atHer, emote, she]] of FINALE.entries()) {
        if (left < seconds) {
            const [from, to] = SHE_WALKS[she] ?? [0, 0];
            const way = from + (to - from) * Math.min(1, left / seconds);
            return {
                he: he === 'gaze_empty' ? 'empty' : he, atHer, emote, she, x: HER_PLACE + (AT_HIS_SIDE - HER_PLACE) * way,
                back: she === 'strut', part: left, beat, round: Math.floor(time / FINALE_LASTS)
            };
        }
        left -= seconds;
    }
    return finaleAt(0);
}

const BLUSH_IN = 1.0; // s until his cheeks are red
const BLUSH_OUT = 0.6;
/** 0 pale, 1 red: `dt` seconds later. */
export const blushAfter = (blush, dt, atHer) => Math.max(0, Math.min(1, blush + (atHer ? dt / BLUSH_IN : -dt / BLUSH_OUT)));
