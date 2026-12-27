/**
 * The parts the tent is built of, for whoever puts up a stage in it: the contests
 * (Festzelt.js) and the jury (shared/judges/stage.js). All of them paint once, into a
 * `painted` picture.
 */
import { rgb } from '../../render/palette.js';

/** box(colour, x, y, w, h) on a context. */
export const boxOn = (ctx) => (colour, x, y, w, h) => {
    ctx.fillStyle = rgb(colour);
    ctx.fillRect(x, y, w, h);
};

// `from` and `to` are the first and the last x to fill: the stage is 0 to 320, and there may be
// wings on both sides of it (render/view.js).

/** The rest that is never negative: patterns have to go on to the left of 0. */
const mod = (a, n) => ((a % n) + n) % n;

/** Canvas in broad stripes that meet in the middle, dithered into the dark; y 24 to 100. In the evening, if nobody says otherwise. */
export function canvasRoof(box, from = 0, to = 320, { stripes: [bright, plain] = [[4, 3, 2], [2, 2, 3]], shade = [1, 0, 1] } = {}) {
    for (let y = 24; y < 100; y++) {
        for (let x = from; x < to; x += 1) {
            const ray = Math.floor((Math.atan2(x - 160, y + 60) * 26) + 40) % 2;
            const dark = y > 66 && (x + y) % 2 === 0;
            box(dark ? shade : ray ? bright : plain, x, y, 1, 1);
        }
    }
    box([2, 1, 0], from, 39, to - from, 3); // the ridge beam
    box([4, 2, 0], from, 39, to - from, 1);
}

export function post(box, x, top, bottom) {
    box([1, 0, 0], x - 1, top, 6, bottom - top);
    box([3, 1, 0], x, top, 4, bottom - top);
    box([4, 2, 0], x, top, 1, bottom - top);
}

/** Pennants in blue and white, and a garland of hops on the beam. */
export function bunting(box, from = 0, to = 320) {
    for (let x = Math.floor(from / 16) * 16; x < to; x += 16) {
        const colour = (x / 16) % 2 ? [7, 7, 7] : [1, 4, 7];
        [[0, 24, 16, 4], [2, 28, 12, 3], [4, 31, 8, 3], [6, 34, 4, 2]].forEach(([dx, y, w, h]) => box(colour, x + dx, y, w, h));
    }
    for (let x = from; x < to; x++) {
        const y = 41 + Math.round(Math.abs(Math.sin((x * Math.PI) / 40)) * 3);
        box(x % 3 ? [0, 3, 1] : [2, 5, 1], x, y, 1, 2 + mod(x, 2));
    }
}

/** The boards of the stage, from `top` down. */
export function stageFloor(box, top, from = 0, to = 320) {
    box([4, 2, 0], from, top, to - from, 200 - top);
    box([6, 4, 1], from, top, to - from, 2);
    for (let y = top + 7; y < 200; y += 8) box([3, 1, 0], from, y, to - from, 1);
    for (let x = from + mod(12 - from, 42); x < to; x += 42) box([3, 1, 0], x, top + 2, 1, 5);
}

/** A table edge with a cloth of blue and white lozenges hanging from it. */
export function tableCloth(box, x, y, w, h) {
    box([0, 0, 0], x, y, w, h);
    box([6, 4, 1], x, y + 1, w, 1);
    box([4, 2, 0], x, y + 2, w, 2);
    box([1, 2, 5], x, y + 5, w, h - 7);
    for (let dx = 0; dx < w; dx++) {
        for (let dy = 5; dy < h - 2; dy++) {
            const [u, v] = [Math.abs(mod(x + dx, 12) - 6), Math.abs(((dy - 5) % 14) - 7)];
            if (u * 1.25 + v < 6.3) box([4, 5, 6], x + dx, y + dy, 1, 1);
        }
    }
    for (let dx = 0; dx < w; dx++) box([0, 1, 3], x + dx, y + 5 + mod(x + dx, 2), 1, 1); // shadow of the edge
}
