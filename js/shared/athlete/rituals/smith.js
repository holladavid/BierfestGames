import { rgb } from '../../../render/palette.js';
import { BLACK, WHITE, box, rect } from '../frontPixels.js';
import * as snd from './sounds.js';
import { crack, ease, flip, frame, path, say, span, ting } from './props.js';

// The Smith of the Lower Village is nobody's to pick, but he has a habit as well: he has brought an
// anvil, and the finger he is going to pull with lifts it.

const IRON = [rgb([4, 4, 5]), rgb([2, 2, 3]), rgb([6, 6, 7])];

/** (x, y): the ring on top that the little finger goes through. */
function anvil(ctx, x, y) {
    box(ctx, IRON[1], x - 2, y - 3, 5, 5);
    rect(ctx, BLACK, x, y - 1, 1, 2);
    box(ctx, IRON[0], x - 10, y + 3, 21, 5);
    box(ctx, IRON[0], x - 15, y + 4, 6, 3); // the horn
    rect(ctx, IRON[2], x - 14, y + 3, 24, 1);
    box(ctx, IRON[1], x - 5, y + 8, 11, 4);
    box(ctx, IRON[0], x - 9, y + 12, 19, 4);
    rect(ctx, IRON[2], x - 8, y + 12, 17, 1);
}

const liftOf = (t) => (t < 0.8 ? 0 : t < 1.9 ? ease(span(t, 0.8, 1.15)) - (t > 1.4 ? ease(span(t, 1.4, 1.6)) * 0.35 - ease(span(t, 1.6, 1.8)) * 0.35 : 0) : 1 - span(t, 2.35, 2.5) ** 2);

export const smith = {
    line: 'WARMS UP THE PINKY',
    seconds: 3.4,
    highlight: [0.7, 2.7],
    pose(t) {
        const up = liftOf(t);
        const pose = { right: { x: 17, y: Math.round(24 - up * 29) }, crouch: Math.round((1 - up) * 5), knees: up < 0.5 ? [-2, 2] : [0, 0] };
        if (t > 0.75 && t < 1.2) Object.assign(pose, { eyes: 'strain', mouth: 'grit', bob: flip(t, 12) });
        else if (t >= 1.2 && t < 2.3) Object.assign(pose, { eyes: 'side', mouth: 'flat' });
        else if (t > 2.5) Object.assign(pose, { eyes: 'shut', mouth: 'smile' });
        return pose;
    },
    front(ctx, t, { right }) {
        const dropped = t > 2.35;
        const at = dropped
            ? path(t, [[2.35, right.x + 1, right.y + 3], [2.5, right.x + 1, frame.floor - 16]])
            : { x: right.x + 1, y: Math.min(right.y + 3, frame.floor - 16) };
        anvil(ctx, at.x, at.y);
        if (!dropped) { // that little finger
            box(ctx, rgb([7, 5, 3]), at.x - 1, at.y - 4, 2, 5);
            rect(ctx, WHITE, at.x - 1, at.y - 4, 1, 1);
        }
        if (t > 1.2 && t < 2.2) ting(ctx, right.x + 8, right.y - 2, span(t, 1.25, 1.65));
        if (t > 1.25 && t < 2.3) say(ctx, 'TOO LIGHT.', { x: 118, y: 74 });
        crack(ctx, at.x, frame.floor - 3, t - 2.5);
    },
    cues: [[0.75, snd.grumble], [1.25, snd.shing], [2.5, snd.thud], [2.52, snd.clinks]]
};
