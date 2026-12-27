/**
 * Behind the tent, where everybody drinks what they have brought along: the canvas is lit from
 * inside, the shadows of the tables sway on it, and the cow of the opening ceremony can be seen
 * from the side she does not show there. js/ui/BreakScreen.js knows what is going on.
 */
import { painted, paintedWide } from '../render/painted.js';
import { view } from '../render/view.js';
import { box, drawFly, grain } from '../render/woodwork.js';
import { drawPortion } from '../shared/athlete/drinks/index.js';
import { RED_INK, drawNote, writeNote } from '../shared/inn/paper.js';
import { drawCowBehind } from '../shared/tent/cow.js';
import { drawWaySign } from '../shared/tent/curiosities.js';
import { EAVES, GRASS, TABLE, mod, paintCanvas, paintHills, paintMeadow, paintSky, paintTable, shade } from '../shared/tent/outside.js';
import { drawFerrisWheel } from './fairground.js';

export const STAND = { x: 88, y: 171 };             // the ground under whoever drinks
const CRATE = { x: 121, y: 151, w: 61, h: 21 };
const TENT = { left: -46, right: 366 };             // as wide as a tent is; beyond it is the night

// --- What never moves ---------------------------------------------------------------------

const night = paintedWide(200, (ctx, from, to) => {
    paintSky(ctx, from, to, { moon: { x: -70, y: 48 } });
    if (from < TENT.left) paintHills(ctx, from, TENT.left + 1); // as far as the tent leaves room for them
    if (to > TENT.right) paintHills(ctx, TENT.right, to);
});

const tent = paintedWide(200, (ctx, from, to) => {
    const [left, right] = [Math.max(from, TENT.left), Math.min(to, TENT.right)];
    paintCanvas(ctx, left, right, [TENT.left, TENT.right]);
    paintMeadow(ctx, from, to);
    for (let x = left; x < right; x++) box(ctx, [2, 3, 0], x, GRASS + mod(x, 2), 1, 1); // light under the edge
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
    drawCowBehind(ctx, x, y, time, wags);
}

// --- The shadows on the canvas -----------------------------------------------------------------------

const STEP = 1 / 8; // s between two drawn pictures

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
    const step = Math.floor(time / STEP);
    const key = `${step} ${cheers} ${view.wing}`;
    if (!shadows || shadows.key !== key) {
        const canvas = shadows?.wing === view.wing ? shadows.canvas : document.createElement('canvas');
        if (shadows?.canvas !== canvas) Object.assign(canvas, { width: view.width, height: 100 });
        const sheet = canvas.getContext('2d');
        sheet.setTransform(1, 0, 0, 1, 0, 0);
        sheet.clearRect(0, 0, view.width, 100);
        sheet.setTransform(1, 0, 0, 1, view.wing, -56);
        paintShadows(sheet, { time: step * STEP, beat, cheers });
        shadows = { key, canvas, wing: view.wing };
    }
    ctx.drawImage(shadows.canvas, -view.wing, 56);
}

export function paintShadows(ctx, { time, beat, cheers }) {
    drawPasser(ctx, time);
    paintTable(ctx, { from: -30, to: TENT.right - 14, beat, cheers, sits: (x) => x <= 0 || x >= 54 }); // the cow is in the way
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
