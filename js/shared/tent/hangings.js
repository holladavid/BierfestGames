import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { litPainted } from '../../render/light.js';
import { STAGE, view } from '../../render/view.js';

// What hangs from the beam where the tent goes on beside the stage: gingerbread hearts with a
// kind word in icing, and pretzels.

const BEAM = 42;
const HALF = 19;    // pixels a piece needs to either side of its ribbon
const PLACES = [28, 77]; // from the edge of the stage outwards; the jury has a post between them
const [CRUST, DOUGH, ICING, RED] = [rgb([3, 1, 0]), rgb([5, 3, 1]), rgb([7, 7, 7]), rgb([7, 0, 2])];

const put = (ctx, colour, x, y, w, h) => {
    ctx.fillStyle = colour;
    ctx.fillRect(x, y, w, h);
};

const HEART = { w: 37, h: 31 };
/** Inside a heart that is `grow` pixels larger than the dough. */
const inHeart = (x, y, grow = 0) => {
    const [u, v] = [(x - 18) / (13.8 + grow), (17 - y) / (11.4 + grow)];
    return (u * u + v * v - 1) ** 3 - u * u * v ** 3 <= 0;
};

const gingerbread = (words, icing) => litPainted(HEART.w, HEART.h, (ctx) => {
    for (let y = 0; y < HEART.h; y++) {
        for (let x = 0; x < HEART.w; x++) {
            if (!inHeart(x, y, 2)) continue;
            const rim = !inHeart(x, y, 0.6);
            const seam = !rim && !inHeart(x, y, -1.4);
            const colour = rim ? '#000000' : seam ? ((x + y) % 3 ? icing : ICING) : !inHeart(x, y, -2.6) ? CRUST : DOUGH;
            put(ctx, colour, x, y, 1, 1);
        }
    }
    ctx.font = '6px monospace';
    ctx.textAlign = 'center';
    const top = words.length > 1 ? 14 : 16; // first line; a small red heart goes below the last
    words.forEach((word, i) => {
        ctx.fillStyle = CRUST;
        drawText(ctx, word, 19, top + 1 + i * 7);
        ctx.fillStyle = ICING;
        drawText(ctx, word, 19, top + i * 7);
    });
    const y = top + words.length * 7 - 5;
    [[16, 0, 2, 1], [19, 0, 2, 1], [16, 1, 5, 1], [17, 2, 3, 1], [18, 3, 1, 1]].forEach(([x, dy, w, h]) => put(ctx, RED, x, y + dy, w, h));
});

// One half of a pretzel: from the thick belly at the bottom around the loop, through the knot and
// down to the end of the arm. The other half is its mirror image.
const STRAND = [[18, 25], [26, 24], [32, 18], [32, 9], [27, 4], [21, 6], [17, 12], [12, 18], [9, 23]];
export const pretzel = () => litPainted(HEART.w, HEART.h, (ctx) => {
    const along = ([first, last], mirrored, colour, size, dy = 0) => STRAND.slice(first + 1, last + 1).forEach(([x1, y1], n) => {
        const i = first + n;
        const [x0, y0] = STRAND[i];
        const thick = size + (i === 0 && size > 1 ? 1 : 0);
        for (let step = 0; step <= 12; step++) {
            const [x, y] = [x0 + ((x1 - x0) * step) / 12, y0 + ((y1 - y0) * step) / 12];
            const [px, py] = [Math.round(mirrored ? 36 - x : x) - (thick >> 1), Math.round(y) - (thick >> 1) + dy];
            put(ctx, colour, px + (thick > 2 ? 1 : 0), py, thick - (thick > 2 ? 2 : 0), thick);
            put(ctx, colour, px, py + (thick > 2 ? 1 : 0), thick, thick - (thick > 2 ? 2 : 0));
        }
    });
    const sides = [false, true];
    const [loop, arm] = [[0, 5], [5, 8]];
    const dough = (part, halves) => [['#000000', 6, 0], [rgb([5, 2, 0]), 4, 0], [rgb([7, 4, 1]), 1, -1]]
        .forEach(([colour, size, dy]) => halves.forEach((half) => along(part, half, colour, size, dy)));
    dough(loop, sides);
    sides.forEach((half) => dough(arm, [half])); // one arm crosses over the other
    [[28, 21], [32, 13], [25, 4], [8, 21], [4, 13], [11, 4], [15, 25], [21, 25]].forEach(([x, y]) => put(ctx, ICING, x, y, 1, 1)); // salt
});

const PIECES = {
    left: [gingerbread(['I MOG', 'DI'], rgb([7, 5, 6])), pretzel()],
    right: [gingerbread(['PROST'], rgb([5, 6, 7])), pretzel()]
};

/** They sway a little, and a lot when the tent does. */
export function drawHangings(ctx, time, lively = false) {
    PLACES.filter((out) => view.wing >= out + HALF - 5).forEach((place, n) => {
        // clear of the edge and of the camera, as far as that is possible
        const out = Math.max(HALF + 3, Math.min(place, view.wing - view.edge - HALF));
        for (const side of ['left', 'right']) {
            const x = Math.round(side === 'left' ? -out : STAGE.width + out);
            const swing = Math.sin(time * (lively ? 6 : 1.4) + n * 1.9 + (side === 'left' ? 0 : 1)) * (lively ? 3 : 1);
            const top = BEAM + 7 + n * 4;
            for (let y = BEAM; y < top + 5; y++) {
                put(ctx, RED, x + Math.round((swing * (y - BEAM)) / (top - BEAM)), y, 1, 1);
            }
            ctx.drawImage(PIECES[side][n](), x - 18 + Math.round(swing), top);
        }
    });
}
