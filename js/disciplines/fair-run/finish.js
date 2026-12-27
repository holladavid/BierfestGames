import { inLight, litStyle } from '../../render/light.js';
import { rgb } from '../../render/palette.js';
import { box } from '../../render/woodwork.js';
import { BRIGADE, drawFolk, drawRunner } from './folk.js';
import { disc, lettering } from './stalls.js';
import { LANE } from './things.js';

// Behind the line. Nobody stands for long: a few more steps, then the knees, then the grass, where everybody lies who has
// been here before. The fire brigade brings what it has: a wheelbarrow, and the tablecloths from the big tent.

const flip = (time, pace) => Math.floor(time * pace) % 2;
/** s after the line: that is when it happens. */
export const FALLS = { arms: 0.7, knees: 1.05, flat: 1.4, rolls: 2.5, comes: 1.7, covers: 3.5, toasts: 4.3, all: 6 };
const HIGHER = { sepp: 10 };    // px: he lies on his chair
const STUMBLES = 24;            // px that the legs go on by themselves

/** What the runner looks like `t` s after the line: { pose, dx, on: 'feet' | 'grass' }. */
export function finishPose(t, time) {
    const dx = Math.round(Math.min(1, t / FALLS.flat) * STUMBLES);
    if (t < FALLS.arms) return { pose: `win_${flip(time, 5)}`, dx };
    if (t < FALLS.knees) return { pose: 'trip_0', dx };
    if (t < FALLS.flat) return { pose: 'trip_1', dx };
    if (t < FALLS.rolls) return { pose: 'flat_0', dx, lies: true };
    return { pose: `back_${flip(time, 1.6)}`, dx, lies: true };
}

/** A tablecloth over somebody who lies there: red and white, and there is still a ring on it from a mug. */
function drawCloth(ctx, x, y, light, { open = 1, colour = [6, 0, 1], breath = 0 } = {}) {
    const c = (tone) => litStyle(rgb(tone), light);
    const w = Math.round(20 * open);
    const [left, top] = [Math.round(x - 20), Math.round(y - 12 - breath)];
    box(ctx, '#000000', left - 1, top - 1, w + 2, 14 + breath);
    for (let dy = 0; dy < 12 + breath; dy++) for (let dx = 0; dx < w; dx += 1) box(ctx, c(((dx >> 2) + (dy >> 2)) % 2 ? colour : [7, 7, 7]), left + dx, top + dy, 1, 1);
    for (let dx = 0; dx < w; dx += 3) box(ctx, c([7, 7, 7]), left + dx, top + 12 + breath, 1, 1); // fringes
    if (w > 18) for (const [dx, dy, a, b] of [[7, 3, 5, 1], [6, 4, 1, 3], [12, 4, 1, 3], [7, 7, 5, 1]]) box(ctx, c([5, 3, 1]), left + dx, top + dy, a, b);
}

/** One wheel, and it squeaks; `x` is the middle of it. */
function drawBarrow(ctx, x, y, light, time, load) {
    const c = (tone) => litStyle(rgb(tone), light);
    disc(ctx, '#000000', x - 9, y - 4, 5); disc(ctx, c([4, 4, 4]), x - 9, y - 4, 3); box(ctx, c([7, 7, 7]), x - 9 + (flip(time, 6) ? 1 : -1), y - 5, 1, 2);
    for (let i = 0; i < 9; i++) { box(ctx, '#000000', x - 13 + (i >> 1), y - 16 + i, 25 - i, 1); if (i) box(ctx, c([6, 0, 1]), x - 12 + (i >> 1), y - 16 + i, 23 - i, 1); }
    box(ctx, '#000000', x + 8, y - 8, 2, 8); box(ctx, '#000000', x + 9, y - 15, 12, 2);
    for (let i = 0; i < load; i++) { box(ctx, '#000000', x - 11, y - 19 - i * 4, 20, 4); for (let k = 0; k < 18; k++) box(ctx, c(k % 4 < 2 ? [6, 0, 1] : [7, 7, 7]), x - 10 + k, y - 18 - i * 4, 1, 2); }
}

/** Those who have been here before, in the order in which they came; each has found a place of their own. */
export function drawField(ctx, field, line, cam, { time, light }) {
    const rows = field.map((look, i) => ({ look, i })).sort((a, b) => b.i % 2 - a.i % 2); // those behind first
    rows.forEach(({ look, i }) => {
        const [x, y] = [Math.round(line - cam) + 60 + (i >> 1) * 52 + (i % 2) * 22, LANE - (i % 2 ? 19 : 6)]; // two rows, and nobody lies on anybody
        const breath = flip(time * 0.5 + i * 0.37, 1.4);
        inLight(ctx, light, () => drawRunner(ctx, look, `back_${breath}`, x, y));
        drawCloth(ctx, x, y - 1 - (HIGHER[look] ?? 0), light, { colour: [[6, 0, 1], [1, 3, 6], [1, 4, 1]][i % 3], breath });
        if (i % 3 === 0) { const z = (time * 0.4 + i * 0.3) % 1; lettering(ctx, 'Z', Math.round(x + 20 + z * 7), Math.round(y - 14 - z * 14), z < 0.75 ? '#FFFFFF' : [5, 5, 6]); }
        else if (i % 3 === 1) { box(ctx, '#000000', x + 24, y - 9, 8, 9); box(ctx, [7, 5, 0], x + 25, y - 6, 5, 5); box(ctx, '#FFFFFF', x + 25, y - 8, 5, 2); } // within reach, that is what counts
    });
}

/** Behind and in front of whoever has just arrived. `t`: s since the line, `x`: where they lie on the screen. */
export function drawBrigade(ctx, t, x, { time, light, right, look }) {
    if (t < FALLS.comes) return;
    const stops = x + 46;
    const way = Math.min(1, (t - FALLS.comes) / (FALLS.covers - FALLS.comes - 0.25));
    const at = Math.round(right + 40 + (stops - right - 40) * way);
    const walks = way < 1;
    const y = LANE + 3;
    if (t >= FALLS.covers) drawCloth(ctx, x, LANE - 1 - (HIGHER[look] ?? 0), light, { open: Math.min(1, (t - FALLS.covers) * 4), breath: flip(time, 1.4) });
    drawBarrow(ctx, at - 4, y, light, time, t >= FALLS.covers ? 1 : 2);
    inLight(ctx, light, () => drawFolk(ctx, BRIGADE, walks ? `pull_${flip(time, 5)}` : t < FALLS.toasts ? `clap_${flip(time, 6)}` : `cheer_${flip(time, 3)}`, at + 22, y, { flip: true }));
    if (t >= FALLS.toasts) { // whoever wakes up is thirsty
        box(ctx, '#000000', x + 24, LANE - 9, 8, 9); box(ctx, [7, 5, 0], x + 25, LANE - 6, 5, 5); box(ctx, '#FFFFFF', x + 25, LANE - 8, 5, 2); box(ctx, '#000000', x + 32, LANE - 7, 2, 4);
    }
}
