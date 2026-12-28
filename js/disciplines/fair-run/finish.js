import { inLight, litStyle } from '../../render/light.js';
import { rgb } from '../../render/palette.js';
import { box } from '../../render/woodwork.js';
import { BRIGADE, drawFolk, drawRunner, faceOf } from './folk.js';
import { disc, lettering } from './stalls.js';
import { LANE } from './things.js';

// Behind the line. Nobody stands for long: a few more steps, then the knees, then the grass. But the fire brigade has done a
// course: a funnel, a hose, a Mass, and whoever was dead a moment ago stands there like a hero, with a tablecloth round the
// shoulders. Those who have been here before cheer, or they have had two.

const flip = (time, pace) => Math.floor(time * pace) % 2;
/** s after the line: that is when it happens. */
export const FALLS = { arms: 0.7, knees: 1.05, flat: 1.4, comes: 1.5, rolls: 2.2, kneels: 2.8, hose: 3, pours: 3.2, wakes: 5, stands: 5.45, all: 7.4 };
const HIGHER = { sepp: 10 };    // px: he lies on his chair
const STUMBLES = 24;            // px that the legs go on by themselves

/** What the runner looks like `t` s after the line: { pose, dx, on: 'feet' | 'grass' }. */
export function finishPose(t, time) {
    const dx = Math.round(Math.min(1, t / FALLS.flat) * STUMBLES);
    if (t < FALLS.arms) return { pose: `win_${flip(time, 5)}`, dx };
    if (t < FALLS.knees) return { pose: 'trip_0', dx };
    if (t < FALLS.flat) return { pose: 'trip_1', dx };
    if (t < FALLS.rolls) return { pose: 'flat_0', dx, lies: true, stars: true };
    if (t < FALLS.wakes) return { pose: `back_${flip(time, t < FALLS.pours ? 1.6 : 5)}`, dx, lies: true, stars: t < FALLS.pours + 0.6 };
    if (t < FALLS.stands) return { pose: 'up_0', dx, up: Math.round(Math.sin(((t - FALLS.wakes) / (FALLS.stands - FALLS.wakes)) * Math.PI) * 26), cape: true };
    return { pose: `strong_${flip(time, 5)}`, dx, up: flip(time, 5) * 2, cape: true };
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
        const [x, y] = [Math.round(line - cam) + 104 + (i >> 1) * 48 + (i % 2) * 24, LANE - (i % 2 ? 19 : 4)]; // two rows, and nobody lies on anybody
        if (i % 2 === 0) { // on their feet again, and thirsty
            drawCape(ctx, x, y, light, time + i * 0.3);
            inLight(ctx, light, () => drawRunner(ctx, look, `triumph_${flip(time + i * 0.21, 2.4)}`, x, y, { flip: true }));
            return;
        }
        const breath = flip(time * 0.5 + i * 0.37, 1.4);
        inLight(ctx, light, () => drawRunner(ctx, look, `back_${breath}`, x, y));
        drawCloth(ctx, x, y - 1 - (HIGHER[look] ?? 0), light, { colour: [[6, 0, 1], [1, 3, 6], [1, 4, 1]][i % 3], breath });
        if (i % 4 === 1) { const z = (time * 0.4 + i * 0.3) % 1; lettering(ctx, 'Z', Math.round(x + 20 + z * 7), Math.round(y - 14 - z * 14), z < 0.75 ? '#FFFFFF' : [5, 5, 6]); }
        else { box(ctx, '#000000', x + 24, y - 9, 8, 9); box(ctx, [7, 5, 0], x + 25, y - 6, 5, 5); box(ctx, '#FFFFFF', x + 25, y - 8, 5, 2); } // within reach, that is what counts
    });
}

/** What somebody wears who has been through all this: over the shoulders, like after a marathon, only with rings from mugs on it. */
export function drawCape(ctx, x, ground, light, time) {
    const c = (tone) => litStyle(rgb(tone), light);
    const blows = Math.floor(time * 9) % 4;
    for (let dy = 0; dy < 24; dy++) {
        const wide = 9 + (dy >> 1) + Math.round(Math.sin(dy * 0.32 + blows * 1.57) * 2);
        const left = x + 1 - wide;
        box(ctx, '#000000', left - 1, ground - 27 + dy, wide + 2, 1);
        for (let dx = 0; dx < wide; dx++) box(ctx, c(((dx + 40 - wide) >> 2) + (dy >> 2) & 1 ? [6, 0, 1] : [7, 7, 7]), left + dx, ground - 27 + dy, 1, 1);
    }
    for (let dx = 0; dx < 20; dx += 3) box(ctx, c([7, 7, 7]), x - 19 + dx, ground - 3, 1, 2);
}

/** A funnel, half a litre and a yard of hose: that is what the fire brigade calls first aid. (hx, hy) is the hand, (mx, my) the mouth. */
function drawFirstAid(ctx, [hx, hy], [mx, my], full, light, time) {
    const c = (tone) => litStyle(rgb(tone), light);
    const at = (s) => [Math.round((1 - s) ** 2 * hx + 2 * (1 - s) * s * (hx - 10) + s * s * mx), Math.round((1 - s) ** 2 * (hy + 6) + 2 * (1 - s) * s * (my + 6) + s * s * my)];
    for (const [grow, colour] of [[1, '#000000'], [0, c([3, 5, 7])]]) for (let i = 0; i <= 48; i++) { const [x, y] = at(i / 48); box(ctx, colour, x - 1 - grow, y - 1 - grow, 3 + grow * 2, 3 + grow * 2); }
    if (full > 0) for (let i = 0; i < 6; i++) { const [x, y] = at((time * 1.5 + i / 6) % 1); box(ctx, [7, 6, 1], x - 1, y - 1, 3, 3); box(ctx, '#FFFFFF', x, y - 1, 1, 1); } // it goes down in lumps
    for (let dy = 0; dy < 10; dy++) {
        const half = Math.max(1, 9 - dy);
        box(ctx, '#000000', hx - half - 1, hy - 4 + dy, half * 2 + 3, 1);
        box(ctx, dy / 9 >= 1 - full ? (dy < 10 - full * 9 + 1 ? '#FFFFFF' : c([7, 5, 0])) : c([5, 5, 6]), hx - half, hy - 4 + dy, half * 2 + 1, 1);
    }
    box(ctx, '#000000', hx - 11, hy - 6, 23, 3); box(ctx, c([7, 6, 1]), hx - 10, hy - 5, 21, 1);
}

/** Behind and in front of whoever has just arrived. `t`: s since the line, `x`: where they lie on the screen. */
export function drawBrigade(ctx, t, x, { time, light, right, look }) {
    if (t < FALLS.comes) return;
    const stops = x + 40;
    const way = Math.min(1, (t - FALLS.comes) / (FALLS.kneels - FALLS.comes));
    const at = Math.round(right + 40 + (stops - right - 40) * way);
    const y = LANE + 3;
    const pours = t >= FALLS.hose && t < FALLS.wakes;
    drawBarrow(ctx, at + 22, y, light, time, t >= FALLS.wakes ? 1 : 2);
    const pose = way < 1 ? `pull_${flip(time, 5)}` : t < FALLS.hose ? 'stand_0' : pours ? `pour_${flip(time, 3)}` : `cheer_${flip(time, 4)}`;
    inLight(ctx, light, () => drawFolk(ctx, BRIGADE, pose, at + (way < 1 ? 44 : 0), y, { flip: true }));
    if (way >= 1) { box(ctx, '#000000', at - 1, y - 24, 6, 6); box(ctx, '#FFFFFF', at, y - 23, 4, 4); box(ctx, [7, 0, 2], at + 1, y - 22, 2, 2); } // he has a band round his arm, so he is allowed to do this
    if (!pours) return;
    const face = faceOf('back_0');
    drawFirstAid(ctx, [at - 10, y - 42 - flip(time, 3)], [x + face.x + 9, LANE + face.y - 3 - (HIGHER[look] ?? 0)], 1 - Math.max(0, Math.min(1, (t - FALLS.pours) / (FALLS.wakes - FALLS.pours - 0.15))), light, time);
}
