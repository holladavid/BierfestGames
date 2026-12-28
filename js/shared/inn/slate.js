/**
 * The slate a turn ends on. It belongs to the inn, and somebody has always written something on it already: so the
 * innkeeper comes up behind it, wipes it with a sponge on a broomstick, and only then the numbers go on, line by line.
 */
import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { raster } from '../../render/raster.js';
import { box, chalkDust, piece } from '../../render/woodwork.js';
import { board } from '../Hud.js';
import { at } from '../trickSounds.js';
import { HOST_SIZE, drawHostHead } from './callers.js';
import { playChalk } from './sounds.js';

/** What was more important a moment ago. */
export const NOTICES = [
    ['TODAY', 'ROAST PORK', 'DUMPLING', 'SECOND DUMPLING'],
    ['LOST AND FOUND', 'ONE SHOE, LEFT', 'TEETH, UPPER ROW', 'ONE HUSBAND'],
    ['DO NOT WIPE!', 'VERY IMPORTANT.', 'RESI'],
    ['CHOIR PRACTICE', 'TUESDAY: BASS', 'WEDNESDAY: BASS AGAIN'],
    ['GOAT FOR SALE', 'GOOD CHARACTER.', 'ASK THE GOAT.'],
    ['DIETER OWES US', '14 BEERS', '1 CHAIR', '1 ACCORDION'],
    ['NO RADISH LEFT', 'THE MAYOR', 'SAYS SORRY.'],
    ['TOMORROW', 'THE SAME AGAIN.']
];

const COLUMN = 40;      // px that the sponge is wide
const WIPE = { from: 0.25, stroke: 0.13, most: 6 };
const LINE = 0.07;      // s for each line of chalk
const LINES = 5;
const STAYS = 0.6;      // s that he looks at his work
const DRIES = 0.22;     // s for every column
/** s until it is clean, and until everything is on it. */
export const CLEAN = WIPE.from + WIPE.most * WIPE.stroke;
export const WRITTEN = CLEAN + LINES * LINE;
/** Whether that line (0 is the first) can be read by now. */
export const reads = (age, line) => age >= CLEAN + Math.min(LINES, line) * LINE;

/** Where the sponge is: `n` columns are done, in the next one it is at `part` of the way, `down` or up again. */
export function spongeAt(age) {
    const strokes = Math.max(0, Math.min(WIPE.most, (age - WIPE.from) / WIPE.stroke));
    const n = Math.min(WIPE.most - 1, Math.floor(strokes));
    return { n, part: strokes - n, down: n % 2 === 0, over: strokes >= WIPE.most };
}

/** Wet strokes, one squeak, and then the chalk. */
export function playSlate(synth) {
    const now = at(synth, WIPE.from);
    if (now === null) return;
    for (let i = 0; i < WIPE.most; i++) {
        synth.playNoise(now + i * WIPE.stroke, WIPE.stroke * 0.9, 0.16, null, i % 2 ? 1500 : 1050, 'bandpass', 1.1);
        synth.playNoise(now + i * WIPE.stroke, 0.03, 0.08, null, 3800, 'highpass');
    }
    synth.playTone(1568, now + WIPE.stroke * 4.2, 0.07, 0.03, 0, 'whistle', null, 0, { echo: 0 });
    playChalk(synth, CLEAN, LINES * LINE + 0.05);
}

/** Draws only where the sponge has been (`wiped`), or only where it has not. */
function inPart(ctx, { x, y, w, h }, { n, part, down, over }, wiped, draw) {
    const wide = w / WIPE.most;
    const [left, right] = [Math.round(x + n * wide), Math.round(x + (n + 1) * wide)];
    const cut = Math.round(h * part);
    const [done, open] = down ? [[y, cut], [y + cut, h - cut]] : [[y + h - cut, cut], [y, h - cut]];
    ctx.save();
    ctx.beginPath();
    if (over) { if (wiped) ctx.rect(x, y, w, h); } else if (wiped) {
        ctx.rect(x, y, left - x, h);
        ctx.rect(left, done[0], right - left, done[1]);
    } else {
        ctx.rect(right, y, x + w - right, h);
        ctx.rect(left, open[0], right - left, open[1]);
    }
    ctx.clip();
    draw();
    ctx.restore();
}

function drawNotice(ctx, { x, y, w }, [title, ...lines]) {
    ctx.textAlign = 'center';
    ctx.fillStyle = rgb([5, 5, 5]);
    ctx.font = 'bold 12px monospace';
    drawText(ctx, title, x + (w >> 1), y + 22);
    ctx.font = 'bold 8px monospace';
    lines.forEach((line, i) => drawText(ctx, line, x + (w >> 1), y + 38 + i * 13));
    ctx.textAlign = 'left';
}

/** Dark where it is wet. */
const drawWet = (ctx, x, y, w, h) => piece(ctx, `wet ${w} ${h} ${(x + y) % 2}`, x, y, w, h, (sheet) => raster(sheet, [0, 0, 0], 0, (x + y) % 2, w, h, 2));

/** The slate at (x, y), `age` s after it was needed, with what is behind it and what is being done to it. */
export function drawSlate(ctx, place, age, notice = 0) {
    const { x, y, w, h } = place;
    const sponge = spongeAt(age);
    const wide = w / WIPE.most;
    const works = age < CLEAN + STAYS;
    const sx = Math.round(x + (sponge.over ? WIPE.most - 0.5 : sponge.n + 0.5 + (age < WIPE.from ? 0 : (sponge.part - 0.5) * 0.4)) * wide);
    if (works) { // up he comes, along he goes, and down again
        const high = Math.min(HOST_SIZE.h - 2, y - 28);
        const hides = Math.max(0, 1 - age / 0.12, (age - CLEAN - STAYS + 0.12) / 0.12);
        drawHostHead(ctx, sx - 32, y - 4 - high + HOST_SIZE.h - 1 + Math.round(hides * high), age + 1);
    }
    board(ctx, x, y, w, h);
    chalkDust(ctx, x, y, w, h);
    if (age >= CLEAN + WIPE.most * DRIES) return;
    if (!sponge.over) inPart(ctx, place, sponge, false, () => drawNotice(ctx, place, NOTICES[notice % NOTICES.length]));
    const dry = Math.max(0, Math.floor((age - CLEAN) / DRIES)); // from the left, as it was wiped
    for (let i = dry; i < WIPE.most; i++) {
        const from = Math.round(x + i * wide);
        const across = Math.round(x + (i + 1) * wide) - from;
        if (sponge.over || i < sponge.n) drawWet(ctx, from, y, across, h);
        else if (i === sponge.n) inPart(ctx, place, sponge, true, () => drawWet(ctx, from, y, across, h));
    }
    if (age < WIPE.from - 0.1 || sponge.over) return;
    const sy = Math.round(sponge.down ? y + 7 + (h - 14) * sponge.part : y + h - 7 - (h - 14) * sponge.part);
    const top = Math.max(24, sy - h - 8); // a broomstick is as long as it is
    box(ctx, '#000000', sx - 2, top, 4, sy - top);
    box(ctx, [5, 3, 1], sx - 1, top, 1, sy - top);
    box(ctx, [6, 4, 2], sx, top, 1, sy - top);
    for (const [grow, colour] of [[1, '#000000'], [0, [7, 7, 7]]]) for (let i = 0; i < 5; i++) box(ctx, colour, sx - 6 - i - grow, y - 9 + i - grow, 3 + grow * 2, Math.min(4, 5 - i) + grow); // his sleeve
    for (const dy of [-15, -9]) { // both hands on it
        box(ctx, '#000000', sx - 5, y + dy, 9, 6);
        box(ctx, [7, 5, 3], sx - 4, y + dy + 1, 7, 4);
        for (const dx of [-2, 0]) box(ctx, [6, 4, 2], sx + dx, y + dy + 1, 1, 4);
    }
    const half = COLUMN >> 1;
    box(ctx, '#000000', sx - half - 1, sy - 6, COLUMN + 2, 13);
    box(ctx, [7, 6, 1], sx - half, sy - 5, COLUMN, 11);
    box(ctx, [6, 4, 0], sx - half, sy + 3, COLUMN, 3);
    for (let i = 0; i < 9; i++) box(ctx, [5, 4, 0], sx - half + 3 + i * 4, sy - 3 + (i * 5) % 6, 2, 1);
    for (const [dx, dy] of [[-14, 3], [3, 6], [12, 2]]) { // drops
        const drop = sy + (sponge.down ? -11 - dy : 9 + dy);
        if (drop > y && drop + 2 < y + h) box(ctx, [4, 6, 7], sx + dx, drop, 1, 2);
    }
}
