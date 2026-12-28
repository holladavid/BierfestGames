/**
 * What the menus and tables show beside the stage on a wide screen: the team in the lobby, loud-
 * speakers in the jukebox, the best and the last at the tables. All of it is extra; nothing here
 * is needed to play, and where there is no room it is not there.
 */
import { rgb } from '../render/palette.js';
import { drawText } from '../render/PixelFont.js';
import { painted } from '../render/painted.js';
import { halo } from '../render/raster.js';
import { STAGE, view } from '../render/view.js';
import { box as fill } from '../render/woodwork.js';
import { drawMiniFlag } from '../shared/Flags.js';
import { drawFrontFigure } from '../shared/athlete/front.js';
import { drawAura } from '../shared/athlete/quirks.js';

/**
 * The middle of a piece `width` pixels wide in the left and the right wing, or none if it does not
 * fit whole. Halfway between stage and edge, but if possible not under the camera.
 */
export function placesFor(width) {
    if (view.wing < width + 2) return [];
    const free = view.wing - view.edge;
    const out = free >= width ? Math.round(free / 2) : Math.ceil(width / 2) + 1;
    return [{ x: -out, side: -1 }, { x: STAGE.width + out, side: 1 }];
}

// --- Lobby: who is in ---------------------------------------------------------

const SEAT = { top: 28, step: 37, w: 29, h: 36, rows: 4 };

/** The seats of the eight players, four on each side: { x, y } of their top left corner. */
export function teamSeats() {
    return placesFor(SEAT.w).flatMap(({ x }) =>
        Array.from({ length: SEAT.rows }, (_, row) => ({ x: x - (SEAT.w >> 1), y: SEAT.top + row * SEAT.step })));
}

export const seatAt = (vx, vy) =>
    teamSeats().findIndex(({ x, y }) => vx >= x && vx < x + SEAT.w && vy >= y && vy < y + SEAT.h);

/** `bust(player)` gives head and chest as a picture; `marked` is the seat that is about to be cleared. */
export function drawTeam(ctx, { players, bust, beat, time, marked = -1 }) {
    teamSeats().forEach(({ x, y }, i) => {
        const player = players[i];
        const red = i === marked && player && Math.floor(time * 6) % 2 === 0;
        const hang = i % 3 === 1 && !player ? 1 : 0; // nobody has put it straight yet
        fill(ctx, '#000000', x - 1, y - 1, SEAT.w + 2, SEAT.h + 2);
        fill(ctx, red ? '#FF2424' : player ? (player.sponsor?.ui_accent ?? '#FFFFFF') : rgb([5, 3, 1]), x, y, SEAT.w, SEAT.h);
        fill(ctx, player ? [4, 2, 0] : [3, 1, 0], x + 1, y + 1, SEAT.w - 2, SEAT.h - 2);
        fill(ctx, player ? [1, 1, 3] : [2, 1, 1], x + 2, y + 2 + hang, SEAT.w - 4, SEAT.h - 4 - hang);
        ctx.save();
        ctx.textAlign = 'center';
        if (player) {
            const nod = (beat + i) % 2;
            ctx.drawImage(bust(player), 0, 1 - nod, 25, SEAT.h - 4, x + 2, y + 2, 25, SEAT.h - 4);
            if (player.sponsor) drawMiniFlag(ctx, player.sponsor, x + SEAT.w - 13, y + SEAT.h - 9);
            ctx.fillStyle = '#000000';
            ctx.fillRect(x + 1, y + 1, 7, 8);
            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 6px monospace';
            drawText(ctx, String(i + 1), x + 4, y + 7);
        } else {
            ctx.fillStyle = rgb([4, 3, 2]);
            ctx.font = 'bold 12px monospace';
            drawText(ctx, String(i + 1), x + 14, y + 20);
            ctx.font = '6px monospace';
            drawText(ctx, 'FREE', x + 14, y + 29);
        }
        ctx.restore();
    });
}

// --- Jukebox: the louder, the better ------------------------------------------

const BOX = { w: 44, h: 148, top: 28 };
const CONES = [{ y: 20, r: 7 }, { y: 58, r: 15 }, { y: 107, r: 19 }]; // tweeter, middle, bass

const cabinet = painted(BOX.w, BOX.h, (ctx) => {
    const box = (colour, x, y, w, h) => {
        ctx.fillStyle = rgb(colour);
        ctx.fillRect(x, y, w, h);
    };
    box([0, 0, 0], 0, 0, BOX.w, BOX.h);
    box([3, 1, 0], 1, 1, BOX.w - 2, BOX.h - 2);
    box([4, 2, 0], 1, 1, BOX.w - 2, 1);
    for (let y = 6; y < BOX.h - 3; y += 7) box([2, 1, 0], 1 + (y % 5), y, 8, 1); // grain
    box([1, 1, 1], 4, 4, BOX.w - 8, BOX.h - 8);
    for (let y = 5; y < BOX.h - 5; y += 2) for (let x = 5 + (y % 4 ? 1 : 0); x < BOX.w - 5; x += 2) box([1, 1, 2], x, y, 1, 1);
    for (const [x, y] of [[1, 1], [BOX.w - 5, 1], [1, BOX.h - 5], [BOX.w - 5, BOX.h - 5]]) box([5, 5, 5], x, y, 4, 4);
    box([7, 5, 0], 6, BOX.h - 15, 32, 8);
    ctx.fillStyle = '#000000';
    ctx.textAlign = 'center';
    ctx.font = 'bold 6px monospace';
    drawText(ctx, 'WUMMS', 22, BOX.h - 8);
});

/** `levels`: 0..1 for treble, middle and bass. */
export function drawSpeakers(ctx, levels, accent) {
    const twins = placesFor(BOX.w * 2 + 4);
    const pairs = twins.length ? twins.flatMap(({ x }) => [x - 24, x + 24]) : placesFor(BOX.w).map(({ x }) => x);
    for (const middle of pairs) {
        ctx.drawImage(cabinet(), middle - BOX.w / 2, BOX.top);
        CONES.forEach(({ y, r }, i) => {
            const push = Math.round(levels[i] * 3);
            disc(ctx, '#000000', middle, BOX.top + y, r + 1);
            disc(ctx, push > 1 ? accent : rgb([3, 3, 3]), middle, BOX.top + y, r);
            disc(ctx, rgb([1, 1, 1]), middle, BOX.top + y, r - 2);
            disc(ctx, rgb([2, 2, 2]), middle, BOX.top + y, Math.round(r * 0.62) + push);
            disc(ctx, rgb([4, 4, 5]), middle, BOX.top + y, Math.round(r * 0.3) + Math.min(1, push));
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(middle - Math.round(r * 0.2) - 1, BOX.top + y - Math.round(r * 0.2) - 1, 1 + (r > 10), 1);
        });
    }
}

function disc(ctx, colour, cx, cy, r) {
    ctx.fillStyle = colour;
    for (let dy = -r; dy <= r; dy++) {
        const half = Math.round(Math.sqrt((r + 0.3) * (r + 0.3) - dy * dy));
        ctx.fillRect(cx - half, cy + dy, half * 2, 1);
    }
}

// --- Tables: the best and the last --------------------------------------------

const FIGURE = 52;  // pixels for a figure with everything it carries
const GROUND = 168;

/** The winner cheers on a crate of beer. Whoever is last gets the red lantern, as the custom is. */
export function drawBestAndLast(ctx, { best, last, time }) {
    const [left, right] = placesFor(FIGURE);
    if (!left) return;
    const beat = Math.floor(time * 2);
    if (best) {
        drawCrate(ctx, left.x);
        const bob = beat % 2;
        drawFrontFigure(ctx, best, left.x, GROUND - 8 - bob, { mood: 'done', time });
        drawAura(ctx, best, left.x, GROUND - 8 - bob, time);
        caption(ctx, left.x, 'TOP MUG', rgb([7, 6, 1]));
    }
    if (last) {
        const glow = Math.sin(time * 3) > -0.4;
        drawFrontFigure(ctx, last, right.x - 3, GROUND, { mood: 'asleep', time });
        drawLantern(ctx, right.x + 18, GROUND - 40 + Math.round(Math.sin(time * 1.7)), glow);
        caption(ctx, right.x, 'RED LANTERN', rgb([7, 6, 5]));
    }
}

function caption(ctx, x, text, colour) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 6px monospace';
    fill(ctx, '#000000', x - 27, GROUND, 54, 12); // a board with two nails, like everything that says something in here
    fill(ctx, [5, 3, 1], x - 26, GROUND + 1, 52, 10);
    fill(ctx, [6, 4, 2], x - 26, GROUND + 1, 52, 1);
    fill(ctx, [3, 1, 0], x - 26, GROUND + 10, 52, 1);
    for (const dx of [-25, 24]) fill(ctx, '#000000', x + dx, GROUND + 5, 1, 1);
    ctx.fillStyle = colour;
    drawText(ctx, text, x, GROUND + 8);
    ctx.restore();
}

function drawCrate(ctx, x) {
    const box = (colour, dx, dy, w, h) => {
        ctx.fillStyle = rgb(colour);
        ctx.fillRect(x + dx, GROUND + dy, w, h);
    };
    box([0, 0, 0], -21, -9, 42, 9);
    box([6, 1, 0], -20, -8, 40, 8);
    box([7, 3, 1], -20, -8, 40, 1);
    box([3, 0, 0], -7, -5, 14, 3); // the handle
}

const redness = painted(29, 29, (ctx) => halo(ctx, 14, 14, [[14, [3, 0, 0], 4], [10, [5, 1, 0], 2]]));

function drawLantern(ctx, x, y, glow) {
    const box = (colour, dx, dy, w, h) => {
        ctx.fillStyle = colour;
        ctx.fillRect(x + dx, y + dy, w, h);
    };
    if (glow) ctx.drawImage(redness(), x - 14, y - 5);
    box(rgb([5, 5, 5]), -1, -5, 2, 5);
    box('#000000', -5, 0, 10, 18);
    box(rgb([4, 4, 4]), -4, 1, 8, 2);
    box(rgb(glow ? [7, 1, 0] : [4, 0, 0]), -4, 4, 8, 10);
    box(rgb(glow ? [7, 5, 2] : [6, 1, 0]), -1, 6, 3, 6);
    box(rgb([4, 4, 4]), -4, 15, 8, 2);
}
