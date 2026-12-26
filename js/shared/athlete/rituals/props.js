import { rgb } from '../../../render/palette.js';
import { drawText, textWidth } from '../../../render/PixelFont.js';
import { BLACK, CX, FEET, WHITE, ball, box, rect } from '../frontPixels.js';

// Time and things for the rituals. Coordinates are those of front.js: the middle of the figure
// at CX, its feet at FEET. `front` of a ritual moves up and down with the head, because some heads
// are higher than others (builds.js): whatever falls to the ground there falls to frame.floor.

/** Where the ground is for whoever is being drawn just now; set by drawScene() in index.js. */
export const frame = { floor: FEET };

/** 0 before `from`, 1 after `to`, and the way in between. */
export const span = (t, from, to) => Math.max(0, Math.min(1, (t - from) / (to - from)));
export const ease = (p) => p * p * (3 - 2 * p);
/** There between `a` and `b`, and `soft` seconds of coming and going. */
export const during = (t, a, b, soft = 0.15) => ease(span(t, a, a + soft)) * (1 - ease(span(t, b - soft, b)));
/** 0, 1, 0, 1, ... `pace` times a second. */
export const flip = (t, pace) => Math.floor(t * pace) % 2;
/** Up and down again once within `length` seconds from `from`: 0..1. */
export const hump = (t, from, length) => Math.sin(span(t, from, from + length) * Math.PI);
/** From one point to the next: [[time, x, y], ...]. */
export function path(t, points) {
    const next = points.findIndex(([at]) => at > t);
    if (next === 0) return { x: points[0][1], y: points[0][2] };
    if (next < 0) return { x: points.at(-1)[1], y: points.at(-1)[2] };
    const [[t0, x0, y0], [t1, x1, y1]] = [points[next - 1], points[next]];
    const p = ease(span(t, t0, t1));
    return { x: Math.round(x0 + (x1 - x0) * p), y: Math.round(y0 + (y1 - y0) * p) };
}

/** What somebody says, to the right of the head; `y` moves it up or down. */
export function say(ctx, text, { x = CX + 14, y = 88, colour = BLACK, small = false } = {}) {
    ctx.save();
    ctx.font = small ? '7px monospace' : 'bold 8px monospace';
    ctx.textAlign = 'left';
    const wide = textWidth(text, ctx.font) + 7;
    rect(ctx, BLACK, x, y, wide + 2, 15);
    rect(ctx, BLACK, x - 3, y + 9, 5, 7);
    rect(ctx, WHITE, x + 1, y + 1, wide, 13);
    rect(ctx, WHITE, x - 2, y + 10, 4, 3);
    ctx.fillStyle = colour;
    drawText(ctx, text, x + 5, y + 11);
    ctx.restore();
}

/** A gleam: four rays that grow and go; age 0..1. */
export function ting(ctx, x, y, age, size = 5) {
    if (age <= 0 || age >= 1) return;
    const reach = Math.round(Math.sin(age * Math.PI) * size);
    rect(ctx, WHITE, x - reach, y, reach * 2 + 1, 1);
    rect(ctx, WHITE, x, y - reach, 1, reach * 2 + 1);
    rect(ctx, rgb([7, 7, 3]), x - 1, y - 1, 3, 3);
}

/** `count` dots flying out of (x, y) and falling down again; age in seconds. */
export function burst(ctx, x, y, age, { count = 12, speed = 40, fall = 90, size = 2, colours = [WHITE], seconds = 0.8, up = 0 } = {}) {
    if (age < 0 || age > seconds) return;
    for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.2;
        const pace = speed * (0.6 + ((i * 7) % 5) * 0.15);
        const px = x + Math.cos(angle) * pace * age;
        const py = Math.min(frame.floor - 1, y + (Math.sin(angle) * pace - up) * age + fall * age * age);
        rect(ctx, colours[i % colours.length], Math.round(px), Math.round(py), i % 3 ? size : 1, i % 3 ? size : 1);
    }
}

/** A cloud of round puffs that drifts by (dx, dy) and thins out; age 0..1. */
export function cloud(ctx, x, y, age, colours, { dx = 16, dy = -10, size = 6, puffs = 4 } = {}) {
    if (age <= 0 || age >= 1) return;
    for (let i = 0; i < puffs; i++) {
        const t = Math.max(0, age - i * 0.09);
        if (t <= 0) continue;
        const r = Math.max(1, Math.round(size * Math.min(1, t * 4) * (1 - t * 0.7)));
        const [px, py] = [Math.round(x + dx * t + ((i * 5) % 7) - 3), Math.round(y + dy * t - ((i * 3) % 5))];
        for (let row = -r; row <= r; row++) {
            const half = Math.floor(Math.sqrt((r + 0.4) ** 2 - row * row));
            for (let k = -half; k <= half; k++) { // thinner and thinner: a dither that opens
                if (age > 0.75 ? (px + k + (py + row) * 2) % 4 === 0 : age < 0.45 || (px + k + py + row) % 2 === 0) rect(ctx, colours[i % colours.length], px + k, py + row, 1, 1);
            }
        }
    }
}

/** A mark for something that hurts, or hits: short strokes round a point. */
export function crack(ctx, x, y, age, colour = rgb([7, 7, 3])) {
    if (age < 0 || age > 0.3) return;
    const far = 3 + Math.round(age * 16);
    for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2 + 0.4;
        for (let k = 0; k < 3; k++) rect(ctx, colour, Math.round(x + Math.cos(angle) * (far + k)), Math.round(y + Math.sin(angle) * (far + k)), 1, 1);
    }
}

/** A note, a Z, a number: one line in small letters with a black rim. */
export function mark(ctx, text, x, y, colour, font = 'bold 8px monospace') {
    ctx.save();
    ctx.font = font;
    ctx.textAlign = 'center';
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        ctx.fillStyle = BLACK;
        drawText(ctx, text, x + dx, y + dy);
    }
    ctx.fillStyle = colour;
    drawText(ctx, text, x, y);
    ctx.restore();
}

export function rose(ctx, x, y, turn = 0) {
    const red = rgb([6, 0, 1]);
    const leaf = rgb([1, 5, 1]);
    const [dx, dy] = [[0, 1], [1, 0], [0, -1], [-1, 0]][((turn % 4) + 4) % 4];
    rect(ctx, BLACK, x + Math.min(0, dx * 9) - 1, y + Math.min(0, dy * 9) - 1, Math.abs(dx * 9) + 3, Math.abs(dy * 9) + 3);
    rect(ctx, leaf, x + Math.min(0, dx * 9), y + Math.min(0, dy * 9), Math.abs(dx * 9) + 1, Math.abs(dy * 9) + 1);
    rect(ctx, leaf, x + dx * 5 + dy, y + dy * 5 + dx, 2, 2);
    ball(ctx, red, x, y, 2);
    rect(ctx, rgb([7, 3, 4]), x - 1, y - 1, 2, 1);
}

/** The cushion Sepp's chair has always wanted; (x, y) is the middle of its bottom. */
export function cushion(ctx, x, y, w, h) {
    const [left, top] = [Math.round(x - w / 2), Math.round(y - h)];
    box(ctx, rgb([6, 0, 1]), left, top, w, h);
    rect(ctx, rgb([7, 3, 3]), left + 1, top, w - 2, 1);
    rect(ctx, rgb([4, 0, 0]), left, top + h - 1, w, 1);
    for (let i = 4; i < w - 3; i += 6) if (h > 3) rect(ctx, rgb([7, 6, 1]), left + i, top + (h >> 1), 2, 1);
    for (const at of [left - 3, left + w]) rect(ctx, rgb([7, 6, 1]), at, top + h - 2, 3, 3);
}

/** An old yellow country bus, 66 x 27, its wheels on the ground. */
export function bus(ctx, x, time) {
    const y = FEET - 29 - (Math.floor(time * 10) % 2);
    const [yellow, dark] = [rgb([7, 5, 0]), rgb([5, 3, 0])];
    box(ctx, yellow, x, y, 62, 23);
    box(ctx, yellow, x + 60, y + 9, 7, 14);
    rect(ctx, rgb([7, 7, 3]), x, y, 62, 1);
    rect(ctx, dark, x, y + 16, 67, 2);
    rect(ctx, dark, x, y + 21, 67, 2);
    for (let i = 0; i < 4; i++) {
        rect(ctx, BLACK, x + 4 + i * 14, y + 4, 11, 9);
        rect(ctx, rgb([4, 6, 7]), x + 5 + i * 14, y + 5, 9, 7);
        if (i < 3) { // the passengers do not look up
            rect(ctx, rgb([[6, 4, 3], [4, 2, 1], [7, 5, 3]][i]), x + 8 + i * 14, y + 8, 3, 4);
            rect(ctx, rgb([[3, 1, 0], [1, 1, 1], [5, 5, 5]][i]), x + 8 + i * 14, y + 7, 3, 2);
        }
    }
    rect(ctx, rgb([7, 7, 5]), x + 64, y + 14, 3, 3);
    for (const wheel of [x + 13, x + 50]) {
        ball(ctx, rgb([2, 2, 2]), wheel, FEET - 5, 4);
        rect(ctx, rgb([5, 5, 5]), wheel - 1, FEET - 6, 3, 3);
    }
}
