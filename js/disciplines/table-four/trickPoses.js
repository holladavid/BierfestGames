import { drawn } from '../../render/phases.js';
import { TRICKS } from './tricks.js';
import { DOES } from './Toast.js';

// What a trick does to whoever has it, and to the others at the table. The pictures that come with it are in trickViews.js;
// both work from the same clock, so everything fits together.

/** s that each of them can be seen. */
const LASTS = { regular: 1.7, turbo: 2.2, charmer: 2, fart: 1.9, sleeper: 9, yodel: 2.6, lucky: 1.5, liver: 1 };
/** s at which something happens in them. */
export const BEATS = {
    up: 0.12, sips: TRICKS.regular.takes, down: 1.2,            // Dieter is there, has had enough, and has never been there
    ice: TRICKS.turbo.takes, melts: 1.3,                        // it leaves the glass, and it arrives
    lands: 0.4,                                                 // the heart
    flies: 0.75,                                                // so long there is nothing on the bench
    echo: 0.13                                                  // from one of them to the next
};

export const part = (t, from, to) => Math.max(0, Math.min(1, (t - from) / (to - from)));
export const ease = (p) => p * p * (3 - 2 * p);
const flip = (time, pace) => Math.floor(time * pace) % 2;

/** The trick that can be seen just now: { id, how, age }, or null. */
export function showOf(run) {
    const { show, time } = run;
    if (!show) return null;
    const age = drawn(time - show.at);
    return age >= 0 && age < LASTS[show.id] ? { ...show, age } : null;
}

/** px that somebody is above the bench, with a little help. */
export const liftOf = (age) => Math.round(Math.sin(part(age, 0, BEATS.flies) * Math.PI) * 13);

/** The bench is a little colder now: a hiccup. 0..1 on its way through the air. */
export const hopOf = ({ phase, toast }) => (phase === 'TOAST' && toast?.hopping ? toast.age / toast.hops : null);

const MINE = {
    regular(pose, { age }) { // "oh, please, help yourself"
        if (age < BEATS.sips) Object.assign(pose, { right: { x: 12, y: -2 }, free: { x: -10, y: 14 }, holds: { ...pose.holds, turn: -1 }, neck: { x: -2, y: 0 }, eyes: 'open', mouth: 'oh', brows: 'worried', puff: 0, gulp: null });
    },
    turbo(pose, { age }, run) {
        if (run.phase === 'TOAST' && age < BEATS.ice) Object.assign(pose, { neck: { x: 0, y: -3 }, eyes: 'wide', mouth: 'flat', puff: 3, gulp: { at: (age * 5) % 1 } });
        else if (age < BEATS.melts) Object.assign(pose, { neck: { x: 0, y: -4 + Math.round(part(age, BEATS.ice, BEATS.melts) * 4) }, eyes: 'dizzy', mouth: 'grit', puff: 0, brows: 'worried', free: { x: -11 + flip(age, 14), y: 2 }, right: { x: 11 - flip(age, 14), y: 2 }, holds: null, wipes: false });
    },
    charmer(pose, { age, look }) {
        if (age > 1.1) return;
        if (look === 'zenzi') Object.assign(pose, { free: { x: -9, y: -14 }, bloom: Math.sin(part(age, 0, 1.1) * Math.PI) });
        if (age < 0.25) Object.assign(pose, { free: { x: 1, y: -4 }, right: { x: 12, y: 2 }, holds: { ...pose.holds, turn: 0 }, eyes: 'shut', mouth: 'kiss', puff: 0 });
        else if (look !== 'zenzi') Object.assign(pose, { free: { x: -14, y: 2 - flip(age, 5) * 2 }, eyes: 'wink' });
    },
    fart(pose, { age, how }) {
        if (age > BEATS.flies) return;
        Object.assign(pose, { up: (pose.up ?? 0) + liftOf(age), free: { x: -15, y: 6 + flip(age, 14) }, eyes: age < 0.1 ? 'strain' : 'wide' });
        if (how !== 'push') Object.assign(pose, { right: { x: 12, y: 0 }, holds: { ...pose.holds, turn: 0 }, mouth: 'grin', eyes: 'shut', puff: 0, iced: false });
    },
    sleeper(pose, { age }, run) {
        const { toast } = run;
        if (toast?.asleep) Object.assign(pose, { free: { x: -9, y: 17 }, right: { x: 9, y: 17 }, neck: { x: 2, y: 3 + flip(age, 0.9) }, eyes: 'shut', mouth: toast.does === DOES.CALL ? (flip(age, 7) ? 'oh' : 'flat') : 'snore', brows: null, sweat: false });
        else if (toast?.does === DOES.CLINK || (toast?.does === DOES.DRINK && toast.age < 0.2)) Object.assign(pose, { up: 7, eyes: 'wide', mouth: 'wail', brows: 'worried' });
    },
    yodel(pose, { age }, run) {
        if (run.toast?.does === DOES.CALL || run.toast?.does === DOES.CLINK) Object.assign(pose, { up: 4 + flip(age, 6), free: { x: -8, y: -7 }, eyes: 'shut', mouth: 'yodel', brows: null });
    },
    lucky(pose, { age, how }) {
        if (how === 'early' && age < 0.9) Object.assign(pose, { eyes: 'wide', mouth: 'flat', up: 3, puff: 2, free: { x: -12, y: 5 + flip(age, 12) }, right: { x: 9, y: 17 } });
        else if (how === 'word' && age < 0.7) Object.assign(pose, { eyes: 'up' });
        else if (how === 'custom' && age < 0.8) Object.assign(pose, { right: { x: 12, y: 0 }, holds: { ...pose.holds, turn: 0 }, eyes: 'up', mouth: 'oh', puff: 0, iced: false });
    },
    liver(pose, { age }) { // did somebody say something?
        if (age < 0.3) Object.assign(pose, { eyes: 'shut', mouth: 'grin' });
    }
};

/** What the trick makes of the pose of whoever's turn it is. */
export function trickPose(run, pose) {
    const hop = hopOf(run);
    if (hop !== null) Object.assign(pose, { up: Math.round(Math.sin(Math.min(1, hop * 1.6) * Math.PI) * 9), eyes: 'wide', mouth: 'oh', brows: 'worried', puff: hop < 0.3 ? 2 : 0 });
    const show = showOf(run);
    if (show) MINE[show.id](pose, { ...show, look: run.player.look }, run);
    return pose;
}

const WITNESS = {
    regular: (pose, { age, calls }) => (age < 1 ? { ...pose, eyes: 'wide', mouth: calls && age > 0.35 ? 'yodel' : pose.mouth } : pose),
    turbo: (pose, { age, left, calls }) => (age < 1.1 ? { ...pose, eyes: 'wide', mouth: 'oh', neck: { x: left ? 2 : -2, y: 0 }, ...(calls ? { holds: pose.holds, brows: 'worried' } : {}) } : pose),
    charmer(pose, { age, calls }) {
        if (!calls || age < BEATS.lands) return pose;
        return { ...pose, eyes: 'hearts', mouth: 'smile', brows: null, flush: 3, sway: Math.round(Math.sin(age * 6) * 3) };
    },
    /** There is only so much air in a tent. */
    fart(pose, { age, left, near }) {
        if (age < 0.18 || age > 1.6) return pose;
        return { ...pose, up: 0, eyes: 'strain', mouth: 'flat', brows: 'worried', puff: 2, sick: near && age > 0.4, sway: left ? -4 : 4, [left ? 'free' : 'right']: { x: left ? -1 : 1, y: -5 }, points: false, cloth: false };
    },
    sleeper(pose, { left, near, talks }, run) {
        if (!run.toast?.asleep || talks) return pose;
        return { ...pose, eyes: left ? 'open' : 'side', mouth: near ? 'kiss' : 'flat', ...(near ? { [left ? 'right' : 'free']: { x: left ? 2 : -2, y: -6 } } : {}) };
    },
    /** It goes along the bench from left to right, and everybody has a piece of it. */
    yodel(pose, { nth }, run) {
        const since = echoOf(run);
        if (since === null) return pose;
        const t = since - nth * BEATS.echo;
        return t < 0 || t > 0.34 ? pose : { ...pose, up: (pose.up ?? 0) + 5, eyes: 'shut', mouth: 'yodel', gulp: null };
    },
    lucky: (pose, { age, how }) => (age < 0.7 && how !== 'early' ? { ...pose, eyes: 'up' } : pose),
    /** An arm that rings goes on ringing up to the hat. */
    liver(pose, { age, calls }) {
        if (!calls || age > 0.75) return pose;
        const shakes = flip(age, 12) ? 2 : -2;
        return { ...pose, sway: shakes, eyes: 'dizzy', mouth: 'grit', gulp: null, lift: -Math.round(Math.sin(part(age, 0, 0.4) * Math.PI) * 7) };
    }
};

/** s since the yodel has been answered, or null: the echo needs somebody to begin. */
export function echoOf({ show, time }) {
    if (show?.id !== 'yodel' || !show.answered) return null;
    const since = drawn(time - show.answered);
    return since < 1.2 ? since : null;
}

/** What the others think of it. `seat`: where somebody sits, `me` where it happens. */
export function witnessPose(run, { id, seat }, nth, pose, me) {
    const show = showOf(run);
    if (!show || run.arms) return pose;
    const talks = run.toast?.does === DOES.LURK && run.toast.feint?.who === id;
    return WITNESS[show.id](pose, { ...show, nth, talks, calls: run.caller === id, left: seat < me, near: Math.abs(seat - me) < 50 }, run);
}
