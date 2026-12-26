import { rgb } from '../../render/palette.js';
import { riseOf, shouldersUp } from './builds.js';
import { BLACK, rect } from './frontPixels.js';
import { bone, crate } from './rituals/sounds.js';

// In the events funnel and cord hang at one height for everybody, and nobody there will change
// that for the sake of a few inches. So small ones stand on a crate of beer, and long ones bend
// their knees. drawFrontFigure() does the bending and the lifting (`level`), the event puts the crate.

/**
 * What has to be done about it, for a mouth or for shoulders at the height of the plain figure's.
 * `crate`: px of beer crate under the feet; `stoop`: px the knees have to give.
 */
export function levelled(look, at = 'mouth') {
    const up = at === 'mouth' ? riseOf(look) : shouldersUp(look);
    return { crate: Math.max(0, -up), stoop: Math.max(0, up) };
}

/** What is heard when they get to that height: bottles, or two knees. */
export function playFooting(synth, look, at) {
    const needs = levelled(look, at);
    if (needs.crate > 2) crate(synth);
    else if (needs.stoop > 2) bone(synth);
}

/** A crate of beer to stand on, `high` px of it; (x, y) is the middle of the ground under it. */
export function drawCrate(ctx, x, y, high) {
    if (high <= 0) return;
    const [left, top, w] = [Math.round(x) - 18, Math.round(y) - high, 37];
    rect(ctx, BLACK, left - 1, top - 1, w + 2, high + 2);
    rect(ctx, rgb([6, 4, 1]), left, top, w, high);
    rect(ctx, rgb([7, 5, 2]), left, top, w, 1);
    for (let dy = 3; dy < high - 1; dy += 3) rect(ctx, rgb([2, 1, 0]), left, top + dy, w, 1);
    for (const dx of [0, w - 3]) {
        rect(ctx, rgb([4, 2, 0]), left + dx, top, 3, high);
        rect(ctx, rgb([5, 5, 6]), left + dx + 1, top + 1, 1, 1);
    }
}
