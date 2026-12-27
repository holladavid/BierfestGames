import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { view } from '../../render/view.js';
import { box } from '../../render/woodwork.js';
import { drawFrontFigure } from '../../shared/athlete/front.js';
import { DIETER_LOOK, getLook } from '../../shared/athlete/looks.js';
import { drawTheHen } from '../../shared/tent/tableLife.js';
import { angel, billow, bubble, heart, ironLiver, nightcap, note, snoreBubble, sparks } from '../../shared/trickArt.js';
import { BEATS, arrives, ease, part, pulled, showOf } from './acts.js';
import { drawPulledMat } from './board.js';
import { MIDDLE, TOP, project } from './perspective.js';
import { MATS } from './Table.js';
import { coloursOf, drawCap } from './things.js';

// What comes with the tricks: Dieter, the hen, the angel, what somebody has had for lunch. All of it is worked out
// from the seconds since the trick began (acts.js). `at` is what drawCast() has returned: where mouth and hand
// of whoever flicks are in this very frame.

const CLOTH = 113;                  // where the front tables of the tent begin

const flip = (t, rate) => Math.floor(t * rate) % 2;
const mixed = (a, b, p) => a + (b - a) * p;

/** A bubble beside a head, to the right of it unless `left`. */
function says(ctx, text, x, y, colour, left = false) {
    const width = text.length * 6 + 8;
    bubble(ctx, text, Math.round(left ? x - width - 9 : x + 10), Math.round(y), width, rgb(colour));
}

// --- The regular: Dieter and his walking stick -----------------------------------------------------------

/** Where the mat is just now that he has hooked: metres from its place. */
const shiftOf = ({ dx, dz, age }) => { const p = Math.max(0, pulled(age)); return [dx * p, dz * p]; };

/** A stick with a crook, from the hand to the mat. */
function stick(ctx, from, to) {
    const steps = Math.ceil(Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y), 1));
    for (const [colour, rim] of [['#000000', 1], [[5, 3, 1], 0]]) {
        for (let i = 0; i <= steps; i++) box(ctx, colour, Math.round(mixed(from.x, to.x, i / steps)) - rim, Math.round(mixed(from.y, to.y, i / steps)) - rim, 2 + rim * 2, 2 + rim * 2);
    }
    for (let i = 1; i < 4; i++) { // little badges of where he has been, all of them breweries
        const p = 0.12 + i * 0.1;
        box(ctx, i % 2 ? [7, 6, 1] : [6, 6, 7], Math.round(mixed(from.x, to.x, p)), Math.round(mixed(from.y, to.y, p)), 2, 2);
    }
    const dir = Math.sign(to.x - from.x) || 1;
    for (const [dx, dy, w, h] of [[0, -4, 3, 6], [dir * 2, -6, 4, 3], [dir * 5, -5, 3, 5]]) box(ctx, '#000000', to.x + dx - 1, to.y + dy - 1, w + 2, h + 2);
    for (const [dx, dy, w, h] of [[0, -4, 3, 6], [dir * 2, -6, 4, 3], [dir * 5, -5, 3, 5]]) box(ctx, [5, 3, 1], to.x + dx, to.y + dy, w, h);
}

/** He stands at the corner of the table where nobody looks, on the side of the mat. */
function dieter(ctx, show) {
    const { age, mat } = show;
    const out = MATS[mat].x > 0.15 ? 1 : -1;
    const here = ease(part(age, 0, 0.4)) - ease(part(age, 2.4, 2.8));
    if (here <= 0) return;
    const works = age > 0.45 && age < 2.4;
    const tugs = BEATS.tugs.some((at) => age >= at && age < at + 0.16);
    const walks = !works && flip(age, 10);
    const x = Math.round(MIDDLE + out * (76 + (1 - here) * 74)) + (tugs ? out * 3 : 0);
    const inner = { x: 13, y: works ? 4 : -2 }; // the hand on the side of the table has the stick
    const outer = { x: 14, y: 13 };
    const at = drawFrontFigure(ctx, DIETER_LOOK, x, TOP + 32, {
        time: age, shadow: false, sway: works ? -out * 3 : 0, bob: tugs || walks ? 1 : 0,
        eyes: tugs ? 'strain' : age < 0.5 || age > 1.45 ? 'side' : 'wide', mouth: tugs ? 'grit' : age > 1.45 ? 'kiss' : 'smirk',
        free: out > 0 ? { x: -inner.x, y: inner.y } : { x: -outer.x, y: outer.y }, right: out > 0 ? outer : inner
    });
    const hand = out > 0 ? at.hand : at.right;
    const tip = tipOf(show, out);
    show.hold.from = hand;
    show.hold.to = works ? tip : { x: hand.x - out * 7, y: hand.y - 26 };
    if (age > 1.4 && age < 2.5) for (let i = 0; i < 2; i++) { // he has seen nothing
        const t = (age * 0.9 + i * 0.5) % 1;
        note(ctx, Math.round(x + out * (12 + t * 14)), Math.round(at.mouth.y - 4 - t * 16), rgb(i ? [7, 6, 1] : [7, 7, 7]));
    }
}
function tipOf(show, out) {
    const { x, z, r } = MATS[show.mat];
    const [dx, dz] = shiftOf(show);
    const tip = project(x + dx + out * r * 0.8, z + dz);
    return { x: Math.round(tip.x), y: Math.round(tip.y) };
}
/** Over the heads of everybody else's caps. */
function hooks(ctx, show) {
    const { age, mat, hold } = show;
    if (!hold.from || age >= 2.8) return;
    stick(ctx, hold.from, hold.to);
    const [dx, dz] = shiftOf(show);
    for (const at of BEATS.tugs) if (age >= at && age < at + 0.2) { // dust
        const from = project(MATS[mat].x + dx, MATS[mat].z + dz);
        for (let i = 0; i < 4; i++) box(ctx, [6, 5, 3], Math.round(from.x + (i - 1.5) * 9), Math.round(from.y + 6 - (age - at) * 24), 2, 1);
    }
}

// --- The turbo gullet: the whole tent through one pair of lips ----------------------------------------------

function inhales(ctx, run, { age, from }, at) {
    const { teeters, inhales: done, hic } = BEATS;
    const { x, y } = at.mouth;
    if (age >= teeters && age < done) {
        const wide = project(from.x, from.z);
        for (let i = 0; i < 26; i++) { // air one can see, and what flies along in it
            const p = (age * 2.4 + i * 0.381) % 1;
            const far = 1 - p * p;
            const side = (((i * 7) % 13) / 6 - 1) * 64 * far;
            const [px, py] = [Math.round(mixed(x, mixed(MIDDLE, wide.x, 0.5), far) + side + Math.sin(p * 9 + i) * 3 * far), Math.round(mixed(y, 172, far))];
            if (i % 3 === 0) { box(ctx, '#000000', px - 1, py - 1, 6, 5); box(ctx, i % 2 ? '#FFFFFF' : [7, 6, 1], px, py, 4, 3); } // foam, and crumbs
            else box(ctx, i % 2 ? [5, 6, 7] : '#FFFFFF', px, py, p > 0.5 ? 2 : 1, 3 + Math.round(p * 5));
        }
        const r = 5 + flip(age, 16); // lips like a plughole
        for (let dy = -r; dy <= r; dy++) {
            const half = Math.round(r * 1.1 * Math.sqrt(1 - (dy / (r + 0.5)) ** 2));
            box(ctx, '#000000', x - half - 1, y + dy, half * 2 + 3, 1);
            box(ctx, [6, 1, 2], x - half, y + dy, half * 2 + 1, 1);
        }
        for (let dy = -r + 2; dy <= r - 2; dy++) {
            const half = Math.round((r - 2) * Math.sqrt(1 - (dy / (r - 1.5)) ** 2));
            box(ctx, '#000000', x - half, y + dy, half * 2 + 1, 1);
        }
        for (let i = 0; i < 3; i++) { // it goes round before it goes down
            const turn = age * 22 + i * 2.1;
            box(ctx, [5, 6, 7], Math.round(x + Math.cos(turn) * 2), Math.round(y + Math.sin(turn) * 2), 1, 1);
        }
    }
    if (age >= hic && age < hic + 0.5) hiccup(ctx, at, age - hic);
}

export function hiccup(ctx, { mouth }, age) {
    says(ctx, 'HIC!', mouth.x + 4, 77 - Math.round(age * 10), [7, 4, 0]);
    for (let i = 0; i < 3; i++) box(ctx, [5, 7, 7], mouth.x + 5 + i * 4, Math.round(mouth.y - 6 - i * 5 - age * 24), 3 - (i >> 1), 3 - (i >> 1));
}

// --- The charmer: somebody would carry it to the end of the world -----------------------------------------

/** Where she is: { x, y, up, kind, left, carries }. */
function henAt(show) {
    const { age, from, to, comesFrom } = show;
    const [start, goal] = [project(from.x, from.z), project(to.x, to.z)];
    const left = to.x < from.x;
    const beside = (point) => ({ x: point.x + (left ? 9 : -9), y: point.y + 2 }); // the cap is in front of her
    const there = arrives(show);
    if (age < BEATS.lands) {
        const p = part(age, 0.35, BEATS.lands);
        const at = comesFrom ? project(comesFrom.x, comesFrom.z) : { x: from.x < 0 ? view.left - 12 : view.right + 12, y: 74 };
        const end = beside(start);
        return { x: mixed(at.x, end.x, p), y: mixed(at.y, end.y, p), up: Math.sin(p * Math.PI) * 26, kind: flip(age, 14) ? 'flutters' : 'stands', left: end.x < at.x };
    }
    if (age < BEATS.picks) return { ...beside(start), up: 0, kind: age > BEATS.picks - 0.16 ? 'pecks' : 'stands', left };
    if (age < there) {
        const p = part(age, BEATS.picks, there);
        const [a, b] = [beside(start), beside(goal)];
        return { x: mixed(a.x, b.x, p), y: mixed(a.y, b.y, p), up: flip(age, 11), kind: 'stands', left, carries: true, step: flip(age, 11) };
    }
    const end = beside(goal);
    if (age < there + 0.7) return { ...end, up: 0, kind: age < there + 0.16 ? 'pecks' : 'stands', left: age > there + 0.3 ? end.x > MIDDLE : left };
    const p = part(age, there + 0.7, there + 1.3);
    const out = end.x < MIDDLE ? view.left - 14 : view.right + 14;
    return { x: mixed(end.x, out, p), y: mixed(end.y, 96, p), up: Math.sin(p * Math.PI) * 30, kind: flip(age, 14) ? 'flutters' : 'stands', left: out < end.x };
}

function carries(ctx, run, show, at) {
    const { age } = show;
    const starts = 0.12;
    if (age > starts && age < BEATS.lands) { // a kiss has to find its way first
        const p = part(age, starts, BEATS.lands - 0.1);
        const goal = project(show.from.x, show.from.z);
        const from = { x: at.mouth.x, y: at.mouth.y - (run.players[run.current].look === 'zenzi' ? 18 : 2) };
        heart(ctx, Math.round(mixed(from.x, goal.x, p)) - 3, Math.round(mixed(from.y, goal.y - 16, p) - Math.sin(p * Math.PI) * 12), { size: p > 0.6 ? 2 : 1 });
    }
    const her = henAt(show);
    const [x, y, up] = [Math.round(her.x), Math.round(her.y), Math.round(her.up)];
    if (up < 4) for (let i = 0; i < 3; i++) box(ctx, [3, 1, 0], x - 5 + i, y - 1 + i, 11 - i * 2, 1); // what she stands on
    drawTheHen(ctx, x, y, { kind: her.kind, left: her.left, step: her.step ?? 0, up });
    if (her.carries) drawCap(ctx, x + (her.left ? -10 : 10), y - 7 - up, 0.72, coloursOf(run.players[run.current]));
    if (her.kind === 'flutters') for (let i = 0; i < 3; i++) box(ctx, [7, 7, 6], x - 8 + i * 8, Math.round(y - up + 2 + ((age * 40 + i * 9) % 16)), 2, 1);
    if (age > BEATS.lands) for (let i = 0; i < 4; i++) { // there is no help for her
        const t = (age * 0.8 + i / 4) % 1;
        heart(ctx, Math.round(x - 3 + (i % 2 ? 1 : -1) * (6 + t * 7)), Math.round(y - up - 14 - t * 20), { big: t < 0.5 });
    }
}

// --- The rocket: both barrels, and they point at us ----------------------------------------------------------

/** Lederhosen from behind, or a skirt: `blows` 0 to 1 is the wind in them. */
function seat(ctx, look, x, blows, age) {
    const dirndl = look.body === 'dirndl';
    const { build } = look;
    const hips = Math.max(17, 20 + Math.round((build.waist + look.girth + build.belly) * 1.2)) + Math.round(blows * 3);
    const waist = Math.round(hips * 0.62);
    const high = 33;
    const top = TOP - high - Math.round(blows * 2);
    const half = (dy) => { const p = Math.min(1, dy / 17); return Math.round(waist + (hips - waist) * Math.sin(p * Math.PI * 0.5) + (dirndl ? dy * 0.22 : 0)); };
    if (!dirndl) { // the shirt he has on, and the braces that hold all of this
        box(ctx, '#000000', x - waist, top - 6, waist * 2 + 1, 8);
        box(ctx, look.top[0], x - waist + 1, top - 5, waist * 2 - 1, 6);
        if (look.shirt === 'check') for (let dx = 0; dx < waist * 2 - 1; dx++) for (let dy = 0; dy < 5; dy++) if (((dx >> 1) + (dy >> 1)) % 2) box(ctx, '#FFFFFF', x - waist + 1 + dx, top - 5 + dy, 1, 1);
        for (const side of [-1, 1]) for (let i = 0; i < 6; i++) box(ctx, look.strap ?? [6, 5, 1], x + side * (3 + i) - 1, top - i, 3, 1);
    }
    const [main, dark] = dirndl ? look.top : look.legwear.map(([r, g, b]) => [r - 1, Math.max(0, g - 1), b]); // well worn
    const light = main.map((v) => Math.min(7, v + 1));
    for (let dy = 0; dy <= high + 4; dy++) {
        const w = half(dy);
        box(ctx, '#000000', x - w - 1, top + dy, w * 2 + 3, 1);
        box(ctx, dy < 3 ? dark : main, x - w, top + dy, w * 2 + 1, 1);
        box(ctx, dark, x + w - 3, top + dy, 4, 1);
        if (dy > 3 && dy < 20) box(ctx, light, x - w + 3, top + dy, 4, 1);
        if (dirndl && dy > 3) for (let i = -3; i <= 3; i++) box(ctx, dark, x + Math.round((i / 3.4) * w), top + dy, 1, 1); // pleats
    }
    if (dirndl) {
        const apron = look.apron?.[0] ?? '#FFFFFF';
        const flaps = Math.round(blows * 4);
        for (const side of [-1, 1]) { // the bow, and its tails in the wind
            for (let i = 0; i < 11; i++) {
                const h = 3 + Math.round(Math.sin((i / 10) * Math.PI) * 5);
                box(ctx, '#000000', x + side * (2 + i) - (side < 0 ? 1 : 0), top + 4 - (h >> 1) - 1 - flaps, 2, h + 2);
                box(ctx, apron, x + side * (2 + i), top + 4 - (h >> 1) - flaps, 1, h);
            }
            for (let i = 0; i < 16; i++) { const w = side * (3 + Math.round(i * (0.25 + blows * 0.8))); box(ctx, '#000000', x + w - 2, top + 7 + i - flaps, 6, 1); box(ctx, apron, x + w - 1, top + 7 + i - flaps, 4, 1); }
        }
        box(ctx, '#000000', x - 3, top + 1 - flaps, 7, 7);
        box(ctx, apron, x - 2, top + 2 - flaps, 5, 5);
        const hem = half(high) + 1;
        for (let dx = -hem; dx < hem; dx += 4) { box(ctx, '#FFFFFF', x + dx, TOP - 4 - Math.round(blows * 3), 3, 4 + Math.round(blows * 3)); box(ctx, [5, 5, 6], x + dx + 3, TOP - 4, 1, 4); } // a petticoat for special occasions
    } else {
        for (let dy = 5; dy <= high + 4; dy++) box(ctx, '#000000', x, top + dy, 1, 1);
        for (const side of [-1, 1]) for (let i = 0; i < 12; i++) box(ctx, dark, x + side * (hips - 5 - (i >> 1)), top + 20 + i, 2, 1); // two cheeks
        box(ctx, '#000000', x - hips + 7, top + 10, 11, 10); // a patch: this has happened before
        for (let i = 0; i < 9; i++) for (let j = 0; j < 8; j++) box(ctx, ((i >> 1) + (j >> 1)) % 2 ? [7, 7, 6] : [6, 1, 1], x - hips + 8 + i, top + 11 + j, 1, 1);
        heart(ctx, x + hips - 17, top + 12, {});
        box(ctx, [7, 6, 1], x - 4, top + 1, 9, 2);
    }
    if (blows > 0) for (let i = 0; i < 6; i++) { // it does not go down, it goes out
        const turn = (i / 6) * Math.PI + 0.26;
        const r = 10 + blows * 16 + flip(age, 20) * 3;
        box(ctx, [7, 7, 3], Math.round(x + Math.cos(turn) * r * 1.4) - 1, Math.round(TOP - 9 + Math.sin(turn) * r * 0.7), 3, 2);
    }
}

/** Since the last of the two, or Infinity. */
const sinceBlow = (age) => Math.min(...BEATS.blows.map((at) => (age >= at ? age - at : Infinity)));

/** Over the table and after the cap: it lies under everything that stands there. */
function wind(ctx, run, { age, angle }) {
    BEATS.blows.forEach((at, n) => {
        const t = age - at;
        if (t < 0 || t > 1.5) return;
        const puffs = [];
        for (let i = 0; i < 11; i++) {
            const z = Math.min(1.42, t * (1.5 - i * 0.07) + i * 0.02);
            const fades = part(t, 0.7, 1.5);
            const { x, y, size } = project(Math.sin(angle) * z + (((i * 5) % 7) / 6 - 0.5) * (0.05 + z * 0.24), z);
            const r = Math.round((3 + ((i * 3) % 4) + t * 5) * size * (1 - fades));
            if (r > 0) puffs.push({ x: Math.round(x), y: Math.round(y) - 3 - Math.round(fades * 8), r });
        }
        billow(ctx, puffs);
        if (t < 0.5) says(ctx, n ? 'PRRRRÖÖT!' : 'PFFFRT!', MIDDLE + (n ? 16 : -16), 77 - flip(age, 18), [3, 5, 1], !n);
    });
}

// --- The yodeller --------------------------------------------------------------------------------------

const VOICE = { korbi: [[1, 7, 4], [7, 0, 5], [7, 7, 0]], mitzi: [[7, 7, 7], [4, 6, 7], [7, 6, 1]] };

function echo(ctx, run, { age }, at) {
    if (age > BEATS.sings + 0.25) return;
    const colours = VOICE[run.players[run.current].look] ?? VOICE.mitzi;
    const { x, y } = at.mouth;
    for (let i = 0; i < 5; i++) { // down the whole table
        const radius = 12 + ((age * 120 + i * 24) % 120);
        if (radius > age * 200 + 12) continue;
        for (let dx = -radius; dx <= radius; dx += 2) {
            const py = Math.round(y + 4 + Math.sqrt(radius * radius - dx * dx) * 0.8);
            if (py > TOP + 1) box(ctx, colours[i % 3], x + dx, py, 2, i % 2 ? 1 : 2);
        }
    }
}
function song(ctx, run, { age }, at) {
    if (age > BEATS.sings + 0.25) return;
    const colours = VOICE[run.players[run.current].look] ?? VOICE.mitzi;
    for (let i = 0; i < 6; i++) {
        const t = (age * 0.9 + i / 6) % 1;
        note(ctx, Math.round(at.mouth.x + (i % 2 ? 1 : -1) * (14 + t * 70)), Math.round(at.mouth.y + 4 - Math.sin(t * Math.PI) * 22 + t * 24), rgb(colours[i % 3]));
    }
    [0.1, 0.4, 0.65].forEach((starts, i) => { // the echo is smaller every time
        if (age < starts || age > starts + 0.3) return;
        says(ctx, ['HOLLA-DI-HO!', 'LA-DI-HO!', 'HO!'][i], MIDDLE + 6 + i * 16, 77 + i * 15, [3, 4, 6]);
    });
}

/** px that number `i` of what lies on the table is up in the air: the wood jumps, and so do they. */
export function hopOf(run, i) {
    const show = showOf(run);
    if (show?.id !== 'yodel' || show.age > BEATS.sings + 0.2) return 0;
    return Math.round(Math.abs(Math.sin(show.age * 13 + i * 1.7)) * (2 + (i % 3)));
}
/** The one that goes over the others: { up, p } of its jump, or null. */
export function leapOf(run, cap) {
    const show = showOf(run);
    if (show?.id !== 'yodel' || !cap.air || cap !== run.cap) return null;
    const p = 1 - cap.air / show.air;
    return { up: Math.round(Math.sin(p * Math.PI) * 30), p };
}

// --- The lucky devil ------------------------------------------------------------------------------------

function fetches(ctx, run, show, at) {
    const { age, from, fell } = show;
    const { rises, gives } = BEATS;
    if (age < rises - 0.2) return;
    const lost = fell ? { x: from.x > 0 ? 201 : 124, y: 172 } : project(from.x, from.z);
    const hand = at?.right ?? { x: MIDDLE + 16, y: 74 };
    const colours = coloursOf(run.players[run.current]);
    let [x, y] = [lost.x, lost.y];
    if (age < rises) y = mixed(fell ? 206 : -30, lost.y - 8, ease(part(age, rises - 0.2, rises))); // out of the crowd, or down from where they live
    else if (age < gives) {
        const p = ease(part(age, rises + 0.25, gives));
        x = mixed(lost.x, hand.x + 6, p);
        y = mixed(lost.y - 8, hand.y - 6, p) - Math.sin(p * Math.PI) * 14;
    } else {
        x = hand.x + 6;
        y = hand.y - 6;
    }
    [x, y] = [Math.round(x), Math.round(y + Math.sin(age * 8) * 2)];
    if (age >= rises && age < gives) {
        drawCap(ctx, x, y + 3, 0.95, colours);
        for (let i = 0; i < 4; i++) box(ctx, i % 2 ? [7, 7, 3] : '#FFFFFF', x - 14 + ((i * 11 + Math.floor(age * 30)) % 28), y + 6 + ((Math.floor(age * 40) + i * 7) % 14), 1, 2);
    }
    angel(ctx, x - 20, y - 24, flip(age, 14) === 1, 2, true);
    if (age > rises && age < rises + 0.65) says(ctx, fell ? 'YOURS?' : 'NOT GOOD!', x + 12, y - 30, [4, 5, 7], x > 190);
    if (age > gives + 0.05 && age < gives + 0.5) says(ctx, 'ONE FOR ME!', x + 14, y - 26, [4, 5, 7]);
}

// --- The sleeper and the iron finger ----------------------------------------------------------------------

function sleeps(ctx, run, { age, wakes }, { mouth }) {
    const corner = { x: mouth.x - 7, y: mouth.y - 11 };
    if (wakes) {
        const t = run.time - wakes;
        if (t > 0.6) return;
        nightcap(ctx, corner.x + Math.round(t * 50), Math.round(corner.y - 12 - t * 60 + t * t * 110), flip(age, 12)); // the cap goes its own way
        if (t < 0.45) says(ctx, 'HUH?!', mouth.x + 2, 76, [4, 6, 7]);
        return;
    }
    nightcap(ctx, corner.x, corner.y - Math.round((1 - ease(part(age, 0.2, 0.45))) * 40), flip(age, 1.6));
    if (age < 0.5) return;
    const size = Math.round(2 + (Math.sin(age * 4) * 0.5 + 0.5) * 4);
    snoreBubble(ctx, mouth.x + 5 + size, mouth.y - 3, size);
    ctx.fillStyle = '#FFFFFF';
    [7, 8, 12].forEach((font, i) => {
        ctx.font = `bold ${font}px monospace`;
        drawText(ctx, 'Z', mouth.x + 17 + i * 8, mouth.y - 3 - i * 6 - flip(age + i * 0.1, 3) * 2);
    });
}

/** On the finger, too: it is only a small one. (x, y) is the middle of its lower rim. */
export function fingerCap(ctx, x, y, size = 1) {
    [[5, '#FFFFFF'], [4, [6, 0, 1]], [4, [6, 0, 1]], [3, '#FFFFFF'], [2, [6, 0, 1]], [1, [6, 0, 1]]].forEach(([half, colour], i) => {
        box(ctx, '#000000', x - half * size - 1, y - i * size - size + 1, half * size * 2 + 3, size + (i === 0 ? 1 : 0));
        box(ctx, colour, x - half * size, y - i * size - size + 1, half * size * 2 + 1, size);
    });
    box(ctx, '#000000', x + size * 2 - 1, y - size * 7 - 1, size * 2 + 2, size * 2 + 2);
    box(ctx, '#FFFFFF', x + size * 2, y - size * 7, size * 2, size * 2);
}

function clang(ctx, { age }, at) {
    const drop = Math.round((1 - part(age, 0, 0.14)) * 34);
    const { x, y } = at.mouth;
    if (age < 1.3) ironLiver(ctx, x - 14, y + 9 - drop, { shine: (age - 0.3) / 0.6 });
    if (at.right) sparks(ctx, at.right.x, TOP - 2, age - 0.14);
    if (age > 0.14 && age < 1.1) says(ctx, 'CLANG!', x + 6, TOP + 3 - flip(age, 6), [4, 4, 5]);
}

// --- Who is drawn when ----------------------------------------------------------------------------------

/** On the wood, under everything that lies and stands there. */
export function drawUnder(ctx, run, at) {
    const show = showOf(run);
    if (!show) return;
    if (show.id === 'regular' && Math.max(0, pulled(show.age)) > 0) drawPulledMat(ctx, show.mat, ...shiftOf(show));
    if (show.id === 'fart') wind(ctx, run, show);
    if (show.id === 'yodel' && at) echo(ctx, run, show, at);
}

/** In front of whoever flicks, behind the table. */
export function drawAtFigure(ctx, run, x) {
    const show = showOf(run);
    if (show?.id !== 'fart') return;
    const { age } = show;
    const [first, second] = BEATS.blows;
    const up = ease(part(age, 0.12, 0.35)) - ease(part(age, second + 0.75, second + 1.0));
    if (up <= 0) return;
    const since = sinceBlow(age);
    ctx.save();
    ctx.translate(0, Math.round((1 - up) * 40));
    seat(ctx, getLook(run.players[run.current].look), x + (age > 0.35 && since > 0.35 && age < second ? flip(age, 7) * 4 - 2 : 0), age >= first ? Math.max(0, 1 - since / 0.4) : 0, age);
    ctx.restore();
}

/** Above everything that lies on the table. */
export function drawOver(ctx, run, at) {
    const show = showOf(run);
    if (!show || !at) return;
    const { id } = show;
    if (id === 'regular') hooks(ctx, show);
    else if (id === 'turbo') inhales(ctx, run, show, at);
    else if (id === 'charmer') carries(ctx, run, show, at);
    else if (id === 'yodel') song(ctx, run, show, at);
    else if (id === 'sleeper') sleeps(ctx, run, show, at);
    else if (id === 'liver') clang(ctx, show, at);
}

/** Behind the table and everybody at it. */
export function drawBehind(ctx, run) {
    const show = showOf(run);
    if (show?.id !== 'regular') return;
    ctx.save(); // he is on the other side of the front tables, like everybody else there
    ctx.beginPath();
    ctx.rect(view.left, 0, view.width, CLOTH);
    ctx.clip();
    dieter(ctx, show);
    ctx.restore();
}
/** In front of all of them. */
export function drawInFront(ctx, run, at) {
    const show = showOf(run);
    if (show?.id === 'lucky') fetches(ctx, run, show, at);
    if (run.phase !== 'AIM' || !run.finger.led || !at?.right) return;
    const { x, y } = at.right; // both hands on the wrist: this time it will be a good one
    angel(ctx, x + 1, y - 13 + Math.round(Math.sin(run.time * 5)), flip(run.time, 9) === 1, 1, true);
}
