import { rgb } from '../../render/palette.js';

// At every table there is one, and here it is in the can. She has brought her own swimming ring and stays on top of
// the beer wherever that is, which makes her the only fuel gauge in the village that can sting. When the can is flat
// she has long been sitting on the next one.

const COLOURS = { k: [0, 0, 0], y: [7, 6, 0], w: [7, 7, 7], b: [5, 6, 7], r: [7, 1, 1], g: [2, 2, 3] };
const paint = Object.fromEntries(Object.entries(COLOURS).map(([key, colour]) => [key, rgb(colour)]));

/** Looking to the right. In the ring, twice for her wings; and in the air. */
const RING = [
    ['...bww..k..k.', '..bwwbw..kk..', '..kwwbkkkkyk.', '.kykyykykywk.', 'kkykyykykyyk.', '.krrwwwrrrwwk', '.krrwwwrrrwwk', '..kkkkkkkkkk.'],
    ['.........k..k', '.bwww....kk..', '.bwwwbkkkkyk.', '.kykyykykywk.', 'kkykyykykyyk.', '.krrwwwrrrwwk', '.krrwwwrrrwwk', '..kkkkkkkkkk.']
];
const DIVES = ['..........gg.', '..........g..', '..kkkkkkkkgk.', '.kykyykykwwk.', 'kkykyykykyyk.', '.krrwwwrrrwwk', '.krrwwwrrrwwk', '..kkkkkkkkkk.']; // under water one needs a snorkel
const FLIES = [
    ['..bww..k..k..', '.bwwbw..kk...', '..bwwkkkkkk..', '.kykyykykywk.', 'kkykyykykyyk.', '..kkkkkkkkk..', '...k..k..k...', '.............'],
    ['.......k..k..', '........kk...', '..kkkkkkkkk..', '.kykbwwykywk.', 'kkykwwwbkyyk.', '..kkbwwkkkk..', '...k..k..k...', '.............']
];
export const WASP = { w: 13, h: 8 };

const flip = (time, pace) => Math.floor(time * pace) % 2;

/** (x, y) is the top left corner. `how`: 'floats', 'dives', 'flies' or 'sits'. */
export function drawWasp(ctx, x, y, { how = 'floats', time = 0, looks = 1 } = {}) {
    const piece = how === 'flies' ? FLIES[flip(time, 24)] : how === 'sits' ? FLIES[flip(time, 0.7) && flip(time, 9)] : how === 'dives' ? DIVES : RING[flip(time, how === 'scared' ? 18 : 1.6)];
    piece.forEach((row, dy) => {
        for (let dx = 0; dx < WASP.w; dx++) {
            const key = row[looks < 0 ? WASP.w - 1 - dx : dx];
            if (key === '.') continue;
            ctx.fillStyle = paint[key];
            ctx.fillRect(x + dx, y + dy, 1, 1);
        }
    });
}
