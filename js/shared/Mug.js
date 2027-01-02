import { rgb } from '../render/palette.js';
import { poured } from '../render/occasion.js';

/**
 * A full Masskrug, 16 x 18 from its top left corner, foam and handle sticking out.
 * The handle is on the left, or on the right with `mirrorHandle`.
 */
export function drawMug(ctx, x, y, mirrorHandle = false) {
    // Dark outline
    ctx.fillStyle = '#000000';
    ctx.fillRect(x - 1, y - 3, 18, 22);
    // Handle (left or right side)
    const hx = mirrorHandle ? x + 16 : x - 5;
    ctx.fillStyle = '#000000';
    ctx.fillRect(hx, y + 3, 5, 11);
    ctx.fillStyle = rgb([5, 5, 5]);
    ctx.fillRect(mirrorHandle ? hx : hx + 1, y + 4, 3, 2);
    ctx.fillRect(mirrorHandle ? hx + 2 : hx + 1, y + 4, 2, 9);
    ctx.fillRect(mirrorHandle ? hx : hx + 1, y + 11, 3, 2);

    // Beer body + amber shade + glass glint
    ctx.fillStyle = rgb(poured([7, 6, 1]));
    ctx.fillRect(x, y + 2, 16, 14);
    ctx.fillStyle = rgb(poured([6, 4, 0]));
    ctx.fillRect(x + 12, y + 2, 4, 14);
    ctx.fillStyle = rgb(poured([7, 7, 5]));
    ctx.fillRect(x + 2, y + 4, 2, 10);
    // Bottom rim
    ctx.fillStyle = rgb([5, 5, 5]);
    ctx.fillRect(x, y + 16, 16, 2);
    // Overhanging foam crown
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x - 2, y - 2, 20, 5);
    ctx.fillRect(x + 2, y - 4, 5, 2);
    ctx.fillRect(x + 10, y - 4, 4, 2);
    ctx.fillStyle = rgb([7, 6, 4]);
    ctx.fillRect(x, y + 2, 16, 1);
}
