import { box } from '../../../render/woodwork.js';
import { drawFrontFigure } from '../../../shared/athlete/front.js';
import { getLook } from '../../../shared/athlete/looks.js';
import { GOLD, ROOM } from './Wheat.js';
import { FEET, PANEL, ball, boards, drawPanel, inside, shelf, valance } from './panel.js';

// The wheat beer stand from the inside: whoever drinks, and beside them what one really wants to see.

const flip = (time, pace) => Math.floor(time * pace) % 2;
// --- The glass ---------------------------------------------------------------------------------------------------

const BIG = { long: 61, wide: 1 }, SMALL = { long: 24, wide: 0.42 };
const FURTHEST = 2.05;          // rad, with the foot well above the lip
const STEPS = 48;
const IN = 0.08;                // the thick bottom

/** Half as wide as it is there, `s` from the foot (0) to the lip (1): narrow in the waist, wide at the shoulder. */
const halfAt = (s) => (s < 0.07 ? 10 : s < 0.3 ? 7 : 7 + 6 * Math.sin(Math.min(1, (s - 0.3) / 0.42) * Math.PI * 0.5) - Math.max(0, s - 0.84) * 14);

/** The points of a glass, `angle` rad away from the mouth: [x, y, s, v] from the corner of the lip that is at the mouth. */
function pointsAt(angle, { long, wide }) {
    const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
    const reach = long + 16;
    const list = [];
    for (let y = -reach; y <= reach; y++) for (let x = -reach; x <= reach; x++) {
        const s = 1 - (x * sin + y * cos) / long;
        if (s < 0 || s > 1) continue;
        const v = x * cos - y * sin - halfAt(1) * wide;
        if (Math.abs(v) <= halfAt(s) * wide) list.push([x, y, s, v]);
    }
    return list;
}

const glasses = new Map();
/** All of a glass at an angle, and the points in it where beer can be, the lowest first. */
function glassAt(angle, size) {
    const step = Math.max(0, Math.min(STEPS, Math.round((angle / FURTHEST) * STEPS)));
    const key = `${size.long} ${step}`;
    if (!glasses.has(key)) {
        const all = pointsAt((step / STEPS) * FURTHEST, size);
        glasses.set(key, { all, beer: all.filter(([, , s, v]) => s > IN && Math.abs(v) < halfAt(s) * size.wide - 1.4).sort((a, b) => b[1] - a[1]) });
    }
    return glasses.get(key);
}

/** The y up to which so much beer reaches. */
const levelAt = (angle, left, size) => {
    const { beer } = glassAt(angle, size);
    return left > 0 ? beer[Math.min(beer.length - 1, Math.floor(beer.length * left * 0.82))][1] : 999;
};

const pours = [];
/** From what angle on beer comes out of a glass that is still so full. */
function poursAt(left) {
    const n = Math.max(1, Math.round(left * 20));
    if (pours[n] === undefined) {
        pours[n] = FURTHEST - 0.34;
        for (let step = 0; step <= STEPS; step++) {
            if (levelAt((step / STEPS) * FURTHEST, n / 20, BIG) > 0) continue;
            pours[n] = Math.min(pours[n], (step / STEPS) * FURTHEST);
            break;
        }
    }
    return pours[n];
}

/** The rules know a tilt from 0 to 1, the picture needs the angle at which that is true. */
function angleOf({ tilt, need, left }) {
    const at = poursAt(left);
    return tilt <= need ? (tilt / need) * at : at + Math.min(1, (tilt - need) / ROOM) * 0.34;
}

const CLEAR = [6, 7, 7], RIM = [4, 5, 6], EMPTY = [3, 4, 5];

/** A glass at (x, y), row by row in as few boxes as possible. */
function drawGlass(ctx, x, y, { angle, left, foam, size }) {
    const { all } = glassAt(angle, size);
    const level = Math.max(levelAt(angle, left, size), -1);
    const small = size === SMALL;
    let run = null;
    const flush = () => { if (run) box(ctx, run.colour, x + run.x, y + run.y, run.w, 1); };
    const colourAt = (py, s, v) => {
        const edge = halfAt(s) * size.wide - Math.abs(v);
        if (s < IN) return CLEAR;
        if (edge < (small ? 0.8 : 1.4)) return v < 0 ? CLEAR : RIM;
        if (py < level - foam) return !small && v < 0 && edge < 3.6 ? RIM : EMPTY;
        if (py < level) return '#FFFFFF';
        if (small) return [7, 5, 0];
        return v < 0 && edge < 4 ? [7, 7, 3] : v > 5 ? [6, 4, 0] : [7, 5, 0];
    };
    for (const [px, py, s, v] of all) {
        const colour = colourAt(py, s, v);
        if (run && run.y === py && run.x + run.w === px && String(run.colour) === String(colour)) { run.w++; continue; }
        flush();
        run = { x: px, y: py, w: 1, colour };
    }
    flush();
    return level;
}

// --- Inside ---------------------------------------------------------------------------------------------------------

/** What one really wants to see, from much closer: a window beside whoever drinks. */
export const LENS = { x: PANEL.x + 68, y: PANEL.y + 17, w: 106, h: 90 };
export const MOUTH = { x: LENS.x + 40, y: LENS.y + 47 };

const stand = inside((ctx) => {
    boards(ctx, [[4, 2, 0], [6, 4, 1]]);
    for (const y of [40, 72]) shelf(ctx, y, 17, (c, x, base, n) => {
        for (let i = 0; i < 20; i++) {
            const half = Math.round(halfAt(1 - i / 20) * 0.4);
            box(c, '#000000', x - half - 1, base - 20 + i, half * 2 + 3, 1);
            box(c, i < 4 ? '#FFFFFF' : n % 4 === 2 ? [5, 6, 7] : [7, 5, 0], x - half, base - 20 + i, half * 2 + 1, 1);
        }
    });
    valance(ctx, [[1, 3, 7], [7, 7, 7]]);
    box(ctx, '#000000', 0, PANEL.h - 17, PANEL.w, 17);
    box(ctx, [6, 4, 2], 0, PANEL.h - 16, PANEL.w, 4);
    for (let y = PANEL.h - 11; y < PANEL.h; y++) for (let x = 0; x < PANEL.w; x++) box(ctx, (Math.floor((x + y) / 9) + Math.floor((x - y + 300) / 9)) % 2 ? [2, 4, 7] : '#FFFFFF', x, y, 1, 1);
});

/** A face from the side: how far it reaches at which height, from the mouth. */
const PROFILE = [[-48, -15], [-38, -10], [-31, -13], [-25, -8], [-16, 2], [-11, 4], [-7, -5], [-4, -2], [-2, 0], [0, -4], [2, -1], [5, -2], [9, -7], [14, -3], [20, -3], [26, -8], [32, -20], [44, -24]];
function reachAt(dy) {
    const i = Math.max(1, PROFILE.findIndex(([at]) => at >= dy));
    const [[y0, x0], [y1, x1]] = [PROFILE[i - 1], PROFILE[i]];
    return Math.round(x0 + ((x1 - x0) * (1 - Math.cos((Math.PI * (dy - y0)) / (y1 - y0)))) / 2);
}

/** `rules`: whether it `flows`, how much is `left`, and how long somebody is `stunned`; `froth`: what the moustache is made of. */
export function drawFace(ctx, look, rules, time, froth = ['#FFFFFF', [5, 6, 7]]) {
    const { x: lipX, y } = MOUTH;
    const { base, shade, cheek: red } = look.skin;
    const [hair, dark] = look.hair;
    const sneezes = rules.stunned > 0;
    const drinks = rules.flows;
    const age = 1.05 - rules.stunned;
    const x = lipX - (sneezes ? Math.round(Math.sin(Math.min(1, age * 5) * Math.PI) * 6) : 0);
    const lady = look.body !== 'lederhosen';
    const left = LENS.x - 8;
    for (let dy = -47; dy <= 43; dy++) {
        const to = x + reachAt(dy);
        box(ctx, '#000000', left, y + dy, to - left + 1, 1);
        box(ctx, base, left, y + dy, to - left, 1);
        if (dy > 24) box(ctx, shade, left, y + dy, Math.max(0, to - left - 9 + (dy % 2) * 2), 1);
        if (dy > -18 && dy < -7) box(ctx, red, to - 6, y + dy, 6, 1);
    }
    box(ctx, shade, x - 4, y - 8, 2, 2);        // a nostril
    // the cheek is full, or it is only warm
    const full = drinks ? 8 + flip(time, 7) * 2 : 6;
    ball(ctx, red, x - 25, y + 2, full, shade);
    if (drinks) box(ctx, base, x - 28, y - 3, 4, 2);
    // hair, and what else grows there
    for (let dy = -47; dy < (lady ? 40 : -2); dy++) {
        const wide = lady ? 6 + Math.round(Math.sin(dy * 0.35) * 2) : 4 + (dy % 3 ? 1 : 0);
        if (look.style !== 'bald' || lady) box(ctx, dy % 4 ? hair : dark, left, y + dy, wide + 8, 1);
    }
    if (look.style !== 'bald') for (let i = 0; i < 30; i++) box(ctx, i % 4 ? hair : dark, left + i, y - 47, 1, 7 - Math.round(i * 0.12) + (i % 3));
    if (look.beard === 'full') for (let dy = 5; dy < 40; dy++) {
        const to = x + reachAt(dy) + (dy > 8 ? 3 : 0);
        const from = Math.max(left, to - 12 - dy * 2);
        box(ctx, '#000000', from, y + dy, to - from + 1, 1);
        box(ctx, (dy + (dy >> 2)) % 4 ? hair : dark, from, y + dy, to - from - (dy % 3), 1);
    }
    if (look.beard) for (let i = 0; i < 17; i++) box(ctx, i % 4 ? hair : dark, x - 19 + i, y - 6 + (i < 5 ? 2 : 0), 1, 5);
    if (lady) box(ctx, [7, 6, 0], left + 13, y + 6 + flip(time, 3), 3, 4); // an earring
    box(ctx, lady ? [7, 1, 2] : [6, 2, 2], x - 9, y - 2, 7, 2);
    box(ctx, lady ? [7, 1, 2] : [6, 2, 2], x - 9, y + 2, 7, 2);
    box(ctx, '#000000', x - 10, y, 8, drinks ? 2 : 1);
    // the eye watches the foam
    const [ex, ey] = [x - 25, y - 28];
    if (sneezes) for (let i = 0; i < 5; i++) { box(ctx, '#000000', ex + i * 2, ey - 1 + i, 3, 2); box(ctx, '#000000', ex + i * 2, ey + 8 - i, 3, 2); }
    else if (look.glasses === 'shades') { box(ctx, '#000000', left, ey, 34, 2); box(ctx, '#000000', ex - 3, ey, 15, 10); box(ctx, [4, 5, 7], ex, ey + 2, 4, 2); }
    else {
        box(ctx, '#000000', ex - 1, ey - 1, 12, 11);
        box(ctx, '#FFFFFF', ex, ey, 10, 9);
        box(ctx, '#000000', ex + 6, ey + (drinks ? 4 : 2), 4, 5);
        box(ctx, '#FFFFFF', ex + 7, ey + (drinks ? 5 : 3), 1, 1);
        if (lady) { box(ctx, look.accent && look.glasses ? look.accent : [3, 4, 7], ex, ey, 10, 3); for (const d of [2, 6, 10]) box(ctx, '#000000', ex + d, ey - 3, 1, 3); }
        if (look.glasses) { const c = look.glasses === 'heart' ? [7, 1, 4] : [2, 2, 2]; for (const [dx, dy, w, h] of [[-4, -4, 18, 2], [-4, 11, 18, 2], [-4, -4, 2, 17], [12, -4, 2, 17], [-16, 1, 12, 2]]) box(ctx, c, ex + dx, ey + dy, w, h); }
    }
    box(ctx, hair, ex - 1, ey - 8 - (sneezes || drinks ? 2 : 0), 14, 3);
    box(ctx, dark, ex - 1, ey - 6 - (sneezes || drinks ? 2 : 0), 14, 1);
    if (rules.left < 0.96 || sneezes) for (const [dx, r] of [[-11, 2], [-7, 2], [-3, 2]]) ball(ctx, froth[0], x + dx, y - 5, r, froth[1]); // whoever drinks wheat beer has a moustache
}

/** ACHOO: foam, all over the place. */
function drawSneeze(ctx, age) {
    for (let i = 0; i < 34; i++) {
        const a = age * (1.3 + (i % 5) * 0.25);
        if (a > 1.1) continue;
        box(ctx, i % 4 ? '#FFFFFF' : [7, 7, 3], Math.round(MOUTH.x + 2 + a * (24 + ((i * 13) % 46))), Math.round(MOUTH.y - 9 + ((i % 9) - 4) * a * 9 + a * a * 16), 2 + (i % 2), 2 + (i % 2));
    }
}

function drawLens(ctx, look, rules, time) {
    const { x, y, w, h } = LENS;
    box(ctx, '#000000', x - 3, y - 3, w + 6, h + 6);
    box(ctx, [7, 6, 1], x - 2, y - 2, w + 4, h + 4);
    box(ctx, [5, 3, 0], x - 1, y - 1, w + 2, h + 2);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    box(ctx, [1, 3, 5], x, y, w, h);
    for (let i = 0; i < 6; i++) box(ctx, [1, 2, 4], x, y + 14 + i * 14, w, 7);
    drawFace(ctx, look, rules, time);
    const angle = angleOf(rules);
    const shakes = rules.stunned > 0 ? flip(time, 16) : 0;
    const level = drawGlass(ctx, MOUTH.x - 1 + shakes, MOUTH.y + 1, { angle, left: rules.left, foam: 5 + Math.round(Math.max(0, (rules.tilt - rules.need) / ROOM) * 6), size: BIG });
    const { beer } = glassAt(angle, BIG);
    for (let i = 0; i < 9; i++) { // it never stops rising, whichever way that is
        const at = beer[Math.floor(((i * 0.618 + time * 0.09) % 1) * beer.length * rules.left * 0.8)];
        if (at && at[1] > level + 4) box(ctx, [7, 7, 5], MOUTH.x + at[0], MOUTH.y + at[1] - (Math.floor(time * 20 + i * 7) % 4), 1, 1);
    }
    if (rules.flows) for (let i = 0; i < 3; i++) box(ctx, i === flip(time, 9) ? [7, 7, 4] : [7, 5, 0], MOUTH.x - 3 - i * 2, MOUTH.y + (i >> 1), 3, 2);
    if (rules.stunned > 0) drawSneeze(ctx, 1.05 - rules.stunned);
    ctx.restore();
}

/** How far it is tipped, and how far it may be. */
function drawGauge(ctx, rules) {
    const [x, y, h] = [PANEL.x + PANEL.w - 13, LENS.y, LENS.h];
    const row = (tilt) => Math.round(y + h - (Math.max(0, Math.min(1.05, tilt)) / 1.05) * h);
    const [far, near] = [row(rules.need + ROOM), row(rules.need)];
    box(ctx, '#000000', x - 2, y - 3, 9, h + 6);
    box(ctx, [1, 1, 1], x - 1, y - 2, 7, h + 4);
    box(ctx, [5, 0, 0], x, y, 5, far - y);
    const gold = row(rules.need + ROOM * GOLD); // up there it runs as fast as it can
    box(ctx, rules.flows ? [2, 7, 2] : [1, 5, 1], x, gold, 5, near - gold);
    box(ctx, rules.gushes ? '#FFFFFF' : [7, 6, 0], x, far, 5, gold - far);
    const mark = row(rules.tilt);
    box(ctx, '#000000', x - 5, mark - 2, 14, 5);
    box(ctx, '#FFFFFF', x - 4, mark - 1, 12, 3);
}

/** Everything that has to be worked out before anybody drinks. */
export function prepareWheat() {
    poursAt(1);
    for (let step = 0; step <= STEPS; step++) glassAt((step / STEPS) * FURTHEST, SMALL);
}

/** `run` is a FairRun at this station with the glass in the hand. */
export function drawWheat(ctx, run, { time, lamps }) {
    const { rules } = run.runner.station;
    const look = getLook(run.player.look);
    drawPanel(ctx, { picture: stand, age: rules.age, time, lamps, clipped: () => {
        const sneezes = rules.stunned > 0;
        const drinks = rules.flows;
        const at = drawFrontFigure(ctx, look, PANEL.x + 33, FEET - 6, {
            time, bob: sneezes ? flip(time, 14) * 2 : 0, right: { x: 13, y: drinks ? -9 : -4 }, free: { x: -14, y: 22 },
            eyes: sneezes ? 'strain' : 'mug', mouth: sneezes ? 'blow' : 'flat', gulp: drinks ? { at: (time * 2.6) % 1 } : null, belly: Math.round((1 - rules.left) * 4), flush: 1
        });
        const lean = Math.min(1.5, angleOf(rules));
        const lip = sneezes ? { x: at.mouth.x + 5, y: at.mouth.y + 1 } : { x: at.mouth.x + 2, y: at.mouth.y };
        drawGlass(ctx, Math.round(lip.x), Math.round(lip.y), { angle: lean, left: rules.left, foam: 3, size: SMALL });
        if (at.right) { // and the fingers round it
            const [hx, hy] = [Math.round(lip.x + Math.sin(lean) * 13 + Math.cos(lean) * 4), Math.round(lip.y + Math.cos(lean) * 13 - Math.sin(lean) * 4)];
            box(ctx, '#000000', hx - 3, hy - 3, 8, 7);
            box(ctx, look.skin.base, hx - 2, hy - 2, 6, 5);
            box(ctx, look.skin.shade, hx - 2, hy, 6, 1);
        }
        drawLens(ctx, look, rules, time);
        drawGauge(ctx, rules);
    } });
}
