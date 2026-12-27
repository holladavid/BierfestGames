/**
 * The long table in front of the opening ceremony: a real Biertischgarnitur that runs the way the
 * floorboards of the painting do, with a bench behind it, steel legs, feet and a shadow below.
 * One stands in every bay of the hall (bays.js); all coordinates are those of the painted one.
 */
import { rgb } from '../../render/palette.js';
import { litPainted } from '../../render/light.js';
import { coloursOf, stamp } from './pixelMaps.js';
import { LEGS } from './schunkelSprites.js';

const TABLE = { from: -6, to: 95, y: 175, slope: -0.26, deep: 6, high: 15 };
const SHEET = { x: -8, y: 134, w: 106, h: 64 };

/** The front edge of the table top at x: further right is further back. */
export const edgeAt = (x) => Math.round(TABLE.y + TABLE.slope * x);
/** Where the floor is below that edge. */
export const floorAt = (x) => edgeAt(x) + TABLE.high;
/** The far edge, for whoever sits behind it with the left side of the body at x. */
export const seatAt = (x) => edgeAt(x + 5) - TABLE.deep;

const [SHADOW, STEEL, DARK_STEEL] = [rgb([0, 0, 0]), rgb([1, 4, 2]), rgb([0, 2, 1])];
const [PALE, WOOD, DEEP, EDGE, RIM] = [[7, 5, 2], [6, 3, 1], [5, 2, 0], [3, 1, 0], [2, 1, 0]].map(rgb);

const dot = (ctx, colour, x, y, w = 1, h = 1) => {
    ctx.fillStyle = colour;
    ctx.fillRect(x, y, w, h);
};
/** Painted once, and copied into every bay. */
const sheet = (paint) => {
    const picture = litPainted(SHEET.w, SHEET.h, (ctx) => { ctx.translate(-SHEET.x, -SHEET.y); paint(ctx); });
    return (ctx, shift = 0) => {
        if (typeof document === 'undefined') paint(ctx); // a test without a page
        else ctx.drawImage(picture(), SHEET.x + shift, SHEET.y);
    };
};

/** What is dark below the table, and the legs of the bench on the other side. */
export const drawBelow = sheet((ctx) => {
    for (let x = TABLE.from; x < TABLE.to + 3; x++) {
        const y = edgeAt(x);
        dot(ctx, SHADOW, x, y - 1, 1, 10);
        for (let row = 9; row < TABLE.high + 2; row++) if ((x + y + row) % 2 || row < 11) dot(ctx, SHADOW, x, y + row);
    }
    for (const x of [15, 46, 61]) {
        dot(ctx, DARK_STEEL, x, edgeAt(x) + 3, 1, 5);
        dot(ctx, DARK_STEEL, x + 4, edgeAt(x + 4) + 3, 1, 5);
        dot(ctx, DARK_STEEL, x - 1, edgeAt(x) + 7, 7, 1);
    }
});

/** The legs and the top: it hides everybody behind it from the belt down. */
export const drawTop = sheet((ctx) => {
    for (const x of [1, 77]) { // folding legs: two tubes and a bar
        const y = edgeAt(x);
        dot(ctx, SHADOW, x - 5, y + 2, 3, 9);
        dot(ctx, DARK_STEEL, x - 4, y + 2, 1, 8);
        dot(ctx, SHADOW, x - 1, y + 2, 4, TABLE.high);
        dot(ctx, STEEL, x, y + 2, 2, TABLE.high - 1);
        dot(ctx, DARK_STEEL, x + 1, y + 2, 1, TABLE.high - 1);
        dot(ctx, DARK_STEEL, x - 3, y + 7, 3, 1);
    }
    for (let x = TABLE.from; x < TABLE.to; x++) {
        const y = edgeAt(x);
        const near = Math.min(x - TABLE.from, TABLE.to - 1 - x);
        dot(ctx, SHADOW, x, y - TABLE.deep - 1, 1, TABLE.deep + 5);
        if (near < 1) continue;
        for (let row = 0; row < TABLE.deep; row++) {
            const seam = row === 3;
            dot(ctx, seam ? DEEP : (x * 3 + row * 5) % 7 < 2 ? DEEP : WOOD, x, y - TABLE.deep + row);
        }
        dot(ctx, PALE, x, y - 1);
        dot(ctx, EDGE, x, y, 1, 2);
        dot(ctx, RIM, x, y + 2);
    }
});

const lifted = new Map(); // legs with one foot off the ground
function tapping(rows, side) {
    const key = side < 0 ? 'left' : 'right';
    if (!lifted.has(rows)) lifted.set(rows, {});
    return lifted.get(rows)[key] ??= rows.map((row, j) => {
        const up = j < 4 ? row : rows[j + 1] ?? '.'.repeat(row.length);
        const half = row.length / 2;
        return side < 0 ? up.slice(0, half) + row.slice(half) : row.slice(0, half) + up.slice(half);
    });
}

/**
 * The legs of somebody at the table. foot: 0 both on the ground, -1 or 1 one of them
 * keeps time.
 */
export function drawLegs(ctx, look, x, floor, foot = 0) {
    const rows = LEGS[look.body];
    stamp(ctx, foot ? tapping(rows, foot) : rows, x, floor - rows.length, coloursOf(look));
}
