import { drawn } from '../../render/phases.js';
import { drawFrontFigure } from '../../shared/athlete/front.js';
import { getLook } from '../../shared/athlete/looks.js';
import { stanceAt } from '../../shared/promille.js';
import { note } from '../../shared/trickArt.js';
import { box } from '../../render/woodwork.js';
import { FLATTENS, TOSSES, drawCan, drawKey } from './can.js';
import { DOES, FULL } from './Drinker.js';
import { FLOOR, SPOTS } from './yard.js';
import { trickPose } from './trickPoses.js';
import { drawBehindTrick, drawInFront } from './trickViews.js';

// What the two on the trailer do with their hands, their cheeks and the can. Both hold it on the side of the way
// out, so that the innkeeper sees it first.

export const STABS = 0.3;       // s that the key is on its way
export { FLATTENS, TOSSES };
export const AAH = 0.45;         // s that one can see how good that was
export const OWN = 'korbi';      // has never had to ask anybody for a can
export const BURP = { swells: 1, blows: 1.7, echoes: [2.35, 2.85], ends: 2.6 }; // s after the last can

const flip = (time, pace) => Math.floor(time * pace) % 2;
const part = (t, from, to) => Math.max(0, Math.min(1, (t - from) / (to - from)));

const HIPS = { x: -13, y: 21 };
const EXCUSES = ['WHAT CAN?', 'IT IS A VASE.', 'FOUND IT!', 'FOR THE COW!', 'MY MEDICINE.', 'A TORCH!'];
export const excuseOf = (side, n) => EXCUSES[(n * 2 + side) % EXCUSES.length];

/**
 * How somebody stands there: { pose, can } with `can`: { how, hand: 'right'|'free'|'behind'|'ground', dx, dy } or null.
 * `run` is a CanStabRun.
 */
export function poseOf(run, side) {
    const time = drawn(run.time);
    const drinker = run.round.drinkers[side];
    const { does, mouth, left } = drinker;
    const age = drawn(drinker.age);
    const base = { ...stanceAt(run.players[side].promille, time), time, mirrored: side === 1, act: { handsFree: true } }; // Vroni has put her mugs down, for once
    const giddy = base.sway ?? 0;
    const beat = flip(run.beat, 1);
    if (run.started) base.belly = Math.round(run.number + (run.over ? 1 : 1 - left)); // it has to go somewhere

    if (run.phase === 'TAKE') { // one each, from the pallet
        const reach = part(run.age, 0.15, 0.45);
        const back = part(run.age, 0.5, 0.8);
        if (!back && run.players[side].look === OWN && !run.number) return { pose: { ...base, right: { x: 14, y: 20 - Math.round(reach * 8) }, free: HIPS, eyes: 'side', mouth: 'grin' }, can: reach ? { how: 'upright', hand: 'right', dx: 0, dy: -4 } : null };
        if (!back) return { pose: { ...base, sway: giddy + Math.round(reach * 6) * (side ? -1 : 1), crouch: Math.round(reach * 5), right: { x: 16 + Math.round(reach * 6), y: 16 + Math.round(reach * 8) }, free: HIPS }, can: null };
        return { pose: { ...base, right: { x: 15, y: 9 }, free: HIPS, mouth: 'grin' }, can: { how: 'upright', hand: 'right', dx: 0, dy: -5 } };
    }
    if (run.over) return finale(run, side, base);
    const trick = trickPose(run, side, base, time);
    if (trick) return trick;

    if (does === DOES.STAB) { // level in front of the belly, and nobody breathes
        const waves = Math.round(Math.sin(time * 6) * 1);
        return { pose: { ...base, bob: 0, free: { x: -5, y: 13 }, right: { x: 5, y: 1 + waves }, brows: 'angry', eyes: 'mug', mouth: flip(time, 2) ? 'flat' : 'kiss' }, can: { how: 'level', hand: 'free', dx: 6, dy: 1 }, key: true };
    }
    if (does === DOES.WAIT) {
        if (age < STABS) return { pose: { ...base, bob: 0, free: { x: -5, y: 13 }, right: { x: 5, y: 7 }, brows: 'angry', eyes: 'shut', mouth: 'grit' }, can: { how: 'level', hand: 'free', dx: 6, dy: 1 }, key: true, spurts: age };
        if (drinker.shower) return showered(run, side, base, time);
        // a thumb on the hole, and one eye on the tractor
        return { pose: { ...base, bob: 0, crouch: 2, right: { x: 9, y: 2 }, free: { x: -4, y: 9 }, eyes: 'wide', mouth: 'flat', brows: 'worried', sweat: run.round.waited > 1 }, can: { how: 'upright', hand: 'right', dx: -1, dy: -4 } };
    }
    if (does === DOES.DONE) return flattened(run, side, base, age, beat);

    if (drinker.cough > 0) return { pose: { ...base, mood: 'choking', crouch: flip(time, 9) * 2, sway: giddy + (flip(time, 11) ? 1 : -1) }, can: { how: 'upright', hand: 'ground' }, coughs: true };
    if (drinker.scolded > 0) { // it has a can, and it is his
        return { pose: { ...base, bob: 0, crouch: 3, right: { x: 14, y: 6 }, free: { x: -11, y: 2 - flip(time, 5) }, eyes: 'sad', brows: 'worried', mouth: flip(time, 6) ? 'oh' : 'flat', flush: 3 }, can: { how: 'upright', hand: 'right', dx: 0, dy: -5 } };
    }
    if (drinker.shower > 0) return showered(run, side, base, time);

    const cheeks = Math.round(mouth * 5);
    if (drinker.drinks) {
        const bursting = mouth >= FULL;
        return {
            pose: {
                ...base, bob: flip(time, bursting ? 9 : 4), right: { x: 8, y: -9 }, free: HIPS, puff: cheeks, flush: Math.max(base.flush, Math.round(mouth * 3)),
                eyes: bursting ? 'wide' : 'shut', brows: bursting ? 'worried' : null, gulp: { at: (time * 2.5) % 1 }, mouth: 'flat', sweat: bursting
            },
            can: { how: 'drinks', hand: 'right', dx: -1, dy: -3 }, pours: drinker.up >= 1
        };
    }
    if (does === DOES.EMPTY) { // is there nothing left? There is nothing left
        const shakes = flip(time, 8);
        return { pose: { ...base, right: { x: 13, y: -4 - shakes * 2 }, free: HIPS, puff: cheeks, eyes: 'side', mouth: mouth > 0 ? 'flat' : 'grin', gulp: mouth > 0 ? { at: (time * 5) % 1 } : null }, can: { how: 'upright', hand: 'right', dx: 0, dy: -5 } };
    }
    const swallows = mouth > 0;
    const relief = run.sighedAt[side] === null ? Infinity : run.time - run.sighedAt[side];
    const watched = run.round.patrol.open > 0 && !drinker.covered;
    const face = { puff: cheeks, flush: Math.max(base.flush, Math.round(mouth * 2)), gulp: swallows ? { at: (time * (drinker.gulping === 'quick' ? 6 : 3)) % 1 } : null };
    if (watched) { // never seen a can in all my life
        return { pose: { ...base, ...face, free: { x: -12, y: 20 }, eyes: 'up', mouth: 'kiss', brows: null, bob: 0, sway: giddy + (flip(time, 2) ? 1 : 0) }, can: { how: 'upright', hand: 'behind' }, whistles: !swallows };
    }
    if (!swallows && relief < AAH) { // aaah!
        const stretches = relief < AAH / 2 ? 1 : 0;
        return { pose: { ...base, bob: -stretches, neck: { x: 0, y: -1 - stretches }, right: { x: 15, y: 6 }, free: { x: -15, y: 14 }, eyes: 'shut', mouth: 'oh', flush: 2 }, can: { how: 'upright', hand: 'right', dx: 0, dy: -4 } };
    }
    if (swallows && drinker.sighs) { // the whole mouthful in one: it can be seen going down
        return { pose: { ...base, ...face, crouch: 2, right: { x: 13, y: 7 }, free: HIPS, eyes: 'strain', brows: 'worried', mouth: 'flat' }, can: { how: 'upright', hand: 'right', dx: 0, dy: -4 } };
    }
    return { pose: { ...base, ...face, right: { x: 13, y: 5 }, free: HIPS, eyes: swallows ? 'shut' : null, mouth: swallows ? 'flat' : null, neck: swallows ? null : { x: 0, y: -1 } }, can: { how: 'upright', hand: 'right', dx: 0, dy: -4 }, left };
}

/** Whoever was too early has it on the head instead of in the stomach. */
function showered(run, side, base, time) {
    return { pose: { ...base, bob: 0, right: { x: 15, y: 5 }, free: { x: -4 - flip(time, 6) * 2, y: -10 }, eyes: 'shut', mouth: 'blow', brows: 'worried' }, can: { how: 'upright', hand: 'right', dx: 0, dy: -5 }, foamy: true };
}

/** "KLONK": at the forehead, and then over the shoulder. */
function flattened(run, side, base, age, beat) {
    if (age < FLATTENS) {
        const hit = age > 0.1;
        return { pose: { ...base, bob: hit && age < 0.25 ? 3 : 0, right: { x: 5, y: hit ? -20 : -14 }, free: HIPS, eyes: hit ? 'dizzy' : 'shut', mouth: 'grit', crouch: hit && age < 0.3 ? 3 : 0 }, can: { how: hit ? 'flat' : 'upright', hand: 'right', dx: 0, dy: hit ? -1 : -4 }, bangs: hit ? age - 0.1 : null };
    }
    if (age < FLATTENS + TOSSES) return { pose: { ...base, right: { x: 15, y: -12 }, free: HIPS, mouth: 'grin', eyes: 'shut' }, can: null };
    // and now somebody has time to watch the other one
    const other = run.round.drinkers[1 - side];
    if (other.does === DOES.DONE) return { pose: { ...base, free: HIPS, bob: beat, mouth: 'grin' }, can: null };
    if (run.round.patrol.open > 0) return { pose: { ...base, free: { x: -12, y: 20 }, eyes: 'up', mouth: 'kiss' }, can: null, whistles: true };
    return { pose: { ...base, bob: beat, free: { x: -10, y: 9 }, right: { x: 8, y: 10 }, eyes: 'shut', mouth: 'grin', feet: [0, beat ? 2 : 0] }, can: null };
}

/** The last can is flat: a bow, a belly full of air, and something that comes back from the silo. */
function finale(run, side, base) {
    const age = drawn(run.age);
    const won = run.winner === side;
    if (run.age < FLATTENS + 0.1 && run.round.drinkers[side].age < FLATTENS + 0.2) return flattened(run, side, base, drawn(run.round.drinkers[side].age), 0);
    const dark = run.lamp <= 0;
    if (won) {
        if (dark) return { pose: { ...base, free: HIPS, right: { x: 13, y: 21 }, eyes: 'side', mouth: 'oh' }, can: null };
        if (age < BURP.swells) return { pose: { ...base, mood: 'done', bob: flip(age, 6) * 2 }, can: null };
        if (age < BURP.blows) return { pose: { ...base, mood: 'burpSwell', belly: Math.round(part(age, BURP.swells, BURP.blows) * 5), crouch: 2 }, can: null };
        if (age < BURP.ends) return { pose: { ...base, mood: 'burpBlast', bob: flip(age, 14) }, can: null, burps: age - BURP.blows };
        return { pose: { ...base, free: HIPS, right: { x: 6, y: -7 }, eyes: 'up', mouth: 'smile' }, can: null }; // pardon
    }
    if (dark) return { pose: { ...base, free: HIPS, right: { x: 13, y: 21 }, eyes: 'wide', mouth: 'flat' }, can: null };
    if (age > BURP.blows && age < BURP.ends) return { pose: { ...base, sway: (side ? 5 : -5), crouch: 2, eyes: 'strain', mouth: 'grit', free: { x: -15, y: 12 }, right: { x: 5, y: -8 } }, can: null };
    if (age >= BURP.ends) return { pose: { ...base, free: { x: -8, y: 10 }, right: { x: 8, y: 10 - flip(age, 6) * 2 }, mouth: 'grin' }, can: null }; // that deserves applause
    return { pose: { ...base, crouch: 2, free: HIPS, right: { x: 13, y: 21 }, eyes: 'sad', mouth: 'flat' }, can: null };
}

/** Draws one of them, everything they hold included. Returns where head and mouth are. */
export function drawDrinker(ctx, run, side) {
    const player = run.players[side];
    const state = poseOf(run, side);
    const x = SPOTS[side];
    const dir = side ? -1 : 1;
    const { left } = run.round.drinkers[side];
    if (state.can?.hand === 'behind') { // two thirds of it are hidden by a back
        drawCan(ctx, player, x - dir * (17 + Math.max(0, getLook(player.look).build.waist)), FLOOR - 26, { how: 'upright', left });
    }
    drawBehindTrick(ctx, run, side);
    const at = drawFrontFigure(ctx, getLook(player.look), x, FLOOR, state.pose);
    if (state.can?.hand === 'ground') drawCan(ctx, player, x + dir * 17, FLOOR - 7, { how: 'upright', left }); // put down for a moment
    const hand = { free: at.hand, right: at.right }[state.can?.hand]; // else it is behind them, or on the ground
    if (hand) {
        const { how, dx, dy } = state.can;
        drawCan(ctx, player, hand.x + dx * dir, hand.y + dy, { how, left, dir });
        if (how !== 'flat') { // the fingers are in front of it
            box(ctx, '#000000', hand.x - 3, hand.y - 2, 7, 5);
            box(ctx, getLook(player.look).skin.base, hand.x - 2, hand.y - 1, 5, 3);
        }
    }
    if (state.key && at.right) drawKey(ctx, at.right.x - 1, at.right.y + 7);
    drawExtras(ctx, run, side, state, at, dir);
    drawInFront(ctx, run, side, at, state);
    return at;
}

/** What sprays, drips, whistles and bangs. */
function drawExtras(ctx, run, side, state, at, dir) {
    const time = run.time;
    const { mouth, head } = at;
    if (state.spurts !== undefined && at.hand) { // "psst": out of the hole for a moment, in a fan
        for (let i = 0; i < 9; i++) {
            const far = 4 + state.spurts * 60 * (0.6 + (i % 3) * 0.3);
            const angle = -Math.PI / 2 + (i - 4) * 0.22;
            box(ctx, i % 2 ? '#FFFFFF' : [7, 6, 2], Math.round(at.hand.x + 6 * dir + Math.cos(angle) * far), Math.round(at.hand.y - 2 + Math.sin(angle) * far), 2, 2);
        }
    }
    if (state.pours) { // liquid gold, and a little of it takes the wrong way
        const waste = 1 - run.round.drinkers[side].hole;
        box(ctx, [7, 6, 1], mouth.x + (dir > 0 ? 2 : -4), mouth.y - 1, 3, 3);
        for (let i = 0; i < 1 + Math.round(waste * 5); i++) {
            const t = (time * 1.9 + i * 0.37) % 1;
            box(ctx, i % 2 ? [7, 5, 0] : [7, 7, 4], Math.round(mouth.x + dir * 2 + ((i % 3) - 1) * 3), Math.round(mouth.y + 3 + t * 30), 1, 2);
        }
    }
    drawBreath(ctx, run, side, mouth, dir);
    if (state.coughs) for (let i = 0; i < 8; i++) {
        const t = (time * 2.2 + i / 8) % 1;
        box(ctx, i % 2 ? '#FFFFFF' : [7, 6, 1], Math.round(mouth.x + dir * (5 + t * 24)), Math.round(mouth.y - 3 + (i - 4) * t * 3 + t * t * 14), 2, 2);
    }
    if (state.foamy) { // a hat of foam, and it is running down
        for (const [dx, dy, r] of [[-1, -3, 4], [5, -6, 5], [11, -4, 5], [16, -1, 3], [8, -9, 4]]) blob(ctx, head.x + dx, head.y + dy, r);
        for (let i = 0; i < 5; i++) { const t = (time * 0.8 + i * 0.21) % 1; box(ctx, '#FFFFFF', head.x + i * 4 - 1, Math.round(head.y + t * 34), 2, 3); }
    }
    if (state.whistles) for (let i = 0; i < 2; i++) {
        const t = (time * 0.6 + i * 0.5) % 1;
        note(ctx, Math.round(mouth.x + dir * (6 + t * 12)), Math.round(mouth.y - 12 - t * 16 + Math.sin(t * 9) * 2), i ? '#FFFFFF' : '#000000');
    }
    if (state.bangs !== undefined && state.bangs !== null && state.bangs < 0.3) { // a star, as on every poster with "BANG" on it
        const r = 6 + Math.round(state.bangs * 40);
        for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            for (let k = 0; k < 3; k++) box(ctx, k === 1 ? '#FFFFFF' : [7, 6, 1], Math.round(head.x + 7 + Math.cos(a) * (r + k * 2)), Math.round(head.y - 2 + Math.sin(a) * (r + k * 2) * 0.8), 2, 2);
        }
    }
    if (state.burps !== undefined) for (let i = 0; i < 4; i++) { // rings of it, wider and wider
        const t = state.burps * 1.6 - i * 0.22;
        if (t < 0 || t > 1) continue;
        const [r, cx, cy] = [3 + t * 16, mouth.x + dir * (6 + t * 44), mouth.y - t * 26];
        for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2; box(ctx, t < 0.6 ? [5, 7, 3] : [3, 5, 2], Math.round(cx + Math.cos(a) * r * 0.6), Math.round(cy + Math.sin(a) * r), 2, 1); }
    }
}

/** The nights are cool already: one can see what comes out after a gulp like that. */
function drawBreath(ctx, run, side, mouth, dir) {
    const at = run.sighedAt[side];
    const t = at === null ? 1 : (run.time - at) / (AAH * 1.8);
    if (t < 0 || t >= 1) return;
    for (const [late, dx, dy, r] of [[0, 9, -1, 3], [0.12, 15, -5, 4], [0.24, 12, -10, 2]]) {
        const s = t - late;
        if (s < 0) continue;
        const size = Math.round(r * (s < 0.3 ? 0.5 + s * 1.6 : 1 - (s - 0.3) * 0.9));
        if (size > 0) blob(ctx, Math.round(mouth.x + dir * (3 + dx * Math.min(1, s * 2.4) + s * 6)), Math.round(mouth.y + dy * s * 2 - s * 6), size);
    }
}

function blob(ctx, x, y, r) {
    for (let dy = -r - 1; dy <= r + 1; dy++) { const half = Math.round(Math.sqrt(Math.max(0, (r + 1) ** 2 - dy * dy))); box(ctx, '#000000', x - half, y + dy, half * 2 + 1, 1); }
    for (let dy = -r; dy <= r; dy++) { const half = Math.round(Math.sqrt(r * r - dy * dy)); box(ctx, dy > 1 ? [6, 6, 7] : '#FFFFFF', x - half, y + dy, half * 2 + 1, 1); }
}

/** Flat cans on their way over a shoulder, and the pile where they end up. */
export function drawPile(ctx, run) {
    run.players.forEach((player, side) => {
        const out = side ? 1 : -1;
        const drinker = run.round.drinkers[side];
        const lands = (n) => ({ x: SPOTS[side] + out * (25 + (n % 2) * 9), y: FLOOR - 3 - (n > 1 ? 4 : 0) });
        const flat = run.number + (drinker.does === DOES.DONE && drinker.age > FLATTENS + TOSSES ? 1 : 0);
        for (let n = 0; n < flat; n++) drawCan(ctx, player, lands(n).x, lands(n).y, { how: 'flat' });
        const t = part(drinker.age, FLATTENS, FLATTENS + TOSSES);
        if (drinker.does !== DOES.DONE || t <= 0 || t >= 1) return;
        const to = lands(run.number);
        const from = { x: SPOTS[side] - out * 14, y: FLOOR - 62 };
        drawCan(ctx, player, from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t * t - Math.sin(t * Math.PI) * 26, { how: flip(t, 8) ? 'level' : 'flat', left: 0.1 });
    });
}
