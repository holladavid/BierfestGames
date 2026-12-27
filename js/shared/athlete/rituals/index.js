import { drawFrontFigure } from '../front.js';
import { riseOf, shouldersUp } from '../builds.js';
import { CX, FEET } from '../frontPixels.js';
import { MEN } from './men.js';
import { WOMEN } from './women.js';
import { frame } from './props.js';
import { burgl } from './burgl.js';
import { smith } from './smith.js';

/**
 * What each of the sixteen has to do before a turn can start: the habit their story is about.
 *
 *   line     what the sign below the stage says, up to 20 letters
 *   seconds  how long it takes, about four
 *   highlight  [from, to] of the best two seconds: what is left of it from the second time on
 *   pose(t)  what is different from standing there, as drawFrontFigure() wants it
 *   front(ctx, t, at)   the things that go with it, in the coordinates of front.js and of a plain
 *            figure: they move up and down with the head. `at` says where head, mouth, hand and fist
 *            are, frame.floor (props.js) where the ground is
 *   behind(ctx, t, up)  what stands or happens behind the figure, on the ground; `up` { head, shoulders,
 *            seat }: how much higher these are than on the plain figure
 *   cues     [second, sound(synth)] in the order they are heard
 *
 * Every figure moves in twelve drawn phases a second, as the sprites of the time did.
 */
export const RITUALS = { ...MEN, ...WOMEN };

/** Also for those who only drop in. */
export const ritualOf = ({ id }) => RITUALS[id] ?? { smith, burgl }[id];

const PHASES = 12;

/** (x, y) is the ground under the figure. Returns what drawFrontFigure() returns. */
export const drawRitual = (ctx, look, x, y, seconds) => drawScene(ctx, ritualOf(look), look, x, y, seconds);

const HEADSTAND = FEET + 91; // the top of Gretl's hair is where her feet have been

/**
 * Something a figure does, described as above; also what the drinks are made of (drinks/).
 * A pose may say `headstand`: then the figure, and what `held` draws, are upside down.
 */
export function drawScene(ctx, ritual, look, x, y, seconds) {
    const t = Math.min(ritual.seconds, Math.floor(seconds * PHASES) / PHASES);
    const [dx, dy] = [Math.round(x) - CX, Math.round(y) - FEET];
    const up = { head: riseOf(look), shoulders: shouldersUp(look), seat: look.build.legs };
    const inPlace = (draw, at, lift = 0) => {
        frame.floor = FEET + lift;
        ctx.save();
        ctx.translate(dx, dy - lift);
        draw(ctx, t, at);
        ctx.restore();
    };
    if (ritual.behind) inPlace(ritual.behind, up);
    const pose = { time: t, bob: Math.floor(t * 2) % 2, ...ritual.pose(t) };
    if (pose.headstand) {
        inPlace(() => {
            ctx.translate(0, HEADSTAND - up.head);
            ctx.scale(1, -1);
            ritual.held(ctx, t, drawFrontFigure(ctx, look, CX, FEET, { ...pose, shadow: false }));
        });
        if (ritual.front) inPlace(ritual.front, null);
        return null;
    }
    const body = drawFrontFigure(ctx, look, x, y, pose);
    const at = Object.fromEntries(Object.entries(body).map(([part, place]) => [part, place && { x: place.x - dx, y: place.y - dy + up.head }]));
    // a hand on the hip is not reported: it is always in the same place
    const hip = 138 + up.head - up.seat;
    at.hand ??= { x: CX - 14, y: hip };
    at.right ??= { x: CX + 14, y: hip };
    if (ritual.front) inPlace(ritual.front, at, up.head);
    return body;
}
