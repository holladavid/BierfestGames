/**
 * Behind the tent, where everybody drinks what they have brought along: the canvas is lit from
 * inside, the shadows of the tables sway on it, and the cow of the opening ceremony can be seen
 * from the side she does not show there. js/ui/BreakScreen.js knows what is going on.
 */
import { painted, paintedWide } from '../render/painted.js';
import { view } from '../render/view.js';
import { box, drawFly, grain, grainAt } from '../render/woodwork.js';
import { drawPortion } from '../shared/athlete/drinks/index.js';
import { RED_INK, drawNote, writeNote } from '../shared/inn/paper.js';
import { drawWaySign } from '../shared/tent/curiosities.js';
import { drawFerrisWheel } from './fairground.js';

export const STAND = { x: 88, y: 171 };             // the ground under whoever drinks
const CRATE = { x: 121, y: 151, w: 61, h: 21 };
const GRASS = 148;
const TENT = { left: -46, right: 366 };             // as wide as a tent is; beyond it is the night
const EAVES = 52;
const STRIPE = 14;

const mod = (a, b) => ((a % b) + b) % b;
const isBlue = (x) => mod(Math.floor(x / STRIPE), 2) === 1;

// --- What never moves ---------------------------------------------------------------------

const SKY = [[0, 0, 1], [0, 0, 2], [1, 1, 3], [2, 1, 4]];

const night = paintedWide(200, (ctx, from, to) => {
    for (let y = 24; y < GRASS; y++) {
        const at = ((y - 24) / (GRASS - 24)) * (SKY.length - 1);
        const [tone, rest] = [Math.floor(at), at % 1];
        box(ctx, SKY[tone], from, y, to - from, 1);
        for (let x = from; x < to; x++) if (rest * 4 > [0, 2, 3, 1][mod(x, 2) + mod(y, 2) * 2] + 0.5) box(ctx, SKY[tone + 1], x, y, 1, 1);
    }
    for (let i = 0; i < 70; i++) { // stars, and the smell of roast almonds
        const [x, y] = [from + Math.floor(grainAt(i, 3) * (to - from)), 25 + Math.floor(grainAt(i, 7) * 70)];
        box(ctx, i % 5 ? [4, 4, 5] : [7, 7, 6], x, y, 1, 1);
    }
    for (let dy = -8; dy <= 8; dy++) { // the moon, a day or two past full
        const half = Math.floor(Math.sqrt(72 - dy * dy));
        box(ctx, [7, 7, 5], -70 - half, 48 + dy, half * 2 - (dy > -4 ? 0 : 1), 1);
    }
    for (const [dx, dy, w] of [[-4, -3, 3], [2, 1, 4], [-2, 4, 2]]) box(ctx, [6, 6, 4], -70 + dx, 48 + dy, w, 2);

    // hills with the lights of the village, as far as the tent leaves room for them
    for (let x = from; x < to; x++) {
        if (x > TENT.left && x < TENT.right) continue;
        const top = Math.round(126 + Math.sin(x * 0.045) * 7 + Math.sin(x * 0.11) * 3);
        box(ctx, [1, 1, 2], x, top, 1, GRASS - top);
        if (grainAt(x, 9) > 0.9) box(ctx, [7, 6, 2], x, top + 5 + Math.floor(grainAt(x, 2) * 9), 1, 1);
    }
});

/** The canvas: what is white by day is gold now, and the light sits low, where the tables are. */
function clothTone(x, y) {
    const bright = y > 92 + mod(x + y, 2) * 6;
    if (isBlue(x)) return bright ? [2, 3, 5] : [1, 2, 4];
    return bright ? [6, 5, 2] : [5, 4, 1];
}

const tent = paintedWide(200, (ctx, from, to) => {
    const [left, right] = [Math.max(from, TENT.left), Math.min(to, TENT.right)];
    for (let x = left; x < right; x++) { // the roof, from below
        const slope = Math.round(Math.max(0, TENT.left + 30 - x, x - TENT.right + 30) * 0.8);
        const top = 30 + slope;
        const blue = isBlue(x);
        box(ctx, blue ? [1, 1, 3] : [3, 2, 1], x, top, 1, EAVES - top);
        box(ctx, [0, 0, 0], x, top - 1, 1, 1);
        for (let y = EAVES; y < GRASS + 2; y++) box(ctx, clothTone(x, y), x, y, 1, 1);
        const flap = Math.round(6 + Math.sin((mod(x, STRIPE) / STRIPE) * Math.PI) * 5); // the scalloped edge
        box(ctx, blue ? [1, 2, 5] : [6, 6, 5], x, EAVES - 2, 1, flap);
        box(ctx, [0, 0, 0], x, EAVES - 3, 1, 1);
        box(ctx, [0, 0, 0], x, EAVES - 2 + flap, 1, 1);
        if (mod(x, STRIPE) === 0) box(ctx, blue ? [1, 1, 3] : [4, 3, 1], x, EAVES + 6, 1, GRASS - EAVES - 6); // a seam
    }
    // the meadow, trodden down by everybody who had the same idea
    box(ctx, [0, 2, 0], from, GRASS, to - from, 200 - GRASS);
    for (let y = GRASS; y < 200; y++) {
        for (let x = from + mod(y, 2); x < to; x += 2) if (y > 160 + Math.sin(x * 0.03) * 5 || grainAt(x, y) > 0.72) box(ctx, [1, 3, 0], x, y, 1, 1);
    }
    for (let x = left; x < right; x++) box(ctx, [2, 3, 0], x, GRASS + mod(x, 2), 1, 1); // light under the edge
    for (let i = 0; i < (to - from) / 7; i++) { // tufts
        const [x, y] = [from + Math.floor(grainAt(i, 21) * (to - from)), GRASS + 5 + Math.floor(grainAt(i, 23) * 24)];
        for (const [dx, h] of [[0, 2], [1, 3], [3, 2]]) box(ctx, i % 3 ? [1, 4, 0] : [2, 5, 1], x + dx, y - h, 1, h);
    }
    for (const [x, y] of [[8, 172], [58, 176], [186, 176], [306, 175]]) { // caps, a cork, a lost pretzel
        box(ctx, [0, 0, 0], x - 1, y - 1, 5, 3);
        box(ctx, x % 4 ? [6, 5, 1] : [6, 1, 1], x, y - 1, 3, 1);
    }
});

/** A rope from the eaves to a peg: somebody falls over it every year. */
const ropes = paintedWide(200, (ctx, from, to) => {
    for (const [x, reach] of [[-34, -26], [340, 30]]) {
        if (x < from || x > to) continue;
        for (let i = 0; i <= 118; i++) {
            const [px, py] = [Math.round(x + (reach * i) / 118), EAVES + 2 + i];
            box(ctx, [0, 0, 0], px - 1, py, 3, 1);
            box(ctx, i % 4 < 2 ? [6, 5, 3] : [4, 3, 1], px, py, 1, 1);
        }
        const [px, py] = [x + reach, EAVES + 116];
        if (px < from + 3 || px > to - 4) continue; // the peg is somewhere out there
        box(ctx, [0, 0, 0], px - 2, py, 5, 8);
        box(ctx, [5, 3, 1], px - 1, py + 1, 3, 6);
    }
});

const crate = painted(CRATE.w + 2, CRATE.h + 2, (ctx) => {
    const { w, h } = CRATE;
    box(ctx, [0, 0, 0], 0, 0, w + 2, h + 2);
    box(ctx, [2, 1, 0], 1, 1, w, h);
    for (const y of [1, 8, 15]) { // three slats
        box(ctx, [5, 3, 1], 1, y, w, 6);
        grain(ctx, 1, y + 1, w, 4, [[6, 4, 1], [3, 1, 0]], 2);
        box(ctx, [6, 4, 1], 1, y, w, 1);
    }
    for (const x of [2, w - 3]) for (const y of [3, 10, 17]) box(ctx, [1, 1, 1], x, y, 1, 1);
});

// --- The cow, from behind ---------------------------------------------------------------------

const COW = { w: 40, h: 58 };
const HIDE = { b: [4, 2, 1], B: [3, 1, 0], w: [6, 6, 5], W: [5, 5, 4], p: [7, 4, 4], P: [6, 3, 3], h: [2, 1, 1] };

/** Which colour of her is at (x, y), 0 to 39 and 0 to 57; null: none. Legs, udder, and a good deal of beef. */
function cowAt(x, y) {
    const dx = x - 19.5;
    const side = Math.abs(dx);
    if (y >= 36) { // hind legs, a little apart
        const inner = 7 + (y > 50 ? 0.5 : 0);
        const outer = y < 42 ? 16 - (y - 36) * 0.4 : y > 52 ? 14.5 : 13.6;
        if (side > inner && side < outer) return y > 53 ? (Math.abs(side - 10.8) < 0.6 ? null : 'h') : y > 45 ? (side > 12.4 ? 'W' : 'w') : side > 12.8 ? 'B' : 'b';
    }
    const [ux, uy] = [dx / 7.2, (y - 35) / 7];
    if (y > 27 && ux * ux + uy * uy < 1) return ux > 0.35 || uy > 0.55 ? 'P' : 'p';
    if ((side > 2.4 && side < 5.2) && y >= 41 && y < 45) return 'P';
    const wide = y < 4 ? 11 + y * 1.6 : y < 26 ? 17.6 : 17.6 - (y - 26) * 0.12;
    if (y > 37 || side > wide) return null;
    const patch = (cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
    if (patch(8, 11, 6, 5.5) || patch(33, 20, 5, 7) || patch(30, 2, 6, 4) || patch(11, 30, 4, 4)) return side > 15.4 ? 'W' : 'w';
    if (side > 15.4 || (y > 6 && side < 0.8 && y < 28)) return 'B';
    return 'b';
}

const cow = painted(COW.w + 2, COW.h + 2, (ctx) => {
    const cells = [];
    for (let y = 0; y < COW.h; y++) for (let x = 0; x < COW.w; x++) { const tone = cowAt(x, y); if (tone) cells.push([x + 1, y + 1, HIDE[tone]]); }
    cells.forEach(([x, y]) => { box(ctx, '#000000', x - 1, y, 3, 1); box(ctx, '#000000', x, y - 1, 1, 3); });
    cells.forEach(([x, y, colour]) => box(ctx, colour, x, y, 1, 1));
});

/** She has paid, and she wants to see what for. `wags`: something has pleased her. */
function drawCow(ctx, time, wags) {
    const [x, y] = [6, 95];
    for (let row = 0; row < 42; row++) { // the canvas parts for her, and falls back
        const half = 6 + Math.round(row * 0.42);
        const fold = Math.round(Math.sin(row * 0.6));
        box(ctx, [0, 0, 0], x + 20 - half, y - 12 + row, half * 2, 1);
        box(ctx, [6, 6, 5], x + 17 - half + fold, y - 12 + row, 4, 1);
        box(ctx, [2, 3, 6], x + 19 + half - fold, y - 12 + row, 4, 1);
    }
    ctx.drawImage(cow(), x - 1, y - 1);
    const swing = Math.round(Math.sin(Math.floor(time * 8) / 8 * (wags ? 9 : 2.4)) * (wags ? 12 : 6));
    const tail = (i) => x + 19 + Math.round(swing * (i / 28) ** 2);
    for (const [grow, colour] of [[1, '#000000'], [0, HIDE.B]]) for (let i = 0; i < 29; i++) box(ctx, colour, tail(i) - grow, y + 4 + i - grow, 2 + grow * 2, 1 + grow * 2);
    box(ctx, '#000000', tail(28) - 3, y + 32, 7, 11);
    box(ctx, HIDE.w, tail(28) - 2, y + 33, 5, 9);
    box(ctx, HIDE.W, tail(28) + 1, y + 35, 2, 7);
}

// --- The shadows on the canvas -----------------------------------------------------------------------

/** Heads and hats; # is shadow. Every one of them is on their third Mass. */
const SHADOWS = [
    ['....#####....', '..#########..', '..#########..', '.###########.', '..#########..', '..#########..', '...#######...', '.....###.....'],
    ['..........##.', '....#####.##.', '...#########.', '...########..', '#############', '..#########..', '..#########..', '..#########..', '...#######...', '.....###.....'],
    ['..##.....##..', '..#########..', '.###########.', '.###########.', '##.#######.##', '##.#######.##', '##..#####..##', '.....###.....'],
    ['....#####....', '.###########.', '#############', '#############', '#############', '.###########.', '...#######...', '.....###.....'],
    ['.....###.....', '....#####....', '.....###.....', '...#######...', '..#########..', '..#########..', '..#########..', '...#######...', '.....###.....']
];
const TABLE = 134;
const CROWD = { every: 29, first: -30, step: 1 / 8 };

/** Dark on the gold stripes and darker on the blue ones. */
function shade(ctx, x, y, w, h = 1) {
    for (let at = x; at < x + w;) {
        const end = Math.min(x + w, (Math.floor(at / STRIPE) + 1) * STRIPE);
        box(ctx, isBlue(at) ? [1, 1, 2] : [3, 2, 1], at, y, end - at, h);
        at = end;
    }
}

function drawShadow(ctx, n, x, lean, raised) {
    const head = SHADOWS[n % SHADOWS.length];
    const y = 108 + (n % 3) * 3;
    head.forEach((row, dy) => {
        for (let i = row.indexOf('#'); i >= 0;) {
            const end = row.indexOf('.', i) < 0 ? row.length : row.indexOf('.', i);
            shade(ctx, x + lean + i - 6, y - head.length + dy, end - i);
            i = row.indexOf('#', end);
        }
    });
    for (let row = y; row < TABLE; row++) { // round shoulders, down to the table
        const half = Math.min(11, Math.round(4 + Math.sqrt((row - y) * 9)));
        shade(ctx, x - half + Math.round(lean * 0.6 * (1 - (row - y) / 30)), row, half * 2 + 1);
    }
    const side = n % 2 ? 1 : -1; // the arm with the mug
    const hand = { x: x + lean + side * (raised ? 13 : 14), y: raised ? y - 11 : TABLE - 5 };
    const elbow = { x: x + side * 14, y: y + 12 };
    for (const [a, b] of [[{ x: x + side * 8, y: y + 7 }, elbow], [elbow, hand]]) {
        for (let i = 0; i <= 8; i++) shade(ctx, Math.round(a.x + ((b.x - a.x) * i) / 8) - 1, Math.round(a.y + ((b.y - a.y) * i) / 8), 4, 2);
    }
    shade(ctx, hand.x - 3, hand.y - 6, 7, 10);
    shade(ctx, hand.x + (side > 0 ? 4 : -5), hand.y - 4, 2, 5);
}

/** Somebody passes between lamp and canvas: the waitress with six mugs, or a hare with antlers. */
function drawPasser(ctx, time) {
    const lap = Math.floor(time / 11);
    const t = time % 11;
    if (t > 6) return;
    const x = Math.round(Math.floor((TENT.left + 20 + t * 62) / 2) * 2);
    if (x > TENT.right - 24) return;
    const hop = Math.floor(time * 6) % 2;
    if (lap % 3 === 2) { // nobody will believe you
        const y = 112 - hop * 4;
        for (const [dx, dy, w, h] of [[-6, 0, 14, 8], [5, -6, 7, 7], [6, -13, 2, 7], [10, -13, 2, 7], [3, -16, 2, 5], [13, -16, 2, 5], [1, -17, 3, 2], [14, -17, 3, 2], [-9, 1, 4, 4], [-5, 8, 5, 3], [4, 8, 4, 3]]) shade(ctx, x + dx, y + dy, w, h);
        return;
    }
    const y = 80 - hop;
    for (const [dx, dy, w, h] of [[-4, 0, 9, 9], [-6, 3, 2, 11], [5, 3, 2, 11], [-1, 9, 3, 3], [-7, 12, 15, 14], [-9, 26, 19, 24], [7, 14, 14, 4], [12, 5, 5, 8], [18, 5, 5, 8], [15, -4, 5, 8]]) shade(ctx, x + dx, y + dy, w, h);
}

let shadows = null;
/** They are painted anew eight times a second, and copied in between. */
function drawShadows(ctx, { time, beat, cheers }) {
    const step = Math.floor(time / CROWD.step);
    const key = `${step} ${cheers} ${view.wing}`;
    if (!shadows || shadows.key !== key) {
        const canvas = shadows?.wing === view.wing ? shadows.canvas : document.createElement('canvas');
        if (shadows?.canvas !== canvas) Object.assign(canvas, { width: view.width, height: 100 });
        const sheet = canvas.getContext('2d');
        sheet.setTransform(1, 0, 0, 1, 0, 0);
        sheet.clearRect(0, 0, view.width, 100);
        sheet.setTransform(1, 0, 0, 1, view.wing, -56);
        paintShadows(sheet, { time: step * CROWD.step, beat, cheers });
        shadows = { key, canvas, wing: view.wing };
    }
    ctx.drawImage(shadows.canvas, -view.wing, 56);
}

export function paintShadows(ctx, { time, beat, cheers }) {
    drawPasser(ctx, time);
    const lean = Math.round(Math.sin((beat / 6) * Math.PI * 2) * 3); // arm in arm, a bar to each side
    for (let n = 0, x = CROWD.first; x < TENT.right - 14; n++, x += CROWD.every) {
        if (x > 0 && x < 54) continue; // the cow is in the way
        const alone = mod(Math.floor(beat / 12) * 7 + n * 5, 23) === 0; // now and then one has a reason of their own
        drawShadow(ctx, n, x, lean, cheers || alone);
        for (const dx of [-7, -3, 4, 8]) shade(ctx, x + dx, TABLE + 4, 3, GRASS - TABLE - 4); // legs, and they are not all in time
        shade(ctx, x + (Math.floor(beat + n) % 2 ? -9 : -7), GRASS - 2, 5, 2);
    }
    shade(ctx, TENT.left + 6, TABLE, 0 - TENT.left - 2, 4);
    shade(ctx, 50, TABLE, TENT.right - 58, 4);
}

// --- All of it -------------------------------------------------------------------------------------------

/**
 * @param {object} state
 * @param {number} state.time
 * @param {number} state.beat of the waltz inside
 * @param {boolean} [state.cheers] the shadows lift their mugs, and the cow is pleased as well
 */
export function drawBehindTheTent(ctx, { time, beat, cheers = false }) {
    night(ctx);
    if (view.wing > 80) drawFerrisWheel(ctx, view.right - 53, GRASS + 2, time);
    tent(ctx);
    drawShadows(ctx, { time, beat, cheers });
    drawCow(ctx, time, cheers);
    ropes(ctx);
    drawNote(ctx, 122, 58, 58, 19);
    writeNote(ctx, ['OWN DRINKS', 'FORBIDDEN!'], 151, 67, { colour: RED_INK, step: 8 });
    if (view.wing < 84) return;
    box(ctx, [0, 0, 0], -72, GRASS - 10, 5, 16);
    box(ctx, [4, 2, 0], -71, GRASS - 10, 3, 15);
    drawWaySign(ctx, -78, GRASS - 28);
}

/** What is left of the favourite drink, on a crate that belongs to the host. */
export function drawStock(ctx, look, { left, of, time }) {
    ctx.drawImage(crate(), CRATE.x - 1, CRATE.y - 1);
    for (let i = 0; i < of; i++) drawPortion(ctx, look, CRATE.x + 10 + i * 20, CRATE.y, i >= left);
    drawFly(ctx, time, { x: CRATE.x + 2, y: CRATE.y + 2, w: CRATE.w - 6, h: 12 }, 11);
}
