import { drawText } from '../../render/PixelFont.js';
import { litStyle } from '../../render/light.js';
import { rgb } from '../../render/palette.js';
import { plate } from '../../render/plate.js';
import { MAX_WING, view } from '../../render/view.js';
import { box, grain, grainAt } from '../../render/woodwork.js';
import { drawFerrisWheel } from '../../ui/fairground.js';
import { HORIZON, dithered } from '../../shared/fair/backdrop.js';

// What turns, swings and screams behind the stalls. A ride is a plate that takes the light of the hour, and
// bulbs and passengers that are drawn anew twelve times a second. Nobody has checked any of it since 1987.

export const RIDES = 0.4;       // how fast it goes by, if the stalls go by with 1
const GROUND = 142;             // where it stands
const BULBS = [[7, 1, 1], [7, 6, 1], [2, 6, 2], [3, 5, 7], [7, 4, 1]];
const mod = (a, b) => ((a % b) + b) % b;
const flip = (time, pace) => Math.floor(time * pace) % 2;
const drawn = (time, pace = 12) => Math.floor(time * pace) / pace;

/** One bulb of a string that runs; `lamps`: they are on. */
export function bulb(ctx, x, y, i, time, lamps, colour = null) {
    const on = lamps && (i + Math.floor(time * 5)) % 3 !== 0;
    const c = colour ?? BULBS[mod(i, BULBS.length)];
    box(ctx, on ? c : c.map((v) => Math.round(v * (lamps ? 0.4 : 0.65))), x, y, 2, 2);
    if (on) box(ctx, [7, 7, 6], x, y, 1, 1);
}

function line(ctx, colour, x0, y0, x1, y1, w = 1) {
    const steps = Math.max(1, Math.abs(Math.round(x1 - x0)), Math.abs(Math.round(y1 - y0)));
    for (let i = 0; i <= steps; i++) box(ctx, colour, Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps), w, w);
}

/** Two dots of a face, a hat, and arms that are up: that is all one sees of them from here. */
function rider(ctx, x, y, n, arms = false, light = null) {
    const c = (colour) => litStyle(rgb(colour), light);
    const [skin, hat, coat] = [[[7, 5, 3], [6, 4, 2], [7, 5, 3]][n % 3], [[0, 4, 1], [5, 1, 0], [7, 6, 1], [3, 1, 0], [6, 2, 5]][n % 5], [[6, 1, 1], [1, 3, 6], [6, 6, 6], [1, 4, 1], [6, 3, 1]][(n * 3) % 5]];
    box(ctx, c(coat), x - 2, y + 1, 5, 4);
    box(ctx, c(skin), x - 1, y - 3, 4, 4);
    box(ctx, c(hat), x - 2, y - 4, 5, 1);
    box(ctx, c(hat), x - 1, y - 6, 3, 2);
    if (!arms) return;
    box(ctx, c(skin), x - 4, y - 5, 1, 6);
    box(ctx, c(skin), x + 4, y - 5, 1, 6);
}

// --- The tent -------------------------------------------------------------------------------------------------

const TENT = { w: 250, h: 92 };
const tent = plate(TENT.w, TENT.h, (ctx) => {
    const roofAt = (x) => { // two poles hold it up, and it hangs between them like a tired man
        const poles = [62, 188];
        const d = Math.min(...poles.map((p) => Math.abs(x - p)));
        return Math.round(12 + Math.sqrt(d) * 4.6);
    };
    for (let x = 0; x < TENT.w; x++) {
        const top = roofAt(x);
        const blue = Math.floor(x / 10) % 2 === 1;
        box(ctx, blue ? [1, 2, 6] : [7, 7, 7], x, top, 1, Math.max(0, 52 - top));
        box(ctx, '#000000', x, top - 1, 1, 1);
        ctx.lamp(() => { for (let y = 54; y < TENT.h; y++) box(ctx, blue ? (dithered(x, y, (y - 52) / 26) ? [2, 4, 6] : [1, 2, 5]) : dithered(x, y, (y - 54) / 24) ? [7, 6, 2] : [6, 4, 1], x, y, 1, 1); });
        const flap = Math.round(3 + Math.sin(((x % 10) / 10) * Math.PI) * 4);
        box(ctx, blue ? [1, 2, 6] : [7, 7, 7], x, 51, 1, flap);
        box(ctx, '#000000', x, 51 + flap, 1, 1);
    }
    for (const x of [62, 188]) box(ctx, [6, 5, 3], x, 0, 1, 13);
});

function drawTent(ctx, x, { light, time, beat }) {
    ctx.drawImage(tent(light), x, GROUND - TENT.h + 2);
    for (const [dx, colour] of [[63, [1, 3, 7]], [189, [7, 7, 7]]]) for (let i = 0; i < 12; i++) { // two flags
        box(ctx, litStyle(rgb(colour), light), x + dx + i, GROUND - TENT.h + 3 + Math.round(Math.sin(drawn(time) * 5 - i * 0.6) * 1.4), 1, 5);
    }
    const lean = Math.round(Math.sin((drawn(beat, 6) / 4) * Math.PI) * 2);
    for (let i = 0; i < 15; i++) { // who is still sitting in there
        const at = x + 10 + i * 16 + lean;
        const y = GROUND - 14 - (i % 3) * 2;
        box(ctx, [3, 2, 1], at - 2, y - 5, 5, 5);
        if (i % 2) box(ctx, [3, 2, 1], at - 4, y - 6, 9, 1);
        if (i % 4 === 1) box(ctx, [3, 2, 1], at - 2, y - 8, 4, 2);
        box(ctx, [3, 2, 1], at - 4, y, 9, 16);
        if ((i + Math.floor(beat / 8)) % 5 === 0) box(ctx, [3, 2, 1], at + 6, y - 8, 4, 7);
    }
}

// --- Swing boats ----------------------------------------------------------------------------------------------------

const SHIPS = { w: 104, h: 84 };
const ships = plate(SHIPS.w, SHIPS.h, (ctx) => {
    for (const [a, b] of [[2, 24], [24, 46], [56, 78], [78, 100]]) line(ctx, [6, 1, 1], (a + b) / 2, 12, a < 24 || a === 56 ? a : b, SHIPS.h, 2);
    for (const x of [24, 78]) { line(ctx, [7, 7, 7], x, 12, x - 20, SHIPS.h, 2); line(ctx, [7, 7, 7], x, 12, x + 20, SHIPS.h, 2); }
    box(ctx, '#000000', 0, 0, SHIPS.w, 14); // what it is called
    box(ctx, [6, 1, 1], 1, 1, SHIPS.w - 2, 12);
    box(ctx, [7, 3, 1], 1, 1, SHIPS.w - 2, 1);
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.lamp(() => { ctx.fillStyle = rgb([7, 6, 2]); drawText(ctx, 'HOLD YOUR BEER', 53, 11, 98); });
});

function drawShips(ctx, x, { light, time, lamps }) {
    const top = GROUND - SHIPS.h;
    ctx.drawImage(ships(light), x, top);
    [24, 78].forEach((at, n) => {
        const angle = Math.sin(drawn(time) * (1.9 + n * 0.17) + n * 2) * 0.72;
        const [cx, cy] = [x + at + 1, top + 13];
        const [bx, by] = [cx + Math.sin(angle) * 46, cy + Math.cos(angle) * 46];
        for (const d of [-9, 9]) line(ctx, litStyle(rgb([5, 5, 5]), light), cx, cy, bx + Math.cos(angle) * d, by - Math.sin(angle) * d);
        const colour = litStyle(rgb(n ? [1, 3, 6] : [7, 5, 1]), light);
        for (let i = -15; i <= 15; i++) { // the hull: a banana with a heart on it
            const [px, py] = [bx + Math.cos(angle) * i, by - Math.sin(angle) * i];
            const deep = Math.round(Math.sqrt(1 - (i / 16) ** 2) * 8);
            box(ctx, '#000000', Math.round(px), Math.round(py) - 3, 1, deep + 5);
            box(ctx, Math.abs(i) < 14 ? colour : '#000000', Math.round(px), Math.round(py) - 2, 1, deep + 3);
        }
        for (const [d, k] of [[-7, 0], [6, 1]]) rider(ctx, Math.round(bx + Math.cos(angle) * d), Math.round(by - Math.sin(angle) * d) - 6, n * 4 + k + 1, Math.abs(angle) > 0.7, light);
    });
    for (let i = 0; i < 17; i++) bulb(ctx, x + 3 + i * 6, top - 2, i, time, lamps);
}

// --- The ghost train -------------------------------------------------------------------------------------------------

const GHOST = { w: 128, h: 88 };
const ghost = plate(GHOST.w, GHOST.h, (ctx) => {
    box(ctx, '#000000', 0, 14, GHOST.w, GHOST.h - 14);
    box(ctx, [2, 0, 3], 1, 15, GHOST.w - 2, GHOST.h - 16);
    grain(ctx, 1, 18, GHOST.w - 2, GHOST.h - 20, [[3, 1, 4], [1, 0, 2]], 4);
    for (let i = 0; i < GHOST.w; i++) { // battlements that somebody has cut out with a bread knife
        const high = 14 - Math.round(Math.abs(Math.sin(i * 0.11)) * 9 + (i % 13 < 6 ? 4 : 0));
        box(ctx, '#000000', i, high, 1, 15 - high);
        box(ctx, [3, 1, 4], i, high + 1, 1, 14 - high);
    }
    // the biggest skull that the carpenter could imagine: one drives in where he yawns
    const [cx, cy] = [64, 40];
    for (let dy = -22; dy <= 22; dy++) {
        const half = Math.round(dy < 8 ? Math.sqrt(24 * 24 - dy * dy) : 17 - Math.max(0, dy - 18));
        box(ctx, '#000000', cx - half - 1, cy + dy, half * 2 + 3, 1);
        box(ctx, [6, 6, 5], cx - half, cy + dy, half * 2 + 1, 1);
        box(ctx, [4, 4, 4], cx + half - 5, cy + dy, 5, 1);
    }
    for (const dx of [-10, 10]) for (let dy = -6; dy <= 6; dy++) { const half = Math.round(Math.sqrt(40 - dy * dy)); box(ctx, '#000000', cx + dx - half, cy - 3 + dy, half * 2 + 1, 1); }
    box(ctx, '#000000', cx - 2, cy + 7, 2, 5);
    box(ctx, '#000000', cx + 2, cy + 7, 2, 5);
    for (let y = cy + 15; y < GHOST.h; y++) { const half = Math.min(17, 9 + Math.round(Math.sqrt((y - cy - 15) * 8))); box(ctx, '#000000', cx - half, y, half * 2 + 1, 1); }
    for (let i = -14; i <= 14; i += 5) box(ctx, i === 1 ? [7, 6, 1] : [7, 7, 6], cx + i - 1, cy + 14 + (Math.abs(i) > 9 ? 3 : 0), 4, 4); // a gold one among them
    for (const [x, w] of [[7, 24], [97, 24]]) { // two windows into the dark
        box(ctx, '#000000', x, 44, w, 22);
        for (let i = 0; i < 4; i++) box(ctx, [3, 1, 4], x + 3 + i * 6, 44, 1, 22);
    }
    box(ctx, '#000000', 18, 70, 92, 11);
    ctx.font = '7px monospace';
    ctx.textAlign = 'center';
});

function drawGhostTrain(ctx, x, { light, time, lamps }) {
    const top = GROUND - GHOST.h;
    ctx.drawImage(ghost(light), x, top);
    const looks = Math.floor(time * 0.8) % 5;
    for (const dx of [54, 74]) if (looks !== 4) { // the eyes look after whoever runs by
        box(ctx, flip(time, 3) ? [7, 1, 0] : [7, 3, 0], x + dx - 2 + (looks - 1.5 > 0 ? 1 : -1), top + 36, 3, 3);
    }
    const out = Math.max(0, Math.sin(drawn(time) * 0.9)); // a sheet with two holes, on a broomstick
    if (out > 0.05) {
        const [gx, gy] = [x + 109, top + 64 - Math.round(out * 16)];
        for (let dy = 0; dy < Math.round(out * 18); dy++) box(ctx, [7, 7, 7], gx - 5 - (dy > 6 ? 1 : 0), gy + dy, 11 + (dy > 6 ? 2 : 0), 1);
        if (out > 0.5) for (const dx of [-3, 2]) box(ctx, '#000000', gx + dx, gy + 5, 2, 3);
        if (out > 0.7) box(ctx, '#000000', gx - 1, gy + 10, 3, 3);
    }
    const ride = mod(time * 0.17, 1); // a wagon: calm on the way in, pale on the way out
    const cart = (cx, scared) => {
        for (const [dx, n] of [[-5, 3], [4, 8]]) rider(ctx, cx + dx, GROUND - 13, n, scared);
        box(ctx, '#000000', cx - 12, GROUND - 10, 25, 9);
        box(ctx, litStyle(rgb([6, 1, 1]), light), cx - 11, GROUND - 9, 23, 6);
        box(ctx, litStyle(rgb([7, 6, 1]), light), cx - 11, GROUND - 6, 23, 1);
        for (const dx of [-8, 6]) box(ctx, '#000000', cx + dx, GROUND - 3, 4, 4);
    };
    if (ride < 0.3) cart(Math.round(x - 34 + (ride / 0.3) * 80), false);
    else if (ride > 0.6) cart(Math.round(x + 80 + ((ride - 0.6) / 0.4) * 92), true);
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    const dead = Math.floor(time * 2.3) % 9 === 0; // one letter has a loose contact
    ctx.fillStyle = rgb(lamps ? [2, 7, 2] : [2, 5, 2]);
    drawText(ctx, dead ? 'G OST TRAIN' : 'GHOST TRAIN', x + 64, top + 79);
    ctx.textAlign = 'left';
}

// --- The helter-skelter -----------------------------------------------------------------------------------------------

const TOWER = { w: 62, h: 104 };
const SLIDE = Array.from({ length: 64 }, (_, i) => { const a = (i / 63) * Math.PI * 5; return { x: 31 + Math.cos(a) * (13 + i * 0.22), y: 26 + i * 1.18, front: Math.sin(a) > -0.15 }; });
const tower = plate(TOWER.w, TOWER.h, (ctx) => {
    const slide = (front) => SLIDE.forEach((p, i) => {
        if (p.front !== front) return;
        const next = SLIDE[i + 1] ?? p;
        for (let k = 0; k <= 5; k++) {
            const [x, y] = [Math.round(p.x + ((next.x - p.x) * k) / 5), Math.round(p.y + ((next.y - p.y) * k) / 5)];
            box(ctx, '#000000', x - 2, y - 1, 5, 6);
            box(ctx, front ? [7, 6, 3] : [4, 3, 1], x - 2, y, 5, 3);
            box(ctx, front ? [6, 1, 1] : [3, 0, 0], x - 2, y + 3, 5, 1);
        }
    });
    slide(false);
    for (let y = 22; y < TOWER.h; y++) { // red and white, like everything that is supposed to be fun
        const half = Math.round(7 + (y - 22) * 0.07);
        box(ctx, '#000000', 31 - half - 1, y, half * 2 + 3, 1);
        for (let x = -half; x <= half; x++) box(ctx, mod(x + Math.floor(y * 0.7), 12) < 6 ? (x > half - 4 ? [5, 0, 0] : [7, 1, 1]) : x > half - 4 ? [5, 5, 5] : [7, 7, 7], 31 + x, y, 1, 1);
    }
    box(ctx, '#000000', 19, 14, 25, 11); // the hut on top
    box(ctx, [6, 4, 1], 20, 15, 23, 9);
    ctx.lamp(() => box(ctx, [7, 6, 2], 26, 17, 11, 7));
    for (let i = 0; i < 12; i++) { box(ctx, '#000000', 31 - i - 2, 3 + i, i * 2 + 5, 1); box(ctx, i % 4 < 2 ? [1, 3, 6] : [7, 7, 7], 31 - i - 1, 3 + i, i * 2 + 3, 1); }
    box(ctx, [6, 5, 3], 31, 0, 1, 4);
    slide(true);
});

function drawTower(ctx, x, { light, time, lamps }) {
    const top = GROUND - TOWER.h;
    ctx.drawImage(tower(light), x, top);
    for (let n = 0; n < 2; n++) { // on a doormat, downwards
        const way = mod(drawn(time) * 0.21 + n * 0.5, 1) * 1.25;
        const at = SLIDE[Math.min(63, Math.floor(way * 64))];
        if (way < 1 && at.front) rider(ctx, Math.round(x + at.x), Math.round(top + at.y) - 4, n * 5 + 2, true, light);
        else if (way >= 1) rider(ctx, Math.round(x + 40 + (way - 1) * 60), GROUND - 4, n * 5 + 2, false, light);
    }
    rider(ctx, x + 31, top + 21, 4, false, light); // and the next one cannot make up his mind
    for (let i = 0; i < 9; i++) bulb(ctx, x + 18 + i * 3, top + 14, i, time, lamps);
}

// --- The wooden railway: the Wild Goat ------------------------------------------------------------------------------------

const GOAT = { w: 236, h: 80 };
const trackAt = (x) => Math.round(38 - Math.sin(x * 0.045 + 0.6) * 20 - Math.sin(x * 0.021) * 12);
const goat = plate(GOAT.w, GOAT.h, (ctx) => {
    for (let x = 4; x < GOAT.w; x += 12) { // matches, thousands of them
        const y = trackAt(x);
        line(ctx, [5, 3, 1], x, y, x, GOAT.h);
        for (let k = y + 10; k < GOAT.h - 4; k += 12) { line(ctx, [4, 2, 0], x, k, x + 12, k + 10); line(ctx, [4, 2, 0], x + 12, k, x, k + 10); box(ctx, [5, 3, 1], x, k, 12, 1); }
    }
    for (let x = 0; x < GOAT.w; x++) { box(ctx, '#000000', x, trackAt(x) - 1, 1, 4); box(ctx, x % 4 ? [6, 6, 6] : [6, 4, 2], x, trackAt(x), 1, 2); }
    box(ctx, '#000000', 84, 56, 74, 15);
    box(ctx, [1, 4, 1], 85, 57, 72, 13);
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.lamp(() => { ctx.fillStyle = rgb([7, 7, 4]); drawText(ctx, 'WILD GOAT', 122, 67, 68); });
});

function drawGoat(ctx, x, { light, time, lamps }) {
    const top = GROUND - GOAT.h;
    ctx.drawImage(goat(light), x, top);
    const at = mod(drawn(time) * 74, GOAT.w + 130) - 40;
    for (let n = 0; n < 4; n++) {
        const cx = Math.round(at - n * 17);
        if (cx < 4 || cx > GOAT.w - 6) continue;
        const y = top + trackAt(cx);
        const falls = trackAt(cx + 4) > trackAt(cx - 4) + 1;
        rider(ctx, x + cx, y - 9, n * 2 + 1, falls, light);
        box(ctx, '#000000', x + cx - 7, y - 7, 15, 7);
        box(ctx, litStyle(rgb(n ? [6, 1, 1] : [7, 6, 1]), light), x + cx - 6, y - 6, 13, 5);
        if (n) continue;
        box(ctx, [7, 7, 6], x + cx + 7, y - 9, 5, 5); // the head of the goat, carved by somebody who had one
        box(ctx, '#000000', x + cx + 9, y - 8, 1, 1);
        for (const d of [0, 3]) box(ctx, [5, 4, 2], x + cx + 7 + d, y - 13, 1, 4);
        box(ctx, [7, 7, 7], x + cx + 10, y - 4, 1, 3);
    }
    for (let i = 0; i < GOAT.w / 11; i++) bulb(ctx, x + i * 11 + 3, top + trackAt(i * 11 + 3) + 4, i, time, lamps);
}

// --- The maypole ------------------------------------------------------------------------------------------------------------

const POLE = { w: 58, h: 116 };
const maypole = plate(POLE.w, POLE.h, (ctx) => {
    for (let y = 8; y < POLE.h; y++) for (let dx = -2; dx <= 2; dx++) box(ctx, mod(y + dx * 2, 14) < 7 ? [7, 7, 7] : [1, 3, 7], 29 + dx, y, 1, 1);
    for (let y = 8; y < POLE.h; y++) { box(ctx, '#000000', 26, y, 1, 1); box(ctx, '#000000', 32, y, 1, 1); }
    for (let i = 0; i < 9; i++) box(ctx, [0, 3, 1], 29 - (i >> 1), i, (i >> 1) * 2 + 1, 1);
    for (const [y, half] of [[22, 9], [44, 13]]) { // wreaths
        for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; box(ctx, i % 3 ? [1, 4, 1] : [2, 5, 1], Math.round(29 + Math.cos(a) * half) - 1, Math.round(y + Math.sin(a) * 3) - 1, 3, 3); }
        for (const d of [-half, half]) { box(ctx, [6, 1, 1], 29 + d, y + 3, 1, 5); box(ctx, [7, 7, 7], 29 + d + 1, y + 3, 1, 4); }
    }
    // what they can do here: beer, bread, wood, a cow, music
    [[60, -1, [6, 4, 1]], [60, 1, [7, 5, 2]], [76, -1, [4, 2, 0]], [76, 1, [5, 2, 1]], [92, -1, [7, 6, 1]], [92, 1, [6, 6, 6]]].forEach(([y, side, colour], i) => {
        box(ctx, [3, 2, 1], side < 0 ? 12 : 33, y + 9, 14, 1);
        const x = side < 0 ? 11 : 36;
        box(ctx, '#000000', x, y - 2, 12, 11);
        box(ctx, colour, x + 2, y + (i % 2 ? 1 : 0), 8, i % 2 ? 6 : 8);
        box(ctx, [7, 7, 7], x + 2, y + (i % 2 ? 1 : 0), i % 3 ? 3 : 8, 2);
    });
});

/** A tree with an evening's worth of lanterns in it. */
const TREE = { w: 60, h: 74 };
const tree = plate(TREE.w, TREE.h, (ctx) => {
    box(ctx, '#000000', 26, 44, 8, 30);
    box(ctx, [4, 2, 1], 27, 44, 6, 30);
    box(ctx, [3, 1, 0], 31, 44, 2, 30);
    const leaves = Array.from({ length: 150 }, (_, i) => { const [a, r] = [grainAt(i, 5) * Math.PI * 2, Math.sqrt(grainAt(i, 6))]; return [Math.round(30 + Math.cos(a) * r * 25), Math.round(28 + Math.sin(a) * r * 23)]; });
    for (const [x, y] of leaves) box(ctx, '#000000', x - 4, y - 3, 9, 7);
    leaves.forEach(([x, y], i) => box(ctx, [[1, 3, 1], [1, 4, 1], [2, 5, 1]][(i + (y < 24 ? 1 : 0)) % 3], x - 3, y - 2, 6, 4));
});

function drawTree(ctx, x, { light, time, lamps }) {
    ctx.drawImage(tree(light), x, GROUND - TREE.h);
    for (let i = 0; i < 7; i++) bulb(ctx, x + 8 + Math.round(grainAt(i, 2) * 42), GROUND - TREE.h + 12 + Math.round(grainAt(i, 3) * 32), i * 2, time * 0.4, lamps);
}

/** Roofs of the stalls one lane further back. */
const roofs = plate(150, 44, (ctx) => {
    for (const [x, w, h, colour] of [[2, 42, 32, [6, 1, 1]], [50, 34, 26, [1, 3, 6]], [90, 54, 36, [1, 4, 1]]]) {
        box(ctx, '#000000', x, 44 - h, w, h);
        ctx.lamp(() => box(ctx, [6, 4, 1], x + 2, 44 - h + 10, w - 4, h - 16));
        box(ctx, [4, 2, 0], x + 1, 38, w - 2, 6);
        for (let i = 0; i < w; i++) box(ctx, Math.floor(i / 5) % 2 ? [7, 7, 7] : colour, x + i, 44 - h - 4, 1, 12 + (i % 5 === 2 ? 2 : 0));
        for (let i = 0; i < 3; i++) box(ctx, [3, 2, 1], x + 6 + i * 11, 30, 5, 8);
    }
});

/** What stands where, in the pixels of this layer. */
const PLACES = [
    [-120, drawTent], [150, drawTree], [196, (ctx, x, o) => drawFerrisWheel(ctx, x + 52, GROUND, o.time)], [306, (ctx, x, o) => ctx.drawImage(roofs(o.light), x, GROUND - 44)],
    [462, drawShips], [586, drawTree], [640, drawGhostTrain], [800, (ctx, x, o) => ctx.drawImage(roofs(o.light), x, GROUND - 44)], [946, drawTower],
    [1030, drawTree], [1096, (ctx, x, o) => ctx.drawImage(maypole(o.light), x, GROUND - POLE.h)], [1168, (ctx, x, o) => ctx.drawImage(roofs(o.light), x, GROUND - 44)], [1320, drawGoat],
    [1580, drawTree], [1640, drawShips], [1760, (ctx, x, o) => ctx.drawImage(roofs(o.light), x, GROUND - 44)], [1930, drawTree], [2010, drawTree], [2120, (ctx, x, o) => ctx.drawImage(roofs(o.light), x, GROUND - 44)], [2300, drawTree],
    [2400, (ctx, x, o) => drawFerrisWheel(ctx, x + 52, GROUND, o.time)]
];
const WIDEST = 260;

const turf = plate(640, 26, (ctx) => {
    box(ctx, [2, 4, 1], 0, 0, 640, 26);
    for (let y = 0; y < 26; y++) for (let x = 0; x < 640; x++) if (dithered(x, y, 0.2 + y / 40)) box(ctx, [1, 3, 0], x, y, 1, 1);
});

/** Fireworks: the cap factory is in the next village, and it is somebody's birthday. */
function drawFireworks(ctx, time, step) {
    if (step > 4) return;
    for (let n = 0; n < 2; n++) {
        const t = mod(time + n * 3.7, 7.3);
        const round = Math.floor((time + n * 3.7) / 7.3);
        const [x, y] = [Math.round(view.left + 30 + grainAt(round, n + 2) * (view.width - 60)), 42 + Math.round(grainAt(n, round) * 24)];
        if (t < 0.9) { // up it goes
            const p = t / 0.9;
            for (let i = 0; i < 4; i++) box(ctx, i ? [7, 4, 1] : [7, 7, 5], x + (i % 2), Math.round(HORIZON - (HORIZON - y) * p) + i * 3, 1, 2);
        } else if (t < 2.5) {
            const p = drawn((t - 0.9) / 1.6, 14);
            const colour = BULBS[(round + n * 2) % 5];
            for (let i = 0; i < 32; i++) {
                const a = (i / 16) * Math.PI * 2;
                const r = (i < 16 ? 30 : 18) * (1 - (1 - p) ** 2.4);
                if (p > 0.7 && (i + Math.floor(p * 40)) % 3) continue;
                const [px, py] = [Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.9 + p * p * 14)];
                if (py > 24) box(ctx, p < 0.35 ? [7, 7, 6] : i < 16 ? colour : [7, 6, 2], px, py, p > 0.6 ? 1 : 2, 1);
            }
        }
    }
}

/** Everything that turns, for a camera at `cam`. */
export function drawRides(ctx, { step, cam, time, beat = time * 2, light = `far${step}` }) {
    drawFireworks(ctx, time, step);
    const x0 = -Math.floor(cam * RIDES);
    const grass = turf(light);
    for (let x = view.left - mod(view.left - x0, 640); x < view.right; x += 640) ctx.drawImage(grass, x, HORIZON);
    const all = { light, time, beat, lamps: step < 7 };
    for (const [at, draw] of PLACES) {
        const x = x0 + at;
        if (x < view.right && x > -MAX_WING - WIDEST) draw(ctx, x, all);
    }
}
