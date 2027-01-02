import { rgb } from '../../../render/palette.js';
import { drawText } from '../../../render/PixelFont.js';
import { poured } from '../../../render/occasion.js';
import { BLACK, CX, FEET, WHITE, ball, box, rect, stick } from '../../../shared/athlete/frontPixels.js';
import { frame, say } from '../../../shared/athlete/rituals/props.js';
import { stamp } from '../../../shared/tent/pixelMaps.js';

// What people have wished for, and what comes along with it. (x, y) is the middle of a thing unless said otherwise.

export const GOLD = rgb([7, 6, 1]);
export const RED = rgb([6, 0, 1]);
export const STEEL = [rgb([6, 6, 7]), rgb([4, 4, 5])];
export const WOOD = [rgb([5, 3, 1]), rgb([3, 1, 0])];

/**
 * Something the winner says: always at the same height, just below the beam, however tall they are, and never as far to the
 * right as the slate. Long lines are set small.
 */
export function tell(ctx, text, { x = CX + 16, y = 82, colour, small = text.length > 13 } = {}) {
    say(ctx, text, { x, y: y + frame.floor - FEET, small, ...(colour ? { colour } : {}) });
}

/** A dumpling, steaming, on a fork; `left` 1..0 of it. */
export function dumpling(ctx, x, y, time, left = 1) {
    stick(ctx, STEEL[0], x, y + 4, x, y + 17, 2);
    if (left <= 0) return;
    const r = left > 0.6 ? 7 : 5;
    ball(ctx, rgb([7, 6, 3]), x, y, r);
    rect(ctx, rgb([7, 7, 5]), x - 3, y - 4, 4, 2);
    for (const [dx, dy] of [[2, 1], [-3, 3], [3, -3]]) rect(ctx, rgb([5, 6, 2]), x + dx, y + dy, 1, 1); // parsley
    if (left <= 0.6) for (const dy of [-4, -1, 2]) rect(ctx, BLACK, x + 4, y + dy, 2, 2);              // teeth, for the first time
    for (let i = 0; i < 2; i++) {
        const t = (time * 0.9 + i * 0.5) % 1;
        rect(ctx, WHITE, x - 3 + i * 5 + Math.round(Math.sin(t * 6 + i) * 2), y - 10 - Math.round(t * 9), 1, 2);
    }
}

const PRETZEL = ['..kkk.kkk..', '.kbbBkbbBk.', 'kbk.kbk.kbk', 'kbk.kbk.kbk', '.kbkbkbkbk.', '..kbbkbbk..', '.kbkkkkkbk.', '..kbbbbbk..', '...kkkkk...'];
/** A small one, with salt. */
export function pretzel(ctx, x, y) {
    stamp(ctx, PRETZEL, x - 5, y - 4, { k: BLACK, b: rgb([5, 2, 0]), B: rgb([7, 4, 1]) });
    for (const [dx, dy] of [[-3, -3], [3, -3], [0, 3]]) rect(ctx, WHITE, x + dx, y + dy, 1, 1);
}

/** Number 15, with a wreath of hops round it as long as Gustl has not found that. `up`: px that the toast looks out. */
export function toaster(ctx, x, y, { hops = 0, up = 0 } = {}) {
    if (up) toast(ctx, x, y - 6 - up);
    box(ctx, STEEL[0], x - 9, y - 6, 19, 12);
    rect(ctx, WHITE, x - 8, y - 5, 17, 1);
    rect(ctx, STEEL[1], x - 9, y + 3, 19, 3);
    rect(ctx, BLACK, x - 6, y - 6, 13, 1);
    rect(ctx, BLACK, x + 10, y - 3 + (up ? 0 : 3), 3, 3);
    rect(ctx, RED, x - 5, y - 3, 11, 7);
    ctx.save();
    ctx.font = '6px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = WHITE;
    drawText(ctx, '15', x + 1, y + 3);
    ctx.restore();
    for (let i = 0; i < Math.round(hops * 7); i++) { // from the right to the left, for he eats from the left
        const [hx, hy] = [x + 9 - i * 3, y - 7 + (i % 2)];
        rect(ctx, BLACK, hx - 1, hy - 1, 4, 5);
        rect(ctx, i % 2 ? rgb([3, 6, 1]) : rgb([1, 4, 1]), hx, hy, 2, 3);
    }
}
export function toast(ctx, x, y) {
    box(ctx, rgb([6, 4, 1]), x - 4, y - 4, 9, 8);
    rect(ctx, rgb([7, 6, 3]), x - 3, y - 3, 7, 6);
    rect(ctx, rgb([5, 2, 0]), x - 1, y - 2, 1, 2); // a heart, burnt
    rect(ctx, rgb([5, 2, 0]), x + 1, y - 2, 1, 2);
    rect(ctx, rgb([5, 2, 0]), x - 1, y - 1, 3, 1);
    rect(ctx, rgb([5, 2, 0]), x, y, 1, 1);
}

/** Brown paper, string, and what is in it. */
export function parcel(ctx, x, y, label) {
    box(ctx, rgb([6, 4, 2]), x - 16, y - 7, 33, 14);
    rect(ctx, rgb([7, 5, 3]), x - 16, y - 7, 33, 1);
    rect(ctx, RED, x - 1, y - 7, 2, 14);
    rect(ctx, RED, x - 5, y - 10, 4, 3);
    rect(ctx, RED, x + 2, y - 10, 4, 3);
    label.forEach((word, i) => tag(ctx, word, x, y + 1 + i * 6));
}
function tag(ctx, text, x, y, colour = BLACK) {
    ctx.save();
    ctx.font = '6px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = colour;
    drawText(ctx, text, x, y);
    ctx.restore();
}

/** A sign on a string; (x, y) is the middle of its upper edge. */
export function hangingSign(ctx, x, y, text, half = 14) {
    stick(ctx, WOOD[1], x - half + 2, y, x, y - 9);
    stick(ctx, WOOD[1], x + half - 2, y, x, y - 9);
    box(ctx, rgb([7, 7, 5]), x - half, y, half * 2 + 1, 9);
    tag(ctx, text, x + 1, y + 7, RED);
}

/** A tray with a full Mass on it; `spill`: it trembles. */
export function tray(ctx, x, y, { shake = 0, mug = true } = {}) {
    box(ctx, STEEL[0], x - 13, y + 5 + (shake > 0 ? 1 : 0), 13, 2);
    box(ctx, STEEL[0], x, y + 5 + (shake < 0 ? 1 : 0), 13, 2);
    if (mug) mass(ctx, x + shake, y - 8);
}
/** (x, y) the middle of its upper edge; `left` 1..0 of the beer. */
export function mass(ctx, x, y, left = 1) {
    box(ctx, STEEL[0], x + 6, y + 3, 3, 7);
    rect(ctx, BLACK, x + 6, y + 5, 1, 3);
    box(ctx, rgb([5, 6, 6]), x - 5, y, 11, 13);
    const high = Math.round(10 * left);
    rect(ctx, poured(GOLD), x - 4, y + 12 - high, 9, high);
    rect(ctx, rgb(poured([7, 7, 4])), x - 3, y + 12 - high, 2, high);
    if (left > 0.2) box(ctx, WHITE, x - 6, y - 2 + 10 - high, 13, 3);
}

/** What somebody who stands next to Hias wears on the nose. `on` 0..1: it still opens. */
export function peg(ctx, x, y, on = 1) {
    const gap = on < 1 ? 1 : 0;
    for (const side of [-1, 1]) {
        rect(ctx, BLACK, x + (side < 0 ? -3 - gap : 1 + gap), y - 6, 3, 8);
        rect(ctx, side < 0 ? rgb([7, 5, 2]) : rgb([6, 4, 1]), x + (side < 0 ? -2 - gap : 1 + gap), y - 5, 2, 6);
    }
    rect(ctx, WHITE, x - 2, y - 2, 5, 1);
}

const DOVE = [
    ['......kk..........', '.....kwwkk........', '.....kwwwwk.......', '......kwwwwk.kkk..', 'kkk...kwwwwkkwwwk.', 'kwwkkkkwwwwwwwkwkb', '.kwwwwwwwwwwwwwwk.', '..kkwwwwwwwwwwkk..', '....kkwwwwwwkk....', '......kkkkkk......'],
    ['.............kkk..', 'kkk.........kwwwk.', 'kwwkkkkkkkkkwwkwkb', '.kwwwwwwwwwwwwwwk.', '..kkwwwwwwwwwwkk..', '....kkwwwwwwkk....', '.....kwwwwwk......', '....kwwwwwk.......', '....kwwkkk........', '.....kk...........']
];
const PERCHED = ['........kkk..', '.......kwwwk.', 'kk.....kwkwkb', 'kwkkkkkwwwk..', '.kwwwwwwwwk..', '..kwwwwwwk...', '...kkkkkk....', '....b..b.....'];
/** Inner peace: white, with a twig, and glad to be out of there. `sits`: it has found a place. */
export function dove(ctx, x, y, time, sits = false) {
    if (sits) {
        stamp(ctx, PERCHED, x - 6, y - 7, { k: BLACK, w: WHITE, b: rgb([7, 4, 0]) });
        return;
    }
    stamp(ctx, DOVE[Math.floor(time * 7) % 2], x - 9, y - 5, { k: BLACK, w: WHITE, b: rgb([7, 4, 0]) });
    const low = Math.floor(time * 7) % 2 ? -3 : 0;
    rect(ctx, rgb([1, 5, 1]), x + 8, y + 1 + low, 5, 1);
    for (const [dx, dy] of [[9, 0], [11, 0], [10, 2], [12, 2]]) rect(ctx, rgb([2, 6, 1]), x + dx, y + dy + low, 1, 1);
}

const SKIER = {
    stands: ['....kkkk.....', '...krrrrk....', '...krrrrkk...', '...kfFFfk....', '...kffffk..s.', '....kffk...s.', '..kkbbbbkk.s.', '.kbbbbbbbbks.', '.kfkbbbbkkfs.', '..kkbbbbk..s.', '...knnnnk..s.', '...knkknk..s.', '...knkknk..s.', '...kk..kk..s.', 'yyyyyyyyyyyy.'],
    waves: ['.kk.kkkk.....', 'kffkrrrrk....', '.kbkrrrrkk...', '.kbkfFFfk....', '..kbffffk..s.', '..kbbffk...s.', '...kbbbbkk.s.', '...kbbbbbbks.', '...kbbbbkkfs.', '...kbbbbk..s.', '...knnnnk..s.', '...knkknk..s.', '...knkknk..s.', '...kk..kk..s.', 'yyyyyyyyyyyy.'],
    skis: ['......kkkk...', '.....krrrrk..', '.....krrrrkk.', '.....kfFFfk..', '.....kffffk..', '...kkbbkk....', '..kbbbbbbk...', 's.kbbbbkfk...', '.skbbbbk.....', '..skkbnnkk...', '...sknnnnk...', '....sknknk...', '.....kkkk....', '.............', 'yyyyyyyyyyyyy']
};
/** He has been under there since the winter before last; (x, y) is where he stands. */
export function skier(ctx, x, y, pose = 'stands', flip = false) {
    stamp(ctx, SKIER[pose], x - 6, y - 14, { k: BLACK, r: RED, f: rgb([7, 5, 3]), F: rgb([1, 3, 6]), b: rgb([1, 4, 7]), n: rgb([1, 1, 3]), s: STEEL[1], y: GOLD }, flip);
}

/** The bill of a guardian angel. */
export function bill(ctx, x, y, paid = false) {
    box(ctx, WHITE, x - 14, y - 10, 29, 20);
    tag(ctx, 'BILL', x + 1, y - 3, BLACK);
    for (const [dy, w] of [[0, 17], [3, 14]]) rect(ctx, rgb([4, 4, 5]), x - 10, y + dy, w, 1);
    tag(ctx, paid ? 'PAID' : '1 MASS', x + 1, y + 9, paid ? RED : rgb([1, 2, 5]));
}

/** Where he lives, or at least where he has his arm; (x, y) is the middle of the lower edge. */
export function heaven(ctx, x, y, time, full = false) {
    const wobble = full ? Math.floor(time * 11) % 2 : 0;
    const puffs = [[-24, -5, 8], [-11, -9, 11], [5, -10, 12], [19, -6, 9]];
    for (const [grow, colour] of [[0, WHITE]]) for (const [dx, dy, r] of puffs) ball(ctx, colour, x + dx, y + dy + wobble, r + grow);
    for (const [dx, dy, r] of puffs) for (let row = -r + 2; row <= r - 2; row++) { const half = Math.floor(Math.sqrt((r - 1) ** 2 - row * row)); rect(ctx, row > r / 3 ? rgb([5, 6, 7]) : WHITE, x + dx - half, y + dy + row + wobble, half * 2 + 1, 1); }
    rect(ctx, WHITE, x - 22, y - 9 + wobble, 40, 6);
}

/** An arm in a white sleeve that comes from up there: from (x0, y0) to the hand at (x1, y1). */
export function heavenlyArm(ctx, x0, y0, x1, y1) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (const [grow, bare, cloth] of [[1, BLACK, BLACK], [0, rgb([7, 5, 3]), WHITE]]) {
        for (let i = 0; i <= steps; i++) rect(ctx, i > steps * 0.6 ? bare : cloth, Math.round(x0 + ((x1 - x0) * i) / steps) - 3 - grow, Math.round(y0 + ((y1 - y0) * i) / steps) - 3 - grow, 6 + grow * 2, 6 + grow * 2);
    }
    const [cx, cy] = [Math.round(x0 + (x1 - x0) * 0.6), Math.round(y0 + (y1 - y0) * 0.6)];
    rect(ctx, GOLD, cx - 4, cy - 1, 8, 2); // the hem
    box(ctx, rgb([7, 5, 3]), x1 - 4, y1 - 3, 8, 7);
}

/** A camera that nobody will use again. */
export function camera(ctx, x, y) {
    box(ctx, rgb([1, 1, 2]), x - 7, y - 4, 14, 9);
    box(ctx, STEEL[1], x + 1, y - 7, 5, 3);
    ball(ctx, STEEL[0], x - 1, y + 1, 3);
    rect(ctx, rgb([1, 3, 6]), x - 2, y, 3, 3);
    stick(ctx, WHITE, x - 6, y - 3, x - 3, y + 2);
}

/** One of Svetlana's; `rows` of it. */
const LIPS = ['.r.r.', 'rrrrr', '.....', '.rrr.'];
export const lipstick = (ctx, x, y) => stamp(ctx, LIPS, x, y, { r: rgb([7, 0, 2]) });

/** A medal for a flower. */
export function smallMedal(ctx, x, y) {
    rect(ctx, RED, x - 3, y - 4, 2, 3);
    rect(ctx, RED, x + 2, y - 4, 2, 3);
    rect(ctx, BLACK, x - 3, y - 1, 7, 6);
    rect(ctx, GOLD, x - 2, y, 5, 4);
    rect(ctx, WHITE, x - 1, y, 1, 1);
}

/** Wind that one can see: dashes from right to left (or `way` 1), all over the picture. */
export function wind(ctx, time, { left, right, top = 26, bottom = 150, many = 26, way = -1 }) {
    for (let i = 0; i < many; i++) {
        const wide = right - left + 40;
        const run = (time * (260 + (i % 5) * 60) + i * 83) % wide;
        const x = Math.round(way < 0 ? right + 20 - run : left - 20 + run);
        const y = top + ((i * 37) % (bottom - top));
        rect(ctx, i % 3 ? WHITE : rgb([5, 6, 7]), x, y + Math.round(Math.sin(run * 0.05 + i) * 2), 8 + (i % 4) * 4, 1);
    }
}

/** What somebody says who cannot be seen, or whom nobody expects to talk: letters with a black rim, in screen coordinates. */
export function voice(ctx, text, x, y, colour = WHITE, font = 'bold 8px monospace') {
    ctx.save();
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.fillStyle = BLACK;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) drawText(ctx, text, x + dx, y + dy);
    ctx.fillStyle = colour;
    drawText(ctx, text, x, y);
    ctx.restore();
}
