// The drawing tools of the judges: a 72x72 cell of palette slots, shapes, hand drawn
// stamps, and layers that get their own dark rim, so that an arm stands out against the
// body behind it. No canvas, no DOM: the same code runs under `node --test`.

export const W = 72;
export const H = 72;

// 9-bit colours. Slot 0 is transparent.
export const COLORS = {
    ink: [0, 0, 0], white: [7, 7, 7], silver: [6, 6, 6], grey: [5, 5, 5], slate: [3, 3, 4],
    skin: [7, 5, 3], shade: [6, 4, 2], light: [7, 6, 4], deep: [5, 3, 1], blush: [7, 3, 2],
    ruddy: [7, 4, 2], nose: [7, 1, 1], noseLight: [7, 4, 3],
    red: [6, 0, 1], redDark: [4, 0, 0], redLight: [7, 2, 2], lip: [7, 0, 2],
    ginger: [7, 3, 0], gingerDark: [5, 1, 0], gingerLight: [7, 5, 1],
    blonde: [7, 6, 2], blondeLight: [7, 7, 5], blondeDark: [6, 4, 0],
    gold: [7, 6, 1], goldDark: [5, 4, 0], beer: [7, 5, 0], beerDark: [6, 3, 0], beerLight: [7, 6, 1], beerGlint: [7, 7, 5],
    green: [0, 4, 1], greenDark: [0, 2, 0], greenLight: [1, 6, 2],
    blue: [3, 5, 7], navy: [1, 2, 4], sky: [6, 7, 7],
    brown: [4, 2, 0], brownDark: [2, 1, 0], brownLight: [5, 3, 1],
    velvet: [5, 0, 1], velvetDark: [3, 0, 0], velvetLight: [7, 1, 2],
    violet: [4, 2, 5]
};

const NAMES = Object.keys(COLORS);
export const SLOT = Object.fromEntries(NAMES.map((name, i) => [name, i + 1]));
export const nameOf = (slot) => NAMES[slot - 1] ?? '';
export const colorOf = (slot) => (slot && NAMES[slot - 1] ? COLORS[NAMES[slot - 1]] : null);

export const createLayer = () => new Uint8Array(W * H);

export function px(buf, x, y, color) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= W || iy < 0 || iy >= H) return;
    buf[iy * W + ix] = SLOT[color] ?? 0;
}

export const get = (buf, x, y) => (x < 0 || x >= W || y < 0 || y >= H ? 0 : buf[y * W + x]);

export function rect(buf, x, y, w, h, color) {
    for (let dy = 0; dy < h; dy++) {
        for (let dx = 0; dx < w; dx++) px(buf, x + dx, y + dy, color);
    }
}

export function ellipse(buf, cx, cy, rx, ry, color) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
        for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
            const nx = (x - cx) / (rx + 0.35);
            const ny = (y - cy) / (ry + 0.35);
            if (nx * nx + ny * ny <= 1) px(buf, x, y, color);
        }
    }
}

/** A filled polygon, given as [[x, y], ...]. */
export function poly(buf, points, color) {
    const ys = points.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
        const cuts = [];
        points.forEach(([x0, y0], i) => {
            const [x1, y1] = points[(i + 1) % points.length];
            const at = y + 0.01;
            if ((y0 <= at && y1 > at) || (y1 <= at && y0 > at)) {
                cuts.push(x0 + ((at - y0) / (y1 - y0)) * (x1 - x0));
            }
        });
        cuts.sort((a, b) => a - b);
        for (let i = 0; i + 1 < cuts.length; i += 2) {
            for (let x = Math.round(cuts[i]); x <= Math.round(cuts[i + 1]); x++) px(buf, x, y, color);
        }
    }
}

/** A thick round stroke from one point to another: arms, fingers, locks of hair. */
export function capsule(buf, x0, y0, x1, y1, r0, color, r1 = r0) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const length = dx * dx + dy * dy || 1;
    const reach = Math.max(r0, r1) + 1;
    for (let y = Math.floor(Math.min(y0, y1) - reach); y <= Math.ceil(Math.max(y0, y1) + reach); y++) {
        for (let x = Math.floor(Math.min(x0, x1) - reach); x <= Math.ceil(Math.max(x0, x1) + reach); x++) {
            const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / length));
            const r = r0 + (r1 - r0) * t;
            if ((x - x0 - dx * t) ** 2 + (y - y0 - dy * t) ** 2 <= (r + 0.3) ** 2) px(buf, x, y, color);
        }
    }
}

/** Recolour what is already there, for shading and patterns: paint(x, y) names a colour or null. */
export function tint(buf, match, paint) {
    for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
            if (buf[y * W + x] !== SLOT[match]) continue;
            const color = paint(x, y);
            if (color) buf[y * W + x] = SLOT[color];
        }
    }
}

/**
 * A hand drawn piece: one string per row, one letter per pixel, `legend` names the
 * colour of each letter, '.' stays empty. `flip` mirrors it.
 */
export function stamp(buf, rows, x, y, legend, flip = false) {
    rows.forEach((row, dy) => {
        for (let dx = 0; dx < row.length; dx++) {
            const letter = row[flip ? row.length - 1 - dx : dx];
            if (letter !== '.') px(buf, x + dx, y + dy, legend[letter]);
        }
    });
}

/** Puts a layer on the picture, with a rim of its own unless `rim` is null. */
export function paste(picture, layer, rim = 'ink') {
    const dark = rim ? SLOT[rim] : 0;
    // only the pixels of the layer do any work: this runs for every part of every picture
    for (let i = 0; i < layer.length; i++) {
        const slot = layer[i];
        if (!slot) continue;
        picture[i] = slot;
        if (!dark) continue;
        const x = i % W;
        if (x > 0 && !layer[i - 1]) picture[i - 1] = dark;
        if (x < W - 1 && !layer[i + 1]) picture[i + 1] = dark;
        if (i >= W && !layer[i - W]) picture[i - W] = dark;
        if (i < W * (H - 1) && !layer[i + W]) picture[i + W] = dark;
    }
}

/** Draws into a fresh layer with `draw(layer)` and puts it on the picture. */
export function part(picture, draw, rim = 'ink') {
    const layer = createLayer();
    draw(layer);
    paste(picture, layer, rim);
}

/** Moves everything in a layer, for breathing and nodding. */
export function shift(layer, dx, dy) {
    if (!dx && !dy) return layer;
    const moved = createLayer();
    for (let y = Math.max(0, dy); y < Math.min(H, H + dy); y++) {
        const from = (y - dy) * W;
        for (let x = Math.max(0, dx); x < Math.min(W, W + dx); x++) moved[y * W + x] = layer[from + x - dx];
    }
    return moved;
}

/** Lets a whole picture keel over to the left and go down: `step` 1, 2, 3... */
export function keel(layer, step) {
    const fallen = createLayer();
    const drop = step * step * 3;
    for (let y = drop; y < H; y++) {
        const from = (y - drop) * W;
        const lean = Math.round((H - (y - drop)) * step * 0.07);
        for (let x = 0; x < W - lean; x++) fallen[y * W + x] = layer[from + x + lean];
    }
    return fallen;
}

/** A part that always looks the same for the same `key`: drawn once, then only pasted. */
export function still(cache, key, draw) {
    let layer = cache.get(key);
    if (!layer) {
        layer = createLayer();
        draw(layer);
        cache.set(key, layer);
    }
    return layer;
}
