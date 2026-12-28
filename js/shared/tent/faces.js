/**
 * Faces and hands for the little guests of SchunkelCrowd.js, laid over them once they are drawn: whoever
 * listens has wide eyes, whoever claps needs both hands.
 */
import { rgb } from '../../render/palette.js';
import { heart } from '../trickArt.js';
import { stamp } from './pixelMaps.js';
import { HEADS } from './schunkelSprites.js';

/** Where eyes and mouth are in the heads of schunkelSprites.js. */
const FACES = {
    hat: { eyes: [[3, 6], [5, 6]], mouth: [4, 8] },
    short: { eyes: [[3, 6], [5, 6]], mouth: [4, 8] },
    bun: { eyes: [[3, 6], [5, 6]], mouth: [4, 8] },
    bald: { eyes: [[3, 5], [5, 5]], mouth: [4, 8] },
    braids: { eyes: [[3, 5], [6, 5]], mouth: [4, 7] }
};

/** Two pixels wide with a black rim: arms. */
export function limb(ctx, x0, y0, x1, y1, colour) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (const [paint, grow] of [['#000000', 1], [colour, 0]]) {
        ctx.fillStyle = paint;
        for (let i = 0; i <= steps; i++) {
            ctx.fillRect(Math.round(x0 + ((x1 - x0) * i) / steps) - grow, Math.round(y0 + ((y1 - y0) * i) / steps) - grow, 2 + grow * 2, 2 + grow * 2);
        }
    }
}

/** What both hands do: 'clap' (`together` or apart), 'cheeks', 'nose', 'lips'. The guest is what drawGuest() returned. */
export function drawHands(ctx, { headX, headY, bodyX, bodyY, colours }, { hands, together }) {
    const reach = {
        clap: together ? [[3, 9], [5, 9]] : [[-2, 8], [10, 8]],
        cheeks: [[-1, 6], [9, 6]],
        nose: [[-1, 12], [6, 7]],
        lips: [[-1, 12], [5, 8]]
    }[hands];
    reach.forEach(([dx, dy], i) => {
        const shoulder = [bodyX + (i ? 9 : -1), bodyY + 3];
        const elbow = [shoulder[0] + (i ? 2 : -2), bodyY + 1];
        const hand = [headX + dx, headY + dy];
        limb(ctx, ...shoulder, ...elbow, colours.s || colours.w);
        limb(ctx, ...elbow, ...hand, colours.s || colours.w);
        ctx.fillStyle = colours.f;
        ctx.fillRect(hand[0], hand[1], 2, 2);
    });
}

const greens = new WeakMap(); // whose colours -> the same with a green face
const sick = (colours) => {
    if (!greens.has(colours)) greens.set(colours, { ...colours, f: rgb([4, 6, 2]), F: rgb([3, 5, 1]) });
    return greens.get(colours);
};

/** eyes: 'wide' | 'tall' | 'shut' | 'hearts', mouth: 'open' | 'o', cheeks: 0 to 1 full of air. */
export function drawFace(ctx, { headX, headY, head, colours }, { eyes, mouth, green, cheeks }, time) {
    const face = FACES[head];
    const [mx, my] = [headX + face.mouth[0], headY + face.mouth[1]];
    if (green) {
        stamp(ctx, HEADS.big[head], headX, headY, sick(colours));
    }
    if (cheeks !== undefined) { // full of air, and turning red
        ctx.fillStyle = rgb([7, 3 - Math.round(cheeks * 2), 2 + Math.round(cheeks * 2)]);
        ctx.fillRect(mx - 3, my - 2, 2, 3);
        ctx.fillRect(mx + 3, my - 2, 2, 3);
        if (cheeks > 0.5) ctx.fillRect(mx - 2, my - 4, 6, 1);
        ctx.fillStyle = '#000000';
        ctx.fillRect(mx, my, 2, 1);
    }
    if (eyes) {
        for (const [dx, dy] of face.eyes) {
            const [x, y] = [headX + dx, headY + dy];
            if (eyes === 'hearts') {
                heart(ctx, x - 2, y - 2 - (Math.floor(time * 5) % 2), { big: false });
            } else if (eyes === 'wide') {
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(x, y - 1, 2, 2);
                ctx.fillStyle = '#000000';
                ctx.fillRect(x + 1, y, 1, 1);
            } else if (eyes === 'tall') { // what is left of wide ones in the dark, without the white in them
                ctx.fillStyle = '#000000';
                ctx.fillRect(x, y - 1, 1, 2);
            } else {
                ctx.fillStyle = '#000000';
                ctx.fillRect(x, y, 2, 1);
            }
        }
    }
    if (mouth === 'open' || mouth === 'o') {
        ctx.fillStyle = '#000000';
        ctx.fillRect(mx, my - 1, 2, mouth === 'open' ? 3 : 2);
        ctx.fillStyle = rgb([6, 0, 1]);
        if (mouth === 'open') ctx.fillRect(mx, my + 1, 2, 1);
    }
}
