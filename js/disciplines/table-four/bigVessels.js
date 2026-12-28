import { box } from '../../render/woodwork.js';

// What is drunk, seen as whoever drinks sees it: big, close, and unfortunately full. 32 px high, `x` its middle, `top` its rim.
// `left` 1..0 is what is left, `slosh` -1..1 how the surface leans, `time` makes the bubbles rise.

const [GOLD, LIGHT, DEEP] = [[7, 5, 0], [7, 7, 3], [6, 3, 0]];
const FOAM = [7, 7, 7];

/** Rows of a drink in a glass: `half(dy)` px to each side of the middle, from `first` to `last`. */
function fill(ctx, x, top, [first, last], half, { left, slosh = 0, time = 0, tones: [main, light, deep], foam = null, off = 0 }) {
    const surface = first + (last - first + 1) * (1 - left);
    for (let dy = Math.floor(surface) - 1; dy <= last; dy++) {
        if (dy < first) continue;
        const w = half(dy);
        const mid = x + (typeof off === 'function' ? off(dy) : off);
        for (let dx = -w; dx <= w; dx++) {
            const line = surface + (slosh * dx) / 9;
            if (dy < line) continue;
            const deepness = dy - line;
            const tone = foam && deepness < 3 ? foam : deepness < 1 ? light : dx > w - 3 ? deep : dx < -w + 3 && dx > -w ? light : main;
            box(ctx, tone, mid + dx, top + dy, 1, 1);
        }
    }
    for (let i = 0; i < 5; i++) { // bubbles
        const dy = last - (Math.floor(time * 11 + i * 9) % Math.max(4, last - first));
        const dx = [-5, 2, -1, 4, -3][i];
        if (dy > surface + 4 && Math.abs(dx) < half(dy) - 1) box(ctx, light, x + (typeof off === 'function' ? off(dy) : off) + dx, top + dy, 1, 1);
    }
}

function walls(ctx, x, top, h, half, colour, off = () => 0) {
    for (let dy = 0; dy < h; dy++) {
        const w = half(dy);
        const mid = x + off(dy);
        box(ctx, '#000000', mid - w - 2, top + dy, w * 2 + 5, 1);
        box(ctx, colour, mid - w - 1, top + dy, w * 2 + 3, 1);
        box(ctx, [2, 2, 3], mid - w, top + dy, w * 2 + 1, 1);
    }
}

const DRAWS = {
    /** A small dark beer and a corn schnapps, in one hand. Hannover has thought about this for four hundred years. */
    lage(ctx, x, top, state) {
        const beer = (dy) => 10 - (dy > 26 ? 1 : 0);
        box(ctx, '#000000', x - 21, top - 1, 25, 34);
        walls(ctx, x - 9, top, 32, beer, [5, 6, 7]);
        fill(ctx, x - 9, top, [2, 28], beer, { ...state, tones: [GOLD, LIGHT, DEEP], foam: FOAM });
        box(ctx, [6, 7, 7], x - 18, top + 4, 1, 20);
        const corn = () => 5;
        box(ctx, '#000000', x + 3, top - 1, 15, 17); // and above it the small one
        walls(ctx, x + 10, top, 15, corn, [6, 7, 7]);
        fill(ctx, x + 10, top, [3, 12], corn, { ...state, tones: [[5, 7, 7], [7, 7, 7], [4, 6, 7]] });
    },
    /** A block of ice that has seen more beer than the glass has. */
    tumbler(ctx, x, top, state) {
        const half = (dy) => 12 - (dy >> 3);
        box(ctx, '#000000', x - 14, top - 1, 29, 1);
        walls(ctx, x, top, 32, half, [5, 6, 7]);
        fill(ctx, x, top, [2, 29], half, { ...state, tones: [GOLD, LIGHT, DEEP], foam: FOAM });
        const swims = Math.min(17, 1 + Math.round((1 - state.left) * 22));
        box(ctx, [3, 5, 6], x - 6, top + swims, 12, 11);
        box(ctx, [5, 7, 7], x - 5, top + swims + 1, 10, 9);
        box(ctx, '#FFFFFF', x - 5, top + swims + 1, 5, 2);
        for (let i = 0; i < 5; i++) box(ctx, [4, 6, 7], x - 3 + i, top + swims + 8 - i, 2, 1);
        for (let i = 0; i < 4; i++) box(ctx, [6, 7, 7], x - 14 + (i % 2), top + 6 + i * 6, 1, 2); // cold outside, too
    },
    /** It has no feet, for a reason. */
    kantsi(ctx, x, top, state) {
        const off = (dy) => Math.round((dy / 31) ** 2.2 * 26) - 14;
        const half = (dy) => Math.max(1, Math.round(13 * (1 - (dy / 33) ** 1.7)));
        for (let dy = 0; dy < 32; dy++) {
            const [w, mid] = [half(dy), x + off(dy)];
            box(ctx, '#000000', mid - w - 3, top + dy, w * 2 + 7, 1);
            box(ctx, dy < 4 ? [6, 6, 7] : [5, 3, 1], mid - w - 2, top + dy, w * 2 + 5, 1);
            box(ctx, dy < 4 ? [7, 7, 7] : [7, 5, 2], mid - w - 2, top + dy, 2, 1);
            box(ctx, [2, 1, 0], mid - w, top + dy, w * 2 + 1, 1);
        }
        for (let i = 0; i < 5; i++) box(ctx, [4, 4, 5], x - 26 + i * 6, top + 1, 2, 2); // a pattern in the silver
        fill(ctx, x, top, [4, 30], half, { ...state, tones: [[5, 0, 2], [7, 2, 3], [3, 0, 1]], off });
    },
    /** One mouthful. She has a song that is longer. */
    shot(ctx, x, top, state) {
        const half = (dy) => (dy < 16 ? 8 - (dy >> 2) : dy < 26 ? 1 : 7);
        box(ctx, '#000000', x - 10, top + 2, 21, 1);
        for (let dy = 0; dy < 28; dy++) {
            const w = half(dy);
            box(ctx, '#000000', x - w - 2, top + 3 + dy, w * 2 + 5, 1);
            box(ctx, [6, 7, 7], x - w - 1, top + 3 + dy, w * 2 + 3, 1);
            if (dy < 16) box(ctx, [2, 2, 3], x - w, top + 3 + dy, w * 2 + 1, 1);
        }
        fill(ctx, x, top + 3, [2, 14], half, { ...state, tones: [[7, 6, 3], [7, 7, 7], [6, 5, 1]] });
    },
    /** Four boards and no nail. He knows who has made it: himself. */
    masu(ctx, x, top, state) {
        box(ctx, '#000000', x - 24, top + 3, 49, 28);
        box(ctx, [7, 5, 2], x - 23, top + 4, 47, 26);
        box(ctx, [2, 1, 0], x - 19, top + 6, 39, 13);
        fill(ctx, x, top, [6, 18], () => 19, { ...state, tones: [[5, 6, 7], [7, 7, 7], [4, 5, 6]] });
        box(ctx, [7, 6, 4], x - 23, top + 4, 47, 1);
        for (const [dy, tone] of [[20, [7, 6, 4]], [21, [6, 4, 1]], [25, [6, 4, 1]], [28, [5, 3, 1]]]) box(ctx, tone, x - 23, top + dy, 47, 1);
        for (let i = 0; i < 3; i++) for (const side of [-23, 19]) box(ctx, [5, 3, 1], x + side, top + 5 + i * 8, 4, 4); // how the boards hold on to each other
        box(ctx, [7, 7, 7], x - 23, top + 4, 6, 2); // salt on the corner
    }
};

export const drawBigVessel = (ctx, name, x, top, state) => DRAWS[name](ctx, x, top, state);
