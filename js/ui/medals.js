/** The medals of the ceremony: a round piece of metal on a ribbon, with a glint now and then. */
import { rgb } from '../render/palette.js';

// For first, second, third: light, metal, shade
const METALS = [
    { l: rgb([7, 7, 4]), m: rgb([7, 6, 0]), d: rgb([6, 3, 0]) },
    { l: rgb([7, 7, 7]), m: rgb([5, 6, 6]), d: rgb([3, 3, 4]) },
    { l: rgb([7, 5, 2]), m: rgb([6, 3, 0]), d: rgb([3, 1, 0]) }
];
const DISC = ['..kkk..', '.klmmk.', 'klmlmdk', 'kmlmddk', 'kmmdddk', '.kmddk.', '..kkk..'];
const RIBBON = rgb([6, 0, 1]);
const RIBBON_SHADE = rgb([4, 0, 0]);

const GLINT_EVERY = 2.6; // seconds; it runs from first to second to third
const SWEEP = 0.32;
const STAR = 0.3;

/** When each medal is hung round its neck, in seconds after the anthem starts: bronze first. */
export const AWARD_AT = [2.2, 1.3, 0.4];
export const FALL = 0.3;

/** How far above the chest the medal of `rank` still is, or null before it is awarded. */
export function medalHeight(rank, sinceAnthem) {
    const t = (sinceAnthem - AWARD_AT[rank]) / FALL;
    if (t < 0) return null;
    return t >= 1 ? 0 : Math.round(26 * (1 - t * t));
}

/** Where a glint is: { sweep: 0..1 } across the metal, then { star: 0..1 }, else null. */
export function glintAt(rank, time) {
    const t = (((time - rank * 0.4) % GLINT_EVERY) + GLINT_EVERY) % GLINT_EVERY;
    if (t < SWEEP) return { sweep: t / SWEEP };
    if (t < SWEEP + STAR) return { star: (t - SWEEP) / STAR };
    return null;
}

/** (x, y) is the middle of the medal. */
export function drawMedal(ctx, x, y, rank, time) {
    const metal = METALS[rank];
    // the ribbon comes down from both sides of the neck
    [[-3, -7], [-2, -6], [-2, -5], [-1, -4]].forEach(([dx, dy]) => {
        ctx.fillStyle = RIBBON;
        ctx.fillRect(x + dx, y + dy, 2, 1);
        ctx.fillStyle = RIBBON_SHADE;
        ctx.fillRect(x - dx - 1, y + dy, 2, 1);
    });

    const glint = glintAt(rank, time);
    const line = glint?.sweep === undefined ? -9 : Math.round(glint.sweep * 12);
    DISC.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) {
            const key = row[i];
            if (key === '.') continue;
            const lit = key !== 'k' && Math.abs(i + j - line) <= 1;
            ctx.fillStyle = lit ? '#FFFFFF' : metal[key] || '#000000';
            ctx.fillRect(x - 3 + i, y - 3 + j, 1, 1);
        }
    });
    if (glint?.star !== undefined) drawSparkle(ctx, x + 2, y - 2, rank === 0 ? 3 : 2, glint.star);
}

/** A four-pointed star that opens and closes while `phase` goes from 0 to 1. */
export function drawSparkle(ctx, x, y, size, phase) {
    const reach = Math.round(Math.sin(phase * Math.PI) * size);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x - reach, y, reach * 2 + 1, 1);
    ctx.fillRect(x, y - reach, 1, reach * 2 + 1);
}
