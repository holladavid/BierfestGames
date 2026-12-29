import { drawn } from '../../render/phases.js';
import { view } from '../../render/view.js';
import { box } from '../../render/woodwork.js';
import { drawFrontFigure } from '../../shared/athlete/front.js';
import { getLook } from '../../shared/athlete/looks.js';
import { stanceAt } from '../../shared/promille.js';
import { MIDDLE, TOP } from './perspective.js';
import { trickPose, witnessPose } from './trickPoses.js';
import { drawAtFigure, fingerCap } from './trickViews.js';

// Who stands at the far end of the table: in the middle whoever flicks, on the right whoever is next,
// and on the left whoever has just had his turn and wants to see that it was worse than his.

const BELT = 30;            // px from the ground to where the table begins, for a plain figure
const APART = 41;
const AWAY = 100;           // where the fourth one waits: with the beer
const CHANGE = 0.45;        // s for everybody to move up
/** What an iron finger is made of. */
export const STEEL = { skin: { base: [5, 5, 6], shade: [3, 3, 4], flush: [6, 5, 5] } };

/** Where everybody stands, px from the middle; `turn` counts the flicks, `age` s since it is this one. */
export function placeOf(i, turn, count, age) {
    const slot = (n) => {
        const ahead = (((i - n) % count) + count) % count;
        if (ahead === 0) return 0;
        if (ahead === 1) return APART;
        return ahead === count - 1 ? -APART : AWAY;
    };
    const now = slot(turn);
    if (turn === 0 || age >= CHANGE) return now;
    const before = slot(turn - 1);
    const p = age / CHANGE;
    return Math.round(before + (now - before) * p * p * (3 - 2 * p));
}

/** The faces of the others: they have an opinion. */
function onlooker(run, i, time) {
    const { phase, last } = run;
    const base = { time, bob: Math.floor(time * 1.5 + i * 0.4) % 2, eyes: 'side', free: { x: -13, y: 14 } };
    const seen = witnessPose(run);
    if (seen) return { ...base, ...seen };
    if (phase === 'SLIDE' || phase === 'TRICK') return { ...base, eyes: 'wide', mouth: 'oh', bob: 0 };
    if (phase !== 'COUNT' || !last) return base;
    if (last.what === 'floor' || last.what === 'slip') return { ...base, eyes: 'shut', mouth: 'grin', bob: Math.floor(time * 8) % 2 };
    if (last.points >= 8) return { ...base, eyes: 'wide', mouth: 'oh', brows: 'worried' };
    return base;
}

/** Whoever flicks. The right hand is on the table; what the left one does is a matter of taste. */
function flicker(run, time) {
    const { phase, finger, last, age } = run;
    const { angle } = finger;
    const base = { time, bob: 0, right: { x: 6 + Math.round(angle * 14), y: 19 }, free: { x: -12, y: 17 } };
    const trick = trickPose(run, time);
    if (trick) return { ...base, ...trick };
    if (phase === 'AIM') {
        if (finger.locked === null) return { ...base, eyes: 'open', mouth: 'flat', sway: Math.round(angle * 8), bob: Math.floor(time * 2) % 2 };
        const strain = finger.strain > 0;
        return { ...base, eyes: strain ? 'strain' : 'wide', brows: 'angry', mouth: finger.bent > 0.5 ? 'grit' : 'flat', red: finger.bent * 0.8, sway: Math.round(finger.locked * 8) + (strain ? Math.floor(time * 12) % 2 : 0) };
    }
    if (phase === 'SLIDE') {
        const flicks = age < 0.18;
        if (flicks) return { ...base, right: { x: 9 + Math.round(angle * 14), y: 13 }, eyes: 'wide', mouth: 'oh' };
        if (run.puffed && run.time - run.puffed < 0.16) return { ...base, eyes: 'strain', mouth: 'blow', puff: 0, neck: { x: 0, y: 5 }, red: 0.6, free: { x: -10, y: 19 } };
        if (finger.breath < 0.99) return { ...base, eyes: 'wide', mouth: 'flat', puff: finger.breath > 0.1 ? 3 : 0, neck: { x: 0, y: 3 }, red: (1 - finger.breath) * 0.7, free: { x: -10, y: 19 } };
        return { ...base, eyes: 'wide', mouth: 'oh', neck: { x: 0, y: 2 } };
    }
    if (phase === 'COUNT' && last) {
        const hop = Math.floor(time * 7) % 2;
        if (last.points >= 8) return { ...base, right: undefined, arms: 'up', eyes: 'wink', mouth: hop ? 'yodel' : 'grin', bob: hop };
        if (last.what === 'floor' || last.what === 'slip') return { ...base, right: { x: 9, y: -7 }, free: { x: -9, y: -7 }, eyes: 'sad', mouth: 'wail' };
        if (last.points >= 3) return { ...base, right: { x: 14, y: 6 - hop * 2 }, eyes: 'wink', mouth: 'grin' };
        return { ...base, eyes: 'side', mouth: 'flat', brows: 'worried' };
    }
    return base;
}

/** Everybody behind the table; the one in the middle is in front. */
export function drawCast(ctx, run) {
    const { players, turn, age, phase, current } = run;
    const time = drawn(run.time);
    const moved = phase === 'COMES' ? drawn(age) : 1;
    const order = players.map((_, i) => i).sort((a, b) => (a === current ? 1 : 0) - (b === current ? 1 : 0));
    let hand = null;
    ctx.save(); // the table hides whatever is below its edge, and nobody has to know what is beside it
    ctx.beginPath();
    ctx.rect(view.left, 0, view.width, TOP);
    ctx.clip();
    for (const i of order) {
        const player = players[i];
        const look = getLook(player.look);
        const off = placeOf(i, turn, players.length, moved);
        if (Math.abs(off) >= AWAY) continue;
        const ground = TOP + BELT + look.build.legs;
        const x = MIDDLE + off;
        if (i === current && run.ritual) {
            run.ritual.drawFigure(ctx, x, ground);
            continue;
        }
        const { flush, sway = 0 } = stanceAt(player.promille, time);
        const pose = i === current && phase !== 'COMES' ? flicker(run, time) : onlooker(run, i, time);
        if (phase === 'COMES' && moved < CHANGE) pose.bob = Math.floor(time * 10) % 2 * 2;
        const at = drawFrontFigure(ctx, look, x, ground, { ...pose, flush: Math.max(flush, pose.flush ?? 0), sway: (pose.sway ?? 0) + (i === current ? 0 : sway), mirrored: false, shadow: false });
        if (i === current) {
            hand = at;
            drawAtFigure(ctx, run, x);
        }
    }
    ctx.restore();
    return hand;
}

/** The fist on the table, and the finger that will do it: `at` is what drawCast() has returned. */
export function drawFist(ctx, run, at) {
    const { finger, phase, age, players, current } = run;
    if (!at?.right || (phase !== 'AIM' && !(phase === 'SLIDE' && age < 0.25))) return;
    const { skin } = finger.steel ? STEEL : getLook(players[current].look);
    const [x, y] = [at.right.x, TOP - 2];
    const long = phase === 'SLIDE' ? 7 : 3 - Math.round(finger.bent * 2);
    box(ctx, '#000000', x - 6, y - 5, 12, 9);
    box(ctx, skin.base, x - 5, y - 4, 10, 7);
    for (const dx of [-2, 1]) box(ctx, skin.shade, x + dx, y - 1, 1, 4);
    box(ctx, skin.shade, x - 5, y + 2, 10, 1);
    box(ctx, '#000000', x - 2, y + 2, 5, long + 2);
    box(ctx, skin.base, x - 1, y + 1, 3, long + 2);
    if (finger.steel) box(ctx, '#FFFFFF', x - 4, y - 3, 2, 1);
    if (finger.asleep) fingerCap(ctx, x, y + 1);
}
