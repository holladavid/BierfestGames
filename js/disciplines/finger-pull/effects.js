import { painted } from '../../render/painted.js';
import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { drawn } from '../../render/phases.js';
import { box } from '../../render/woodwork.js';
import { occasion, poured } from '../../render/occasion.js';
import { drawFrontFigure } from '../../shared/athlete/front.js';
import { DIETER_LOOK } from '../../shared/athlete/looks.js';
import { GREENS, angel, billow, bubble, clink, heart, ironLiver, mug, nightcap, note, padlock, snoreBubble, sparks } from '../../shared/trickArt.js';
import { FLOOR, SEATS, STRAP, TABLE, ease, part, settle } from './stage.js';
import { BEATS, isPoker, showOf } from './trickPoses.js';
import { TRICKS } from './tricks.js';

// The pictures of the tricks that are not part of a pose (trickPoses.js). Everything is worked out from
// `age`, the seconds since the trick began. `at` is what drawSeated() has returned for each of the two:
// where head, mouth, hands, belt and fist are in this very frame.

const out = (side) => (side ? 1 : -1);
const flipping = (age, rate = 12) => Math.floor(age * rate) % 2;

/** A bubble beside a head, on the side where nobody sits. */
function says(ctx, text, side, { x, y }, color) {
    const width = text.length * 6 + 8;
    bubble(ctx, text, Math.round(side ? x + 8 : x - width - 8), Math.round(y), width, rgb(color));
}

/** Where the middle of a face is: `head` is the corner of it that the figure calls left. */
const faceOf = ({ mouth }) => ({ x: mouth.x, y: mouth.y - 4 });

// --- Behind the innkeeper: the mountains the yodeller needs --------------------------------------

const GOAT = [
    '.k.k.......',
    '.kkk.......',
    'kwkww......',
    'kwwww....w.',
    '.kwwwwwwww.',
    '..wwwwwwww.',
    '..wwwwwwww.',
    '..w.w..w.w.',
    '..k.k..k.k.'
];
const [ALPS_W, ALPS_H] = [116, 104];
const PEAKS = [[36, 92, 1.3], [80, 78, 1.15], [104, 56, 1.1], [10, 50, 1.2]]; // x, height, how steep

/** Painted scenery on a board, as every tent has some from the theatre evening. */
const paintAlps = (punk) => painted(ALPS_W, ALPS_H, (ctx) => {
    const ridge = (x) => Math.round(Math.max(...PEAKS.map(([px, h, steep]) => h - Math.abs(x - px) * steep)) + (x % 5 === 0 ? 1 : 0));
    for (let x = 1; x < ALPS_W - 1; x++) {
        const h = Math.max(24, ridge(x));
        const top = ALPS_H - h;
        const [px] = PEAKS.reduce((best, peak) => (peak[1] - Math.abs(x - peak[0]) * peak[2] > best[1] - Math.abs(x - best[0]) * best[2] ? peak : best));
        const lit = x < px;
        box(ctx, '#000000', x, top - 1, 1, h + 1);
        box(ctx, lit ? [4, 5, 6] : [3, 3, 5], x, top, 1, h);
        const snow = Math.max(0, h - 46 - ((x * 7) % 5) * 2);
        if (snow) box(ctx, lit ? '#FFFFFF' : [5, 6, 7], x, top, 1, Math.min(snow, 26));
        const meadow = 26 + Math.round(Math.sin(x * 0.12) * 4);
        box(ctx, [2, 5, 1], x, ALPS_H - Math.min(h, meadow), 1, meadow);
        box(ctx, [4, 6, 1], x, ALPS_H - Math.min(h, meadow), 1, 1);
    }
    for (const x of [6, 13, 58, 65, 72, 108]) { // firs
        for (let i = 0; i < 12; i++) box(ctx, i % 4 === 3 ? '#000000' : [0, 3, 1], x - (i >> 2) - (i % 4 >> 1), ALPS_H - 38 + i, 1 + ((i >> 2) + (i % 4 >> 1)) * 2, 1);
        box(ctx, [3, 1, 0], x, ALPS_H - 26, 1, 3);
    }
    GOAT.forEach((row, dy) => [...row].forEach((dot, dx) => { if (dot !== '.') box(ctx, dot === 'k' ? '#000000' : '#FFFFFF', 76 + dx, ALPS_H - 86 + dy, 1, 1); }));
    if (punk) for (let i = 0; i < 5; i++) box(ctx, i % 2 ? [1, 7, 4] : [7, 0, 5], 79 + i, ALPS_H - 87 - (i % 2 ? 2 : 1), 1, 3); // it is a fan
});
const ALPS = { mitzi: paintAlps(false), korbi: paintAlps(true) };

export function drawBehind(ctx, run) {
    for (const side of [0, 1]) {
        const show = showOf(run, side);
        if (show?.id !== 'yodel') continue;
        const up = ease(part(show.age, 0, 0.25)) - ease(part(show.age, 1.5, 1.85));
        const high = Math.round(ALPS_H * up);
        if (high < 1) continue;
        const canvas = (ALPS[run.players[side].look] ?? ALPS.mitzi)();
        const x = 160 - (ALPS_W >> 1);
        ctx.drawImage(canvas, 0, 0, ALPS_W, high, x, FLOOR - 4 - high, ALPS_W, high);
    }
}

// --- Between the innkeeper and the table: Dieter -------------------------------------------------

const DIETER = { x: 160, y: TABLE.top + 32, hides: 36 };

/** Are the two mugs in his hands? */
export const mugsAreGone = (run) => [0, 1].some((i) => {
    const show = showOf(run, i);
    return show?.id === 'regular' && show.age > 0.25 && show.age < 2.15;
});

/** He has been under there all the time. Two mugs stand about; that is two too many. */
export function drawBetween(ctx, run) {
    for (const side of [0, 1]) {
        const show = showOf(run, side);
        if (show?.id !== 'regular') continue;
        const { age } = show;
        const up = ease(part(age, 0.05, 0.4)) - ease(part(age, 1.75, 2.05));
        if (up <= 0) continue;
        const { toast } = BEATS;
        const meets = age >= toast && age < 1.2;
        const drinks = age >= 1.25 && age < 1.75;
        const apart = meets ? 6 : 13;
        const pose = {
            time: age, shadow: false, eyes: drinks ? 'shut' : flipping(age, 3) ? 'wink' : 'open', mouth: drinks ? 'oh' : 'grin', bob: meets ? flipping(age, 7) : 0,
            free: drinks ? { x: -3, y: -6 } : { x: -apart, y: -13 }, right: drinks ? { x: 14, y: 4 } : { x: apart, y: -13 }
        };
        ctx.save();
        ctx.beginPath();
        ctx.rect(110, 0, 100, TABLE.top);
        ctx.clip();
        const at = drawFrontFigure(ctx, DIETER_LOOK, DIETER.x, DIETER.y + Math.round((1 - up) * DIETER.hides), pose);
        if (age > 0.25) {
            if (meets) clink(ctx, DIETER.x, at.hand.y - 9, 0.22 + age - toast);
            else {
                mug(ctx, at.hand.x - 7, at.hand.y - 8);
                mug(ctx, at.right.x - 6, at.right.y - 8, { mirrored: true });
            }
        }
        ctx.restore();
        if (age > toast && age < 1.25) says(ctx, 'PROST!', 1, { x: DIETER.x + 8, y: 80 - flipping(age, 6) }, [6, 0, 1]);
    }
}

// --- In front of everybody -----------------------------------------------------------------------

/** A schnapps, or for the children something else that burns. The glass is empty before anybody has seen it. */
function schnapps(ctx, run, side, age, at) {
    const { drink, down, fire } = BEATS;
    const { x, y } = at.mouth;
    if (age < down && at.hand && occasion.kids) { // a chili, and it was called sweet
        const [gx, gy] = [at.hand.x - 2, at.hand.y - 9];
        const left = age < drink ? 9 : 3;
        for (const [grow, colour] of [[1, '#000000'], [0, [7, 1, 0]]]) for (let i = 0; i < left; i++) box(ctx, colour, gx + (i > 6 ? 1 : 0) - grow, gy + 8 - i - grow, (i < 2 ? 2 : 3) + grow * 2, 1 + grow * 2);
        box(ctx, [1, 5, 1], gx, gy + 8, 3, 3);
    } else if (age < down && at.hand) {
        const [gx, gy] = [at.hand.x - 2, at.hand.y - 8];
        box(ctx, '#000000', gx - 1, gy - 1, 7, 9);
        box(ctx, [6, 7, 7], gx, gy, 5, 7);
        if (age < drink) box(ctx, poured([7, 5, 1]), gx + 1, gy + 2, 3, 4);
    }
    if (age >= down && age < fire) { // and out it comes again
        const t = part(age, down, fire);
        const dir = out(side); // nobody sits over there
        const long = Math.round(Math.sin(Math.min(1, t * 1.25) * Math.PI) * 34);
        for (let i = 0; i < long; i++) {
            const half = Math.round(1 + (i / 34) * 7 - (i > long - 6 ? (i - long + 6) * 1.2 : 0)) + ((i + Math.floor(age * 24)) % 3 ? 0 : 1);
            if (half < 1) continue;
            const [fx, fy] = [x + dir * (5 + i), y - Math.round(i * 0.5)];
            box(ctx, [7, 1, 0], fx, fy - half, 1, half * 2);
            if (half > 2) box(ctx, [7, 4, 0], fx, fy - half + 2, 1, half * 2 - 3);
            if (half > 3 && i < long * 0.7) box(ctx, [7, 7, 2], fx, fy - 1, 1, half);
        }
        for (const ear of [-1, 1]) for (let i = 0; i < 4; i++) { // the kettle boils over
            const s = (t * 2 + i / 4) % 1;
            const size = 2 + Math.round(s * 4);
            box(ctx, i % 2 ? '#FFFFFF' : [5, 6, 6], x + ear * (11 + Math.round(s * 9)) - (size >> 1), y - 6 - Math.round(s * 14), size, size);
        }
    }
}

function hiccups(ctx, run, side, at) {
    const act = run.acts[side];
    if (act?.act !== 'hiccup') return;
    const age = run.time - act.at;
    if (age > 0.5) return;
    says(ctx, 'HIC!', side, { x: at.mouth.x + out(side) * 4, y: at.mouth.y - 14 - Math.round(age * 16) }, [7, 4, 0]);
    for (let i = 0; i < 3; i++) box(ctx, [5, 7, 7], at.mouth.x + out(side) * (4 + i * 5), at.mouth.y - 8 - i * 6 - Math.round(age * 26), 3 - (i >> 1), 3 - (i >> 1));
}

/** A heart takes the way over the table; at Zenzi's it is Gertrud who throws it. */
function flirt(ctx, run, side, age, at) {
    const [from, to] = [faceOf(at[side]), faceOf(at[1 - side])];
    if (run.players[side].look === 'zenzi') from.y -= 12;
    const starts = 0.12;
    if (age >= starts && age < BEATS.lands) {
        const t = part(age, starts, BEATS.lands);
        const size = t < 0.3 ? 1 : 2;
        heart(ctx, Math.round(from.x + (to.x - from.x) * t) - 3 * size, Math.round(from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * 22) - 3 * size, { size });
        for (let i = 1; i < 4; i++) { // a trail of glitter
            const s = Math.max(0, t - i * 0.12);
            box(ctx, i % 2 ? [7, 5, 6] : [7, 7, 3], Math.round(from.x + (to.x - from.x) * s), Math.round(from.y + (to.y - from.y) * s - Math.sin(s * Math.PI) * 22) + (i % 2) * 3, 2, 2);
        }
    }
    const since = age - BEATS.lands;
    if (since < 0) return;
    sparks(ctx, to.x, to.y, since);
    for (let i = 0; i < 5; i++) {
        const t = since * 0.9 - i * 0.14;
        if (t < 0 || t > 1) continue;
        heart(ctx, Math.round(to.x - 3 + (i - 2) * 9 + Math.sin(t * 8 + i) * 3), Math.round(to.y - 12 - t * 30), { big: t < 0.6 });
    }
    if (since > 0.1 && since < 0.95) says(ctx, 'AWWW...', 1 - side, { x: to.x, y: to.y - 20 - flipping(age, 4) }, [7, 1, 4]);
}

const PUFFS = 16;
/** Under the table and up on the other side: it knows the way. */
function cloud(ctx, run, side, age, at) {
    const dir = -out(side);
    const starts = { x: SEATS[side] - dir * 9, y: FLOOR - 17 };
    const face = faceOf(at[1 - side]);
    const fades = part(age, 1.75, 2.25);
    const puffs = [];
    for (let i = 0; i < PUFFS; i++) {
        const t = part(age, 0.12 + i * 0.03, BEATS.arrives + 0.16 + i * 0.03);
        if (t <= 0) continue;
        // it billows up on both sides of the face, so that there is somebody to feel sorry for
        const rises = (age * 0.55 + i * 0.381) % 1;
        const wide = i % 4 === 0 ? 0 : i % 2 ? 1 : -1;
        const goal = { x: face.x + (wide ? wide * (17 + Math.sin(rises * 5 + i) * 4) : (i - 6) * 1.6), y: face.y + (wide ? 28 - rises * 40 : 24 + (i % 3) * 3) };
        const x = starts.x + (goal.x - starts.x) * t;
        const y = starts.y + (goal.y - starts.y) * t ** 3 - Math.sin(t * Math.PI) * -6;
        const r = Math.round((2 + Math.min(1, t * 2) * (4 + ((i * 5) % 4)) * (t < 1 || !wide ? 1 : 1.3 - rises * 0.8)) * (1 - fades));
        if (r > 0) puffs.push({ x: Math.round(x), y: Math.round(y - fades * 12), r });
    }
    billow(ctx, puffs);
    if (age > 0.12 && age < 0.9) bubble(ctx, 'PFFFRT!', SEATS[side] + (side ? -58 : 12), 140 - flipping(age, 18), 46, rgb([3, 5, 1]));
    if (age < 1.2) for (let i = 0; i < 3; i++) { // and the stool gets some of it, too
        const t = (age * 2 + i / 3) % 1;
        box(ctx, GREENS[2 - (i % 2)], starts.x - dir * Math.round(t * 16), starts.y + 4 - Math.round(t * 6) + i * 3, 4 - Math.round(t * 2), 2);
    }
}

const TEDDY = [
    '.kk..kk.',
    'kBBkkBBk',
    'kBBBBBBk',
    'kBkBBkBk',
    '.kBYYBk.',
    '.kkBBkk.',
    'kBBYYBBk',
    'kkBYYBkk',
    '.kBBBBk.',
    '.kBkkBk.',
    '.kk..kk.'
];

function nap(ctx, run, side, age, at) {
    const { nap: seconds } = TRICKS.sleeper;
    const face = faceOf(at);
    const corner = { x: Math.round(face.x - 7), y: Math.round(at.mouth.y - 10) };
    if (age >= seconds) { // the cap goes its own way
        const t = age - seconds;
        nightcap(ctx, corner.x + out(side) * Math.round(t * 60), Math.round(corner.y - 14 - t * 70 + t * t * 120), flipping(age));
        sparks(ctx, face.x, face.y, t);
        if (t < 0.5) says(ctx, 'HUH?!', side, { x: face.x, y: face.y - 8 }, [4, 6, 7]);
        return;
    }
    nightcap(ctx, corner.x, corner.y - Math.round((1 - ease(part(age, 0, 0.25))) * 34));
    const size = Math.round(2 + (Math.sin(age * 5) * 0.5 + 0.5) * 5);
    snoreBubble(ctx, Math.round(face.x + 4 + size), Math.round(face.y + 2), size);
    padlock(ctx, Math.round(at.fist.x - out(side) * 14), STRAP - 2, age); // held is held
    if (at.hand) TEDDY.forEach((row, dy) => [...row].forEach((dot, dx) => {
        if (dot !== '.') box(ctx, { k: '#000000', B: [5, 3, 1], Y: [7, 5, 3] }[dot], at.hand.x - 4 + dx, at.hand.y - 6 + dy, 1, 1);
    }));
    ctx.fillStyle = '#FFFFFF';
    [7, 8, 12].forEach((font, i) => {
        ctx.font = `bold ${font}px monospace`;
        drawText(ctx, 'Z', Math.round(face.x + out(side) * (16 + i * 6)) - 2, Math.round(face.y - 10 - i * 9 - flipping(age + i * 0.1, 4) * 2));
    });
}

/** The reason why Hias and his neighbours have never overslept. */
export function drawCowbell(ctx, x, y, swing) {
    const [bx, by] = [Math.round(x) - 5 + swing * 2, Math.round(y)];
    box(ctx, '#000000', bx + 2, by - 3, 7, 4);
    box(ctx, [5, 2, 0], bx + 3, by - 2, 5, 2);
    for (let i = 0; i < 9; i++) {
        const half = 3 + (i >> 2);
        box(ctx, '#000000', bx + 5 - half - 1, by + i, half * 2 + 3, 2);
        box(ctx, i === 8 ? [5, 3, 0] : [7, 5, 0], bx + 5 - half, by + i, half * 2 + 1, 1);
        box(ctx, [7, 7, 3], bx + 6 - half, by + i, 1, 1);
    }
    box(ctx, '#000000', bx + 4 - swing * 3, by + 10, 3, 3);
    for (const [dx, dy, w, h] of swing ? [[-9, 1, 4, 1], [-8, 6, 4, 1], [15, 1, 4, 1], [14, 6, 4, 1]] : [[-7, -3, 1, 4], [-9, 4, 4, 1], [16, -3, 1, 4], [14, 4, 4, 1]]) box(ctx, [7, 7, 3], bx + dx, by + dy, w, h);
}

const VOICE = { korbi: [[1, 7, 4], [7, 0, 5], [7, 7, 0]], mitzi: [[7, 7, 7], [4, 6, 7], [7, 6, 1]] };

function yodel(ctx, run, side, age, at) {
    if (age > 1.4) return;
    const { look } = run.players[side];
    const colours = VOICE[look] ?? VOICE.mitzi;
    const dir = -out(side);
    const { x, y } = at.mouth;
    for (let i = 0; i < 5; i++) { // straight across the table
        const radius = 8 + ((age * 130 + i * 22) % 110);
        if (radius > age * 260 + 8) continue;
        const c = colours[i % 3];
        const high = Math.min(24, Math.round(radius * 0.45));
        for (let dy = -high; dy <= high; dy++) box(ctx, c, Math.round(x + dir * Math.sqrt(radius * radius - dy * dy)), y - 2 + dy, 2, 1);
    }
    for (let i = 0; i < 5; i++) {
        const t = (age * 0.8 + i / 5) % 1;
        note(ctx, Math.round(x + dir * (10 + t * 90)), Math.round(y - 14 - Math.sin(t * Math.PI) * 26), rgb(colours[(i + 1) % 3]));
    }
    [0.45, 0.8, 1.1].forEach((starts, i) => { // the echo is smaller every time
        if (age < starts || age > starts + 0.3) return;
        const text = ['HOLLA-DI-HO!', 'LA-DI-HO!', 'HO!'][i];
        const width = text.length * 6 + 8;
        bubble(ctx, text, 160 + i * 14 - (width >> 1), 72 + i, width, rgb([3, 4, 6]));
    });
}

/** A pair of braces, a good deal longer than they were meant to be. */
function braces(ctx, a, b) {
    const steps = Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y), 1));
    [['#000000', 1], [[7, 1, 1], 0]].forEach(([colour, rim]) => {
        for (let i = 0; i <= steps; i++) {
            const [x, y] = [Math.round(a.x + ((b.x - a.x) * i) / steps), Math.round(a.y + ((b.y - a.y) * i) / steps)];
            box(ctx, colour, x - rim, y - rim, 2 + rim * 2, 2 + rim * 2);
        }
    });
}

/** Not yet! Somebody has got hold of the braces. */
function saved(ctx, run, side, age, at) {
    const dir = out(side);
    const { flies } = BEATS;
    const back = { x: at.mouth.x + dir * 8, y: at.mouth.y + 6 };
    const heaves = Math.round(Math.sin(age * 26) * 1.5);
    const from = { x: SEATS[side] + dir * 74, y: 30 };
    const holds = { x: SEATS[side] + dir * 30, y: 84 };
    if (age < flies) {
        const t = settle(part(age, 0, 0.18));
        const x = Math.round(from.x + (holds.x - from.x) * t + (t === 1 ? dir * heaves : 0));
        const y = Math.round(from.y + (holds.y - from.y) * t);
        if (t === 1) for (const dy of [0, 7]) braces(ctx, { x: back.x, y: back.y + dy }, { x: x - dir * 9, y: y + 11 + dy });
        angel(ctx, x - 20, y - 4, flipping(age, 16) === 1, 2);
        for (let i = 0; i < 3; i++) box(ctx, [3, 6, 7], x + [-22, 20, -14][i], y + 2 + Math.floor((age * 34 + i * 6) % 16), 2, 3);
        if (t === 1 && age < 1) says(ctx, 'NOT YET!', side, { x: holds.x - dir * 16, y: 62 + flipping(age, 8) }, [4, 5, 7]);
        return;
    }
    const t = age - flies; // that was enough for tonight
    angel(ctx, Math.round(holds.x + dir * t * 40) - 10, Math.round(holds.y - t * 130), flipping(age, 9) === 1);
    if (t < 0.6) says(ctx, 'PHEW!', side, { x: holds.x, y: holds.y - 4 - t * 60 }, [4, 5, 7]);
}

/** Four cards, and nothing in the face that has to do with them. */
function cards(ctx, side, { hand }) {
    if (!hand) return;
    for (let i = 0; i < 4; i++) {
        const [x, y] = [hand.x - 8 + i * 4, hand.y - 11 + Math.abs(i * 2 - 3)];
        box(ctx, '#000000', x - 1, y - 1, 8, 12);
        box(ctx, '#FFFFFF', x, y, 6, 10);
        box(ctx, i % 2 ? '#000000' : [6, 0, 1], x + 1, y + 1, 2, 3);
        if (i === 3) box(ctx, [6, 0, 1], x + 2, y + 5, 3, 3);
    }
}

function clang(ctx, run, side, age, at) {
    const { x, y } = at.belt;
    const { mouth } = at;
    const drop = Math.round((1 - part(age, 0, 0.14)) * 40);
    ironLiver(ctx, x - 14, y - 16 - drop, { shine: (age - 0.35) / 0.6 });
    sparks(ctx, x, y - 10, age - 0.14);
    if (age > 0.14 && age < 1.2) says(ctx, 'CLANG!', side, { x: mouth.x + out(side) * 2, y: mouth.y - 24 - flipping(age, 6) }, [4, 4, 5]);
}

/** `at`: what drawSeated() has returned for the two of them. */
export function drawInFront(ctx, run, at) {
    [0, 1].forEach((side) => {
        if (isPoker(run, side)) cards(ctx, side, at[side]);
        hiccups(ctx, run, side, at[side]);
        const show = showOf(run, side);
        if (!show) return;
        const { id, age } = show;
        if (id === 'charmer') flirt(ctx, run, side, age, at);
        else if (id === 'fart') cloud(ctx, run, side, age, at);
        else ({ turbo: schnapps, sleeper: nap, yodel, lucky: saved, liver: clang })[id]?.(ctx, run, side, age, at[side]);
    });
}

/** How far the strap hangs down: a heart has no use for it. */
export function sagOf(run) {
    const age = [0, 1].map((i) => showOf(run, i)).find((show) => show?.id === 'charmer')?.age ?? -1;
    return age < BEATS.lands ? 0 : Math.round(7 * (1 - part(age, 1.1, 1.5)));
}

/** Who holds the strap alone while the other one has both hands in the air, or null. */
export function aloneAt(run) {
    const side = [0, 1].find((i) => showOf(run, i)?.id === 'yodel' && drawn(run.time - run.shows[i].at) <= TRICKS.yodel.startles + 0.1);
    return side ?? null;
}
