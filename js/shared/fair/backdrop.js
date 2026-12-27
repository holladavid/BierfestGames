import { STEPS } from '../../render/light.js';
import { rgb } from '../../render/palette.js';
import { plate } from '../../render/plate.js';
import { view } from '../../render/view.js';
import { box, grainAt } from '../../render/woodwork.js';
import { MAX_WING, STAGE } from '../../render/view.js';

// Everything behind the fair: the sky from midnight to sunrise, the Alps, which only show what they have when the
// sun comes, and the village itself. The further away the slower it goes by.

const TOP = 24;                 // below the beam
export const HORIZON = 128;     // where the meadow begins
const WIDE = STAGE.width + 2 * MAX_WING;
export const SLOW = { alps: 0.04, village: 0.13 };

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Dithered: is this pixel already the next colour, if `rest` (0..1) of the way is done? */
export const dithered = (x, y, rest) => rest * 16 > BAYER[(((y % 4) + 4) % 4) * 4 + (((x % 4) + 4) % 4)] + 0.5;
const mod = (a, b) => ((a % b) + b) % b;

// --- The sky --------------------------------------------------------------------------------------------

/** From top to bottom, at midnight and later: [when, tones]. */
const SKY = [
    [0, [[0, 0, 1], [0, 0, 2], [0, 0, 3], [1, 0, 3], [1, 1, 4], [2, 1, 4]]],
    [0.4, [[0, 0, 2], [0, 0, 3], [0, 1, 4], [1, 1, 4], [2, 1, 5], [4, 2, 5]]],
    [0.7, [[0, 1, 4], [1, 1, 5], [2, 2, 5], [4, 2, 5], [6, 3, 4], [7, 4, 3]]],
    [1, [[2, 3, 6], [3, 4, 7], [4, 5, 7], [6, 5, 6], [7, 5, 4], [7, 7, 4]]]
];
const CLOUDS = [ // upper side, belly
    [0, [[1, 1, 3], [0, 0, 2]]], [0.4, [[2, 1, 4], [1, 1, 3]]], [0.7, [[5, 2, 4], [7, 4, 4]]], [1, [[7, 6, 6], [7, 5, 3]]]
];

function toneAt(stops, step, index) {
    const at = step / STEPS;
    const next = Math.max(1, stops.findIndex(([when]) => when >= at - 1e-9));
    const [[from, a], [to, b]] = [stops[next - 1], stops[next]];
    const p = (at - from) / (to - from);
    return rgb(a[index].map((c, i) => Math.round(c + (b[index][i] - c) * p)));
}
/** 'sky3' and 'cloud1' instead of colours. */
const mixSky = (name, step) => (name.startsWith('sky') ? toneAt(SKY, step, Number(name.slice(3))) : toneAt(CLOUDS, step, Number(name.slice(5))));

const sky = plate(WIDE, HORIZON - TOP, (ctx) => {
    const h = HORIZON - TOP;
    for (let y = 0; y < h; y++) {
        const at = (y / (h - 1)) ** 0.9 * 5;
        const tone = Math.min(4, Math.floor(at));
        box(ctx, `sky${tone}`, 0, y, WIDE, 1);
        for (let x = 0; x < WIDE; x++) if (dithered(x, y, at - tone)) box(ctx, `sky${tone + 1}`, x, y, 1, 1);
    }
}, mixSky);

/** Heaps with a flat bottom, long and low; the wind up there is asleep as well. */
const cloud = (seed, w, h) => plate(w, h, (ctx) => {
    const heaps = Array.from({ length: Math.round(w / 9) }, (_, i) => ({ x: w * (0.08 + 0.84 * grainAt(seed, i)), r: h * (0.35 + 0.6 * grainAt(i, seed)) }));
    for (let x = 0; x < w; x++) {
        const ends = Math.min(1, Math.min(x, w - 1 - x) / (w * 0.22));
        const high = Math.max(0, ...heaps.map((heap) => Math.sqrt(Math.max(0, heap.r ** 2 - ((x - heap.x) * 0.42) ** 2)))) * ends;
        for (let y = Math.round(h - 1 - high); y < h; y++) {
            const lies = (y - (h - 1 - high)) / Math.max(1, high);
            if (!dithered(x, y, ends * 2.2 - (y > h - 3 ? 0.4 : 0))) continue;
            box(ctx, dithered(x, y, (lies - 0.35) * 2.4) ? 'cloud1' : 'cloud0', x, y, 1, 1);
        }
    }
}, mixSky);
const CLOUDY = [[cloud(3, 130, 13), 40, 58], [cloud(8, 74, 8), 236, 44], [cloud(5, 176, 15), 420, 70], [cloud(11, 60, 7), 610, 36], [cloud(14, 104, 9), 130, 84]];

/** `step`: 0 (midnight) to STEPS (sunrise); `p` the same, without steps. */
export function drawSky(ctx, { step, p, time }) {
    p = Math.min(1, p);
    ctx.drawImage(sky(step), -MAX_WING, TOP);
    const left = 70 * Math.max(0, 1 - p * 1.25); // stars, and they go out one after the other
    for (let i = 0; i < left; i++) {
        const [x, y] = [Math.floor(grainAt(i, 3) * WIDE) - MAX_WING, TOP + 2 + Math.floor(grainAt(i, 7) ** 1.4 * 80)];
        const twinkles = (Math.floor(time * 3) + i * 7) % 23 === 0;
        box(ctx, i % 6 === 0 ? (twinkles ? [4, 4, 6] : [7, 7, 6]) : twinkles ? [7, 7, 7] : [3, 3, 5], x, y, 1, 1);
        if (i % 17 === 0 && !twinkles) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) box(ctx, [3, 3, 5], x + dx, y + dy, 1, 1);
    }
    drawMoon(ctx, Math.round(view.left * 0.4 + 62), Math.round(48 + p * p * 74), p);
    if (p > 0.72) drawSun(ctx, Math.round(196 + view.wing * 0.3), Math.round(HORIZON + 4 - ((p - 0.72) / 0.28) * 62), p);
    for (const [picture, at, y] of CLOUDY) {
        const canvas = picture(step);
        ctx.drawImage(canvas, Math.floor(mod(at - time * 0.8, WIDE + 160)) - MAX_WING - 160, y);
    }
}

function disc(ctx, colour, x, y, r) {
    for (let dy = -r; dy <= r; dy++) {
        const half = Math.floor(Math.sqrt((r + 0.4) ** 2 - dy * dy));
        box(ctx, colour, x - half, y + dy, half * 2 + 1, 1);
    }
}

/** A day or two past full, with a nightcap on: it has been up all night. */
function drawMoon(ctx, x, y, p) {
    if (y > HORIZON) return;
    const pale = p > 0.6;
    disc(ctx, pale ? [5, 5, 6] : [7, 7, 5], x, y, 10);
    for (const [dx, dy, r] of [[-4, -3, 2], [3, 3, 3], [4, -5, 1], [-3, 5, 1]]) disc(ctx, pale ? [4, 4, 6] : [6, 6, 4], x + dx, y + dy, r);
    if (!pale) for (let i = 0; i < 44; i++) { // a ring in the haze
        const a = (i / 44) * Math.PI * 2;
        if (i % 2) box(ctx, [2, 2, 5], Math.round(x + Math.cos(a) * 15), Math.round(y + Math.sin(a) * 15), 1, 1);
    }
}

function drawSun(ctx, x, y, p) {
    for (const [r, colour] of [[26, [7, 5, 3]], [20, [7, 6, 3]]]) for (let dy = -r; dy <= r; dy++) {
        if (y + dy >= HORIZON) break;
        const half = Math.floor(Math.sqrt(r * r - dy * dy));
        for (let dx = -half; dx <= half; dx++) if (dithered(x + dx, y + dy, 0.3)) box(ctx, colour, x + dx, y + dy, 1, 1);
    }
    disc(ctx, p > 0.9 ? [7, 7, 4] : [7, 5, 1], x, y, 12);
    disc(ctx, p > 0.9 ? [7, 7, 6] : [7, 6, 2], x, y, 9);
}

// --- The Alps ----------------------------------------------------------------------------------------------

const ALPS = { h: 62, wide: 900 };
const tooth = (x, wide, high) => (1 - Math.abs(mod(x, wide) / wide - 0.5) * 2) * high;
/** The ridge in column x, from the top of the plate: peaks of three sizes. */
const ridge = (x) => Math.round(ALPS.h - 12 - tooth(x + 20, 190, 27) - tooth(x + 11, 83, 17) - tooth(x + 3, 31, 6) - grainAt(x >> 1, 5) * 2);
/** Where a face ends and the next one begins: the peaks, and the valleys between them. */
const EDGES = [];
for (let x = 3, up = true; x < ALPS.wide + 60; x++) {
    const [now, next] = [ridge(x), Math.min(...[6, 9, 12].map((d) => ridge(x + d)))];
    if (up ? next > now + 1 : Math.max(ridge(x + 6), ridge(x + 9)) < now - 1) {
        if (up) EDGES.push({ x, y: now });
        up = !up;
    }
}
/** Is it the side of its mountain that looks to the sun? The edge between the two runs down in a zigzag. */
function facesSun(x, y) {
    const peak = EDGES.reduce((best, edge) => (Math.abs(edge.x - x) < Math.abs(best.x - x) ? edge : best), EDGES[0]);
    const deep = y - peak.y;
    return x > peak.x + Math.round(Math.sin(deep * 0.34 + peak.x) * 3 - deep * 0.22) + (grainAt(peak.x, y >> 2) > 0.5 ? 2 : 0);
}
const SNOW = [[0, [[2, 2, 4], [1, 1, 3], [1, 1, 3], [1, 0, 2]]], [0.4, [[3, 3, 5], [2, 2, 4], [2, 1, 4], [1, 1, 3]]], [0.7, [[7, 4, 4], [5, 3, 4], [4, 2, 4], [3, 1, 4]]], [1, [[7, 6, 5], [6, 4, 5], [5, 4, 5], [4, 3, 5]]]];
/** Snow in the light and in the shade, rock in the light and in the shade: first of all it is the peaks that glow. */
const alps = plate(ALPS.wide, ALPS.h, (ctx) => {
    for (let x = 0; x < ALPS.wide; x++) {
        const top = ridge(x);
        for (let y = top; y < ALPS.h; y++) {
            const deep = y - top;
            const snow = deep < 9 + grainAt(x >> 2, 3) * 9 - Math.max(0, top - 18) * 0.35 && dithered(x, y, 1.25 - deep / 16);
            box(ctx, `${snow ? 0 : 2}${facesSun(x, y) ? '' : '+'}`, x, y, 1, 1);
        }
    }
    for (let i = 0; i < 150; i++) { // gullies
        const x = Math.floor(grainAt(i, 31) * ALPS.wide);
        const from = ridge(x) + 6 + Math.floor(grainAt(i, 5) * 10);
        for (let k = 0; k < 9; k++) if (from + k < ALPS.h) box(ctx, i % 3 ? '2+' : '0+', x + (i % 2 ? k >> 1 : -(k >> 1)), from + k, 1, 1);
    }
}, (name, step) => toneAt(SNOW, step, Number(name[0]) + (name[1] ? 1 : 0)));

// --- The village ---------------------------------------------------------------------------------------------

const VILLAGE = { h: 54, wide: 1420 };
const hillAt = (x) => Math.round(26 + Math.sin(x * 0.021) * 8 + Math.sin(x * 0.053 + 1) * 4);

function fir(ctx, x, y, h) {
    for (let i = 0; i < h; i++) {
        const half = Math.floor((i % 5) * 0.8 + i * 0.22);
        box(ctx, i % 5 > 2 ? [0, 2, 1] : [0, 3, 1], x - half, y - h + i, half * 2 + 1, 1);
    }
    box(ctx, [2, 1, 0], x, y, 1, 2);
}

/** A farm: white below, brown above, geraniums between, and somebody is still up. */
function farm(ctx, x, y, w, awake) {
    const h = 11;
    box(ctx, [6, 6, 6], x, y - h, w, h);
    box(ctx, [4, 2, 0], x, y - h, w, 5);
    for (let i = 0; i < 8; i++) box(ctx, i < 7 ? [5, 2, 1] : [3, 1, 0], x - 3 + (7 - i), y - h - 8 + i, w + 6 - (7 - i) * 2, 1);
    box(ctx, [3, 1, 0], x + w - 7, y - h - 10, 3, 5);
    for (let i = x + 2; i < x + w - 2; i += 5) {
        const lit = awake && grainAt(i, 13) > 0.45;
        if (lit) ctx.lamp(() => box(ctx, [7, 6, 2], i, y - 4, 2, 3));
        else box(ctx, [2, 2, 3], i, y - 4, 2, 3);
        box(ctx, [6, 0, 1], i, y - 6, 3, 1);
        if (awake && grainAt(i, 17) > 0.7) ctx.lamp(() => box(ctx, [7, 5, 1], i, y - 9, 2, 2));
    }
}

/** The onion of the village church, and a clock that has said a quarter to for years. */
function church(ctx, x, y) {
    box(ctx, [6, 6, 6], x - 5, y - 30, 11, 30);
    box(ctx, [5, 5, 5], x + 3, y - 30, 3, 30);
    [[1, 1], [1, 1], [3, 2], [5, 3], [6, 4], [6, 4], [5, 4], [3, 3], [4, 3], [6, 3]].forEach(([half], i) => {
        box(ctx, [1, 4, 3], x - half, y - 40 + i, half * 2 + 1, 1);
        box(ctx, [2, 5, 4], x - half + 1, y - 40 + i, Math.max(1, half - 1), 1);
    });
    box(ctx, [7, 6, 1], x, y - 46, 1, 6);
    box(ctx, [7, 6, 1], x - 1, y - 44, 3, 1);
    ctx.lamp(() => box(ctx, [7, 6, 3], x - 2, y - 27, 5, 5));
    box(ctx, '#000000', x, y - 27, 1, 3);
    box(ctx, '#000000', x - 2, y - 25, 3, 1);
    box(ctx, [6, 6, 6], x + 6, y - 13, 24, 13);
    for (let i = 0; i < 7; i++) box(ctx, [5, 2, 1], x + 5 + i, y - 20 + i, 26 - i, 1);
    for (const dx of [10, 17, 24]) ctx.lamp(() => box(ctx, [7, 5, 1], x + dx, y - 9, 2, 5));
}

const village = plate(VILLAGE.wide, VILLAGE.h, (ctx) => {
    for (let x = 0; x < VILLAGE.wide; x++) {
        const top = hillAt(x);
        box(ctx, [2, 4, 1], x, top, 1, VILLAGE.h - top);
        for (let y = top; y < VILLAGE.h; y++) if (dithered(x, y, 0.75 - (y - top) / 22)) box(ctx, [3, 5, 2], x, y, 1, 1);
        if (mod(x, 260) > 170 && x % 5 === 0) for (let k = 0; k < 12; k++) if (k % 3 === 0) box(ctx, [4, 5, 1], x + k, top + 6 + k, 1, 1); // rows of hops
    }
    for (let i = 0; i < 150; i++) {
        const x = Math.floor(grainAt(i, 41) * VILLAGE.wide);
        if (mod(x, 330) > 120) continue; // woods, and between them fields
        fir(ctx, x, hillAt(x) + 3 + Math.floor(grainAt(i, 43) * 9), 9 + Math.floor(grainAt(i, 47) * 8));
    }
    for (const [x, w, awake] of [[168, 26, 1], [200, 20, 0], [232, 30, 1], [520, 24, 1], [556, 30, 0], [612, 22, 1], [860, 28, 1], [900, 22, 1], [1180, 30, 0], [1222, 24, 1], [1330, 26, 1]]) farm(ctx, x, hillAt(x + (w >> 1)) + 11, w, awake);
    church(ctx, 274, hillAt(274) + 13);
    church(ctx, 1282, hillAt(1282) + 13);
    // a ruin on a rock: whoever lived there has not paid
    const [cx, cy] = [716, hillAt(716)];
    for (let i = 0; i < 12; i++) box(ctx, [3, 3, 3], cx - 10 - i, cy - 2 + i, 34 + i * 2, 1);
    box(ctx, [5, 5, 5], cx - 6, cy - 14, 8, 13);
    box(ctx, [4, 4, 4], cx + 2, cy - 8, 14, 7);
    box(ctx, [5, 5, 5], cx + 14, cy - 20, 6, 19);
    for (const [dx, dy] of [[-6, -16], [-2, -16], [14, -22], [18, -22]]) box(ctx, [5, 5, 5], cx + dx, cy + dy, 2, 2);
    ctx.lamp(() => box(ctx, [7, 6, 2], cx + 16, cy - 15, 2, 3)); // so who is that?
});

/** Alps and village for a camera at `cam`. */
export function drawFar(ctx, { step, cam, time }) {
    ctx.drawImage(alps(step), -MAX_WING - Math.floor(cam * SLOW.alps), HORIZON - ALPS.h - 12);
    const x = -MAX_WING - Math.floor(cam * SLOW.village);
    ctx.drawImage(village(`far${step}`), x, HORIZON - VILLAGE.h + 6);
    for (const [at, seed] of [[182, 1], [540, 4], [874, 7], [1236, 2]]) { // wood fires
        const [cx, cy] = [x + at + 14, HORIZON - VILLAGE.h + 6 + hillAt(at + 13) - 11];
        if (cx < view.left - 20 || cx > view.right + 20) continue;
        for (let i = 0; i < 7; i++) {
            const age = (Math.floor(time * 8) / 8 * 0.16 + i / 7 + seed * 0.3) % 1;
            const [sx, sy] = [Math.round(cx + age * 13 + Math.sin(age * 9 + seed) * 2), Math.round(cy - age * 24)];
            for (let dy = 0; dy < 1 + age * 3; dy++) for (let dx = 0; dx < 2 + age * 4; dx++) if (dithered(sx + dx, sy + dy, 0.75 - age * 0.7)) box(ctx, step > 5 ? [7, 6, 6] : [3, 3, 5], sx + dx, sy + dy, 1, 1);
        }
    }
}
