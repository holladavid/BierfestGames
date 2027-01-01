import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { castShadow } from '../../render/raster.js';
import { box, piece } from '../../render/woodwork.js';
import { drawFrontFigure } from '../../shared/athlete/front.js';
import { getLook } from '../../shared/athlete/looks.js';
import { CLERK, drawClerk } from '../../shared/inn/clerk.js';
import { INK, RED_INK } from '../../shared/inn/paper.js';
import { bubble } from '../../shared/tent/pixelMaps.js';
import { drawBandstand, drawBoards, drawFairground, drawMast, drawTable } from '../ceremonyStage.js';
import { drawLantern } from '../lantern.js';
import { ordinal } from './certificates.js';
import { PLACES, TURN, stampsOf } from './honours.js';

// The third picture, from close by: Mrs. Huber has put up a desk in front of the podium, and she stamps. script: honours.js

const GUEST = { x: 33, ground: 161 };                   // where whoever gets something stands
const SHEET = { x: 65, y: 29, w: 144, h: 82 };          // the certificate, as everybody at the back wants to see it
const DESK = { x: 84, y: 146, w: 104, h: 20 };
const HER = { x: DESK.x + 38, y: DESK.y - CLERK.h + 2 };
const HER_ARM = 0.16;                                   // s that the stamp needs on its way down
const ON_THE_DESK = { x: DESK.x + 14, y: DESK.y - 18 }; // the lantern, until somebody has earned it
const SAYS = 'BRING IT BACK NEXT YEAR.';

const PAPER = [7, 7, 5];

function paper(ctx) {
    const { w, h } = SHEET;
    box(ctx, '#000000', 0, 0, w, h);
    box(ctx, PAPER, 1, 1, w - 2, h - 2);
    for (const [inset, tone] of [[3, [6, 4, 0]], [5, [7, 6, 2]]]) { // golden lines, two of them: it is official
        box(ctx, tone, inset, inset, w - inset * 2, 1); box(ctx, tone, inset, h - inset - 1, w - inset * 2, 1);
        box(ctx, tone, inset, inset, 1, h - inset * 2); box(ctx, tone, w - inset - 1, inset, 1, h - inset * 2);
    }
    for (const [cx, sx] of [[7, 1], [w - 8, -1]]) for (const [cy, sy] of [[7, 1], [h - 8, -1]]) { // hops in the corners
        for (const [dx, dy] of [[0, 0], [2, 1], [1, 3]]) { box(ctx, [1, 4, 1], cx + sx * dx - 1, cy + sy * dy, 3, 2); box(ctx, [3, 6, 1], cx + sx * dx, cy + sy * dy, 1, 1); }
    }
    for (let i = 0; i < 9; i++) box(ctx, [6, 6, 4], 10 + ((i * 41) % (w - 24)), 12 + ((i * 23) % (h - 24)), 2, 1); // it has been lying below a sausage
    for (const x of [22, w - 25]) { box(ctx, '#000000', x, 0, 4, 3); box(ctx, [5, 3, 1], x + 1, 0, 2, 2); }
}

const write = (ctx, text, x, y, font, colour, align = 'center') => {
    ctx.textAlign = align;
    ctx.font = font;
    ctx.fillStyle = Array.isArray(colour) ? rgb(colour) : colour;
    drawText(ctx, text, x, y, SHEET.w - 12);
};

/** The word on her stamp, in the size of the certificate: she has only the one. */
function drawStamped(ctx, x, y, shakes) {
    const [w, h] = [50, 18];
    piece(ctx, 'dabei', x, y + (shakes ? 1 : 0), w, h, (sheet) => {
        for (const [i, tone] of [[0, RED_INK], [2, RED_INK]]) {
            box(sheet, tone, i, i, w - i * 2, 1); box(sheet, tone, i, h - 1 - i, w - i * 2, 1);
            box(sheet, tone, i, i, 1, h - i * 2); box(sheet, tone, w - 1 - i, i, 1, h - i * 2);
        }
        sheet.textAlign = 'center';
        sheet.font = 'bold 8px monospace';
        sheet.fillStyle = RED_INK;
        drawText(sheet, 'DABEI', w / 2 + 1, 13);
        drawText(sheet, 'DABEI', w / 2, 13); // bold
    });
}

/** One certificate, or one for all of them. `y`: px that it still hangs too high. */
function drawCertificate(ctx, { guests, lines, stamps, since, y }) {
    const { x, w } = SHEET;
    const top = SHEET.y + y;
    const middle = x + (w >> 1);
    piece(ctx, 'certificate', x, top, w, SHEET.h, paper);
    ctx.save();
    write(ctx, 'CERTIFICATE', middle, top + 17, 'bold 8px monospace', [5, 3, 0]);
    if (guests.length === 1) {
        const [{ name, place, points }] = guests;
        write(ctx, name, middle, top + 29, 'bold 8px monospace', INK);
        lines.forEach((line, i) => write(ctx, line, middle, top + 41 + i * 9 + (lines.length < 3 ? 3 : 0), '8px monospace', [2, 1, 1]));
        write(ctx, `${ordinal(place)}, ${points.toFixed(1)} PTS`, x + 9, top + 73, '6px monospace', [4, 3, 2], 'left');
    } else {
        const step = guests.length > 4 ? 7 : 8;
        guests.forEach(({ name, place }, i) => {
            write(ctx, `${place + 1}.`, middle - 28, top + 26 + i * step, '6px monospace', [4, 3, 2], 'right');
            write(ctx, name, middle - 24, top + 26 + i * step, '6px monospace', INK, 'left');
            if (since >= stamps[i]) write(ctx, 'DABEI!', x + w - 12, top + 26 + i * step + (since - stamps[i] < 0.07 ? 1 : 0), 'bold 6px monospace', RED_INK, 'right');
        });
        lines.forEach((line, i) => write(ctx, line, middle, top + 65 + i * 8, '6px monospace', [2, 1, 1]));
    }
    ctx.restore();
    if (guests.length === 1 && since >= stamps[0]) drawStamped(ctx, x + w - 58, top + 60, since - stamps[0] < 0.07);
}

function drawDesk(ctx) {
    piece(ctx, 'prize desk', DESK.x, DESK.y, DESK.w, DESK.h, (sheet) => {
        box(sheet, '#000000', 0, 0, DESK.w, DESK.h);
        box(sheet, [6, 4, 1], 1, 1, DESK.w - 2, 2);
        box(sheet, [4, 2, 0], 1, 3, DESK.w - 2, 1);
        for (let i = 0; i < DESK.w - 6; i++) for (let j = 0; j < DESK.h - 6; j++) box(sheet, (Math.floor(i / 5) + Math.floor(j / 5)) % 2 ? [1, 3, 6] : [7, 7, 7], i + 3, j + 5, 1, 1);
        box(sheet, '#000000', 34, 7, 36, 9);
        box(sheet, PAPER, 35, 8, 34, 7);
        sheet.textAlign = 'center';
        sheet.font = '6px monospace';
        sheet.fillStyle = INK;
        drawText(sheet, 'OFFICE', 52, 14);
    });
    const [px, py] = [DESK.x + 84, DESK.y]; // what is still to be stamped, and the pad
    for (let i = 0; i < 4; i++) { box(ctx, '#000000', px - 1 + (i & 1), py - 3 - i * 2, 15, 3); box(ctx, PAPER, px + (i & 1), py - 2 - i * 2, 13, 1); }
}

/** How far into the picture somebody has come: they come from the left, and that is where they go. */
function placeOf(since, left) {
    const steps = 6;
    if (since < TURN.comes) return GUEST.x - 90 + Math.round((Math.floor((since / TURN.comes) * steps) / steps) * 90);
    if (left < TURN.leaves) return GUEST.x - Math.round((1 - left / TURN.leaves) * 90);
    return GUEST.x;
}

/**
 * @param {object} scene time; turn: honours.turnAt(); plan; guests: those on the sheet, [{ player, name, place, points }];
 *        lines; last: is this the one who gets the lantern; band, beer, beat; village: draws the first row
 */
export function drawDeskPicture(ctx, { time, turn, plan, guests, lines, last, band, beer, beat = null, village }) {
    const { since, left } = turn;
    drawFairground(ctx, time);
    drawMast(ctx);
    drawBoards(ctx);
    drawBandstand(ctx, () => band.draw(ctx, { beat, meter: '2/4', swaying: false }));
    beer.drawGlow(ctx, 0);
    drawTable(ctx, time);
    beer.draw(ctx, time);

    const stamps = stampsOf(plan);
    const down = stamps.findLast((stamp) => since >= stamp - HER_ARM); // she is on her way down with it
    const given = last && since >= TURN.lantern;
    castShadow(ctx, DESK.x + (DESK.w >> 1), DESK.y + DESK.h, DESK.w >> 1);
    drawClerk(ctx, HER.x, HER.y, { time, stamped: down === undefined ? null : since - down + HER_ARM, look: given ? -1 : 0, talks: given ? since - TURN.lantern : null });
    drawDesk(ctx);

    const { player } = guests.at(-1); // of all of them on one sheet the last one stands there
    const look = getLook(player.look);
    const x = placeOf(since, left);
    const walks = x !== GUEST.x;
    const joy = since - stamps.at(-1);
    const air = walks ? (Math.floor(time * 12) % 2) * 2 : joy > 0 && joy < 0.35 ? Math.round(Math.sin((joy / 0.35) * Math.PI) * 5) : 0;
    const tipsy = player.promille >= 1 ? (player.promille >= 2 ? 4 : 2) : 0;
    const full = look.id === 'vroni'; // both hands are, and have been since the Oktoberfest of 2011
    const holds = given && since > TURN.lantern + 0.3;
    const body = drawFrontFigure(ctx, look, x, GUEST.ground, {
        time, air, sway: tipsy ? Math.round(Math.sin(Math.floor(time * 8) * 0.24) * tipsy) : 0,
        eyes: given && !look.glasses ? 'mug' : null, free: holds && !full ? { x: -23, y: 5 } : null
    });
    if (holds) drawLantern(ctx, full ? body.belt.x - 24 : body.hand.x, (full ? body.belt.y - 4 : body.hand.y) + 1, time, Math.sin(time * 5) * 1.4);
    else if (last) { // it stands on the desk, and it is not for sale
        const t = given ? (since - TURN.lantern) / 0.3 : 0;
        drawLantern(ctx, Math.round(ON_THE_DESK.x + (x - 23 - ON_THE_DESK.x) * t), Math.round(ON_THE_DESK.y + (GUEST.ground - 56 - ON_THE_DESK.y) * t - Math.sin(t * Math.PI) * 14), time);
    }

    const drop = since < TURN.comes ? Math.round((1 - since / TURN.comes) * 9) * -10 : left < TURN.leaves ? Math.round((1 - left / TURN.leaves) * 9) * -10 : 0;
    drawCertificate(ctx, { guests, lines, stamps, since, y: drop });
    if (given && since > TURN.lantern + 0.15) bubble(ctx, SAYS, HER.x + 34, HER.y - 2, HER.x + 28);
    village([x]);
}

/** The header says whose turn it is. */
export const titleOf = (guests) => (guests.length === 1 ? `${ordinal(guests[0].place)}: ${guests[0].name}` : `${ordinal(PLACES)} TO ${ordinal(guests.at(-1).place)}`);
