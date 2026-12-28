/**
 * An ST cannot draw half transparent. What shall look like it is made of dots: every second one is there, or every
 * fourth. For shadows on the ground and for the glow round a lamp.
 */
import { rgb } from './palette.js';

/** Does (x, y) belong to a raster that covers one in `every` (2 or 4) dots? */
export const inRaster = (x, y, every = 2) => (every === 2 ? (x + y) % 2 === 0 : y % 2 === 0 && (x + (y >> 1)) % 2 === 0);

/** Dots of one colour on a rectangle; what is between them stays as it is. */
export function raster(ctx, colour, x, y, w, h, every = 2) {
    ctx.fillStyle = Array.isArray(colour) ? rgb(colour) : colour;
    for (let row = y; row < y + h; row++) for (let at = x; at < x + w; at++) if (inRaster(at, row, every)) ctx.fillRect(at, row, 1, 1);
}

/** What lies below everybody who stands somewhere: (x, y) the middle of it, `half` to each side. */
export function castShadow(ctx, x, y, half = 9, h = 2) {
    ctx.fillStyle = '#000000'; // the dots go along with whoever casts it, or they would flicker
    for (let row = 0; row < h; row++) for (let dx = -half + row; dx <= half - row; dx++) if (inRaster(dx + half, row)) ctx.fillRect(x + dx, y + row, 1, 1);
}

/** Rings of dots round (x, y), from outside to inside: [[radius, colour, every], ...]. Paint it once (render/painted.js). */
export function halo(ctx, x, y, rings) {
    rings.forEach(([radius, colour, every], i) => {
        const inner = rings[i + 1]?.[0] ?? -1;
        ctx.fillStyle = rgb(colour);
        for (let dy = -radius; dy <= radius; dy++) {
            for (let dx = -radius; dx <= radius; dx++) {
                const far = dx * dx + dy * dy;
                if (far > radius * radius || (inner > 0 && far <= inner * inner)) continue;
                if (every === 1 || inRaster(x + dx, y + dy, every)) ctx.fillRect(x + dx, y + dy, 1, 1);
            }
        }
    });
}
