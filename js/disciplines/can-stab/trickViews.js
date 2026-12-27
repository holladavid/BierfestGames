import { box } from '../../render/woodwork.js';
import { rgb } from '../../render/palette.js';
import { drawFrontFigure } from '../../shared/athlete/front.js';
import { DIETER_LOOK, getLook } from '../../shared/athlete/looks.js';
import { drawCowFront } from '../../shared/tent/cow.js';
import { angel, billow, heart, nightcap, note, snoreBubble, sparks } from '../../shared/trickArt.js';
import { FLATTENS, drawCan } from './can.js';
import { DOES } from './Drinker.js';
import { KISS, MENDS, PULLS, ageOf, riseOf } from './trickPoses.js';
import { TRICKS } from './tricks.js';
import { DOOR, FLOOR, SPOTS } from './yard.js';

// What comes with the tricks: a judge behind a bale of straw, a cow who has made up her mind, an angel with an umbrella.
// All of it is worked out from the state of the round, and from `run.shows`: whose trick has begun when.

const flip = (time, pace) => Math.floor(time * pace) % 2;
const part = (t, from, to) => Math.max(0, Math.min(1, (t - from) / (to - from)));
const ease = (p) => p * p * (3 - 2 * p);
const phase = (seconds) => Math.floor(seconds * 12 + 1e-6) / 12;
const inwards = (side) => (side ? -1 : 1);

// --- The regular: Dieter, on his break ---------------------------------------------------------------------------

const DIETER = { off: 28, comes: 0.3, whistles: 1.3 };

/** Behind the bale, between his friend and the way out; he goes when the can is flat. Whether he says something: { text, x, y }. */
export function drawDieter(ctx, run) {
    let says = null;
    [0, 1].forEach((side) => {
        const me = run.round.drinkers[side];
        const show = run.shows[side];
        if (show?.id !== 'regular') return;
        const age = phase(run.time - show.at);
        const gone = me.does === DOES.DONE && me.guarded ? part(me.age, 0.3, 0.6) : me.guarded ? 0 : 1;
        const up = ease(part(age, 0, DIETER.comes)) * (1 - ease(gone));
        if (up <= 0) return;
        const x = SPOTS[side] + inwards(side) * DIETER.off;
        const whistles = age < DIETER.whistles;
        const sips = me.lent && flip(run.time, 1.1);
        const pose = whistles ? { free: { x: -3, y: -8 }, right: { x: 3, y: -8 }, eyes: 'wide', mouth: 'kiss', puff: 2 }
            : me.lent ? { right: sips ? { x: 7, y: -9 } : { x: 16, y: -2 }, free: { x: -12, y: 16 }, eyes: sips ? 'shut' : 'wink', mouth: sips ? 'flat' : 'grin', gulp: sips ? { at: (run.time * 3) % 1 } : null }
                : { right: { x: 14, y: 12 }, free: { x: -12, y: 16 }, eyes: 'side', mouth: 'smirk', bob: flip(run.beat, 1) };
        const at = drawFrontFigure(ctx, DIETER_LOOK, x, DOOR.ground + Math.round((1 - up) * 84), { time: phase(run.time), shadow: false, mirrored: side === 0, ...pose });
        if (me.lent && at.right) { // now it is his, and he is a judge: he may
            drawCan(ctx, run.players[side], at.right.x, at.right.y - 5, { how: sips ? 'drinks' : 'upright', left: me.left, dir: side === 0 ? -1 : 1 });
            box(ctx, '#000000', at.right.x - 3, at.right.y - 2, 7, 5);
            box(ctx, DIETER_LOOK.skin.base, at.right.x - 2, at.right.y - 1, 5, 3);
        }
        if (whistles && age > 0.3) for (let i = 0; i < 3; i++) { // with two fingers: every dog in the village gets up
            const t = (age * 2 + i / 3) % 1;
            for (const dir of [-1, 1]) box(ctx, i % 2 ? '#FFFFFF' : [7, 6, 1], Math.round(x + dir * (9 + t * 13)), Math.round(at.mouth.y - 3 - t * 9), 4, 1);
        }
        const { patrol } = run.round;
        if (me.lent && patrol.does === 'looks' && patrol.age > (patrol.back ? 0.4 : 0.75)) says = { text: patrol.back ? 'STILL MINE!' : 'MINE!', x, y: at.head.y - 24 };
    });
    return says;
}

// --- The charmer: she has made up her mind ----------------------------------------------------------------------------

const COW = { stands: 164, home: { x: 264, y: 148 }, jumps: 224, wide: 28 };
const WALKS = 1.3;      // s to him, and as long back
const LICKS = 0.15;     // s until she turns round

/**
 * Where she is: { x, y, side, there, back } or null: at home. `back`: s since she has set out for there again.
 */
export function cowAt(run) {
    for (const side of [0, 1]) {
        const show = run.shows[side];
        if (show?.id !== 'charmer') continue;
        const goal = SPOTS[side] - COW.wide;
        const long = side ? WALKS * 0.75 : WALKS;
        const left = run.cowLeft?.[side] ?? null;
        const back = left === null ? null : run.time - left - TRICKS.charmer.kiss - LICKS;
        const p = back === null || back < 0 ? part(run.time - show.at, KISS, KISS + long) : 1 - part(back, 0, long);
        if (p <= 0) {
            if (left !== null) return null;
            return { ...COW.home, side, there: false, back: null };
        }
        const x = COW.home.x + (goal - COW.home.x) * p;
        const jump = Math.max(0, 1 - Math.abs(x - COW.jumps) / 22); // up onto the trailer
        const y = (x > COW.jumps ? COW.home.y + (COW.stands - COW.home.y) * part(COW.home.x - x, 0, COW.home.x - COW.jumps) : COW.stands) - Math.round(jump * 16);
        return { x: Math.round(x / 2) * 2, y: Math.round(y), side, there: p >= 1, back: back !== null && back >= 0 ? back : null };
    }
    return null;
}

/** She is on her way, so there is nobody beside the trailer. */
export const cowIsOut = (run) => { const at = cowAt(run); return Boolean(at) && (at.x !== COW.home.x || at.y !== COW.home.y); };

/** In front of everybody, with flowers. She has dressed up for this. */
export function drawCow(ctx, run) {
    if (!cowIsOut(run)) return;
    const { x, y, side, there, back } = cowAt(run);
    const time = phase(run.time);
    const step = there ? 0 : flip(run.time, 8);
    drawCowFront(ctx, x, y - step, time, { mood: there && run.round.drinkers[side].kiss <= 0 ? 'proud' : 'chews', flowers: true, swing: there ? 0 : Math.sin(run.time * 12) });
    if (run.round.drinkers[side].kiss > 0) { // a tongue as long as a scarf: past her own ear and over his face
        const out = inwards(side);
        const lick = flip(run.time, 8) * 3;
        const way = [[8, -33], [22, -36], [32, -44], [33, -56], [27, -62 - lick], [12, -66 - lick], [-5, -66 - lick]];
        for (const [grow, colour] of [[1, '#000000'], [0, [7, 4, 5]]]) for (let i = 0; i < way.length - 1; i++) {
            const [[ax, ay], [bx, by]] = [way[i], way[i + 1]];
            for (let k = 0; k <= 12; k++) box(ctx, colour, Math.round(x + 27 + out * (ax + ((bx - ax) * k) / 12)) - 2 - grow, Math.round(y + ay + ((by - ay) * k) / 12) - 2 - grow, 5 + grow * 2, 5 + grow * 2);
        }
        for (const [dx, dy] of [[-11, -76], [6, -79], [15, -73]]) box(ctx, [4, 6, 7], x + 27 + out * dx, y + dy - lick, 2, 3); // wet
    }
    if (back !== null) return;
    for (let i = 0; i < 3; i++) {
        const t = (run.time * 0.7 + i / 3) % 1;
        heart(ctx, Math.round(x + 14 + i * 12 + Math.sin(t * 6 + i) * 3), Math.round(y - 74 - t * 18), { big: i !== 1 });
    }
}

// --- The angel: once ------------------------------------------------------------------------------------------------------

/** A geranium. Nobody has ever been told off for a geranium. */
export function drawPot(ctx, x, y, bloom = 1) {
    const grown = Math.round(9 * bloom);
    for (const [dx, h] of [[-4, 6], [0, 9], [4, 7]]) {
        const top = Math.min(h, grown);
        box(ctx, '#000000', x + dx - 1, y - 7 - top, 3, top + 1);
        box(ctx, [1, 5, 1], x + dx, y - 7 - top, 1, top + 1);
        if (top < h) continue;
        box(ctx, '#000000', x + dx - 3, y - 11 - top, 7, 6);
        box(ctx, dx ? [7, 1, 2] : [7, 3, 5], x + dx - 2, y - 10 - top, 5, 4);
        box(ctx, [7, 6, 1], x + dx, y - 9 - top, 1, 2);
    }
    for (const dx of [-7, 5]) { box(ctx, '#000000', x + dx - 1, y - 11, 5, 4); box(ctx, [2, 6, 1], x + dx, y - 10, 3, 2); }
    box(ctx, '#000000', x - 7, y - 7, 15, 5);
    box(ctx, [6, 3, 1], x - 6, y - 6, 13, 3);
    box(ctx, [7, 4, 2], x - 6, y - 6, 13, 1);
    box(ctx, '#000000', x - 6, y - 2, 13, 9);
    box(ctx, [6, 3, 1], x - 5, y - 2, 11, 8);
    box(ctx, [5, 2, 0], x + 3, y - 2, 3, 8);
}

function drawUmbrella(ctx, x, y) {
    for (let dy = 0; dy < 9; dy++) {
        const half = Math.round(17 * Math.sqrt(1 - ((9 - dy) / 10) ** 2));
        box(ctx, '#000000', x - half - 1, y + dy, half * 2 + 3, 1);
        for (let dx = -half; dx <= half; dx++) box(ctx, Math.floor((dx + 40) / 6) % 2 ? [2, 4, 7] : [7, 7, 7], x + dx, y + dy, 1, 1);
    }
    for (let dx = -17; dx <= 17; dx++) box(ctx, '#000000', x + dx, y + 9 + ((dx + 17) % 6 === 3 ? 1 : 0), 1, 1);
    box(ctx, [4, 2, 0], x, y + 9, 1, 14);
}

function drawAngel(ctx, run, side, at, state) {
    const { head } = at;
    const time = run.time;
    const out = -inwards(side);
    const flap = flip(time, 6);
    const hover = Math.round(Math.sin(time * 4) * 2);
    const show = run.shows[side];
    const age = phase(time - show.at);
    if (show.how === 'umbrella' && age < MENDS.umbrella) {
        const y = head.y - 26 + hover;
        for (let i = 0; i < 12; i++) { // what would have hit somebody
            const t = part(age, i * 0.03, 0.8 + i * 0.03);
            if (t <= 0 || t >= 1) continue;
            box(ctx, i % 2 ? '#FFFFFF' : [7, 6, 2], Math.round(head.x + 7 + (i - 6) * (2 + t * 3.4)), Math.round(y - 4 - Math.sin(t * Math.PI) * 9 + t * t * 30), 2, 2);
        }
        drawUmbrella(ctx, head.x + 7, y);
        angel(ctx, head.x + 7 + out * 15 - 10, y - 14, flap, 1, true);
    } else if (show.how === 'pats' && age < MENDS.pats) {
        const pat = flip(time, 7) * 3;
        angel(ctx, head.x + 7 + out * (19 + pat) - 10, head.y + 11, flap, 1, true);
        if (pat) for (const [dx, dy] of [[0, -3], [2, 0], [0, 3]]) box(ctx, [7, 6, 1], head.x + 7 + out * (11 - dx), head.y + 18 + dy, 2, 1);
    } else if (state.pot) {
        angel(ctx, head.x + 7 + out * 18 - 10, head.y - 15 + hover, flap, 1, true);
        const at2 = part(age, 0, 0.4);
        if (at2 < 1) sparks(ctx, SPOTS[side], FLOOR - 40, age * 0.8);
    }
}

// --- Everything that belongs to one of the two -----------------------------------------------------------------------------------

/** What is behind somebody: the smoke of a rocket. */
export function drawBehindTrick(ctx, run, side) {
    const age = ageOf(run, side, 'fart');
    if (age === null || age > 1.7) return;
    const x = SPOTS[side];
    const up = riseOf(run.round.drinkers[side]);
    const puffs = [];
    for (let i = 0; i < 11; i++) { // over the boards to both sides, and thinner and thinner
        const t = part(age, i * 0.03, 1.1 + i * 0.05);
        if (t <= 0 || t >= 1) continue;
        const dir = i % 2 ? 1 : -1;
        puffs.push({ x: Math.round(x + dir * (4 + t * (16 + (i % 4) * 7))), y: Math.round(FLOOR - 5 - (i % 3) * 3 - t * 9), r: Math.round(7 * (1 - t) + 2) });
    }
    if (up > 2) for (let y = FLOOR - 8; y > FLOOR - up - 6; y -= 6) puffs.push({ x: x + flip(run.time * 3 + y, 4) * 3 - 1, y, r: 6 });
    billow(ctx, puffs);
}

/** What is in front of them; `at` where head, mouth and hands are, `state` what drinkers.js has drawn. */
export function drawInFront(ctx, run, side, at, state) {
    const { round, time } = run;
    const me = round.drinkers[side];
    const dir = inwards(side);
    const { head, mouth } = at;
    const show = run.shows[side];
    if (state.pot) {
        drawPot(ctx, SPOTS[side], FLOOR - 26, part(time - show.at, 0, 0.35));
        for (const hand of [at.hand, at.right]) if (hand) { box(ctx, '#000000', hand.x - 3, hand.y - 2, 7, 6); box(ctx, getLook(run.players[side].look).skin.base, hand.x - 2, hand.y - 1, 5, 4); }
    }
    if (show?.id === 'lucky') drawAngel(ctx, run, side, at, state);
    if (state.sleeps) {
        nightcap(ctx, head.x, head.y, flip(time, 1.4));
        snoreBubble(ctx, mouth.x - dir * 9, mouth.y - 3, 2 + Math.round((Math.sin(time * 4) + 1) * 2));
        ctx.font = 'bold 8px monospace';
        for (let i = 0; i < 2; i++) { const t = (time * 0.5 + i / 2) % 1; zed(ctx, Math.round(head.x + 7 - dir * (12 + t * 10)), Math.round(head.y - 8 - t * 20), i ? 5 : 4); }
    }
    if (state.drains) { // straw, foam, and whatever else is not tied down
        for (let i = 0; i < 16; i++) {
            const t = (time * 2.6 + i / 16) % 1;
            const [fx, fy] = [mouth.x + dir * (52 - (i % 5) * 9), mouth.y + 34 - (i % 7) * 13];
            box(ctx, [[7, 6, 2], [7, 7, 7], [7, 5, 0]][i % 3], Math.round(fx + (mouth.x - fx) * t), Math.round(fy + (mouth.y - fy) * t * t), i % 3 ? 2 : 4, i % 3 ? 2 : 1);
        }
    }
    const age = ageOf(run, side, 'charmer');
    if (age !== null && age < KISS + 0.5) { // it is on its way to her
        const t = part(age, 0.1, KISS + 0.5);
        heart(ctx, Math.round(mouth.x + (278 - mouth.x) * t), Math.round(mouth.y - 8 - Math.sin(t * Math.PI) * 16));
    }
    if (me.sings > 0 || (ageOf(run, side, 'yodel') ?? 9) < 1.1) drawEcho(ctx, run, side, mouth);
    if (me.does === DOES.DONE && show?.id === 'liver' && me.age < FLATTENS) { // rivets, and not a scratch
        box(ctx, '#000000', head.x - 1, head.y, 17, 6);
        box(ctx, [5, 5, 6], head.x, head.y + 1, 15, 4);
        box(ctx, [7, 7, 7], head.x + Math.round(me.age * 24) % 13, head.y + 1, 2, 4);
        for (const dx of [1, 13]) box(ctx, '#000000', head.x + dx, head.y + 2, 1, 2);
        sparks(ctx, head.x + 7, head.y - 2, me.age - 0.08);
    }
}

function zed(ctx, x, y, w) {
    for (const [grow, colour] of [[1, '#000000'], [0, '#FFFFFF']]) {
        box(ctx, colour, x - grow, y - grow, w + grow * 2, 1 + grow * 2);
        box(ctx, colour, x - grow, y + w - 1 - grow, w + grow * 2, 1 + grow * 2);
        for (let i = 1; i < w - 1; i++) box(ctx, colour, x + w - 1 - i - grow, y + i - grow, 1 + grow * 2, 1 + grow * 2);
    }
}

/** Off to the silo, and back from where somebody else is standing. */
function drawEcho(ctx, run, side, mouth) {
    const age = ageOf(run, side, 'yodel');
    if (age === null) return;
    const other = SPOTS[1 - side];
    const rings = (cx, cy, t, colour) => {
        if (t <= 0 || t >= 1) return;
        for (let k = 0; k < 22; k++) { const a = (k / 22) * Math.PI * 2; box(ctx, colour, Math.round(cx + Math.cos(a) * (4 + t * 26)), Math.round(cy + Math.sin(a) * (3 + t * 15)), 2, 1); }
    };
    for (let i = 0; i < 3; i++) {
        rings(mouth.x, mouth.y, age * 1.7 - i * 0.28, [7, 6, 1]);
        rings(other - inwards(1 - side) * 14, FLOOR - 62, (age - 0.4) * 1.7 - i * 0.28, [7, 7, 7]);
    }
    for (let i = 0; i < 2; i++) { const t = (run.time * 0.9 + i / 2) % 1; if (age < 0.9) note(ctx, Math.round(mouth.x - inwards(side) * (8 + t * 10)), Math.round(mouth.y - 10 - t * 18), rgb(i ? [7, 6, 1] : [7, 7, 7])); }
}

/** What has to be said about it, one after the other: { text, x, y } or null. */
export function trickSays(run) {
    for (const side of [0, 1]) {
        const me = run.round.drinkers[side];
        const yodels = ageOf(run, side, 'yodel');
        if (yodels !== null && yodels > 0.4 && yodels < 0.88) return { text: 'HOLLADIO!', x: SPOTS[1 - side], y: 58 };
        if (me.hic > 0 && TRICKS.turbo.hic - me.hic < 0.4) return { text: 'HIC!', x: SPOTS[side] + inwards(side) * 14, y: 60 };
        const pulls = ageOf(run, side, 'turbo');
        if (pulls !== null && pulls < PULLS) return { text: 'SCHLURP!', x: SPOTS[side], y: 58 };
    }
    return null;
}
