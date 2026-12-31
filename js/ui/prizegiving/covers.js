import { rgb } from '../../render/palette.js';
import { painted } from '../../render/painted.js';
import { box } from '../../render/woodwork.js';
import { drawFrontFigure } from '../../shared/athlete/front.js';

/**
 * Tablecloths over the podium, and over whoever is standing on it. Nobody shall see who it is, but a chair is a chair and a
 * chimney sweep's brush is a brush: the cloth hangs from whatever sticks out.
 */
const HALF = 33;          // px to each side that a cloth covers at least: the block below
const HIGHEST = 112;      // px above the block that somebody can be
const STEEP = 5;          // px that the cloth falls with every px to the side
const SQUARE = 6;         // px
/** For first, second, third: the same three as on the meadow. */
export const CLOTHS = [
    { c: [1, 3, 6], C: [0, 2, 4], w: [7, 7, 7], W: [5, 5, 6] }, { c: [6, 0, 1], C: [4, 0, 0], w: [7, 7, 7], W: [6, 5, 5] }, { c: [1, 4, 2], C: [0, 3, 1], w: [7, 7, 7], W: [5, 6, 5] }
];
/** `at` (x, y) on a cloth: checked, `dark` where it is in a fold. */
export const check = (cloth, x, y, dark) => cloth[(Math.floor(x / SQUARE) + Math.floor(y / SQUARE)) & 1 ? (dark ? 'C' : 'c') : dark ? 'W' : 'w'];

/** Pretends to be a canvas and only remembers how high the picture is in every column. */
export function outlineOf(draw, half = 48) {
    const tops = new Array(half * 2 + 1).fill(Infinity);
    const stack = [];
    let [dx, dy, sx] = [0, 0, 1];
    const note = (x, y, w, h) => {
        if (w <= 0 || h <= 0) return;
        const [a, b] = [dx + sx * x, dx + sx * (x + w)];
        for (let at = Math.max(-half, Math.round(Math.min(a, b))); at < Math.min(half + 1, Math.round(Math.max(a, b))); at++) tops[at + half] = Math.min(tops[at + half], Math.round(y + dy));
    };
    draw({
        canvas: { width: 0, height: 0 }, font: '', textAlign: '', fillStyle: '',
        save() { stack.push([dx, dy, sx]); }, restore() { [dx, dy, sx] = stack.pop(); },
        translate(x, y) { dx += sx * x; dy += y; }, scale(x) { sx *= x; },
        clearRect() {}, beginPath() {}, rect() {}, clip() {}, fillRect: note, drawImage: (image, x, y, w = image.width, h = image.height) => note(x, y, w, h)
    });
    return tops;
}

/** How a cloth hangs over that: from every point downwards, and over the block it falls to the ground. */
export function drape(tops) {
    const half = (tops.length - 1) / 2;
    const reach = Math.max(HALF, ...tops.map((top, i) => (top < 0 ? Math.abs(i - half) + 1 : 0)));
    return tops.map((_, i) => {
        if (Math.abs(i - half) > reach) return Infinity;
        let top = Math.abs(i - half) > HALF ? Infinity : -2;
        tops.forEach((from, n) => { if (from < Infinity) top = Math.min(top, Math.round(from - 1 + Math.abs(i - n) * STEEP)); });
        return Math.max(-HIGHEST, top);
    });
}

/** [px from the middle at the bottom, px wide, px to the side]: they all come from the head and get further apart on their way down. */
const FOLDS = [[-26, 2, 0], [-13, 1, -2], [4, 1, 1], [15, 2, 1], [27, 1, 0]];

const cloths = new Map();
/** The cloth over `draw` (which paints with its feet at 0, 0) and the `down` px of its block. */
function clothOver(key, draw, down, cloth) {
    if (!cloths.has(key)) {
        const line = drape(outlineOf(draw));
        const half = (line.length - 1) / 2;
        cloths.set(key, painted(line.length, HIGHEST + down + 1, (ctx) => {
            const at = (i) => line[i] ?? Infinity;
            const covers = (i) => Math.abs(i - half) <= HALF;                // beyond the block it ends in the air
            const hemOf = (i) => (at(i) === Infinity ? -Infinity : covers(i) ? down - 3 - (Math.floor(Math.abs(i - half) / 5) % 2) : Math.min(-6, at(i) + 26)); // scallops
            line.forEach((top, i) => {
                if (top === Infinity) return;
                const x = i - half;
                const hem = hemOf(i);
                for (let y = top; y <= hem; y++) {
                    const rim = y === top || y === hem || y < at(i - 1) || y < at(i + 1) || y > hemOf(i - 1) + 1 || y > hemOf(i + 1) + 1;
                    const edge = y > -2 && covers(i) && y < 2 && Math.abs(x) < HALF; // the edge of the block shows
                    const fold = y > top + 9 && FOLDS.some(([from, w, lean]) => { const a = x - Math.round((from * (y + HIGHEST)) / HIGHEST) - lean; return a >= 0 && a < w; });
                    const shade = at(i + 3) - top > 9 && x > 0;                    // away from the sun
                    box(ctx, rim ? '#000000' : check(cloth, x + 96 + (fold ? 1 : 0), y + 162 + (Math.abs(x) >> 3), fold || shade || edge), i, y + HIGHEST, 1, 1);
                }
            });
        }));
    }
    return { image: cloths.get(key)(), half: (cloths.get(key)().width - 1) / 2 };
}

/**
 * Somebody below a tablecloth, on a block of `down` px whose top is at (x, y).
 * @param {object} who { look } or { key, draw } for whatever else stands there
 * @param {object} state time; tugged: somebody has got hold of a corner; hic
 */
export function drawCovered(ctx, who, x, y, down, cloth, { time = 0, tugged = false, hic = false } = {}) {
    const { image, half } = who.look
        ? clothOver(`${who.look.id} ${down}`, (paint) => drawFrontFigure(paint, who.look, 0, 0, { shadow: false, arms: 'rest' }), down, cloth)
        : clothOver(`${who.key} ${down}`, who.draw, down, cloth);
    const breathes = who.look && Math.floor(time * 0.9 + x) % 2 ? 1 : 0;
    const up = (tugged ? 3 : 0) + (hic ? 2 : 0);
    ctx.drawImage(image, x - half + (tugged ? 1 : 0), y - HIGHEST - breathes - up);
}

/** It leaves upwards, and it is glad to: `since` seconds after somebody has pulled at it. `side`: -1 or 1. */
export const GONE = 0.55;
export function drawFlying(ctx, x, y, since, side, cloth) {
    if (since < 0 || since >= GONE) return;
    const phase = Math.floor(since * 12) % 3;
    const t = since / GONE;
    const [left, top] = [Math.round(x + side * (6 + t * 34) - 26), Math.round(y - 76 - t * 70 + t * t * 10)];
    for (let i = 0; i < 52; i++) {
        const lift = Math.round(Math.sin(i * 0.16 + phase * 2.1) * 6 + Math.sin(i * 0.37 + phase) * 2);
        const long = 30 + Math.round(Math.cos(i * 0.21 + phase * 2.1) * 6);
        box(ctx, '#000000', left + i, top + lift - 1, 1, long + 2);
        if (i === 0 || i === 51) continue;
        const dark = Math.cos(i * 0.16 + phase * 2.1) > 0.45;
        for (let j = 0; j < long; j++) box(ctx, check(cloth, i, j, dark), left + i, top + lift + j, 1, 1);
    }
}

// --- The hands of the Maid ----------------------------------------------------------------------------------------------

const [SKIN, SKIN_SHADE] = [rgb([7, 5, 4]), rgb([6, 4, 3])];
/** Whose hands they are: how much of the arm is sleeve, and its colours; his has a green cuff, for he belongs to the festival. */
export const MAID = { from: 0.45, sleeve: [[7, 7, 7], [5, 5, 6]] };
export const MASTER = { from: 0.12, sleeve: [[7, 7, 7], [5, 5, 6]], cuff: [0, 4, 1] };
/** Where her hands are: (x, y) the middle of the medal once it hangs, `up` px above that it is just now. */
const grip = (x, y, up, side) => [x + side * 12, y - 14 - up];

/** Her arms, from behind the shoulders: before whoever gets the medal is painted. `reach`: 0 to 1, handsAt(). */
export function drawArms(ctx, x, y, up, reach, who = MAID) {
    if (reach === null) return;
    for (const side of [-1, 1]) {
        const [hx, hy] = grip(x, y, up, side);
        const from = y - 8;
        const to = Math.round(from + (hy - from) * reach);
        for (let at = to; at <= from; at++) {
            const out = Math.round(3 * Math.sin(((at - to) / Math.max(1, from - to)) * Math.PI)) * side; // the elbow
            const sleeve = at > to + (from - to) * who.from;
            const cuff = who.cuff && sleeve && at < to + (from - to) * who.from + 4;
            box(ctx, '#000000', hx + out - 4, at, 8, 1);
            box(ctx, cuff ? who.cuff : sleeve ? who.sleeve[0] : SKIN, hx + out - 3, at, 6, 1);
            if (!cuff) box(ctx, sleeve ? who.sleeve[1] : SKIN_SHADE, hx + out + (side < 0 ? 1 : 2), at, side < 0 ? 2 : 1, 1);
        }
    }
}

/** For somebody whom nobody wants to get close to: a very long pole with a hook, and the ribbon hangs on that. */
export function drawPole(ctx, x, y, up, reach, time) {
    if (reach === null) return;
    const end = Math.round(y - 15 - up - (1 - reach) * 60);
    const shakes = Math.floor(time * 13) % 2;
    box(ctx, '#000000', x - 2 + shakes, 24, 4, Math.max(0, end - 24));
    box(ctx, [6, 4, 1], x - 1 + shakes, 24, 2, Math.max(0, end - 25));
    box(ctx, '#000000', x - 4, end - 1, 8, 4);
    box(ctx, [6, 6, 7], x - 3, end, 6, 2);
}

/** Her hands, with the ribbon between them; then they pat both shoulders, and are gone. */
export function drawHands(ctx, x, y, up, reach, pats = 0) {
    if (reach === null) return;
    for (const side of [-1, 1]) {
        const [hx, hy] = grip(x, y, up, side);
        const top = Math.round(hy + (1 - reach) * 12) - (pats ? 2 : 0);
        if (reach < 0.4) continue;
        box(ctx, '#000000', hx - 4, top - 2, 8, 8);
        box(ctx, SKIN, hx - 3, top - 1, 6, 6);
        for (const dx of [-1, 1]) box(ctx, SKIN_SHADE, hx + dx, top + 2, 1, 3); // fingers
        box(ctx, SKIN_SHADE, hx - 3, top + 4, 6, 1);
    }
}
