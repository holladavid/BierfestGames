/**
 * The man from the testing office, sent by the district town to find out whether a device is fit for a feast. He
 * does not drink on duty. By the end of the form his hat is not quite straight, and he has foam on his lip.
 */
import { rgb } from '../../render/palette.js';
import { box } from '../../render/woodwork.js';
import { stamp } from '../../shared/tent/pixelMaps.js';

const HAT = [
    '..........kkkkkkkkkk..........',
    '........kkddddddddddkk........',
    '.......kddDDDddddddddek.......',
    '......kddDDddddddddddeek......',
    '......kddDdddddddddddeek......',
    '......kdddddddddddddddek......',
    '......kbbbbbbbbbbbbbbbbk......',
    '......kbbbbbbbbbbbbbbbbk......',
    '..kkkkddddddddddddddddddkkkk..',
    '.kDDDDddddddddddddddddddeeeek.',
    '..kkkkkkkkkkkkkkkkkkkkkkkkkk..'
];
const HEAD = [
    '......khfffffffffffffFhk......',
    '......khfffffffffffffFhk..yy..',
    '......kfkkkkkffffkkkkkFk.yYk..',
    '.....kkfffffffffffffffFkyYk...',
    '....kffgggggggffgggggggFYkFk..',
    '....kfFgwwwwwgffgwwwwwgFkfFk..',
    '....kfFgwwwwwggggwwwwwgFkfFk..',
    '....kkFgwwwwwgffgwwwwwgFkFk...',
    '.....kkfgggggfrrfgggggfFkk....',
    '......kfffffffrrFfffffFk......',
    '......kfffffffrrFfffffFk......',
    '......kffffffrrrrFffffFk......',
    '......kFffffffFFffffffFk......',
    '.......kffffffffffffFFk.......',
    '.......kffffkkkkkkfffFk.......',
    '.......kFffffffffffffFk.......',
    '........kfffffFFffffFk........',
    '.........kkffffffffkk.........',
    '...........kkkkkkkk...........'
];
const BODY = [
    '........kkkwwffFwwkkk.........',
    '.....kkkcckwwwwwwwkcckkk......',
    '...kkccccckwwttwwkccccCCkk....',
    '..kccccccccktttkcccccccCCCk...',
    '.kcccccccccckttkccccccccCCCk..',
    '.kccccccccccktttkcccccccCCCk..',
    'kcccckccccccktttkccccckccCCCk.',
    'kcccckcccccckttTkccpppkccCCCk.',
    'kcccckccccccckttkccccckccCCCk.',
    'kcccckccccccckkkcccccckccCCCk.',
    'kcccckcccccccyckcccccckccCCCk.',
    'kcccckccccccccckcccccckccCCCk.'
];
const COLOURS = {
    k: '#000000', d: rgb([2, 2, 3]), D: rgb([4, 4, 5]), e: rgb([1, 1, 2]), b: rgb([4, 1, 1]), h: rgb([4, 3, 2]), f: rgb([7, 5, 3]), F: rgb([6, 4, 2]),
    r: rgb([7, 4, 3]), g: rgb([5, 5, 6]), w: rgb([7, 7, 7]), y: rgb([7, 5, 0]), Y: rgb([7, 6, 2]), c: rgb([4, 4, 3]), C: rgb([3, 3, 2]), t: rgb([1, 2, 4]),
    T: rgb([0, 1, 2]), p: rgb([7, 7, 7])
};
export const INSPECTOR = { w: 30, h: HAT.length + HEAD.length + BODY.length };
const flip = (time, pace) => Math.floor(time * pace) % 2;

/**
 * (x, y) is his upper left corner.
 * @param {object} state time; look: -1 | 0 | 1 where he looks; talks: his mouth moves; writes: he makes a note of it;
 *        merry: 0 to 2, what has become of the man who does not drink on duty
 */
export function drawInspector(ctx, x, y, { time, look = 0, talks = false, writes = false, merry = 0 }) {
    const nod = writes ? flip(time, 5) : 0;
    stamp(ctx, BODY, x, y + HAT.length + HEAD.length - 1, COLOURS);
    const face = y + HAT.length - 1 + nod;
    stamp(ctx, HEAD, x, face, COLOURS);
    const blink = time % 4.3 < 0.12;
    for (const left of [8, 17]) {
        if (blink) box(ctx, COLOURS.F, x + left, face + 5, 5, 3);
        else box(ctx, '#000000', x + left + 1 + look, face + (writes ? 6 : 5), 3, 2);
        if (!blink) box(ctx, COLOURS.w, x + left + 1 + look, face + (writes ? 6 : 5), 1, 1);
    }
    if (merry) for (const left of [7, 19]) box(ctx, [7, 3, 2], x + left, face + 10, 4, 2);
    if (talks && flip(time, 9)) {
        box(ctx, '#000000', x + 12, face + 13, 6, 4);
        box(ctx, [6, 1, 1], x + 13, face + 15, 4, 1);
    }
    if (merry > 1) for (const [dx, dy, w] of [[11, 11, 3], [16, 11, 3], [9, 12, 12], [8, 13, 5], [17, 13, 5]]) box(ctx, COLOURS.w, x + dx, face + dy, w, 1); // foam
    const slips = merry > 1 ? [2, 1] : merry ? [1, 0] : [0, 0];
    stamp(ctx, HAT, x + slips[0], y + nod + slips[1], COLOURS);
}

/** What he writes on, held in front of him; (x, y) is its upper left corner. */
export function drawClipboard(ctx, x, y, { time, writes = false }) {
    box(ctx, '#000000', x, y, 24, 20);
    box(ctx, [5, 3, 1], x + 1, y + 1, 22, 18);
    box(ctx, [7, 7, 5], x + 3, y + 4, 18, 15);
    box(ctx, '#000000', x + 8, y - 1, 8, 4);
    box(ctx, COLOURS.g, x + 9, y, 6, 2);
    const lines = writes ? 1 + (Math.floor(time * 2) % 4) : 4;
    for (let i = 0; i < lines; i++) box(ctx, [2, 2, 4], x + 5, y + 7 + i * 3, i % 2 ? 9 : 13, 1);
    const [hx, hy] = writes ? [x + 12 + (Math.floor(time * 10) % 5), y + 9 + (Math.floor(time * 2) % 4) * 3] : [x + 19, y + 13];
    for (let i = 0; i < 6; i++) box(ctx, i > 4 ? '#000000' : [7, 5, 0], hx + 5 - i, hy - 6 + i, 2, 1);
    box(ctx, '#000000', hx + 1, hy - 3, 9, 7);
    box(ctx, COLOURS.f, hx + 2, hy - 2, 7, 5);
    box(ctx, COLOURS.F, hx + 2, hy + 2, 7, 1);
    for (const dy of [-1, 1]) box(ctx, COLOURS.F, hx + 2, hy + dy, 3, 1);
}
