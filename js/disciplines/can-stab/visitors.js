import { raster } from '../../render/raster.js';
import { box } from '../../render/woodwork.js';
import { drawFrontFigure } from '../../shared/athlete/front.js';
import { GRANDPA_LOOK, HOST_LOOK, WAITRESS_LOOK } from '../../shared/athlete/looks.js';
import { drawWolpertinger } from '../../shared/tent/curiosities.js';
import { GRASS, shade } from '../../shared/tent/outside.js';
import { DOOR } from './yard.js';

// Whoever comes round. The lamp stands close to the canvas, so everybody's shadow is a giant's, a hare's included.
// It has to be read at a glance, and out of the corner of an eye: the innkeeper is the one with the belly and the keys.

const DARK = [[0, 0, 1], [2, 1, 0]];    // on the blue stripes, and on the gold ones
const PALE = [[1, 2, 4], [4, 4, 4]];    // by day it is only the sun
// px along the canvas, from the kitchen to the way out: [share of the time, x]. Halfway everybody stops for a moment, listens,
// and can be seen from hat to belt, because nothing is in front of them but the cow
const WAY = [[0, 352], [0.26, 300], [0.46, 296], [1, 178]];
const GROUND = GRASS - 2;
const CRACK = 0.3;                      // how far it stays open when somebody only pretends to go

export const drawn = (seconds, phases = 12) => Math.floor(seconds * phases + 1e-6) / phases;
const flip = (time, pace) => Math.floor(time * pace) % 2;

// --- Giants on the canvas -----------------------------------------------------------------------------

/** (x, y) is between the feet, everybody walks to the left. `put` and `round` draw in pixels from there, y upwards. */
const pens = (ctx, x, y, tones) => ({
    put: (dx, up, w, h) => shade(ctx, Math.round(x + dx), Math.round(y - up - h), Math.round(w), Math.round(h), tones),
    round: (dx, up, rx, ry) => {
        for (let dy = -Math.round(ry); dy <= ry; dy++) {
            const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / (ry + 0.5)) ** 2)));
            shade(ctx, Math.round(x + dx) - half, Math.round(y - up) + dy, half * 2 + 1, 1, tones);
        }
    }
});

const GIANTS = {
    /** A belly first, then a moustache, then the rest of him; and a ring with every key there is. */
    host({ put, round }, step) {
        for (const [dx, up] of step ? [[-13, 0], [7, 3]] : [[-3, 3], [2, 0]]) { put(dx, up, 8, 20); put(dx - 4, up, 12, 4); }
        round(-3, 42, 21, 23);
        round(0, 58, 15, 11);
        round(0, 79, 11, 12); // no hair, so no doubt
        put(-14, 76, 5, 4);
        for (const [dx, up, w] of [[-20, 72, 14], [-23, 74, 5], [-23, 77, 3], [-14, 70, 8]]) put(dx, up, w, 3); // the moustache
        put(-26, 44, 14, 5);
        put(-30, 41 + step, 6, 7);
        for (let i = 0; i < 12; i++) { // the ring
            const a = (i / 12) * Math.PI * 2;
            put(-32 + Math.cos(a) * 6 - 1, 32 + Math.sin(a) * 6 - 1, 3, 3);
        }
        for (const [dx, up] of [[-38, 18], [-33, 15], [-28, 18]]) { put(dx + step, up, 2, 9); put(dx + step - 2, up, 4, 2); }
    },
    /** Two braids and twelve mugs. */
    waitress({ put, round }, step) {
        for (const [dx, up] of step ? [[-9, 0], [5, 3]] : [[-4, 3], [1, 0]]) put(dx, up, 4, 14);
        for (let i = 0; i < 28; i++) put(-19 + i * 0.42, 12 + i, 38 - i * 0.84, 1); // the skirt
        round(0, 50, 9, 12);
        round(0, 74, 9, 10);
        for (const dx of [-13, 9]) { put(dx, 58, 4, 17); put(dx - 1, 56, 6, 4); }
        round(0, 84, 5, 4);
        for (const side of [-1, 1]) {
            put(side < 0 ? -27 : 8, 50, 20, 5);
            for (let n = 0; n < 6; n++) {
                const [dx, up] = [side * (17 + (n % 3) * 8) - 3, 53 + Math.floor(n / 3) * 11 - step];
                put(dx, up, 7, 10);
                put(dx + side * 4 + (side < 0 ? 0 : 1), up + 2, 2, 5);
            }
        }
    },
    /** Bent like the letter he has been waiting for, on a stick. */
    grandpa({ put, round }, step) {
        for (const [dx, up] of step ? [[-4, 0], [10, 2]] : [[0, 2], [5, 0]]) { put(dx, up, 7, 22); put(dx - 4, up, 11, 4); }
        for (let i = 0; i < 30; i++) put(-1 - i * 0.55, 20 + i, 18, 1); // a back that has seen potatoes
        round(-24, 56, 9, 9);
        put(-37, 63, 25, 3); // the hat, with a feather
        put(-32, 65, 15, 8);
        put(-18, 66, 2, 17);
        put(-16, 76, 2, 8);
        put(-39, 50, 8, 4);
        put(-34, 36, 18, 4);
        const stick = step ? -40 : -36;
        put(stick, 0, 3, 42);
        put(stick - 1, 40, 8, 3);
    },
    /** Nobody will believe you: it has antlers, and it is no bigger than a loaf of bread. */
    hare({ put, round }, step) {
        const up = step ? 9 : 0;
        round(6, 26 + up, 21, 20);
        round(25, 20 + up, 6, 6);
        round(-12, 52 + up, 13, 12);
        put(-27, 46 + up, 6, 5);
        for (const dx of [-16, -4]) { round(dx, 74 + up, 3, 15); }
        for (const side of [-1, 1]) for (const [dx, h, w, t] of [[10, 0, 3, 18], [10, 15, 12, 3], [19, 15, 3, 12], [14, 24, 3, 9]]) { // antlers
            put(side < 0 ? -10 - dx - w : -10 + dx, 60 + up + h, w, t);
        }
        put(-8, up > 0 ? 4 : 0, 6, 12);
        put(10, up > 0 ? 6 : 0, 20, 7);
    }
};

/** The shadow of whoever is on the way out, `way` 0..1. */
export function drawGiant(ctx, who, way, time, day = false) {
    const n = Math.max(1, WAY.findIndex(([share]) => share >= way));
    const [[t0, x0], [t1, x1]] = [WAY[n - 1], WAY[n]];
    const x = x0 + ((x1 - x0) * (way - t0)) / (t1 - t0);
    GIANTS[who](pens(ctx, Math.round(x / 2) * 2, GROUND, day ? PALE : DARK), n === 2 ? 0 : flip(drawn(time), 6));
}

// --- The way out -----------------------------------------------------------------------------------------

/** 0..1, as it is drawn: whoever only pretends to go leaves it open a crack, and what sticks out is a moustache. */
export function doorOf(patrol) {
    const { does, age } = patrol;
    if (does === 'turns') return Math.max(CRACK, 1 - age * 4);
    if (does === 'looks' && patrol.back) return Math.min(1, CRACK + age * 9);
    return patrol.open;
}

const halfAt = (y) => DOOR.half * Math.min(1, Math.max(0, (y - DOOR.top) / 34) ** 0.6);

/** What can be seen of the evening in there: lamps, and people who have a glass. */
export function drawDoorway(ctx, open, { beat, day }) {
    if (open <= 0) return;
    const [x, top] = [DOOR.x, DOOR.top];
    for (let y = top; y < GRASS + 2; y++) {
        const half = Math.round(halfAt(y) * open);
        if (half < 1) continue;
        const warm = day ? [3, 3, 3] : y < 84 ? [6, 4, 1] : y < 112 ? [7, 5, 1] : [7, 6, 2];
        box(ctx, warm, x - half, y, half * 2, 1);
    }
    if (!day) {
        const within = (px, py, w, h, colour) => { // clipped by the canvas
            for (let y = py; y < py + h; y++) {
                const half = Math.round(halfAt(y) * open);
                const [from, to] = [Math.max(px, x - half), Math.min(px + w, x + half)];
                if (to > from) box(ctx, colour, from, y, to - from, 1);
            }
        };
        for (let n = 0; n < 6; n++) { // the tables, far away
            const px = x - 24 + n * 9;
            const sway = Math.round(Math.sin((beat / 4) * Math.PI) * 2);
            const up = (Math.floor(beat / 2) + n) % 5 === 0 ? 4 : 0;
            within(px + sway - 1, 112 - (n % 2) * 3 - up, 5, 5, [4, 2, 0]);
            within(px + sway - 3, 117 - (n % 2) * 3 - up, 9, 20, [4, 2, 0]);
            if (up) within(px + sway + 5, 103 - (n % 2) * 3, 3, 5, [7, 7, 5]);
        }
        within(x - 24, 130, 48, 3, [3, 1, 0]);
        within(x - 24, 133, 48, 17, [6, 4, 1]);
        for (let n = 0; n < 5; n++) within(x - 18 + n * 9, 88 + (n % 2) * 3, 2, 2, (n + Math.floor(beat)) % 3 ? [7, 7, 6] : [7, 2, 1]);
    }
    for (const side of [-1, 1]) { // the two wings of canvas, thrown back
        for (let y = top; y < GRASS + 2; y++) {
            const half = Math.round(halfAt(y) * open);
            const fold = Math.round(5 * open) + (Math.floor(y / 7) % 2);
            const from = side < 0 ? x - half - fold : x + half;
            box(ctx, day ? [6, 6, 6] : [7, 6, 3], from, y, fold, 1);
            box(ctx, '#000000', side < 0 ? x - half : x + half - 1, y, 1, 1);
            box(ctx, day ? [4, 4, 5] : [4, 3, 1], side < 0 ? from : from + fold - 1, y, 1, 1);
        }
    }
}

/** What falls out of it onto the trailer, and onto everybody who is just doing nothing at all. */
export function drawLight(ctx, open, day) {
    if (open <= 0 || day) return;
    for (let y = 150; y < 162; y++) {
        const half = Math.round((DOOR.half + (y - 150) * 2.4) * open);
        raster(ctx, [6, 5, 2], DOOR.x - half, y, half * 2, 1, open > 0.5 ? 2 : 4);
    }
}

// --- Whoever stands in it ---------------------------------------------------------------------------------

const CALLS = ['CANS?!', 'I SAW THAT!', 'THAT IS A CAN!', 'IN MY MEADOW?'];
export const SAYS = 0.95;               // s until it is somebody else's turn to speak
const NOTHING = { waitress: 'HOT IN THERE!', grandpa: 'IS THIS THE LOO?' };

/** The key ring, from his hand. */
function drawKeys(ctx, { x, y }, swing) {
    for (const [dx, dy] of [[-2, 1], [-3, 2], [-3, 3], [-2, 4], [-1, 5], [1, 5], [2, 4], [3, 3], [3, 2], [2, 1]]) box(ctx, [5, 5, 5], x + dx, y + dy, 1, 1);
    for (const [dx, long] of [[-3, 6], [0, 8], [3, 6]]) {
        box(ctx, '#000000', x + dx + swing - 1, y + 5, 3, long + 1);
        box(ctx, dx ? [7, 6, 2] : [6, 6, 7], x + dx + swing, y + 5, 1, long);
        box(ctx, dx ? [7, 6, 2] : [6, 6, 7], x + dx + swing + 1, y + 3 + long, 1, 1);
    }
}

/** What he makes of a trick: his pose, and what he says to it. */
const MAKES = {
    pot: { says: 'NICE GERANIUMS!', pose: { free: { x: -5, y: 7 }, right: { x: 5, y: 7 }, brows: null, eyes: 'hearts', mouth: 'smile' } },
    blames: { says: 'WAS THAT YOU?', pose: { free: { x: -13, y: 19 }, right: { x: 14, y: 12 }, sway: 5 } },
    sleeps: { says: 'SHHH!', pose: { free: { x: -1, y: -7 }, right: { x: 14, y: 12 }, brows: null, eyes: 'side', mouth: 'kiss' } },
    dieter: { says: 'EVENING, DIETER!', pose: { free: { x: -12, y: -9 }, right: { x: 14, y: 12 }, brows: null, eyes: 'open', mouth: 'grin' } },
    cow: { says: 'NICE COW.', pose: { free: { x: -2, y: -2 }, right: { x: 14, y: 12 }, brows: null, eyes: 'side', mouth: 'flat' } }
};

function hostPose(patrol, time, age, makes) {
    const look = makes ? makes.side : Math.floor(age / 0.42) % 2; // to the one, to the other
    if (patrol.does === 'scolds') {
        const [left, right] = patrol.scolds;
        const side = left && right ? (flip(age, 1.6) ? 1 : -1) : left ? -1 : 1;
        const shakes = flip(age, 8);
        return { pose: { mirrored: side > 0, sway: 5, free: { x: -15 - shakes * 3, y: -5 - shakes }, right: { x: 14, y: 12 }, brows: 'angry', eyes: 'wide', mouth: shakes ? 'wail' : 'oh', flush: 2, bob: 0 }, side };
    }
    return { pose: { mirrored: Boolean(look), free: { x: -5, y: -17 }, right: { x: 15, y: 11 }, brows: 'angry', eyes: 'side', mouth: 'flat', bob: flip(age, 2.4), ...(makes ? MAKES[makes.of].pose : {}) }, side: look ? 1 : -1 };
}

/** The one behind the canvas has forgotten that he is wider than he thinks. */
function drawTips(ctx, open, time) {
    const twitch = flip(time, 3);
    const half = Math.round(halfAt(90) * open);
    for (const side of [-1, 1]) {
        const at = DOOR.x + side * half;
        const parts = [[0, 0, 7, 4], [6, -1, 4, 4], [9, -4 - twitch, 3, 5], [7, -6 - twitch, 3, 3]]; // px outwards, down, size: a handlebar
        parts.forEach(([d, dy, w, h]) => box(ctx, '#000000', (side < 0 ? at - d - w : at + d) - 1, 87 + dy, w + 2, h + 2));
        parts.forEach(([d, dy, w, h]) => box(ctx, [3, 2, 1], side < 0 ? at - d - w : at + d, 88 + dy, w, h));
    }
    for (let i = 0; i < 6; i++) { // and a good deal of apron
        box(ctx, '#000000', DOOR.x - half - 4 + Math.abs(i - 3), 120 + i * 2, half * 2 + 8 - Math.abs(i - 3) * 2, 2);
        box(ctx, [0, 3, 1], DOOR.x - half - 3 + Math.abs(i - 3), 120 + i * 2, half * 2 + 6 - Math.abs(i - 3) * 2, 2);
    }
}

/**
 * Whoever has come out, and what they say: { text, x, y } or null. `n` picks it. `makes`: { of, side }, if somebody's
 * trick is all that he sees (MAKES), and on which side.
 */
export function drawVisitor(ctx, patrol, time, n, makes = null) {
    const { who, does } = patrol;
    const age = drawn(patrol.age);
    const open = doorOf(patrol);
    if (!who || open <= 0) return null;
    const { x, ground } = DOOR;
    if (who === 'hare') {
        if (does === 'opens') return null;
        const hop = Math.abs(Math.sin(drawn(time) * 9)) * 5;
        drawHare(ctx, x, ground - 13 - Math.round(does === 'stands' ? hop : 0), time); // on top of the pallet
        return null; // what should it say?
    }
    if (does === 'turns') {
        if (patrol.age > 0.18) drawTips(ctx, open, time);
        return null;
    }
    if (open < 0.6) return null;
    const pose = { time: drawn(time), shadow: false, bob: flip(time, 2) };
    if (who === 'waitress') {
        const at = drawFrontFigure(ctx, WAITRESS_LOOK, x, ground, { ...pose, eyes: 'shut', mouth: 'blow', free: { x: -7, y: -15 + flip(time, 6) * 2 }, right: { x: 16, y: 8 } });
        box(ctx, '#FFFFFF', at.hand.x - 3, at.hand.y - 3, 6, 5); // an apron is also a handkerchief
        return does === 'stands' ? { text: NOTHING.waitress, x, y: 60 } : null;
    }
    if (who === 'grandpa') {
        const at = drawFrontFigure(ctx, GRANDPA_LOOK, x, ground, { ...pose, right: { x: 15, y: 9 }, free: { x: -12, y: 20 }, eyes: age % 0.8 < 0.4 ? 'side' : 'open' });
        const { x: hx, y: hy } = at.right;
        box(ctx, '#000000', hx, hy - 3, 4, ground - hy + 2);
        box(ctx, [5, 3, 1], hx + 1, hy - 2, 2, ground - hy);
        return does === 'stands' ? { text: NOTHING.grandpa, x, y: at.head.y - 20 } : null;
    }
    const { pose: acts, side } = hostPose(patrol, time, age, makes);
    const at = drawFrontFigure(ctx, HOST_LOOK, x, ground, { ...pose, ...(does === 'opens' || does === 'closes' ? { brows: 'angry', right: { x: 15, y: 11 }, free: { x: -15, y: 10 } } : acts) });
    if (at.right) drawKeys(ctx, at.right, flip(time, 7));
    if (makes && ((does === 'looks' && !patrol.back && (makes.of === 'blames' ? age > 0.55 : age > 0.05 && age < SAYS - 0.2)) || does === 'admires')) return { text: MAKES[makes.of].says, x: x + side * 4, y: 60 };
    if (does !== 'scolds') return does === 'looks' && patrol.back && age > 0.08 ? { text: 'AHA!', x, y: 60 } : null;
    if (patrol.age > SAYS) return null; // and what has the other side to say?
    const both = patrol.scolds.every(Boolean);
    return { text: both ? 'BOTH OF YOU!' : CALLS[n % CALLS.length], x: x + side * 6, y: 60, angry: true };
}

/** As big as a loaf of bread, now that one sees it. */
function drawHare(ctx, x, y, time) {
    box(ctx, '#000000', x - 7, y - 14, 15, 14);
    box(ctx, [4, 3, 1], x - 6, y - 13, 13, 12);
    box(ctx, [6, 6, 5], x - 3, y - 9, 7, 8);
    for (const dx of [-6, 3]) { box(ctx, '#000000', x + dx - 1, y - 4, 6, 4); box(ctx, [5, 4, 2], x + dx, y - 3, 4, 2); }
    drawWolpertinger(ctx, x - 7, y - 29, { time, look: flip(time, 3), down: 0, shield: false });
}
