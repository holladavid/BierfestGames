import { litStyle } from '../../render/light.js';
import { rgb } from '../../render/palette.js';
import { box } from '../../render/woodwork.js';

// What the fire brigade brings to the finish of the Fair Run: tablecloths from the tent, for whoever lies in the grass, and
// the barrow in which they travel. The next morning they are still there (ui/prizegiving/).

const flip = (time, pace) => Math.floor(time * pace) % 2;

function wheel(ctx, colour, x, y, r) {
    for (let dy = -r; dy <= r; dy++) {
        const half = Math.floor(Math.sqrt((r + 0.4) ** 2 - dy * dy));
        box(ctx, colour, x - half, y + dy, half * 2 + 1, 1);
    }
}

/** A tablecloth over somebody who lies there: red and white, and there is still a ring on it from a mug. */
export function drawCloth(ctx, x, y, light, { open = 1, colour = [6, 0, 1], breath = 0 } = {}) {
    const c = (tone) => litStyle(rgb(tone), light);
    const w = Math.round(20 * open);
    const [left, top] = [Math.round(x - 20), Math.round(y - 12 - breath)];
    box(ctx, '#000000', left - 1, top - 1, w + 2, 14 + breath);
    for (let dy = 0; dy < 12 + breath; dy++) for (let dx = 0; dx < w; dx += 1) box(ctx, c(((dx >> 2) + (dy >> 2)) % 2 ? colour : [7, 7, 7]), left + dx, top + dy, 1, 1);
    for (let dx = 0; dx < w; dx += 3) box(ctx, c([7, 7, 7]), left + dx, top + 12 + breath, 1, 1); // fringes
    if (w > 18) for (const [dx, dy, a, b] of [[7, 3, 5, 1], [6, 4, 1, 3], [12, 4, 1, 3], [7, 7, 5, 1]]) box(ctx, c([5, 3, 1]), left + dx, top + dy, a, b);
}

/** One wheel, and it squeaks; `x` is the middle of it. */
export function drawBarrow(ctx, x, y, light, time, load) {
    const c = (tone) => litStyle(rgb(tone), light);
    wheel(ctx, '#000000', x - 9, y - 4, 5); wheel(ctx, c([4, 4, 4]), x - 9, y - 4, 3); box(ctx, c([7, 7, 7]), x - 9 + (flip(time, 6) ? 1 : -1), y - 5, 1, 2);
    for (let i = 0; i < 9; i++) { box(ctx, '#000000', x - 13 + (i >> 1), y - 16 + i, 25 - i, 1); if (i) box(ctx, c([6, 0, 1]), x - 12 + (i >> 1), y - 16 + i, 23 - i, 1); }
    box(ctx, '#000000', x + 8, y - 8, 2, 8); box(ctx, '#000000', x + 9, y - 15, 12, 2);
    for (let i = 0; i < load; i++) { box(ctx, '#000000', x - 11, y - 19 - i * 4, 20, 4); for (let k = 0; k < 18; k++) box(ctx, c(k % 4 < 2 ? [6, 0, 1] : [7, 7, 7]), x - 10 + k, y - 18 - i * 4, 1, 2); }
}

/** What somebody wears who has been through all this: over the shoulders, like after a marathon, only with rings from mugs on it. */
export function drawCape(ctx, x, ground, light, time) {
    const c = (tone) => litStyle(rgb(tone), light);
    const blows = Math.floor(time * 9) % 4;
    for (let dy = 0; dy < 24; dy++) {
        const wide = 9 + (dy >> 1) + Math.round(Math.sin(dy * 0.32 + blows * 1.57) * 2);
        const left = x + 1 - wide;
        box(ctx, '#000000', left - 1, ground - 27 + dy, wide + 2, 1);
        for (let dx = 0; dx < wide; dx++) box(ctx, c(((dx + 40 - wide) >> 2) + (dy >> 2) & 1 ? [6, 0, 1] : [7, 7, 7]), left + dx, ground - 27 + dy, 1, 1);
    }
    for (let dx = 0; dx < 20; dx += 3) box(ctx, c([7, 7, 7]), x - 19 + dx, ground - 3, 1, 2);
}
