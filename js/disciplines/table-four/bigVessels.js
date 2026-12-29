import { drawText } from '../../render/PixelFont.js';
import { rgb } from '../../render/palette.js';
import { box } from '../../render/woodwork.js';

// What is drunk, seen as whoever drinks sees it: big, close, and unfortunately full. 32 px high, `x` its middle, `top` its rim.
// Each of them shows what belongs to it as well: when the moment comes, and what has become of it.
//
//   left     1..0 of what is in it; `slosh` -1..1 how the surface leans; `time` makes the bubbles rise
//   near     0..1 how close the next golden moment is, `gold`: this is it
//   mark     the level at which it comes, or null
//   what     'custom' or 'missed', and `since` s: how it has gone last; `kept` how often it has gone well
//   hands    how many thumbs hold it, `skin` and `shade` of whoever they belong to
//   beat     of the count (0 to 3)
//   eyes     hers: [skin, iris], for the look at the end
//   straw    somebody else is at it as well; `whole`: the ice has gone the same way as the beer

const [GOLD, LIGHT, DEEP] = [[7, 5, 0], [7, 7, 3], [6, 3, 0]];
const FOAM = [7, 7, 7];
const WINE = [[5, 0, 2], [7, 2, 3], [3, 0, 1]];
const CLEAR = [[5, 7, 7], [7, 7, 7], [4, 6, 7]];
const SPILLS = 0.45;            // s

const offAt = (off, dy) => (typeof off === 'function' ? off(dy) : off);
const surfaceOf = ([first, last], left) => first + (last - first + 1) * (1 - left);

/** Rows of a drink in a glass: `half(dy)` px to each side of the middle, from `first` to `last`. */
function fill(ctx, x, top, [first, last], half, { left, slosh = 0, time = 0, tones: [main, light, deep], foam = null, off = 0 }) {
    const surface = surfaceOf([first, last], left);
    for (let dy = Math.floor(surface) - 1; dy <= last; dy++) {
        if (dy < first) continue;
        const w = half(dy);
        const mid = x + offAt(off, dy);
        for (let dx = -w; dx <= w; dx++) {
            const line = surface + (slosh * dx) / 9;
            if (dy < line) continue;
            const deepness = dy - line;
            const tone = foam && deepness < 3 ? foam : deepness < 1 ? light : dx > w - 3 ? deep : dx < -w + 3 && dx > -w ? light : main;
            box(ctx, tone, mid + dx, top + dy, 1, 1);
        }
    }
    for (let i = 0; i < 5; i++) { // bubbles
        const dy = last - (Math.floor(time * 11 + i * 9) % Math.max(4, last - first));
        const dx = [-5, 2, -1, 4, -3][i];
        if (dy > surface + 4 && Math.abs(dx) < half(dy) - 1) box(ctx, light, x + offAt(off, dy) + dx, top + dy, 1, 1);
    }
}

function walls(ctx, x, top, h, half, colour, off = () => 0) {
    for (let dy = 0; dy < h; dy++) {
        const w = half(dy);
        const mid = x + off(dy);
        box(ctx, '#000000', mid - w - 2, top + dy, w * 2 + 5, 1);
        box(ctx, colour, mid - w - 1, top + dy, w * 2 + 3, 1);
        box(ctx, [2, 2, 3], mid - w, top + dy, w * 2 + 1, 1);
    }
}

/** The line at which something has to happen, and somebody who points at it. They get impatient. */
function mark(ctx, from, to, y, { gold, time, near = 0 }) {
    const hot = gold ? Math.floor(time * 12) % 2 : near > 0.6 && Math.floor(time * 6) % 2;
    const colour = gold && hot ? '#FFFFFF' : gold || hot ? [7, 6, 1] : [7, 3, 0];
    for (let x = from; x < to; x += 4) box(ctx, colour, x, y, 2, 1);
    for (let i = 0; i < 5; i++) box(ctx, '#000000', from - 9 + i, y - 5 + i, 2, 11 - i * 2);
    for (let i = 0; i < 4; i++) box(ctx, colour, from - 8 + i, y - 3 + i, 1, 7 - i * 2);
}

/** Fingers round something, one below the other; `side` 1: the hand comes from the right. */
function fingers(ctx, { skin, shade }, x, y, side, { many = 3, long = 9 } = {}) {
    const left = side > 0 ? x : x - long;
    box(ctx, '#000000', side > 0 ? x + long - 2 : left - 7, y - 2, 9, many * 5 + 3);
    box(ctx, skin, side > 0 ? x + long - 1 : left - 6, y - 1, 7, many * 5 + 1);
    box(ctx, shade, side > 0 ? x + long + 4 : left - 6, y - 1, 2, many * 5 + 1);
    for (let i = 0; i < many; i++) {
        box(ctx, '#000000', left - 1, y - 1 + i * 5, long + 2, 6);
        box(ctx, skin, left, y + i * 5, long + 1, 4);
        box(ctx, shade, left, y + 3 + i * 5, long + 1, 1);
    }
}

/** What has gone where it should not: drops that fly up and come down again. */
function spill(ctx, x, y, since, colour) {
    if (since > SPILLS) return;
    for (let i = 0; i < 9; i++) {
        const vx = ((i * 37) % 17) - 8;
        const dx = Math.round(vx * since * 5);
        const dy = Math.round(-(18 + (i % 3) * 9) * since * 2 + 120 * since * since);
        box(ctx, i % 3 ? colour : '#FFFFFF', x + dx, y + dy, 2, i % 2 ? 2 : 3);
    }
}

const DRAWS = {
    /** A small dark beer and a corn schnapps, in one hand. As soon as there is room, the one runs into the other. */
    lage(ctx, x, top, state) {
        const { left, what, since, kept } = state;
        const beer = (dy) => 10 - (dy > 26 ? 1 : 0);
        const [glass, corn] = [x - 9, x + 10];
        const pours = what === 'custom' && since < 0.34;
        box(ctx, '#000000', glass - 12, top - 1, 25, 34);
        walls(ctx, glass, top, 32, beer, [5, 6, 7]);
        fill(ctx, glass, top, [2, 28], beer, { ...state, tones: kept ? [[7, 6, 1], LIGHT, [6, 4, 0]] : [GOLD, LIGHT, DEEP], foam: FOAM });
        box(ctx, [6, 7, 7], glass - 9, top + 4, 1, 20);
        const tips = pours ? 3 : 0;
        const level = kept || what === 'missed' ? Math.max(0, pours || what === 'missed' ? 1 - since * 3 : 0) : 1;
        box(ctx, '#000000', corn - 7 - tips, top - 1 + tips, 15, 17); // and above it the small one
        walls(ctx, corn - tips, top + tips, 15, () => 5, [6, 7, 7]);
        if (level > 0) fill(ctx, corn - tips, top + tips, [3, 12], () => 5, { ...state, left: level, slosh: pours ? -3 : state.slosh, tones: CLEAR });
        fingers(ctx, state, corn + 1, top + 16, 1, { many: 3, long: 8 });
        if (pours) {
            for (let y = top + 3; y < top + surfaceOf([2, 28], left); y++) box(ctx, y % 3 ? [5, 7, 7] : '#FFFFFF', glass + 7 + (y % 2), y, 2, 1);
            for (let i = 0; i < 4; i++) box(ctx, '#FFFFFF', glass - 6 + i * 4, top + Math.round(surfaceOf([2, 28], left)) - 2 - ((Math.floor(state.time * 20) + i) % 4), 2, 2);
        }
        if (state.mark !== null) mark(ctx, glass - 10, glass + 10, top + Math.round(surfaceOf([2, 28], state.mark)), state);
        if (what === 'missed') spill(ctx, corn + 4, top + 8, since, [5, 7, 7]);
    },
    /** A block of ice that has seen more beer than the glass has. It would like to see a nose as well. */
    tumbler(ctx, x, top, state) {
        const { near, gold, what, since, beat, skin, shade, left } = state;
        const half = (dy) => 12 - (dy >> 3);
        const glass = (cx, y, level, ice, high = 32) => {
            box(ctx, '#000000', cx - 14, y - 1, 29, 1);
            walls(ctx, cx, y, high, half, [5, 6, 7]);
            fill(ctx, cx, y, [2, high - 3], half, { ...state, left: level, tones: [GOLD, LIGHT, DEEP], foam: FOAM });
            if (state.whole) return;
            box(ctx, [3, 5, 6], cx - 6, y + ice, 12, 11);
            box(ctx, [5, 7, 7], cx - 5, y + ice + 1, 10, 9);
            box(ctx, '#FFFFFF', cx - 5, y + ice + 1, 5, 2);
            for (let i = 0; i < 5; i++) box(ctx, [4, 6, 7], cx - 3 + i, y + ice + 8 - i, 2, 1);
            for (let i = 0; i < 4; i++) box(ctx, [6, 7, 7], cx - 14 + (i % 2), y + 6 + i * 6, 1, 2); // cold outside, too
        };
        if (beat !== null) { // hers and mine; mine is the one that bows
            const apart = [20, 18, 16, 15][Math.max(0, beat)] + (what === 'custom' ? -1 : 0);
            const bows = what === 'custom' ? 5 : 0;
            const mid = x - 36; // the count needs the room beside them
            glass(mid - apart, top, 1, 2);
            glass(mid + apart, top + bows, 1, 2, 32 - bows);
            fingers(ctx, state, mid + apart + 5, top + 12 + bows, 1, { many: 3 - (bows ? 1 : 0), long: 8 });
            if (beat === 3) for (let i = 0; i < 5; i++) box(ctx, i % 2 ? [7, 7, 3] : '#FFFFFF', mid - 1 + ((i * 7) % 9) - 4, top + 2 + i * 5, 2, 2);
            return;
        }
        const rim = top + 5; // the nose needs room as well
        const rests = Math.min(14, 1 + Math.round((1 - left) * 21));
        const cold = what === 'missed' && since < 0.7;
        const slides = what === 'custom' ? 0 : gold || cold ? 0.8 : near * near * 0.7;
        const falls = what === 'custom' ? Math.min(1, since / 0.2) : 1;
        const ice = Math.round(rests * (1 - slides) * falls + 1);
        glass(x, rim, left, ice, 27);
        fingers(ctx, state, x + 5, rim + 10, 1, { many: 3, long: 8 });
        const nose = top - 1; // it belongs to whoever drinks, and hangs into the glass
        box(ctx, '#000000', x - 9, nose, 18, 6);
        box(ctx, '#000000', x - 7, nose + 5, 14, 3);
        box(ctx, cold ? [4, 5, 7] : skin, x - 8, nose, 16, 5);
        box(ctx, cold ? [4, 5, 7] : skin, x - 6, nose + 5, 12, 2);
        box(ctx, cold ? [3, 4, 6] : shade, x - 8, nose + 4, 3, 1);
        box(ctx, cold ? [3, 4, 6] : shade, x + 5, nose + 4, 3, 1);
        for (const dx of [-4, 2]) box(ctx, '#000000', x + dx, nose + 5, 2, 1);
        if (gold || cold) for (const [dx, dy] of [[-15, 2], [12, 1], [-13, 8], [14, 7]]) box(ctx, Math.floor(state.time * 10 + dx) % 2 ? '#FFFFFF' : [5, 7, 7], x + dx, top + dy, 2, 2);
    },
    /** It has no feet, for a reason. Where wine comes out, air goes in, and has to be let through. */
    kantsi(ctx, x, top, state) {
        const { near, gold, what, since, time } = state;
        const off = (dy) => Math.round((dy / 31) ** 2.2 * 26) - 14;
        const half = (dy) => Math.max(1, Math.round(13 * (1 - (dy / 33) ** 1.7)));
        for (let dy = 0; dy < 32; dy++) {
            const [w, mid] = [half(dy), x + off(dy)];
            box(ctx, '#000000', mid - w - 3, top + dy, w * 2 + 7, 1);
            box(ctx, dy < 4 ? [6, 6, 7] : [5, 3, 1], mid - w - 2, top + dy, w * 2 + 5, 1);
            box(ctx, dy < 4 ? [7, 7, 7] : [7, 5, 2], mid - w - 2, top + dy, 2, 1);
            box(ctx, [2, 1, 0], mid - w, top + dy, w * 2 + 1, 1);
        }
        for (let i = 0; i < 5; i++) box(ctx, [4, 4, 5], x - 26 + i * 6, top + 1, 2, 2); // a pattern in the silver
        fill(ctx, x, top, [4, 30], half, { ...state, tones: WINE, off });
        const ball = (dy, r) => {
            const [cx, cy] = [x + off(Math.max(0, Math.min(31, dy))), top + dy];
            for (let j = -r; j <= r; j++) {
                const w = Math.round(Math.sqrt(r * r - j * j + 0.6));
                box(ctx, gold ? [7, 6, 1] : [7, 4, 5], cx - w, cy + j, w * 2 + 1, 1);
            }
            box(ctx, '#FFFFFF', cx - r + 1, cy - r + 1, 2, 1);
        };
        const surface = surfaceOf([4, 30], state.left);
        if (gold) ball(27, 3 + (Math.floor(time * 12) % 2));
        else if (state.mark !== null) ball(Math.round(surface + (27 - surface) * near), 1 + Math.round(near * 2));
        if (what === 'custom' && since < 0.4) for (let i = 0; i < 4; i++) ball(Math.round(27 - (27 - surface) * Math.min(1, since * 3.4 - i * 0.12)), 1); // up it goes
        if (what === 'missed') spill(ctx, x - 14, top + 2, since, WINE[0]);
        if (gold) for (const [dx, dy] of [[9, -6], [12, 0], [8, 5]]) box(ctx, Math.floor(time * 12) % 2 ? '#FFFFFF' : [7, 6, 1], x + off(27) + dx, top + 27 + dy, 3, 1);
        if (state.straw) for (let i = 0; i < 30; i++) { // red and white, and it gurgles
            const [sx, sy] = [x + 16 - Math.round(i * 0.8), top - 1 + i];
            if (sy > top + 27) break;
            box(ctx, '#000000', sx - 1, sy, 5, 1);
            box(ctx, sy > top + surface ? [5, 0, 2] : (i + Math.floor(time * 24)) % 7 < 3 ? WINE[1] : (i >> 1) % 2 ? [7, 2, 2] : '#FFFFFF', sx, sy, 3, 1);
        }
        fingers(ctx, state, x - 4, top + 6, 1, { many: 2, long: 7 });
    },
    /** One mouthful. What counts is what comes after it. */
    shot(ctx, x, top, state) {
        if (state.eyes) return lookEachOther(ctx, x, top, state);
        const half = (dy) => (dy < 16 ? 8 - (dy >> 2) : dy < 26 ? 1 : 7);
        box(ctx, '#000000', x - 10, top + 2, 21, 1);
        for (let dy = 0; dy < 28; dy++) {
            const w = half(dy);
            box(ctx, '#000000', x - w - 2, top + 3 + dy, w * 2 + 5, 1);
            box(ctx, [6, 7, 7], x - w - 1, top + 3 + dy, w * 2 + 3, 1);
            if (dy < 16) box(ctx, [2, 2, 3], x - w, top + 3 + dy, w * 2 + 1, 1);
        }
        fill(ctx, x, top + 3, [2, 14], half, { ...state, tones: [[7, 6, 3], [7, 7, 7], [6, 5, 1]] });
        return fingers(ctx, state, x + 2, top + 20, 1, { many: 2, long: 6 });
    },
    /** Four boards and no nail. With one hand one has the corner of it, with two the flat side. */
    masu(ctx, x, top, state) {
        const { hands, what, since, time } = state;
        if (hands === 1) return corner(ctx, x, top, state);
        box(ctx, '#000000', x - 24, top + 3, 49, 28);
        box(ctx, [7, 5, 2], x - 23, top + 4, 47, 26);
        box(ctx, [2, 1, 0], x - 19, top + 6, 39, 13);
        fill(ctx, x, top, [6, 18], () => 19, { ...state, tones: [[5, 6, 7], [7, 7, 7], [4, 5, 6]] });
        box(ctx, [7, 6, 4], x - 23, top + 4, 47, 1);
        for (const [dy, tone] of [[20, [7, 6, 4]], [21, [6, 4, 1]], [25, [6, 4, 1]], [28, [5, 3, 1]]]) box(ctx, tone, x - 23, top + dy, 47, 1);
        for (let i = 0; i < 3; i++) for (const side of [-23, 19]) box(ctx, [5, 3, 1], x + side, top + 5 + i * 8, 4, 4); // how the boards hold on to each other
        box(ctx, [7, 7, 7], x - 23, top + 4, 6, 2); // salt on the corner
        if (state.mark !== null) for (let dx = -18; dx < 18; dx += 4) box(ctx, state.gold && Math.floor(time * 12) % 2 ? '#FFFFFF' : [7, 5, 0], x + dx, top + Math.round(surfaceOf([6, 18], state.mark)), 2, 1);
        const lift = hands === 2 ? 0 : 4;
        fingers(ctx, state, x - 24 + 9, top + 12 + lift, -1, { many: 3, long: 9 });
        fingers(ctx, state, x + 15, top + 12 + lift, 1, { many: 3, long: 9 });
        if (hands === 0 && what === null && Math.floor(time * 5) % 2) for (const dx of [-37, 36]) box(ctx, [7, 6, 1], x + dx, top + 6, 2, 5);
        if (what === 'missed') spill(ctx, x, top + 6, since, [5, 7, 7]);
        return null;
    }
};

/** The box with a corner to the lips, as the book of 1954 has it: it drips, and he says nothing. */
function corner(ctx, x, top, state) {
    for (let dx = -25; dx <= 25; dx++) {
        const d = Math.abs(dx);
        const [y, h] = [top + 3 + (d >> 2), 28 - (d >> 1)];
        box(ctx, '#000000', x + dx, y - 1, 1, h + 2);
        if (d === 25) continue;
        box(ctx, dx < 0 ? [7, 5, 2] : [6, 4, 1], x + dx, y, 1, h);
        box(ctx, [7, 6, 4], x + dx, y, 1, 1);
        if (d % 8 === 0) box(ctx, [5, 3, 1], x + dx, y + 3, 1, h - 6);
    }
    box(ctx, [5, 3, 1], x, top + 3, 1, 28);
    box(ctx, '#FFFFFF', x - 2, top + 3, 5, 1); // salt
    const drop = Math.floor(state.time * 14) % 9;
    box(ctx, [5, 7, 7], x - 1, top + 4 + drop * 3, 2, 3);
    box(ctx, [5, 7, 7], x + 2, top + 9 + ((drop + 4) % 9) * 2, 1, 2);
    fingers(ctx, state, x + 10, top + 12, 1, { many: 3, long: 9 });
    return null;
}

/** Two pairs of eyes, and nothing else in the world for half a second. */
function lookEachOther(ctx, x, top, { eyes: [theirs, iris, brow], skin, shade, own, what, time, gold }) {
    const met = what === 'custom';
    const face = (cx, tone, dark, colour, hair, looks) => {
        box(ctx, '#000000', cx - 30, top + 3, 60, 26);
        box(ctx, tone, cx - 29, top + 4, 58, 24);
        box(ctx, dark, cx - 29, top + 25, 58, 3);
        const blinks = !met && Math.floor(time * 2.6 + cx) % 7 === 0;
        for (const dx of [-14, 14]) {
            box(ctx, hair, cx + dx - 8, top + (met ? 5 : 6), 16, 2);
            box(ctx, '#000000', cx + dx - 8, top + 10, 16, met ? 9 : 11);
            if (blinks) { box(ctx, tone, cx + dx - 8, top + 10, 16, 7); continue; }
            box(ctx, '#FFFFFF', cx + dx - 7, top + 11, 14, met ? 7 : 9);
            const at = cx + dx - 3 + looks[0] * 4;
            box(ctx, colour, at, top + 11 + looks[1], 6, 6);
            box(ctx, '#000000', at + 2, top + 13 + looks[1], 2, 3);
            box(ctx, '#FFFFFF', at + 1, top + 12 + looks[1], 1, 1);
        }
        if (met) for (const dx of [-24, 24]) box(ctx, [7, 3, 2], cx + dx - 3, top + 21, 6, 3);
    };
    const down = !met && gold ? [0, 3] : [1, met ? 0 : 2];
    face(x - 42, skin, shade, [2, 3, 6], own, down); // still on the glass
    face(x + 42, theirs, [6, 4, 2], iris, brow, [-1, met ? 0 : 1]);
    if (!met) return;
    for (let i = 0; i < 5; i++) box(ctx, (Math.floor(time * 14) + i) % 2 ? '#FFFFFF' : [7, 6, 1], x - 10 + i * 5, top + 14 + ((i % 2) * 2 - 1), 2, 2);
}

export const drawBigVessel = (ctx, name, x, top, state) => DRAWS[name](ctx, x, top, state);

/** The four beats, as big as they are loud; the last one is gold. */
export function drawCount(ctx, x, y, beat, words) {
    if (beat < 0) return;
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = beat === 3 ? rgb([7, 6, 1]) : '#FFFFFF';
    drawText(ctx, words[beat], x, y, 50);
    ctx.textAlign = 'left';
}
