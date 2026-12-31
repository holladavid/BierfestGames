import { rgb } from '../render/palette.js';
import { painted } from '../render/painted.js';
import { halo } from '../render/raster.js';
import { box } from '../render/woodwork.js';

/**
 * The red lantern, for whoever comes last. It hung on the last carriage of the train once, so that everybody could see
 * where the train ends. It really burns.
 */
const REACH = 21;
const glows = [REACH - 3, REACH].map((reach) => painted(REACH * 2 + 1, REACH * 2 + 1, (ctx) => halo(ctx, REACH, REACH, [[reach, [7, 1, 0], 4], [Math.round(reach * 0.62), [7, 2, 1], 2]])));

/** (x, y) is where it hangs from; it swings by `swing` px. */
export function drawLantern(ctx, x, y, time, swing = 0) {
    const flicker = Math.floor(time * 9) % 5 === 0 ? 1 : 0;
    const left = Math.round(x) - 5 + Math.round(swing);
    ctx.drawImage(glows[flicker ? 0 : 1](), left + 5 - REACH, y + 11 - REACH);
    box(ctx, '#000000', left + 3, y, 5, 1);                       // the handle
    box(ctx, '#000000', left + 2, y + 1, 1, 3);
    box(ctx, '#000000', left + 8, y + 1, 1, 3);
    box(ctx, '#000000', left + 1, y + 3, 9, 3);                   // the roof
    box(ctx, [4, 4, 5], left + 2, y + 4, 7, 1);
    box(ctx, '#000000', left, y + 6, 11, 11);                     // red glass
    box(ctx, [6, 0, 0], left + 1, y + 6, 9, 10);
    box(ctx, [7, 2, 1], left + 3, y + 8, 5, 7);
    box(ctx, [7, 6, 1], left + 4, y + 10 - flicker, 3, 4 + flicker); // the flame
    box(ctx, [7, 7, 5], left + 5, y + 12, 1, 2);
    box(ctx, rgb([7, 4, 3]), left + 1, y + 7, 1, 7);
    box(ctx, '#000000', left - 1, y + 16, 13, 3);                 // the foot
    box(ctx, [4, 4, 5], left, y + 17, 11, 1);
    for (let i = 0; i < 2; i++) {                                 // smoke, and it does not smell of roses
        const t = (time * 0.7 + i * 0.5) % 1;
        box(ctx, t < 0.5 ? [4, 4, 4] : [5, 5, 5], left + 5 + Math.round(Math.sin(t * 7 + i) * 2), y - 2 - Math.round(t * 12), t < 0.6 ? 2 : 1, 1);
    }
}
