/**
 * What the menus of the game are made of. Nothing in here looks like a computer: headlines are
 * painted on a beam, buttons are boards with two nails, tables are written on slate. Whatever
 * never changes is painted once and copied from then on.
 */
import { litPainted } from './light.js';
import { rgb } from './palette.js';
import { drawText, textWidth } from './PixelFont.js';
import { paintedWide } from './painted.js';
import { view } from './view.js';

export const HEADER = 24;
export const SHELF = { top: 178, h: 22 };

const pieces = new Map();
/** Something of a fixed size, painted at the first use, once for every light it is seen in; `key` says what it is. */
export function piece(ctx, key, x, y, w, h, paint) {
    if (typeof document === 'undefined') { // a test without a page
        ctx.save();
        ctx.translate(x, y);
        paint(ctx);
        ctx.restore();
        return;
    }
    if (!pieces.has(key)) pieces.set(key, litPainted(w, h, paint));
    ctx.drawImage(pieces.get(key)(), x, y);
}

export const box = (ctx, colour, x, y, w, h) => {
    ctx.fillStyle = Array.isArray(colour) ? rgb(colour) : colour;
    ctx.fillRect(x, y, w, h);
};

/** Always the same "chance", 0 to 1, for a place. */
export const grainAt = (x, y) => (Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1);

/** Lines along the wood: every other row a few of them, lighter and darker. */
export function grain(ctx, x, y, w, h, [light, dark], step = 3) {
    for (let row = y; row < y + h; row += step) {
        for (let at = x + Math.floor(grainAt(x, row) * 14); at < x + w;) {
            const long = 5 + Math.floor(grainAt(at, row) * 26);
            box(ctx, grainAt(row, at) > 0.5 ? light : dark, at, row, Math.min(long, x + w - at), 1);
            at += long + 6 + Math.floor(grainAt(at + 3, row) * 22);
        }
    }
}

// --- The beam at the top ---------------------------------------------------------------

const beam = paintedWide(HEADER, (ctx, from, to) => {
    const w = to - from;
    box(ctx, [3, 1, 0], from, 0, w, HEADER);
    grain(ctx, from, 3, w, 17, [[4, 2, 0], [2, 1, 0]], 3);
    box(ctx, [5, 3, 1], from, 0, w, 1);
    box(ctx, [4, 2, 0], from, 1, w, 1);
    box(ctx, [2, 1, 0], from, 20, w, 1);
    box(ctx, [1, 0, 0], from, 21, w, 1);
    box(ctx, [0, 0, 0], from, 22, w, 2);
    for (let x = 160 - 160 * Math.ceil((160 - from) / 160); x < to; x += 160) { // iron clamps
        box(ctx, [1, 0, 0], x - 3, 0, 7, 22);
        box(ctx, [2, 2, 3], x - 2, 0, 5, 21);
        box(ctx, [4, 4, 4], x - 2, 0, 1, 21);
        for (const y of [4, 15]) {
            box(ctx, [0, 0, 0], x - 1, y, 3, 3);
            box(ctx, [5, 5, 5], x, y, 1, 1);
        }
    }
});

/** The headline on the left, whatever else there is to say on the right. */
export function drawBeam(ctx, title = '', info = '', { left = 8, right = 190 } = {}) {
    beam(ctx);
    ctx.save();
    ctx.textAlign = 'left';
    ctx.font = '8px monospace';
    for (const [text, x, colour] of [[title, left, [7, 7, 5]], [info, right, [7, 6, 1]]]) {
        ctx.fillStyle = '#000000';
        drawText(ctx, text, x + 1, 15);
        ctx.fillStyle = rgb(colour);
        drawText(ctx, text, x, 14);
    }
    ctx.restore();
}

// --- The shelf at the bottom, where the buttons are -------------------------------------------

const shelf = paintedWide(SHELF.h, (ctx, from, to) => {
    const w = to - from;
    box(ctx, [3, 1, 0], from, 0, w, SHELF.h);
    grain(ctx, from, 4, w, SHELF.h - 4, [[4, 2, 0], [2, 1, 0]], 3);
    box(ctx, [0, 0, 0], from, 0, w, 1);
    box(ctx, [6, 4, 1], from, 1, w, 1);
    box(ctx, [4, 2, 0], from, 2, w, 1);
});
export const drawShelf = (ctx) => shelf(ctx, SHELF.top);

/** A line of help on the shelf. */
export function drawShelfHint(ctx, text, x = 188, y = 192) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '7px monospace';
    ctx.fillStyle = '#000000';
    drawText(ctx, text, x + 1, y + 1);
    ctx.fillStyle = rgb([7, 6, 4]);
    drawText(ctx, text, x, y);
    ctx.restore();
}

// --- Boards to press -----------------------------------------------------------------------

/** face, light edge, dark edge, writing. `hot` is what the cursor is on. */
const PAINT = {
    plain: { idle: [[4, 2, 0], [6, 4, 1], [2, 1, 0], [7, 6, 4]], hot: [[7, 6, 2], [7, 7, 5], [5, 3, 0], [0, 0, 0]] },
    go: { idle: [[0, 3, 1], [2, 5, 2], [0, 1, 0], [6, 7, 4]], hot: [[1, 6, 1], [5, 7, 4], [0, 3, 0], [0, 0, 0]] },
    bad: { idle: [[4, 0, 0], [6, 2, 1], [2, 0, 0], [7, 6, 4]], hot: [[7, 1, 1], [7, 5, 4], [4, 0, 0], [0, 0, 0]] },
    off: { idle: [[2, 1, 1], [3, 2, 1], [1, 0, 0], [4, 3, 2]], hot: [[2, 1, 1], [3, 2, 1], [1, 0, 0], [4, 3, 2]] }
};

/**
 * A painted board with something written on it.
 * @param {object} place { x, y, w, h }
 * @param {object} [look] kind: 'plain' | 'go' | 'bad' | 'off', hot: the cursor is on it,
 *        font, y of the baseline from the top of the board
 */
export function drawSign(ctx, { x, y, w, h }, label, { kind = 'plain', hot = false, font = 'bold 7px monospace', base = null } = {}) {
    const [face, light, dark, ink] = PAINT[kind][hot ? 'hot' : 'idle'];
    const nailed = w > 38 && textWidth(label, font) <= w - 14; // not through the letters
    piece(ctx, `sign ${kind} ${hot} ${nailed} ${w} ${h}`, x - 1, y - 1, w + 2, h + 2, (sheet) => {
        const edge = hot && kind !== 'off' ? '#FFFFFF' : '#000000';
        box(sheet, edge, 1, 0, w, h + 2);
        box(sheet, edge, 0, 1, w + 2, h);
        box(sheet, face, 1, 1, w, h);
        if (kind === 'plain' && !hot) grain(sheet, 2, 4, w - 2, h - 5, [[5, 3, 1], [3, 1, 0]], 3);
        box(sheet, light, 1, 1, w, 1);
        box(sheet, light, 1, 1, 1, h);
        box(sheet, dark, 1, h, w, 1);
        box(sheet, dark, w, 1, 1, h);
        if (!nailed) return;
        for (const at of [4, w - 4]) { // held by two nails
            box(sheet, '#000000', at, (h >> 1) + 1, 2, 2);
            box(sheet, [6, 6, 6], at, (h >> 1) + 1, 1, 1);
        }
    });
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = font;
    ctx.fillStyle = rgb(ink);
    drawText(ctx, label, x + Math.floor(w / 2), y + (base ?? Math.ceil(h / 2) + 3), w - 4);
    ctx.restore();
}

// --- Slate ------------------------------------------------------------------------------------

/** Chalk is never straight and never quite there. */
export function chalkLine(ctx, x, y, w, colour = [5, 5, 5]) {
    ctx.fillStyle = Array.isArray(colour) ? rgb(colour) : colour;
    for (let i = 0; i < w; i++) {
        if (grainAt(i, y) > 0.9) continue;
        ctx.fillRect(x + i, y + (Math.sin(i * 0.11 + y) > 0.55 ? 1 : 0), 1, 1);
    }
}

/** What a wet sponge leaves behind: `board()` of Hud.js draws the slate, this what has been on it. */
export function chalkDust(ctx, x, y, w, h) {
    piece(ctx, `dust ${w} ${h}`, x, y, w, h, (sheet) => {
        sheet.fillStyle = rgb([2, 2, 2]);
        for (let n = 0; n < Math.max(2, Math.round((w * h) / 5200)); n++) {
            const cx = grainAt(n, 3) * w;
            const cy = grainAt(n, 7) * h;
            const long = 50 + grainAt(n, 11) * 50;
            for (let i = 0; i < long; i++) {
                for (let d = 0; d < 11; d++) {
                    const [px, py] = [Math.round(cx + i - long / 2), Math.round(cy - i * 0.22 + d)];
                    if (px < 1 || px >= w - 1 || py < 1 || py >= h - 1) continue;
                    if ((px + py) % 2 === 0 && grainAt(px >> 3, d) > 0.35 + Math.abs(i / long - 0.5) * 0.9) sheet.fillRect(px, py, 1, 1);
                }
            }
        }
    });
}

// --- Behind the menus ---------------------------------------------------------------------------

/** The wooden wall of the festival office: boards, a rail, knots. */
const wall = paintedWide(200, (ctx, from, to) => {
    for (let x = Math.floor(from / 17) * 17; x < to; x += 17) {
        const tone = Math.abs((x / 17) % 3);
        const [base, dark] = [[[3, 1, 0], [2, 1, 0]], [[2, 1, 0], [1, 0, 0]], [[3, 2, 1], [2, 1, 0]]][tone];
        box(ctx, base, x, HEADER, 17, 176);
        for (let line = 3; line < 16; line += 4) { // the grain runs down
            for (let y = HEADER + Math.floor(grainAt(x, line) * 30); y < 200;) {
                const long = 12 + Math.floor(grainAt(line, y) * 40);
                box(ctx, dark, x + line, y, 1, long);
                y += long + 10 + Math.floor(grainAt(y, x) * 34);
            }
        }
        const knot = HEADER + 20 + Math.floor(grainAt(x, 5) * 130);
        box(ctx, dark, x + 6, knot, 4, 6);
        box(ctx, [1, 0, 0], x + 7, knot + 1, 2, 4);
        box(ctx, [1, 0, 0], x + 16, HEADER, 1, 176);
    }
});
export const drawWall = (ctx) => wall(ctx);

/** Lights out behind a dialog: the whole palette goes down. */
export function drawNight(ctx) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(view.left, 0, view.width, 200);
}

/** Somewhere a fly has to be. It belongs to the inn. (x, y, w, h) is where it walks about. */
export function drawFly(ctx, time, { x, y, w, h }, seed = 0) {
    const leg = Math.floor(time / 2.7);
    const place = (n) => [x + Math.floor(grainAt(n + seed, 17) * (w - 4)), y + Math.floor(grainAt(n + seed, 41) * (h - 3))];
    const [from, to] = [place(leg), place(leg + 1)];
    const t = time - leg * 2.7;
    const flies = grainAt(leg + seed, 5) > 0.55; // most ways it walks, stop and go
    const p = Math.min(1, flies ? t / 0.35 : (Math.floor(t * 5) / 5) / 1.4);
    const px = Math.round(from[0] + (to[0] - from[0]) * p);
    const py = Math.round(from[1] + (to[1] - from[1]) * p - (flies && p < 1 ? Math.sin(p * Math.PI) * 9 : 0));
    const buzz = flies && p < 1;
    box(ctx, [5, 6, 7], px, py - (buzz ? Math.floor(time * 40) % 2 : 0), 1, 1);
    box(ctx, [5, 6, 7], px + 2, py - (buzz ? Math.floor(time * 40) % 2 : 0), 1, 1);
    box(ctx, '#000000', px, py + 1, 3, 1);
    box(ctx, '#000000', px + 1, py, 1, 3);
    if (p >= 1 && Math.floor(time * 9) % 3 === 0) box(ctx, '#000000', px + 1, py - 1, 1, 1); // it rubs its hands
}
