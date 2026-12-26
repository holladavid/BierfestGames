import { rgb } from '../../../render/palette.js';
import { BLACK, CX, WHITE, ball, box, rect, stick } from '../frontPixels.js';
import { playSnore, playYodel } from '../../trickSounds.js';
import * as snd from './sounds.js';
import { burst, bus, cloud, crack, cushion, during, ease, flip, frame, hump, mark, path, rose, say, span, ting } from './props.js';

// What the eight men do before they start. How a ritual is described: index.js.

const STEEL = [rgb([6, 6, 7]), rgb([4, 4, 5])];
const GOLD = rgb([7, 6, 1]);
const RED = rgb([6, 0, 1]);

// --- Sepp: the chair has got a cushion ------------------------------------------------

const sits = (t) => ease(span(t, 1.55, 1.72)) - ease(span(t, 3.35, 3.55));
const bounces = (t) => (t > 2.5 && t < 3.2 ? [0, -3, 0, -2][Math.floor((t - 2.5) * 7) % 4] : 0);

const sepp = {
    line: 'THE CUSHION TEST',
    seconds: 3.9,
    highlight: [1.5, 3.5],
    pose(t) {
        const down = Math.round(sits(t) * 9 + bounces(t));
        const pose = { crouch: down, knees: down > 3 ? [-2, 2] : [0, 0] };
        if (t < 1.5) pose.free = path(t, [[0, -15, 10], [0.25, -11, 14], [0.5, -21, 1], [0.7, -21, 5], [0.85, -21, -1], [1, -21, 5], [1.15, -21, -1], [1.45, -13, 16]]);
        if (t > 1.6 && t < 2.35) Object.assign(pose, { eyes: 'wide', mouth: 'oh', puff: 1 });
        else if (t >= 2.35 && t < 3.4) Object.assign(pose, { eyes: 'shut', mouth: 'smile' });
        else if (t > 0.3 && t < 1.4) pose.eyes = 'side';
        return pose;
    },
    behind(ctx, t, { seat }) {
        if (t < 1.45 || t > 3.5) return;
        const down = sits(t) * 9 + bounces(t);
        cushion(ctx, CX, 157 - seat + down * 0.5, 29 + Math.round(down), Math.max(4, 9 - Math.round(down * 0.5)));
    },
    front(ctx, t, { hand }) {
        if (t > 0.25 && t < 1.45) cushion(ctx, hand.x - 5, hand.y + 5 + flip(t, 9), 15, 11);
        burst(ctx, 134, 126, t - 0.75, { count: 7, speed: 24, fall: 26, up: 16, seconds: 0.9 }); // feathers
        burst(ctx, 134, 126, t - 1.1, { count: 6, speed: 26, fall: 24, up: 14, seconds: 0.9 });
        if (t > 1.72 && t < 2.35) say(ctx, 'PFFFFT', { y: 84 });
        cloud(ctx, 172, 160, span(t, 1.7, 2.5), [rgb([6, 6, 5]), rgb([5, 5, 5])], { dx: 20, dy: -6, size: 4 });
        if (t > 2.6 && t < 3.6) heart(ctx, 176, 100 - Math.round((t - 2.6) * 14));
    },
    cues: [[0.25, snd.swish], [0.7, snd.pat], [1, snd.pat], [1.7, snd.whoopee], [2.55, snd.creak], [2.85, snd.creak], [3, snd.sigh]]
};

function heart(ctx, x, y) {
    [[0, 0, 2, 2], [3, 0, 2, 2], [0, 1, 5, 2], [1, 3, 3, 1], [2, 4, 1, 1]].forEach(([dx, dy, w, h]) => rect(ctx, BLACK, x + dx - 1, y + dy - 1, w + 2, h + 2));
    [[0, 0, 2, 2], [3, 0, 2, 2], [0, 1, 5, 2], [1, 3, 3, 1], [2, 4, 1, 1]].forEach(([dx, dy, w, h]) => rect(ctx, RED, x + dx, y + dy, w, h));
}

// --- Xaver: dessert first ---------------------------------------------------------------

/** A sword, its tip at (x, y) and pointing down; nothing is drawn below `lips`. */
function sword(ctx, x, y, lips = 999) {
    const top = y - 30;
    const cut = (colour, dx, dy, w, h) => { const end = Math.min(lips, top + dy + h); if (end > top + dy) rect(ctx, colour, x + dx, top + dy, w, end - top - dy); };
    cut(BLACK, -2, -1, 5, 33);
    cut(STEEL[0], -1, 0, 3, 31);
    cut(STEEL[1], 1, 0, 1, 30);
    cut(BLACK, -6, -4, 13, 5);
    cut(GOLD, -5, -3, 11, 3);
    cut(BLACK, -2, -12, 5, 9);
    cut(RED, -1, -11, 3, 8);
    cut(BLACK, -3, -16, 7, 5);
    cut(GOLD, -2, -15, 5, 3);
}

const xaver = {
    line: 'FIRST, DESSERT',
    seconds: 4.1,
    highlight: [1.8, 3.8],
    pose(t) {
        const pose = { act: { drawn: t > 0.35 && t < 3.75 } };
        if (t < 1.25) pose.free = path(t, [[0, -15, 10], [0.35, -14, -6], [0.75, -22, -8], [1.25, -6, -13]]);
        else if (t < 1.5) pose.free = { x: -6, y: -13 };
        else if (t > 2.95) pose.free = path(t, [[2.95, -15, 10], [3.1, -20, -10], [3.6, -14, -6], [4.1, -15, 10]]);
        const gulps = [1.6, 1.95, 2.3].map((from) => hump(t, from, 0.25));
        const gulp = Math.max(...gulps);
        if (t > 1.3 && t < 2.95) Object.assign(pose, { eyes: t < 2.6 ? 'shut' : 'wide', mouth: 'oh', bob: Math.round(gulp * -2), puff: gulp > 0.4 ? 2 : 0 });
        if (t > 1.6 && t < 2.6) pose.gulp = { at: (t * 3) % 1, hold: false };
        if (t > 2.35 && t < 2.95) Object.assign(pose, { belly: 3, puff: 2 + flip(t, 14), flush: 2 });
        if (t > 3.1) Object.assign(pose, { mouth: 'gold', brows: null, eyes: 'wink' });
        if (t > 3.1 && t < 3.7) pose.right = { x: 21, y: -8 };
        return pose;
    },
    front(ctx, t, { hand, mouth }) {
        if (t > 0.35 && t < 0.75) sword(ctx, hand.x - 1, hand.y + 22);
        else if (t >= 0.75 && t < 1.5) {
            const p = ease(span(t, 0.75, 1.25));
            sword(ctx, Math.round(hand.x - 1 + (mouth.x - hand.x + 1) * p), Math.round(hand.y + 22 + (mouth.y - hand.y - 23) * p));
        } else if (t < 2.4 && t >= 1.5) {
            const sunk = [1.6, 1.95, 2.3].reduce((sum, from) => sum + ease(span(t, from, from + 0.2)) * 16, 0);
            sword(ctx, mouth.x, Math.round(mouth.y - 1 + sunk), mouth.y + 1);
        } else if (t > 2.95 && t < 3.75) {
            const up = 1 - ease(span(t, 2.95, 3.12));
            sword(ctx, Math.round(hand.x - 1 + up * 20), Math.round(hand.y + 22 - up * 10));
            ting(ctx, hand.x, hand.y - 4, span(t, 3.15, 3.55), 6);
        }
        if (t > 2.45 && t < 2.9) mark(ctx, '...', 180, 104, WHITE);
        if (t > 2.95 && t < 3.5) say(ctx, 'BURP!', { y: 82 });
    },
    cues: [[0.35, snd.shing], [1.65, snd.gulp], [2, snd.gulp], [2.35, snd.gulp], [2.95, snd.burp], [3.15, snd.shing], [3.45, snd.tada]]
};

// --- Flori: the hair, the wink, the roses --------------------------------------------------

const ROSES = [[2.15, -80, 122, 128], [2.35, 90, 60, 190], [2.5, -100, 90, 172], [2.7, 100, 130, 142]]; // when, from where, height, where to

const flori = {
    line: 'THE HAIR. THE WINK.',
    seconds: 4,
    highlight: [1.9, 3.7],
    pose(t) {
        const pose = {};
        if (t < 1.55) pose.free = path(t, [[0, -15, 10], [0.25, -10, -15], [0.5, -3, -17], [0.65, -11, -14], [0.9, -3, -17], [1.05, -11, -14], [1.3, -3, -17], [1.55, -15, 10]]);
        if (t < 1.6) Object.assign(pose, { eyes: 'up', mouth: 'smirk' });
        else if (t < 2.3) Object.assign(pose, { eyes: 'wink', mouth: 'grin', right: { x: 13 + Math.round(ease(span(t, 1.65, 1.8)) * 7), y: -7 } });
        else if (t > 3.05) pose.eyes = 'wink';
        return pose;
    },
    front(ctx, t, { hand, head, mouth }) {
        if (t > 0.2 && t < 1.5) { // the comb
            const [x, y] = [hand.x + 1, hand.y - 12];
            rect(ctx, BLACK, x - 1, y - 1, 12, 6);
            rect(ctx, rgb([1, 4, 6]), x, y, 10, 2);
            for (let i = 0; i < 10; i += 2) rect(ctx, rgb([1, 4, 6]), x + i, y + 2, 1, 2);
        }
        [0.55, 0.95, 1.35].forEach((from, i) => ting(ctx, head.x + 2 + i * 6, head.y - 8 + (i % 2) * 5, span(t, from, from + 0.35), 4));
        ting(ctx, mouth.x + 3, mouth.y - 1, span(t, 1.7, 2.25), 9);
        ROSES.forEach(([from, side, high, to], i) => {
            const p = span(t, from, from + 0.55);
            if (p <= 0) return;
            const x = Math.round(CX + side + (to - CX - side) * p);
            const y = Math.round(high - 20 + (frame.floor - 4 - high + 20) * p * p - Math.sin(p * Math.PI) * 22);
            rose(ctx, x, y, p < 1 ? Math.floor(t * 12) + i : i * 2 + 1);
        });
        if (t > 3.05) rose(ctx, mouth.x + 9, mouth.y + 1, 3); // one of them he has caught
        if (t > 1.95 && t < 2.7) mark(ctx, 'FLOOORI!', 182, 92, rgb([7, 3, 5]));
    },
    cues: [[0.4, snd.swish], [0.8, snd.swish], [1.2, snd.swish], [1.75, snd.tingle], [1.95, snd.shriek], [2.7, snd.pat], [2.95, snd.pat], [3.05, snd.pop]]
};

// --- Hias: a leaf for lunch -------------------------------------------------------------------

const BITES = [0.85, 1.15, 1.45, 1.75];

function leaf(ctx, x, y, left) {
    const [main, vein] = [rgb([4, 6, 1]), rgb([6, 7, 4])];
    const w = 3 + left * 3;
    box(ctx, main, x - w, y - 5, w, 9);
    box(ctx, main, x - w + 1, y - 7, Math.max(1, w - 3), 2);
    rect(ctx, main, x - w + 1, y - 5, Math.max(1, w - 3), 2);
    rect(ctx, vein, x - w + 1, y - 1, w - 1, 1);
    if (left > 1) rect(ctx, vein, x - w + 4, y - 5, 1, 8);
}

const hias = {
    line: 'A LEAF FOR LUNCH',
    seconds: 4.1,
    highlight: [2.2, 3.9],
    pose(t) {
        const pose = { act: { noFlies: t > 2.45 && t < 3.85 } };
        const bite = BITES.some((from) => t > from && t < from + 0.14);
        if (t < 2) pose.free = bite ? { x: -4, y: -9 } : path(t, [[0, -15, 10], [0.3, -9, -16], [0.55, -9, -17], [0.8, -8, -8], [1.85, -8, -8], [2, -15, 10]]);
        if (t < 0.6) Object.assign(pose, { lift: t > 0.4 ? -2 : 0, eyes: 'up' });
        else if (t < 2) Object.assign(pose, { mouth: bite ? 'oh' : 'grit', eyes: 'shut', puff: flip(t, 8) });
        else if (t < 2.4) Object.assign(pose, { eyes: 'wide', mouth: 'puffed', puff: 3, belly: 2, crouch: 1 });
        else if (t < 3.2) Object.assign(pose, { eyes: 'shut', mouth: 'blow', puff: 1 });
        else Object.assign(pose, { eyes: 'side', mouth: 'smile', lift: t < 3.55 ? -Math.round(hump(t, 3.35, 0.2) * 4) : 0 });
        return pose;
    },
    front(ctx, t, { hand, head, mouth }) {
        const eaten = BITES.filter((from) => t > from + 0.07).length;
        if (t > 0.4 && t < 1.85 && eaten < 4) leaf(ctx, hand.x + 1, hand.y - 4, 4 - eaten);
        BITES.forEach((from) => burst(ctx, mouth.x, mouth.y + 2, t - from - 0.05, { count: 6, speed: 22, fall: 120, size: 1, seconds: 0.45, colours: [rgb([4, 6, 1]), rgb([6, 7, 4])] }));
        cloud(ctx, mouth.x + 8, mouth.y, span(t, 2.4, 3.6), [rgb([3, 5, 1]), rgb([5, 6, 2]), rgb([2, 4, 0])], { dx: 34, dy: -12, size: 8, puffs: 6 });
        if (t > 2.45 && t < 3.85) { // it was too much for them
            [[-6, 0], [7, 0.12]].forEach(([dx, after]) => {
                const p = span(t, 2.5 + after, 2.85 + after);
                const [x, y] = [head.x + 7 + dx + Math.round(p * 16), Math.round(head.y - 9 + (frame.floor - 2 - head.y + 9) * p * p)];
                rect(ctx, BLACK, x, y, 2, 2);
                rect(ctx, rgb([6, 6, 7]), x - 1, y + (p < 1 ? -1 : 2), 3, 1);
            });
        }
        if (t > 2.9 && t < 3.7) mark(ctx, 'RIP', 184, frame.floor - 12, WHITE, '7px monospace');
        if (t > 3.45) ting(ctx, head.x + 4, head.y - 12, span(t, 3.45, 3.8), 4);
    },
    cues: [[0.35, snd.rip], ...BITES.map((from) => [from, snd.munch]), [2.05, snd.inhale(0)], [2.4, snd.breeze], [2.5, snd.flyDown], [3.4, snd.plop], [3.85, snd.flyUp]]
};

// --- Wastl: up, and down again ----------------------------------------------------------------

const wastl = {
    line: 'INNER PEACE... ZZZ',
    seconds: 4.3,
    highlight: [2.5, 4.3],
    pose(t) {
        const up = ease(span(t, 0.7, 1.9)) * (1 - span(t, 2.95, 3.08) ** 2);
        const air = Math.round(up * 17 + (up > 0.98 ? Math.sin(t * 4) * 1.5 : 0));
        const pose = { air, feet: air > 3 ? [7, 7] : [0, 0], knees: air > 3 ? [2, -2] : [0, 0], eyes: 'shut', free: { x: -23, y: -1 }, right: { x: 23, y: -1 } };
        if (t < 1.9) pose.mouth = t < 1.4 ? 'oh' : 'smile';
        else if (t < 2.95) Object.assign(pose, { mouth: 'snore', tilt: 1, bob: 1 });
        else if (t < 3.6) Object.assign(pose, { eyes: 'wide', mouth: 'oh', crouch: Math.round(hump(t, 3.05, 0.3) * 6), lift: -Math.round(hump(t, 3.05, 0.35) * 6), free: { x: -20, y: -10 }, right: { x: 20, y: -10 } });
        else Object.assign(pose, { mouth: 'smile', free: null, right: null });
        return pose;
    },
    behind(ctx, t, { shoulders }) { // the light that comes with it, in four hard rings
        const glow = during(t, 0.8, 2.95, 0.3);
        if (glow <= 0) return;
        const step = Math.floor(t * 6) % 4;
        for (let ring = 0; ring < 3; ring++) {
            const r = 25 + ring * 8 + step * 2;
            const dots = 34 + ring * 8;
            for (let i = 0; i < dots; i++) {
                const angle = ((i + (ring % 2) * 0.5) / dots) * Math.PI * 2;
                const size = ring === 0 ? 2 : 1;
                rect(ctx, rgb([[7, 7, 3], [7, 5, 1], [5, 2, 5]][ring]), Math.round(CX + Math.cos(angle) * r), Math.round(118 - shoulders + Math.sin(angle) * r * glow), size + 1, size);
            }
        }
        const wide = Math.round(17 * glow); // light on the boards where he should be standing
        rect(ctx, rgb([6, 4, 1]), CX - wide, 170, wide * 2 + 1, 2);
        rect(ctx, rgb([7, 6, 2]), CX - wide + 4, 170, wide * 2 - 7, 1);
    },
    front(ctx, t, { head }) {
        if (t > 0.35 && t < 1.35) say(ctx, 'OOOMMM', { y: 84 });
        if (t > 1.95 && t < 2.95) [0, 1].forEach((n) => { const age = (t * 1.3 + n * 0.5) % 1; mark(ctx, 'Z', head.x + 20 + Math.round(age * 9), head.y - Math.round(age * 18), rgb([5, 6, 7])); });
        crack(ctx, CX - 14, frame.floor - 4, t - 3.06);
        crack(ctx, CX + 14, frame.floor - 4, t - 3.06);
        burst(ctx, CX, frame.floor - 2, t - 3.05, { count: 12, speed: 46, fall: 40, up: 22, seconds: 0.5, colours: [rgb([6, 5, 4]), rgb([4, 3, 2])] });
        if (t > 3.65) say(ctx, 'OM.', { y: 84, small: true });
    },
    cues: [[0.35, snd.om], [0.9, snd.rise], [1.9, (synth) => playSnore(synth)], [3.05, snd.thud], [3.1, snd.creak], [3.65, snd.pop]]
};

// --- Korbi: three chords, and the fourth --------------------------------------------------------

const STRUMS = [0.55, 1.05, 1.55];

/** The neck points up to the right; `hand` has it, and is drawn once more over it. */
function guitar(ctx, x, y, up, hand = null, skin = null) {
    stick(ctx, rgb([5, 3, 1]), x + 6, y - 2, x + 26, y - 2 - up, 2);
    stick(ctx, rgb([1, 1, 1]), x + 26, y - 3 - up, x + 31, y - 5 - up, 3);
    for (let i = 9; i < 25; i += 4) rect(ctx, STEEL[0], x + i, y - 2 - Math.round(((i - 6) / 20) * up), 1, 2);
    [[-9, -7, 11, 5], [-9, 3, 11, 5], [-5, -4, 13, 9]].forEach(([dx, dy, w, h]) => rect(ctx, BLACK, x + dx - 1, y + dy - 1, w + 2, h + 2));
    [[-9, -7, 11, 5], [-9, 3, 11, 5], [-5, -4, 13, 9]].forEach(([dx, dy, w, h]) => rect(ctx, rgb([7, 0, 3]), x + dx, y + dy, w, h));
    rect(ctx, rgb([7, 4, 5]), x - 9, y - 7, 10, 1);
    rect(ctx, WHITE, x - 3, y - 2, 6, 5);
    rect(ctx, BLACK, x - 1, y - 2, 1, 5);
    rect(ctx, BLACK, x + 1, y - 2, 1, 5);
    if (hand) box(ctx, skin, hand.x - 2, hand.y - 2, 5, 5);
}

const korbi = {
    line: 'THREE CHORDS, AND...',
    seconds: 4,
    highlight: [1.5, 3.4],
    pose(t) {
        const pose = { right: { x: 23, y: 1 } };
        if (t < 0.4) return { free: { x: -18, y: -8 }, right: { x: 18, y: -8 }, eyes: 'up', mouth: 'grin' };
        if (t < 2.1) {
            const strum = STRUMS.findIndex((from) => t >= from - 0.3 && t < from + 0.2);
            const p = strum < 0 ? 1 : span(t, STRUMS[strum] - 0.3, STRUMS[strum] + 0.05);
            const angle = -Math.PI * 0.4 + p * Math.PI * 1.5; // a windmill
            pose.free = strum < 0 ? { x: -6, y: 13 } : { x: Math.round(-13 - Math.cos(angle) * 10), y: Math.round(3 + Math.sin(angle) * -17 * (p < 0.5 ? 1 : -1) * (p < 0.5 ? 1 : 0.8)) };
            const hit = STRUMS.some((from) => t >= from && t < from + 0.18);
            Object.assign(pose, { bob: hit ? 3 : 0, lift: hit ? 1 : 0, mouth: 'grit', brows: 'angry', eyes: 'strain', knees: hit ? [-2, 2] : [0, 0], crouch: hit ? 2 : 0 });
            return pose;
        }
        if (t < 2.4) return { eyes: 'side', mouth: 'flat' };
        if (t < 3.3) return { free: { x: -6, y: -9 }, eyes: 'shut', mouth: 'yodel', puff: flip(t, 8), air: Math.round(hump(t, 2.85, 0.3) * 4) };
        return { eyes: 'open', mouth: 'sneer' };
    },
    front(ctx, t, { belt, right }) {
        if (t < 0.4) { // it comes flying
            const p = span(t, 0, 0.4);
            guitar(ctx, Math.round(60 + (CX - 60) * p), Math.round(138 - Math.sin(p * Math.PI) * 26), 12);
        } else if (t < 2.1) {
            const hit = STRUMS.findIndex((from) => t >= from && t < from + 0.4);
            guitar(ctx, belt.x, belt.y - 5, 12, right, rgb([4, 2, 1]));
            if (hit >= 0) mark(ctx, ['E!', 'A!', 'E!!'][hit], 180 + hit * 4, 108 - hit * 6, [rgb([7, 6, 1]), rgb([7, 3, 0]), rgb([7, 0, 2])][hit]);
        } else {
            const p = span(t, 2.1, 2.75); // and leaves the same way
            if (p < 1) guitar(ctx, Math.round(CX - 150 * p), Math.round(136 - Math.sin(p * Math.PI) * 40), 12);
        }
        STRUMS.forEach((from) => crack(ctx, CX - 4, 136, t - from));
        if (t > 2.45 && t < 3.35) say(ctx, t < 2.85 ? 'HOLLA...' : 'HOLLADIO!', { y: 82 });
    },
    cues: [[0.38, snd.pat], [0.55, snd.chord(164.81)], [1.05, snd.chord(220)], [1.55, snd.chord(164.81)], [2.45, (synth) => playYodel(synth)], [2.7, snd.twang]]
};

// --- Girgl: ha... haa... ------------------------------------------------------------------------

const girgl = {
    line: 'HA... HAA...',
    seconds: 4.2,
    highlight: [1.5, 3.3],
    pose(t) {
        const breath = [0.35, 0.85, 1.35].findIndex((from) => t > from && t < from + 0.32);
        const pose = { act: { clean: t > 1.85 && t < 3.35 } };
        if (t < 1.75) {
            Object.assign(pose, { eyes: breath >= 0 ? 'strain' : 'up', mouth: breath >= 0 ? 'oh' : 'flat', bob: breath >= 0 ? -1 - (breath >> 1) : 0, puff: breath, free: { x: -5, y: -9 }, sway: breath > 0 ? -breath : 0 });
        } else if (t < 1.95) Object.assign(pose, { eyes: 'strain', mouth: 'wail', bob: 3, crouch: 4, sway: 3, free: { x: -20, y: 4 }, knees: [-2, 2] });
        else if (t < 2.95) Object.assign(pose, { eyes: 'wide', mouth: 'oh', brows: 'worried' });
        else if (t < 3.6) Object.assign(pose, { free: { x: -6 + flip(t, 9) * 5, y: -10 }, eyes: 'shut', mouth: 'flat' }); // that cannot stay
        // the hat goes up like a cork and takes its time
        if (t > 1.78 && t < 2.95) pose.lift = -Math.round(Math.sin(span(t, 1.78, 2.95) * Math.PI) * 15);
        if (t > 2.95 && t < 3.1) pose.crouch = 2;
        if (t > 3.6) pose.mouth = 'grin';
        return pose;
    },
    front(ctx, t, { mouth }) {
        if (t > 0.35 && t < 0.8) say(ctx, 'HA...', { y: 86, small: true });
        if (t > 0.85 && t < 1.3) say(ctx, 'HAA...', { y: 85 });
        if (t > 1.35 && t < 1.75) say(ctx, 'HAAA...', { y: 84 });
        const soot = [rgb([1, 1, 1]), rgb([2, 2, 2]), rgb([1, 1, 2]), rgb([3, 3, 3])];
        cloud(ctx, mouth.x + 6, mouth.y, span(t, 1.76, 2.9), soot, { dx: 44, dy: 6, size: 12, puffs: 7 });
        cloud(ctx, mouth.x - 4, mouth.y + 4, span(t, 1.78, 2.6), soot, { dx: -30, dy: -8, size: 9, puffs: 5 });
        burst(ctx, mouth.x, mouth.y, t - 1.78, { count: 18, speed: 95, fall: 130, seconds: 0.7, colours: soot });
        if (t > 1.8 && t < 2.5) mark(ctx, 'TSCHI!', 199, 98, rgb([7, 6, 1]), 'bold 12px monospace');
        [[-5, -7, 2.05], [6, -4, 2.3], [2, -12, 2.55]].forEach(([dx, dy, from]) => ting(ctx, mouth.x + dx, mouth.y + dy, span(t, from, from + 0.4), 5)); // so clean that it gleams
        if (t > 2.4 && t < 2.95) say(ctx, 'CLEAN?!', { y: 84 });
        burst(ctx, mouth.x - 4, mouth.y - 4, t - 3.05, { count: 10, speed: 20, fall: 60, size: 1, seconds: 0.6, colours: soot });
        if (t > 3.65) say(ctx, 'BETTER.', { y: 85, small: true });
    },
    cues: [[0.35, snd.inhale(0)], [0.85, snd.inhale(1)], [1.35, snd.inhale(2)], [1.76, snd.sneeze], [2.05, snd.tingle], [2.45, snd.inhale(2)], [2.95, snd.plop], [3.05, snd.pat], [3.25, snd.pat], [3.45, snd.pat]]
};

// --- Alois: this is the bus stop, is it not? -------------------------------------------------------

const alois = {
    line: 'WHERE IS THE BUS?',
    seconds: 4.4,
    highlight: [1.9, 3.9],
    pose(t) {
        const pose = {};
        if (t < 1.5) Object.assign(pose, { arms: 'stretch', angle: -0.25 + ease(span(t, 0, 0.35)) * 0.25, mouth: 'flat' }); // the watch
        else if (t < 2.35) Object.assign(pose, { free: { x: -21, y: -9 - flip(t, 6) * 4 }, mouth: 'smile', air: flip(t, 6) });
        else if (t < 3.35) Object.assign(pose, { free: { x: -22, y: -12 + flip(t, 11) * 5 }, mouth: 'wail', brows: 'angry', knees: flip(t, 9) ? [-1, 1] : [1, -1], flush: 2, right: { x: 21, y: -10 + flip(t, 11) * 5 } });
        else Object.assign(pose, { mouth: 'flat', brows: 'angry', flush: 1 });
        return pose;
    },
    behind(ctx, t) {
        const x = Math.round(CX - 250 + (t - 1.6) * 300);
        if (t > 1.6 && x < CX + 270) {
            bus(ctx, x, t);
            cloud(ctx, x - 8, 164, (t * 2) % 1, [rgb([4, 4, 4]), rgb([3, 3, 3])], { dx: -16, dy: -8, size: 4, puffs: 3 });
        }
    },
    front(ctx, t, { fist }) {
        if (t < 1.5) {
            const swing = Math.round(Math.sin(t * 7) * 3);
            stick(ctx, GOLD, fist.x, fist.y + 3, fist.x + swing, fist.y + 11);
            ball(ctx, GOLD, fist.x + swing, fist.y + 15, 4);
            ball(ctx, WHITE, fist.x + swing, fist.y + 15, 2);
            rect(ctx, BLACK, fist.x + swing, fist.y + 13, 1, 3);
            rect(ctx, BLACK, fist.x + swing + (flip(t, 4) ? 1 : -1), fist.y + 15, 1, 1);
        }
        if (t > 0.5 && t < 1.45) mark(ctx, flip(t, 4) ? 'TOCK' : 'TICK', fist.x + 2, fist.y + 32, WHITE, '7px monospace');
        if (t > 1.5 && t < 2.35) say(ctx, 'AH! THE 14!', { y: 84 });
        if (t >= 2.35 && t < 3.3) say(ctx, 'HEY!! STOP!', { y: 84, colour: RED });
        if (t > 3.45) say(ctx, 'SINCE 1962...', { y: 86, small: true });
    },
    cues: [[0.5, snd.tick(true)], [0.75, snd.tick(false)], [1, snd.tick(true)], [1.25, snd.tick(false)], [1.55, snd.honk], [1.75, snd.engine], [2.4, snd.grumble], [2.85, snd.grumble], [3.45, snd.sigh]]
};

export const MEN = { sepp, xaver, flori, hias, wastl, korbi, girgl, alois };
