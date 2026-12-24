// A square cell of palette slots and the few primitives the figures are built from.
// No canvas, no DOM: the same code runs in the game and under `node --test`.

export const CELL = 48;

export function createCell() {
    return new Uint8Array(CELL * CELL);
}

export function px(buf, x, y, color) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= CELL || iy < 0 || iy >= CELL) return;
    buf[iy * CELL + ix] = color;
}

export function fillRect(buf, x, y, w, h, color) {
    const x0 = Math.round(x);
    const y0 = Math.round(y);
    for (let dy = 0; dy < h; dy++) {
        for (let dx = 0; dx < w; dx++) {
            px(buf, x0 + dx, y0 + dy, color);
        }
    }
}

export function line(buf, x0, y0, x1, y1, thickness, color) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    const r = Math.floor(thickness / 2);
    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const cx = x0 + (x1 - x0) * t;
        const cy = y0 + (y1 - y0) * t;
        for (let dy = -r; dy <= r; dy++) {
            for (let dx = -r; dx <= r; dx++) {
                if (thickness === 2 && (dx > 0 || dy > 0)) continue;
                px(buf, cx + dx, cy + dy, color);
            }
        }
    }
}

/** A dark rim around everything drawn so far. */
export function outline(buf, color) {
    const out = new Uint8Array(buf);
    for (let y = 0; y < CELL; y++) {
        for (let x = 0; x < CELL; x++) {
            const at = y * CELL + x;
            if (buf[at]) continue;
            if ((x > 0 && buf[at - 1]) || (x < CELL - 1 && buf[at + 1]) ||
                (y > 0 && buf[at - CELL]) || (y < CELL - 1 && buf[at + CELL])) {
                out[at] = color;
            }
        }
    }
    return out;
}
