import { painted } from '../../render/painted.js';
import { drawMug } from '../../shared/Mug.js';
import { pretzel } from '../../shared/tent/hangings.js';
import { drawMedal } from '../medals.js';

const prize = painted(37, 31, (ctx) => ctx.drawImage(pretzel()(), 0, 0));

/** Fewer than three players: nobody shall say that a place on this podium was left empty. (x, y) is where it stands, `chest` how far up a medal hangs. */
export const STANDING = [null,
    { draw: (ctx, x, y) => drawMug(ctx, x - 7, y - 18, false), chest: 7 },
    { draw: (ctx, x, y) => ctx.drawImage(prize(), x - 18, y - 29), chest: 11 }
];

/** One of them with its medal: fair is fair. */
export function drawPrize(ctx, rank, x, y, time) {
    if (!STANDING[rank]) return;
    STANDING[rank].draw(ctx, x, y);
    drawMedal(ctx, x, y - STANDING[rank].chest, rank, time);
}
