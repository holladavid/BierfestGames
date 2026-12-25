import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { board } from '../../shared/Hud.js';

// Chug Siphon's own readouts: the box on the right and the swallow bar at the bottom.

export function drawTelemetry(ctx, run) {
    board(ctx, 228, 29, 85, 42);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 8px monospace';
    drawText(ctx, `TIME ${run.elapsed.toFixed(2)} s`, 233, 39);
    ctx.fillStyle = rgb([7, 6, 1]);
    drawText(ctx, `LEFT ${((run.displayLiquid / 100) * 1.5).toFixed(2)} L`, 233, 50);

    // perfect gulps and coughs, ticked off in chalk
    ctx.font = '6px monospace';
    tally(ctx, 'PERFECT', run.perfectCount, 59, rgb([1, 7, 2]));
    tally(ctx, 'COUGHS', run.chokeCount, 68, run.chokeCount ? rgb([7, 3, 2]) : rgb([4, 4, 4]));
}

/** Strokes in bundles of five, as on a beer mat. */
function tally(ctx, label, count, y, colour) {
    ctx.fillStyle = colour;
    drawText(ctx, label, 233, y);
    for (let i = 0; i < Math.min(count, 20); i++) {
        const x = 265 + Math.floor(i / 5) * 12 + (i % 5) * 2;
        if (i % 5 < 4) ctx.fillRect(x, y - 5, 1, 5);
        else for (let k = 0; k < 9; k++) ctx.fillRect(x - 9 + k, y - 1 - (k >> 1), 1, 1); // the fifth goes across
    }
}

export function drawSwallowBar(ctx, run) {
    const bx = 100;
    const by = 180;
    const bw = 120;
    const bh = 12;

    board(ctx, bx, by, bw, bh);

    if (run.napTimer > 0) {
        ctx.fillStyle = rgb([1, 2, 6]);
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 7px monospace';
        ctx.textAlign = 'center';
        drawText(ctx, 'ZZZ... HANDS OFF!', 160, by + 9);
    } else if (run.chokeTimer > 0) {
        ctx.fillStyle = rgb([7, 0, 0]);
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 7px monospace';
        ctx.textAlign = 'center';
        drawText(ctx, 'COUGHING...', 160, by + 9);
    } else if (run.swallowTimer > 0) {
        const holdW = Math.floor(bw * run.holdRatio);
        const prog = run.getSwallowProgress();
        const mx = bx + Math.floor(prog * (bw - 3));

        ctx.fillStyle = run.isBubbleSwallow ? rgb([7, 2, 0]) : rgb([6, 0, 0]);
        ctx.fillRect(bx, by, holdW, bh);
        ctx.fillStyle = run.isBubbleSwallow ? rgb([7, 6, 1]) : rgb([0, 6, 1]);
        ctx.fillRect(bx + holdW, by, bw - holdW, bh);

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(mx, by - 1, 3, bh + 2);

        ctx.font = 'bold 6px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';
        drawText(ctx, run.isBubbleSwallow ? 'BUBBLE!' : 'HOLD', bx + Math.floor(holdW / 2), by + 8);
        ctx.fillStyle = '#000000';
        drawText(ctx, 'OK!', bx + holdW + Math.floor((bw - holdW) / 2), by + 8);
    } else {
        ctx.fillStyle = run.perfectFlash > 0.1 ? rgb([7, 6, 1]) : rgb([0, 5, 1]);
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 7px monospace';
        ctx.textAlign = 'center';
        drawText(ctx,
            run.expectedButton === 'BUTTON_A' ? 'READY: TAP A!' : 'READY: TAP B!',
            160,
            by + 9
        );
    }

    ctx.strokeStyle = run.perfectFlash > 0.1 ? '#FFFFFF' : rgb([7, 5, 0]);
    ctx.strokeRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.textAlign = 'left';
}
