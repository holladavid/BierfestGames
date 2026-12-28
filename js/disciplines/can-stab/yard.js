import { drawText } from '../../render/PixelFont.js';
import { inLight, litPainted } from '../../render/light.js';
import { painted, paintedWide } from '../../render/painted.js';
import { view } from '../../render/view.js';
import { halo, raster } from '../../render/raster.js';
import { box, grain, grainAt } from '../../render/woodwork.js';
import { GRASS, mod, paintCanvas, paintHills, paintMeadow, paintSky } from '../../shared/tent/outside.js';

// Behind the tent, where the country youth have parked their trailer: cans are forbidden inside. The light
// comes from inside the canvas, from a string of bulbs and from the one good lamp of a green tractor, which
// has been on for hours. In the morning (training) everything is still there, the light included.

export const FLOOR = 160;               // the boards of the trailer, where the two of them stand
export const SPOTS = [104, 216];        // and where
export const DOOR = { x: 160, top: 61, half: 23, ground: 158 };  // the way out of the tent
const TENT = { left: 62, right: 388 };
const TRAILER = { left: 40, right: 280, back: 150, board: 162, h: 11 };
const POLES = [68, 252];
const TRACTOR = { x: -7, w: 60, h: 92, ground: 156 };
const LAMP = { x: 45, y: 44, r: 6 };    // from the top left of the tractor: the good one

const flip = (time, pace) => Math.floor(time * pace) % 2;

// --- What never moves -------------------------------------------------------------------------

/** Where the farm keeps the corn, and every echo: a burp comes back from there. */
function paintSilo(ctx, x, day) {
    const [wall, lit, dark] = day ? [[5, 5, 5], [6, 6, 6], [4, 4, 4]] : [[2, 2, 3], [3, 3, 4], [1, 1, 2]];
    for (let dy = 0; dy < 12; dy++) {
        const half = Math.round(Math.sqrt(144 - (12 - dy) ** 2));
        box(ctx, '#000000', x - half - 1, 72 + dy, half * 2 + 3, 1);
        box(ctx, dark, x - half, 72 + dy, half * 2 + 1, 1);
        box(ctx, lit, x - half + 2, 72 + dy, 3, 1);
    }
    box(ctx, '#000000', x - 13, 84, 27, GRASS - 84);
    box(ctx, wall, x - 12, 84, 25, GRASS - 84);
    box(ctx, lit, x - 10, 84, 4, GRASS - 84);
    box(ctx, dark, x + 7, 84, 6, GRASS - 84);
    for (let y = 92; y < GRASS; y += 9) box(ctx, dark, x - 12, y, 25, 1);
    for (let y = 86; y < GRASS; y += 4) box(ctx, day ? [2, 2, 2] : [0, 0, 1], x + 1, y, 4, 1); // a ladder
}

/** The village church: a quarter to something. It has been that for years. */
function paintChurch(ctx, x, day) {
    const [wall, roof] = day ? [[7, 7, 6], [5, 1, 0]] : [[2, 2, 4], [1, 0, 1]];
    for (let i = 0; i < 22; i++) box(ctx, roof, x - Math.round(i / 4), 78 + i, Math.round(i / 4) * 2 + 1, 1);
    box(ctx, wall, x - 5, 100, 11, 34);
    box(ctx, roof, x + 6, 112 - 2, 18, 4);
    box(ctx, wall, x + 6, 114, 18, 20);
    box(ctx, day ? [2, 2, 3] : [7, 6, 2], x - 2, 104, 5, 5);
    box(ctx, '#000000', x, 104, 1, 3);
    box(ctx, '#000000', x - 2, 106, 3, 1);
    if (!day) for (const dx of [10, 17]) box(ctx, [7, 5, 1], x + dx, 119, 2, 5);
}

const backdrop = (day) => paintedWide(200, (ctx, from, to) => {
    paintSky(ctx, from, to, { day, moon: { x: 49, y: 49 } });
    paintHills(ctx, from, TENT.left + 1, day);
    if (to > TENT.right) paintHills(ctx, TENT.right, to, day);
    paintChurch(ctx, -104, day);
    paintSilo(ctx, -34, day);
    const [left, right] = [TENT.left, Math.min(to, TENT.right)];
    paintCanvas(ctx, left, right, [TENT.left, TENT.right], day);
    for (let y = 52; y < GRASS + 2; y++) box(ctx, '#000000', TENT.left - 1, y, 1, 1);
    paintMeadow(ctx, from, to, day);
    if (!day) for (let x = left; x < right; x++) box(ctx, [2, 3, 0], x, GRASS + mod(x, 2), 1, 1); // light under the edge
    paintDoor(ctx, day);
});

/** The way out while it is closed: two wings of canvas, laced up by somebody who had three hands. */
function paintDoor(ctx, day) {
    const { x, top, half } = DOOR;
    for (let y = top; y < GRASS + 2; y++) {
        const wide = Math.round(half * Math.min(1, ((y - top) / 34) ** 0.6));
        for (const side of [-1, 1]) box(ctx, day ? [4, 4, 4] : [2, 1, 1], x + side * wide - (side > 0 ? 1 : 0), y, 1, 1);
        box(ctx, day ? [3, 3, 4] : [1, 1, 1], x, y, 1, 1);
    }
    for (let y = top + 8; y < GRASS - 6; y += 9) {
        for (const [dx, dy] of [[-3, 0], [-2, 1], [-1, 2], [1, 2], [2, 1], [3, 0]]) box(ctx, day ? [5, 3, 1] : [7, 6, 3], x + dx, y + dy, 1, 1);
    }
}

const nightBack = backdrop(false);
const dayBack = backdrop(true);

/** A guy rope at the corner of the tent; whoever comes in late finds it. */
function drawRope(ctx) {
    for (let i = 0; i <= 96; i++) {
        const [x, y] = [Math.round(TENT.left + 2 - i * 0.12), 56 + i];
        box(ctx, i % 4 < 2 ? [6, 5, 3] : [4, 3, 1], x, y, 1, 1);
    }
}

/** In the grass somebody is looking for somebody. When the innkeeper looks out they have never had a light, either. */
export function drawFireflies(ctx, time, hides = false) {
    if (hides) return;
    for (let i = 0; i < 46; i++) {
        const place = -150 + i * 14 + (i * 7) % 11;
        const x = Math.round(place + Math.sin(time * 0.7 + i * 1.9) * 8);
        if (x < view.left || x > view.right || (x > TRAILER.left - 6 && x < TRAILER.right + 4)) continue;
        const y = Math.round(124 + (i * 17) % 53 + Math.sin(time * 1.1 + i * 2.7) * 5);
        const glow = (time * (0.32 + (i % 4) * 0.05) + i * 0.37) % 1;
        if (glow > 0.5) continue;
        const bright = glow > 0.08 && glow < 0.4;
        if (bright) for (const [dx, dy] of [[-1, 0], [2, 0], [0, -1], [1, 2]]) box(ctx, [3, 5, 1], x + dx, y + dy, 1, 1);
        box(ctx, bright ? [7, 7, 3] : [4, 6, 1], x, y, bright ? 2 : 1, bright ? 2 : 1);
    }
}

/** For somebody whose gullet stands wide open. `age`: s; nobody has time for a wish. */
export function drawShootingStar(ctx, age) {
    const t = age / 0.8;
    if (t < 0 || t >= 1) return;
    const [x, y] = [view.left + 4 + t * 92, 26 + t * 34];
    for (let i = 9; i >= 0; i--) {
        const s = t - i * 0.028;
        if (s < 0) continue;
        box(ctx, i > 6 ? [2, 2, 5] : i > 3 ? [4, 5, 7] : '#FFFFFF', Math.round(x - i * 2.6), Math.round(y - i * 0.95), i ? 2 : 3, i ? 1 : 2);
    }
}

// --- The tractor ----------------------------------------------------------------------------------

/** Seen from the front it has a face: one good eye, and one with a plaster on it. */
const tractor = litPainted(TRACTOR.w + 2, TRACTOR.h + 2, (ctx) => {
    const [green, light, dark] = [[1, 4, 1], [2, 6, 2], [0, 2, 0]];
    const wheel = (x, w, top, h, rim) => {
        for (let dy = 0; dy < h; dy++) {
            const round = dy < 3 ? 3 - dy : dy > h - 4 ? dy - h + 4 : 0;
            box(ctx, '#000000', x + round, top + dy, w - round * 2, 1);
            if (round) continue;
            box(ctx, [2, 2, 2], x + 1, top + dy, w - 2, 1);
            if (dy % 5 < 2) box(ctx, [1, 1, 1], x + 1 + (dy % 5), top + dy, w - 3, 1); // lugs, and what is between them
            if (dy % 9 === 4) box(ctx, [4, 2, 0], x + 2 + (dy % 3), top + dy, 2, 1);
        }
        box(ctx, [6, 1, 0], rim, top + (h >> 1) - 3, 2, 7);
    };
    wheel(1, 13, 33, 60, 12);
    wheel(48, 13, 33, 60, 48);
    for (const x of [0, 46]) { // the mudguards
        box(ctx, '#000000', x, 29, 16, 8);
        box(ctx, green, x + 1, 30, 14, 6);
        box(ctx, light, x + 1, 30, 14, 1);
    }
    wheel(13, 9, 62, 31, 20);
    wheel(40, 9, 62, 31, 40);
    box(ctx, '#000000', 14, 74, 34, 6); // the front axle
    box(ctx, dark, 15, 75, 32, 4);
    // the bonnet: a round nose with a grille
    const nose = (dy) => Math.min(12, Math.round(4 + Math.sqrt(dy * 7)));
    for (let dy = 0; dy < 50; dy++) box(ctx, '#000000', 30 - nose(dy), 27 + dy, nose(dy) * 2 + 2, 2);
    for (let dy = 1; dy < 50; dy++) {
        const half = nose(dy);
        box(ctx, green, 31 - half, 27 + dy, half * 2, 1);
        box(ctx, light, 31 - half, 27 + dy, 2, 1);
        box(ctx, dark, 28 + half, 27 + dy, 3, 1);
    }
    box(ctx, '#000000', 22, 42, 18, 30);
    for (let y = 44; y < 71; y += 3) box(ctx, [5, 5, 5], 23, y, 16, 1);
    box(ctx, green, 30, 42, 2, 30);
    box(ctx, light, 30, 42, 1, 30);
    box(ctx, '#000000', 24, 31, 14, 8); // whose it is
    box(ctx, [7, 6, 1], 25, 32, 12, 6);
    for (const [dx, dy, w] of [[1, 1, 2], [4, 1, 2], [1, 2, 5], [2, 3, 3], [3, 4, 1]]) box(ctx, [6, 0, 1], 27 + dx, 32 + dy, w, 1);
    box(ctx, '#000000', 17, 79, 28, 9); // the number plate
    box(ctx, [7, 7, 6], 18, 80, 26, 7);
    ctx.font = '6px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000000';
    drawText(ctx, 'MUH 1', 31, 86, 24);
    ctx.textAlign = 'left';
    box(ctx, '#000000', 36, 6, 5, 24); // the exhaust
    box(ctx, [4, 4, 4], 37, 7, 3, 23);
    box(ctx, [6, 6, 6], 37, 7, 1, 23);
    box(ctx, '#000000', 14, 45, 7, 3); // what the lamps sit on
    box(ctx, '#000000', 41, 45, 7, 3);
    disc(ctx, '#000000', LAMP.x, LAMP.y, 7);
    disc(ctx, '#000000', 60 - LAMP.x + 1, LAMP.y, 7);
    disc(ctx, [5, 5, 5], LAMP.x, LAMP.y, 6);
    disc(ctx, [5, 5, 5], 61 - LAMP.x, LAMP.y, 6);
    disc(ctx, [2, 2, 3], 61 - LAMP.x, LAMP.y, 5);
    for (let i = -4; i <= 4; i++) for (const [a, b] of [[i, i], [i, -i]]) box(ctx, [7, 5, 3], 60 - LAMP.x + a, LAMP.y - 1 + b, 3, 2); // a plaster, two of them
});

function disc(ctx, colour, x, y, r) {
    for (let dy = -r; dy <= r; dy++) {
        const half = Math.floor(Math.sqrt((r + 0.4) ** 2 - dy * dy));
        box(ctx, colour, x - half, y + dy, half * 2 + 1, 1);
    }
}

/** Where the good lamp is on the screen, and where somebody sits behind the wheel. */
export const lampAt = (hop = 0) => ({ x: TRACTOR.x + LAMP.x, y: TRACTOR.ground - TRACTOR.h + LAMP.y - hop });
export const WHEEL = { x: TRACTOR.x + 27, y: TRACTOR.ground - TRACTOR.h + 27 };

/**
 * `hoots`: s since the horn, or null: then the whole thing hops. `lamp` 0..1: what is left in the battery.
 */
export function drawTractor(ctx, { time, hoots = null, lamp = 1 }) {
    const hop = hoots !== null && hoots < 0.5 ? flip(hoots, 14) * 2 + 1 : flip(time, 9) * 0; // the engine has been off since Thursday
    const top = TRACTOR.ground - TRACTOR.h - hop;
    ctx.drawImage(tractor(), TRACTOR.x - 1, top - 1);
    const at = lampAt(hop);
    const glows = lamp > 0;
    if (glows) {
        disc(ctx, lamp > 0.5 ? [7, 7, 4] : [6, 4, 1], at.x, at.y, 5);
        disc(ctx, lamp > 0.5 ? [7, 7, 7] : [7, 5, 2], at.x, at.y, 3);
    } else {
        disc(ctx, [2, 2, 3], at.x, at.y, 5); // an eye that has fallen shut
        box(ctx, '#000000', at.x - 5, at.y, 11, 1);
        for (const dx of [-3, 0, 3]) box(ctx, '#000000', at.x + dx, at.y + 1, 1, 2);
    }
    if (hoots !== null && hoots < 0.7) { // smoke from the pipe, and what everybody hears
        for (let i = 0; i < 3; i++) {
            const age = hoots - i * 0.12;
            if (age < 0) continue;
            const r = 2 + Math.round(age * 8);
            disc(ctx, '#000000', TRACTOR.x + 38 + Math.round(age * 9), top + 2 - Math.round(age * 30), r + 1);
            disc(ctx, [5, 5, 5], TRACTOR.x + 38 + Math.round(age * 9), top + 2 - Math.round(age * 30), r);
        }
    }
}

/** What the lamp does to the night around it, and to the grass in front: dots, fewer and fewer of them. Painted once for each of three strengths. */
const REACH = 18;
const glows = [
    { rings: [[13, [3, 2, 1], 4], [8, [4, 3, 1], 4]], ray: 7 },
    { rings: [[15, [3, 3, 1], 4], [10, [5, 4, 1], 4], [7, [6, 5, 2], 2]], ray: 10 },
    { rings: [[17, [4, 3, 1], 4], [12, [6, 5, 2], 4], [8, [7, 6, 3], 2]], ray: 14 }
].map(({ rings, ray }) => painted(REACH * 2 + 1, REACH * 2 + 1, (ctx) => {
    halo(ctx, REACH, REACH, rings);
    for (let d = 5; d <= ray; d += d < 9 ? 1 : 2) for (const [dx, dy] of [[d, 0], [-d, 0], [0, d], [0, -d]]) box(ctx, [7, 7, 4], REACH + dx, REACH + dy, 1, 1); // a star of four rays
}));
const pools = [4, 2].map((every) => painted(82, 26, (ctx) => { // on the meadow
    for (let y = 0; y < 26; y++) {
        const half = Math.round(40 * Math.sqrt(1 - ((y - 17) / 18) ** 2));
        raster(ctx, [3, 4, 1], 41 - half, y, half * 2, 1, 4);
        if (half > 14) raster(ctx, [4, 5, 1], 41 - half + 12, y, half * 2 - 24, 1, every);
    }
}));

export function drawGlow(ctx, { lamp = 1, day = false }) {
    if (lamp <= 0) return;
    const at = lampAt();
    const strong = day || lamp < 0.3 ? 0 : lamp < 0.65 ? 1 : 2;
    ctx.drawImage(glows[strong](), at.x - REACH, at.y - REACH);
    if (!day) ctx.drawImage(pools[strong > 1 ? 1 : 0](), at.x - 45, 174);
}

// --- The trailer --------------------------------------------------------------------------------------

export const BOARD = { x: 78, y: TRAILER.board, w: 164, h: TRAILER.h };

const trailer = litPainted(TRAILER.right - TRAILER.left + 4, 42, (ctx) => {
    const [w, bed, front] = [TRAILER.right - TRAILER.left, TRAILER.board - TRAILER.back, TRAILER.h];
    for (const x of [22, w - 22]) { // wheels, with some of the way on them
        disc(ctx, '#000000', x + 2, bed + front + 6, 11);
        disc(ctx, [2, 2, 2], x + 2, bed + front + 6, 10);
        disc(ctx, [6, 1, 0], x + 2, bed + front + 6, 5);
        disc(ctx, [7, 5, 1], x + 2, bed + front + 6, 1);
    }
    for (let y = 0; y < bed; y++) { // the boards, seen from slightly above
        const inset = Math.round((bed - y) * 0.35);
        box(ctx, '#000000', 1 + inset, y, w + 2 - inset * 2, 1);
        box(ctx, y % 4 === 3 ? [3, 1, 0] : [5, 3, 1], 2 + inset, y, w - inset * 2, 1);
    }
    grain(ctx, 8, 1, w - 14, bed - 2, [[6, 4, 2], [4, 2, 0]], 2);
    for (let i = 0; i < 46; i++) box(ctx, i % 3 ? [7, 6, 2] : [6, 5, 1], 10 + Math.floor(grainAt(i, 4) * (w - 20)), 1 + Math.floor(grainAt(i, 8) * (bed - 2)), 2 + (i % 2), 1); // straw
    box(ctx, '#000000', 0, bed - 1, w + 4, front + 2);
    box(ctx, [0, 3, 1], 1, bed, w + 2, front);
    box(ctx, [1, 5, 2], 1, bed, w + 2, 1);
    box(ctx, [0, 2, 0], 1, bed + front - 1, w + 2, 1);
    for (const x of [4, 36, w - 35, w - 3]) { // fittings
        box(ctx, '#000000', x, bed, 3, front);
        box(ctx, [4, 4, 4], x + 1, bed + 1, 1, front - 2);
    }
    const { x, w: wide } = BOARD; // a blackboard is let into the side
    box(ctx, '#000000', x - TRAILER.left + 1, bed, wide + 2, front);
    box(ctx, [1, 1, 1], x - TRAILER.left + 2, bed + 1, wide, front - 2);
});

export function drawTrailer(ctx) {
    ctx.drawImage(trailer(), TRAILER.left - 2, TRAILER.back);
}

/** A birch that nobody has asked, tied to a pole; and a string of bulbs from there to the tent. */
const birch = litPainted(34, 62, (ctx) => {
    for (let i = 0; i < 64; i++) {
        const [a, r] = [grainAt(i, 5) * Math.PI * 2, Math.sqrt(grainAt(i, 6))];
        const [x, y] = [Math.round(17 + Math.cos(a) * r * 13 * (0.5 + 0.5 * r)), Math.round(24 + Math.sin(a) * r * 22)];
        box(ctx, '#000000', x - 2, y - 1, 5, 4);
    }
    for (let i = 0; i < 64; i++) {
        const [a, r] = [grainAt(i, 5) * Math.PI * 2, Math.sqrt(grainAt(i, 6))];
        const [x, y] = [Math.round(17 + Math.cos(a) * r * 13 * (0.5 + 0.5 * r)), Math.round(24 + Math.sin(a) * r * 22)];
        box(ctx, [[1, 4, 1], [2, 6, 1], [1, 5, 0]][i % 3], x - 1, y, 3, 2);
    }
});

const pole = litPainted(5, 112, (ctx) => {
    box(ctx, '#000000', 0, 0, 5, 112);
    box(ctx, [7, 7, 7], 1, 1, 3, 110); // it is a birch as well
    box(ctx, [5, 5, 5], 3, 1, 1, 110);
    for (let y = 5; y < 110; y += 9) box(ctx, '#000000', 1 + (y % 2), y, 2, 1);
});

const BULBS = [[7, 1, 1], [7, 6, 1], [2, 6, 2], [3, 4, 7], [7, 4, 1]];
/** From the top of each pole to the eaves: [from, to] with y. */
const STRINGS = [[[POLES[0], 57], [124, 54]], [[POLES[1], 57], [196, 54]]];

export function drawPoles(ctx) {
    for (const x of POLES) {
        ctx.drawImage(pole(), x - 2, 50);
        ctx.drawImage(birch(), x - 17, 58);
    }
}

/** The bulbs take turns to the beat of what is played inside. */
export function drawBulbs(ctx, { beat, day, dark = false }) {
    for (const [[x0, y0], [x1, y1]] of STRINGS) {
        const n = 9;
        const at = (t) => [Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 11)];
        for (let i = 0; i <= 60; i++) { const [x, y] = at(i / 60); box(ctx, day ? [2, 2, 2] : [1, 1, 1], x, y, 2, 1); }
        for (let i = 1; i < n; i++) {
            const [x, y] = at(i / n);
            const on = !day && (dark || (i + Math.floor(beat)) % 3 !== 0);
            const colour = BULBS[i % BULBS.length];
            box(ctx, '#000000', x - 1, y + 1, 4, 5);
            box(ctx, on ? colour : colour.map((c) => Math.round(c * 0.45)), x, y + 2, 2, 3);
            if (!on) continue;
            box(ctx, [7, 7, 6], x, y + 3, 1, 1);
            for (const [dx, dy] of [[-3, 3], [4, 3], [-2, 6], [3, 6], [0, 8], [1, 0]]) box(ctx, colour.map((c) => Math.round(c * 0.6)), x + dx, y + dy, 1, 1);
        }
    }
}

// --- On the trailer -----------------------------------------------------------------------------------------

const BALE = { w: 30, h: 14 };
const bale = litPainted(BALE.w + 2, BALE.h + 2, (ctx) => {
    box(ctx, '#000000', 0, 0, BALE.w + 2, BALE.h + 2);
    box(ctx, [6, 5, 1], 1, 1, BALE.w, BALE.h);
    for (let i = 0; i < 70; i++) box(ctx, [[7, 7, 3], [5, 4, 0], [7, 6, 2]][i % 3], 1 + Math.floor(grainAt(i, 1) * (BALE.w - 4)), 1 + Math.floor(grainAt(i, 2) * BALE.h), 3 + (i % 3), 1);
    for (const x of [8, 22]) box(ctx, [6, 1, 1], x, 1, 1, BALE.h);
    box(ctx, [4, 3, 0], 1, BALE.h, BALE.w, 1);
});

/** (x, y) is the middle of the ground under it. */
export function drawBale(ctx, x, y) {
    ctx.drawImage(bale(), x - (BALE.w >> 1) - 1, y - BALE.h - 1);
}

const sign = litPainted(66, 13, (ctx) => {
    box(ctx, '#000000', 0, 0, 66, 13);
    box(ctx, [7, 6, 4], 1, 1, 64, 11);
    grain(ctx, 1, 2, 64, 9, [[7, 7, 5], [6, 5, 3]], 2);
    for (const x of [2, 63]) box(ctx, [2, 2, 2], x, 2, 1, 1);
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#cc0000';
    drawText(ctx, 'NO CANS!', 34, 10, 60);
    ctx.textAlign = 'left';
});

/** What is forbidden happens right below it, and nobody points at it. */
export function drawForbidden(ctx) {
    ctx.drawImage(sign(), DOOR.x - 33, 44);
}

// --- Beside the stage, where there is room --------------------------------------------------------------------------

const drum = litPainted(26, 34, (ctx) => { // an oil drum with a fire in it: feet warm, everything else cold
    box(ctx, '#000000', 0, 0, 26, 34);
    box(ctx, [3, 2, 1], 1, 1, 24, 32);
    box(ctx, [5, 3, 1], 2, 1, 3, 32);
    box(ctx, [2, 1, 0], 19, 1, 6, 32);
    for (const y of [10, 21]) { box(ctx, '#000000', 1, y, 24, 1); box(ctx, [5, 3, 2], 1, y + 1, 24, 1); }
    for (const [x, y] of [[6, 14], [13, 15], [20, 14], [9, 26], [17, 26]]) box(ctx, [7, 4, 0], x, y, 2, 4);
});

const warmth = [0, 2].map((more) => painted(77, 59, (ctx) => halo(ctx, 38, 38, [[34 + more, [2, 1, 0], 4], [25 + more, [4, 1, 0], 4], [17 + more, [5, 2, 0], 2]])));

/** The fire is as high as it was five beers ago; `day`: it is only warm now. */
export function drawFire(ctx, x, y, time, day) {
    if (!day) {
        ctx.drawImage(warmth[flip(time, 7)](), x - 38, y - 76);
        for (let i = 0; i < 9; i++) {
            const high = 6 + Math.round(8 * Math.abs(Math.sin(i * 1.7 + Math.floor(time * 10) * 0.9))) - Math.abs(i - 4);
            const at = x - 11 + i * 2.5;
            box(ctx, [7, 2, 0], Math.round(at), y - 33 - high, 3, high + 2);
            box(ctx, [7, 5, 0], Math.round(at), y - 33 - (high >> 1), 2, (high >> 1) + 2);
            if (i % 3 === 1) box(ctx, [7, 7, 4], Math.round(at), y - 34, 2, 3);
        }
        for (let i = 0; i < 4; i++) { // sparks
            const age = (time * 0.7 + i * 0.29) % 1;
            box(ctx, age < 0.5 ? [7, 6, 1] : [7, 3, 0], Math.round(x + Math.sin(time * 3 + i * 2) * 6 + (i - 2) * 3), Math.round(y - 44 - age * 34), 1, 1);
        }
    } else box(ctx, [2, 2, 2], x - 11, y - 35, 22, 3);
    ctx.drawImage(drum(), x - 13, y - 34);
}

/** Everything behind everybody. */
export function drawYard(ctx, { day }) {
    (day ? dayBack : nightBack)(ctx);
    drawRope(ctx);
}

/** What the light is like out here for whoever is not on the trailer. */
export const inTheDark = (ctx, day, draw, light = 'lantern') => inLight(ctx, day ? null : light, draw);
