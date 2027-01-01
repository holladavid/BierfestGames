import { rgb } from '../../../render/palette.js';
import { BLACK, box, rect, stick } from '../frontPixels.js';
import * as snd from './sounds.js';
import { crack, ease, flip, frame, hump, path, say, span } from './props.js';

// Burgl of the country youth is nobody's to pick, but whoever has nobody drinks with her. There has been something in
// her boot since the haymaking, and now she wants to know.

const [RUBBER, SHINE, SOLE] = [rgb([1, 4, 1]), rgb([2, 6, 2]), rgb([6, 5, 3])];
const [FROG, BELLY] = [rgb([2, 6, 1]), rgb([6, 7, 3])];
const OUT = 0.85;                       // s: it is off
const FALLS = [[1.1, 'straw'], [1.35, 'spanner'], [1.6, 'straw'], [1.8, 'egg']]; // what comes out, and when
const JUMPS = 2.15;
const ON = 3;

/** Upside down in her hand; (x, y) is the hand, at the sole. */
function boot(ctx, x, y) {
    box(ctx, RUBBER, x - 3, y - 1, 7, 15);
    rect(ctx, SHINE, x - 3, y - 1, 1, 15);
    box(ctx, RUBBER, x + 2, y - 4, 7, 6);
    box(ctx, SOLE, x - 3, y - 5, 12, 2);
    rect(ctx, rgb([0, 2, 0]), x - 3, y + 12, 7, 2);
}

function thing(ctx, kind, x, y) {
    if (kind === 'straw') for (const [dx, dy] of [[-3, 0], [1, 2], [-1, -3]]) rect(ctx, rgb([7, 6, 2]), x + dx, y + dy, 4, 1);
    else if (kind === 'spanner') {
        stick(ctx, rgb([5, 5, 6]), x, y - 5, x, y + 4, 2);
        box(ctx, rgb([5, 5, 6]), x - 2, y - 7, 6, 3);
        rect(ctx, BLACK, x, y - 7, 2, 2);
    } else box(ctx, rgb([7, 7, 6]), x - 2, y - 2, 4, 5);
}

export function frog(ctx, x, y, jumps) {
    box(ctx, FROG, x - 4, y - 6, 9, 5);
    rect(ctx, BELLY, x - 2, y - 3, 5, 2);
    for (const dx of [-4, 2]) { box(ctx, FROG, x + dx, y - 9, 3, 3); rect(ctx, BLACK, x + dx + 1, y - 8, 1, 1); }
    for (const side of [-1, 1]) box(ctx, FROG, x + (side < 0 ? -7 : 6), y - (jumps ? 1 : 4), 2, jumps ? 5 : 3);
}

export const burgl = {
    line: 'WHAT IS IN THE BOOT?',
    seconds: 3.7,
    highlight: [0.9, 2.9],
    pose(t) {
        const off = t > OUT && t < ON;
        const pose = { feet: [0, t > 0.2 && t < ON + 0.15 ? 9 : 0], knees: [0, t > 0.2 && t < ON + 0.15 ? 3 : 0], act: { barefoot: off } };
        if (t < OUT) return { ...pose, right: { x: 13, y: 25 - Math.round(ease(span(t, 0.6, OUT)) * 8) }, crouch: Math.round(ease(span(t, 0.1, 0.5)) * 6), eyes: 'strain', mouth: 'grit', sway: t > 0.4 ? flip(t, 12) : 0 };
        if (t < JUMPS) return { ...pose, right: { x: 18, y: -2 + flip(t, 6) * 4 }, eyes: 'mug', mouth: 'flat', sway: Math.round(Math.sin(t * 5)) };
        if (t < ON) return { ...pose, right: { x: 18, y: 3 }, eyes: 'wide', mouth: 'oh', brows: 'worried' };
        if (t < ON + 0.3) return { ...pose, right: { x: 13, y: 23 }, crouch: 5, mouth: 'grit' };
        return { ...pose, mouth: 'grin', eyes: 'shut' };
    },
    front(ctx, t, { right }) {
        if (t > OUT && t < ON) boot(ctx, right.x, right.y);
        FALLS.forEach(([from, kind], i) => {
            if (t < from) return;
            const land = { x: right.x + 3 + (i % 2) * 8 - (i > 1 ? 10 : 0), y: frame.floor - 3 };
            const at = path(t, [[from, right.x + 1, right.y + 16], [from + 0.35, land.x, land.y]]);
            thing(ctx, kind, Math.round(at.x), Math.round(at.y));
        });
        if (t > JUMPS && t < 3.3) { // it has paid rent until now
            const p = span(t, JUMPS, JUMPS + 0.45);
            const q = span(t, JUMPS + 0.7, 3.3);
            const x = right.x + 1 - Math.round(p * 34 + q * 22);
            const y = frame.floor - 2 - Math.round((1 - p) * (frame.floor - right.y - 18) + Math.sin(p * Math.PI) * 16 + hump(t, JUMPS + 0.7, 0.45) * 12);
            frog(ctx, x, y, (p > 0 && p < 1) || q > 0);
            if (p >= 1) say(ctx, 'QUAK.', { x: 122, y: 100, small: true });
        }
        crack(ctx, 168, frame.floor - 2, t - ON - 0.2);
    },
    cues: [[0.4, snd.heave], [OUT, snd.pop], [1.1, snd.swish], [1.62, snd.clinks], [1.8, snd.plop], [JUMPS, snd.boing], [ON + 0.2, snd.thud]]
};
