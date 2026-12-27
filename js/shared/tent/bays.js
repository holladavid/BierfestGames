import { rgb } from '../../render/palette.js';
import { painted } from '../../render/painted.js';
import { STAGE, view } from '../../render/view.js';
import { HEART, HEART_COLOURS } from './BeerTent.js';
import { stamp } from './pixelMaps.js';

// The painted tent of the opening ceremony ends with the stage. On a wide screen it goes on the
// way real ones do, bay by bay: the hall on the left of the painting comes again behind a post.

export const HALL = 93;    // so many columns of the painting have nothing but the hall
const POST = { from: 131, top: 46, w: 15, h: 48 }; // a clean piece of the post beside its stage
export const POST_WIDTH = POST.w;
const GLIMPSE = 8;  // less than that behind a post is no hall, only noise

/** How far each copy of the hall is from the painted one. Only those that can be seen. */
export function bayShifts(wing = view.wing) {
    const shifts = [];
    if (wing < POST.w + GLIMPSE) return shifts;
    for (let shift = -POST.w - HALL; shift + HALL > -wing; shift -= HALL) shifts.push(shift);
    for (let shift = STAGE.width + POST.w; shift < STAGE.width + wing; shift += HALL) shifts.push(shift);
    return shifts;
}

const posts = new Map(); // by painting: there is one for every light
/** As high as the picture: the clean piece again and again, every other time upside down. */
function postFrom(painting) {
    if (!posts.has(painting)) posts.set(painting, painted(POST.w, STAGE.height, (ctx) => {
        for (let y = 0, turned = false; y < STAGE.height; y += POST.h, turned = !turned) {
            ctx.save();
            ctx.translate(0, turned ? y + POST.h : y);
            ctx.scale(1, turned ? -1 : 1);
            ctx.drawImage(painting, POST.from, POST.top, POST.w, POST.h, 0, 0, POST.w, POST.h);
            ctx.restore();
        }
        stamp(ctx, HEART, 3, 64, HEART_COLOURS);
        stamp(ctx, HEART, 1, 82, HEART_COLOURS);
        ctx.fillStyle = '#DB0024';
        ctx.fillRect(7, 56, 1, 8);
        ctx.fillRect(5, 74, 1, 8);
    }));
    return posts.get(painting)();
}

/**
 * Repeats what is on the canvas so far, lamplight, swaying guests and all. `dx` and `dy` are the
 * shake the scene is drawn with. The posts are nearer than everything else: drawPosts().
 */
export function drawBays(ctx, dx = 0, dy = 0) {
    if (!view.wing) return;
    for (const shift of bayShifts()) {
        ctx.drawImage(ctx.canvas, view.wing + dx, dy, HALL, STAGE.height, shift, 0, HALL, STAGE.height);
    }
}

/** Between the bays, in front of the tables, the guests and whoever walks past them. */
export function drawPosts(ctx, painting) {
    if (!view.wing || !painting) return;
    if (!bayShifts().length) { // no room for a bay: the wall, and nobody in front of it
        ctx.fillStyle = rgb([1, 0, 0]);
        ctx.fillRect(view.left, 0, view.wing, STAGE.height);
        ctx.fillRect(STAGE.width, 0, view.wing, STAGE.height);
    }
    ctx.drawImage(postFrom(painting), -POST.w, 0);
    ctx.save();
    ctx.translate(STAGE.width + POST.w, 0);
    ctx.scale(-1, 1); // its bright side towards the stage
    ctx.drawImage(postFrom(painting), 0, 0);
    ctx.restore();
}
