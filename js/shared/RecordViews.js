import { rgb } from '../render/palette.js';
import { drawText } from '../render/PixelFont.js';
import { drawFrontFigure } from './athlete/front.js';
import { getLook } from './athlete/looks.js';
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

    ctx.fillStyle = 'rgba(0, 0, 0, 0.90)';
    ctx.fillRect(4, 181, 312, 13);
    ctx.fillStyle = rgb([7, 6, 1]);
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    drawText(ctx, text, 160, 191, 306);
    ctx.textAlign = 'left';
}

/** A small reminder in the corner while the clock runs. */
export function drawRecordTag(ctx, record, metric) {
    const text = `WR ${formatValue(metric, record.value)}`;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.fillRect(6, 27, 52, 11);
    ctx.fillStyle = rgb([7, 6, 1]);
    ctx.font = '7px monospace';
    drawText(ctx, text, 10, 35, 46);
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

    ctx.fillStyle = 'rgba(0, 0, 0, 0.93)';
    ctx.fillRect(14, 28, 292, 148);
    ctx.strokeStyle = gold;
    ctx.strokeRect(14, 28, 292, 148);
    ctx.strokeStyle = odd ? '#FFFFFF' : rgb([7, 4, 0]);
    ctx.strokeRect(17, 31, 286, 142);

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
    drawFrontFigure(ctx, getLook(player.look), x, 168, { mood: 'done', bob: onBeat ? 0 : 1 });
    drawMug(ctx, x + 18, 92 - lift, false);
    drawMug(ctx, x - 34, 92 - lift, true);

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
        drawText(ctx, mobile ? 'TAP NEXT TO GO ON' : 'PRESS SPACE TO GO ON', middle, 167, 180);
    }
    ctx.textAlign = 'left';
}
