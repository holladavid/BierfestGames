/**
 * Where the results hang: a big slate on the wall of the tent, a cat on top of it, and whatever
 * somebody has scribbled into the free space. Standings.js writes the names on it.
 */
import { rgb } from '../render/palette.js';
import { drawText } from '../render/PixelFont.js';
import { paintedWide } from '../render/painted.js';
import { box, chalkDust, chalkLine, grainAt, piece } from '../render/woodwork.js';
import { board } from '../shared/Hud.js';
import { ANNOUNCEMENTS, drawHorn } from '../shared/inn/announcements.js';
import { drawNote, writeNote } from '../shared/inn/paper.js';
import { stamp } from '../shared/tent/pixelMaps.js';
import { boxOn, bunting, canvasRoof, post, stageFloor } from '../shared/tent/scenery.js';

export const SLATE = { x: 11, y: 36, w: 298, h: 134 };
const NOTE = { seconds: 7, w: 214, h: 21 };

/** The tent after a contest: roof, boards, floor. */
const tent = paintedWide(200, (ctx, from, to) => {
    const paint = boxOn(ctx);
    paint([1, 0, 1], from, 24, to - from, 176);
    canvasRoof(paint, from, to);
    for (let x = Math.floor(from / 13) * 13; x < to; x += 13) { // the back wall
        paint(Math.abs(x / 13) % 2 ? [2, 1, 0] : [3, 1, 0], x, 88, 12, 80);
        paint([1, 0, 0], x + 12, 88, 1, 80);
    }
    paint([4, 2, 0], from, 86, to - from, 2);
    bunting(paint, from, to);
    [-5, 321].forEach((x) => post(paint, x, 24, 168));
    stageFloor(paint, 166, from, to);
});
export const drawTentWall = (ctx) => tent(ctx);

const CAT = [
    '.................kk..kk.', '................kookkok.', '......kkkkkkkkkkkoooook.', '....kkooOooOooOookkokkok',
    '...koooOooOooOooooopooko', '..koooooOooOooOoookwwwk.', '..kooooooooooooookkkkk..', '...kkkkkkkkkkkkkk.......'
];
export const CAT_COLOURS = { k: '#000000', o: rgb([7, 4, 1]), O: rgb([5, 2, 0]), p: rgb([7, 4, 4]), w: rgb([7, 7, 6]) };

/** She belongs to nobody and sleeps wherever it is warm. The tail hangs over the frame. */
export function drawCat(ctx, x, y, time) {
    stamp(ctx, CAT, x, y - CAT.length, CAT_COLOURS);
    if (Math.floor(time * 0.8) % 2) box(ctx, CAT_COLOURS.o, x + 6, y - 7, 8, 1); // she breathes
    const swing = Math.sin(time * 1.6) * 2.4;
    for (const [grow, colour] of [[1, '#000000'], [0, CAT_COLOURS.o]]) {
        for (let i = 0; i < 13; i++) {
            const dx = Math.round(swing * (i / 12) ** 2);
            box(ctx, !grow && i % 4 === 3 ? CAT_COLOURS.O : colour, x + 1 + dx - grow, y - 3 + i - (grow && i ? 0 : grow), 2 + grow * 2, 1 + grow);
        }
    }
}

/** Slate, chalk dust, and what always lies on the ledge below. */
export function drawSlate(ctx, time, { cat = true } = {}) {
    const { x, y, w, h } = SLATE;
    board(ctx, x, y, w, h);
    chalkDust(ctx, x, y, w, h);
    if (cat) drawCat(ctx, 243, y - 3, time);
    // the ledge: chalk, and a sponge on a string
    box(ctx, '#000000', 60, y + h + 2, 200, 4);
    box(ctx, [5, 3, 1], 61, y + h + 3, 198, 2);
    for (const [cx, tone] of [[84, [7, 7, 7]], [93, [7, 6, 1]], [101, [6, 3, 3]]]) box(ctx, tone, cx, y + h + 1, 6, 2);
    box(ctx, '#000000', 222, y + h - 1, 15, 5);
    box(ctx, [7, 6, 2], 223, y + h, 13, 3);
    box(ctx, [5, 4, 0], 226, y + h + 1, 2, 1);
    box(ctx, [5, 4, 0], 231, y + h, 2, 1);
}

/** Column titles, underlined by hand. */
export function drawColumns(ctx, columns) {
    ctx.fillStyle = rgb([7, 6, 1]);
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    drawText(ctx, 'RK', 23, 46);
    ctx.textAlign = 'left';
    drawText(ctx, 'WHO', 38, 46);
    ctx.textAlign = 'right';
    columns.forEach(([label, right]) => drawText(ctx, label, right, 46));
    ctx.textAlign = 'left';
    chalkLine(ctx, 14, 49, 291, [6, 5, 2]);
}

const DOODLES = { // chalk, by several hands
    mug: ['.#.##.#...', '#########.', '#.....####', '#.#.#.#..#', '#.#.#.#..#', '#.#.#.####', '#.....#...', '#######...'],
    man: ['..###..', '.#...#.', '.#.#.#.', '..###..', '#..#..#', '.#####.', '...#...', '..#.#..', '.#...#.'],
    pig: ['..........#', '.#######.#.', '#.......##.', '#.#......#.', '##.......#.', '.#######.#.', '..#.#.#.#..', '..#.#.#.#..'],
    sun: ['....#....', '.#..#..#.', '...###...', '..#...#..', '###...###', '..#...#..', '...###...', '.#..#..#.', '....#....'],
    heart: ['.##.##.', '#..#..#', '#.....#', '.#...#.', '..#.#..', '...#...']
};
/** Where nothing has been written yet, somebody always starts to draw. `top` is the first free line. */
export function drawDoodles(ctx, top, bottom) {
    if (bottom - top < 14) return;
    const names = Object.keys(DOODLES);
    const places = [30, 74, 128, 186, 244, 284];
    piece(ctx, `doodles ${bottom - top}`, SLATE.x, top, SLATE.w, bottom - top, (sheet) => {
        sheet.fillStyle = rgb([3, 3, 3]);
        places.forEach((place, i) => {
            const rows = DOODLES[names[i % names.length]];
            const room = bottom - top - rows.length - 2;
            const y = 2 + Math.floor(grainAt(i, 3) * room);
            rows.forEach((row, dy) => [...row].forEach((dot, dx) => { if (dot === '#') sheet.fillRect(place - SLATE.x + dx, y + dy, 1, 1); }));
        });
    });
}

/** The loudspeaker on the post, and what it has just said, pinned to the slate. */
export function drawAnnouncement(ctx, top, bottom, time, first) {
    if (bottom - top < NOTE.h + 4) return;
    const n = Math.floor(time / NOTE.seconds);
    const age = time % NOTE.seconds;
    const lines = ANNOUNCEMENTS[(first + n) % ANNOUNCEMENTS.length];
    const y = Math.round((top + bottom - NOTE.h) / 2);
    const x = 160 - (NOTE.w >> 1) + 10;
    drawHorn(ctx, x - 24, y + 6, time, age < 1.8);
    drawNote(ctx, x, y + (age < 0.08 ? 2 : 0), NOTE.w, NOTE.h, { tone: [[7, 7, 5], [7, 6, 4], [5, 7, 7]][n % 3] });
    if (age > 0.12) writeNote(ctx, lines, x + (NOTE.w >> 1), y + 10);
}
