import { rgb } from '../../render/palette.js';

// What front.js and quirks.js draw the front view with. All coordinates were laid out for
// feet at y = 172 and the middle at x = 158.

export const CX = 158;
export const FEET = 172;
export const BLACK = '#000000';
export const WHITE = rgb([7, 7, 7]);

export const shift = (color, by) => color.map((v) => Math.max(0, Math.min(7, v + by)));
export const isPale = ([r, g, b]) => r + g + b >= 15;

export function rect(ctx, color, x, y, w, h) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
}

/** A filled rectangle with a black rim. */
export function box(ctx, color, x, y, w, h) {
    rect(ctx, BLACK, x - 1, y - 1, w + 2, h + 2);
    rect(ctx, color, x, y, w, h);
}

/** A filled circle with a black rim. */
export function ball(ctx, color, cx, cy, r) {
    for (let dy = -r - 1; dy <= r + 1; dy++) {
        const rim = Math.floor(Math.sqrt(Math.max(0, (r + 1.4) ** 2 - dy * dy)));
        rect(ctx, BLACK, cx - rim, cy + dy, rim * 2 + 1, 1);
    }
    for (let dy = -r; dy <= r; dy++) {
        const half = Math.floor(Math.sqrt((r + 0.4) ** 2 - dy * dy));
        rect(ctx, color, cx - half, cy + dy, half * 2 + 1, 1);
    }
}

/** A line of square dots, `size` wide, with a black rim. */
export function stick(ctx, color, x0, y0, x1, y1, size = 1) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (const [paint, grow] of [[BLACK, 1], [color, 0]]) {
        for (let i = 0; i <= steps; i++) {
            const x = Math.round(x0 + ((x1 - x0) * i) / steps);
            const y = Math.round(y0 + ((y1 - y0) * i) / steps);
            rect(ctx, paint, x - grow, y - grow, size + grow * 2, size + grow * 2);
        }
    }
}
