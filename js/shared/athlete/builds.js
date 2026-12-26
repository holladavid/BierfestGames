import { CX } from './frontPixels.js';

// Four ways to be built, two men and two women each. Data only: front.js, effort.js and quirks.js
// draw with it, looks.js says who has which.
//
// All numbers are pixels, compared with the plain figure front.js was laid out for:
//   legs, torso, neck   longer (or shorter, below 0)
//   shoulders, waist    wider on each side: at the top, and from the belt down
//   flare               how fast a skirt gets wider, px a row
//   apart               each leg further out
//   leg                 thicker trouser legs, calves and boots
//   arm                 thicker arms, sleeves included
//   throat              wider neck
//   belly               what is there before the first beer; `girth` in looks.js comes on top
//
// A build is something to look at. It changes nothing about strength, time or luck.

export const BUILDS = {
    /** As laid out: the waitress, and whoever is nobody in particular. */
    plain: { legs: 0, torso: 0, neck: 0, shoulders: 0, waist: 0, flare: 0.34, apart: 0, leg: 0, arm: 0, throat: 0, belly: 0 },
    /** A barrel on short legs. */
    barrel: { legs: -5, torso: 0, neck: -1, shoulders: 1, waist: 2, flare: 0.42, apart: 2, leg: 1, arm: 1, throat: 1, belly: 3 },
    /** A beanpole: most of it legs, and the rest is neck. */
    beanpole: { legs: 6, torso: 1, neck: 2, shoulders: -2, waist: -3, flare: 0.22, apart: -1, leg: -1, arm: -1, throat: -1, belly: 0 },
    /** A wardrobe: goes through doors sideways. */
    wardrobe: { legs: 0, torso: 1, neck: -1, shoulders: 5, waist: 0, flare: 0.3, apart: 1, leg: 2, arm: 2, throat: 3, belly: 0 },
    /** Half a portion, with a whole head on it. */
    halfPint: { legs: -6, torso: -2, neck: 0, shoulders: -2, waist: -2, flare: 0.3, apart: -1, leg: 0, arm: -1, throat: -1, belly: 0 }
};

/** How much further up than on the plain figure the head is, and the shoulders. */
export const riseOf = ({ build }) => build.legs + build.torso + build.neck;
export const shouldersUp = ({ build }) => build.legs + build.torso;

/** Where the legs are: the left edge of each calf, its width, and where knee and sock begin. */
export function legsOf(look) {
    const { legs, apart, leg } = look.build;
    if (look.body === 'dirndl') return { x: [CX - 8 - apart, CX + 4 + apart - Math.max(0, leg)], w: 5 + leg, top: 156 - legs, sock: 156 - legs };
    const top = 149 - legs;
    return { x: [CX - 9 - apart, CX + 5 + apart - Math.max(0, leg)], w: 5 + leg, top, sock: top + 5 + Math.round(legs / 3) };
}

/** [x, y, w, h] of a puffed sleeve; `ty` top of the shoulders, side -1: left of the picture, +1: right. */
export function puffOf(look, ty, side) {
    const { shoulders, arm } = look.build;
    const size = 5 + arm;
    return [side < 0 ? CX - 10 - size - shoulders : CX + 11 + shoulders, ty - Math.max(0, arm >> 1), size, 6 + arm];
}
