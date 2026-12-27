import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { stamp } from './pixelMaps.js';

// What a tent has on its beams and posts, whatever is going on in it: sparrows, a stuffed
// Wolpertinger, the way to the toilet.

const BLACK = '#000000';
const WHITE = rgb([7, 7, 7]);
const box = (ctx, colour, x, y, w, h) => {
    ctx.fillStyle = colour;
    ctx.fillRect(x, y, w, h);
};

const SPARROW = [
    '...kkk...', '..kbbbk..', '.kkbkbbk.', 'yykbbbbkk', '.kwwbbBBk', '.kwwwBBBk', '..kwwBBkk', '...kkkk..', '...k.k...'
];
const SPARROW_COLOURS = { k: BLACK, b: rgb([5, 3, 1]), B: rgb([3, 1, 0]), w: rgb([6, 5, 4]), y: rgb([6, 5, 1]) };

/** 9 x 9, looking to the left unless `turned`. */
export const drawSparrow = (ctx, x, y, turned = false) => stamp(ctx, SPARROW, x, y, SPARROW_COLOURS, turned);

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

/** On his shield, 15 x 17, or without it (`shield` false) wherever he pleases. His eyes go to `look` (0 left, 1 right) and `down`; sometimes he blinks. Does he? */
export function drawWolpertinger(ctx, x, y, { time, look = 0, down = 1, shield = true }) {
    if (shield) {
        box(ctx, BLACK, x + 1, y + 1, 13, 16);
        box(ctx, rgb([5, 3, 1]), x + 2, y + 2, 11, 14);
    }
    stamp(ctx, WOLPERTINGER, x, y, TROPHY_COLOURS);
    if (Math.floor(time * 2) % 9) for (const dx of [5, 8]) box(ctx, BLACK, x + dx + look, y + 7 + down, 1, 1);
    else box(ctx, TROPHY_COLOURS.b, x + 5, y + 7, 5, 2);
}

/** To the toilet, 17 x 19. It is a walk. */
export function drawWaySign(ctx, x, y) {
    box(ctx, BLACK, x, y, 17, 19);
    box(ctx, rgb([6, 5, 3]), x + 1, y + 1, 15, 17);
    box(ctx, rgb([4, 3, 1]), x + 1, y + 17, 15, 1);
    ctx.font = '6px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = BLACK;
    drawText(ctx, 'WC', x + 4, y + 7);
    drawText(ctx, '2KM', x + 2, y + 16);
    box(ctx, BLACK, x + 4, y + 9, 9, 1);
    box(ctx, BLACK, x + 11, y + 8, 1, 3);
}
