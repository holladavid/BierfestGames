import { box, grainAt } from '../../render/woodwork.js';
import { drawn } from './table.js';
import { DOES } from './Toast.js';

// The fly of the house is here as well, and from close up. It walks over the mats while everybody is supposed to look at them,
// and when somebody calls it takes itself to where nobody chases it away: to grandpa's nose.

const FLIGHT = 0.45;            // s
const LEG = 0.9;                // s from one place on the mat to the next

const SITS = ['....www.www..', '...wWWwWWWw..', '.kkkwWWWWw...', 'rRkkkwwwwkkk.', 'rrkkkkkkkkkkk', '.kkkkkkkkkk..', '..k.k..k.k...', '.k..k...k.k..'];
const HUMS = ['w..........w.', '.wWw....wWw..', '.kkwWwwWWw...', 'rRkkkwwkkkkk.', 'rrkkkkkkkkkkk', '.kkkkkkkkkk..', '...kk..kk....'];
const COLOURS = { k: [1, 1, 2], w: [3, 4, 5], W: [6, 7, 7], r: [6, 0, 0], R: [7, 4, 3] };

/** (x, y): where its feet are. `wings`: they are a blur; `rubs`: it washes its hands. */
function draw(ctx, x, y, { left = false, wings = false, rubs = false, time = 0 } = {}) {
    const beat = Math.floor(time * 24) % 2;
    const rows = wings && beat ? HUMS : SITS;
    rows.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) {
            if (row[i] !== '.') box(ctx, COLOURS[row[i]], x + (left ? i - 6 : 6 - i), y - rows.length + 1 + j, 1, 1);
        }
    });
    if (rubs && Math.floor(time * 9) % 2) box(ctx, COLOURS.k, x + (left ? -7 : 6), y - 1, 2, 1);
}

/** Where it is on a mat of that size at that moment: from place to place, stop and go. */
function walk(time, { x, y, w, h }, seed) {
    const leg = Math.floor(time / LEG);
    const place = (n) => [x + Math.floor(grainAt(n + seed, 17) * w), y + Math.floor(grainAt(n + seed, 41) * h)];
    const [from, to] = [place(leg), place(leg + 1)];
    const p = Math.min(1, (time - leg * LEG) / (LEG * 0.6));
    return { x: Math.round(from[0] + (to[0] - from[0]) * p), y: Math.round(from[1] + (to[1] - from[1]) * p), left: to[0] < from[0], rubs: p >= 1 };
}

/** `mats`: the two of them as [x, y, w, h]; `nose`: where grandpa has his, or null. */
export function drawTheFly(ctx, { toast, phase, turn, time: now }, mats, nose) {
    if (phase !== 'TOAST' || !toast || toast.plan.fly === null) return;
    const time = drawn(now);
    const [x, y, w, h] = mats[toast.plan.fly];
    const area = { x: x + 18, y: y + 12, w: w - 30, h: h - 15 };
    if (toast.does === DOES.LURK) {
        const at = walk(drawn(toast.quiet), area, turn);
        draw(ctx, at.x, at.y, { ...at, time });
        return;
    }
    if (!nose) return;
    const called = toast.does === DOES.CALL ? toast.age : FLIGHT;
    const p = Math.min(1, called / FLIGHT);
    if (p >= 1) { // every time he breathes out it has to hold on
        const breath = Math.sin(time * 2.4) > 0.4 ? 1 : 0;
        draw(ctx, nose.x, nose.y - breath, { left: true, rubs: !breath, wings: Boolean(breath), time });
        return;
    }
    const from = walk(drawn(toast.plan.callsAt), area, turn);
    draw(ctx, Math.round(from.x + (nose.x - from.x) * p), Math.round(from.y + (nose.y - from.y) * p - Math.sin(p * Math.PI) * 26 + Math.sin(p * 20) * 3), { wings: true, time: now });
}
