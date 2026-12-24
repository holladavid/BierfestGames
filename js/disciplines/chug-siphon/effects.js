import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';

// The pictures of the tricks, drawn over the chugger (whose face is at x 151..166,
// y 106..118).

function bubble(ctx, text, x, y, width, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, 15);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x + 2, y + 2, width - 4, 11);
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    drawText(ctx, text, x + Math.floor(width / 2), y + 11);
    ctx.textAlign = 'left';
}

function note(ctx, x, y, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y + 6, 3, 3);
    ctx.fillRect(x + 2, y, 1, 7);
    ctx.fillRect(x + 3, y + 1, 2, 2);
}

function halo(ctx, x, y) {
    ctx.fillStyle = rgb([7, 6, 1]);
    ctx.fillRect(x - 7, y, 15, 2);
    ctx.fillRect(x - 7, y + 4, 15, 2);
    ctx.fillRect(x - 9, y + 2, 3, 2);
    ctx.fillRect(x + 7, y + 2, 3, 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x - 3, y, 3, 1);
}

export function drawTrickEffects(ctx, run) {
    const t = run.time;
    if (run.effect === 'fart') {
        const jitter = Math.floor(t * 30) % 2;
        bubble(ctx, 'PFFFRT!', 86 + jitter, 128 - jitter, 46, rgb([3, 5, 1]));
    } else if (run.effect === 'yodel') {
        [[132, 108, 0], [186, 100, 2], [128, 92, 4]].forEach(([x, y, phase]) => {
            note(ctx, x, y + Math.round(Math.sin(t * 9 + phase) * 4), rgb(phase === 2 ? [2, 6, 7] : [7, 6, 1]));
        });
    } else if (run.effect === 'angel') {
        halo(ctx, 158, 90 + Math.round(Math.sin(t * 8) * 2));
    }

    if (run.napTimer > 0) {
        ctx.fillStyle = '#FFFFFF';
        [[174, 'bold 7px monospace'], [182, 'bold 8px monospace'], [191, 'bold 12px monospace']]
            .forEach(([x, font], i) => {
                ctx.font = font;
                drawText(ctx, 'Z', x, 112 - i * 10 - (Math.floor(t * 4 + i) % 2) * 2);
            });
    }
}
