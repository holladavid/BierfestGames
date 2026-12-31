/**
 * What goes on at, on and under the tables while somebody on the stage has other worries: a hen
 * that lives here, a dog under the cloth, shoes that keep time, and what people have pinned up.
 * Festzelt.js draws it; `doing` is what the whole tent does (ACTS there).
 */
import { rgb } from '../../render/palette.js';
import { drawText, textWidth } from '../../render/PixelFont.js';
import { view } from '../../render/view.js';
import { box, piece } from '../../render/woodwork.js';
import { INK, RED_INK, drawNote } from '../inn/paper.js';
import { drawWaySign } from './curiosities.js';
import { stamp } from './pixelMaps.js';

const flip = (time, pace) => Math.floor(time * pace) % 2;

// --- The hen ------------------------------------------------------------------------------

const HEN = {
    stands: [
        '.........rr..', '........krrk.', 'k......kwwwk.', 'wk....kwwkwyy', 'wwk..kwwwwrk.', 'kwwkkwwwwwk..', '.kwwwWwwwwk..', '.kwwWWWwwwk..', '..kwwWWwwk...', '...kkwwkk....'
    ],
    pecks: [
        '.............', '.............', 'k............', 'wk...........', 'wwk..kkkk....', 'kwwkkwwwwkk..', '.kwwwWwwwwwk.', '.kwwWWWwwwwk.', '..kwwWWwwkwwk', '...kkwwkkrwkk', '.........rkyy'
    ],
    flutters: [
        '...k.....rr..', '..kwk...krrk.', '..kwwk.kwwwk.', 'k.kwwwkwwkwyy', 'wkkwWwkwwwrk.', 'wwkwWWwwwwk..', 'kwwwWWwwwk...', '.kwwwwwwwk...', '..kkwwwkk....', '....kkk......'
    ],
    sits: [ // it has been a long night for her as well
        '.............', '.............', '.............', '.........rr..', 'k.......krrk.', 'wk.....kwwwk.', 'wwkkkkkwkkwyy', 'kwwwWWwwwwrk.', '.kwwWWWwwwk..', '..kkkkkkkk...'
    ]
};
const LYING = [...HEN.stands].reverse();
const HEN_COLOURS = { k: '#000000', w: rgb([7, 7, 6]), W: rgb([5, 4, 3]), r: rgb([7, 0, 0]), y: rgb([7, 5, 0]) };
const HEN_WIDE = 13;
const ROUND = { walk: 2.2, peck: 1.5, far: 15 }; // s, s, px

/** Where she is after so many seconds between two places: { x, left, pecks }. She turns round at both ends. */
export function henAt(time, from, to) {
    const span = Math.max(1, to - from);
    const long = ROUND.walk + ROUND.peck;
    const round = Math.floor(time / long);
    const t = time - round * long;
    const way = (round + Math.min(1, t / ROUND.walk)) * ROUND.far;
    const at = way % (span * 2);
    const back = at > span || (at === span && t < ROUND.walk);
    return { x: Math.round(from + (back ? span * 2 - at : at)), left: back, pecks: t > ROUND.walk };
}

/** Just her, wherever she is: `kind` 'stands', 'pecks' or 'flutters', (x, ground) the middle of her feet, `step` 0 or 1. */
export function drawTheHen(ctx, x, ground, { kind = 'stands', left = false, step = 0, up = 0 } = {}) {
    const from = x - 6;
    (left ? [HEN_WIDE - 1 - 4, HEN_WIDE - 1 - 7] : [4, 7]).forEach((dx, i) => box(ctx, HEN_COLOURS.y, from + dx + (i ? step : -step), ground - 2 - up, 1, 2));
    stamp(ctx, HEN[kind], from, ground - 12 - up, HEN_COLOURS, left);
}

/** On the table, `ground` is its top. */
export function drawHen(ctx, { clock, time, doing }, from, to, ground) {
    const { x, left, pecks } = henAt(clock, from, to);
    const foot = rgb([7, 5, 0]);
    if (doing === 'nose') { // some things are too much even for her
        for (const dx of [4, 7]) box(ctx, foot, x + dx, ground - 13 + (flip(time, 3) && dx === 4 ? 1 : 0), 1, 3);
        stamp(ctx, LYING, x, ground - LYING.length, HEN_COLOURS, left);
        return;
    }
    const wild = ['party', 'pogo', 'jolt', 'duck'].includes(doing);
    const up = wild ? Math.round(Math.abs(Math.sin(time * 9)) * 9) : 0;
    const still = ['hush', 'breath', 'gasp'].includes(doing);
    const rows = wild && flip(time, 12) ? HEN.flutters : pecks && !still && !wild && flip(time, 4) ? HEN.pecks : HEN.stands;
    const step = pecks || still ? 0 : flip(clock, 6);
    const legs = left ? [HEN_WIDE - 1 - 4, HEN_WIDE - 1 - 7] : [4, 7];
    legs.forEach((dx, i) => box(ctx, foot, x + dx + (i ? step : -step), ground - 2 - up, 1, wild ? 1 : 2));
    stamp(ctx, rows, x, ground - 12 - up, HEN_COLOURS, left);
    if (wild) for (let i = 0; i < 3; i++) { // feathers
        const fall = (time * 1.2 + i * 0.4) % 1;
        box(ctx, HEN_COLOURS.w, x + 2 + i * 5 + Math.round(Math.sin(fall * 9) * 2), Math.round(ground - 18 + fall * 16), 2, 1);
    }
}

// --- Shoes, below the cloth -----------------------------------------------------------------

/** Two for every guest; `taps`: 0, or 1 for the feet that are up just now. */
export function drawShoes(ctx, guests, floor, taps) {
    guests.forEach(({ x }, i) => {
        const tone = [[2, 1, 0], [1, 1, 1], [3, 1, 0], [4, 0, 0]][i % 4];
        [1, 7].forEach((dx, foot) => {
            const up = taps && foot === i % 2 ? 1 : 0;
            box(ctx, '#000000', x + dx - 1, floor - 5 - up, 7, 4);
            box(ctx, tone, x + dx, floor - 4 - up, 5, 2);
            box(ctx, [5, 5, 5], x + dx + 1, floor - 5 - up, 3, 1); // a sock
        });
    });
}

// --- Waldi, under the cloth of the bandstand -----------------------------------------------------

const WALDI = [
    '....kkkkkkkkk....', '..kkbbbbbbbbbkk..', '.kBkbbbbbbbbbkBk.', 'kBBkbwkbbbwkbkBBk', 'kBBkbkkbbbkkbkBBk', 'kBBkbbttttt.bkBBk', 'kBBktttkkktttkBBk', '.kBkttttktttttkk.',
    '..kkttttttttkk...', '....kktrrtkk.....', '......krrk.......', '.......kk........'
];
const WALDI_COLOURS = { k: '#000000', b: rgb([5, 2, 0]), B: rgb([3, 1, 0]), t: rgb([7, 4, 1]), w: rgb([7, 7, 7]), r: rgb([7, 2, 3]) };

/** He lifts the cloth to see whether anything has fallen down. (x, floor): the middle of the gap. */
export function drawPeeper(ctx, x, floor, time, doing) {
    const t = time % 9;
    const scared = ['nose', 'jolt', 'duck', 'pogo'].includes(doing);
    const out = scared ? 0 : Math.max(0, Math.min(1, t / 0.4, (7.4 - t) / 0.4));
    const high = 5 + Math.round(out * 10);
    for (let row = 0; row < high; row++) { // the gap
        const half = Math.min(11, 3 + Math.round(row * 1.1));
        box(ctx, [0, 0, 1], x - half, floor - high + row, half * 2, 1);
        box(ctx, [6, 6, 7], x - half - 1, floor - high + row, 1, 1);
        box(ctx, [6, 6, 7], x + half, floor - high + row, 1, 1);
    }
    if (out === 0) { // only his eyes
        if (time % 2.3 > 0.15) for (const dx of [-3, 2]) box(ctx, [7, 7, 7], x + dx, floor - 4, 2, 2);
        return;
    }
    const rows = WALDI.slice(0, Math.max(1, Math.round(WALDI.length * out)));
    const pant = flip(time, 5);
    stamp(ctx, rows.length === WALDI.length ? WALDI : partOf(rows.length), x - 8, floor - rows.length + (pant && out === 1 ? 1 : 0), WALDI_COLOURS);
    if (time % 3.1 < 0.13 && out === 1) for (const dx of [-3, 2]) box(ctx, WALDI_COLOURS.b, x + dx, floor - 9 + pant, 2, 2);
}
const parts = new Map(); // the same few rows are the same object, or stamp() would paint them every time
function partOf(count) {
    if (!parts.has(count)) parts.set(count, WALDI.slice(0, count));
    return parts.get(count);
}

// --- Pinned to the cloth -----------------------------------------------------------------------------

const PICTURES = {
    teeth: ['.#########.', '#.#.#.#.#.#', '#.#.#.#.#.#', '.#########.', '...........', '.#########.', '#.#.#.#.#.#', '.#########.'],
    pig: ['...........#', '..#######.#.', '.#.......##.', '##.#......#.', '#.........#.', '.#########..', '..##....##..', '..##....##..'],
    cow: ['#..#.........', '####.........', '#.#########..', '##..##....##.', '.#.###....#.#', '.#........#.#', '.##.####.##..', '.##......##..'],
    shoe: ['####.......', '#..#.......', '#..#.......', '#..####....', '#......###.', '#.........#', '###########', '##...######'],
    boot: ['.######.', '.#....#.', '.#....#.', '.#....#.', '.#....###', '.#......#', '.########', '........'],
    goat: ['#.#.......#.', '.##......#..', '####.#####..', '###########.', '#.#########.', '#..#######..', '...#.#.#.#..', '...#.#.#.#..']
};
/** Heading, two lines, a drawing. Up to ten letters in a line. */
export const POSTERS = [
    ['LOST', 'teeth', 'STILL', 'CHEWING'], ['TOMBOLA', 'pig', '1ST PRIZE', 'ONE HALF'], ['FOR SALE', 'cow', '1 OWNER', 'LOW MILK'],
    ['FOUND', 'shoe', 'WITH FOOT', 'ASK HIAS'], ['DANCING', 'boot', 'TUESDAY', 'OR LATER'], ['MISSING', 'goat', 'ANSWERS', 'BACK']
];
export const POSTER = { w: 46, h: 37 };

export function drawPoster(ctx, x, y, poster) {
    piece(ctx, `poster ${poster}`, x - 2, y - 2, POSTER.w + 5, POSTER.h + 5, (sheet) => paintPoster(sheet, 2, 2, poster));
}

function paintPoster(ctx, x, y, [title, picture, ...lines]) {
    drawNote(ctx, x, y, POSTER.w, POSTER.h);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 6px monospace';
    ctx.fillStyle = RED_INK;
    const middle = x + (POSTER.w >> 1);
    drawText(ctx, title, middle, y + 11);
    ctx.fillStyle = INK;
    lines.forEach((line, i) => drawText(ctx, line, middle, y + 28 + i * 7));
    const rows = PICTURES[picture];
    const left = middle - (rows[0].length >> 1);
    rows.forEach((row, dy) => [...row].forEach((dot, dx) => { if (dot === '#') ctx.fillRect(left + dx, y + 13 + dy, 1, 1); }));
    ctx.restore();
}

/** A small one: two lines. */
export function drawSlip(ctx, x, y, w, slip) {
    piece(ctx, `slip ${w} ${slip}`, x - 2, y - 2, w + 5, 24, (sheet) => paintSlip(sheet, 2, 2, w, slip));
}

function paintSlip(ctx, x, y, w, [title, line]) {
    drawNote(ctx, x, y, w, 19);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 6px monospace';
    ctx.fillStyle = RED_INK;
    drawText(ctx, title, x + (w >> 1), y + 10);
    ctx.fillStyle = INK;
    drawText(ctx, line, x + (w >> 1), y + 17);
    ctx.restore();
}

/** As many places of `wide` pixels as fit between two others, evenly spread. */
export function placesIn(from, to, wide, gap = 4) {
    const count = Math.floor((to - from + gap) / (wide + gap));
    if (count < 1) return [];
    const air = (to - from - count * wide) / (count + 1);
    return Array.from({ length: count }, (_, i) => Math.round(from + air + i * (wide + air)));
}

const BARREL = 26; // what the buttons A and B cover of the cloth to either side, caption and all

/** On the cloth of the table: posters wherever no button is. `first` says with which to begin. */
export function drawPosters(ctx, first, end, y) {
    const { a } = view.buttons;
    const outside = placesIn(view.left + view.edge + 3, a - BARREL, POSTER.w);
    const inside = placesIn(a + BARREL, end - 3, POSTER.w);
    [...inside, ...outside].forEach((x, i) => drawPoster(ctx, x, y, POSTERS[(first + i) % POSTERS.length]));
    if (!inside.length && end - a - BARREL >= 20) drawSlip(ctx, end - 24, y + 10, 21, ['MASS', '8.90']);
}

export const BAND_NAME = 'DIE BLECHSCHÄDEL';
/** The band has a board of its own; next to a button it is a smaller one. */
export function drawBandName(ctx, from, y) {
    const { b } = view.buttons;
    const [long, short] = [[BAND_NAME], ['BLECH-', 'SCHÄDEL']];
    for (const lines of [long, short]) {
        const wide = Math.max(...lines.map((line) => textWidth(line, '6px monospace'))) + 9;
        const x = placesIn(from, b - 21, wide)[0] ?? placesIn(b + BARREL, view.right - view.edge - 3, wide)[0];
        if (x === undefined) continue;
        const high = 8 + lines.length * 7;
        piece(ctx, `band ${lines}`, x, y, wide, high, (sheet) => {
            box(sheet, '#000000', 0, 0, wide, high);
            box(sheet, [5, 3, 1], 1, 1, wide - 2, high - 2);
            box(sheet, [6, 4, 1], 1, 1, wide - 2, 1);
            box(sheet, [2, 1, 0], 2, 3, wide - 4, high - 6);
            sheet.textAlign = 'center';
            sheet.font = 'bold 6px monospace';
            sheet.fillStyle = rgb([7, 6, 1]);
            lines.forEach((line, i) => drawText(sheet, line, wide / 2, 10 + i * 7));
        });
        if (lines === long) drawWaySign(ctx, x + wide - 19, y + 18);
        return;
    }
}
