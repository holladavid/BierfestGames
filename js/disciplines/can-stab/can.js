import { inLight } from '../../render/light.js';
import { box } from '../../render/woodwork.js';
import { WASP, drawWasp } from './wasp.js';

// The can. In a hand it is 8 px wide and has the colours of whoever pays for it. At the bottom of the screen it is as
// big as it feels: a spirit level while the key looks for the bubble, and then the gauge. It has been sawn open for that,
// the beer in it does what beer does (pool.js), somebody swims on top (wasp.js), and it draws together the emptier it gets.

const RED = [6, 1, 1];
const clamp = (v, from, to) => Math.max(from, Math.min(to, v));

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

export const BIG = { w: 76, h: 24, y: 174 };
const GLASS = { side: 9, y: 4, h: 16 };     // somebody has sawn it open, so that one can look in
const SHRINKS = 14;                         // px from full to empty
const LEANS = 2;                            // px that one end goes down when it is at the mouth
const BUBBLES = 9;

/** How far the right end hangs down, for Pool.js: towards whoever drinks. */
export const leansFor = (side, up) => (side ? 1 : -1) * LEANS * up;

/**
 * Lying on its side; (x, y) is its top left corner as long as it is full.
 * @param {object} state
 * @param {number} state.left 1..0
 * @param {number|null} [state.bubble] -1..1 while the key is looking for it
 * @param {number|null} [state.hole] how good it has become, 0..1; `at`: where it was stabbed, -1..1
 * @param {boolean} [state.flat]
 * @param {number} [state.shakes] px
 * @param {import('./pool.js').default} [state.pool] what the beer in it does; `runs`: it is running out just now
 */
export function drawBigCan(ctx, player, x, y, { left, bubble = null, at = 0, hole = null, flat = false, shakes = 0, hidden = false, time = 0, pool = null, runs = false }) {
    if (hidden) { // behind the back it is dark, and two eyes are in there
        inLight(ctx, 'night', () => drawBigCan(ctx, player, x, y, { left, bubble, at, hole, flat, shakes, time, pool }));
        return;
    }
    const { main, dark } = coloursOf(player);
    const middle = x + (BIG.w >> 1) + shakes;
    if (flat) { // and that was that
        box(ctx, '#000000', middle - 15, y + 15, 31, 9);
        box(ctx, [6, 6, 7], middle - 14, y + 16, 29, 2);
        box(ctx, main, middle - 14, y + 18, 29, 3);
        box(ctx, dark, middle - 14, y + 21, 29, 2);
        for (const dx of [-9, -2, 6]) box(ctx, '#000000', middle + dx, y + 17, 1, 4);
        return;
    }
    const shrunk = Math.round((1 - left) * SHRINKS);
    const half = (BIG.w - shrunk) >> 1;
    const folds = Math.min(3, Math.round(shrunk / 4));
    const tilt = pool?.tilt ?? 0;
    const sinks = (dx) => Math.round((dx / half) * tilt);
    for (let dx = -half; dx < half; dx++) { // column by column, with a fold wherever air is missing
        const top = y + sinks(dx);
        const edge = half - Math.abs(dx + 0.5);
        const round = edge < 1 ? 4 : edge < 2 ? 2 : edge < 4 ? 1 : 0;
        const fold = folds && edge > 5 && (Math.abs(dx) + 3) % 11 < 1 + folds ? Math.min(2, folds) : 0;
        const inset = round + fold;
        const metal = edge < 5;
        box(ctx, '#000000', middle + dx, top + inset, 1, BIG.h - inset * 2);
        box(ctx, metal ? [6, 6, 7] : fold ? dark : main, middle + dx, top + inset + 1, 1, BIG.h - inset * 2 - 2);
        box(ctx, metal ? [4, 4, 5] : dark, middle + dx, top + BIG.h - inset - 4, 1, 3);
        if (!fold && !metal) box(ctx, '#FFFFFF', middle + dx, top + inset + 1, 1, 1);
        if (Math.floor(edge) === 5) box(ctx, '#000000', middle + dx, top + 1, 1, BIG.h - 2); // the seam
    }
    const wide = half - GLASS.side;
    const level = left * (GLASS.h - 1);
    const levelled = bubble !== null || hole === null;
    for (let dx = -wide - 1; dx <= wide; dx++) drawInside(ctx, middle + dx, y + GLASS.y + sinks(dx), {
        rim: dx < -wide || dx === wide, saw: Math.abs(dx * 5) % 7 < 3 ? 1 : 0,
        beer: levelled ? GLASS.h : clamp(Math.round(level + (pool?.at((dx + wide) / (wide * 2)) ?? 0)), left > 0 ? 1 : 0, GLASS.h), foam: !levelled && left < 0.985
    });

    const reach = wide - 6;
    const hx = middle + Math.round(at * reach);
    const floor = (dx) => y + GLASS.y + GLASS.h + sinks(dx) - 1;
    if (bubble !== null) {
        const bx = middle + Math.round(bubble * reach);
        const by = y + GLASS.y + 2;
        for (const [dx, dy, w, h] of [[-4, 0, 9, 9], [-5, 1, 11, 7], [-6, 2, 13, 5]]) box(ctx, [5, 2, 0], bx + dx, by + dy, w, h);
        for (const [dx, dy, w, h] of [[-3, 1, 7, 7], [-4, 2, 9, 5], [-5, 3, 11, 3]]) box(ctx, [7, 7, 5], bx + dx, by + dy, w, h);
        box(ctx, '#FFFFFF', bx - 2, by + 2, 3, 2);
        for (const dx of [-8, 8]) box(ctx, '#000000', middle + dx, y + GLASS.y, 1, GLASS.h); // like on a real one
        return;
    }
    if (hole !== null) {
        const surface = (dx) => floor(dx) - level - (pool?.at((dx + wide) / (wide * 2)) ?? 0) + 3;
        drawBubbles(ctx, { middle, wide, time, floor, surface, from: runs ? hx - middle : null });
        if (runs && level > 4) for (let i = 0; i < 6; i++) { // everybody to the exit, please
            const t = (time * 2.4 + i / 6) % 1;
            const dx = Math.round((hx - middle) + (i % 2 ? 1 : -1) * (1 - t) * (5 + i));
            const dy = Math.round((1 - t) * Math.min(6, level - 3));
            if (Math.abs(dx) < wide) box(ctx, [7, 7, 3], middle + dx, floor(dx) - dy, 1, 2);
        }
        for (const part of [1, 2, 3]) { // like on a Mass, only that nobody has ever been cheated with this one
            const [dx, long] = [wide - 1, part === 2 ? 6 : 3];
            box(ctx, '#FFFFFF', middle + dx - long, y + GLASS.y + GLASS.h - 1 - Math.round((part / 4) * (GLASS.h - 1)) + sinks(dx), long, 1);
        }
        // a hole is a hole, but some are where the edge is
        const by = y + BIG.h - 5 + sinks(hx - middle);
        box(ctx, '#000000', hx - 3, by, 7, 4);
        box(ctx, hole > 0.75 ? [7, 6, 1] : hole > 0.4 ? [7, 3, 0] : RED, hx - 2, by, 5, 1);
        if (runs) box(ctx, [7, 6, 1], hx - 1, by + 1, 3, 4);
    }
    const size = Math.floor(half / 6);
    for (let i = 0; i < size; i++) box(ctx, '#FFFFFF', middle - wide + 3 + (i >> 1), y + GLASS.y + 2 + sinks(-wide) + size - i, 1, 1); // glass, or what they call that here
    if (left > 0 && pool) {
        const swims = Math.round((pool.float - 0.5) * 2 * (wide - 8));
        const top = y + GLASS.y + 1 + sinks(swims);
        const on = Math.round(floor(swims) - level - pool.at(pool.float)) - 5;
        const at_ = clamp(on, top, floor(swims) - WASP.h + 1);
        drawWasp(ctx, middle + swims - 6, at_, { how: on < top - 1 ? 'dives' : runs ? 'scared' : 'floats', time, looks: pool.looks });
    }
}

/** One column of what is behind the hole that somebody has sawn: tin, air, foam, and liquid gold. */
function drawInside(ctx, x, y, { rim, saw, beer, foam }) {
    if (rim) {
        box(ctx, '#000000', x, y, 1, GLASS.h);
        return;
    }
    box(ctx, '#000000', x, y - 1, 1, GLASS.h + 2);
    const air = GLASS.h - beer;
    if (air > 0) box(ctx, [2, 1, 1], x, y, 1, air);
    if (air > 3) box(ctx, [3, 2, 1], x, y + (x % 2), 1, 2);
    if (beer) {
        const top = y + air;
        box(ctx, [7, 5, 0], x, top, 1, beer);
        const light = Math.min(beer, 7);
        box(ctx, [7, 6, 1], x, top, 1, light);
        if (beer > 11 && x % 2) box(ctx, [7, 5, 0], x, top + 5, 1, 2);
        if (beer > 4) box(ctx, [6, 3, 0], x, y + GLASS.h - 3 + (x % 2), 1, 3 - (x % 2));
        if (foam) {
            const thick = Math.min(beer, 2 + ((x * 7) % 5 < 2 ? 1 : 0));
            box(ctx, '#FFFFFF', x, top, 1, thick);
            if (thick > 1) box(ctx, [7, 7, 5], x, top + thick - 1, 1, 1);
        }
    }
    if (saw) { box(ctx, [6, 6, 7], x, y - 1, 1, 1); box(ctx, [4, 4, 5], x, y + GLASS.h, 1, 1); }
}

/** Those that have always been in there, one by one; and the air that comes in where the beer goes out. */
function drawBubbles(ctx, { middle, wide, time, floor, surface, from }) {
    for (let i = 0; i < BUBBLES; i++) {
        const dx = Math.round((((i * 0.618) % 1) * 2 - 1) * (wide - 4));
        const t = (time * (0.35 + (i % 3) * 0.12) + i * 0.37) % 1;
        const [low, high] = [floor(dx) - 1, surface(dx)];
        if (low - high < 3) continue;
        box(ctx, '#FFFFFF', middle + dx + (Math.floor(t * 6) % 2), Math.round(low - (low - high) * t), 1, 1);
    }
    if (from === null) return;
    for (let i = 0; i < 3; i++) {
        const t = (time * 1.7 + i / 3) % 1;
        const dx = Math.round(from + Math.sin(t * 5 + i * 2) * 3);
        const [low, high] = [floor(dx) - 2, surface(dx)];
        if (low - high < 5 || Math.abs(dx) > wide - 3) continue;
        const by = Math.round(low - (low - high) * t);
        box(ctx, [7, 7, 5], middle + dx - 1, by - 1, 3, 3);
        box(ctx, [7, 5, 0], middle + dx, by, 1, 1);
    }
}
