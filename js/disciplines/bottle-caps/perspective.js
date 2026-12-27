import { HALF, LONG } from './Table.js';

// The table as one sees it who stands at its end: far away, where they flick, it is 108 px wide, and at
// the edge in front 200. Whatever lies on it gets bigger on the way.

const FAR = { half: 54, y: 92 };
const NEAR = { half: 100, y: 168 };
const DEPTH = (1 - FAR.half / NEAR.half) / LONG;
export const MIDDLE = 160;
export const TOP = FAR.y;
export const EDGE = NEAR.y;

/**
 * Where a point of the table is on the screen: { x, y, size }. `size` is 1 at the edge in front, and
 * times 200 it is the pixels of a metre across; along the table a metre is `along` pixels.
 */
export function project(x, z) {
    const half = FAR.half / (1 - DEPTH * z);
    return {
        x: MIDDLE + (x / HALF) * half,
        y: FAR.y + ((half - FAR.half) / (NEAR.half - FAR.half)) * (NEAR.y - FAR.y),
        size: half / NEAR.half,
        along: ((NEAR.y - FAR.y) / (NEAR.half - FAR.half)) * ((FAR.half * DEPTH) / (1 - DEPTH * z) ** 2)
    };
}

/** Half the width of the table on the row `y`. */
export const halfAt = (y) => FAR.half + ((y - FAR.y) / (NEAR.y - FAR.y)) * (NEAR.half - FAR.half);

/** Paints a round thing that lies flat, row by row: fill(y, from, wide). */
export function disc(x, z, r, fill) {
    const { x: cx, y: cy, size, along } = project(x, z);
    const [rx, ry] = [r * size * 200, r * along];
    for (let dy = -Math.ceil(ry); dy <= Math.ceil(ry); dy++) {
        const part = 1 - (dy / (ry + 0.35)) ** 2;
        if (part <= 0) continue;
        const half = Math.round(rx * Math.sqrt(part));
        fill(Math.round(cy) + dy, Math.round(cx) - half, half * 2 + 1);
    }
}
