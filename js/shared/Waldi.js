import { box } from '../render/woodwork.js';
import { at } from './trickSounds.js';

const [COAT, DARK, TAN] = [[5, 2, 0], [3, 1, 0], [7, 4, 1]];

/**
 * Waldi, the dachshund, on a stage. (x, y): the ground under his front paws. He looks to the left unless `flip`;
 * `step` 0 or 1, `down` px that the nose is lower, `eager` seconds of wagging, `ears` px that they fly.
 */
export function drawWaldi(ctx, x, y, { flip = false, step = 0, down = 0, eager = 0, ears = 0 }) {
    const at = (colour, dx, dy, w, h) => box(ctx, colour, Math.round(flip ? x - dx - w : x + dx), Math.round(y + dy), w, h);
    const boxed = (colour, dx, dy, w, h) => { at('#000000', dx - 1, dy - 1, w + 2, h + 2); at(colour, dx, dy, w, h); };
    const wag = eager ? Math.floor(eager * 14) % 2 : 0;
    boxed(COAT, 24, -12 - wag * 2, 2, 5); // the tail
    at(COAT, 25 + wag, -14 - wag, 2, 3);
    [[2, step], [5, 1 - step], [19, 1 - step], [22, step]].forEach(([dx, up], i) => boxed(i % 2 ? DARK : COAT, dx, -4 - up, 2, 4));
    boxed(COAT, 0, -10, 25, 6);       // as long as he is
    at(DARK, 2, -10, 22, 1);
    at(TAN, 1, -5, 20, 1);
    boxed([6, 0, 1], 0, -11, 2, 5);   // the collar
    at([7, 6, 0], 0, -6, 2, 2);
    const hy = -17 + down;
    boxed(COAT, -8, hy, 8, 7);
    boxed(TAN, -13, hy + 3, 6, 3);
    at('#000000', -14, hy + 2, 2, 2); // the nose
    at('#FFFFFF', -6, hy + 1, 2, 2);
    at('#000000', -6, hy + 2, 1, 1);
    boxed(DARK, -3 + ears, hy + 1 - ears, 3, 8 - ears * 2);
    if (eager && !down) at([7, 2, 3], -11, hy + 6, 2, 3); // and the tongue
}

const dry = { echo: 0 };

/** Twice, and he means it. */
export function playBark(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    for (const start of [0, 0.22]) {
        [620, 780, 520].forEach((freq, i) => synth.playTone(freq, now + start + i * 0.028, 0.035, 0.26, 0, 'lead', null, 0, dry));
        synth.playNoise(now + start, 0.09, 0.26, null, 1200, 'bandpass', 1.4);
    }
}
