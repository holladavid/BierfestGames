import { rgb } from '../../render/palette.js';
import { drawText, textWidth } from '../../render/PixelFont.js';
import { view } from '../../render/view.js';
import { box } from '../../render/woodwork.js';
import { board } from '../../shared/Hud.js';
import { drawHorn } from '../../shared/inn/announcements.js';
import { bubble } from '../../shared/tent/pixelMaps.js';
import { MAST } from '../ceremonyStage.js';
import { ECHO } from './honours.js';

// What is said about the three on the podium: by the loudspeaker on the mast, by the echo behind the Alps, and on a slate.

const HORN = { x: MAST.x - 11, y: 44 };
const SPEAKS = 0.8;                                  // s
export const SLATE = { x: 214, y: 29, w: 104 };
export const SLATE_ROOM = SLATE.w - 4;               // for a line
const LINE = 8;

/** The echo of a name. It was handed in at the bar once, and it has to get used to this: the first time it asks. */
export const echoOf = (name, rank) => [`${name}...`, rank === 2 ? 'WHO?' : `${name}...`];

/** First above the band, then from the other end of the valley. */
const FROM = [() => ({ x: MAST.x + 46, y: 70 }), () => ({ x: Math.min(22, view.left + 30), y: 44 })];

/** `since`: seconds after the call, or below 0; the horn hangs there all the time. */
export function drawCall(ctx, { name, rank }, since, time) {
    const loud = since >= 0 && since < SPEAKS;
    drawHorn(ctx, HORN.x, HORN.y, time, loud, true);
    if (!name || since < 0) return;
    if (loud) {
        const text = `${name}!`;
        bubble(ctx, text, HORN.x - 2 - textWidth(text, '6px monospace') - 5, HORN.y - 14, HORN.x - 5);
    }
    ctx.save();
    ctx.textAlign = 'center';
    ECHO.forEach(([after, strength], i) => {
        const age = since - after;
        if (age < 0 || age > SPEAKS) return;
        const text = echoOf(name, rank)[i];
        ctx.font = strength > 0.6 ? 'bold 8px monospace' : '6px monospace';
        const x = Math.max(FROM[i]().x, view.left + 4 + (textWidth(text, ctx.font) >> 1));
        const y = FROM[i]().y - Math.floor(age * 5);
        ctx.fillStyle = rgb([2, 1, 4]);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) drawText(ctx, text, x + dx, y + dy);
        ctx.fillStyle = rgb(strength > 0.6 ? [7, 7, 7] : [6, 6, 7]);
        drawText(ctx, text, x, y);
    });
    ctx.restore();
}

/** What Mrs. Huber has written about them, on a slate that comes down from the beam. */
export function drawFact(ctx, { name, lines }, since) {
    if (since < 0) return;
    const h = 13 + lines.length * LINE;
    const up = Math.max(0, 3 - Math.floor(since * 20)) * 13;
    const { x, w } = SLATE;
    const y = SLATE.y - up;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 3, 24, w + 6, h + 14);
    ctx.clip();
    for (const at of [x + 14, x + w - 16]) box(ctx, [3, 2, 0], at, 22, 1, Math.max(0, y - 22));
    board(ctx, x, y, w, h);
    ctx.textAlign = 'center';
    ctx.font = 'bold 8px monospace';
    ctx.fillStyle = rgb([7, 6, 1]);
    drawText(ctx, name, x + w / 2, y + 9, w - 8);
    ctx.font = '6px monospace';
    ctx.fillStyle = rgb([7, 7, 7]);
    lines.forEach((line, i) => drawText(ctx, line, x + w / 2, y + 18 + i * LINE, w - 4));
    ctx.restore();
}

/** Three cheers, from the whole first row: big letters that rise from where they are. */
export function drawCheer(ctx, { i, since }) {
    if (since > 0.75) return;
    const x = [104, 40, 168][i];
    const y = 186 - Math.min(9, Math.floor(since * 60));
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px monospace';
    ctx.fillStyle = '#000000';
    for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2], [2, 2], [-2, 2]]) drawText(ctx, 'HOCH!', x + dx, y + dy);
    ctx.fillStyle = rgb(since < 0.12 ? [7, 7, 7] : [7, 6, 1]);
    drawText(ctx, 'HOCH!', x, y);
    ctx.restore();
}
