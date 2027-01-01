import { drawText } from '../../render/PixelFont.js';
import { rgb } from '../../render/palette.js';
import { view } from '../../render/view.js';
import { box, grain } from '../../render/woodwork.js';
import { CLARA_LOOK, DIETER_LOOK, SVETLANA_LOOK } from '../../shared/athlete/looks.js';
import { drawFolk } from '../../shared/fair/folk.js';

/**
 * The jury has the best seats, and a ham each. Nobody asks where they are from: it says so on the screen when the computer is switched on. The fly
 * sits beside them. She has always been honest, so there is nothing on her plate.
 */
const WIDE = 68;
const RAIL = 117;                 // y of the board in front of them
const SEAT = 17;
const JUDGES = [CLARA_LOOK, DIETER_LOOK, SVETLANA_LOOK];
const HIGH = [3, 0, 1];           // px that they sit higher than Dieter
const SHOWN = 30;                 // rows of them above the rail, hat included

const flip = (time, pace) => Math.floor(time * pace) % 2;

function drawHam(ctx, x, y, bitten) {
    box(ctx, '#000000', x - 1, y - 1, 13, 8);
    box(ctx, [6, 2, 2], x, y, 9, 6);
    box(ctx, [7, 4, 4], x + 1, y + 1, 5, 2);
    box(ctx, [7, 6, 5], x, y, 9, 1);
    box(ctx, '#000000', x + 9, y + 1, 5, 4);
    box(ctx, [7, 7, 6], x + 9, y + 2, 4, 2);     // the bone
    if (bitten) box(ctx, '#000000', x + 5, y - 1, 4, 3);
}

/** `marks`: what they hold up, or null while they eat. `since`: s since they have done that. */
export function drawTribune(ctx, time, { marks = null, since = 0 } = {}) {
    const x = view.wing > 60 ? view.left + 34 : view.left + 1;
    const c = (tone) => rgb(tone);
    // a roof, because of the birds
    box(ctx, '#000000', x + 2, RAIL - 44, 3, 74); box(ctx, '#000000', x + WIDE - 5, RAIL - 44, 3, 74);
    box(ctx, [2, 1, 1], x + 4, RAIL - 40, WIDE - 8, 42);
    for (let i = 0; i < WIDE + 4; i++) {
        const drop = 8 + Math.round(Math.abs(Math.sin((i / 8) * Math.PI)) * 3);
        box(ctx, '#000000', x - 2 + i, RAIL - 50, 1, drop + 2);
        box(ctx, Math.floor(i / 8) % 2 ? [7, 7, 7] : [1, 3, 6], x - 2 + i, RAIL - 49, 1, drop);
    }
    // whose place this is
    box(ctx, '#000000', x + 13, RAIL - 60, 43, 12); box(ctx, [7, 7, 5], x + 14, RAIL - 59, 41, 10);
    ctx.font = '6px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = c([1, 1, 3]);
    drawText(ctx, 'THE JURY', x + (WIDE >> 1) + 1, RAIL - 52);
    JUDGES.forEach((look, i) => {
        const chews = !marks && flip(time + i * 0.7, 2.4) && i !== 2;
        const up = marks && since > i * 0.35 ? 1 : 0;
        drawFolk(ctx, look, `stand_${chews ? 1 : 0}`, x + 12 + i * SEAT, RAIL + 21 - HIGH[i], { shown: SHOWN + HIGH[i] });
        if (!up) return;
        const [mx, my] = [x + 7 + i * SEAT, RAIL - 34 - (since - i * 0.35 < 0.12 ? -3 : 0)]; // a card, above the head
        box(ctx, '#000000', mx + 5, my + 8, 3, 8);
        box(ctx, '#000000', mx - 1, my - 1, 15, 11); box(ctx, [7, 7, 6], mx, my, 13, 9);
        ctx.fillStyle = c([6, 0, 1]);
        drawText(ctx, marks[i], mx + 7, my + 7);
    });
    // the rail, and what stands on it
    box(ctx, '#000000', x, RAIL, WIDE, 32); box(ctx, [5, 3, 1], x + 1, RAIL + 1, WIDE - 2, 30); box(ctx, [7, 5, 2], x + 1, RAIL + 1, WIDE - 2, 2);
    grain(ctx, x + 1, RAIL + 4, WIDE - 2, 27, [[6, 4, 2], [4, 2, 0]], 4);
    JUDGES.forEach((look, i) => drawHam(ctx, x + 5 + i * SEAT, RAIL - 6, i === 1));
    const plate = x + 5 + 3 * SEAT;
    box(ctx, '#000000', plate - 1, RAIL - 2, 12, 3); box(ctx, [7, 7, 7], plate, RAIL - 2, 10, 1);
    const rubs = flip(time, 7);
    box(ctx, '#000000', plate + 3, RAIL - 6, 5, 4); box(ctx, [5, 6, 7], plate + 3, RAIL - 7 - rubs, 2, 2); box(ctx, [5, 6, 7], plate + 6, RAIL - 7 - (1 - rubs), 2, 2); box(ctx, [6, 0, 1], plate + 7, RAIL - 5, 1, 1);
}
