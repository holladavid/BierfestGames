/** What is written on paper: the sign-up book, notes on the wall, beer mats, a rubber stamp. */
import { rgb } from '../../render/palette.js';
import { drawText, textWidth } from '../../render/PixelFont.js';
import { box, grainAt, piece } from '../../render/woodwork.js';

export const INK = rgb([1, 1, 4]);
export const RED_INK = rgb([6, 0, 0]);
export const FADED = rgb([4, 3, 2]);
const SHEET = [7, 7, 5];
const EDGE = [5, 4, 2];

/** The ring a Mass leaves behind. */
export { ring as drawRing };
function ring(ctx, cx, cy, r) {
    ctx.fillStyle = rgb([6, 5, 2]);
    for (let a = 0; a < 80; a++) {
        const angle = (a / 80) * Math.PI * 2;
        if (grainAt(a >> 2, r) < 0.18) continue;
        ctx.fillRect(Math.round(cx + Math.cos(angle) * r), Math.round(cy + Math.sin(angle) * r), 1, 1);
        if (a % 3) ctx.fillRect(Math.round(cx + Math.cos(angle) * (r - 1)), Math.round(cy + Math.sin(angle) * (r - 1)), 1, 1);
    }
}

/** A thick book, open on the desk: two pages of ruled paper, `rows` are the lines from its top. */
export function drawBook(ctx, x, y, w, h, rows) {
    piece(ctx, `book ${w} ${h}`, x, y, w, h, (sheet) => {
        box(sheet, '#000000', 0, 0, w, h);
        box(sheet, [4, 1, 0], 1, 1, w - 2, h - 2);                 // the leather cover
        box(sheet, [2, 0, 0], 1, h - 2, w - 2, 1);
        const middle = w >> 1;
        for (const [from, to] of [[3, middle], [middle, w - 3]]) {
            box(sheet, EDGE, from, 2, to - from, h - 4);
            box(sheet, SHEET, from, 2, to - from, h - 6);
            box(sheet, [6, 6, 4], from, h - 5, to - from, 1);       // the pages below
            box(sheet, [6, 6, 4], from, h - 3, to - from, 1);
        }
        for (const [dx, tone] of [[-3, [6, 6, 4]], [-2, [6, 5, 3]], [-1, [4, 3, 2]], [0, [3, 2, 1]], [1, [6, 5, 3]], [2, [6, 6, 4]]]) {
            box(sheet, tone, middle + dx, 2, 1, h - 5);
        }
        sheet.fillStyle = rgb([5, 6, 7]);
        for (const row of rows) for (const [from, to] of [[6, middle - 4], [middle + 4, w - 6]]) sheet.fillRect(from, row, to - from, 1);
        ring(sheet, w - 34, 24, 13);
        for (const [dx, dy] of [[0, 0], [3, 2], [-2, 4], [5, 5]]) box(sheet, [6, 4, 2], middle - 30 + dx, 30 + dy, 1 + (dy % 2), 1); // gravy
    });
}

/** A piece of paper somebody has pinned up: a little crooked, one corner turned over. */
export function drawNote(ctx, x, y, w, h, { pin = true, tone = SHEET } = {}) {
    piece(ctx, `note ${w} ${h} ${pin} ${tone}`, x - 2, y - 2, w + 5, h + 5, (sheet) => {
        box(sheet, '#000000', 1, 1, w + 2, h + 2);
        box(sheet, tone, 2, 2, w, h);
        box(sheet, tone.map((v) => Math.max(0, v - 1)), 2, h + 1, w, 1);
        for (let i = 0; i < 5; i++) { // the corner
            box(sheet, '#000000', w + 2 - i, h - 2 + i, 1 + i, 1);
        }
        for (let i = 1; i < 4; i++) box(sheet, tone.map((v) => Math.max(0, v - 2)), w - 2, h - 2 + i, 4 - i, 1);
        if (!pin) return;
        box(sheet, '#000000', (w >> 1), 0, 5, 5);
        box(sheet, [7, 0, 1], (w >> 1) + 1, 1, 3, 3);
        box(sheet, [7, 6, 6], (w >> 1) + 1, 1, 1, 1);
    });
}

/** Lines of writing in the middle of a note. */
export function writeNote(ctx, lines, cx, y, { font = '7px monospace', colour = INK, step = 8 } = {}) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = font;
    ctx.fillStyle = colour;
    lines.forEach((line, i) => drawText(ctx, line, cx, y + i * step));
    ctx.restore();
}

/** A beer mat as a key: cardboard with a blue rim, and gold where the cursor is. */
export function drawMat(ctx, x, y, w, h, kind = 'plain') {
    const [rim, face] = { plain: [[2, 4, 6], [7, 7, 5]], hot: [[7, 3, 0], [7, 6, 1]], go: [[0, 4, 1], [5, 7, 3]], gone: [[6, 1, 1], [7, 6, 5]] }[kind];
    piece(ctx, `mat ${kind} ${w} ${h}`, x, y, w, h, (sheet) => {
        box(sheet, '#000000', 1, 0, w - 2, h);
        box(sheet, '#000000', 0, 1, w, h - 2);
        box(sheet, face, 1, 1, w - 2, h - 2);
        box(sheet, rim, 2, 1, w - 4, 1);
        box(sheet, rim, 2, h - 2, w - 4, 1);
        box(sheet, rim, 1, 2, 1, h - 4);
        box(sheet, rim, w - 2, 2, 1, h - 4);
        box(sheet, face.map((v) => Math.max(0, v - 1)), 2, h - 3, w - 4, 1);
    });
}

/** The innkeeper's way of counting: strokes on the rim of a mat, every fifth one across. */
export function drawTally(ctx, x, y, strokes, colour = [2, 2, 3]) {
    ctx.fillStyle = Array.isArray(colour) ? rgb(colour) : colour;
    for (let i = 0; i < strokes; i++) {
        const left = x + Math.floor(i / 5) * 13;
        if (i % 5 < 4) ctx.fillRect(left + (i % 5) * 2 + 1, y, 1, 7);
        else for (let d = 0; d < 10; d++) ctx.fillRect(left + d, y + 5 - (d >> 1), 1, 1);
    }
}

/** A rubber stamp's print, a little worn: a frame and a word. */
export function drawPrint(ctx, text, x, y, { colour = RED_INK, font = 'bold 6px monospace' } = {}) {
    const w = textWidth(text, font) + 6;
    piece(ctx, `print ${text} ${colour}`, x, y, w, 11, (sheet) => {
        sheet.fillStyle = colour;
        sheet.fillRect(1, 0, w - 2, 1);
        sheet.fillRect(1, 10, w - 2, 1);
        sheet.fillRect(0, 1, 1, 9);
        sheet.fillRect(w - 1, 1, 1, 9);
        sheet.font = font;
        drawText(sheet, text, 3, 8);
        if (!sheet.clearRect) return;
        for (let i = 0; i < w; i++) if (grainAt(i, 9) > 0.72) sheet.clearRect(i, Math.floor(grainAt(i, 2) * 11), 1, 1);
    });
    return w;
}
