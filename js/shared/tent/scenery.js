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

/** Canvas in broad stripes that meet in the middle, dithered into the dark; y 24 to 100. */
export function canvasRoof(box) {
    for (let y = 24; y < 100; y++) {
        for (let x = 0; x < 320; x += 1) {
            const ray = Math.floor((Math.atan2(x - 160, y + 60) * 26) + 40) % 2;
            const dark = y > 66 && (x + y) % 2 === 0;
            box(dark ? [1, 0, 1] : ray ? [4, 3, 2] : [2, 2, 3], x, y, 1, 1);
        }
    }
    box([2, 1, 0], 0, 39, 320, 3); // the ridge beam
    box([4, 2, 0], 0, 39, 320, 1);
}

export function post(box, x, top, bottom) {
    box([1, 0, 0], x - 1, top, 6, bottom - top);
    box([3, 1, 0], x, top, 4, bottom - top);
    box([4, 2, 0], x, top, 1, bottom - top);
}

/** Pennants in blue and white, and a garland of hops on the beam. */
export function bunting(box) {
    for (let x = 0; x < 320; x += 16) {
        const colour = (x / 16) % 2 ? [7, 7, 7] : [1, 4, 7];
        [[0, 24, 16, 4], [2, 28, 12, 3], [4, 31, 8, 3], [6, 34, 4, 2]].forEach(([dx, y, w, h]) => box(colour, x + dx, y, w, h));
    }
    for (let x = 0; x < 320; x++) {
        const y = 41 + Math.round(Math.abs(Math.sin((x * Math.PI) / 40)) * 3);
        box(x % 3 ? [0, 3, 1] : [2, 5, 1], x, y, 1, 2 + (x % 2));
    }
}

/** The boards of the stage, from `top` down. */
export function stageFloor(box, top) {
    box([4, 2, 0], 0, top, 320, 200 - top);
    box([6, 4, 1], 0, top, 320, 2);
    for (let y = top + 7; y < 200; y += 8) box([3, 1, 0], 0, y, 320, 1);
    for (let x = 12; x < 320; x += 42) box([3, 1, 0], x, top + 2, 1, 5);
}

/** A table edge with a cloth of blue and white lozenges hanging from it. */
export function tableCloth(box, x, y, w, h) {
    box([0, 0, 0], x, y, w, h);
    box([6, 4, 1], x, y + 1, w, 1);
    box([4, 2, 0], x, y + 2, w, 2);
    box([1, 2, 5], x, y + 5, w, h - 7);
    for (let dx = 0; dx < w; dx++) {
        for (let dy = 5; dy < h - 2; dy++) {
            const [u, v] = [Math.abs(((x + dx) % 12) - 6), Math.abs(((dy - 5) % 14) - 7)];
            if (u * 1.25 + v < 6.3) box([4, 5, 6], x + dx, y + dy, 1, 1);
        }
    }
    for (let dx = 0; dx < w; dx++) box([0, 1, 3], x + dx, y + 5 + ((x + dx) % 2), 1, 1); // shadow of the edge
}
