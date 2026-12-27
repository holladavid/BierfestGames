import { getLook } from '../../shared/athlete/looks.js';
import { DOES } from './Drinker.js';
import { TRICKS } from './tricks.js';

// What a trick does to whoever has it: a pose for drinkers.js, or null, if the usual one will do. Everything
// that comes with it (Dieter, the cow, the angel, the smoke) is in trickViews.js.

const flip = (time, pace) => Math.floor(time * pace) % 2;
const part = (t, from, to) => Math.max(0, Math.min(1, (t - from) / (to - from)));
const HIPS = { x: -13, y: 21 };

export const PULLS = 0.8;       // s that one can see how much has gone down in one
export const HOP = 24;          // px that a rocket rises
export const KISS = 0.45;       // s
export const MENDS = { umbrella: 1.5, pats: 1.1 }; // s that the angel stays for it

/** s since the trick of that side has begun, or null; `how`: which of the angel's three it is. */
export function ageOf(run, side, id, how = null) {
    const show = run.shows[side];
    if (!show || show.id !== id || (how !== null && show.how !== how)) return null;
    return Math.floor((run.time - show.at) * 12 + 1e-6) / 12;
}

/** px off the boards: up like a rocket, down like a cabbage. */
export function riseOf(drinker) {
    const { lasts, lands } = TRICKS.fart;
    if (drinker.rises > 0) return Math.round(Math.sin(part(lasts - drinker.rises, 0, lasts) * Math.PI * 0.5) * HOP);
    return drinker.lands > 0 ? Math.round(HOP * (drinker.lands / lands) ** 1.6) : 0;
}

/** `base` is what they do anyway, `time` in drawn phases. */
export function trickPose(run, side, base, time) {
    const { drinkers, patrol } = run.round;
    const me = drinkers[side];
    const other = drinkers[1 - side];
    const upright = (dx, dy, x = 0, y = -5) => ({ right: { x: dx, y: dy }, can: { how: 'upright', hand: 'right', dx: x, dy: y } });
    const state = (pose, can = null, more = {}) => ({ pose: { ...base, ...pose }, can, ...more });
    if (me.does === DOES.DONE) return null;

    if (me.asleep) { // like a baby, down to the bottle
        const breath = flip(time, 1.4);
        return state({ bob: breath, eyes: 'shut', mouth: 'flat', neck: { x: -2, y: 2 }, crouch: 2, right: { x: 8, y: -8 }, free: { x: -8, y: 15 }, gulp: { at: (time * 1.2) % 1 } }, { how: 'bottle', hand: 'right', dx: -1, dy: -3 }, { sleeps: true });
    }
    if (me.potted) { // "What can?"
        return state({ bob: flip(time, 2), right: { x: 5, y: 18 }, free: { x: -5, y: 18 }, eyes: 'up', mouth: 'grin', brows: null }, null, { pot: true });
    }
    if (me.sings > 0) { // both hands at the mouth: it is a long way to the silo
        return state({ bob: flip(time, 9), eyes: 'shut', mouth: 'yodel', free: { x: -7, y: -7 }, right: { x: 7, y: -7 }, neck: { x: 0, y: -2 } }, { how: 'upright', hand: 'behind' });
    }
    if (me.lent) return state({ bob: 0, right: { x: 17, y: 7 }, free: HIPS, eyes: flip(time, 1.5) ? 'side' : 'up', mouth: 'kiss' }); // he has it, not me
    if (me.drains > 0) return state({ right: { x: 9, y: -6 }, free: { x: -14, y: 17 }, eyes: 'wide', mouth: 'oh', neck: { x: 2, y: 3 }, bob: flip(time, 14), crouch: 3, sway: flip(time, 11) * 2 - 1 }, { how: 'drinks', hand: 'right', dx: -1, dy: -3 }, { drains: true });
    if (me.hic > 0) {
        const jump = Math.round(Math.sin(part(TRICKS.turbo.hic - me.hic, 0, 0.3) * Math.PI) * 7);
        const { right, can } = upright(16, -3 - (jump >> 1));
        return state({ air: jump, eyes: 'wide', mouth: jump ? 'oh' : 'flat', brows: 'worried', right, free: { x: -15, y: 9 - jump }, feet: [jump ? 2 : 0, 0] }, can, { hics: TRICKS.turbo.hic - me.hic });
    }
    if (me.rises > 0 || me.lands > 0) {
        const up = me.rises > 0;
        return state({ air: riseOf(me), eyes: up ? 'strain' : 'wide', mouth: up ? 'grit' : 'grin', feet: [up ? 3 : 0, up ? 0 : 2], knees: [up ? -2 : -3, up ? 2 : 3], right: { x: 8, y: -9 }, free: up ? { x: -10, y: 23 } : { x: -17, y: 3 } }, { how: 'drinks', hand: 'right', dx: -1, dy: -3 }, { pours: up });
    }
    if (me.kiss > 0) return state({ eyes: 'shut', mouth: 'wail', brows: 'worried', neck: { x: 0, y: -2 }, sway: flip(time, 10) ? 1 : -1, right: { x: 15, y: 4 }, free: { x: -12, y: 13 } }, { how: 'upright', hand: 'right', dx: 0, dy: -5 }, { licked: true });

    const pulls = ageOf(run, side, 'turbo');
    if (pulls !== null && pulls < PULLS && !me.drinks) return state({ puff: 0, eyes: 'wide', mouth: 'flat', gulp: { at: part(pulls, TRICKS.turbo.lasts, PULLS) }, neck: { x: 0, y: -4 }, belly: 3, ...pick(upright(13, 5, 0, -4)) }, upright(13, 5, 0, -4).can);
    const kisses = ageOf(run, side, 'charmer');
    if (kisses !== null && kisses < KISS && !me.drinks) { // his lips, or her Gertrud
        const her = getLook(run.players[side].look).body === 'dirndl';
        return state({ eyes: her ? 'up' : 'shut', mouth: her ? 'smile' : 'kiss', bloom: her ? part(kisses, 0, 0.25) : 0, right: { x: 4, y: -3 }, free: HIPS }, { how: 'upright', hand: 'behind' });
    }
    const mended = ageOf(run, side, 'lucky', 'umbrella');
    if (mended !== null && mended < MENDS.umbrella) return state({ bob: 0, eyes: 'up', mouth: 'grin', ...pick(upright(15, 5)), free: { x: -6, y: 9 } }, upright(15, 5).can);
    if (me.patted > 0) return state({ crouch: 3, sway: 3, eyes: 'strain', mouth: 'blow', gulp: { at: (time * 5) % 1 }, ...pick(upright(15, 4)), free: { x: -8, y: 8 } }, upright(15, 4).can);

    // what the other one's trick does to somebody who has nothing in the mouth just now
    if (me.drinks || me.busy) return null;
    if (patrol.blames === side && patrol.open > 0) return state({ bob: 0, eyes: 'wide', mouth: flip(time, 5) ? 'oh' : 'flat', brows: 'worried', free: { x: -17, y: 4 }, right: { x: 5, y: 7 }, puff: Math.round(me.mouth * 4), sweat: true }, { how: 'upright', hand: 'behind' }); // me?
    const smells = ageOf(run, 1 - side, 'fart');
    if (smells !== null && smells > 0.35 && smells < 1.4 && other.does !== DOES.DONE && patrol.open <= 0) return state({ eyes: 'shut', mouth: 'flat', brows: 'worried', free: { x: -2, y: -7 }, ...pick(upright(15, 6)), sway: -2 }, upright(15, 6).can);
    return null;
}

const pick = ({ right }) => ({ right });
