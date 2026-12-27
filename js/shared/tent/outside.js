/**
 * The tent from outside, at night: the canvas is lit from inside, and whoever sits in there is a shadow on it. Behind the
 * tent they drink what they have brought along (ui/behindTheTent.js), at the trailer of the country youth cans
 * (disciplines/can-stab/). By day the sun is behind the canvas, and nobody is in there.
 */
import { box, grainAt } from '../../render/woodwork.js';

export const GRASS = 148;       // where the canvas ends
export const EAVES = 52;
export const STRIPE = 14;

export const mod = (a, b) => ((a % b) + b) % b;
export const isBlue = (x) => mod(Math.floor(x / STRIPE), 2) === 1;

const SKY = {
    night: [[0, 0, 1], [0, 0, 2], [1, 1, 3], [2, 1, 4]],
    day: [[2, 4, 7], [3, 5, 7], [5, 6, 7], [7, 6, 5]]
};

/** From y 24 down to the meadow, dithered from one colour to the next. `moon`: where it is, {x, y}, or null. */
export function paintSky(ctx, from, to, { day = false, moon = null } = {}) {
    const tones = day ? SKY.day : SKY.night;
    for (let y = 24; y < GRASS; y++) {
        const at = ((y - 24) / (GRASS - 24)) * (tones.length - 1);
        const [tone, rest] = [Math.floor(at), at % 1];
        box(ctx, tones[tone], from, y, to - from, 1);
        for (let x = from; x < to; x++) if (rest * 4 > [0, 2, 3, 1][mod(x, 2) + mod(y, 2) * 2] + 0.5) box(ctx, tones[tone + 1], x, y, 1, 1);
    }
    if (day) return;
    for (let i = 0; i < 70; i++) { // stars, and the smell of roast almonds
        const [x, y] = [from + Math.floor(grainAt(i, 3) * (to - from)), 25 + Math.floor(grainAt(i, 7) * 70)];
        box(ctx, i % 5 ? [4, 4, 5] : [7, 7, 6], x, y, 1, 1);
    }
    if (!moon) return;
    for (let dy = -8; dy <= 8; dy++) { // a day or two past full
        const half = Math.floor(Math.sqrt(72 - dy * dy));
        box(ctx, [7, 7, 5], moon.x - half, moon.y + dy, half * 2 - (dy > -4 ? 0 : 1), 1);
    }
    for (const [dx, dy, w] of [[-4, -3, 3], [2, 1, 4], [-2, 4, 2]]) box(ctx, [6, 6, 4], moon.x + dx, moon.y + dy, w, 2);
}

/** The hills behind the village in column x: from which y on. */
export const hillAt = (x) => Math.round(126 + Math.sin(x * 0.045) * 7 + Math.sin(x * 0.11) * 3);

/** Hills; by night with the lights of the village. */
export function paintHills(ctx, from, to, day = false) {
    for (let x = from; x < to; x++) {
        const top = hillAt(x);
        box(ctx, day ? [2, 4, 2] : [1, 1, 2], x, top, 1, GRASS - top);
        if (day) box(ctx, [3, 5, 2], x, top, 1, 2);
        else if (grainAt(x, 9) > 0.9) box(ctx, [7, 6, 2], x, top + 5 + Math.floor(grainAt(x, 2) * 9), 1, 1);
    }
}

/** The canvas: what is white by day is gold at night, and the light sits low, where the tables are. */
function clothTone(x, y, day) {
    const bright = y > 92 + mod(x + y, 2) * 6;
    if (day) return isBlue(x) ? (bright ? [3, 4, 7] : [2, 3, 6]) : (bright ? [7, 7, 6] : [6, 6, 6]);
    if (isBlue(x)) return bright ? [2, 3, 5] : [1, 2, 4];
    return bright ? [6, 5, 2] : [5, 4, 1];
}

/** Roof, canvas and scalloped edge between `left` and `right`; `ends`: [left, right] of the whole tent, where the roof slopes down. */
export function paintCanvas(ctx, left, right, ends, day = false) {
    for (let x = left; x < right; x++) {
        const slope = Math.round(Math.max(0, ends[0] + 30 - x, x - ends[1] + 30) * 0.8);
        const top = 30 + slope;
        const blue = isBlue(x);
        const roof = day ? (blue ? [2, 2, 5] : [5, 5, 5]) : blue ? [1, 1, 3] : [3, 2, 1];
        box(ctx, roof, x, top, 1, EAVES - top);
        box(ctx, [0, 0, 0], x, top - 1, 1, 1);
        for (let y = EAVES; y < GRASS + 2; y++) box(ctx, clothTone(x, y, day), x, y, 1, 1);
        const flap = Math.round(6 + Math.sin((mod(x, STRIPE) / STRIPE) * Math.PI) * 5);
        box(ctx, blue ? [1, 2, 5] : day ? [7, 7, 7] : [6, 6, 5], x, EAVES - 2, 1, flap);
        box(ctx, [0, 0, 0], x, EAVES - 3, 1, 1);
        box(ctx, [0, 0, 0], x, EAVES - 2 + flap, 1, 1);
        if (mod(x, STRIPE) === 0) box(ctx, day ? (blue ? [1, 2, 5] : [5, 5, 5]) : blue ? [1, 1, 3] : [4, 3, 1], x, EAVES + 6, 1, GRASS - EAVES - 6); // a seam
    }
}

/** The meadow, trodden down by everybody who had the same idea. */
export function paintMeadow(ctx, from, to, day = false) {
    const [ground, lighter, tuft, tip] = day ? [[2, 4, 0], [3, 5, 1], [2, 5, 0], [4, 6, 1]] : [[0, 2, 0], [1, 3, 0], [1, 4, 0], [2, 5, 1]];
    box(ctx, ground, from, GRASS, to - from, 200 - GRASS);
    for (let y = GRASS; y < 200; y++) {
        for (let x = from + mod(y, 2); x < to; x += 2) if (y > 160 + Math.sin(x * 0.03) * 5 || grainAt(x, y) > 0.72) box(ctx, lighter, x, y, 1, 1);
    }
    for (let i = 0; i < (to - from) / 7; i++) { // tufts
        const [x, y] = [from + Math.floor(grainAt(i, 21) * (to - from)), GRASS + 5 + Math.floor(grainAt(i, 23) * 24)];
        for (const [dx, h] of [[0, 2], [1, 3], [3, 2]]) box(ctx, i % 3 ? tuft : tip, x + dx, y - h, 1, h);
    }
}

// --- The shadows on it ------------------------------------------------------------------------------

export const TABLE = 134;
const FAINT = [[1, 1, 2], [3, 2, 1]]; // on the blue stripes, and on the gold ones

/** A piece of shadow: dark on the gold stripes and darker on the blue ones. */
export function shade(ctx, x, y, w, h = 1, [onBlue, onGold] = FAINT) {
    for (let at = x; at < x + w;) {
        const end = Math.min(x + w, (Math.floor(at / STRIPE) + 1) * STRIPE);
        box(ctx, isBlue(at) ? onBlue : onGold, at, y, end - at, h);
        at = end;
    }
}

/** Heads and hats; # is shadow. Every one of them is on their third Mass. */
const SHADOWS = [
    ['....#####....', '..#########..', '..#########..', '.###########.', '..#########..', '..#########..', '...#######...', '.....###.....'],
    ['..........##.', '....#####.##.', '...#########.', '...########..', '#############', '..#########..', '..#########..', '..#########..', '...#######...', '.....###.....'],
    ['..##.....##..', '..#########..', '.###########.', '.###########.', '##.#######.##', '##.#######.##', '##..#####..##', '.....###.....'],
    ['....#####....', '.###########.', '#############', '#############', '#############', '.###########.', '...#######...', '.....###.....'],
    ['.....###.....', '....#####....', '.....###.....', '...#######...', '..#########..', '..#########..', '..#########..', '...#######...', '.....###.....']
];

/** Number `n` of a table of them, arm in arm; `raised`: the mug. */
export function drawShadow(ctx, n, x, lean, raised) {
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

/** Everybody between `from` and `to` whom `sits(x)` lets sit there, swaying to `beat`, and the table in front of them. */
export function paintTable(ctx, { from, to, every = 29, beat, cheers = false, sits = () => true }) {
    const lean = Math.round(Math.sin((beat / 6) * Math.PI * 2) * 3); // arm in arm, a bar to each side
    for (let n = 0, x = from; x < to; n++, x += every) {
        if (!sits(x)) continue;
        const alone = mod(Math.floor(beat / 12) * 7 + n * 5, 23) === 0; // now and then one has a reason of their own
        drawShadow(ctx, n, x, lean, cheers || alone);
        for (const dx of [-7, -3, 4, 8]) shade(ctx, x + dx, TABLE + 4, 3, GRASS - TABLE - 4); // legs, and they are not all in time
        shade(ctx, x + (Math.floor(beat + n) % 2 ? -9 : -7), GRASS - 2, 5, 2);
    }
}
