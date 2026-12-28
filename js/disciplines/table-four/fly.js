import { drawn } from '../../render/phases.js';
import { grainAt } from '../../render/woodwork.js';
import { drawFlyUpClose } from '../../shared/inn/fly.js';
import { DOES } from './Toast.js';

// The fly of the house is here as well, and from close up. It walks over the mats while everybody is supposed to look at them,
// and when somebody calls it takes itself to where nobody chases it away: to grandpa's nose.

const FLIGHT = 0.45;            // s
const LEG = 0.9;                // s from one place on the mat to the next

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
        drawFlyUpClose(ctx, at.x, at.y, { ...at, time });
        return;
    }
    if (!nose) return;
    const called = toast.does === DOES.CALL ? toast.age : FLIGHT;
    const p = Math.min(1, called / FLIGHT);
    if (p >= 1) { // every time he breathes out it has to hold on
        const breath = Math.sin(time * 2.4) > 0.4 ? 1 : 0;
        drawFlyUpClose(ctx, nose.x, nose.y - breath, { left: true, rubs: !breath, wings: Boolean(breath), time });
        return;
    }
    const from = walk(drawn(toast.plan.callsAt), area, turn);
    drawFlyUpClose(ctx, Math.round(from.x + (nose.x - from.x) * p), Math.round(from.y + (nose.y - from.y) * p - Math.sin(p * Math.PI) * 26 + Math.sin(p * 20) * 3), { wings: true, time: now });
}
