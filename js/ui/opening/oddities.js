import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { painted } from '../../render/painted.js';
import { STAGE, view } from '../../render/view.js';
import { bubble, coloursOf, stamp } from '../../shared/tent/pixelMaps.js';
import { HEADS } from '../../shared/tent/schunkelSprites.js';
import { swayOffset } from '../../shared/tent/sway.js';

// What there is to see in the tent of a village fair besides the ceremony: a cuckoo clock, a cow
// that would like to know what is going on, somebody in the tub. Everything knows the same `now`:
//   mood 'calm' | 'hush' | 'party', time (s), beat (of the waltz, or null), misses (how often the
//   mallet has missed), sinceMiss, sinceTap (s, Infinity: not yet), runnerX (where Sepp is)

const BLACK = '#000000';
const WHITE = rgb([7, 7, 7]);
const GOLD = rgb([7, 6, 1]);
const box = (ctx, colour, x, y, w, h) => {
    ctx.fillStyle = colour;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
};
const flip = (time, pace) => Math.floor(time * pace) % 2;

// --- The cuckoo clock on the post beside the stairs -------------------------------------

const CLOCK = [
    '......kkk......', '....kkBbBkk....', '..kkBBbbbBBkk..', 'kkBBbbkkkbbBBkk', 'kBBbbkdddkbbBBk', '.kkbbkdddkbbkk.',
    '..kbbkkkkkbbk..', '..kbwwwwwwwbk..', '..kbwwwkwwwbk..', '..kbwwwkwwwbk..', '..kbwwwkkkwbk..', '..kbwwwwwwwbk..',
    '..kbbbbbbbbbk..', '...kkkkkkkkk...'
];
const CUCKOO = ['..kkkk.', '.kbbbbk', 'kybkbbk', 'yybbbbk', 'kykwwbk', '..kwwk.', '...kk..'];
const CLOCK_COLOURS = { k: BLACK, b: rgb([5, 3, 1]), B: rgb([2, 4, 1]), d: rgb([1, 0, 0]), w: rgb([7, 7, 5]), y: GOLD };
const CUCKOO_COLOURS = { k: BLACK, b: rgb([2, 5, 7]), w: WHITE, y: rgb([7, 5, 0]) };
const NO_DOGS = [
    '....kkkkk....', '..kkrrrrrkk..', '.krrwwwwwrrk.', '.krrrwwwwwrk.', 'krwwrrwwwkwrk', 'krkwwrrwkkkrk', 'krkkkkrrkkwrk',
    'krwkkkkrrkwrk', 'krwkkwkkrrwrk', '.krkwwkwwrrk.', '.krrwwwwwrrk.', '..kkrrrrrkk..', '....kkkkk....'
];
const SIGN_COLOURS = { k: BLACK, r: rgb([7, 0, 0]), w: WHITE };

/** It has been noon for years. The bird is only here to comment: on a miss, and on every phrase. */
export function drawClock(ctx, { mood, time, beat, sinceMiss }) {
    const [x, y] = [131, 45];
    const swing = beat === null ? Math.round(Math.sin(time * 3) * 3) : swayOffset(beat, 3);
    for (const [dx, long] of [[4, 12], [10, 8]]) { // two fir cones on chains
        box(ctx, rgb([4, 4, 4]), x + dx, y + 14, 1, long - 4);
        box(ctx, BLACK, x + dx - 1, y + 9 + long, 3, 6);
        box(ctx, rgb([4, 2, 0]), x + dx, y + 10 + long, 1, 4);
    }
    for (let i = 0; i < 12; i++) box(ctx, GOLD, x + 7 + (swing * i) / 12, y + 14 + i, 1, 1);
    box(ctx, BLACK, x + 5 + swing, y + 25, 5, 5);
    box(ctx, GOLD, x + 6 + swing, y + 26, 3, 3);
    stamp(ctx, CLOCK, x, y, CLOCK_COLOURS);

    const mocks = mood === 'hush' && sinceMiss < 1;
    const sings = beat !== null && beat % 48 < 5;
    const peeps = mood === 'hush' && !mocks && time % 3.4 < 1.1; // the tension is too much for him
    if (!mocks && !sings && !peeps) return stamp(ctx, NO_DOGS, 132, 79, SIGN_COLOURS);
    const out = peeps ? 0 : (sings ? flip(beat, 1) : flip(sinceMiss, 6)) * 2 + 2;
    for (let i = 0; i < out + 3; i++) box(ctx, i % 2 ? BLACK : rgb([5, 5, 5]), x + 6 - i, y + 4, 1, 3);
    stamp(ctx, CUCKOO, x + 1 - out, y + 1, CUCKOO_COLOURS);
    if (mocks) bubble(ctx, 'KUCKUCK!', x - 42, y);
    return stamp(ctx, NO_DOGS, 132, 79, SIGN_COLOURS);
}

// --- Two sparrows on the beam ---------------------------------------------------------------

const SPARROW = [
    '...kkk...', '..kbbbk..', '.kkbkbbk.', 'yykbbbbkk', '.kwwbbBBk', '.kwwwBBBk', '..kwwBBkk', '...kkkk..', '...k.k...'
];
const SPARROW_COLOURS = { k: BLACK, b: rgb([5, 3, 1]), B: rgb([3, 1, 0]), w: rgb([6, 5, 4]), y: rgb([6, 5, 1]) };

/** She came for the crumbs, he for her. He has dressed for the occasion. */
export function drawSparrows(ctx, { time, beat, mood }) {
    const y = 47;
    const hop = beat === null ? 0 : flip(beat, 1);
    const near = mood === 'party' ? 1 : flip(time, 0.25);
    stamp(ctx, SPARROW, 32, y - hop, SPARROW_COLOURS);
    stamp(ctx, SPARROW, 16 + near * 5, y - (beat === null ? 0 : 1 - hop), SPARROW_COLOURS, true);
    const hat = { x: 18 + near * 5, y: y - (beat === null ? 0 : 1 - hop) };
    box(ctx, BLACK, hat.x, hat.y - 3, 5, 4);
    box(ctx, rgb([0, 4, 1]), hat.x + 1, hat.y - 2, 3, 2);
    box(ctx, WHITE, hat.x, hat.y - 4, 1, 2);
    if (mood === 'party') { // it has worked
        const up = Math.floor((time * 6) % 12);
        const [hx, hy] = [29, y - 4 - up];
        box(ctx, rgb([7, 0, 2]), hx, hy, 1, 1);
        box(ctx, rgb([7, 0, 2]), hx + 2, hy, 1, 1);
        box(ctx, rgb([7, 0, 2]), hx, hy + 1, 3, 1);
        box(ctx, rgb([7, 0, 2]), hx + 1, hy + 2, 1, 1);
    }
}

// --- The cow looks in from outside -------------------------------------------------------------

const COW = [
    '....ww..........ww....',
    '...wwk..........kww...',
    '...wkkrgyrgrgyrgkkw...',
    '...kkgrgrgygrgrgrkk...',
    'kkkk.kgkbbwwbbkgk.kkkk',
    'kbbbkkkbbbwwbbbkkkbbbk',
    '.kbppkbbbbwwbbbbkppbk.',
    '..kkkkbbbbwwbbbbkkkk..',
    '.....kbwkbwwbwkbk.....',
    '.....kbkkbwwbkkbk.....',
    '.....kbbbwwwwbbbk.....',
    '.....kbbwwwwwwbbk.....',
    '.....kppppppppppk.....',
    '....kppkkppppkkppk....',
    '....kppppppppppppk....'
];
const JAWS = [
    ['....kppkkkkkkkkppk....', '.....kppppppppppk.....', '......kkkkkkkkkk......'],
    ['.....kpkkkkkkkpppk....', '.....kpppppppppk......', '......kkkkkkkkk.......']
];
const COW_COLOURS = { k: BLACK, b: rgb([4, 2, 1]), w: rgb([6, 6, 5]), p: rgb([6, 4, 3]), r: rgb([6, 0, 1]), g: rgb([1, 4, 1]), y: rgb([7, 6, 1]) };

/** Between two sheets of canvas behind the keg; before the painted keg is drawn again. */
export function drawCow(ctx, { time, beat, mood, sinceTap }, keg) {
    const [x, y] = [288, 56];
    const nod = beat === null ? 0 : flip(beat, 1);
    const chews = mood === 'hush' ? 0 : flip(time, 2);
    // the slit, and the evening outside; the canvas falls back to both sides
    for (let row = 0; row < 26; row++) {
        const half = 6 + Math.round(row * 0.28);
        const fold = Math.round(Math.sin(row * 0.5));
        box(ctx, rgb([0, 0, 1]), x + 11 - half, 53 + row, half * 2, 1);
        for (const [dx, tone] of [[0, [4, 4, 4]], [1, [3, 3, 3]], [2, [1, 1, 1]]]) {
            box(ctx, rgb(tone), x + 11 - half - dx + fold, 53 + row, 1, 1);
            box(ctx, rgb(tone), x + 10 + half + dx - fold, 53 + row, 1, 1);
        }
    }
    box(ctx, rgb([6, 6, 5]), x + 6, 57, 1, 1); // the evening star
    box(ctx, BLACK, x + 5, y + 14 + nod, 12, 12);
    box(ctx, COW_COLOURS.b, x + 6, y + 14 + nod, 10, 12);
    stamp(ctx, COW, x, y + nod, COW_COLOURS);
    stamp(ctx, JAWS[chews], x, y + nod + COW.length, COW_COLOURS);
    if (keg) ctx.drawImage(keg(), 0, 0);
    if (mood === 'party' && sinceTap > 1.5 && sinceTap < 2.9) bubble(ctx, 'MUUUH!', x - 30, y - 12, x + 1);
}

/** The keg of the painting without its surroundings, to be put in front of the cow. */
export const cutKeg = (painting) => painted(STAGE.width, STAGE.height, (ctx) => {
    ctx.beginPath();
    ctx.moveTo(274, 100);
    for (const [x, y] of [[277, 88], [283, 82], [292, 79], [294, 76], [299, 76], [302, 78], [310, 79], [316, 84], [320, 92], [320, 124], [274, 124]]) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(painting, 0, 0);
});

// --- Somebody in the tub at the foot of the stage --------------------------------------------------

const BATHER = coloursOf({ t: [0, 3, 1], T: [6, 0, 1], h: [6, 3, 0] });
const BEARD = ['khhhhhhk', 'khhhhhhk', '.khhhhk.', '..khhk..'];
const CHEST = [
    '...kffffffk...', '.kkffffffffkk.', 'kffffffffffffk', 'kffFffhhffFffk', 'kfkffhhhhffkfk', 'kfkfffhhfffkfk', 'kfkwwfffwwwkfk', 'wwwwwwwwwwwwww'
];
const TUB = { x: 299, water: 185, rim: 188 };

/**
 * Before the tap only his hat and a snorkel; when it gets exciting he comes up as far as his
 * eyes. Afterwards Sepp's mug runs over, the beer finds its way off the stage, and he is there.
 */
export function drawBather(ctx, { mood, time, beat, sinceTap }, painting) {
    const { x, water, rim } = TUB;
    const bob = flip(time, 1.3);
    const lean = beat === null ? 0 : swayOffset(beat, 2);
    const up = mood === 'party' ? Math.round(5 + 11 * Math.min(1, sinceTap / 0.5)) : mood === 'hush' ? 7 : 4;
    ctx.save();
    ctx.beginPath();
    ctx.rect(view.left, 0, view.width, rim);
    ctx.clip();
    const top = water - up - 1 + (mood === 'party' ? 0 : bob);
    if (mood === 'party') stamp(ctx, CHEST, x - 7 + (lean >> 1), top + 9, BATHER); // and a collar of foam
    stamp(ctx, HEADS.big.hat, x - 5 + lean, top, BATHER);
    if (mood === 'party') {
        stamp(ctx, BEARD, x - 4 + lean, top + 8, BATHER);
        const drinks = sinceTap > 4.5;
        box(ctx, BLACK, x - 1 + lean, top + 8, 3, drinks ? 3 : 1);
    }
    ctx.restore();
    if (mood !== 'party') { // the snorkel
        box(ctx, BLACK, x + 8, water - 9 + bob, 4, 9);
        box(ctx, rgb([7, 4, 0]), x + 9, water - 8 + bob, 2, 8);
        box(ctx, rgb([7, 0, 0]), x + 9, water - 8 + bob, 2, 2);
        const bubble = (time * 2) % 3;
        if (bubble < 1) box(ctx, rgb([6, 6, 5]), x - 9, water - 1 - Math.floor(bubble * 2), 2, 2);
    }
    for (const [dx, w] of [[-13, 5], [9, 5]]) box(ctx, rgb([6, 5, 3]), x + dx + bob, water, w, 1); // ripples
    if (painting) ctx.drawImage(painting, 278, rim, 42, STAGE.height - rim, 278, rim, 42, STAGE.height - rim);
}

/** From the foot of the mug to the edge of the stage and down: [x, y] along the way. */
const RUNLET = [[279, 126], [282, 130], [287, 135], [292, 141], [297, 147]];

export function drawOverflow(ctx, { mood, time, sinceTap }) {
    const age = sinceTap - 2.4; // when the mug is full
    if (mood !== 'party' || age < 0) return;
    const reach = Math.min(1, age / 1.8) * (RUNLET.length - 1);
    for (let i = 0; i < RUNLET.length - 1; i++) {
        if (reach <= i) break;
        const [[x0, y0], [x1, y1]] = [RUNLET[i], RUNLET[i + 1]];
        const steps = y1 - y0;
        for (let k = 0; k <= steps * Math.min(1, reach - i); k++) {
            const x = x0 + ((x1 - x0) * k) / steps;
            box(ctx, rgb([6, 3, 0]), x - 1, y0 + k, 4, 1);
            box(ctx, (k + Math.floor(time * 8)) % 4 ? GOLD : WHITE, x, y0 + k, 2, 1);
        }
    }
    if (age < 1.8) return;
    for (let n = 0; n < 3; n++) { // drop by drop into an open mouth
        const p = (time * 1.1 + n / 3) % 1;
        box(ctx, n ? GOLD : WHITE, 298, 149 + p * p * 26, 2, 3);
    }
}

// --- On the posts of a wide tent --------------------------------------------------------------------

const WOLPERTINGER = [
    '.t..t.....t..t.',
    '.tt.t.....t.tt.',
    '..ttt.....ttt..',
    '...tt.kkk.tt...',
    'kk..kkbbbkk..kk',
    'kbkkbbbbbbbkkbk',
    '.kbpbbbbbbbpbk.',
    '..kkbwwbwwbkk..',
    '...kbwwbwwbk...',
    '...kbbbpbbbk...',
    '....kbbkbbk....',
    '....kbwwwbk....',
    '.....kwkwk.....',
    '......kkk......'
];
const TROPHY_COLOURS = { k: BLACK, b: rgb([4, 3, 1]), t: rgb([6, 5, 3]), w: WHITE, p: rgb([6, 3, 3]) };

/** The left post has a stuffed Wolpertinger, and he misses nothing. The right one points to the toilet. */
export function drawPostThings(ctx, { runnerX, time, beat }) {
    if (view.wing < 16) return;
    const [x, y] = [-15, 104];
    box(ctx, BLACK, x + 1, y + 1, 13, 16);
    box(ctx, rgb([5, 3, 1]), x + 2, y + 2, 11, 14); // the shield
    stamp(ctx, WOLPERTINGER, x, y, TROPHY_COLOURS);
    const look = runnerX < x - 4 ? 0 : 1;
    if (Math.floor(time * 2) % 9) for (const dx of [5, 8]) box(ctx, BLACK, x + dx + look, y + 7 + (beat !== null && flip(beat, 1) ? 0 : 1), 1, 1);
    else box(ctx, TROPHY_COLOURS.b, x + 5, y + 7, 5, 2); // he has blinked. Has he?

    const [sx, sy] = [319, 108];
    box(ctx, BLACK, sx, sy, 17, 19);
    box(ctx, rgb([6, 5, 3]), sx + 1, sy + 1, 15, 17);
    box(ctx, rgb([4, 3, 1]), sx + 1, sy + 17, 15, 1);
    ctx.font = '6px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = BLACK;
    drawText(ctx, 'WC', sx + 4, sy + 7);
    drawText(ctx, '2KM', sx + 2, sy + 16);
    box(ctx, BLACK, sx + 4, sy + 9, 9, 1);
    box(ctx, BLACK, sx + 11, sy + 8, 1, 3);
}
