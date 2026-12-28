import { plate } from '../../render/plate.js';
import { view } from '../../render/view.js';
import { box, grain, grainAt } from '../../render/woodwork.js';
import { dithered } from '../../shared/fair/backdrop.js';
import { GROUND } from './stalls.js';

// The way itself: trodden earth, straw, bottle caps, and what the evening has left on it.

const TILE = 720;
const TOP = 148;                // where the meadow of the rides ends
const mod = (a, b) => ((a % b) + b) % b;

const earth = plate(TILE, 200 - TOP, (ctx) => {
    ctx.translate(0, -TOP);
    for (let x = 0; x < TILE; x++) { // it frays into the grass; all of it goes round in a circle, so that nobody sees a seam
        const a = (x / TILE) * Math.PI * 2;
        const top = Math.min(GROUND, Math.round(GROUND - 1 + Math.sin(a * 9) * 1.4 + Math.sin(a * 23) * 1)); // the meadow behind it ends there
        for (let y = top; y < 200; y++) {
            const worn = Math.sin(a * 5 + y * 0.11) * 0.2 + (y > 168 && y < 184 ? 0.55 : 0.2);
            box(ctx, dithered(x, y, worn) ? [6, 5, 3] : [5, 4, 2], x, y, 1, 1);
        }
        box(ctx, [3, 3, 1], x, top, 1, 1);
        if (x % 3 === 0) box(ctx, [2, 4, 1], x, top - 1 - Math.floor(grainAt(x, 3) * 3), 1, 3);
    }
    for (const y of [165, 186]) for (let x = 0; x < TILE; x++) if (grainAt(x >> 2, y) > 0.35) box(ctx, [4, 3, 1], x, y + Math.round(Math.sin((x / TILE) * Math.PI * 14) * 1.5), 1, 1); // the tractor was here
    for (let i = 0; i < 240; i++) {
        const [x, y] = [Math.floor(grainAt(i, 11) * (TILE - 6)), GROUND + 3 + Math.floor(grainAt(i, 13) * 40)];
        const what = i % 12;
        if (what < 5) box(ctx, [4, 3, 1], x, y, 2 + (i % 3), 1);
        else if (what < 9) box(ctx, [7, 6, 2], x, y, 4, 1);                                 // straw
        else if (what === 9) { box(ctx, [3, 3, 3], x, y, 3, 2); box(ctx, [6, 6, 6], x, y, 2, 1); } // a stone
        else if (what === 10) { box(ctx, [[6, 0, 1], [1, 3, 6], [7, 6, 1]][i % 3], x, y, 3, 2); box(ctx, '#FFFFFF', x + 1, y, 1, 1); } // a cap
        else for (let k = 0; k < 4; k++) box(ctx, [[7, 2, 4], [2, 5, 7], [7, 6, 1]][k % 3], x + k * 3 - 4, y + ((k * 7) % 4), 1, 1); // confetti
    }
});

export function drawWay(ctx, cam, light) {
    const tile = earth(light);
    const from = -Math.floor(cam);
    for (let x = view.left - mod(view.left - from, TILE); x < view.right; x += TILE) ctx.drawImage(tile, x, TOP);
}

/** The board that keeps the people off the way: on it is written how far it still is. */
const barrier = plate(540, 14, (ctx) => {
    box(ctx, '#000000', 0, 0, 540, 14);
    box(ctx, [2, 2, 2], 0, 1, 540, 13);
    box(ctx, [6, 4, 2], 0, 1, 540, 1); box(ctx, [4, 2, 1], 0, 2, 540, 1);
    grain(ctx, 0, 4, 540, 10, [[2, 2, 3], [1, 1, 1]], 3);
});
export const BARRIER = 186;
export const drawBarrier = (ctx) => ctx.drawImage(barrier(), -110, BARRIER);
