/**
 * Who has something to say when the game asks a question: they look over the upper edge of the
 * sign (js/ui/OverlayMenu.js). For a pause it is the little house behind the tent.
 */
import { rgb } from '../../render/palette.js';
import { textWidth } from '../../render/PixelFont.js';
import { bubble, stamp } from '../tent/pixelMaps.js';
import { box, grain, piece } from '../../render/woodwork.js';

const HOUSE = { w: 34, h: 34 };
const flip = (time, pace) => Math.floor(time * pace) % 2;

/** Boards, a crooked roof, and a heart in the door. Somebody is looking out of it. */
export function drawHouse(ctx, x, y, time) {
    piece(ctx, 'little house', x, y, HOUSE.w, HOUSE.h, (sheet) => {
        for (let i = 0; i < 9; i++) { // the roof
            const half = 4 + Math.round(i * 1.5);
            box(sheet, '#000000', 17 - half, i, half * 2, 1);
            box(sheet, i % 3 ? [4, 1, 0] : [5, 2, 1], 18 - half, i, half * 2 - 2, 1);
        }
        box(sheet, '#000000', 0, 8, 34, 2);
        box(sheet, '#000000', 3, 10, 28, 24);
        box(sheet, [4, 2, 0], 4, 10, 26, 24);
        grain(sheet, 5, 12, 24, 22, [[5, 3, 1], [3, 1, 0]], 3);
        for (const dx of [4, 28]) box(sheet, [2, 1, 0], dx, 10, 2, 24);
        box(sheet, '#000000', 8, 11, 18, 23);
        box(sheet, [6, 4, 1], 9, 12, 16, 22);
        for (const dx of [13, 17, 21]) box(sheet, [4, 2, 0], dx, 12, 1, 22);
        box(sheet, [4, 2, 0], 9, 28, 16, 2);
        const heart = ['.##.##.', '#######', '#######', '#######', '.#####.', '..###..', '...#...'];
        heart.forEach((row, dy) => [...row].forEach((dot, dx) => { if (dot === '#') box(sheet, '#000000', 14 + dx, 15 + dy, 1, 1); }));
        box(sheet, [7, 6, 1], 23, 24, 1, 3); // the handle
    });
    if (time % 4.1 > 0.14) { // two eyes, and they are in a hurry
        const look = Math.floor(time * 1.1) % 3 - 1;
        for (const dx of [15, 18]) {
            box(ctx, '#FFFFFF', x + dx, y + 17, 2, 2);
            box(ctx, '#000000', x + dx + (look > 0 ? 1 : 0), y + 17 + (look === 0 ? 1 : 0), 1, 1);
        }
    }
    for (const [n, dx] of [[0, 4], [1, 28], [2, 14]]) { // and what makes them hurry
        const age = (time * 0.4 + n * 0.37) % 1;
        const rise = Math.round(age * 9);
        if (age > 0.75) continue;
        for (let i = 0; i < 4; i++) box(ctx, [3, 6, 1], x + dx + (((i + Math.floor(time * 4)) >> 1) % 2), y + 7 - rise + i, 1, 1);
    }
}

const HOST = [
    '..............kkkkkk..............',
    '...........kkkffffffkkk...........',
    '..........kfffwfffffffFk..........',
    '.........kffwffffffffffFk.........',
    '.........kfffffffffffffFk.........',
    '........khffffffffffffffhk........',
    '........khffkkkfffffkkkfhk........',
    '.......kfhfkfffkfffkfffkfhfk......',
    '.......kfFfffkkffffffkkfFfFk......',
    '.......kfFffffffffrfffffFfFk......',
    '........kkfrrfffrrrrffrrFkk.......',
    '.........kfrrffrrrrrffrrFk........',
    '.........kffhhhhkrrkhhhhFk........',
    '........khhhhhhhhhhhhhhhhhhk......',
    '.......khhHhhhhhkkkhhhhhHhhhk.....',
    '........khhhkkkfrrrrfkkkhhhk......',
    '.........kkk.kffffffffFk.kkk......',
    '...........kkkffffffFFkkk.........',
    '........kkkwwwkkkkkkkkwwwkkk......',
    '......kkwwwwwwwwwkkwwwwwwwwwkk....',
    '.....kwwwwggwwwwwwwwwwwwggwwwwk...',
    '....kwwwwwggwwwwwwwwwwwwggwwwwwk..',
    '....kwwwwwggwwwwwwwwwwwwggwwwwwk..',
    '....kwwwwwggwwwwwwwwwwwwggwwwwwk..'
];
const HOST_COLOURS = {
    k: '#000000', f: rgb([7, 5, 3]), F: rgb([6, 4, 2]), r: rgb([7, 3, 2]), h: rgb([4, 2, 0]), H: rgb([6, 3, 1]), w: rgb([7, 7, 7]), g: rgb([0, 4, 1])
};

export const HOST_SIZE = { w: HOST[0].length, h: HOST.length };
/** The innkeeper: no hair, all moustache. `y` is the lowest row there is of him. */
export function drawHostHead(ctx, x, y, time) {
    const lift = flip(time, 1.1);
    stamp(ctx, HOST, x, y - HOST.length + 1 - lift, HOST_COLOURS);
    if (time % 3.3 < 0.12) for (const dx of [13, 21]) box(ctx, HOST_COLOURS.F, x + dx, y - 15 - lift, 3, 1);
}

/** With both hands on the sign. */
function drawHost(ctx, x, y, time) {
    drawHostHead(ctx, x, y, time);
    for (const dx of [-3, 29]) { // his fingers
        box(ctx, '#000000', x + dx - 1, y - 4, 11, 7);
        for (let i = 0; i < 3; i++) {
            box(ctx, HOST_COLOURS.f, x + dx + i * 3, y - 3, 2, 5);
            box(ctx, HOST_COLOURS.F, x + dx + i * 3, y + 1, 2, 1);
        }
    }
}

const TALL = { house: HOUSE.h, host: HOST.length + 2 };

/** What is said beside them stays inside `right`. */
export function drawCaller(ctx, { who, says }, x, edge, time, right = 292) {
    if (who === 'house') drawHouse(ctx, x, edge - HOUSE.h, time);
    else drawHost(ctx, x, edge, time);
    if (!says || time < 0.35) return;
    const wide = textWidth(says, '6px monospace') + 5;
    const left = Math.min(right - wide, x + HOUSE.w + 5);
    const top = edge - (who === 'house' ? 26 : 22);
    bubble(ctx, says, left, top);
    ctx.fillStyle = '#000000'; // points at whoever says it
    ctx.fillRect(left - 3, top + 4, 3, 3);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(left - 2, top + 5, 3, 1);
}
/** The room they need above the sign. */
export const callerHeight = (who) => TALL[who];
