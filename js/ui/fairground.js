/** The fairground behind the victory podium, in the wings of a wide screen. */
import { rgb } from '../render/palette.js';

const GONDOLAS = [[7, 1, 1], [7, 6, 1], [1, 5, 7], [7, 7, 7]].map(rgb);

function dot(ctx, x, y, w = 1, h = 1) {
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function line(ctx, x0, y0, x1, y1) {
    const steps = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= steps; i++) dot(ctx, x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps);
}

/** 54 wide, standing on `ground`. It turns slowly, and lights run around the rim. */
export function drawFerrisWheel(ctx, cx, ground, time) {
    const [r, cy] = [22, ground - 34];
    const turn = time * 0.22;
    ctx.fillStyle = rgb([2, 2, 4]);
    for (const side of [-1, 1]) for (const dx of [0, 1]) line(ctx, cx + dx, cy, cx + side * 15 + dx, ground);
    ctx.fillStyle = rgb([3, 3, 5]);
    for (let i = 0; i < 4; i++) {
        const [x, y] = [Math.cos(turn + (i * Math.PI) / 4) * r, Math.sin(turn + (i * Math.PI) / 4) * r];
        line(ctx, cx - x, cy - y, cx + x, cy + y);
    }
    for (let i = 0; i < 140; i++) dot(ctx, cx + Math.cos((i * Math.PI) / 70) * r, cy + Math.sin((i * Math.PI) / 70) * r); // the rim
    for (let i = 0; i < 48; i += 3) { // its bulbs
        const angle = turn + (i * Math.PI) / 24;
        ctx.fillStyle = rgb((i / 3 + Math.floor(time * 6)) % 4 === 0 ? [7, 7, 5] : [7, 5, 0]);
        dot(ctx, cx + Math.cos(angle) * r, cy + Math.sin(angle) * r, 2, 2);
    }
    for (let i = 0; i < 8; i++) { // whoever sits in them stays upright
        const angle = turn + (i * Math.PI) / 4;
        const [x, y] = [Math.round(cx + Math.cos(angle) * r), Math.round(cy + Math.sin(angle) * r)];
        ctx.fillStyle = '#000000';
        dot(ctx, x - 3, y + 1, 7, 6);
        ctx.fillStyle = GONDOLAS[i % GONDOLAS.length];
        dot(ctx, x - 2, y + 2, 5, 1);
        dot(ctx, x - 2, y + 4, 5, 2);
    }
    ctx.fillStyle = rgb([7, 6, 1]);
    dot(ctx, cx - 2, cy - 2, 5, 5);
    ctx.fillStyle = '#FFFFFF';
    dot(ctx, cx, cy);
}

/** 54 wide: a swing carousel. The seats fly out, and those at the back are behind the pole. */
export function drawSwings(ctx, cx, ground, time) {
    const top = ground - 52;
    const seats = Array.from({ length: 10 }, (_, i) => time * 1.5 + (i * Math.PI) / 5);
    const seat = (angle, i) => {
        const [x0, y0] = [cx + Math.cos(angle) * 15, top + 8 + Math.sin(angle) * 2];
        const [x1, y1] = [cx + Math.cos(angle) * 24, top + 28 + Math.sin(angle) * 4];
        ctx.fillStyle = rgb([4, 4, 5]);
        line(ctx, x0, y0, x1, y1);
        ctx.fillStyle = GONDOLAS[i % GONDOLAS.length];
        dot(ctx, x1 - 1, y1, 3, 3);
        ctx.fillStyle = rgb([6, 4, 3]);
        dot(ctx, x1, y1 - 2, 1, 2);
    };
    seats.forEach((angle, i) => { if (Math.sin(angle) < 0) seat(angle, i); });
    for (let y = top + 8; y < ground; y++) { // the pole, a barber's stripe going up
        ctx.fillStyle = rgb((y + Math.floor(time * 6)) % 8 < 4 ? [7, 7, 7] : [1, 4, 7]);
        dot(ctx, cx - 2, y, 4, 1);
    }
    ctx.fillStyle = rgb([2, 2, 4]);
    dot(ctx, cx - 9, ground - 3, 18, 3);
    seats.forEach((angle, i) => { if (Math.sin(angle) >= 0) seat(angle, i); });
    for (let dy = 0; dy < 8; dy++) { // the roof, a flat cone in lozenge colours
        const half = 3 + dy * 2;
        for (let x = -half; x < half; x++) {
            ctx.fillStyle = rgb(Math.floor((x * 8) / half + 80) % 4 < 2 ? [7, 7, 7] : [1, 4, 7]);
            dot(ctx, cx + x, top + dy);
        }
    }
    for (let i = 0; i < 9; i++) {
        ctx.fillStyle = rgb((i + Math.floor(time * 6)) % 3 ? [5, 3, 0] : [7, 7, 3]);
        dot(ctx, cx - 16 + i * 4, top + 8);
    }
    ctx.fillStyle = rgb([7, 6, 1]);
    dot(ctx, cx - 1, top - 3, 2, 3);
}
