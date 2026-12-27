import { rgb } from '../../render/palette.js';
import { drawText, textWidth } from '../../render/PixelFont.js';
import { box } from '../../render/woodwork.js';
import { board } from '../../shared/Hud.js';
import { LEAVES_AT } from './karl.js';
import { LINE, beatsOf } from './sounds.js';

// Chug Siphon's own readouts: the box on the right and the swallow bar at the bottom.

export function drawTelemetry(ctx, run) {
    board(ctx, 228, 29, 85, 42);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 8px monospace';
    drawText(ctx, `TIME ${run.elapsed.toFixed(2)} s`, 233, 39);
    ctx.fillStyle = rgb([7, 6, 1]);
    drawText(ctx, `LEFT ${((run.displayLiquid / 100) * 1.5).toFixed(2)} L`, 233, 50);

    // perfect gulps and coughs, ticked off in chalk
    ctx.font = '6px monospace';
    tally(ctx, 'PERFECT', run.perfectCount, 59, rgb([1, 7, 2]));
    tally(ctx, 'COUGHS', run.chokeCount, 68, run.chokeCount ? rgb([7, 3, 2]) : rgb([4, 4, 4]));
}

/** Strokes in bundles of five, as on a beer mat. */
function tally(ctx, label, count, y, colour) {
    ctx.fillStyle = colour;
    drawText(ctx, label, 233, y);
    for (let i = 0; i < Math.min(count, 20); i++) {
        const x = 265 + Math.floor(i / 5) * 12 + (i % 5) * 2;
        if (i % 5 < 4) ctx.fillRect(x, y - 5, 1, 5);
        else for (let k = 0; k < 9; k++) ctx.fillRect(x - 9 + k, y - 1 - (k >> 1), 1, 1); // the fifth goes across
    }
}

const BAR = { x: 100, y: 178, w: 120, h: 12 };
const TAP_FROM = 184;       // the green always begins here, so the eye can stay where it is
const SPEED = 125;          // px a second: a long note simply starts further away
const SONG = { y: 194, notes: Array.from({ length: LINE }, (_, i) => beatsOf(i)) };

/** One colour from end to end, and what it says. */
function banner(ctx, colour, text, ink = '#FFFFFF') {
    ctx.fillStyle = rgb(colour);
    ctx.fillRect(BAR.x, BAR.y, BAR.w, BAR.h);
    ctx.fillStyle = ink;
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    drawText(ctx, text, 160, BAR.y + 9);
}

/** The red part, the green part, and the gulp on its way to it. */
function drawLane(ctx, run) {
    const { x, y, w, h } = BAR;
    const red = run.swallowDuration * run.holdRatio;
    const from = Math.max(x, Math.round(TAP_FROM - red * SPEED));
    const to = Math.min(x + w, Math.round(TAP_FROM + (run.swallowDuration - red) * SPEED));
    const bubble = run.isBubbleSwallow;
    // a throat from the inside: it narrows at every ring, and behind the green it is open
    const tube = (left, right, [dark, flesh, light], every) => {
        for (let px = left; px < right; px++) {
            const ring = (px - TAP_FROM + 400) % every;
            const tight = ring === 0 ? 1 : 0;
            box(ctx, dark, px, y, 1, h);
            box(ctx, flesh, px, y + tight, 1, h - tight * 2);
            box(ctx, light, px, y + 1 + tight, 1, 1);
            if (ring === 0) box(ctx, dark, px, y, 1, h);
        }
    };
    box(ctx, [2, 0, 1], x, y, w, h);
    tube(x, x + w, [[1, 0, 0], [2, 0, 1], [3, 1, 1]], 8);
    tube(from, TAP_FROM, bubble ? [[5, 1, 0], [7, 2, 0], [7, 5, 2]] : [[4, 0, 0], [6, 0, 0], [7, 3, 3]], 8);
    tube(TAP_FROM, to, [[0, 4, 0], [0, 6, 1], [4, 7, 3]], 99);

    ctx.font = 'bold 6px monospace';
    ctx.textAlign = 'center';
    const text = bubble ? 'BUBBLE! WAIT!' : 'WAIT';
    ctx.fillStyle = '#FFFFFF';
    if (textWidth(text, ctx.font) <= TAP_FROM - from - 4) drawText(ctx, text, Math.round((from + TAP_FROM) / 2), y + 8);
    ctx.fillStyle = '#000000';
    drawText(ctx, run.expectedButton === 'BUTTON_A' ? 'A!' : 'B!', Math.round((TAP_FROM + to) / 2) + 1, y + 8);

    const at = Math.round(TAP_FROM - red * SPEED + (run.swallowDuration - run.swallowTimer) * SPEED);
    const gx = Math.max(x + 4, at); // a gulp of gold; the white line in the middle of it is what counts
    for (const [dx, dw, grow] of [[-4, 9, -3], [-3, 7, -1], [-2, 5, 1]]) box(ctx, '#000000', gx + dx, y - grow, dw, h + grow * 2);
    for (const [dx, dw, grow] of [[-3, 7, -3], [-2, 5, -1], [-1, 3, 0]]) box(ctx, [7, 5, 0], gx + dx, y - grow, dw, h + grow * 2);
    box(ctx, '#FFFFFF', gx, y - 1, 1, h + 2);
    box(ctx, [7, 7, 4], gx - 1, y + 2, 1, 4);
}

/** The line of the song: long notes and short ones. What has been drunk is gold, what is next blinks. */
function drawSong(ctx, run) {
    const now = run.tuneStep % LINE;
    const unit = (BAR.w - 2) / SONG.notes.reduce((sum, beats) => sum + beats, 0);
    let beat = 0;
    SONG.notes.forEach((beats, i) => {
        const from = Math.round(BAR.x + 1 + beat * unit);
        beat += beats;
        const width = Math.round(BAR.x + 1 + beat * unit) - from - 2;
        ctx.fillStyle = '#000000';
        ctx.fillRect(from - 1, SONG.y - 1, width + 2, 5);
        const next = i === now && Math.floor(run.time * 8) % 2 === 0;
        ctx.fillStyle = rgb(i < now ? [7, 6, 1] : next ? [7, 7, 7] : [3, 3, 3]);
        ctx.fillRect(from, SONG.y, width, 3);
    });
}

export function drawSwallowBar(ctx, run) {
    const { x, y, w, h } = BAR;
    board(ctx, x, y, w, h);
    const side = run.expectedButton === 'BUTTON_A' ? 'A' : 'B';

    if (run.napTimer > 0) banner(ctx, [1, 2, 6], 'ZZZ... HANDS OFF!');
    else if (run.chokeTimer > 0) banner(ctx, [7, 0, 0], 'COUGHING...');
    else if (run.rush !== null) { // what is left of the beer, and how to get rid of it
        banner(ctx, [2, 1, 0], '');
        const left = Math.round((w * run.liquid) / (run.maxLiquid * LEAVES_AT));
        ctx.fillStyle = rgb([7, 5, 0]);
        ctx.fillRect(x, y, Math.min(w, left), h);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(x + Math.max(0, Math.min(w, left) - 3), y, Math.min(3, left), h);
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        for (const [shift, ink] of [[1, '#000000'], [0, run.hiccup > 0 ? rgb([7, 2, 1]) : '#FFFFFF']]) {
            ctx.fillStyle = ink;
            drawText(ctx, run.hiccup > 0 ? `HIC! NOW ${side}!` : 'A! B! A! B! A! B!', 160 + shift, y + 9 + shift);
        }
    } else if (run.swallowTimer > 0) drawLane(ctx, run);
    else if (run.gulpCount === 0) banner(ctx, [0, 5, 1], `READY: TAP ${side}!`, '#000000');
    else banner(ctx, [7, 4, 0], `NOW! TAP ${side}!`, '#000000');

    const flash = run.perfectFlash > 0.1;
    ctx.fillStyle = flash ? '#FFFFFF' : rgb([7, 5, 0]);
    for (const [dx, dy, dw, dh] of [[-1, -1, w + 2, 1], [-1, h, w + 2, 1], [-1, 0, 1, h], [w, 0, 1, h]]) ctx.fillRect(x + dx, y + dy, dw, dh);
    if (run.rush === null) drawSong(ctx, run);
    ctx.textAlign = 'left';
}
