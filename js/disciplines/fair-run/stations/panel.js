import { plate } from '../../../render/plate.js';
import { box, grain, grainAt } from '../../../render/woodwork.js';
import { dithered } from '../../../shared/fair/backdrop.js';

// A station from close up: a frame in the middle of the picture, while the fair goes on around it. Out there somebody
// is as tall as a mug, in here one sees the foam on the nose.

export const PANEL = { x: 62, y: 46, w: 196, h: 126 };
/** Where the feet are of whoever stands in front: below the frame, because they are closer than that. */
export const FEET = PANEL.y + PANEL.h + 14;

/** s that it takes to open. */
export const OPENS = 0.16;

/** The inside of a stall: `paint(ctx)` with (0, 0) at the top left of the frame, lit by its lamp. */
export const inside = (paint) => plate(PANEL.w, PANEL.h, (ctx) => ctx.lamp(() => paint(ctx)));

/** Boards in warm light, darker towards the corners. */
export function boards(ctx, [dark, light], every = 14) {
    for (let y = 0; y < PANEL.h; y++) for (let x = 0; x < PANEL.w; x++) {
        const far = Math.hypot((x - PANEL.w / 2) / 120, (y - 34) / 96);
        box(ctx, dithered(x, y, 1.45 - far * 1.35) ? light : dark, x, y, 1, 1);
    }
    for (let x = every; x < PANEL.w; x += every) box(ctx, dark, x, 0, 1, PANEL.h);
    grain(ctx, 0, 5, PANEL.w, PANEL.h - 10, [light, dark], 7);
}

/** An awning across the top, seen from below. */
export function valance(ctx, [a, b]) {
    for (let x = 0; x < PANEL.w; x++) {
        const deep = 9 + Math.round(Math.abs(Math.sin((x / 14) * Math.PI)) * 4);
        box(ctx, '#000000', x, 0, 1, deep + 1);
        box(ctx, Math.floor(x / 14) % 2 ? a : b, x, 0, 1, deep);
    }
}

/** `age`: s since it is open. Bulbs round the edge of the frame take turns. */
export function drawPanel(ctx, { picture, age, time, lamps, clipped }) {
    const { x, y, w, h } = PANEL;
    const high = Math.max(6, Math.round((h * Math.ceil(Math.min(1, age / OPENS) * 4)) / 4)); // it opens in four steps, like a shutter
    box(ctx, '#000000', x - 5, y - 5, w + 10, high + 10);
    box(ctx, [6, 4, 2], x - 4, y - 4, w + 8, high + 8);
    box(ctx, [4, 2, 1], x - 2, y - 2, w + 4, high + 4);
    box(ctx, '#000000', x - 1, y - 1, w + 2, high + 2);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, high);
    ctx.clip();
    ctx.drawImage(picture(), x, y);
    clipped();
    ctx.restore();
    const count = Math.floor((w + 8) / 9);
    for (let i = 0; i <= count; i++) {
        const on = lamps && (i + Math.floor(time * 5)) % 3 !== 0;
        for (const [by, k] of [[y - 4, 0], [y + high + 2, 1]]) box(ctx, on ? [[7, 6, 1], [7, 2, 1], [2, 6, 2]][(i + k) % 3] : [3, 2, 1], x - 3 + i * 9, by, 2, 2);
    }
}

/** Something round that has a rim. */
export function ball(ctx, colour, x, y, r, rim = '#000000') {
    for (const [grow, c] of [[1, rim], [0, colour]]) {
        const s = r + grow;
        for (let dy = -Math.ceil(s); dy <= Math.ceil(s); dy++) {
            const half = Math.floor(Math.sqrt(Math.max(0, (s + 0.3) ** 2 - dy * dy)));
            if (Math.abs(dy) <= s) box(ctx, c, Math.round(x) - half, Math.round(y) + dy, half * 2 + 1, 1);
        }
    }
}

/** Shelves with something on them, for the walls: `draw(ctx, x, y, n)`. */
export function shelf(ctx, y, every, draw, { from = 8, to = PANEL.w - 8, skip = () => false } = {}) {
    box(ctx, '#000000', from - 6, y, to - from + 12, 4);
    box(ctx, [6, 4, 2], from - 5, y + 1, to - from + 10, 2);
    for (let x = from, n = 0; x < to; x += every, n++) if (!skip(x)) draw(ctx, x + Math.round(grainAt(x, y) * 2), y, n);
}
