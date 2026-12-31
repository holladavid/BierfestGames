import { box } from '../../../render/woodwork.js';
import { GUESTS, drawFolk, idlePose } from '../../../shared/fair/folk.js';
import { lettering } from '../stalls.js';
import { drawHope } from '../hearts.js';
import { LANE, drawGoose } from '../things.js';
import { TRICKS } from '../tricks.js';
import { LONGEST } from './Striker.js';
import { QUEUE } from './Wheat.js';

// What happens at the stations beside the way, where everybody is as small as they are when they run: the queue, the
// laps round the dung heap, and the high striker.

const flip = (time, pace) => Math.floor(time * pace) % 2;
const SLOT = 21;                // px between two in the queue
const PASSES = 0.34;            // s, as in the rules
export const STUMP = 18;        // px in front of whoever has the mallet
const BEHIND = 0.85;            // rad that the goose is behind
const BELL = 55;                // where it hangs

// --- Where somebody is, and what they do ------------------------------------------------------------------------

/** On the way round the heap: from the front to the right, behind it, and back. */
const roundAt = (a, { rx, ry }) => ({ dx: Math.round(Math.sin(a) * rx), lift: Math.round((1 - Math.cos(a)) * ry), flip: Math.cos(a) < 0 });
const angleOf = ({ lap, course }) => (lap / course.lap) * Math.PI * 2;

/** For somebody who runs laps. */
export function lapPose(runner) {
    const { lap, speed, course } = runner;
    const step = Math.floor(lap / (speed > 84 ? 13 : 10)) % 4;
    return { pose: `${speed > 84 ? 'run' : 'jog'}_${step}`, ...roundAt(angleOf(runner), course.heap) };
}

/** For somebody who is at a station. */
export function stationPose({ id, rules }, time) {
    if (id === 'lukas') {
        const { does, helped, rings } = rules;
        if (helped) return { pose: `dizzy_${flip(time, 3)}` };
        if (does === 'BOWS') return { pose: rules.age < 0.25 ? 'jog_1' : rules.age < TRICKS.liver.bow - 0.09 ? 'bang_0' : 'bang_1' };
        if (rules.iron && does === 'RISES' && rules.ends === null) return { pose: 'bang_1' };
        if (rules.ends !== null && rings) return { pose: `win_${flip(time, 6)}` };
        return { pose: { READY: 'idle_0', RAISES: 'windup_0', STRIKES: 'strike_0', RISES: 'strike_0', SINKS: 'miss_0' }[does] };
    }
    if (id === 'loo') return { pose: `squirm_${flip(time, 6)}`, away: true };
    if (id !== 'wheat') return { pose: 'jog_1' };
    const dx = Math.round((rules.passed + (rules.passing > 0 ? 1 - rules.passing / (rules.held ? TRICKS.regular.slot : PASSES) : 0)) * SLOT);
    if (rules.phase === 'QUEUE' && rules.stunned > 0) return { pose: `dizzy_${flip(time, 6)}`, dx };
    return { pose: rules.held ? `jog_${Math.floor(time * 12) % 4}` : rules.passing > 0 ? `duck_${Math.floor(time * 14) % 4}` : `jog_${1 + flip(time, 3) * 2}`, dx };
}

// --- The queue ---------------------------------------------------------------------------------------------------

/** [y of the feet, draw] for everybody in front; `lit(draw)`: in the light of the hour. */
export function queueParts(ctx, { course, station: { rules } }, cam, time, lit) {
    const { at } = course.station('wheat');
    return Array.from({ length: QUEUE }, (_, i) => [LANE - 3, () => {
        const x = at - cam + 24 + i * SLOT;
        const next = i === rules.passed && rules.phase === 'QUEUE' && !rules.passing;
        const { does } = rules.guest;
        const looks = next && does === 'looks';
        if (rules.held) { // one steps aside for a judge, and for his friends
            const past = i < rules.passed || (i === rules.passed && rules.passing > 0);
            lit(() => drawFolk(ctx, GUESTS[(i * 5 + 1) % GUESTS.length], past ? `clap_${flip(time + i * 0.3, 5)}` : 'stand_0', x, LANE - (past ? 10 : 3), { flip: true }));
            return;
        }
        lit(() => drawFolk(ctx, GUESTS[(i * 5 + 1) % GUESTS.length], looks ? (rules.stunned > 0 ? `cheer_${flip(time, 8)}` : 'hold_0') : next && does === 'turns' ? 'stand_1' : idlePose(i * 4, time), x, LANE - 3, { flip: looks || (next && does === 'turns' && flip(time, 9) === 1) }));
        if (!next || does === 'away') return;
        box(ctx, '#000000', x - 6, LANE - 67, 13, 14);
        box(ctx, looks ? [7, 1, 0] : '#FFFFFF', x - 5, LANE - 66, 11, 12);
        lettering(ctx, looks ? '!' : '?', x + 1, LANE - 56, looks ? '#FFFFFF' : '#000000');
    }]);
}

// --- Laps of honour, for the goose ----------------------------------------------------------------------------------

/** Whether the runner is behind the heap just now. */
export const isBehind = (runner) => Math.cos(angleOf(runner)) < 0;

/** She lives there, and she has not been asked. `behind`: only if she is behind the heap, or only if she is not. */
export function drawChase(ctx, runner, cam, { time, light, behind }) {
    const { laps, course: { heap } } = runner;
    const a = angleOf(runner) - BEHIND;
    if (!behind) {
        const [x, y] = [Math.round(heap.x - cam), LANE - 78]; // how many times more, on a slate
        box(ctx, '#000000', x - 19, y, 39, 13);
        box(ctx, [1, 2, 1], x - 18, y + 1, 37, 11);
        lettering(ctx, `LAPS ${laps}`, x + 1, y + 9, '#FFFFFF', { font: 'bold 7px monospace' });
    }
    if (Math.cos(a) < 0 !== behind) return;
    const { dx, lift, flip: left } = roundAt(a, heap);
    const x = Math.round(heap.x - cam) + dx;
    drawGoose(ctx, x, LANE + 1 - lift, { time, light, angry: true, flip: !left });
}

// --- The high striker ----------------------------------------------------------------------------------------------------

/** How long the mallet has been up, and the golden part in which it has to come down. The hotter the heart, the wider. */
function drawPower(ctx, rules, x, time) {
    const [y, h] = [LANE - 82, 66];
    const row = (s) => Math.round(y + h - Math.min(1, s / LONGEST) * h);
    const [from, to] = rules.zone.map(row);
    box(ctx, '#000000', x - 2, y - 2, 14, h + 4);
    box(ctx, [6, 4, 2], x - 1, y - 1, 12, h + 2);
    box(ctx, '#000000', x, y, 10, h);
    box(ctx, [2, 2, 3], x + 1, from, 8, y + h - from - 1);
    box(ctx, [4, 0, 0], x + 1, y + 1, 8, to - y - 1);
    box(ctx, rules.now && flip(time, 16) ? '#FFFFFF' : [7, 6, 0], x + 1, to, 8, from - to);
    const up = rules.does === 'RAISES' ? rules.raised : rules.does === 'READY' ? 0 : rules.raised * Math.max(0, 1 - rules.age / 0.15);
    const at = row(up) - (rules.does === 'READY' ? 2 : 0);
    if (rules.does === 'RAISES') box(ctx, [7, 7, 5], x + 3, at, 4, y + h - at - 1);
    box(ctx, '#000000', x - 5, at - 3, 20, 6);
    box(ctx, rules.raised > rules.zone[1] && rules.does === 'RAISES' ? [7, 2, 0] : '#FFFFFF', x - 4, at - 2, 18, 4);
    drawHope(ctx, rules.hopes, x + 5, y - 11, time);
}

/** The stump that is hit, in front of the tower; pressed down while the weight is on its way. */
export function strikerParts(ctx, { course, station }, cam, { time, colour }) {
    const { x, at } = course.station('lukas');
    const mid = at - cam + STUMP;
    const rules = station?.id === 'lukas' ? station.rules : null;
    const down = rules && (rules.does === 'RISES' || (rules.does === 'STRIKES' && rules.age > 0.06)) && rules.ends === null ? 3 : 0;
    const parts = [[LANE - 1, () => {
        box(ctx, '#000000', mid - 8, LANE - 13, 17, 13);
        box(ctx, colour([5, 3, 1]), mid - 7, LANE - 12, 15, 11);
        box(ctx, colour([3, 2, 0]), mid + 2, LANE - 12, 6, 11);
        for (const d of [-5, -1, 4]) box(ctx, colour([2, 1, 0]), mid + d, LANE - 10, 1, 7);
        box(ctx, '#000000', mid - 6, LANE - 18 + down, 13, 6 - down);
        box(ctx, colour([6, 1, 1]), mid - 5, LANE - 17 + down, 11, 4 - down);
        box(ctx, '#000000', mid + 8, LANE - 5, 4, 3); // and a lever, back to the tower
    }]];
    if (!rules) return parts;
    parts.push([LANE + 2, () => {
        const px = at - cam;
        if (!rules.iron && !rules.helped && rules.ends === null) drawPower(ctx, rules, px - 34, time);
        if (rules.does === 'RISES' && rules.age < 0.14 && !rules.helped) for (let i = 0; i < 6; i++) { // splinters
            const a = rules.age / 0.14;
            box(ctx, i % 2 ? [7, 6, 1] : '#FFFFFF', Math.round(mid + (i - 2.5) * 6 * a), Math.round(LANE - 19 - (6 + (i * 5) % 9) * a), 2, 2);
        }
        if (rules.does === 'RISES' && rules.ends !== null && rules.high > 0.97) for (let i = 0; i < 8; i++) { // DING
            const a = (i * Math.PI) / 4 + 0.2;
            const r = 11 + flip(time, 12) * 4;
            box(ctx, flip(time + i, 9) ? '#FFFFFF' : [7, 6, 1], Math.round(x - cam + 48 + Math.cos(a) * r) - 1, Math.round(BELL + Math.sin(a) * r) - 1, 3, 3);
        }
    }]);
    return parts;
}
