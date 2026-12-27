/**
 * The tent in the morning, before it opens: that is when they train. The lamps are off, the light
 * comes in through the canvas, the benches are upside down on the tables, and somebody sweeps up
 * what is left of yesterday. Festzelt.js uses this instead of its evening if it is `early`.
 */
import { paintedWide } from '../../render/painted.js';
import { STAGE, view } from '../../render/view.js';
import { box, grain, piece } from '../../render/woodwork.js';
import { athleteSheet } from '../athlete/sheet.js';
import { WAITRESS_LOOK } from '../athlete/looks.js';
import { WAITRESS } from '../athlete/sideSheet.js';
import { boxOn, bunting, canvasRoof, post, stageFloor } from './scenery.js';

/** Called out by whoever is up already: the waitress, mostly. */
export const EARLY_HECKLES = [
    'WE ARE CLOSED!', 'MIND THE WET FLOOR!', 'FEET UP, PLEASE!', 'WHO LEFT THIS SHOE?', 'NO BEER BEFORE TEN.', 'IS IT YESTERDAY YET?',
    'SHH! GRANDPA SLEEPS.', 'COFFEE IS OUT, TOO.', 'NOT ON MY FLOOR!', 'WIPE YOUR BOOTS!', 'WHOSE TROUSERS?', 'I COUNT 3 FINGERS.'
];

const [WOOD, LIGHT, DARK] = [[5, 3, 1], [7, 5, 2], [3, 1, 0]];
const CELL = 48;

/** The same tent, but day: pale stripes, and no dark behind them. */
export const morningTent = (floor) => paintedWide(STAGE.height, (ctx, from, to) => {
    const paint = boxOn(ctx);
    paint([2, 2, 3], from, 24, to - from, 148);
    canvasRoof(paint, from, to, { stripes: [[6, 6, 5], [3, 4, 6]], shade: [2, 2, 3] });
    drawStacks(ctx, from, to);
    drawShaft(ctx, 44, 98, [[7, 7, 6]]);
    [97, 219, ...(from < 0 ? [-5, 321] : [])].forEach((x) => post(paint, x, 24, 174));
    bunting(paint, from, to);
    paint([1, 0, 0], 102, 98, 117, 76); // the wall behind the contestant, as in the evening
    for (let x = 102; x < 219; x += 13) {
        paint((x / 13) % 2 < 1 ? [3, 1, 0] : [4, 2, 0], x, 100, 12, 72);
        paint([2, 1, 0], x + 12, 100, 1, 72);
    }
    paint([5, 3, 1], 102, 98, 117, 2);
    drawShaft(ctx, 100, floor, [[5, 3, 0], [6, 4, 1]]);
    stageFloor(paint, floor, from, to);
});

/** At the back of the hall: tables on tables, a tower of crates, nobody. */
function drawStacks(ctx, from, to) {
    for (let x = Math.floor((from - 6) / 54) * 54 + 6, n = Math.abs(Math.floor(from / 54)); x < to; x += 54, n++) {
        const high = 3 + (n * 5) % 3;
        for (let i = 0; i < high; i++) {
            const y = 94 - i * 5;
            box(ctx, [2, 1, 1], x + (i % 2), y - 1, 34, 4);
            box(ctx, i % 2 ? [4, 3, 2] : [4, 2, 1], x + (i % 2), y, 34, 2);
        }
        if (n % 2) continue;
        for (let i = 0; i < 4; i++) { // crates of empties
            const y = 90 - i * 8;
            box(ctx, [1, 1, 2], x + 38, y, 12, 8);
            box(ctx, i % 2 ? [1, 3, 4] : [4, 2, 2], x + 39, y + 1, 10, 6);
            for (const dx of [2, 5, 8]) box(ctx, [1, 1, 2], x + 38 + dx, y + 2, 2, 2);
        }
    }
}

/** The sun has found the hole in the roof, and falls onto the stage. `tones`: what it does to every other pixel, and to its middle. */
function drawShaft(ctx, from, to, tones) {
    for (let y = from; y < to; y++) {
        const at = 116 + (y - 44) * 0.3;
        const half = 6 + (y - 44) * 0.11;
        for (let x = Math.round(at - half); x < at + half; x++) if ((x + y) % 2) box(ctx, tones[Math.abs(x - at) < half * 0.5 ? tones.length - 1 : 0], x, y, 1, 1);
    }
}

/** What dances in it. */
export function drawDust(ctx, time) {
    for (let i = 0; i < 9; i++) {
        const y = 50 + ((i * 37 + time * (2 + (i % 3))) % 112);
        const x = 116 + (y - 44) * 0.3 + Math.sin(time * 0.6 + i * 2.1) * (5 + y * 0.06);
        box(ctx, '#FFFFFF', Math.round(x), Math.round(y), 1, 1);
    }
}

/** A bench on its back, `ground` is the table it lies on. */
export function drawUpturned(ctx, x, ground, w = 30) {
    piece(ctx, `upturned ${w}`, x - 1, ground - 15, w + 2, 15, (sheet) => {
        for (const dx of [4, w - 8]) { // the legs
            box(sheet, '#000000', dx, 0, 7, 12);
            box(sheet, LIGHT, dx + 1, 1, 5, 2);
            box(sheet, WOOD, dx + 1, 3, 2, 8);
            box(sheet, DARK, dx + 4, 3, 2, 8);
            box(sheet, WOOD, dx + 1, 6, 5, 1);
        }
        box(sheet, '#000000', 0, 10, w + 2, 5);
        box(sheet, WOOD, 1, 11, w, 3);
        box(sheet, LIGHT, 1, 11, w, 1);
        grain(sheet, 2, 12, w - 2, 2, [LIGHT, DARK], 1);
    });
}

/** Where they lie: over the whole length of the tables, except where somebody sits. `row`: 'front' or 'rear'. */
export function upturnedAt(wing, row) {
    const places = row === 'front' ? [21, 52] : [4, 38];
    const w = row === 'front' ? 27 : 30;
    const wide = wing - 10;
    const count = Math.max(0, Math.floor(wide / (w + 5)));
    for (let n = 0; n < count; n++) {
        const at = Math.round((n + 0.5) * (wide / count) - w / 2);
        places.push(-6 - at - w, STAGE.width + 6 + at);
    }
    return places.map((x) => ({ x, w }));
}

const plank = paintedWide(13, (ctx, from, to) => {
    box(ctx, '#000000', from, 0, to - from, 13);
    box(ctx, WOOD, from, 1, to - from, 6);
    box(ctx, LIGHT, from, 1, to - from, 1);
    grain(ctx, from, 3, to - from, 4, [[6, 4, 1], [4, 2, 0]], 2);
    box(ctx, [2, 1, 0], from, 8, to - from, 5); // what is below it lies in the dark
    for (let x = Math.floor(from / 64) * 64 + 20; x < to; x += 64) {
        box(ctx, DARK, x, 7, 9, 6);
        box(ctx, [4, 2, 0], x + 1, 7, 6, 6);
    }
});

/** An empty bench in the first row, and what somebody has forgotten on it; nothing lies between the two of `free`. */
export function drawEmptyBench(ctx, free = null) {
    plank(ctx, 187);
    for (const x of [38, 270]) { // a hat with a feather, a single shoe
        if (free && x > free[0] && x < free[1]) continue;
        if (x < 100) {
            box(ctx, '#000000', x - 1, 182, 20, 7);
            box(ctx, '#000000', x + 3, 177, 12, 6);
            box(ctx, [0, 3, 1], x, 184, 18, 3);
            box(ctx, [0, 3, 1], x + 4, 178, 10, 6);
            box(ctx, [5, 4, 1], x + 4, 182, 10, 2);
            box(ctx, '#FFFFFF', x + 13, 172, 2, 8);
        } else {
            box(ctx, '#000000', x - 1, 181, 8, 8);
            box(ctx, '#000000', x + 4, 184, 12, 5);
            box(ctx, [4, 2, 0], x, 182, 6, 6);
            box(ctx, [4, 2, 0], x + 5, 185, 10, 3);
            box(ctx, [6, 4, 1], x, 182, 6, 1);
        }
    }
}

/** Two seconds of sweeping, two of walking on, to the end of the aisle and back. */
export function sweeperAt(time, edge = 0) {
    const from = edge + 24;
    const to = 78;
    const leg = Math.floor(time / 3.4);
    const steps = Math.max(1, Math.round((to - from) / 18));
    const lap = steps * 2;
    const place = (n) => { const k = ((n % lap) + lap) % lap; return from + ((to - from) * (k > steps ? lap - k : k)) / steps; };
    const t = time - leg * 3.4;
    const walking = t > 2.2;
    const p = walking ? (t - 2.2) / 1.2 : 0;
    const x = place(leg) + (place(leg + 1) - place(leg)) * p;
    return { x, left: place(leg + 1) < place(leg), walking, stroke: walking ? 0 : t / 0.55 };
}

/** She has the same feet as in the evening, but no mugs: a broom. */
export function drawSweeper(ctx, time, feet) {
    const { x, left, walking, stroke } = sweeperAt(time, view.left);
    const { image, data } = athleteSheet(WAITRESS_LOOK, WAITRESS);
    const { x: sx, y: sy } = data.frames[walking ? `back_${Math.floor(time * 6) % 4}` : 'back_0'].frame;
    ctx.save();
    ctx.translate(Math.round(x), 0);
    if (left) ctx.scale(-1, 1);
    ctx.drawImage(image, sx, sy, CELL, CELL, -CELL / 2, feet - CELL + 1, CELL, CELL);
    const swing = walking ? 3 : Math.round(3 + Math.sin(stroke * Math.PI * 2) * 5);
    for (let i = 0; i <= 26; i++) { // from her hands to the floor
        const px = Math.round(3 + ((swing + 5) * i) / 26);
        box(ctx, '#000000', px - 1, feet - 27 + i, 4, 1);
        box(ctx, [6, 4, 1], px, feet - 27 + i, 2, 1);
    }
    box(ctx, '#000000', swing + 3, feet - 4, 12, 5);
    for (let i = 0; i < 10; i++) box(ctx, i % 2 ? [7, 5, 1] : [5, 3, 0], swing + 4 + i, feet - 3, 1, 3 + (i % 2));
    box(ctx, [6, 0, 1], swing + 4, feet - 4, 10, 1);
    if (!walking && stroke % 1 > 0.25 && stroke % 1 < 0.8) {
        for (let i = 0; i < 3; i++) box(ctx, [6, 6, 5], swing + 16 + i * 3, feet - 1 - ((i * 5 + Math.floor(stroke * 12)) % 5), 2, 1);
    }
    ctx.restore();
}
