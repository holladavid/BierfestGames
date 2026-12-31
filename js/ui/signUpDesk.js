/**
 * The sign-up desk of the festival office: the book everybody is written into, the desk with Frau
 * Huber behind it, and the beer mats that spell a name. LobbyManager.js knows what is going on;
 * here it is only drawn.
 */
import { rgb } from '../render/palette.js';
import { drawText, textWidth } from '../render/PixelFont.js';
import { box, drawFly, drawSign, grain, grainAt, piece } from '../render/woodwork.js';
import { drawMiniFlag } from '../shared/Flags.js';
import { getLook } from '../shared/athlete/looks.js';
import { drawPortrait } from '../shared/athlete/portrait.js';
import { bubble } from '../shared/tent/pixelMaps.js';
import { drawClerk } from '../shared/inn/clerk.js';
import { FADED, INK, RED_INK, drawBook, drawMat, drawNote, drawPrint } from '../shared/inn/paper.js';
import { KEYS, centreOf } from './nameKeyboard.js';
import { drawPanorama } from './prizegiving/groupPhoto.js';

export const BOOK = { x: 8, y: 28, w: 304, h: 54 };
export const DESK = { x: 8, y: 88, w: 304, h: 84 };
const SEATS = 8;
const ROW = { first: 47, step: 10 };

/** The line of a slot in the book: { x, y } of the baseline. */
export const lineOf = (slot) => ({ x: slot < 4 ? 14 : 164, y: ROW.first + (slot % 4) * ROW.step });

/** The slot whose line is at that place, or -1. */
export function slotAt(vx, vy) {
    for (let slot = 0; slot < SEATS; slot++) {
        const { x, y } = lineOf(slot);
        if (vx >= x - 2 && vx <= x + 142 && vy >= y - 8 && vy <= y + 2) return slot;
    }
    return -1;
}

/**
 * The book. `stamped`: seconds since the last name was stamped, or null. `marked`: the slot the
 * red pencil points at.
 */
export function drawRoster(ctx, { players, time, marked = -1, stamped = null }) {
    drawBook(ctx, BOOK.x, BOOK.y, BOOK.w, BOOK.h, [21, 31, 41].map((dy) => dy));
    ctx.save();
    ctx.textAlign = 'left';
    ctx.font = 'bold 7px monospace';
    ctx.fillStyle = RED_INK;
    drawText(ctx, 'WHO DRINKS WITH US?', 14, 37);
    ctx.fillStyle = FADED;
    drawText(ctx, 'LEAVE YOUR TEETH AT THE DESK', 172, 37);

    for (let slot = 0; slot < SEATS; slot++) {
        const { x, y } = lineOf(slot);
        const player = players[slot];
        if (!player) {
            ctx.fillStyle = rgb([5, 5, 4]);
            ctx.font = '7px monospace';
            drawText(ctx, `${slot + 1}. ....................`, x + 26, y);
            continue;
        }
        if (slot === marked) {
            ctx.fillStyle = rgb(Math.floor(time * 6) % 2 ? [7, 5, 4] : [7, 6, 4]);
            ctx.fillRect(x - 2, y - 7, 143, 9);
        }
        drawPortrait(ctx, getLook(player.look), x, y - 7);
        drawMiniFlag(ctx, player.sponsor, x + 12, y - 6);
        ctx.font = 'bold 7px monospace';
        ctx.fillStyle = INK;
        const line = `${slot + 1}. ${player.name}`;
        drawText(ctx, line, x + 26, y);
        const end = x + 26 + textWidth(line, ctx.font);
        if (slot === marked) { // crossed out, by hand
            ctx.fillStyle = RED_INK;
            for (let i = 0; i < end - x - 20; i++) ctx.fillRect(x + 23 + i, y - 3 + Math.round(Math.sin(i * 0.35)), 1, 2);
        }
        // the stamp: everybody has one, the last one has just come down
        const fresh = slot === players.length - 1 && stamped !== null;
        if (fresh && stamped < 0.16) continue;
        const drop = fresh && stamped < 0.24 ? 1 : 0;
        drawPrint(ctx, 'DABEI', x + 104 + ((slot * 5) % 7), y - 8 - drop + ((slot * 3) % 2));
    }
    ctx.restore();
    if (players.length < 7) drawFly(ctx, time, { x: 176, y: 62, w: 120, h: 14 }, 3);
}

/** The hatch of the office: a dark room behind it, shelves full of files, and the desk. */
function drawHatch(ctx) {
    piece(ctx, 'hatch', DESK.x - 1, DESK.y - 1, DESK.w + 2, DESK.h + 2, (sheet) => {
        const [w, h] = [DESK.w, DESK.h];
        box(sheet, '#000000', 0, 0, w + 2, h + 2);
        box(sheet, [5, 3, 1], 1, 1, w, h);
        box(sheet, [6, 4, 1], 1, 1, w, 1);
        box(sheet, [1, 1, 2], 4, 4, w - 6, 32);
        for (let x = 0; x < w - 60; x += 5) { // files, some of them since 1954
            const tall = 9 + Math.floor(grainAt(x, 1) * 6);
            const tone = [[2, 1, 0], [1, 2, 1], [2, 0, 1], [1, 1, 3], [2, 2, 1]][Math.floor(grainAt(x, 2) * 5)];
            if (grainAt(x, 4) > 0.9) continue;
            box(sheet, tone, 58 + x, 20 - tall, 4, tall);
            box(sheet, [3, 3, 2], 59 + x, 17 - (tall >> 1), 2, 3);
        }
        box(sheet, [3, 1, 0], 4, 20, w - 6, 2);
        // the desk
        box(sheet, '#000000', 1, 35, w, 1);
        box(sheet, [6, 4, 1], 1, 36, w, 1);
        box(sheet, [4, 2, 0], 1, 37, w, h - 36);
        grain(sheet, 1, 39, w, h - 40, [[5, 3, 1], [3, 1, 0]], 3);
        box(sheet, [2, 1, 0], 1, h, w, 1);
    });
}

/** What lies about on it: a bell, a rubber plant that has given up, half a sandwich. */
function drawDeskThings(ctx, time) {
    const [x, y] = [286, 122];
    box(ctx, '#000000', x, y - 9, 13, 10); // the bell
    box(ctx, [7, 5, 0], x + 1, y - 6, 11, 5);
    box(ctx, [7, 7, 3], x + 2, y - 6, 3, 2);
    box(ctx, [7, 5, 0], x + 3, y - 8, 7, 3);
    box(ctx, [2, 1, 0], x + 1, y - 1, 11, 1);
    box(ctx, [7, 7, 7], x + 6, y - 10, 1, 2);
    const [sx, sy] = [262, 121]; // the sandwich, with a bite out of it
    box(ctx, '#000000', sx - 3, sy, 21, 2);
    box(ctx, [6, 6, 6], sx - 2, sy, 19, 1);
    box(ctx, '#000000', sx, sy - 6, 14, 6);
    box(ctx, [6, 4, 1], sx + 1, sy - 5, 12, 2);
    box(ctx, [2, 5, 1], sx + 1, sy - 3, 12, 1);
    box(ctx, [6, 4, 1], sx + 1, sy - 2, 12, 2);
    box(ctx, [1, 1, 2], sx + 10, sy - 6, 4, 3);
    drawFly(ctx, time, { x: sx, y: sy - 8, w: 16, h: 4 }, 8);
}

/** Frau Huber and what she says: `said` is a line, `since` how long ago she began; `lastFeast`: who is on the photograph on her shelf. */
export function drawOffice(ctx, { time, headline, said, since, stamped, look = 0, cross = false, lastFeast = [] }) {
    drawHatch(ctx);
    drawPanorama(ctx, lastFeast, DESK.x + DESK.w - 6, DESK.y + 19);
    ctx.save();
    ctx.beginPath();
    ctx.rect(DESK.x + 3, DESK.y + 3, DESK.w - 6, 32);
    ctx.clip();
    drawClerk(ctx, 14, 91, { time, talks: since < said.length * 0.035 ? since : null, stamped, look, cross });
    ctx.restore();
    drawDeskThings(ctx, time);

    ctx.save();
    ctx.textAlign = 'left';
    ctx.font = 'bold 8px monospace';
    const wide = Math.max(60, textWidth(headline, ctx.font) + 10);
    drawNote(ctx, 60, 93, wide, 11, { pin: false });
    ctx.fillStyle = cross ? RED_INK : INK;
    drawText(ctx, headline, 65, 102);
    ctx.restore();
    if (since > 0.25) {
        const letters = Math.floor((since - 0.25) / 0.028);
        bubble(ctx, said, 60, 108, null, letters);
        box(ctx, '#000000', 57, 111, 3, 3); // points at her
        box(ctx, '#FFFFFF', 58, 112, 3, 1);
    }
}

/** The three boards on her desk; `choice` is the one that is lit. */
export function drawChoices(ctx, choices, choice) {
    choices.forEach(({ x, w, label, kind }, i) => {
        drawSign(ctx, { x, y: 126, w, h: 22 }, label, { kind, hot: choice === i, font: 'bold 7px monospace' });
    });
}

/** The keyboard: beer mats, spelled out on the table. */
export function drawMats(ctx, selected) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 8px monospace';
    KEYS.forEach(({ x, y, w, h, key }, i) => {
        const hot = i === selected;
        drawMat(ctx, x, y, w, h, hot ? 'hot' : key === 'OK' ? 'go' : key === 'DEL' ? 'gone' : 'plain');
        ctx.fillStyle = hot ? '#000000' : INK;
        drawText(ctx, key === ' ' ? 'SPACE' : key, centreOf(i), y + 14);
    });
    ctx.restore();
}
