import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';

// Chug Siphon's own readouts: the box on the right and the swallow bar at the bottom.

export function drawTelemetry(ctx, run) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.fillRect(222, 32, 90, 72);
    ctx.strokeStyle = rgb([7, 5, 0]);
    ctx.strokeRect(222, 32, 90, 72);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 8px monospace';
    drawText(ctx, `TIME: ${run.elapsed.toFixed(2)}s`, 228, 44);

    const liters = ((run.displayLiquid / 100) * 1.5).toFixed(2);
    ctx.fillStyle = rgb([7, 6, 1]);
    drawText(ctx, `LEFT: ${liters}L`, 228, 56);

    ctx.fillStyle = '#00FF49';
    ctx.font = '7px monospace';
    drawText(ctx, `PERF: ${run.perfectCount}`, 228, 69);

    ctx.fillStyle = run.chokeCount > 0 ? rgb([7, 2, 2]) : '#888888';
    drawText(ctx, `ERR:  ${run.chokeCount}`, 272, 69);

    const pct = Math.floor(run.getDrunkProgress() * 100);
    ctx.fillStyle = pct >= 70 ? rgb([7, 2, 2]) : (pct >= 35 ? rgb([7, 5, 0]) : '#AAAAAA');
    drawText(ctx,
        pct >= 70 ? 'PHASE: CRUNCH!' : (pct >= 35 ? 'PHASE: HEATING' : 'PHASE: FRESH'),
        228,
        82
    );

    ctx.fillStyle = '#AAAAAA';
    drawText(ctx, 'FLOW', 228, 95);
    ctx.fillStyle = '#222222';
    ctx.fillRect(256, 89, 48, 6);
    ctx.fillStyle = run.perfectFlash > 0.1 ? rgb([7, 6, 1]) : rgb([0, 7, 2]);
    ctx.fillRect(256, 89, Math.min(48, Math.floor((run.flowRate / 14) * 48)), 6);
}

export function drawSwallowBar(ctx, run) {
    const bx = 100;
    const by = 180;
    const bw = 120;
    const bh = 12;

    ctx.fillStyle = '#000000';
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);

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
