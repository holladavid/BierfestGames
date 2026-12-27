/**
 * Grandpa. He sleeps at the regulars' table, his head on the wood and one arm stretched out, and
 * nobody has the heart to wake him (house rule 40). At Bottle Caps the arm is in the way
 * (bottle-caps/things.js); in the morning he is the coach, a whistle between his teeth
 * (shared/training/).
 */
import { box } from '../../render/woodwork.js';
import { snoreBubble } from '../trickArt.js';

const flip = (time, pace) => Math.floor(time * pace) % 2;

/** The arm on the table, from the hand on the left to the elbow; `y` is where it lies. */
export function drawSleepingArm(ctx, from, to, y) {
    box(ctx, '#000000', from + 3, y - 9, to - from, 12);
    box(ctx, [3, 4, 5], from + 4, y - 8, to - from, 10);
    box(ctx, [5, 6, 7], from + 4, y - 8, to - from, 2);
    box(ctx, '#FFFFFF', from + 4, y - 8, 3, 10);
    box(ctx, '#000000', from - 6, y - 7, 10, 9); // the hand
    box(ctx, [7, 5, 3], from - 5, y - 6, 9, 7);
    for (const dy of [-4, -2, 0]) box(ctx, [6, 4, 2], from - 5, y + dy, 5, 1);
}

/** The head on the table and the hat on the head; (x, y) is the top left corner of the face. */
export function drawSleepingHead(ctx, x, y) {
    box(ctx, '#000000', x - 1, y - 1, 21, 15);
    box(ctx, [7, 5, 3], x, y, 19, 13);
    box(ctx, [7, 3, 2], x + 3, y + 7, 4, 3);
    box(ctx, '#000000', x + 4, y + 4, 4, 1);
    box(ctx, [6, 6, 6], x - 1, y + 9, 12, 4); // the moustache does most of the snoring
    box(ctx, [5, 5, 5], x + 14, y - 1, 6, 14);
    box(ctx, '#000000', x + 2, y - 8, 22, 9);
    box(ctx, [1, 3, 1], x + 3, y - 7, 20, 7);
    box(ctx, [3, 5, 1], x + 3, y - 3, 20, 2);
    box(ctx, '#FFFFFF', x + 20, y - 13, 2, 7);
}

/** What is beside the table: back, braces, Lederhosen on a stool. `torso` and `shin` in pixels. */
export function drawGrandpasBack(ctx, left, top, { torso = 38, shin = 17 } = {}) {
    const seat = top + torso;
    box(ctx, '#000000', left - 1, top - 1, 24, torso + 2);
    box(ctx, [3, 4, 5], left, top, 22, torso);
    box(ctx, [2, 3, 4], left + 15, top, 7, torso);
    box(ctx, [4, 2, 0], left + 5, top, 3, torso); // braces
    box(ctx, '#000000', left - 6, seat, 30, 11);
    box(ctx, [3, 1, 0], left - 5, seat + 1, 28, 9);
    box(ctx, '#000000', left - 6, seat + 10, 10, shin);
    box(ctx, [6, 6, 5], left - 5, seat + 11, 8, shin - 6);
    box(ctx, [2, 1, 0], left - 8, seat + 5 + shin, 11, 4);
    box(ctx, '#000000', left + 2, seat + 11, 22, 5);
    box(ctx, [6, 4, 1], left + 3, seat + 12, 20, 3);
    for (const dx of [5, 18]) {
        box(ctx, '#000000', left + dx - 1, seat + 15, 5, shin - 5);
        box(ctx, [4, 2, 0], left + dx, seat + 15, 3, shin - 6);
    }
}

// --- The coach ----------------------------------------------------------------------------------------

export const SNORE = 3.2; // s from one to the next: in for a while, and out through the whistle
/** How far he is with it: { out: he breathes out, p: 0 to 1 of that }. */
export const snoreAt = (time) => {
    const t = (time % SNORE) / SNORE;
    return t < 0.45 ? { out: false, p: t / 0.45 } : { out: true, p: (t - 0.45) / 0.55 };
};

/**
 * At a small table of his own, looking to the left. (x, floor): the left end of it and what it stands
 * on; 84 pixels wide. In his hand there is a stopwatch from 1958. It still runs.
 */
export function drawCoach(ctx, x, floor, time) {
    const top = floor - 28;
    const { out, p } = snoreAt(time);
    const lift = out ? 0 : Math.round(p * 2);
    drawGrandpasBack(ctx, x + 61, top - 14 - lift, { torso: 26 + lift, shin: 15 });
    // the table
    for (const dx of [6, 46]) {
        box(ctx, '#000000', x + dx - 1, top + 5, 6, floor - top - 5);
        box(ctx, [4, 2, 0], x + dx, top + 5, 4, floor - top - 6);
        box(ctx, [6, 4, 1], x + dx, top + 5, 1, floor - top - 6);
    }
    box(ctx, '#000000', x - 1, top - 1, 62, 7);
    box(ctx, [5, 3, 1], x, top, 60, 5);
    box(ctx, [7, 5, 2], x, top, 60, 1);
    box(ctx, [3, 1, 0], x, top + 4, 60, 1);
    drawSleepingArm(ctx, x + 13, x + 62, top - 2);
    // the stopwatch, and the hand that goes round it
    box(ctx, '#000000', x + 1, top - 12, 11, 12);
    box(ctx, [7, 5, 0], x + 2, top - 11, 9, 10);
    box(ctx, '#FFFFFF', x + 3, top - 10, 7, 8);
    box(ctx, '#000000', x + 5, top - 14, 3, 3);
    const [dx, dy] = [[0, -2], [2, -1], [2, 1], [0, 2], [-2, 1], [-2, -1]][Math.floor(time * 2) % 6];
    box(ctx, '#000000', x + 6, top - 6, 1, 1);
    box(ctx, [7, 0, 0], x + 6 + dx, top - 6 + dy, 1, 1);
    box(ctx, [7, 0, 0], x + 6 + Math.sign(dx), top - 6 + Math.sign(dy), 1, 1);

    const [hx, hy] = [x + 40, top - 20 - lift];
    drawSleepingHead(ctx, hx, hy);
    // the whistle; its ribbon goes round his neck
    const wx = hx - 9;
    for (let i = 0; i < 12; i++) box(ctx, [6, 0, 1], wx + 5 + i, hy + 12 + (i > 3 && i < 9 ? 1 : 0), 1, 1);
    box(ctx, '#000000', wx - 1, hy + 7, 11, 7);
    box(ctx, [7, 6, 1], wx, hy + 8, 9, 5);
    box(ctx, [7, 7, 5], wx, hy + 8, 9, 1);
    box(ctx, '#000000', wx + 2, hy + 7, 3, 2);
    if (out && p < 0.75) { // tweet
        box(ctx, [5, 2, 0], wx + 2 + flip(time, 20) * 2, hy + 10, 2, 2);
        for (let i = 0; i < 3; i++) {
            const far = Math.round(((p * 2.2 + i / 3) % 1) * 10);
            box(ctx, '#FFFFFF', wx - 3 - far, hy + 6 - (far >> 1) - i, 2, 1);
        }
    } else if (!out) snoreBubble(ctx, hx - 1, hy + 5, 2 + Math.round(p * 3));
}
/** Where his dreams come from. */
export const COACH_HEAD = { x: 42, y: -48 };
