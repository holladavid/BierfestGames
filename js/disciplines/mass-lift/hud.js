import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { board } from '../../shared/Hud.js';

// Mass Lift's own readouts: the slate on the right, and the strength that is left: a
// Weisswurst, which gets shorter.

const put = (ctx, colour, x, y, w, h) => {
    ctx.fillStyle = Array.isArray(colour) ? rgb(colour) : colour;
    ctx.fillRect(x, y, w, h);
};

export function drawTelemetry(ctx, run) {
    board(ctx, 228, 29, 85, 42);
    const { best, record } = run;
    const rival = best && run.elapsed < best.value ? { value: best.value, line: `LED BY ${best.name}` }
        : record && run.elapsed < record ? { value: record, line: 'WORLD RECORD' } : null;

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 8px monospace';
    drawText(ctx, `HOLD ${run.elapsed.toFixed(1)} s`, 233, 39);
    ctx.fillStyle = rival ? rgb([7, 6, 1]) : rgb([1, 7, 2]);
    drawText(ctx, rival ? `BEAT ${rival.value.toFixed(1)} s` : 'THE BEST!', 233, 50);
    ctx.font = '6px monospace';
    ctx.fillStyle = rgb([5, 5, 5]);
    drawText(ctx, rival ? rival.line : 'OF ALL TIME', 233, 59, 78);

    ctx.fillStyle = run.spills ? rgb([7, 3, 2]) : rgb([4, 4, 4]);
    drawText(ctx, 'SPILLS', 233, 68);
    for (let i = 0; i < Math.min(run.spills, 8); i++) { // one yellow card each
        put(ctx, '#000000', 261 + i * 6, 62, 6, 8);
        put(ctx, [7, 6, 0], 262 + i * 6, 63, 4, 6);
    }
}

export const SAUSAGE = { x: 128, y: 181, long: 88 };

/** Where the sausage ends: somebody is interested in that. */
export const sausageEnd = (power) => SAUSAGE.x + Math.max(4, Math.round(SAUSAGE.long * power));

export function drawSausage(ctx, run) {
    const { x, y } = SAUSAGE;
    const long = Math.max(4, Math.round(SAUSAGE.long * run.power));
    const weak = run.power < 0.28 && Math.floor(run.time * 6) % 2 === 0;
    board(ctx, 100, 180, 120, 12, rgb([1, 1, 2]));
    ctx.font = 'bold 6px monospace';
    ctx.fillStyle = weak ? rgb([7, 2, 1]) : '#FFFFFF';
    drawText(ctx, 'POWER', 103, 189);

    put(ctx, [2, 2, 3], x, y + 8, SAUSAGE.long, 1); // the plate
    put(ctx, [3, 3, 4], x + 2, y + 9, SAUSAGE.long - 4, 1);

    const [skin, shade, shine] = weak ? [[7, 4, 3], [6, 2, 2], [7, 6, 5]] : [[6, 6, 5], [4, 4, 4], [7, 7, 7]];
    for (let i = 0; i < long; i++) {
        const end = Math.min(i, long - 1 - i);
        const cut = end === 0 ? 3 : end === 1 ? 1 : end < 4 ? 1 : 0;
        put(ctx, '#000000', x + i, y + cut - (end > 0 ? 1 : 0), 1, 10 - cut * 2 + (end > 0 ? 1 : 0));
        if (end === 0) continue;
        put(ctx, skin, x + i, y + cut, 1, 8 - cut * 2);
        put(ctx, shade, x + i, y + 7 - cut, 1, 1);
        if (end > 3) put(ctx, shine, x + i, y + 1, 1, 1);
        if (i % 7 === 5 && end > 2) put(ctx, [2, 5, 2], x + i, y + 3 + (i % 3), 1, 1); // parsley
    }
    put(ctx, skin, x - 1, y + 3, 1, 2); // the knot
    if (run.running && !weak) { // it is still hot
        for (let i = 0; i < 2; i++) {
            const up = (run.time * 9 + i * 7) % 12;
            if (long > 24 + i * 30 && up < 8) put(ctx, [5, 5, 6], x + 14 + i * 30 + Math.round(Math.sin(up)), y - 1 - up, 1, 2);
        }
    }
    if (run.breath) { // that did it good
        const glow = Math.floor(run.time * 12) % 2;
        put(ctx, glow ? [1, 7, 2] : [7, 7, 7], x + long, y + 2, 2, 5);
    }
}
