import { painted } from '../../render/painted.js';
import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { box, grainAt } from '../../render/woodwork.js';
import { poured } from '../../render/occasion.js';
import { MATS, MUG } from './Table.js';
import { EDGE, MIDDLE, TOP, disc, halfAt, project } from './perspective.js';
import { drawCap } from './things.js';

// The table of the regulars, seen from its end: planks that run towards us, what has been carved into
// them, the beer mats, and below the edge the Mass. Nothing here ever moves, so it is painted once.

const THICK = 7;                    // of the board, seen from the front
const PLANKS = 6;
const WOOD = [[6, 4, 1], [5, 3, 1], [6, 4, 1], [5, 3, 0], [6, 4, 2], [5, 3, 1]];

/** A line that runs along the table at `x` metres. */
function seam(ctx, x, colour) {
    for (let y = TOP; y <= EDGE; y++) box(ctx, colour, Math.round(MIDDLE + (x / 0.5) * halfAt(y)), y, 1, 1);
}

/** The ring that a wet Mass leaves. */
function ring(ctx, x, z, r) {
    const rows = [];
    disc(x, z, r, (y, from, wide) => rows.push([y, from, wide]));
    rows.forEach(([y, from, wide], i) => {
        const inner = i && i < rows.length - 1 ? 2 : wide >> 1;
        box(ctx, [4, 2, 0], from, y, inner, 1);
        box(ctx, [4, 2, 0], from + wide - inner, y, inner, 1);
    });
}

function mat(ctx, { x, z, r, points }) {
    disc(x, z, r + 0.008, (y, from, wide) => box(ctx, '#000000', from, y + 1, wide, 1));
    disc(x, z, r, (y, from, wide) => box(ctx, points === 8 ? [6, 0, 1] : points === 5 ? [1, 3, 6] : [2, 5, 1], from, y, wide, 1));
    disc(x, z, r * 0.8, (y, from, wide) => box(ctx, [7, 7, 5], from, y, wide, 1));
    const at = project(x, z);
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000000';
    drawText(ctx, `${points}`, Math.round(at.x) + 1, Math.round(at.y) + 4);
    ctx.textAlign = 'left';
}

const bare = painted(320, 200, (ctx) => {
    for (let y = TOP; y <= EDGE; y++) {
        const half = halfAt(y);
        const [left, right] = [Math.round(MIDDLE - half), Math.round(MIDDLE + half)];
        box(ctx, '#000000', left - 1, y, right - left + 3, 1);
        for (let i = 0; i < PLANKS; i++) {
            const from = Math.round(left + ((right - left) * i) / PLANKS);
            const to = Math.round(left + ((right - left) * (i + 1)) / PLANKS);
            box(ctx, WOOD[i], from, y, to - from, 1);
            for (let x = from + 1; x < to; x++) { // the grain gets longer towards us, too
                const g = grainAt(Math.round(((x - MIDDLE) / half) * 60) + i * 9, Math.floor((y - TOP) ** 1.15 / 9));
                if (g > 0.94) box(ctx, [7, 5, 2], x, y, 1, 1);
                else if (g < 0.06) box(ctx, [4, 2, 0], x, y, 1, 1);
            }
        }
        box(ctx, [7, 6, 3], left, y, 1, 1);
        box(ctx, [4, 2, 0], right, y, 1, 1);
    }
    for (let i = 1; i < PLANKS; i++) seam(ctx, i / PLANKS - 0.5, [3, 1, 0]);
    box(ctx, '#000000', MIDDLE - halfAt(TOP), TOP - 1, halfAt(TOP) * 2 + 1, 1);
    ring(ctx, -0.1, 0.3, 0.07);
    ring(ctx, 0.36, 0.93, 0.075);
    ring(ctx, -0.02, 1.2, 0.06);
    // somebody has had a knife, and somebody else an opinion
    ctx.fillStyle = rgb([4, 2, 0]);
    ctx.font = '6px monospace';
    drawText(ctx, 'H+K', Math.round(project(-0.44, 0.98).x), Math.round(project(-0.44, 0.94).y));
    drawText(ctx, 'NO!', Math.round(project(0.13, 1.37).x), Math.round(project(0.13, 1.42).y));
    // where they flick: a line that has been drawn with a wet finger and never dried
    const line = project(0, 0.12);
    for (let x = -42; x <= 42; x += 3) box(ctx, [7, 6, 3], MIDDLE + x, Math.round(line.y), 2, 1);
    // the edge that all of it falls over
    const [left, wide] = [MIDDLE - 100, 201];
    box(ctx, '#000000', left - 2, EDGE + 1, wide + 4, THICK + 2);
    box(ctx, [6, 4, 1], left - 1, EDGE + 1, wide + 2, 1);
    box(ctx, [5, 3, 0], left - 1, EDGE + 2, wide + 2, THICK - 2);
    box(ctx, [3, 1, 0], left - 1, EDGE + THICK, wide + 2, 1);
    for (let i = 1; i < PLANKS; i++) box(ctx, [3, 1, 0], left + Math.round((wide * i) / PLANKS), EDGE + 1, 1, THICK - 1);
    for (const x of [left + 6, left + wide - 18]) { // legs
        box(ctx, '#000000', x - 1, EDGE + THICK + 2, 14, 26);
        box(ctx, [4, 2, 0], x, EDGE + THICK + 2, 12, 26);
        box(ctx, [5, 3, 1], x, EDGE + THICK + 2, 3, 26);
    }
});

const wood = painted(320, 200, (ctx) => {
    ctx.drawImage(bare(), 0, 0);
    MATS.forEach((each) => mat(ctx, each));
});

export const drawWood = (ctx) => ctx.drawImage(wood(), 0, 0);

/** One of the mats, `dx` and `dz` metres from its place; where it has been there is only wood. */
export function drawPulledMat(ctx, i, dx, dz) {
    const { x, z, r } = MATS[i];
    disc(x, z, r + 0.012, (y, from, wide) => ctx.drawImage(bare(), from - 1, y, wide + 2, 2, from - 1, y, wide + 2, 2));
    mat(ctx, { ...MATS[i], x: x + dx, z: z + dz });
}

export const MASS = { x: Math.round(project(MUG.x, 1.5).x), top: EDGE + 6, w: 31, h: 34 };

/** The Mass that waits below the edge. `colours` of the caps that are in it already; `splash`: s since the last one, or null. */
export function drawMass(ctx, colours, splash = null) {
    const { x, top, w, h } = MASS;
    const left = x - (w >> 1);
    box(ctx, '#000000', left + w, top + 7, 9, 19); // the handle
    box(ctx, [5, 6, 6], left + w, top + 8, 7, 17);
    box(ctx, '#000000', left + w, top + 12, 4, 9);
    box(ctx, '#000000', left - 1, top - 1, w + 2, h);
    box(ctx, poured([7, 5, 0]), left, top + 3, w, h);
    box(ctx, poured([7, 7, 3]), left + 3, top + 6, 2, h);
    box(ctx, poured([6, 3, 0]), left + w - 6, top + 5, 6, h);
    for (const dx of [9, 18]) box(ctx, poured([7, 6, 1]), left + dx, top + 7, 5, h); // the dimples
    // on the bottom nobody would see them: they float
    colours.slice(-6).forEach((each, i) => drawCap(ctx, left + 9 + (i % 2) * 13, top + 11 + Math.floor(i / 2) * 8, 0.7, each, i));
    for (let dy = -3; dy <= 3; dy++) { // the foam, from above
        const half = Math.round((w / 2) * Math.sqrt(1 - (dy / 4) ** 2));
        box(ctx, '#000000', x - half - 1, top + dy, half * 2 + 3, 1);
        box(ctx, dy < 0 ? [6, 6, 5] : '#FFFFFF', x - half, top + dy, half * 2 + 1, 1);
    }
    box(ctx, [6, 7, 7], x - 8, top - 1, 5, 1);
    if (splash === null || splash > 0.6) return;
    for (let i = 0; i < 9; i++) {
        const out = (i - 4) * 5;
        const up = Math.sin(Math.min(1, splash / 0.5) * Math.PI) * (14 - Math.abs(i - 4) * 2);
        box(ctx, i % 2 ? '#FFFFFF' : poured([7, 6, 1]), Math.round(x + out * (0.5 + splash)), Math.round(top - up), i % 3 ? 2 : 3, 2);
    }
}
