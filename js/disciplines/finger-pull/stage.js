import { grain, box, piece } from '../../render/woodwork.js';
import { drawText } from '../../render/PixelFont.js';

// What stands on the stage for Finger Pull, and where. The table is as heavy as the innkeeper's
// grandfather could make it, and the two red lines are as old as the first quarrel about them.

export const FLOOR = 172;
export const SEATS = [104, 216];        // the middle of each stool
export const SEAT = 15;                 // px from the floor to its top
export const TABLE = { from: 124, to: 196, top: 136, thick: 6 };
export const STRAP = 131;               // the height at which they pull
export const PHASES = 12;               // drawn pictures a second

/** Seconds as the sprites of the time saw them. */
export const drawn = (seconds) => Math.floor(seconds * PHASES + 1e-6) / PHASES;
export const part = (t, from, to) => Math.max(0, Math.min(1, (t - from) / (to - from)));
export const ease = (p) => p * p * (3 - 2 * p);
export const settle = (p) => 1 - (1 - p) ** 2;

/** `tipped`: px that it stands on its outer legs only, away from the table for `side` 0. */
export function drawStool(ctx, x, side = 0, tipped = 0) {
    const y = FLOOR - SEAT;
    const out = side ? 1 : -1;
    for (const dx of [-9, 7]) {
        const up = Math.sign(dx) === out ? 0 : tipped;
        box(ctx, '#000000', x + dx - 1, y + 3 - up, 5, SEAT - 2);
        box(ctx, [4, 2, 0], x + dx, y + 3 - up, 3, SEAT - 3);
    }
    for (let i = -13; i <= 13; i++) { // the seat, as a line that can slope
        const up = Math.round((tipped * (out > 0 ? 13 - i : 13 + i)) / 26);
        box(ctx, '#000000', x + i, y - 1 - up, 1, 6);
        if (Math.abs(i) < 13) {
            box(ctx, [6, 4, 1], x + i, y - up, 1, 1);
            box(ctx, [5, 3, 1], x + i, y + 1 - up, 1, 3);
        }
    }
}

/** What hangs under the table is a house rule that somebody has made necessary. */
export function drawTable(ctx) {
    const { from, to, top, thick } = TABLE;
    const wide = to - from;
    piece(ctx, 'finger table', from - 2, top - 1, wide + 4, FLOOR - top + 3, (sheet) => {
        const legs = [8, wide - 13];
        for (const x of legs) {
            box(sheet, '#000000', x, thick + 1, 9, 31);
            box(sheet, [4, 2, 0], x + 1, thick + 1, 7, 30);
            box(sheet, [5, 3, 1], x + 1, thick + 1, 2, 30);
            box(sheet, '#000000', x - 2, FLOOR - top - 3, 13, 5);
            box(sheet, [4, 2, 0], x - 1, FLOOR - top - 2, 11, 3);
        }
        box(sheet, '#000000', 16, 24, wide - 28, 5); // the bar for four feet
        box(sheet, [4, 2, 0], 17, 25, wide - 30, 3);
        box(sheet, '#000000', 0, 0, wide + 4, thick + 2);
        box(sheet, [6, 4, 1], 1, 1, wide + 2, thick);
        grain(sheet, 1, 2, wide + 2, thick - 1, [[7, 5, 2], [5, 3, 0]], 3);
        box(sheet, [7, 6, 3], 1, 1, wide + 2, 1);
        box(sheet, [3, 1, 0], 1, thick, wide + 2, 1);
        for (const x of [10, wide - 9]) box(sheet, [6, 0, 1], x, 1, 3, thick); // whoever gets across has lost
        box(sheet, '#FFFFFF', (wide >> 1) + 1, 1, 2, thick);

        const [w, x] = [42, ((wide + 4) >> 1) - 21];
        for (const dx of [5, w - 6]) box(sheet, [6, 6, 5], x + dx, thick + 2, 1, 3);
        box(sheet, '#000000', x - 1, thick + 4, w + 2, 11);
        box(sheet, [7, 6, 4], x, thick + 5, w, 9);
        box(sheet, [5, 4, 2], x, thick + 13, w, 1);
        sheet.font = '6px monospace';
        sheet.textAlign = 'center';
        sheet.fillStyle = '#000000';
        drawText(sheet, 'NO BITING', x + (w >> 1), thick + 12, w - 2);
        sheet.textAlign = 'left';
    });
}

const PRETZEL = [
    '..kkkkk...kkkkk..',
    '.kYYYYYk.kYYYYYk.',
    'kYYkkkYYkYYkkkYYk',
    'kYk...kYYYk...kYk',
    'kYYk..kYyYk..kYYk',
    '.kYYkkYYkYYkkYYk.',
    '..kYYYyk.kyYYYk..',
    '...kYYYYYYYYYk...',
    '....kwYyYwYyk....',
    '.....kkkkkkk.....'
];
const CRUST = { k: '#000000', Y: [5, 2, 0], y: [7, 4, 1], w: [7, 7, 7] };

export function drawPretzel(ctx, x, y) {
    PRETZEL.forEach((row, dy) => [...row].forEach((dot, dx) => { if (dot !== '.') box(ctx, CRUST[dot], Math.round(x) + dx - 8, Math.round(y) + dy - 5, 1, 1); }));
}
