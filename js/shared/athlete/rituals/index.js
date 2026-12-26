import { drawFrontFigure } from '../front.js';
import { CX, FEET } from '../frontPixels.js';
import { MEN } from './men.js';
import { WOMEN } from './women.js';

/**
 * What each of the sixteen has to do before a turn can start: the habit their story is about.
 *
 *   line     what the sign below the stage says, up to 20 letters
 *   seconds  how long it takes, about four
 *   highlight  [from, to] of the best two seconds: what is left of it from the second time on
 *   pose(t)  what is different from standing there, as drawFrontFigure() wants it
 *   behind(ctx, t, at), front(ctx, t, at)   the things that go with it, behind and in front of the
 *            figure, in the coordinates of front.js; `at` says where head, mouth, hand and fist are
 *   cues     [second, sound(synth)] in the order they are heard
 *
 * Every figure moves in twelve drawn phases a second, as the sprites of the time did.
 */
export const RITUALS = { ...MEN, ...WOMEN };

const PHASES = 12;

/** (x, y) is the ground under the figure. Returns what drawFrontFigure() returns. */
export const drawRitual = (ctx, look, x, y, seconds) => drawScene(ctx, RITUALS[look.id], look, x, y, seconds);

const HEADSTAND = FEET + 91; // the top of Gretl's hair is where her feet have been

/**
 * Something a figure does, described as above; also what the drinks are made of (drinks/).
 * A pose may say `headstand`: then the figure, and what `held` draws, are upside down.
 */
export function drawScene(ctx, ritual, look, x, y, seconds) {
    const t = Math.min(ritual.seconds, Math.floor(seconds * PHASES) / PHASES);
    const [dx, dy] = [Math.round(x) - CX, Math.round(y) - FEET];
    const inPlace = (draw, at) => {
        ctx.save();
        ctx.translate(dx, dy);
        draw(ctx, t, at);
        ctx.restore();
    };
    if (ritual.behind) inPlace(ritual.behind);
    const pose = { time: t, bob: Math.floor(t * 2) % 2, ...ritual.pose(t) };
    if (pose.headstand) {
        inPlace(() => {
            ctx.translate(0, HEADSTAND);
            ctx.scale(1, -1);
            ritual.held(ctx, t, drawFrontFigure(ctx, look, CX, FEET, { ...pose, shadow: false }));
        });
        if (ritual.front) inPlace(ritual.front, null);
        return null;
    }
    const body = drawFrontFigure(ctx, look, x, y, pose);
    const at = Object.fromEntries(Object.entries(body).map(([part, place]) => [part, place && { x: place.x - dx, y: place.y - dy }]));
    // a hand on the hip is not reported: it is always in the same place
    at.hand ??= { x: CX - 14, y: 138 };
    at.right ??= { x: CX + 14, y: 138 };
    if (ritual.front) inPlace(ritual.front, at);
    return body;
}
