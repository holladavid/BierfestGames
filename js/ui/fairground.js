/**
 * The fairground around the victory podium: the big wheel behind the winner, and in the wings of a
 * wide screen the swing carousel and a tent. They turn in steps, as if every one had been drawn.
 */
import { rgb } from '../render/palette.js';

const GONDOLAS = [[7, 1, 1], [7, 6, 1], [1, 5, 7], [7, 7, 7]].map(rgb);

const STEPS = 8; // per second

/**
 * A picture that is painted anew eight times a second and copied in between. `paint(ctx, time)`
 * has the origin at the middle of the ground the thing stands on; `phase` (0..1) keeps two of
 * them from being painted in the same frame.
 */
function moving(width, height, phase, paint) {
    let canvas = null;
    let last = null;
    return (target, x, ground, time) => {
        const step = Math.floor(time * STEPS + phase);
        if (step !== last) {
            last = step;
            if (!canvas) {
                canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                canvas.getContext('2d').translate(width / 2, height);
            }
            const ctx = canvas.getContext('2d');
            ctx.clearRect(-width / 2, -height, width, height);
            paint(ctx, step / STEPS);
        }
        target.drawImage(canvas, x - width / 2, ground - height);
    };
}

function dot(ctx, x, y, w = 1, h = 1) {
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function line(ctx, x0, y0, x1, y1) {
    const steps = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= steps; i++) dot(ctx, x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps);
}

const WHEEL = { r: 44, hub: -56 };

/** The big wheel, 102 wide and as high. Lights run around it, and nobody hangs upside down. */
export const drawFerrisWheel = moving(102, 106, 0, (ctx, time) => {
    const { r, hub } = WHEEL;
    const turn = time * 0.16;
    const cabins = 12;
    ctx.fillStyle = rgb([1, 1, 3]);
    for (const side of [-1, 1]) for (let dx = 0; dx < 4; dx++) line(ctx, dx - 2, hub, side * r * 0.6 + dx, 0);
    ctx.fillStyle = rgb([3, 2, 5]);
    for (let i = 0; i < cabins; i++) {
        const angle = turn + (i * 2 * Math.PI) / cabins;
        line(ctx, 0, hub, Math.cos(angle) * r, hub + Math.sin(angle) * r);
    }
    for (const ring of [r, r - 5]) {
        for (let i = 0; i < ring * 7; i++) dot(ctx, Math.cos((i * 2 * Math.PI) / (ring * 7)) * ring, hub + Math.sin((i * 2 * Math.PI) / (ring * 7)) * ring);
    }
    for (let i = 0; i < 48; i++) { // bulbs
        const angle = turn + (i * Math.PI) / 24;
        ctx.fillStyle = rgb((i + Math.floor(time * 6)) % 4 === 0 ? [7, 7, 5] : [6, 3, 0]);
        dot(ctx, Math.cos(angle) * r - 0.5, hub + Math.sin(angle) * r - 0.5, 2, 2);
    }
    for (let i = 0; i < cabins; i++) { // whoever sits in them stays upright
        const angle = turn + ((i + 0.5) * 2 * Math.PI) / cabins;
        const [x, y] = [Math.round(Math.cos(angle) * r), Math.round(hub + Math.sin(angle) * r)];
        ctx.fillStyle = '#000000';
        dot(ctx, x - 5, y + 1, 11, 9);
        ctx.fillStyle = GONDOLAS[i % GONDOLAS.length];
        dot(ctx, x - 4, y + 2, 9, 2);
        dot(ctx, x - 4, y + 6, 9, 3);
        ctx.fillStyle = rgb([6, 4, 3]);
        dot(ctx, x - 2, y + 4, 2, 2);
        dot(ctx, x + 1, y + 4, 2, 2);
    }
    ctx.fillStyle = '#000000';
    dot(ctx, -5, hub - 5, 11, 11);
    ctx.fillStyle = rgb([7, 6, 1]);
    dot(ctx, -4, hub - 4, 9, 9);
});

/** 54 wide: a swing carousel. The seats fly out, and those at the back are behind the pole. */
export const drawSwings = moving(54, 56, 1 / 3, (ctx, time) => {
    const top = -52;
    const seats = Array.from({ length: 10 }, (_, i) => time * 1.5 + (i * Math.PI) / 5);
    const seat = (angle, i) => {
        const [x0, y0] = [Math.cos(angle) * 15, top + 8 + Math.sin(angle) * 2];
        const [x1, y1] = [Math.cos(angle) * 24, top + 28 + Math.sin(angle) * 4];
        ctx.fillStyle = rgb([4, 4, 5]);
        line(ctx, x0, y0, x1, y1);
        ctx.fillStyle = GONDOLAS[i % GONDOLAS.length];
        dot(ctx, x1 - 1, y1, 3, 3);
        ctx.fillStyle = rgb([6, 4, 3]);
        dot(ctx, x1, y1 - 2, 1, 2);
    };
    seats.forEach((angle, i) => { if (Math.sin(angle) < 0) seat(angle, i); });
    for (let y = top + 8; y < 0; y++) { // the pole, a barber's stripe going up
        ctx.fillStyle = rgb((y + Math.floor(time * 6)) % 8 < 4 ? [7, 7, 7] : [1, 4, 7]);
        dot(ctx, -2, y, 4, 1);
    }
    ctx.fillStyle = rgb([2, 2, 4]);
    dot(ctx, -9, -3, 18, 3);
    seats.forEach((angle, i) => { if (Math.sin(angle) >= 0) seat(angle, i); });
    for (let dy = 0; dy < 8; dy++) { // the roof, a flat cone in lozenge colours
        const half = 3 + dy * 2;
        for (let x = -half; x < half; x++) {
            ctx.fillStyle = rgb(Math.floor((x * 8) / half + 80) % 4 < 2 ? [7, 7, 7] : [1, 4, 7]);
            dot(ctx, x, top + dy);
        }
    }
    for (let i = 0; i < 9; i++) {
        ctx.fillStyle = rgb((i + Math.floor(time * 6)) % 3 ? [5, 3, 0] : [7, 7, 3]);
        dot(ctx, -16 + i * 4, top + 8);
    }
    ctx.fillStyle = rgb([7, 6, 1]);
    dot(ctx, -1, top - 3, 2, 3);
});

/** 54 wide: the tent next door, lit from inside, with a queue that never gets shorter. */
export const drawBeerTent = moving(54, 56, 2 / 3, (ctx, time) => {
    const top = -46;
    for (let dy = 0; dy < 17; dy++) { // the roof
        const half = 2 + Math.round(dy * 1.5);
        for (let x = -half; x < half; x++) {
            ctx.fillStyle = rgb(Math.floor((x * 9) / half + 90) % 4 < 2 ? [5, 5, 6] : [1, 2, 5]);
            dot(ctx, x, top + dy);
        }
    }
    for (let x = -26; x < 26; x++) {
        ctx.fillStyle = rgb(Math.floor((x + 26) / 4) % 2 ? [5, 5, 6] : [1, 2, 5]);
        dot(ctx, x, top + 17, 1, 3 + ((x + 26) % 4 > 0 && (x + 26) % 4 < 3 ? 1 : 0));
    }
    ctx.fillStyle = rgb([3, 1, 1]);
    dot(ctx, -25, top + 21, 50, 25);
    ctx.fillStyle = rgb([7, 5, 1]);
    dot(ctx, -9, top + 25, 18, 21);
    for (const x of [-21, 14]) dot(ctx, x, top + 26, 8, 8);
    ctx.fillStyle = rgb([3, 1, 1]);
    for (const x of [-18, 17]) dot(ctx, x, top + 26, 1, 8);
    for (let i = 0; i < 13; i++) {
        ctx.fillStyle = rgb((i + Math.floor(time * 4)) % 3 ? [6, 3, 0] : [7, 7, 4]);
        dot(ctx, -25 + i * 4, top + 21, 2, 1);
    }
    for (let i = 0; i < 3; i++) { // the queue
        const step = (Math.floor(time * 2) + i) % 4 === 0 ? 1 : 0;
        ctx.fillStyle = rgb([1, 1, 2]);
        dot(ctx, -7 + i * 5, top + 33 - step, 4, 4);
        dot(ctx, -8 + i * 5, top + 37 - step, 6, 9 + step);
    }
    ctx.fillStyle = rgb([3, 1, 0]); // and a flag, of course
    dot(ctx, 0, top - 9, 1, 9);
    ctx.fillStyle = rgb([7, 6, 1]);
    dot(ctx, 1, top - 9 + (Math.floor(time * 4) % 2), 7, 3);
});
