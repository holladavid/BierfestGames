import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { STAGE, view } from '../../render/view.js';
import { box, grain, piece } from '../../render/woodwork.js';
import { drawMat, drawTally } from '../../shared/inn/paper.js';
import { VESSELS, drawVessel } from '../../shared/athlete/drinks/vessels.js';

// Table four itself: a bench with six seats and grandpa, wood, a cloth, and what has been standing on it for a while.

export const TOP = 128;         // where the wood begins, seen from in front
export const EDGE = 148;        // and where the cloth does
export const ME = 162;          // the free seat in the middle
export const OPA = 287;
export const ENDS = [-16, STAGE.width + 16]; // of the table, on a wide screen
const STANDS = 143;             // what stands on it stands there
const BELT = 30;                // px from the ground to the belt, for a plain figure

export const drawn = (seconds) => Math.floor(seconds * 12 + 1e-6) / 12;
/** The ground under somebody who sits there: everybody's belt is behind the edge. */
export const floorOf = (look) => TOP + BELT + look.build.legs;

/** A vessel on the table, `x` its middle, and `up` px above it. */
export function standing(ctx, name, x, { level = 1, up = 0, y = STANDS, mirrored = false } = {}) {
    const { rows, hold: [u, v] } = VESSELS[name];
    const [w, h] = [rows[0].length, rows.length];
    drawVessel(ctx, name, x + (mirrored ? -1 : 1) * (u - ((w - 1) >> 1)), y - (h - 1 - v) - up, { level, mirrored });
}

const left = () => Math.max(ENDS[0], view.left);
const right = () => Math.min(ENDS[1], view.right);

/** Wood on top, blue lozenges down to the ground. */
export function drawTable(ctx) {
    const [from, to] = [left(), right()];
    const w = to - from;
    piece(ctx, `table four ${w}`, from, TOP - 1, w, STAGE.height - TOP + 1, (sheet) => {
        box(sheet, '#000000', 0, 0, w, 1);
        box(sheet, [6, 4, 1], 0, 1, w, 2);
        box(sheet, [5, 3, 1], 0, 3, w, EDGE - TOP - 2);
        grain(sheet, 0, 4, w, EDGE - TOP - 4, [[6, 4, 2], [4, 2, 0]], 5);
        for (const [x, y] of [[74, 8], [181, 13], [246, 6]]) { // rings: it is not the first evening
            for (let a = 0; a < 24; a++) if (a % 5) box(sheet, [4, 2, 0], Math.round(x + Math.cos(a / 3.8) * 6), Math.round(y + Math.sin(a / 3.8) * 2.4), 1, 1);
        }
        box(sheet, [3, 1, 0], 0, EDGE - TOP, w, 2);
        const top = EDGE - TOP + 2;
        for (let y = top; y < STAGE.height - TOP + 1; y++) for (let x = 0; x < w; x++) {
            const fold = (x + 7) % 46 < 2 && y > top + 3;
            const blue = Math.abs(((x + from + 400) % 12) - 6) + Math.abs(((y - top) % 12) - 6) < 6;
            box(sheet, blue ? (fold ? [1, 3, 5] : [2, 4, 7]) : fold ? [4, 5, 6] : [6, 7, 7], x, y, 1, 1);
        }
        for (const x of [0, w - 1]) if (w > STAGE.width + 20) box(sheet, '#000000', x, 0, 1, STAGE.height);
    });
}

const THINGS = {
    /** White radish, cut into a spring. */
    radish(ctx, x, y) {
        box(ctx, '#000000', x - 10, y - 2, 21, 5);
        box(ctx, [6, 4, 2], x - 9, y - 1, 19, 3);
        for (let i = 0; i < 5; i++) {
            box(ctx, '#000000', x - 8 + i * 3, y - 7 + (i >> 2), 4, 6 - (i >> 2));
            box(ctx, i % 2 ? [6, 6, 6] : [7, 7, 7], x - 7 + i * 3, y - 6 + (i >> 2), 2, 5 - (i >> 2));
        }
        box(ctx, [1, 5, 1], x + 8, y - 8, 2, 4);
        box(ctx, [0, 3, 0], x + 10, y - 7, 2, 2);
    },
    /** Somebody has lost them here at the opening. They are doing fine. */
    teeth(ctx, x, y, time) {
        box(ctx, '#000000', x - 5, y - 9, 11, 12);
        box(ctx, [4, 6, 7], x - 4, y - 8, 9, 10);
        const open = Math.floor(time * 1.6) % 7 === 0 ? 1 : 0;
        box(ctx, [7, 3, 4], x - 3, y - 5 - open, 7, 1);
        box(ctx, '#FFFFFF', x - 3, y - 4 - open, 7, 1);
        box(ctx, '#FFFFFF', x - 3, y - 2 + open, 7, 1);
        box(ctx, [7, 3, 4], x - 3, y - 1 + open, 7, 1);
        box(ctx, '#FFFFFF', x + 2 - (Math.floor(time * 2) % 2), y - 7 + (Math.floor(time * 3) % 2), 1, 1);
    },
    /** A bottle that is a candlestick now, with the wax of many evenings. */
    candle(ctx, x, y, time) {
        const flame = Math.floor(time * 7) % 4;
        box(ctx, '#000000', x - 4, y - 8, 9, 11);
        box(ctx, '#000000', x - 2, y - 14, 5, 7);
        box(ctx, [0, 3, 1], x - 3, y - 7, 7, 9);
        box(ctx, [0, 3, 1], x - 1, y - 13, 3, 6);
        box(ctx, [2, 5, 2], x - 2, y - 6, 1, 6);
        for (const [dx, dy, h] of [[-2, -13, 5], [1, -12, 7], [-3, -7, 3]]) box(ctx, [7, 6, 5], x + dx, y + dy, 1, h);
        box(ctx, '#000000', x - 1, y - 18, 4, 5);
        box(ctx, [7, 7, 6], x, y - 18, 2, 5);
        box(ctx, [7, 4, 0], x, y - 22 - (flame === 1 ? 1 : 0), 2, 4 + (flame === 1 ? 1 : 0));
        box(ctx, [7, 7, 3], x + (flame > 2 ? 1 : 0), y - 21, 1, 2);
        for (const [dx, dy] of [[-4, -21], [5, -20], [-2, -25], [4, -24], [1, -27]]) if ((flame + dx) % 2) box(ctx, [7, 5, 1], x + dx, y + dy, 1, 1);
    },
    /** `full`: how many pretzels are left. */
    basket(ctx, x, y, time, { full = 3 } = {}) {
        for (let i = 0; i < full; i++) pretzel(ctx, x - 8 + i * 6, y - 9 - (i % 2) * 2);
        box(ctx, '#000000', x - 11, y - 4, 23, 7);
        box(ctx, [6, 4, 1], x - 10, y - 3, 21, 5);
        for (let i = 0; i < 21; i += 2) box(ctx, [4, 2, 0], x - 10 + i, y - 3 + (i % 4 ? 1 : 3), 2, 1);
        box(ctx, [7, 5, 2], x - 10, y - 3, 21, 1);
    },
    mustard(ctx, x, y) {
        box(ctx, '#000000', x - 4, y - 7, 9, 10);
        box(ctx, [5, 5, 6], x - 3, y - 6, 7, 8);
        box(ctx, [2, 3, 6], x - 3, y - 3, 7, 2);
        box(ctx, [6, 4, 0], x - 3, y - 6, 7, 1);
        box(ctx, '#000000', x + 1, y - 11, 2, 5);
        box(ctx, [6, 4, 2], x + 1, y - 10, 1, 4);
    },
    /** "The World in 80 Words", 1954. Grandpa has got as far as page four. */
    phrases(ctx, x, y) {
        box(ctx, '#000000', x - 14, y - 9, 29, 13);
        box(ctx, [6, 1, 1], x - 13, y - 8, 27, 11);
        box(ctx, [4, 0, 0], x - 13, y - 8, 2, 11);
        box(ctx, [7, 7, 5], x - 12, y + 3, 26, 1);
        ctx.font = '6px monospace';
        ctx.fillStyle = rgb([7, 6, 1]);
        drawText(ctx, '1954', x - 7, y);
        box(ctx, [7, 6, 1], x - 6, y - 6, 14, 1);
    }
};

/** Half of it, in somebody's hand, or a whole one. */
export function pretzel(ctx, x, y, half = 0) {
    const rows = ['.kkk.kkk.', 'kbBbkbBbk', 'kb.kbk.bk', 'kbk.b.kbk', '.kbkbkbk.', '..kbkbk..', '...k.k...'];
    rows.forEach((row, j) => {
        for (let i = half > 0 ? 4 : 0; i < (half < 0 ? 5 : 9); i++) {
            const colour = { k: '#000000', b: rgb([5, 2, 0]), B: rgb([7, 5, 2]) }[row[i]];
            if (colour) box(ctx, colour, x + i, y + j, 1, 1);
        }
    });
}

const PLACES = [ // what stands where, in the order from left to right
    ['radish', 15, 143], ['teeth', 66, 144], ['candle', 103, 143], ['basket', 139, 144], ['mustard', 238, 142], ['phrases', 289, 144]
];

/** Everything that has nothing to do with it. `hops`: px that it is off the wood, because somebody has thumped on it. */
export function drawThings(ctx, time, { hops = 0, full = 3, strokes = 0 } = {}) {
    PLACES.forEach(([id, x, y], i) => THINGS[id](ctx, x, y - (hops && (i % 2 ? hops : Math.max(0, hops - 1))), time, { full }));
    drawMat(ctx, 188, 133, 24, 14); // what the waitress knows
    if (strokes) drawTally(ctx, 193, 136, strokes);
}
