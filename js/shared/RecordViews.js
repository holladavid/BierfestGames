import { rgb } from '../render/palette.js';
import { drawText } from '../render/PixelFont.js';
import { shouldersUp } from './athlete/builds.js';
import { drawFrontFigure } from './athlete/front.js';
import { getLook } from './athlete/looks.js';
import { board } from './Hud.js';
import { drawMug } from './Mug.js';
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
 * @param {number} view.beat beats of the song since the card opened: figure and mugs sway to it
 */
export function drawRecordCard(ctx, { record, previous, metric, event, player, beat, mobile, blink }) {
    const gold = rgb([7, 6, 1]);
    const odd = Math.floor(beat) % 2 === 1;
    const onBeat = beat % 1 < 0.3;

    board(ctx, 15, 29, 290, 146);
    drawFrameBulbs(ctx, odd);

    ctx.textAlign = 'center';
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = odd ? '#FFFFFF' : gold;
    drawText(ctx, 'NEW WORLD RECORD!', 160, 49);
    ctx.font = '7px monospace';
    ctx.fillStyle = '#AAAAAA';
    drawText(ctx, `${event} - ${formatDate(record.date)}`, 160, 60, 270);

    // The winner sways to the music, a full Mass in each raised hand
    const x = 66 + Math.round(Math.sin((beat * Math.PI) / 2) * 3);
    const lift = onBeat ? 2 : 0;
    const look = getLook(player.look);
    drawFrontFigure(ctx, look, x, 168, { mood: 'done', bob: onBeat ? 0 : 1 });
    const [out, high] = [look.build.shoulders, 92 - shouldersUp(look) - lift];
    drawMug(ctx, x + 18 + out, high, false);
    drawMug(ctx, x - 34 - out, high, true);

    const middle = 208;
    ctx.fillStyle = player.sponsor?.ui_accent || gold;
    ctx.font = 'bold 9px monospace';
    drawText(ctx, record.player_name, middle, 78, 170);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 20px monospace';
    drawText(ctx, formatValue(metric, record.value, { gap: true }), middle, 107, 170);

    ctx.fillStyle = '#CCCCCC';
    ctx.font = 'bold 8px monospace';
    drawText(ctx, `OLD RECORD: ${formatValue(metric, previous.value, { gap: true })}`, middle, 122, 170);
    ctx.font = '7px monospace';
    ctx.fillStyle = '#888888';
    drawText(ctx,
        previous.player_name
            ? `BY ${previous.player_name}, ${formatDate(previous.date, { time: false })}`
            : 'NEVER BEATEN BEFORE!',
        middle, 132, 170
    );

    ctx.fillStyle = rgb([7, 5, 0]);
    ctx.font = 'bold 8px monospace';
    drawText(ctx, 'EIN PROSIT DER GEMÜTLICHKEIT!', middle, 150, 180);

    if (blink) {
        ctx.fillStyle = '#00FF00';
        drawText(ctx, mobile ? 'TAP TO GO ON' : 'PRESS SPACE TO GO ON', middle, 167, 180);
    }
    ctx.textAlign = 'left';
}
