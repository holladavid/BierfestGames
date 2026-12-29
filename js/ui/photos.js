import { inLight } from '../render/light.js';
import { painted } from '../render/painted.js';
import { shouldersUp } from '../shared/athlete/builds.js';
import { drawFrontFigure } from '../shared/athlete/front.js';
import { LOOKS } from '../shared/athlete/looks.js';

export const PHOTO_SIZE = { w: 23, h: 38 };

// Everybody hangs on the wall of the clubhouse: head and shoulders, all shoulders at the same height, so that sixteen
// of them make a row and not a crowd. Whose hat is too high for that moves down until it fits.
const HEADROOM = 40;
const WAIST = 47;    // px from there to the ground, for somebody of ordinary size
const portraits = (w, h, shoulders, light = null) => new Map(LOOKS.map((look) => [look, painted(w, h, (ctx) => {
    const sheet = document.createElement('canvas');
    [sheet.width, sheet.height] = [w, h + HEADROOM];
    const paper = sheet.getContext('2d');
    inLight(paper, light, () => drawFrontFigure(paper, look, w >> 1, HEADROOM + shoulders + WAIST + shouldersUp(look)));
    const { data } = paper.getImageData(0, 0, w, h + HEADROOM);
    const top = Math.floor(data.findIndex((value, at) => at % 4 === 3 && value > 0) / 4 / w);
    ctx.drawImage(sheet, 0, Math.max(0, HEADROOM + 1 - top) - HEADROOM);
})]));
/** For the figure picker, without their white edge: each a function that gives the picture. */
export const inColour = portraits(PHOTO_SIZE.w - 2, PHOTO_SIZE.h - 2, 32);
export const inBrown = portraits(PHOTO_SIZE.w - 2, PHOTO_SIZE.h - 2, 32, 'photo');

const busts = portraits(25, 43, 31);
/** For the seats of the team (wings.js). */
export const bustOf = (look) => busts.get(look)();
