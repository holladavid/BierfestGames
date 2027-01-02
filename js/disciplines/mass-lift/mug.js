import { rgb } from '../../render/palette.js';
import { poured } from '../../render/occasion.js';
import { heart } from '../../shared/trickArt.js';

// The Mass: a litre of beer behind dimpled glass. The glass follows the hand, the beer
// stays level, and the foam rides on the waves.

const WIDE = 18;
const TALL = 21;
const RIM = -11;            // of the glass, from the middle of the fist
const put = (ctx, colour, x, y, w, h) => {
    ctx.fillStyle = colour;
    ctx.fillRect(x, y, w, h);
};
const [GLASS, EDGE, SHINE] = [rgb([3, 4, 5]), rgb([5, 6, 6]), rgb([7, 7, 7])];
const GOLDS = [rgb([7, 5, 0]), rgb([6, 3, 0]), rgb([7, 7, 3])]; // beer, the shade in it, and the light
const [FOAM, SHADE] = [rgb([7, 7, 7]), rgb([7, 6, 4])];

/** Where the middle of the beer's surface is, from the middle of the fist. */
export const surfaceOf = (mass) => ({ x: 14, y: Math.round(RIM + 3 + (1 - mass.level) * 15) });

/**
 * (x, y) is the middle of the fist on the handle. mass: level 0..1, wave, phase, foam (what
 * stands above the rim), heart, kissed, snow; tilt: pixels up or down across the glass.
 */
export function drawMass(ctx, x, y, mass, tilt = 0, time = 0) {
    const [BEER, DEEP, LIGHT] = GOLDS.map(poured);
    // the handle
    put(ctx, '#000000', x - 2, y - 8, 9, 16);
    put(ctx, EDGE, x - 1, y - 7, 7, 14);
    put(ctx, SHINE, x - 1, y - 7, 6, 1);
    put(ctx, '#000000', x + 1, y - 4, 4, 8);

    const left = x + 5;
    const surface = y + surfaceOf(mass).y;
    for (let i = 0; i < WIDE; i++) {
        const top = y + RIM + Math.round((i - WIDE / 2) * tilt);
        put(ctx, '#000000', left + i, top - 1, 1, TALL + 3);
        if (i === 0 || i === WIDE - 1) continue;
        put(ctx, GLASS, left + i, top, 1, TALL - 1);
        const ripple = Math.sin(i * 0.55 + mass.phase) * mass.wave * 1.5 + Math.sin(i * 0.9 - mass.phase * 0.7) * mass.wave * 0.7;
        const beer = Math.max(top + 2, Math.min(top + TALL - 3, surface + Math.round(ripple)));
        put(ctx, i > 12 ? DEEP : BEER, left + i, beer, 1, top + TALL - 1 - beer);
        if (i === 3 || i === 4) put(ctx, LIGHT, left + i, beer + 2, 1, Math.max(0, top + TALL - 5 - beer));
        for (let dimple = top + 8; dimple < top + TALL - 3; dimple += 5) { // the dimples of the glass
            if (i % 5 === 2 && dimple > beer + 1) put(ctx, LIGHT, left + i, dimple, 1, 1);
            if (i % 5 === 3 && dimple > beer + 1) put(ctx, DEEP, left + i, dimple + 1, 1, 2);
        }
        const bubble = (i * 7 + Math.floor(time * 14 + i * 5)) % 16;
        if (i % 4 === 1 && bubble < top + TALL - 4 - beer) put(ctx, LIGHT, left + i, top + TALL - 3 - bubble, 1, 1);
        put(ctx, FOAM, left + i, beer - 2, 1, 4);
        if (i % 4 === 2) put(ctx, SHADE, left + i, beer + 1, 1, 1);
        put(ctx, EDGE, left + i, top + TALL - 1, 1, 2);
        if (i % 6 === 1) put(ctx, SHINE, left + i, top + TALL - 1, 1, 1);
    }
    crown(ctx, left, y + RIM, mass, tilt, time);
}

/** Everything that stands above the rim: foam while it is full, a heart, snow. */
function crown(ctx, left, rim, mass, tilt, time) {
    const full = mass.level > 0.93;
    const high = Math.round(mass.foam * 5) + (full ? 2 : 0);
    const dy = (i) => Math.round((i - WIDE / 2) * tilt);
    if (high > 0) {
        for (let i = -1; i < WIDE + 1; i++) {
            const puff = high + (Math.sin(i * 0.9 + mass.phase * 0.4) > 0.1 ? 1 : 0) - (i < 1 || i > WIDE - 2 ? 1 : 0);
            put(ctx, '#000000', left + i, rim - puff - 1 + dy(i), 1, 1);
            put(ctx, FOAM, left + i, rim - puff + dy(i), 1, puff + 2);
            if (i % 5 === 1) put(ctx, SHADE, left + i, rim + dy(i), 1, 2);
        }
    }
    if (mass.foam > 0.4) { // running down the outside
        [[1, 9], [7, 13], [15, 7]].forEach(([i, length]) => put(ctx, FOAM, left + i, rim, 2, Math.round(length * Math.min(1, mass.foam))));
    }
    if (mass.heart > 0) { // drawn in the foam by love itself
        const grown = mass.heart > 3.7 ? 1 : 2;
        heart(ctx, left + 9 - Math.round(3.5 * grown), rim - 8 - grown * 5 + Math.round(Math.sin(time * 5)), { size: grown });
    }
    if (mass.kissed) { // Gertrud was here
        const red = rgb([7, 0, 3]);
        [[5, 9, 3], [10, 9, 3], [4, 10, 10], [6, 12, 6]].forEach(([dx, dy2, w]) => put(ctx, red, left + dx, rim + dy2, w, 1));
        put(ctx, red, left + 5, rim + 11, 2, 1);
        put(ctx, red, left + 11, rim + 11, 2, 1);
    }
    if (mass.snow > 0) {
        const cap = Math.round(mass.snow * 7);
        for (let row = 0; row < cap; row++) {
            const half = 9 - Math.round(row * 0.9);
            put(ctx, '#000000', left + 8 - half, rim - 3 - row, half * 2 + 2, 1);
            put(ctx, row === 1 ? rgb([5, 6, 7]) : FOAM, left + 9 - half, rim - 3 - row, half * 2, 1);
        }
    }
}
