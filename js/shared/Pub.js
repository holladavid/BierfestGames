import { rgb } from '../render/palette.js';
import { drawMiniFlag } from './Flags.js';
import { drawText } from '../render/PixelFont.js';

/** The room behind the players: panelled wall, bunting, sponsor pennant, shelf, lantern, floor. */
export function drawPub(ctx, player, time) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, 320, 200);

    ctx.fillStyle = rgb([1, 1, 2]);
    ctx.fillRect(0, 0, 320, 172);
    for (let x = 0; x < 320; x += 20) {
        ctx.fillStyle = (x / 20) % 2 === 0 ? rgb([2, 1, 0]) : rgb([3, 1, 0]);
        ctx.fillRect(x, 24, 19, 148);
        ctx.fillStyle = rgb([1, 0, 0]);
        ctx.fillRect(x + 19, 24, 1, 148);
    }

    for (let x = 0; x < 320; x += 16) {
        ctx.fillStyle = (x / 16) % 2 === 0 ? rgb([1, 4, 7]) : rgb([7, 7, 7]);
        ctx.fillRect(x, 24, 16, 4);
        ctx.fillRect(x + 2, 28, 12, 4);
        ctx.fillRect(x + 5, 32, 6, 3);
        ctx.fillRect(x + 7, 35, 2, 2);
    }

    // Framed sponsor pennant
    ctx.fillStyle = '#000000';
    ctx.fillRect(14, 41, 82, 18);
    ctx.fillStyle = rgb([4, 2, 0]);
    ctx.fillRect(15, 42, 80, 16);
    ctx.fillStyle = '#111111';
    ctx.fillRect(17, 44, 76, 12);
    if (player.sponsor) {
        drawMiniFlag(ctx, player.sponsor, 20, 47);
        ctx.fillStyle = player.sponsor.ui_accent || '#FFDB00';
        ctx.font = 'bold 6px monospace';
        drawText(ctx, player.sponsor.name.toUpperCase().slice(0, 10), 34, 52);
    }

    // Wooden shelf with bottles & mugs
    ctx.fillStyle = '#000000';
    ctx.fillRect(18, 76, 68, 5);
    ctx.fillStyle = rgb([4, 2, 0]);
    ctx.fillRect(19, 77, 66, 3);
    ctx.fillStyle = rgb([0, 4, 1]);
    ctx.fillRect(24, 67, 4, 9);
    ctx.fillRect(25, 64, 2, 3);
    ctx.fillStyle = rgb([6, 3, 0]);
    ctx.fillRect(32, 68, 4, 8);
    ctx.fillRect(33, 65, 2, 3);
    ctx.fillStyle = rgb([7, 6, 1]);
    ctx.fillRect(46, 71, 5, 5);
    ctx.fillRect(56, 71, 5, 5);
    ctx.fillStyle = rgb([7, 7, 7]);
    ctx.fillRect(46, 70, 5, 1);
    ctx.fillRect(56, 70, 5, 1);
    ctx.fillStyle = rgb([5, 3, 1]);
    ctx.fillRect(68, 69, 8, 7);
    ctx.fillStyle = rgb([5, 5, 5]);
    ctx.fillRect(68, 71, 8, 1);
    ctx.fillRect(68, 74, 8, 1);

    // Flickering wall lantern sconce
    const flick = Math.sin(time * 9) > 0.2;
    ctx.fillStyle = rgb([2, 1, 0]);
    ctx.fillRect(49, 92, 6, 10);
    ctx.fillStyle = flick ? rgb([7, 6, 1]) : rgb([7, 4, 0]);
    ctx.fillRect(50, 94, 4, 6);
    ctx.fillStyle = flick ? rgb([7, 7, 4]) : rgb([7, 6, 1]);
    ctx.fillRect(51, 95, 2, 3);
    ctx.fillStyle = flick ? rgb([7, 4, 0]) : rgb([5, 2, 0]);
    ctx.fillRect(47, 96, 2, 1);
    ctx.fillRect(55, 96, 2, 1);
    ctx.fillRect(52, 90, 1, 2);

    // Wooden tavern floor
    ctx.fillStyle = rgb([4, 2, 0]);
    ctx.fillRect(0, 172, 320, 28);
    ctx.fillStyle = rgb([6, 4, 1]);
    ctx.fillRect(0, 172, 320, 2);
    ctx.fillStyle = rgb([3, 1, 0]);
    ctx.fillRect(0, 180, 320, 1);
    ctx.fillRect(0, 189, 320, 1);
}
