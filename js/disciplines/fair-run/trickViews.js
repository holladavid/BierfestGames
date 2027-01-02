import { inLight, litStyle } from '../../render/light.js';
import { rgb } from '../../render/palette.js';
import { castShadow } from '../../render/raster.js';
import { box } from '../../render/woodwork.js';
import { DIETER_LOOK } from '../../shared/athlete/looks.js';
import { SIDE, drawCowFront, drawCowSide } from '../../shared/tent/cow.js';
import { drawTheHen } from '../../shared/tent/tableLife.js';
import { billow, heart, note, sparks } from '../../shared/trickArt.js';
import { DOES } from './Runner.js';
import { drawFolk } from '../../shared/fair/folk.js';
import { MISS_MILK } from './sights.js';
import { GROUND, lettering, line } from './stalls.js';
import { prepareHeaven } from './stations/heavenView.js';
import { STUMP } from './stations/outside.js';
import { QUEUE } from './stations/Queue.js';
import { LANE } from './things.js';
import { TRICKS } from './tricks.js';

// What the tricks look like beside the way: a judge who has reserved a place with a towel, a cow in love, a cabbage on its way
// to the moon. All of it is worked out from the state of the runner (Runner.js), so it stands still when the run does.

const flip = (time, pace) => Math.floor(time * pace) % 2;
const part = (t, from, to) => Math.max(0, Math.min(1, (t - from) / (to - from)));
const paint = (light) => (colour) => litStyle(Array.isArray(colour) ? rgb(colour) : colour, light);

/** What a trick needs is painted while the rules are read; `light` where it is met. */
export function prepareTrick(ctx, perk, light) {
    if (perk === 'lucky') prepareHeaven();
    if (perk === 'charmer') inLight(ctx, light, () => drawCowSide(ctx, -2000, LANE, 0));
}

// --- The regular: Dieter was here at four ---------------------------------------------------------------------------------

/** At the far end of the queue, with a towel over the counter. [y of the feet, draw] */
export function dieterParts(ctx, { course, x: at, station, splits }, cam, { time, light }) {
    const stand = course.queue;
    const x = stand.at - cam + 24 + QUEUE * 21 + 8;
    const c = paint(light);
    const waits = !splits.length && stand.at - at < 190;
    const waves = waits || station?.id === stand.id;
    return [[GROUND + 1, () => { // red and white, and his name is on it; nobody has ever moved it
        const left = stand.x - cam + (stand.w >> 1);
        for (let dy = 0; dy < 17; dy++) { box(ctx, '#000000', left - 1, GROUND - 26 + dy, 36, 1); box(ctx, c(dy % 5 < 2 ? [6, 1, 1] : [7, 7, 7]), left, GROUND - 26 + dy, 34, 1); }
        box(ctx, '#000000', left - 1, GROUND - 9, 36, 1);
        box(ctx, c([7, 7, 7]), left, GROUND - 21, 34, 8);
        lettering(ctx, 'DIETER', left + 18, GROUND - 15, c([5, 0, 1]), { font: 'bold 7px monospace' });
    }], [LANE - 6, () => {
        inLight(ctx, light, () => drawFolk(ctx, DIETER_LOOK, waves ? `cheer_${flip(time, 5)}` : `${flip(time, 0.6) ? 'drink_0' : 'hold_0'}`, x, LANE - 6, { flip: waves }));
        if (!waits) return;
        box(ctx, '#000000', x - 17, LANE - 72, 35, 13); box(ctx, '#FFFFFF', x - 16, LANE - 71, 33, 11); box(ctx, '#000000', x - 2, LANE - 59, 5, 2);
        lettering(ctx, 'HERE!', x + 1, LANE - 62, '#000000');
    }]];
}

// --- The charmer: she has seen somebody -------------------------------------------------------------------------------------

const LEAPS = 0.4;              // s from her block to the way
const FACES = 16;               // px from the runner to her left side, when she wants something for it

/** How high somebody sits on her just now; and before that how high one has to jump. */
export function rideAt({ age, x }) {
    if (age < LEAPS) return { pose: 'up_0', up: Math.round(Math.sin((age / LEAPS) * Math.PI * 0.62) * 40), step: 1 };
    const step = Math.floor(x / 21) % 4;
    return { pose: `ride_${step === 1 || step === 2 ? 1 : 0}`, up: SIDE.back[1] - 11 + [0, 4, 2, 0][step], step };
}

/** Miss Milk herself, from her block on; and where she has been left, there she stands and looks after somebody. */
export function cowParts(ctx, runner, cam, { time, light }) {
    const { does, age, x, kissing, sheAt } = runner;
    const show = runner.course.props.find(({ what }) => what === 'show');
    const lit = (draw) => () => inLight(ctx, light, draw);
    if (does === DOES.RIDES && kissing === null) {
        const { step } = rideAt(runner);
        const p = part(age, 0, LEAPS);
        const from = [show.x + MISS_MILK.dx - SIDE.w / 2, MISS_MILK.feet];
        const to = [x - SIDE.back[0], LANE];
        const [cx, feet] = [Math.round(from[0] + (to[0] - from[0]) * p - cam), Math.round(from[1] + (to[1] - from[1]) * p - Math.sin(p * Math.PI) * 22)];
        const list = [[LANE - 1, lit(() => { castShadow(ctx, cx + 39, LANE - 1, 31); drawCowSide(ctx, cx, feet, time, { step, flowers: true, swing: Math.sin(time * 16), happy: age > 0.8 && flip(time, 0.7) === 1 }); })]];
        list.push([LANE + 2, () => {
            for (let i = 0; i < 4; i++) { const t = (time * 0.9 + i / 4) % 1; heart(ctx, Math.round(cx + 62 - t * 96), Math.round(feet - 74 - Math.sin(t * 5 + i) * 5 - t * 10), { big: i % 2 === 0 }); } // they stay behind
            if (p >= 1) for (let i = 0; i < 5; i++) { const t = (x / 46 + i / 5) % 1; box(ctx, paint(light)([5, 4, 2]), Math.round(cx + 8 - t * 30), Math.round(LANE - 1 - t * 12 + (i % 3) * 2), 3, 2); }
        }]);
        return list;
    }
    if (sheAt === null) return [];
    const cx = Math.round(sheAt - cam) + FACES;
    const wants = kissing !== null;
    const list = [[LANE - 8, lit(() => drawCowFront(ctx, cx, LANE - 5, time, { mood: wants ? 'chews' : 'proud', flowers: true, swing: wants ? 0 : Math.sin(time * 5) * 0.5 }))]];
    list.push([LANE + 3, () => {
        if (wants) lick(ctx, cx, time, paint(light));
        for (let i = 0; i < (wants ? 4 : 2); i++) { const t = (time * 0.7 + i / 4) % 1; heart(ctx, Math.round(cx + 10 + i * 10 + Math.sin(t * 6 + i) * 3), Math.round(LANE - 76 - t * 16), { big: i % 2 === 0 }); }
    }]);
    return list;
}

/** From her mouth over the whole face, and it is as rough as a doormat. */
function lick(ctx, x, time, c) {
    const up = flip(time, 7) * 5;
    const way = [[27, -38], [18, -34], [7, -31], [-6, -31], [-13, -35 - up], [-15, -41 - up]];
    for (const [grow, colour] of [[1, '#000000'], [0, c([7, 4, 5])]]) for (let i = 0; i + 1 < way.length; i++) line(ctx, colour, x + way[i][0] - grow, LANE + way[i][1] - grow, x + way[i + 1][0] - grow, LANE + way[i + 1][1] - grow, 5 + grow * 2, 5 + grow * 2);
    for (const [dx, dy] of [[-22, -43], [-9, -50], [-25, -33]]) box(ctx, [4, 6, 7], x + dx, LANE + dy - up, 2, 3);
}

// --- The cabbage --------------------------------------------------------------------------------------------------------------

/** What is left in the air behind somebody who flies: one cloud after the other, and fire where it comes from. */
export function drawTrail(ctx, runner, x, time) {
    const { age, speed, z } = runner;
    const { high, lasts } = TRICKS.fart;
    const heightAt = (t) => high * Math.max(0, Math.min(1, t / 0.3, (lasts - t) / 0.3));
    const puffs = [];
    for (let i = 13; i >= 0; i--) {
        const back = i * 0.045 + 0.02;
        if (back > age) continue;
        puffs.push({ x: Math.round(x - 26 - back * speed), y: Math.round(LANE - 8 - heightAt(age - back) + (i % 3) * 2 - back * 8), r: Math.round(3 + Math.min(4, i) - Math.max(0, i - 7) * 0.8) });
    }
    billow(ctx, puffs);
    const y = Math.round(LANE - 9 - z);
    const long = 9 + flip(time, 17) * 5;
    for (const [w, h, colour] of [[long + 5, 9, '#000000'], [long + 3, 7, [7, 3, 0]], [long - 1, 5, [7, 6, 1]], [long - 6, 3, '#FFFFFF']]) for (let i = 0; i < w; i++) { const half = Math.max(0, Math.round((h / 2) * (1 - i / w))); box(ctx, colour, x - 24 - i, y - half, 1, half * 2 + 1); }
}

/** In front of somebody: a hen, who has always been told that this cannot be done. And below, whatever has not been tied down. */
export function drawFlight(ctx, runner, x, time) {
    const { age, z } = runner;
    const { lasts } = TRICKS.fart;
    const p = part(age, 0.35, lasts - 0.3);
    if (p > 0 && p < 1) {
        const hx = Math.round(x + 74 - p * 46);
        const hy = Math.round(LANE - z - 22 + Math.sin(time * 5) * 3);
        drawTheHen(ctx, hx, hy, { kind: 'flutters', left: false, step: flip(time, 10), up: 0 });
        if (p > 0.25 && p < 0.7) { box(ctx, '#000000', hx - 3, hy - 38, 9, 13); box(ctx, '#FFFFFF', hx - 2, hy - 37, 7, 11); lettering(ctx, '?', hx + 2, hy - 28, '#000000'); }
    }
    for (let i = 0; i < 7; i++) { const t = (time * 3 + i / 7) % 1; box(ctx, i % 2 ? '#FFFFFF' : [5, 6, 7], Math.round(x + 34 - t * 80), Math.round(LANE - z - 26 + ((i * 11) % 30)), 9, 1); }
}

// --- The yodeller ----------------------------------------------------------------------------------------------------------------

/** Rings, notes, and what the mountains think of it. */
export function drawYodel(ctx, runner, x, face) {
    const age = TRICKS.yodel.sings - runner.sings;
    const at = runner.sangAt === null ? 9 : runner.time - runner.sangAt;
    const ring = (cx, cy, t, colour, far) => {
        if (t <= 0 || t >= 1) return;
        for (let k = -7; k <= 7; k++) { const a = (k / 7) * 1.05; box(ctx, colour, Math.round(cx + Math.cos(a) * (6 + t * far)), Math.round(cy + Math.sin(a) * (4 + t * far * 0.62)), 2, 2); }
    };
    if (runner.sings > 0) {
        for (let i = 0; i < 4; i++) ring(x + face.x + 8, face.y + 3, age * 1.7 - i * 0.24, i % 2 ? '#FFFFFF' : [7, 6, 1], 78);
        for (let i = 0; i < 3; i++) { const t = (age * 1.2 + i / 3) % 1; note(ctx, Math.round(x + face.x + 8 + t * 46), Math.round(face.y - 12 - Math.sin(t * 3 + i) * 13), rgb(i % 2 ? [7, 7, 7] : [7, 6, 1])); }
    }
    [[0.75, 240, 46, 'DIO...'], [1.2, 262, 39, 'DIO..'], [1.65, 284, 33, 'DI.']].forEach(([after, ex, ey, text], i) => { // the Alps have heard it as well
        if (at < after || at > after + 0.6) return;
        const colour = [[7, 7, 7], [5, 5, 7], [4, 4, 6]][i];
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) lettering(ctx, text, ex + dx, ey + dy, '#000000');
        lettering(ctx, text, ex, ey, colour);
    });
}

/** Where something is that has jumped out of the way of a yodel, `t` s ago: { dx, dy } px, or null when it is gone. */
export function fleeAt(t, id) {
    const p = t / 0.95;
    if (p >= 1) return null;
    return { dx: Math.round((id % 2 ? 58 : 34) * p), dy: Math.round(-Math.sin(Math.min(1, p * 1.15) * Math.PI) * 34 + p * p * 88) }; // all of it, puddles as well
}

// --- The sleeper ---------------------------------------------------------------------------------------------------------------------

/** Nightcap and candle: that is how one gets home. */
export function drawDreamer(ctx, x, face, time, c, lamps) {
    const flap = flip(time, 2.6);
    const [hx, hy] = [face.x, face.y - 7]; // the forehead
    [[0, 11], [1, 10], [2, 8], [3, 6], [4, 4]].forEach(([row, w], i) => { box(ctx, '#000000', hx - 7 - i - 1, hy - row * 2 - 1, w + 2, 3); box(ctx, c(i % 2 ? [7, 7, 7] : [6, 0, 1]), hx - 7 - i, hy - row * 2, w, 2); });
    box(ctx, '#000000', hx - 9, hy + 1, 15, 4); box(ctx, c([7, 7, 7]), hx - 8, hy + 2, 13, 2);
    box(ctx, '#000000', hx - 16, hy - 8 + flap, 6, 6); box(ctx, c([7, 7, 7]), hx - 15, hy - 7 + flap, 4, 4);
    const [cx, cy] = [x + 11, face.y + 9]; // in the hand
    box(ctx, '#000000', cx - 4, cy, 9, 4); box(ctx, c([7, 6, 1]), cx - 3, cy + 1, 7, 2);
    box(ctx, '#000000', cx - 2, cy - 9, 5, 10); box(ctx, c([7, 7, 6]), cx - 1, cy - 8, 3, 9);
    box(ctx, [7, 3, 0], cx - 1, cy - 13 - flap, 3, 4 + flap); box(ctx, [7, 7, 2], cx, cy - 12, 1, 3);
    if (lamps) for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 + flap * 0.4; box(ctx, [7, 5, 1], Math.round(cx + Math.cos(a) * 9), Math.round(cy - 11 + Math.sin(a) * 8), 1, 1); }
    for (let i = 0; i < 2; i++) { const t = (time * 0.6 + i / 2) % 1; const [zx, zy] = [Math.round(hx - 14 - t * 12), Math.round(hy - 10 - t * 20)]; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) lettering(ctx, 'Z', zx + dx, zy + dy, '#000000', { font: 'bold 7px monospace' }); lettering(ctx, 'Z', zx, zy, '#FFFFFF', { font: 'bold 7px monospace' }); }
}

// --- The iron forehead -------------------------------------------------------------------------------------------------------------------

/** On top of whoever does it without a mallet; `x` where they stand. */
export function drawForehead(ctx, rules, x, face, c) {
    const { does, age, ends } = rules;
    const strikes = does === 'RISES' && ends === null;
    if (does === 'BOWS' || strikes) { // rivets; it must have been like that since the war
        const shine = Math.floor(age * 26) % 9;
        box(ctx, '#000000', face.x - 3, face.y - 8, 9, 6); box(ctx, c([5, 5, 6]), face.x - 2, face.y - 7, 7, 4);
        box(ctx, '#FFFFFF', face.x - 2 + Math.min(5, shine), face.y - 7, 2, 4);
        for (const dx of [-1, 3]) box(ctx, '#000000', face.x + dx, face.y - 5, 1, 1);
    }
    if (!strikes) return;
    const mid = x + STUMP;
    sparks(ctx, mid, LANE - 18, age);
    sparks(ctx, mid + 2, LANE - 22, age - 0.08);
    if (age < 0.35) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) box(ctx, i % 2 ? '#FFFFFF' : [7, 6, 1], Math.round(mid + s * (10 + age * 60 + i * 4)), LANE - 3 - i * 2, 4, 1); // even the ground has felt it
}
/** What nobody needs tonight: it leans against the stump. */
export function drawSpareMallet(ctx, x, c) {
    const mx = x + STUMP + 12;
    line(ctx, '#000000', mx + 2, LANE - 24, mx + 9, LANE - 4, 4, 4); line(ctx, c([6, 4, 2]), mx + 3, LANE - 23, mx + 10, LANE - 4, 2, 3);
    box(ctx, '#000000', mx + 2, LANE - 9, 17, 10); box(ctx, c([5, 3, 1]), mx + 3, LANE - 8, 15, 8); box(ctx, c([3, 2, 0]), mx + 3, LANE - 2, 15, 2);
}

/** The shadow of somebody who has ridden here has a cow as well. */
export function drawShadowCow(ctx, x, time) { drawCowSide(ctx, x - SIDE.back[0], LANE - 7, time, { step: Math.floor(time * 7) % 4 }); }
