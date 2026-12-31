import { painted } from '../../render/painted.js';
import { box } from '../../render/woodwork.js';
import { drawText } from '../../render/PixelFont.js';
import { SPOTS } from '../ceremonyStage.js';
import { CLOTHS, check } from './covers.js';

/** The podium from further away, as it is seen by whoever marches in, pulls or dances in front of it. */
export const SMALL = { x: SPOTS[0].x - 46, y: 124, w: 92, h: 32, winner: { x: SPOTS[0].x, y: 125 } };
const PARTS = [{ x: 0, w: 31, top: 10, rank: 1 }, { x: 31, w: 31, top: 1, rank: 0 }, { x: 62, w: 30, top: 14, rank: 2 }];
const partAt = (x) => PARTS.findLast((part) => x >= part.x);

/** Below tablecloths: nobody shall see a number. */
const covered = painted(SMALL.w, SMALL.h, (ctx) => {
    const top = (x) => partAt(Math.max(0, Math.min(SMALL.w - 1, x))).top;
    for (let x = 0; x < SMALL.w; x++) {
        const ends = x === 0 || x === SMALL.w - 1;
        const from = top(x) + (ends ? 1 : 0);
        const hem = SMALL.h - 2 - (Math.floor(x / 6) % 2);
        for (let y = from; y < hem; y++) {
            const edge = y === from || y === hem - 1 || ends || top(x - 1) > y || top(x + 1) > y;
            const fold = x % 13 === 6 && y > from + 6;
            box(ctx, edge ? '#000000' : check(CLOTHS[partAt(x).rank], x * 1.5, y * 1.5, fold), x, y, 1, 1);
        }
    }
});

const METALS = [[[7, 7, 3], [7, 5, 0], [5, 3, 0]], [[7, 7, 7], [5, 5, 6], [3, 3, 4]], [[7, 5, 2], [5, 3, 1], [3, 1, 0]]];
/** And later, when everybody knows. */
const open = painted(SMALL.w, SMALL.h, (ctx) => {
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    for (const { x, w, top, rank } of [PARTS[0], PARTS[2], PARTS[1]]) {
        const [light, front, shade] = METALS[rank];
        box(ctx, '#000000', x, top, w, SMALL.h - top);
        box(ctx, front, x + 1, top + 1, w - 2, SMALL.h - top - 2);
        box(ctx, light, x + 1, top + 1, w - 2, 2);
        box(ctx, shade, x + w - 3, top + 3, 2, SMALL.h - top - 4);
        ctx.fillStyle = '#000000';
        drawText(ctx, String(rank + 1), x + (w >> 1) + 1, top + 14);
    }
});

export const drawSmallPodium = (ctx, { hidden = false } = {}) => ctx.drawImage((hidden ? covered : open)(), SMALL.x, SMALL.y);
