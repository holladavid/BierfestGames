import { drawText } from '../../render/PixelFont.js';
import { inLight } from '../../render/light.js';
import { rgb } from '../../render/palette.js';
import { box } from '../../render/woodwork.js';
import { drawMiniFlag } from '../../shared/Flags.js';
import { FULL } from './Drinker.js';

// The can. In a hand it is 8 px wide and has the colours of whoever pays for it. At the bottom of the screen it is as
// big as it feels: a spirit level while the key looks for the bubble, and then the only gauge there is, because it
// draws together the emptier it gets.

const RED = [6, 1, 1];

export const FLATTENS = 0.55;   // s from the tap to a disc on the forehead
export const TOSSES = 0.4;      // ...and over the shoulder with it

/** Main colour and its shade, from the sponsor; the house has cans without any writing on them. */
export function coloursOf(player) {
    const hex = player.sponsor?.ui_accent;
    if (!hex) return { main: [4, 5, 5], dark: [2, 3, 3] };
    const main = hex.slice(1).match(/../g).map((v) => Math.round((parseInt(v, 16) / 255) * 7));
    return { main, dark: main.map((c) => Math.max(0, c - 2)) };
}

/** `left` 1..0 of the beer: how many dents. */
const dentsAt = (left) => (left > 0.75 ? 0 : left > 0.5 ? 1 : left > 0.25 ? 2 : 3);

/**
 * In a hand; (x, y) is its middle. `how`: 'upright', 'level' (for the key), 'drinks' (tipped at the mouth), 'bottle' (the same, for
 * whoever sleeps: with a teat) or 'flat'.
 * `dir` 1: whoever holds it looks to the right.
 */
export function drawCan(ctx, player, x, y, { how = 'upright', left = 1, dir = 1 } = {}) {
    const { main, dark } = coloursOf(player);
    [x, y] = [Math.round(x), Math.round(y)];
    const dents = dentsAt(left);
    if (how === 'flat') {
        box(ctx, '#000000', x - 6, y - 2, 13, 5);
        box(ctx, [6, 6, 7], x - 5, y - 1, 11, 1);
        box(ctx, main, x - 5, y, 11, 1);
        box(ctx, dark, x - 5, y + 1, 11, 1);
        return;
    }
    if (how === 'level') {
        const half = 7 - (dents >> 1);
        box(ctx, '#000000', x - half - 1, y - 5, half * 2 + 3, 10);
        box(ctx, main, x - half, y - 4, half * 2 + 1, 8);
        box(ctx, dark, x - half, y + 2, half * 2 + 1, 2);
        box(ctx, '#FFFFFF', x - half, y - 3, half * 2 + 1, 1);
        for (const dx of [-half, half]) box(ctx, [6, 6, 7], x + dx, y - 4, 1, 8);
        return;
    }
    const lean = how === 'drinks' || how === 'bottle' ? dir : 0;
    const half = 3;
    const high = 12 - dents;
    for (let i = 0; i < high; i++) { // upright, or its top towards the nose
        const dent = dents && (i === 3 || (dents > 1 && i === 7)) ? 1 : 0;
        const at = x + (lean ? Math.round(((high / 2 - i) * lean) / 3) : 0);
        const top = y - (high >> 1) + i;
        box(ctx, '#000000', at - half - 1 + dent, top, half * 2 + 3 - dent * 2, 1);
        box(ctx, i === 0 || i === high - 1 ? [6, 6, 7] : i > 3 && i < 7 ? '#FFFFFF' : main, at - half + dent, top, half * 2 + 1 - dent * 2, 1);
        if (i && i < high - 1) box(ctx, dark, at + half - 1 - dent, top, 2, 1);
    }
    const end = lean ? Math.round((high / 2) * lean / 3) : 0;
    box(ctx, '#000000', x - half + end, y - (high >> 1) - 1, half * 2 + 1, 1);
    box(ctx, '#000000', x - half - end, y - (high >> 1) + high, half * 2 + 1, 1);
    if (how !== 'bottle') return;
    const [tx, ty] = [x - end - dir * 4, y + (high >> 1) - 2]; // rubber, and a little chewed
    box(ctx, '#000000', tx - 3, ty - 3, 6, 6);
    box(ctx, [7, 4, 2], tx - 2, ty - 2, 4, 4);
    box(ctx, [7, 6, 4], tx - 2, ty - 2, 2, 1);
}

/** The key that a house has whose door does not lock any more; (x, y) is its tip. */
export function drawKey(ctx, x, y, big = false) {
    const [bow, long] = big ? [4, 11] : [2, 6];
    box(ctx, '#000000', x - 1, y - long - 1, 4, long + 1);
    box(ctx, [7, 6, 2], x, y - long, 2, long);
    if (big) { box(ctx, '#000000', x + 2, y - 5, 4, 5); box(ctx, [7, 6, 2], x + 2, y - 4, 3, 1); box(ctx, [7, 6, 2], x + 2, y - 2, 3, 1); }
    const [cx, cy] = [x + 1, y - long - bow];
    for (let dy = -bow - 1; dy <= bow + 1; dy++) {
        const half = Math.round(Math.sqrt((bow + 1.3) ** 2 - dy * dy));
        box(ctx, '#000000', cx - half, cy + dy, half * 2, 1);
    }
    for (let dy = -bow; dy <= bow; dy++) {
        const half = Math.round(Math.sqrt((bow + 0.4) ** 2 - dy * dy));
        box(ctx, [7, 6, 2], cx - half, cy + dy, half * 2, 1);
        if (Math.abs(dy) < bow - 1 + (big ? 0 : 1)) box(ctx, '#000000', cx - (big ? 2 : 1), cy + dy, big ? 4 : 1, 1);
    }
}

// --- As big as it feels ------------------------------------------------------------------------------

export const BIG = { w: 74, h: 21, y: 175 };
const GLASS = { from: 15, h: 9, y: 6 };     // where one can see into it
const HALF = (BIG.w - GLASS.from * 2) >> 1;

/**
 * Lying on its side; (x, y) is its top left corner as long as it is full.
 * @param {object} state
 * @param {number} state.left 1..0
 * @param {number|null} [state.bubble] -1..1 while the key is looking for it
 * @param {number|null} [state.hole] how good it has become, 0..1; `at`: where it was stabbed, -1..1
 * @param {boolean} [state.flat]
 * @param {number} [state.shakes] px
 */
export function drawBigCan(ctx, player, x, y, { left, bubble = null, at = 0, hole = null, flat = false, shakes = 0, hidden = false, time = 0 }) {
    if (hidden) { // behind the back it is dark
        inLight(ctx, 'night', () => drawBigCan(ctx, player, x, y, { left, bubble, at, hole, flat, shakes, time }));
        return;
    }
    const { main, dark } = coloursOf(player);
    const shrunk = flat ? 0 : Math.round((1 - left) * 20);
    const middle = x + (BIG.w >> 1) + shakes;
    if (flat) { // and that was that
        box(ctx, '#000000', middle - 15, y + 13, 31, 8);
        box(ctx, [6, 6, 7], middle - 14, y + 14, 29, 2);
        box(ctx, main, middle - 14, y + 16, 29, 2);
        box(ctx, dark, middle - 14, y + 18, 29, 2);
        for (const dx of [-9, -2, 6]) box(ctx, '#000000', middle + dx, y + 15, 1, 3);
        return;
    }
    const half = (BIG.w - shrunk) >> 1;
    const folds = Math.round(shrunk / 5);
    for (let dx = -half; dx < half; dx++) { // column by column, with a fold wherever air is missing
        const edge = half - Math.abs(dx + 0.5);
        const round = edge < 1 ? 3 : edge < 3 ? 1 : 0;
        const fold = folds && Math.abs((Math.abs(dx) % 9) - 4) < 1 + (folds > 2 ? 1 : 0) && edge > 4 ? Math.min(3, folds) : 0;
        const inset = round + fold;
        box(ctx, '#000000', middle + dx, y + inset, 1, BIG.h - inset * 2);
        const metal = edge < 4;
        box(ctx, metal ? [6, 6, 7] : fold ? dark : main, middle + dx, y + inset + 1, 1, BIG.h - inset * 2 - 2);
        box(ctx, metal ? [4, 4, 5] : dark, middle + dx, y + BIG.h - inset - 5, 1, 4);
        if (!fold) box(ctx, '#FFFFFF', middle + dx, y + inset + 2, 1, 1);
    }
    for (const dx of [-half, half - 1]) box(ctx, '#000000', middle + dx, y + 3, 1, BIG.h - 6);

    const wide = Math.max(8, HALF - (shrunk >> 1));
    const glass = y + GLASS.y;
    box(ctx, '#000000', middle - wide - 1, glass - 1, wide * 2 + 2, GLASS.h + 2);
    if (bubble !== null || hole === null || left > 0.985) {
        box(ctx, [7, 5, 0], middle - wide, glass, wide * 2, GLASS.h);
        box(ctx, [7, 6, 2], middle - wide, glass + 1, wide * 2, 2);
        box(ctx, [6, 3, 0], middle - wide, glass + GLASS.h - 2, wide * 2, 2);
    } else { // what is left of it: liquid gold, and foam on top
        const level = Math.round(left * (GLASS.h - 1));
        box(ctx, [2, 1, 0], middle - wide, glass, wide * 2, GLASS.h);
        if (level) {
            box(ctx, [7, 5, 0], middle - wide, glass + GLASS.h - level, wide * 2, level);
            for (let dx = -wide; dx < wide; dx += 2) box(ctx, [7, 7, 5], middle + dx, glass + GLASS.h - level - ((dx + Math.floor(time * 6)) % 4 === 0 ? 1 : 0), 2, 1);
        }
    }
    const reach = wide - 5;
    if (bubble !== null) {
        const bx = middle + Math.round(bubble * reach);
        box(ctx, [6, 3, 0], bx - 5, glass + 1, 10, 6);
        box(ctx, [7, 7, 6], bx - 4, glass + 1, 8, 5);
        box(ctx, '#FFFFFF', bx - 3, glass + 2, 2, 2);
        for (const dx of [-6, 5]) box(ctx, '#000000', middle + dx, glass, 1, GLASS.h); // like on a real one
    }
    if (hole !== null && bubble === null) { // a hole is a hole, but some are where the edge is
        const hx = middle + Math.round(at * reach * 0.9);
        box(ctx, '#000000', hx - 2, y + BIG.h - 6, 5, 4);
        box(ctx, hole > 0.75 ? [7, 6, 1] : hole > 0.4 ? [7, 3, 0] : RED, hx - 2, y + BIG.h - 7, 5, 1);
    }
}

/** The label: whose it is. */
export function drawLabel(ctx, player, x, y, side) {
    const at = side ? x + BIG.w - 12 : x + 1;
    if (player.sponsor) drawMiniFlag(ctx, player.sponsor, at, y - 9);
    ctx.font = '6px monospace';
    ctx.textAlign = side ? 'right' : 'left';
    ctx.fillStyle = '#000000';
    const [tx, ty] = [side ? at - 3 : at + 14, y - 3];
    const name = player.name.slice(0, 10);
    ctx.fillStyle = player.sponsor?.ui_accent || rgb([6, 6, 6]);
    drawText(ctx, name, tx, ty, BIG.w - 16);
    ctx.textAlign = 'left';
}

export { FULL };
