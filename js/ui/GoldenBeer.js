/**
 * The mugs in front of the band at the medal ceremony. Their beer is liquid gold: bright and
 * clear, with bubbles, a gleam that runs along the table, and rays behind it, as befits a treasure.
 */
import { rgb } from '../render/palette.js';
import { painted } from '../render/painted.js';
import { poured } from '../render/occasion.js';
import { drawSparkle } from './medals.js';

export const MUGS = [216, 240, 264, 288]; // left edge of each
const TOP = 131;    // of the beer
export const SIZE = { w: 16, h: 17 };
export const TABLE = { x: 208, y: 150, w: 108 };
const HALO = { x: MUGS[0] - 12, y: TOP - 15, w: 118, h: 34 };

const [GLINT, BRIGHT, DEEP, AMBER] = [[7, 7, 4], [7, 6, 1], [7, 5, 0], [6, 3, 0]].map(rgb); // on the children's day it is liquid raspberry

/** The colour of the beer at (i, j) in the glass: lit from the left, amber at the rim. */
export function goldAt(i, j) {
    const across = (i + ((i + j) % 2) * 0.6) / SIZE.w; // the bands are dithered into each other
    if (j >= SIZE.h - 2) return DEEP;
    if (across >= 0.12 && across < 0.24 && j > 2) return GLINT;
    if (across < 0.62) return BRIGHT;
    return across < 0.9 ? DEEP : AMBER;
}

/** A Mass, larger than those in the tent; the beer begins at (6, 8) of the picture. */
const mug = painted(30, 30, (ctx) => {
    const box = (colour, x, y, w, h) => {
        ctx.fillStyle = colour;
        ctx.fillRect(x, y, w, h);
    };
    const glass = rgb([5, 6, 6]);
    box('#000000', 21, 9, 8, 14); // the handle
    box(glass, 22, 10, 6, 12);
    box('#000000', 23, 12, 3, 8);
    box('#000000', 4, 5, 20, 24);
    box(glass, 5, 6, 18, 22);
    for (let j = 0; j < SIZE.h; j++) for (let i = 0; i < SIZE.w; i++) box(poured(goldAt(i, j)), 6 + i, 8 + j, 1, 1);
    box(rgb([3, 4, 4]), 5, 27, 18, 1);
    box('#000000', 2, 1, 22, 8); // foam, more than the glass can hold
    box('#000000', 6, 0, 13, 2);
    box('#FFFFFF', 3, 2, 20, 5);
    box('#FFFFFF', 7, 1, 11, 2);
    box(rgb([7, 7, 5]), 4, 6, 17, 2);
    box('#FFFFFF', 5, 8, 4, 3);
    box(rgb([7, 7, 5]), 5, 10, 3, 1);
});

/** The halo in two sizes, a checkerboard as the ST would do it: dense near the glass, then thin. */
const halos = [3, 5].map((reach) => painted(HALO.w, HALO.h, (ctx) => {
    ctx.fillStyle = rgb(poured([7, 5, 0]));
    for (let y = 0; y < HALO.h; y++) {
        for (let x = 0; x < HALO.w; x++) {
            const far = Math.min(...MUGS.map((left) => {
                const dx = Math.max(left - 4 - (HALO.x + x), HALO.x + x - (left + SIZE.w + 5), 0);
                return Math.hypot(dx, Math.max(TOP - 8 - (HALO.y + y), 0));
            }));
            const lit = far < reach - 2 ? (x + y) % 2 === 0 : far < reach && x % 2 === 0 && (x / 2 + y) % 2 === 0;
            if (lit) ctx.fillRect(x, y, 1, 1);
        }
    }
}));

export default class GoldenBeer {
    /** Around the mugs: a halo that swells on the beat. pulse (0..1) follows the music. */
    drawGlow(ctx, pulse = 0) {
        const wide = pulse > 0.4 ? 1 : 0;
        ctx.drawImage(halos[wide](), HALO.x, HALO.y);
    }

    /** The mugs with bubbles, the gleam and sparkles. */
    draw(ctx, time) {
        const step = Math.floor(time * 12) / 12;
        const gleam = MUGS[0] - 20 + ((step * 60) % 260); // once every four seconds
        MUGS.forEach((x, n) => {
            ctx.drawImage(mug(), x - 6, TOP - 8);
            ctx.fillStyle = rgb([7, 7, 6]);
            for (let i = 0; i < 5; i++) {
                const rise = (step * (6 + ((i + n) % 4) * 2) + i * 5.3 + n * 3.1) % (SIZE.h * 1.5); // with a pause in between
                if (rise < SIZE.h - 3) ctx.fillRect(x + 2 + i * 3, Math.round(TOP + SIZE.h - 1 - rise), 1, 1);
            }
            ctx.fillStyle = '#FFFFFF';
            for (let j = 3; j < SIZE.h; j++) {
                const from = Math.round(gleam - j * 0.5);
                const [a, b] = [Math.max(x, from), Math.min(x + SIZE.w, from + 3)];
                if (b > a) ctx.fillRect(a, TOP + j, b - a, 1);
            }
        });
        const turn = time * 1.7;
        const at = Math.floor(turn) * 3;
        if (turn % 1 < 0.5) drawSparkle(ctx, MUGS[at % MUGS.length] + [3, 12, 7][at % 7 % 3], TOP + [-4, 5, 11][at % 5 % 3], 4, (turn % 1) * 2);
    }
}
