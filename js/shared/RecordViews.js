import { rgb } from '../render/palette.js';
import { drawText } from '../render/PixelFont.js';
import { shouldersUp } from './athlete/builds.js';
import { drawFrontFigure } from './athlete/front.js';
import { getLook } from './athlete/looks.js';
import { board } from './Hud.js';
import { drawClerk } from './inn/clerk.js';
import { FADED, INK, RED_INK, drawPrint, drawRing } from './inn/paper.js';
import { drawMug } from './Mug.js';
import { box, piece } from '../render/woodwork.js';
import { formatDate, formatValue } from './metrics.js';

// How world records look: the line that says what there is to beat, and the toast for
// whoever beats it. `record` is what core/Records.js hands out.

/** The bottom strip before a turn: what there is to beat, and who set it. */
export function drawRecordPlate(ctx, record, metric) {
    const value = formatValue(metric, record.value, { gap: true });
    const text = record.player_name
        ? `WORLD RECORD ${value} - ${record.player_name}, ${formatDate(record.date, { time: false })}`
        : `WORLD RECORD TO BEAT: ${value}`;

    board(ctx, 5, 183, 310, 12);
    ctx.fillStyle = rgb([7, 6, 1]);
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    drawText(ctx, text, 160, 191, 306);
    ctx.textAlign = 'left';
}

/** A small reminder in the corner while the clock runs. */
export function drawRecordTag(ctx, record, metric) {
    const text = `WR ${formatValue(metric, record.value)}`;
    board(ctx, 8, 28, 52, 9);
    ctx.fillStyle = rgb([7, 6, 1]);
    ctx.font = '7px monospace';
    drawText(ctx, text, 12, 35, 46);
}

const PAPER = { x: 15, y: 29, w: 290, h: 146 };
/** s after the card has opened: Frau Huber lets the stamp go down. */
export const STAMPS_AT = 1.1;

/** What the festival office has for such occasions: thick paper, a border of hops, and somebody has put a mug on it already. */
function drawCertificate(ctx) {
    const { x, y, w, h } = PAPER;
    board(ctx, x, y, w, h);
    piece(ctx, 'certificate', x, y, w, h, (sheet) => {
        box(sheet, [7, 7, 5], 0, 0, w, h);
        for (let i = 0; i < 260; i++) box(sheet, [7, 7, 4], (i * 97) % w, (i * 41) % h, 3, 1);
        drawRing(sheet, 262, 34, 13);
        drawRing(sheet, 250, 40, 13);
        for (const [grow, colour] of [[4, [1, 4, 1]], [6, [7, 5, 0]]]) {
            box(sheet, colour, grow, grow, w - grow * 2, 1); box(sheet, colour, grow, h - grow - 1, w - grow * 2, 1);
            box(sheet, colour, grow, grow, 1, h - grow * 2); box(sheet, colour, w - grow - 1, grow, 1, h - grow * 2);
        }
        const leaf = (lx, ly, i) => { box(sheet, [1, 4, 1], lx, ly, 5, 3); box(sheet, [3, 6, 1], lx + 1, ly, 2, 1); if (i % 3 === 0) { box(sheet, [6, 6, 1], lx + 1, ly + 1, 3, 4); box(sheet, [4, 5, 0], lx + 2, ly + 2, 1, 2); } };
        for (let i = 0; i < 35; i++) for (const ly of [2, h - 6]) leaf(4 + i * 8, ly + (i % 2), i);
        for (let i = 1; i < 16; i++) for (const lx of [2, w - 7]) leaf(lx + (i % 2), 4 + i * 8 + 1, i);
        // where the hero stands: behind the photographer's cloth
        for (let dy = 0; dy < 106; dy++) for (let dx = 0; dx < 84; dx++) box(sheet, (Math.floor((dx + dy) / 10) + Math.floor((dx - dy + 300) / 10)) % 2 ? [3, 5, 7] : [5, 6, 7], 10 + dx, 32 + dy, 1, 1);
        for (const [bx, by, bw, bh] of [[9, 31, 86, 1], [9, 138, 86, 1], [9, 31, 1, 108], [94, 31, 1, 108]]) box(sheet, '#000000', bx, by, bw, bh);
    });
}

/** Fairground bulbs all round the slate of the record card; every other one takes its turn. */
function drawFrameBulbs(ctx, odd) {
    const bulb = (x, y, i) => {
        const lit = (i % 2 === 1) === odd;
        ctx.fillStyle = rgb(lit ? [7, 7, 4] : [5, 2, 0]);
        ctx.fillRect(x, y, 2, 2);
    };
    for (let i = 0; i < 37; i++) [28, 174].forEach((y) => bulb(15 + i * 8, y, i));
    for (let i = 1; i < 18; i++) [14, 304].forEach((x) => bulb(x, 28 + i * 8, i));
}

/**
 * The toast for a new world record, over the whole scene while "Ein Prosit" plays.
 *
 * @param {object} view
 * @param {object} view.record the new one
 * @param {object} view.previous the one it replaces
 * @param {object} view.metric of the event
 * @param {string} view.event name of the event
 * @param {object} view.player who did it
 * @param {number} view.age s since the card has opened
 * @param {number} view.beat beats of the song since the card opened: figure and mugs sway to it
 */
export function drawRecordCard(ctx, { record, previous, metric, event, player, beat, age = 9, mobile, blink }) {
    const odd = Math.floor(beat) % 2 === 1;
    const onBeat = beat % 1 < 0.3;

    drawCertificate(ctx);
    drawFrameBulbs(ctx, odd);

    ctx.textAlign = 'center';
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = odd ? RED_INK : INK;
    drawText(ctx, 'NEW WORLD RECORD!', 160, 51);
    ctx.font = '7px monospace';
    ctx.fillStyle = FADED;
    drawText(ctx, `${event} - ${formatDate(record.date)}`, 160, 60, 270);

    // The winner sways to the music, a full Mass in each raised hand
    const x = 67 + Math.round(Math.sin((beat * Math.PI) / 2) * 3);
    const lift = onBeat ? 2 : 0;
    const look = getLook(player.look);
    drawFrontFigure(ctx, look, x, 166, { mood: 'done', bob: onBeat ? 0 : 1 });
    const [out, high] = [look.build.shoulders, 90 - shouldersUp(look) - lift];
    drawMug(ctx, x + 18 + out, high, false);
    drawMug(ctx, x - 34 - out, high, true);

    const middle = 200;
    ctx.fillStyle = INK;
    ctx.font = 'bold 9px monospace';
    drawText(ctx, record.player_name, middle, 74, 170);

    ctx.fillStyle = RED_INK;
    ctx.font = 'bold 20px monospace';
    drawText(ctx, formatValue(metric, record.value, { gap: true }), middle, 101, 170);

    ctx.fillStyle = INK;
    ctx.font = 'bold 8px monospace';
    drawText(ctx, `OLD RECORD: ${formatValue(metric, previous.value, { gap: true })}`, middle, 114, 170);
    ctx.font = '7px monospace';
    ctx.fillStyle = FADED;
    drawText(ctx,
        previous.player_name
            ? `BY ${previous.player_name}, ${formatDate(previous.date, { time: false })}`
            : 'NEVER BEATEN BEFORE!',
        middle, 123, 170
    );

    ctx.fillStyle = rgb([5, 2, 0]);
    ctx.font = 'bold 8px monospace';
    drawText(ctx, 'EIN PROSIT DER GEMÜTLICHKEIT!', middle, 135, 180);

    // nothing is true before she has stamped it
    const stamped = age - STAMPS_AT;
    if (stamped > 0.16) drawPrint(ctx, 'APPROVED', 254, 156);
    drawClerk(ctx, 214, 139, { time: age, stamped: stamped > 0 ? stamped : null });
    ctx.textAlign = 'center';
    ctx.font = 'bold 8px monospace';

    if (blink) {
        ctx.fillStyle = rgb([0, 4, 1]);
        drawText(ctx, mobile ? 'TAP TO GO ON' : 'SPACE TO GO ON', 161, 163, 92);
    }
    ctx.textAlign = 'left';
}
