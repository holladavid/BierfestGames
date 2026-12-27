import { BEATS, part, showOf } from './acts.js';

// What a trick does to whoever has it, to the hand on the table, and to those who stand beside it. The things
// that come with it are in trickViews.js. A pose is what shared/athlete/front.js knows.

const flip = (t, rate) => Math.floor(t * rate) % 2;
const calm = { brows: null, red: 0, puff: 0, sweat: false, neck: null };

const DOES = {
    /** It was not him, he has only been standing here. */
    regular(age) {
        if (age < 0.45) return { ...calm, eyes: 'wink', mouth: 'smirk', right: { x: 14, y: 3 } };
        if (age < 1.4) return { ...calm, eyes: flip(age, 2) ? 'side' : 'up', mouth: 'kiss', right: { x: 6, y: 17 }, free: { x: -6, y: 17 } }; // hands folded, a tune on the lips
        return null;
    },
    turbo(age) {
        const { teeters, inhales, gulp, hic } = BEATS;
        if (age < teeters) return { ...calm, eyes: 'wide', mouth: 'wail', brows: 'worried', free: { x: -10, y: -6 }, right: { x: 10, y: -6 } };
        if (age < inhales) return { ...calm, eyes: 'strain', mouth: 'oh', red: 0.7, bob: flip(age, 14), sway: flip(age, 11) * 2 - 1, neck: { x: 0, y: 7 }, right: { x: 14, y: 19 }, free: { x: -14, y: 19 } };
        if (age < gulp) return { ...calm, eyes: 'wide', mouth: 'flat', puff: 5, red: 0.9 };
        if (age < hic) return { ...calm, eyes: 'shut', mouth: 'flat', neck: { x: 0, y: -4 }, gulp: { at: part(age, gulp, hic) } };
        if (age < hic + 0.3) return { ...calm, eyes: 'wide', mouth: 'oh', neck: { x: 0, y: -3 }, bob: -3, free: { x: -4, y: 2 } };
        return null;
    },
    charmer(age, look) {
        if (age < 0.25) return look === 'zenzi' ? { ...calm, eyes: 'up', mouth: 'smile', free: { x: -8, y: -12 }, bloom: part(age, 0, 0.25) } : { ...calm, eyes: 'shut', mouth: 'kiss', right: { x: 2, y: -2 } };
        if (age < BEATS.picks) return look === 'zenzi' ? { ...calm, eyes: 'up', mouth: 'smile', free: { x: -8, y: -12 }, bloom: 1 } : { ...calm, eyes: 'wink', mouth: 'smirk', right: { x: 17, y: 2 } };
        return { ...calm, eyes: 'wide', mouth: 'smile', bloom: look === 'zenzi' ? 1 : 0, bob: flip(age, 4), right: { x: 5, y: 6 }, free: { x: -5, y: 6 } }; // his heart!
    },
    fart(age) {
        const since = Math.min(...BEATS.blows.map((at) => (age >= at ? age - at : Infinity)));
        if (age > BEATS.blows[1] + 0.75) return null;
        return { ...calm, arms: 'rest', right: undefined, free: undefined, sway: since > 0.35 ? flip(age, 5) * 4 - 2 : 0, ...(since < 0.35 ? { eyes: 'shut', mouth: 'grin' } : { eyes: 'strain', mouth: 'grit', red: 0.5 }) };
    },
    yodel(age) {
        if (age > BEATS.sings) return { ...calm, eyes: 'wide', mouth: 'grin', free: { x: -12, y: -4 }, right: { x: 12, y: -4 } };
        return { ...calm, eyes: 'shut', mouth: 'yodel', bob: flip(age, 9), free: { x: -8, y: -5 }, right: { x: 8, y: -5 } }; // both hands at the mouth: it is a long table
    },
    lucky(age, look, show) {
        if (age < BEATS.rises) return { ...calm, eyes: 'sad', mouth: 'wail', free: { x: -9, y: -7 }, right: { x: 9, y: -7 } };
        if (age < BEATS.gives) return { ...calm, eyes: show.fell ? 'wide' : 'up', mouth: 'oh', right: { x: 16, y: 4 } };
        return { ...calm, eyes: 'wink', mouth: 'grin', right: { x: 16, y: 4 } };
    },
    sleeper(age, look, show, time) {
        if (show.wakes) return time - show.wakes < 0.5 ? { ...calm, eyes: 'wide', mouth: 'wail', brows: 'worried', free: { x: -16, y: -5 }, right: { x: 16, y: -5 }, bob: -4 } : null;
        if (age < 0.4) return { ...calm, eyes: 'shut', mouth: 'wail', free: { x: -2, y: -4 } }; // a yawn, and a hand in front of it
        return { ...calm, eyes: 'shut', mouth: 'snore', sway: -3, neck: { x: -2, y: 4 }, bob: flip(age, 1.6), free: { x: -7, y: 17 } };
    },
    liver(age) {
        if (age < 0.14) return { ...calm, eyes: 'wide', brows: 'angry', mouth: 'flat', right: { x: 13, y: -6 } };
        if (age < 1.2) return { ...calm, eyes: 'wink', mouth: 'smirk' };
        return null;
    }
};

/** What has to be different about whoever flicks, or null. */
export function trickPose(run, time) {
    const show = showOf(run);
    const pose = show && DOES[show.id](show.age, run.players[run.current].look, show, time);
    if (pose) return pose;
    const { jolt } = run.finger; // a hiccup is stronger than anybody
    return run.phase === 'AIM' && jolt > 0.35 ? { eyes: 'wide', mouth: 'oh', bob: -Math.round(jolt * 4) } : null;
}

/** The others have noticed. */
export function witnessPose(run) {
    const show = showOf(run);
    if (!show) return null;
    const { id, age } = show;
    if (id === 'fart' && age > BEATS.blows[0]) return { eyes: 'strain', mouth: 'flat', free: { x: -1, y: -3 }, bob: 0 };
    if (id === 'yodel' && age < BEATS.sings) return { eyes: 'strain', mouth: 'grit', free: { x: -11, y: -10 }, right: { x: 11, y: -10 }, bob: flip(age, 9) * 2 };
    if (id === 'charmer' && age > BEATS.lands) return { eyes: 'wide', mouth: 'oh', bob: 0 };
    if (id === 'turbo' && age > BEATS.teeters && age < BEATS.inhales) return { eyes: 'wide', mouth: 'oh', bob: flip(age, 11), leans: true };
    if (id === 'sleeper' && !show.wakes && age < 1.6) return { eyes: 'side', mouth: 'flat', free: { x: 0, y: -1 }, bob: 0 }; // psst!
    if (id === 'lucky' && age > BEATS.rises) return { eyes: 'wide', mouth: 'oh', bob: 0 };
    return null;
}

/** Does the finger sleep, and is it of iron? */
export const handOf = ({ finger }) => ({ sleeps: finger.asleep, steel: finger.steel });
