import { litStyle, inLight } from '../../render/light.js';
import { rgb } from '../../render/palette.js';
import { drawn } from '../../render/phases.js';
import { plate } from '../../render/plate.js';
import { box, grainAt } from '../../render/woodwork.js';
import { FIREMEN, SMITH_LOOK } from '../../shared/athlete/looks.js';
import { FRONT, drawCowFront } from '../../shared/tent/cow.js';
import { drawTractor } from '../can-stab/yard.js';
import { dithered } from '../../shared/fair/backdrop.js';
import { BRIGADE, GUESTS, drawFolk, idlePose } from '../../shared/fair/folk.js';
import { bulb } from './rides.js';
import { GROUND, disc, drawFence, drawSmoke, lettering, line } from './stalls.js';

// What else there is to see at the fair, and the two stations that are no stalls: the high striker and the carousel.

const flip = (time, pace) => Math.floor(time * pace) % 2;
const mod = (a, b) => ((a % b) + b) % b;
const paint = (light) => (colour) => litStyle(rgb(colour), light);

// --- Start and finish -----------------------------------------------------------------------------------------

const arch = (text) => plate(112, 116, (ctx) => {
    for (const x of [6, 98]) { box(ctx, '#000000', x, 22, 8, 94); box(ctx, '#FFFFFF', x + 1, 22, 6, 94); for (let y = 24; y < 114; y++) for (let k = 0; k < 6; k++) if (mod(y + k * 2, 16) < 8) box(ctx, [1, 3, 7], x + 1 + k, y, 1, 1); }
    for (let i = 0; i < 120; i++) { const x = Math.floor(grainAt(i, 3) * 100) + 4; const y = 14 + Math.round(Math.cos(((x - 56) / 56) * 1.4) * -8) + Math.floor(grainAt(i, 5) * 9); box(ctx, [[0, 3, 1], [1, 4, 1], [2, 5, 1]][i % 3], x, y, 5, 3); if (i % 9 === 0) box(ctx, [7, 1, 2], x + 1, y, 2, 2); }
    box(ctx, '#000000', 9, 19, 94, 17);
    box(ctx, [6, 0, 1], 10, 20, 92, 15);
    for (const y of [20, 34]) box(ctx, [7, 6, 2], 10, y, 92, 1);
    ctx.lamp(() => lettering(ctx, text, 57, 31, [7, 7, 5], { wide: 88 }));
});
const ARCHES = { start: arch('THE FAIR RUN'), finish: arch('AT LAST: FINISH') };
/** The way goes through between the two poles, so the one in front comes later: drawArchFront(). */
export function drawArch(ctx, x, id, { light, time, lamps }) {
    ctx.drawImage(ARCHES[id](light), x - 56, GROUND - 116);
    for (let i = 0; i < 13; i++) bulb(ctx, x - 44 + i * 7, GROUND - 79, i, time, lamps);
}

// --- Rides for those who are not tall enough --------------------------------------------------------------------

const KIDDY = { w: 100, h: 84 };
const kiddyTop = plate(KIDDY.w, 34, (ctx) => {
    for (let y = 0; y < 24; y++) { const half = Math.round(4 + y * 1.9); box(ctx, '#000000', 50 - half - 1, y + 2, half * 2 + 3, 1); for (let x = -half; x <= half; x++) box(ctx, Math.floor((x / Math.max(1, half)) * 5 + 50) % 2 ? [7, 6, 2] : [6, 0, 1], 50 + x, y + 2, 1, 1); }
    for (let x = 1; x < 99; x++) { const h = 6 + Math.round(Math.abs(Math.sin(x * 0.26)) * 3); box(ctx, '#000000', x, 26, 1, h + 1); box(ctx, Math.floor(x / 12) % 2 ? [1, 3, 7] : '#FFFFFF', x, 26, 1, h); }
    box(ctx, [7, 6, 1], 49, 0, 3, 3);
});
export function drawKiddyRide(ctx, x, { light, time, lamps }) { // a horse, a pig, a swan and a tractor, round and round
    const top = GROUND - KIDDY.h;
    const c = paint(light);
    box(ctx, '#000000', x + 4, GROUND - 8, 92, 8); box(ctx, c([1, 4, 5]), x + 5, GROUND - 7, 90, 6); for (let i = 0; i < 90; i += 10) box(ctx, c([7, 6, 1]), x + 6 + mod(i + Math.floor(time * 8), 88), GROUND - 5, 4, 2);
    box(ctx, '#000000', x + 45, top + 30, 11, 46); for (let y = 0; y < 44; y++) box(ctx, c(mod(y + Math.floor(time * 6), 12) < 6 ? [7, 7, 7] : [6, 0, 1]), x + 46, top + 31 + y, 9, 1);
    const seats = [0, 1, 2, 3, 4, 5].map((n) => ({ n, a: drawn(time) * 0.9 + (n * Math.PI) / 3 })).sort((p, q) => Math.sin(p.a) - Math.sin(q.a));
    for (const { n, a } of seats) {
        const [sx, sy] = [Math.round(x + 50 + Math.cos(a) * 38), Math.round(GROUND - 26 + Math.sin(a) * 5 + Math.sin(time * 3 + n * 2) * 3)];
        const dir = Math.sin(a) > 0 ? -1 : 1;
        box(ctx, c([7, 6, 2]), sx, top + 28, 1, sy - top - 28);
        const coat = [[7, 7, 7], [7, 4, 5], [5, 3, 1], [1, 4, 1], [7, 7, 7], [2, 2, 2]][n];
        const at = (colour, dx, dy, w, h) => box(ctx, colour, dir > 0 ? sx + dx : sx - dx - w + 1, sy + dy, w, h);
        at('#000000', -8, 0, 17, 9); at(c(coat), -7, 1, 15, 7);
        at('#000000', 5, -7, 8, 9); at(c(coat), 6, -6, 6, 7); at('#000000', 9, -4, 1, 1);
        for (const d of [-6, -3, 3, 6]) { at('#000000', d - 1, 8, 3, 6); at(c(coat), d, 8, 1, 5); }
        at(c([6, 0, 1]), -3, 0, 6, 3);
        at('#000000', -3, -9, 7, 10); at(c([[1, 3, 6], [7, 6, 1], [6, 1, 1]][n % 3]), -2, -3, 5, 4); at(c([7, 5, 3]), -2, -8, 5, 5); at(c([[5, 2, 0], [7, 6, 1], [2, 1, 0]][n % 3]), -2, -9, 5, 2);
    }
    ctx.drawImage(kiddyTop(light), x, top);
    for (let i = 0; i < 14; i++) bulb(ctx, x + 2 + i * 7, top + 32, i, time, lamps);
}

// --- Cows and other guests of honour ---------------------------------------------------------------------------------

const SHOW = 172;
const DECK = 6;                 // px, the stage itself
/** Third, first and second: [middle, how high her block is, number]. */
const PLACES = [[32, 12, 3], [86, 22, 1], [140, 16, 2]];
/** Where the winner stands: her middle from the left edge of the show, and her feet. */
export const MISS_MILK = { dx: 86, feet: GROUND + 1 - DECK - 22 };
const BLOCK = 50;
const podium = plate(SHOW, 116, (ctx) => {
    const floor = 116 - DECK;
    box(ctx, '#000000', 4, 14, SHOW - 8, floor - 14);
    ctx.lamp(() => { for (let x = 5; x < SHOW - 5; x++) { const fold = Math.sin(x * 0.42); box(ctx, fold > 0.3 ? [5, 1, 2] : fold > -0.5 ? [4, 0, 1] : [3, 0, 1], x, 15, 1, floor - 15); } });
    for (const x of [2, SHOW - 7]) { box(ctx, '#000000', x, 6, 5, floor - 5); box(ctx, '#FFFFFF', x + 1, 6, 3, floor - 6); }
    box(ctx, '#000000', 0, floor - 1, SHOW, DECK + 1); box(ctx, [5, 3, 1], 1, floor, SHOW - 2, DECK - 1); box(ctx, [6, 4, 2], 1, floor, SHOW - 2, 1);
    for (const [x, high, n] of PLACES) { // they stand on these, and not beside them
        const [left, top] = [x - BLOCK / 2, floor - high];
        box(ctx, '#000000', left - 1, top - 1, BLOCK + 2, high + 1);
        box(ctx, n === 1 ? [7, 6, 1] : n === 2 ? [6, 6, 7] : [6, 3, 1], left, top, BLOCK, 3);
        box(ctx, [6, 0, 1], left, top + 3, BLOCK, high - 4); box(ctx, [4, 0, 1], left, floor - 2, BLOCK, 1);
        box(ctx, '#FFFFFF', x - 5, floor - 10, 11, 8);
        lettering(ctx, String(n), x + 1, floor - 3, [1, 1, 5], { font: 'bold 7px monospace' });
        if (high > 14) for (const dx of [-18, 17]) { disc(ctx, [7, 6, 1], x + dx, floor - 8, 3); disc(ctx, '#FFFFFF', x + dx, floor - 8, 1); } // a rosette
    }
    box(ctx, '#000000', 16, 0, SHOW - 32, 14); box(ctx, [1, 3, 6], 17, 1, SHOW - 34, 12);
    ctx.lamp(() => lettering(ctx, 'MISS MILK: THE FINAL', (SHOW >> 1) + 1, 11, [7, 7, 6]));
});
/** On her block, if she has something better to do. */
function drawNote(ctx, x) {
    const y = MISS_MILK.feet;
    box(ctx, '#000000', x - 2, y - 14, 4, 14); box(ctx, [6, 4, 2], x - 1, y - 14, 2, 13);
    box(ctx, '#000000', x - 22, y - 35, 45, 22); box(ctx, [7, 7, 6], x - 21, y - 34, 43, 20);
    lettering(ctx, 'BACK', x + 1, y - 26, [1, 1, 5], { font: 'bold 7px monospace' });
    lettering(ctx, 'SOON', x + 1, y - 17, [1, 1, 5], { font: 'bold 7px monospace' });
    for (const [dx, dy] of [[14, -30], [16, -30], [13, -29], [14, -29], [15, -29], [16, -29], [17, -29], [14, -28], [15, -28], [16, -28], [15, -27]]) box(ctx, [7, 0, 2], x + dx, y + dy, 1, 1);
}
export function drawCowShow(ctx, x, { light, time, cheers, lamps, away = false }) { // three in the final, and all of them are related
    ctx.drawImage(podium(light), x, GROUND - 115);
    inLight(ctx, light, () => PLACES.forEach(([dx, high, place], n) => (away && place === 1 ? drawNote(ctx, x + dx) : drawCowFront(ctx, x + dx - (FRONT.w >> 1), GROUND + 1 - DECK - high, drawn(time) + n * 1.7, { mood: cheers && place === 1 ? 'moos' : 'chews', flowers: place === 1, swing: cheers ? Math.sin(time * 9 + n) : 0 }))));
    for (let i = 0; i < 23; i++) bulb(ctx, x + 8 + i * 7, GROUND - 101, i, time, lamps);
}

const wagon = plate(132, 74, (ctx) => {
    for (let x = 0; x < 120; x++) { const h = Math.round(38 + Math.sin(x * 0.08) * 5 + grainAt(x >> 1, 4) * 4); box(ctx, '#000000', x + 4, 53 - h, 1, h); box(ctx, [6, 5, 1], x + 4, 54 - h, 1, h - 1); }
    for (let i = 0; i < 190; i++) box(ctx, [[7, 7, 3], [5, 4, 0], [7, 6, 2]][i % 3], 5 + Math.floor(grainAt(i, 1) * 112), 16 + Math.floor(grainAt(i, 2) * 36), 4 + (i % 4), 1);
    box(ctx, '#000000', 0, 52, 132, 8); box(ctx, [5, 3, 1], 1, 53, 130, 6);
    for (const x of [24, 102]) { disc(ctx, '#000000', x, 62, 11); disc(ctx, [5, 3, 1], x, 62, 9); disc(ctx, [2, 1, 0], x, 62, 7); for (let i = 0; i < 8; i++) line(ctx, [5, 3, 1], x, 62, x + Math.round(Math.cos(i * 0.785) * 8), 62 + Math.round(Math.sin(i * 0.785) * 8)); disc(ctx, [6, 1, 0], x, 62, 2); }
});
export function drawHay(ctx, x, { light, time }) { // two pairs of boots: nobody asks
    ctx.drawImage(wagon(light), x, GROUND - 73);
    const c = paint(light);
    [[34, 0], [44, 0.6], [84, 1.3], [95, 1.9]].forEach(([dx, at], i) => { const kick = flip(time * 0.7 + at, 2); box(ctx, '#000000', x + dx - 1, GROUND - 48 - kick, 8, 12); box(ctx, c(i < 2 ? [0, 4, 1] : [6, 1, 2]), x + dx, GROUND - 47 - kick, 6, 10); box(ctx, c([6, 5, 3]), x + dx, GROUND - 47 - kick, 6, 2); });
    if (Math.floor(time * 0.5) % 3 === 0) box(ctx, [7, 1, 3], x + 66, GROUND - 60 - Math.round(mod(time, 2) * 8), 3, 3);
}

// --- Technical things ---------------------------------------------------------------------------------------------------

const engine = plate(132, 70, (ctx) => {
    box(ctx, '#000000', 4, 18, 122, 36); box(ctx, [6, 0, 1], 5, 19, 120, 34); box(ctx, [4, 0, 0], 5, 45, 120, 8); box(ctx, [7, 6, 2], 5, 32, 120, 2);
    box(ctx, '#000000', 92, 4, 32, 22); box(ctx, [6, 0, 1], 93, 5, 30, 20); box(ctx, [4, 6, 7], 98, 8, 21, 14); box(ctx, '#000000', 108, 8, 1, 14);
    for (let i = 0; i < 76; i += 9) box(ctx, [6, 5, 3], 8 + i, 9, 2, 10); for (const y of [9, 16]) box(ctx, [6, 5, 3], 6, y, 80, 2); // a ladder, and it is too short
    disc(ctx, '#000000', 40, 36, 13); disc(ctx, [5, 4, 2], 40, 36, 12); disc(ctx, [2, 1, 0], 40, 36, 4); // an empty reel: the hose hangs at the funnel
    lettering(ctx, 'FIRE!', 74, 44, '#FFFFFF');
    for (const x of [26, 100]) { disc(ctx, '#000000', x, 57, 12); disc(ctx, [3, 3, 3], x, 57, 10); disc(ctx, [7, 6, 1], x, 57, 4); }
    ctx.lamp(() => { disc(ctx, [7, 7, 4], 123, 40, 4); });
    box(ctx, '#000000', 104, 0, 9, 6); box(ctx, [2, 4, 7], 105, 1, 7, 4);
});
export function drawEngine(ctx, x, { light, time, folk }) {
    ctx.drawImage(engine(light), x, GROUND - 69);
    folk(() => { drawFolk(ctx, BRIGADE, `sleep_${flip(time, 1)}`, x + 44, GROUND - 50); drawFolk(ctx, FIREMEN[0], 'stand_0', x + 140, GROUND + 1, { flip: true }); });
    const z = mod(time * 0.6, 1);
    lettering(ctx, 'Z', Math.round(x + 74 + z * 9), Math.round(GROUND - 66 - z * 14), z < 0.7 ? '#FFFFFF' : [4, 4, 6]);
}

/** Put your head through: a strong man, a mermaid, and a pig that says what it thinks. */
const wall = plate(108, 74, (ctx) => {
    box(ctx, '#000000', 0, 6, 108, 62); box(ctx, [3, 6, 7], 1, 7, 106, 60); box(ctx, [6, 6, 2], 1, 52, 106, 15);
    for (const x of [8, 98]) box(ctx, '#000000', x, 66, 5, 8);
    const [skin, dark] = [[7, 5, 3], [6, 3, 2]];
    box(ctx, skin, 14, 28, 19, 14); box(ctx, skin, 5, 25, 9, 6); box(ctx, skin, 33, 25, 9, 6); box(ctx, skin, 5, 14, 5, 13); box(ctx, skin, 37, 14, 5, 13); // muscles like loaves
    box(ctx, dark, 23, 30, 1, 11); box(ctx, dark, 16, 35, 15, 1); box(ctx, [6, 0, 1], 16, 42, 15, 8); box(ctx, skin, 16, 50, 6, 15); box(ctx, skin, 25, 50, 6, 15);
    box(ctx, '#000000', 2, 11, 44, 2); for (const x of [2, 40]) box(ctx, '#000000', x, 7, 7, 11);
    box(ctx, skin, 62, 28, 13, 12); box(ctx, [7, 2, 4], 62, 31, 5, 4); box(ctx, [7, 2, 4], 70, 31, 5, 4); // the mermaid
    for (let i = 0; i < 22; i++) box(ctx, i % 3 ? [1, 5, 3] : [2, 6, 4], 62 + Math.round(Math.sin(i * 0.2) * 5), 40 + i, 14 - Math.round(i * 0.45), 1); for (const d of [-7, 4]) box(ctx, [1, 5, 3], 66 + d, 60, 9, 4);
    disc(ctx, [7, 4, 5], 94, 44, 11); box(ctx, [7, 4, 5], 86, 54, 5, 11); box(ctx, [7, 4, 5], 97, 54, 5, 11);
    for (const x of [23, 68, 93]) { // sawn out: one sees what is behind it
        disc(ctx, '#000000', x, 22, 7);
        for (let dy = -6; dy <= 6; dy++) { const half = Math.floor(Math.sqrt(6.4 ** 2 - dy * dy)); ctx.clearRect(x - half, 22 + dy, half * 2 + 1, 1); }
    }
});
export function drawPhotoWall(ctx, x, { light, time, folk }) {
    const heads = [[23, 1], [68, 0], [93, 2]];
    folk(() => heads.forEach(([dx, n]) => { // whoever belongs to them stands behind
        const gone = mod(time * 0.3 + n * 0.37, 1) > 0.86;
        if (gone) return;
        const [hx, hy] = [x + dx, GROUND - 52 + flip(time + n, 1)];
        const [skin, hair] = [[[7, 5, 3], [2, 1, 0]], [[7, 5, 3], [5, 5, 5]], [[6, 4, 2], [7, 6, 1]]][n];
        disc(ctx, '#000000', hx, hy, 7); disc(ctx, skin, hx, hy, 6); box(ctx, hair, hx - 4, hy - 5, 9, 3); box(ctx, '#000000', hx - 3, hy - 1, 2, 2); box(ctx, '#000000', hx + 2, hy - 1, 2, 2);
        if (n === 0) box(ctx, hair, hx - 5, hy + 2, 11, 3); box(ctx, n === 1 ? [6, 1, 1] : '#000000', hx - 2, hy + 3, 5, flip(time + n, 2) ? 1 : 2);
    }));
    ctx.drawImage(wall(light), x, GROUND - 74);
}

export function drawTractorShow(ctx, x, { light, time, folk }) { // its light has been on since four o'clock
    ctx.save();
    ctx.translate(x + 8, GROUND - 156);
    inLight(ctx, light, () => drawTractor(ctx, { time, lamp: 1 }));
    ctx.restore();
    folk(() => drawFolk(ctx, GUESTS[12], idlePose(3, time), x + 78, GROUND + 1, { flip: true }));
}

/** The combine harvester in the hedge: it has been called out all evening, and the engine is still running. */
const hedge = plate(150, 62, (ctx) => {
    const at = (i) => [Math.floor(grainAt(i, 3) * 140), 18 + Math.floor(grainAt(i, 4) * 42)];
    for (let i = 0; i < 260; i++) { const [x, y] = at(i); box(ctx, '#000000', x - 1, y - 1, 10, 7); }
    for (let i = 0; i < 260; i++) { const [x, y] = at(i); box(ctx, [[0, 3, 1], [1, 4, 1], [2, 5, 1], [1, 3, 0]][i % 4], x, y, 8, 4); }
    for (let i = 0; i < 14; i++) box(ctx, [7, 6, 6], ...at(i * 7 + 3).map((v) => v + 2), 2, 2); // it is in blossom
});
const harvester = plate(92, 76, (ctx) => {
    box(ctx, '#000000', 14, 22, 70, 46); box(ctx, [7, 5, 0], 15, 23, 68, 44); box(ctx, [5, 3, 0], 15, 56, 68, 11); box(ctx, [2, 5, 1], 15, 40, 68, 3);
    box(ctx, '#000000', 24, 2, 30, 24); box(ctx, [4, 6, 7], 26, 4, 26, 20); box(ctx, [7, 5, 0], 23, 0, 32, 4); box(ctx, '#000000', 38, 4, 2, 20);
    box(ctx, '#000000', 70, 6, 7, 18); box(ctx, [4, 4, 4], 71, 7, 5, 17);
    for (let y = 28; y < 38; y += 3) box(ctx, [2, 2, 2], 58, y, 22, 1);
    ctx.lamp(() => { box(ctx, [7, 7, 4], 17, 30, 6, 6); });
});
export function drawHarvester(ctx, x, { light, time }) {
    const shakes = flip(time, 9);
    ctx.drawImage(harvester(light), x + 34, GROUND - 74 - shakes);
    drawSmoke(ctx, x + 107, GROUND - 72, time, { high: 28, colour: [4, 4, 4], drift: 12 });
    const c = paint(light);
    for (let i = 0; i < 6; i++) { const a = time * 3 + i * 1.05; line(ctx, i % 2 ? c([6, 1, 0]) : c([7, 6, 1]), x + 34, GROUND - 22, Math.round(x + 34 + Math.cos(a) * 17), Math.round(GROUND - 22 + Math.sin(a) * 17), 2); }
    ctx.drawImage(hedge(light), x, GROUND - 60);
    for (let i = 0; i < 4; i++) { const age = mod(time * 0.8 + i * 0.25, 1); box(ctx, c([1, 5, 1]), Math.round(x + 34 + Math.cos(i * 2) * age * 26), Math.round(GROUND - 40 - age * 24 + age * age * 30), 3, 2); }
}

export function drawCowFence(ctx, x, o) {
    inLight(ctx, o.light, () => drawCowFront(ctx, x + 22, GROUND - 4, drawn(o.time) + x, { mood: 'chews' }));
    drawFence(ctx, x, o);
}

// --- Station 4: the high striker ------------------------------------------------------------------------------------------

const TOWER = 108;              // px; the bell has to be below the board with the news
const MARKS = [[2, 5, 7], [2, 6, 2], [6, 6, 1], [7, 4, 0], [7, 2, 0], [6, 0, 1]]; // grandma, a fly, the clerk, the baker, an ox, a bull
const striker = plate(96, TOWER, (ctx) => {
    box(ctx, '#000000', 34, 8, 28, 92); box(ctx, [6, 4, 2], 35, 9, 26, 90); box(ctx, '#FFFFFF', 46, 14, 4, 84); box(ctx, '#000000', 45, 14, 1, 84); box(ctx, '#000000', 50, 14, 1, 84);
    MARKS.forEach((colour, i) => { const y = 84 - i * 11; for (const x of [36, 51]) box(ctx, colour, x, y, 9, 5); });
    box(ctx, '#000000', 14, 94, 68, 14); box(ctx, [5, 2, 1], 15, 95, 66, 12); disc(ctx, '#000000', 76, 94, 8, 0.45); disc(ctx, [3, 3, 3], 76, 93, 7, 0.4);
    for (let i = 0; i < 21; i++) for (const s of [-1, 1]) box(ctx, i % 4 < 2 ? [6, 0, 1] : '#FFFFFF', 48 + s * (14 + Math.round(Math.abs(Math.sin(i * 0.5)) * 4)) - 2, 14 + i * 4, 4, 3);
    disc(ctx, '#000000', 48, 9, 8); disc(ctx, [7, 6, 1], 48, 9, 7); disc(ctx, [7, 7, 5], 46, 7, 2); // the bell
});
/** `high`: where the weight is, 0 to 1. `smith`: his pose; `helps`: he does it himself. */
export function drawStriker(ctx, x, { light, time, lamps, folk, high = 0, smith = 'stand_0', helps = false }) {
    ctx.drawImage(striker(light), x, GROUND - TOWER);
    const up = Math.round(high * (TOWER - 31));
    box(ctx, '#000000', x + 44, GROUND - 14 - up, 8, 7); box(ctx, [7, 1, 1], x + 45, GROUND - 13 - up, 6, 5);
    folk(() => drawFolk(ctx, SMITH_LOOK, smith, x + (helps ? 52 : 92), GROUND + (helps ? 18 : 4), { flip: true }));
    for (let i = 0; i < 12; i++) for (const d of [32, 62]) bulb(ctx, x + d, GROUND - 98 + i * 7, i, time, lamps);
}

// --- Station 5: the carousel -------------------------------------------------------------------------------------------------

const CAROUSEL = { w: 176, h: 126 };
const crown = plate(CAROUSEL.w, 50, (ctx) => {
    for (let y = 0; y < 18; y++) { const half = Math.round(3 + y * 2.4); box(ctx, '#000000', 88 - half - 1, y + 1, half * 2 + 3, 1); for (let dx = -half; dx <= half; dx++) box(ctx, Math.floor((dx / half) * 6 + 60) % 2 ? '#FFFFFF' : [6, 0, 1], 88 + dx, y + 1, 1, 1); }
    box(ctx, '#000000', 40, 18, 97, 22); box(ctx, [7, 6, 3], 41, 19, 95, 20);
    for (let i = 0; i < 6; i++) { box(ctx, [5, 3, 0], 43 + i * 15.5 | 0, 21, 14, 16); box(ctx, [[2, 4, 7], [6, 3, 2], [2, 5, 2]][i % 3], 44 + i * 15.5 | 0, 22, 12, 14); disc(ctx, [7, 6, 4], (50 + i * 15.5) | 0, 27, 3); box(ctx, [3, 1, 0], (46 + i * 15.5) | 0, 32, 8, 3); } // landscapes, and in each a lady
    for (let dx = 40; dx < 137; dx++) { const h = 4 + Math.round(Math.abs(Math.sin(dx * 0.2)) * 4); box(ctx, '#000000', dx, 39, 1, h + 1); box(ctx, Math.floor(dx / 16) % 2 ? [6, 0, 1] : [7, 6, 1], dx, 39, 1, h); }
});
/** `speed` of the seats; the one that is `free` waits for somebody. */
export function drawCarousel(ctx, x, { light, time, lamps, speed = 1 }) {
    const top = GROUND - CAROUSEL.h;
    const c = paint(light);
    const mid = x + 88;
    box(ctx, '#000000', mid - 62, GROUND - 6, 125, 6); box(ctx, c([5, 3, 1]), mid - 61, GROUND - 5, 123, 5);
    box(ctx, '#000000', mid - 9, top + 40, 19, 82); for (let y = 0; y < 80; y++) for (let k = 0; k < 17; k++) if (k < 17) box(ctx, c(mod(k + Math.floor(time * 7 * speed) + (y >> 3), 8) < 4 ? [7, 6, 3] : [6, 1, 1]), mid - 8 + k, top + 41 + y, 1, 1);
    const seats = Array.from({ length: 14 }, (_, n) => ({ n, a: drawn(time) * 1.25 * speed + (n * Math.PI) / 7 })).sort((p, q) => Math.sin(p.a) - Math.sin(q.a));
    const out = 1 + speed * 0.42;
    const seat = ({ n, a }) => {
        const [x0, y0] = [mid + Math.cos(a) * 44, top + 40 + Math.sin(a) * 4];
        const [x1, y1] = [mid + Math.cos(a) * 44 * out * 1.18, top + 40 + 44 - speed * 6 + Math.sin(a) * 11];
        for (const d of [-3, 3]) line(ctx, c([5, 5, 6]), Math.round(x0 + d * 0.4), Math.round(y0), Math.round(x1 + d), Math.round(y1));
        const [sx, sy] = [Math.round(x1), Math.round(y1)];
        const guest = GUESTS[n % GUESTS.length];
        const coat = [[6, 1, 1], [1, 3, 6], [7, 6, 1], [1, 4, 1], [6, 3, 6]][n % 5];
        box(ctx, '#000000', sx - 5, sy + 3, 11, 4); box(ctx, c([5, 3, 1]), sx - 4, sy + 4, 9, 2);
        box(ctx, '#000000', sx - 4, sy - 5, 9, 9); box(ctx, c(coat), sx - 3, sy - 4, 7, 7);
        box(ctx, '#000000', sx - 3, sy - 12, 7, 8); box(ctx, c(guest.skin.base), sx - 2, sy - 10, 5, 5); box(ctx, c(guest.hair[0]), sx - 2, sy - 12, 5, 2);
        box(ctx, '#000000', sx + (Math.cos(a) > 0 ? -1 : 1), sy - 8, 1, 1);
        const kick = flip(time + n * 0.3, 3); for (const d of [-3, 2]) box(ctx, '#000000', sx + d - (kick ? 1 : 0), sy + 6, 2, 6);
    };
    seats.filter(({ a }) => Math.sin(a) < 0).forEach(seat);
    ctx.drawImage(crown(light), x, top);
    seats.filter(({ a }) => Math.sin(a) >= 0).forEach(seat);
    for (let i = 0; i < 16; i++) bulb(ctx, mid - 48 + i * 6, top + 18, i, time, lamps);
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) bulb(ctx, mid + s * Math.round(4 + i * 4.8), top + 1 + i * 2, i, time, lamps);
}

/** Light that falls out of a stall onto the way. */
const pool = plate(140, 20, (ctx) => ctx.lamp(() => { for (let y = 0; y < 20; y++) for (let x = 0; x < 140; x++) { const d = Math.hypot((x - 70) / 70, y / 20); if (d < 1 && dithered(x, y, (1 - d) * 0.75)) box(ctx, [7, 5, 2], x, y, 1, 1); } }));
export const drawPool = (ctx, x) => ctx.drawImage(pool(), Math.round(x) - 70, GROUND + 1);
