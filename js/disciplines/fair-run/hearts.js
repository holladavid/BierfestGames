import { box } from '../../render/woodwork.js';
import { PANEL } from './stations/panel.js';
import { gingerbread, lettering } from './stalls.js';

// Gingerbread hearts, as they are won at a fair. There is one at every stall for whoever does it the way it should be
// done; it hangs at the corner of the stall as long as it can still be won, and breaks as soon as it cannot.

const SAYS = { wheat: ['DOWN IN', 'ONE!'], candy: ['CLOUD', 'NINE!'], cans: ['SURE', 'SHOT!'], sausages: ['MAHL-', 'ZEIT!'], lukas: ['ONE', 'BLOW!'], carousel: ['KING OF', 'CHAIRS'], loo: ['NOT A', 'DROP!'] };
const AWARD = { grows: 0.16, stays: 1.05, flies: 0.45 };        // s
const FROM = { x: 160, y: 90, r: 23 };
/** s until it is where it belongs. */
export const ARRIVES = AWARD.stays + AWARD.flies;

const BREAD = [5, 2, 0];
const SUGAR = [7, 7, 6];

/** One that has just been won: it shows itself, and then goes to its place at (toX, toY). `age` in s. */
export function drawAward(ctx, id, age, toX, toY) {
    if (age >= ARRIVES) return;
    const flies = Math.max(0, Math.ceil(((age - AWARD.stays) / AWARD.flies) * 7) / 7); // in steps
    const r = age < AWARD.grows ? 6 + Math.round((age / AWARD.grows) * 19) : Math.max(5, Math.round(FROM.r * (1 - flies * 0.85) + (age < AWARD.grows + 0.08 ? 3 : 0)));
    const swings = flies ? 0 : Math.round(Math.sin(age * 9) * 2);
    const [x, y] = [Math.round(FROM.x + (toX - FROM.x) * flies) + swings, Math.round(FROM.y + (toY - FROM.y) * flies ** 1.6)];
    if (!flies) for (let i = 0; i < 10; i++) { // sugar, all over the place
        const a = (i / 10) * Math.PI * 2 + 0.3;
        const far = 14 + Math.min(1, age / 0.5) * (16 + (i * 7) % 13);
        if (age < 0.7) box(ctx, i % 2 ? '#FFFFFF' : [7, 6, 1], Math.round(x + Math.cos(a) * far), Math.round(y + Math.sin(a) * far * 0.9), 2, 2);
    }
    if (r > 12) for (const dx of [-7, 6]) { box(ctx, '#000000', x + dx - 1, y - r - 9, 4, 12); box(ctx, [6, 0, 1], x + dx, y - r - 9, 2, 12); } // on a ribbon
    gingerbread(ctx, x, y, r, BREAD);
    if (r > 12) {
        gingerbread(ctx, x, y, r - 3, [6, 3, 1], SUGAR);
        SAYS[id].forEach((line, i) => lettering(ctx, line, x + 1, y - 2 + i * 9, '#FFFFFF', { font: '6px monospace' }));
    }
}

/** Whether there is still one to be won, at (x, y): whole, or in two halves. */
export function drawHope(ctx, whole, x, y, time) {
    if (whole) {
        const beats = time % 0.9 < 0.12 ? 1 : 0;
        gingerbread(ctx, x, y - beats, 7, [6, 1, 1], '#000000');
        box(ctx, [7, 5, 5], x - 4, y - 4 - beats, 2, 2);
        return;
    }
    gingerbread(ctx, x, y, 7, [3, 2, 2], '#000000');
    for (const [dx, dy] of [[0, -5], [-1, -4], [-1, -3], [0, -2], [1, -1], [0, 0], [-1, 1], [0, 2], [1, 3], [0, 4], [0, 5]]) box(ctx, '#000000', x + dx, y + dy, 1, 1);
}

/** At the corner of the stall. */
export const HOPE = { x: PANEL.x - 1, y: PANEL.y + 1 };
