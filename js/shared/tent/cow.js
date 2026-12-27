/**
 * The cow. She has paid like everybody else. At the opening ceremony only her head is to be seen
 * (ui/opening/oddities.js), behind the tent the rest of her, and in training she is the jury, all of
 * her: she chews while she thinks about it, and if she thinks nothing of it she turns round.
 */
import { litPainted } from '../../render/light.js';
import { box } from '../../render/woodwork.js';

const HIDE = {
    b: [4, 2, 1], B: [3, 1, 0], w: [6, 6, 5], W: [5, 5, 4], p: [7, 4, 4], P: [6, 3, 3], h: [2, 1, 1],
    m: [7, 5, 4], M: [6, 4, 3], n: [2, 0, 0], c: [7, 7, 5], C: [5, 5, 3]
};
const inside = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;

/** Everything of her in the right colour, and a black rim round it. */
const cut = (w, h, toneAt) => litPainted(w + 2, h + 2, (ctx) => {
    const cells = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const tone = toneAt(x, y); if (tone) cells.push([x + 1, y + 1, HIDE[tone]]); }
    cells.forEach(([x, y]) => { box(ctx, '#000000', x - 1, y, 3, 1); box(ctx, '#000000', x, y - 1, 1, 3); });
    cells.forEach(([x, y, colour]) => box(ctx, colour, x, y, 1, 1));
});

// --- From behind ---------------------------------------------------------------------------------

export const BEHIND = { w: 40, h: 58 };

/** Which colour of her is at (x, y), 0 to 39 and 0 to 57; null: none. Legs, udder, and a good deal of beef. */
function behindAt(x, y) {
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
    if (inside(x, y, 8, 11, 6, 5.5) || inside(x, y, 33, 20, 5, 7) || inside(x, y, 30, 2, 6, 4) || inside(x, y, 11, 30, 4, 4)) return side > 15.4 ? 'W' : 'w';
    if (side > 15.4 || (y > 6 && side < 0.8 && y < 28)) return 'B';
    return 'b';
}
const behind = cut(BEHIND.w, BEHIND.h, behindAt);

/** (x, y) is her top left corner. `wags`: something has pleased her. */
export function drawCowBehind(ctx, x, y, time, wags = false) {
    ctx.drawImage(behind(), x - 1, y - 1);
    const swing = Math.round(Math.sin(Math.floor(time * 8) / 8 * (wags ? 9 : 2.4)) * (wags ? 12 : 6));
    const tail = (i) => x + 19 + Math.round(swing * (i / 28) ** 2);
    for (const [grow, colour] of [[1, '#000000'], [0, HIDE.B]]) for (let i = 0; i < 29; i++) box(ctx, colour, tail(i) - grow, y + 4 + i - grow, 2 + grow * 2, 1 + grow * 2);
    box(ctx, '#000000', tail(28) - 3, y + 32, 7, 11);
    box(ctx, HIDE.w, tail(28) - 2, y + 33, 5, 9);
    box(ctx, HIDE.W, tail(28) + 1, y + 35, 2, 7);
}

// --- From the front ----------------------------------------------------------------------------------

export const FRONT = { w: 56, h: 66 };
const MIDDLE = 27.5;

/** Chest and forelegs; the head comes on top of it, because it moves. */
const chest = cut(FRONT.w, FRONT.h, (x, y) => {
    const side = Math.abs(x - MIDDLE);
    if (y >= 46 && side > 4 && side < 13) return y > 61 ? (Math.abs(side - 8.5) < 0.6 ? null : 'h') : y > 54 ? (side > 11 ? 'W' : 'w') : side > 11 ? 'B' : 'b';
    if (!inside(x, y, MIDDLE, 34, 19, 18)) return null;
    if (side < 4.5 + (y - 34) * 0.12 && y > 30) return side > 3.6 ? 'W' : 'w';
    if (inside(x, y, 11, 30, 5, 6) || inside(x, y, 46, 39, 5, 7)) return 'w';
    return side > 16 || y > 48 ? 'B' : 'b';
});

const HEAD = { w: 52, h: 40 };
const head = cut(HEAD.w, HEAD.h, (x, y) => {
    const side = Math.abs(x - 25.5);
    if (inside(x, y, 25.5, 31, 10.5, 7.5)) return inside(x, y, 25.5, 30, 9, 6) ? 'm' : 'M';
    if (y > 9 && y < 31 && side < 9.4 - Math.max(0, y - 18) * 0.12) return side < 2.6 + (y > 22 ? 1 : 0) ? 'w' : side > 7.6 ? 'B' : 'b';
    if (y > 7 && y < 11 && side < 7) return 'b';
    const horn = 9 + (10 - y) * 0.35 + (y < 5 ? (5 - y) * -0.5 : 0);
    if (y >= 1 && y < 11 && Math.abs(side - horn) < 1.9 - (10 - y) * 0.1) return y < 4 ? 'C' : 'c';
    if (inside(x, y, x < 25.5 ? 9 : 42, 15 + (side - 16) * 0.18, 8, 3.8)) return inside(x, y, x < 25.5 ? 9 : 42, 15.5 + (side - 16) * 0.18, 5.4, 1.9) ? 'p' : 'B';
    return null;
});

const flip = (time, pace) => Math.floor(time * pace) % 2;

/** Meadow flowers round the horns: for whoever deserves them. */
function wreath(ctx, x, y) {
    for (let i = 0; i < 9; i++) {
        const [fx, fy] = [x + 15 + i * 2.6, y + 9 - Math.round(Math.sin((i / 8) * Math.PI) * 3)];
        box(ctx, '#000000', Math.round(fx) - 1, fy - 1, 5, 5);
        box(ctx, [[7, 1, 1], [7, 7, 7], [7, 6, 1]][i % 3], Math.round(fx), fy, 3, 3);
        box(ctx, i % 3 === 2 ? [6, 3, 0] : [7, 6, 1], Math.round(fx) + 1, fy + 1, 1, 1);
    }
}

/**
 * (x, feet) are her left side and the floor. `mood`: 'chews', 'moos' (a wide open mouth) or
 * 'proud', with flowers; the bell rings along with `swing`, -1 to 1.
 */
export function drawCowFront(ctx, x, feet, time, { mood = 'chews', flowers = false, swing = 0 } = {}) {
    const y = feet - FRONT.h;
    ctx.drawImage(chest(), x - 1, y - 1);
    const moos = mood === 'moos';
    const nod = moos ? -2 : flip(time, 0.8);
    const [hx, hy] = [x + 2, y - 2 + nod];
    // the bell hangs from her neck, below the chin
    const bell = x + 23 + Math.round(swing * 3);
    box(ctx, '#000000', x + 13, y + 40, 30, 5);
    box(ctx, [6, 0, 1], x + 14, y + 41, 28, 3);
    box(ctx, '#000000', bell - 1, y + 43, 12, 11);
    box(ctx, [7, 5, 0], bell, y + 44, 10, 9);
    box(ctx, [7, 7, 3], bell + 1, y + 44, 2, 8);
    box(ctx, [5, 3, 0], bell, y + 51, 10, 1);
    box(ctx, '#000000', bell + 3 + Math.round(swing * 2), y + 53, 4, 3);

    ctx.drawImage(head(), hx - 1, hy - 1);
    if (time % 5.3 < 0.4 && flip(time, 14)) { // an ear that shoos a fly away
        box(ctx, HIDE.B, hx + 1, hy + 10, 7, 3);
        box(ctx, '#000000', hx + 1, hy + 9, 7, 1);
    }
    const shut = time % 3.7 < 0.14 || mood === 'proud';
    for (const dx of [18, 30]) { // eyes with lashes, she is a lady
        box(ctx, '#000000', hx + dx, hy + 17, 4, shut ? 1 : 4);
        if (shut) continue;
        box(ctx, '#FFFFFF', hx + dx + 1, hy + 18, 1, 1);
        box(ctx, '#000000', hx + dx + (dx < 25 ? -1 : 4), hy + 16, 1, 1);
    }
    for (const dx of [20, 29]) box(ctx, HIDE.n, hx + dx, hy + 28, 3, 2);
    if (moos) {
        box(ctx, '#000000', hx + 18, hy + 33, 16, 8);
        box(ctx, [5, 0, 1], hx + 19, hy + 34, 14, 6);
        box(ctx, [7, 3, 3], hx + 22, hy + 37, 8, 3);
        box(ctx, '#FFFFFF', hx + 22, hy + 34, 8, 1);
    } else {
        const jaw = flip(time, 1.7);
        box(ctx, '#000000', hx + 19 + jaw * 2, hy + 35, 12, 1);
        box(ctx, HIDE.M, hx + 18 + jaw * 2, hy + 36, 14, 2);
        if (mood === 'chews') { // a stalk of something
            box(ctx, [2, 5, 1], hx + 31 + jaw * 2, hy + 33 - jaw, 9, 1);
            box(ctx, [7, 6, 1], hx + 39 + jaw * 2, hy + 31 - jaw, 3, 3);
        }
    }
    if (flowers) wreath(ctx, hx, hy);
}

// --- From the side, and in a hurry ------------------------------------------------------------------------

/** `back`: [px from her left edge, px above the ground] where somebody can sit; she looks to the right. */
export const SIDE = { w: 96, h: 70, back: [36, 44] };

const sideBody = cut(SIDE.w, SIDE.h, (x, y) => {
    if (inside(x, y, 83, 27.5, 8, 5.4)) return inside(x, y, 83, 27, 6.8, 4.2) ? 'm' : 'M';
    if (inside(x, y, 61, 15.5, 7, 2.6)) return inside(x, y, 60.5, 16, 4.4, 1.3) ? 'p' : 'B';     // an ear, and it flies behind
    if (inside(x, y, 73, 20, 9, 9)) return x > 74 && y < 24 && y > 14 ? 'w' : 'b';                 // the face
    const horn = 71 + (13 - y) * 0.3 - (y < 6 ? (6 - y) * 0.9 : 0);
    if (y >= 2 && y < 13 && Math.abs(x - horn) < 2 - (12 - y) * 0.09) return y < 5 ? 'C' : 'c';
    if (inside(x, y, 24, 49, 7, 5.4) || (y > 52 && y < 57 && (x === 21 || x === 22 || x === 26 || x === 27))) return y > 51 ? 'P' : 'p';
    const neck = x > 48 && x < 72 && y > 24 - (x - 48) * 0.55 && y < 46 - (x - 48) * 0.85;
    const barrel = inside(x, y, 36, 36, 27, 13) || (x > 14 && x < 56 && y > 25 && y < 45);
    if (!neck && !barrel) return null;
    if (inside(x, y, 44, 31, 8, 7) || inside(x, y, 18, 30, 7, 6) || inside(x, y, 30, 45, 6, 4) || inside(x, y, 62, 27, 3.5, 6)) return y > 44 ? 'W' : 'w';
    return y > 44 || x < 12 ? 'B' : 'b';
});

/** Four moments of a gallop: how high she is, and [hip, knee, foot] of each leg: far hind, far fore, near hind, near fore. */
const GALLOP = [
    { up: 0, legs: [[16, 44, 21, 54, 29, 66], [52, 44, 49, 54, 42, 65], [22, 44, 27, 55, 36, 67], [58, 44, 56, 55, 49, 67]] },
    { up: 4, legs: [[16, 44, 10, 53, 1, 59], [52, 44, 60, 52, 70, 57], [22, 44, 15, 54, 6, 62], [58, 44, 67, 51, 78, 55]] },
    { up: 2, legs: [[16, 44, 13, 55, 7, 63], [52, 44, 57, 55, 66, 66], [22, 44, 18, 55, 13, 65], [58, 44, 63, 54, 74, 64]] },
    { up: 0, legs: [[16, 44, 17, 55, 17, 67], [52, 44, 54, 55, 55, 67], [22, 44, 24, 55, 24, 67], [58, 44, 60, 55, 61, 67]] }
];
function leg(ctx, x, y, [hx, hy, kx, ky, fx, fy], near) {
    for (const [grow, thigh, shin] of [[1, '#000000', '#000000'], [0, near ? HIDE.b : HIDE.B, near ? HIDE.w : HIDE.W]]) {
        const bone = (ax, ay, bx, by, wide, colour) => {
            const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
            for (let i = 0; i <= n; i++) box(ctx, colour, x + Math.round(ax + ((bx - ax) * i) / n) - (wide >> 1) - grow, y + Math.round(ay + ((by - ay) * i) / n) - grow, wide + grow * 2, 2 + grow * 2);
        };
        bone(hx, hy, kx, ky, 7, thigh);
        bone(kx, ky, fx, fy - 3, 4, shin);
        box(ctx, grow ? '#000000' : HIDE.h, x + fx - 2 - grow, y + fy - 3 - grow, 6 + grow * 2, 4 + grow * 2);
    }
}

/** (x, feet): her left edge and the ground. `step` 0..3 of a gallop, 3 is standing; `swing` -1..1 for the bell. */
export function drawCowSide(ctx, x, feet, time, { step = 3, flowers = false, swing = 0, happy = false } = {}) {
    const { up, legs } = GALLOP[step];
    const y = feet - SIDE.h + 2 - up;
    const fast = step !== 3 || happy;
    const wave = Math.sin(Math.floor(time * 12) / 12 * 9);
    for (const [grow, colour] of [[1, '#000000'], [0, HIDE.B]]) for (let i = 0; i < 20; i++) box(ctx, colour, x + 10 - Math.round(i * (fast ? 0.85 : 0.2)) - grow, y + 27 + Math.round(fast ? -i * 0.45 + wave * (i / 20) * 4 : i) - grow, 2 + grow * 2, 2 + grow * 2);
    const [tx, ty] = fast ? [x - 10, y + 15 + Math.round(wave * 4)] : [x + 4, y + 46];
    box(ctx, '#000000', tx - 1, ty - 1, 7, 7); box(ctx, HIDE.w, tx, ty, 5, 5);
    legs.slice(0, 2).forEach((one) => leg(ctx, x, y, one, false));
    legs.slice(2).forEach((one) => leg(ctx, x, y, one, true));
    ctx.drawImage(sideBody(), x - 1, y - 1);
    // the strap and the bell; she rings it herself
    for (let i = 0; i < 17; i++) { box(ctx, '#000000', x + 57 + Math.round(i * 0.7) - 1, y + 21 + i - 1, 5, 3); }
    for (let i = 0; i < 17; i++) box(ctx, [6, 0, 1], x + 57 + Math.round(i * 0.7), y + 21 + i, 3, 1);
    const bell = x + 65 + Math.round(swing * 4);
    box(ctx, '#000000', bell - 1, y + 37, 12, 11); box(ctx, [7, 5, 0], bell, y + 38, 10, 9); box(ctx, [7, 7, 3], bell + 1, y + 38, 2, 8); box(ctx, '#000000', bell + 3 + Math.round(swing * 2), y + 47, 4, 3);
    // an eye with lashes, shut if she is happy
    if (happy) { box(ctx, '#000000', x + 74, y + 19, 5, 1); box(ctx, '#000000', x + 73, y + 18, 1, 1); box(ctx, '#000000', x + 79, y + 18, 1, 1); }
    else { box(ctx, '#000000', x + 75, y + 17, 4, 4); box(ctx, '#FFFFFF', x + 77, y + 18, 1, 1); box(ctx, '#000000', x + 74, y + 16, 1, 1); }
    box(ctx, HIDE.n, x + 87, y + 25, 2, 2); box(ctx, '#000000', x + 81, y + 31, 8, 1);
    if (flowers) for (let i = 0; i < 6; i++) { const [fx, fy] = [x + 63 + i * 2.4, y + 13 - Math.round(Math.sin((i / 5) * Math.PI) * 3)]; box(ctx, '#000000', Math.round(fx) - 1, fy - 1, 5, 5); box(ctx, [[7, 1, 1], [7, 7, 7], [7, 6, 1]][i % 3], Math.round(fx), fy, 3, 3); }
}

/** What she thinks of it. `age` in seconds since it fell. */
export function drawCowpat(ctx, x, floor, age) {
    if (age < 0) return;
    const wide = age < 0.08 ? 5 : 9;
    const y = floor - Math.max(0, Math.round((1 - age / 0.12) * 26));
    if (age < 0.12) { box(ctx, '#000000', x - 3, y - 6, 7, 7); box(ctx, [3, 2, 0], x - 2, y - 5, 5, 5); return; }
    [[wide, 3], [wide - 2, 5], [wide - 5, 7]].forEach(([half, up]) => { box(ctx, '#000000', x - half - 1, floor - up - 1, half * 2 + 2, 4); });
    [[wide, 3], [wide - 2, 5], [wide - 5, 7]].forEach(([half, up]) => { box(ctx, [3, 2, 0], x - half, floor - up, half * 2, 3); box(ctx, [4, 3, 1], x - half + 1, floor - up, half, 1); });
    for (const n of [0, 1]) { // it steams in the morning air
        const p = (age * 0.6 + n * 0.5) % 1;
        for (let i = 0; i < 5; i++) if (p < 0.8) box(ctx, [6, 6, 6], x - 3 + n * 6 + (((i + Math.floor(age * 5)) >> 1) % 2), floor - 10 - Math.round(p * 12) - i, 1, 1);
    }
}
