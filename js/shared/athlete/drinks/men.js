import { rgb } from '../../../render/palette.js';
import { angel, heart, note } from '../../trickArt.js';
import { playClink } from '../../trickSounds.js';
import { BLACK, CX, WHITE, ball, box, rect, stick } from '../frontPixels.js';
import * as snd from '../rituals/sounds.js';
import { burst, cloud, crack, ease, flip, frame, hump, mark, path, say, span, ting } from '../rituals/props.js';
import * as own from './sounds.js';
import { drawVessel, lipOf } from './vessels.js';

// The favourite drinks of the eight men. How one is described: index.js.

const GOLD = rgb([7, 6, 1]);
const EMBER = [rgb([6, 1, 0]), rgb([7, 3, 0]), rgb([7, 6, 1]), WHITE];
/** While it goes down: eyes shut, throat at work. */
const gulping = (t, eyes = 'shut') => ({ eyes, mouth: 'oh', bob: -flip(t, 9), gulp: { at: (t * 3.4) % 1, hold: false } });
/** 1 to 0 between two moments. */
const drains = (t, from, to) => 1 - span(t, from, to);

// --- Sepp: from the left chair leg ------------------------------------------------------

const sepp = {
    name: 'OBSTLER', about: ['KEPT IN THE LEFT CHAIR LEG.', 'THE RIGHT ONE IS EMPTY.'], line: 'FROM THE CHAIR LEG',
    strength: 0.3, vessel: 'tube', seconds: 4.8,
    pose(t) {
        const pose = { act: { open: t > 0.95 && t < 3.55 } };
        for (const from of [3.7, 4.2]) if (t > from && t < from + 0.2) pose.act.hic = 3;
        if (t < 3.7) {
            const turning = t > 0.35 && t < 0.95 ? flip(t, 6) * 2 - 1 : 0;
            pose.free = path(t, [[0, -15, 10], [0.35, -18, -13], [0.95, -18, -14], [1.15, -21, -6], [1.6, -21, -6], [1.95, -12, -13], [2.8, -12, -13], [3.2, -19, -13], [3.55, -18, -13], [3.7, -15, 10]]);
            pose.free.x += turning;
        }
        if (t > 0.35 && t < 0.95) pose.eyes = 'side';
        else if (t > 0.95 && t < 1.6) Object.assign(pose, { eyes: 'up', mouth: 'smile' });
        else if (t > 1.95 && t < 2.8) Object.assign(pose, gulping(t));
        else if (t >= 2.8 && t < 3.55) Object.assign(pose, { eyes: 'wide', mouth: 'blow', flush: 3, lift: t < 3.1 ? -5 : 0, air: Math.round(hump(t, 2.8, 0.25) * 4) });
        else if (t >= 3.7) Object.assign(pose, { eyes: 'side', mouth: 'flat', flush: 1 });
        return pose;
    },
    front(ctx, t, { hand }) {
        if (t > 0.95 && t < 1.6) { // it jumps out by itself, knob and all
            const p = span(t, 0.95, 1.55);
            drawVessel(ctx, 'tube', Math.round(141 - 4 * p), Math.round(112 - Math.sin(p * Math.PI) * 24 + p * 6), { turn: 8 + Math.floor(p * 8) });
        } else if (t >= 1.6 && t < 3.2) {
            const turn = Math.round(5 * span(t, 1.7, 2) * (1 - span(t, 2.8, 3)));
            drawVessel(ctx, 'tube', hand.x, hand.y, { turn, level: drains(t, 2, 2.75) });
        } else if (t >= 3.2 && t < 3.55) drawVessel(ctx, 'tube', 141, Math.round(100 + span(t, 3.2, 3.55) * 18), { turn: 8, level: 0, to: 110 });
        if (t > 2.85 && t < 3.5) say(ctx, 'HUIII!', { y: 82 });
        for (const from of [3.7, 4.2]) if (t > from && t < from + 0.35) mark(ctx, 'HIC!', 128, 98, WHITE);
        if (t > 4.1) say(ctx, 'THE CHAIR.', { y: 86, small: true });
    },
    cues: [[0.38, own.squeak], [0.58, own.squeak], [0.78, own.squeak], [0.95, own.cork], [1.55, snd.pat], [2, own.swallow(4, 0.2)], [2.85, snd.sneeze], [3.45, own.squeak], [3.7, own.hic(330)], [4.2, own.hic(392)]]
};

// --- Xaver: glass, flame and all -----------------------------------------------------------

/** A small flame standing on (x, y). */
function flame(ctx, x, y, t, tall = 7) {
    const lean = [0, 1, 0, -1][Math.floor(t * 10) % 4];
    for (let i = 0; i < tall; i++) {
        const half = Math.round(Math.sin(((i + 1.5) / (tall + 1)) * Math.PI) * 2.4);
        rect(ctx, i < 2 ? rgb([2, 4, 7]) : i > tall - 3 ? EMBER[1] : EMBER[2], x - half + (i > 3 ? lean : 0), y - i, half * 2 + 1, 1);
    }
}

const JET = 34; // px: as far as he can without anybody getting hurt

/** What comes back up: a jet from (x, y) to the left, `long` px. */
function jet(ctx, x, y, long, t) {
    const phase = Math.floor(t * 12);
    for (let i = 0; i < long; i++) {
        const rough = ((i * 7 + phase * 5) % 6) - 2;
        const half = Math.round(1 + (i / JET) * 10 + rough * (i / 30)) * (i > long - 8 ? (long - i) / 8 : 1);
        const rise = Math.round((i / JET) ** 2 * 15);
        for (const [share, colour] of [[1, 0], [0.72, 1], [0.45, 2], [0.18, 3]]) {
            const h = Math.round(half * share);
            if (h > 0 && (colour < 3 || i < long * 0.45)) rect(ctx, EMBER[colour], x - i, y - rise - h, 1, h * 2);
        }
    }
}

const xaver = {
    name: 'ENZIAN', about: ['GENTIAN SCHNAPPS. HE LIKES', 'IT WHILE IT IS BURNING.'], line: 'BEST SERVED BURNING',
    strength: 0.4, vessel: 'shot', seconds: 4.7,
    pose(t) {
        const pose = {};
        if (t < 2) pose.free = path(t, [[0, -15, 10], [0.35, -21, -3], [1.05, -21, -3], [1.35, -9, -9], [1.65, -9, -9], [2, -15, 10]]);
        const bites = [1.75, 2, 2.25].some((from) => t > from && t < from + 0.13);
        if (t > 0.4 && t < 1.2) Object.assign(pose, { eyes: 'side', mouth: 'gold' });
        else if (t >= 1.2 && t < 1.65) Object.assign(pose, { eyes: 'up', mouth: 'oh' });
        else if (t >= 1.65 && t < 2.45) Object.assign(pose, { eyes: 'shut', mouth: bites ? 'grit' : 'flat', puff: bites ? 0 : 1 });
        else if (t >= 2.45 && t < 2.85) Object.assign(pose, { eyes: 'wide', mouth: 'puffed', puff: 3, belly: 3, flush: 2 + flip(t, 10) });
        else if (t >= 2.85 && t < 3.75) Object.assign(pose, { eyes: 'strain', mouth: 'blow', neck: { x: -3, y: 0 }, flush: 1, sway: 1 });
        else if (t >= 3.75) Object.assign(pose, { eyes: 'wink', mouth: 'gold' });
        return pose;
    },
    front(ctx, t, { hand, mouth, head }) {
        if (t > 0.2 && t < 1.65) {
            const turn = Math.round(3 * span(t, 1.35, 1.55));
            drawVessel(ctx, 'shot', hand.x + 1, hand.y - 2, { turn });
            if (t > 0.45) flame(ctx, hand.x + 2 + turn * 3, hand.y - 9 + turn * 2, t);
        }
        for (const from of [1.75, 2, 2.25]) burst(ctx, mouth.x, mouth.y + 2, t - from, { count: 5, speed: 24, fall: 120, size: 1, seconds: 0.4, colours: [WHITE, rgb([5, 6, 7])] });
        if (t > 1.75 && t < 2.4) mark(ctx, 'CRUNCH', 187, 106, WHITE);
        for (const side of [-1, 1]) cloud(ctx, head.x + (side < 0 ? -3 : 18), head.y + 5, span(t, 2.45, 3.2), [rgb([4, 4, 4]), rgb([5, 5, 5])], { dx: side * 16, dy: -12, size: 4 });
        if (t > 2.85 && t < 3.75) jet(ctx, mouth.x - 3, mouth.y + 1, Math.round(JET * span(t, 2.85, 3.05) * (1 - span(t, 3.6, 3.76)) + 2), t);
        if (t > 3.75) {
            for (const dx of [-5, 19]) cloud(ctx, head.x + dx, head.y + 3, ((t - 3.75) * 0.9 + (dx > 0 ? 0.3 : 0)) % 1, [rgb([4, 4, 4])], { dx: 2, dy: -14, size: 2, puffs: 2 });
            say(ctx, 'MILD.', { y: 84 });
        }
    },
    cues: [[0.4, own.ignite], [1.6, snd.gulp], [1.75, own.crunch], [2, own.crunch], [2.25, own.crunch], [2.5, own.blubber], [2.85, own.inferno], [3.8, snd.tingle]]
};

// --- Flori: with the only one who understands him ---------------------------------------------

const flori = {
    name: 'PINK PROSECCO', about: ['TWO STRAWS. SVETLANA MIGHT', 'COME BY. SHE DOES NOT.'], line: 'CHEERS, HANDSOME',
    strength: 0.2, vessel: 'coupe', seconds: 4.7,
    pose(t) {
        const pose = { act: { poof: Math.round(ease(span(t, 2.75, 2.95)) * (1 - ease(span(t, 4, 4.3))) * 4) } };
        if (t < 4.4) {
            pose.free = path(t, [[0, -15, 10], [0.4, -21, 1], [1.15, -21, 1], [1.4, -9, 0], [1.6, -11, 1], [1.8, -11, 1], [2.75, -11, 1], [3.1, -20, 4], [4.4, -15, 10]]);
            pose.right = path(t, [[0, 15, 10], [0.4, 23, -6], [1.15, 23, -6], [1.4, 15, -5], [1.6, 23, -6], [3.9, 23, -6], [4.4, 15, 10]]);
        }
        if (t < 0.6) pose.eyes = 'open';
        else if (t < 1.6) Object.assign(pose, { eyes: 'wink', mouth: 'smirk' });
        else if (t < 2.75) Object.assign(pose, { eyes: 'up', mouth: 'kiss', puff: 0, gulp: t > 1.9 ? { at: (t * 3) % 1, hold: false } : null });
        else if (t < 3.1) Object.assign(pose, { eyes: 'wide', mouth: 'oh', flush: 1 });
        else Object.assign(pose, { eyes: 'wink', mouth: 'grin', flush: 1 });
        return pose;
    },
    front(ctx, t, { hand, right, mouth }) {
        const glass = t > 0.15 && t < 3.6;
        if (glass) {
            drawVessel(ctx, 'coupe', hand.x, hand.y, { level: drains(t, 1.95, 2.7) });
            const [sx, sy] = [hand.x - 1, hand.y - 6];
            const drinks = t > 1.6 && t < 2.75;
            for (const [n, colour] of [[0, [7, 1, 3]], [1, [7, 7, 7]]]) stick(ctx, rgb(colour), sx + n * 3, sy + 2, drinks ? mouth.x - 1 + n * 2 : sx + 3 + n * 7, drinks ? mouth.y + 2 : sy - 6 + n, 1);
        }
        if (t > 0.15 && t < 4.3) { // the mirror; whoever lives in there winks back
            const [x, y] = [right.x + 1, right.y - 11];
            stick(ctx, GOLD, right.x, right.y + 3, x, y + 6, 2);
            ball(ctx, GOLD, x, y, 7);
            ball(ctx, rgb([4, 6, 7]), x, y, 5);
            rect(ctx, rgb([7, 5, 3]), x - 2, y - 1, 5, 5);
            rect(ctx, rgb([7, 6, 1]), x - 3, y - 3, 7, 3);
            rect(ctx, BLACK, x - 1, y + 1, 1, 1);
            rect(ctx, BLACK, x + 1, y + 1, t > 3.3 && t < 3.9 ? 2 : 1, 1);
            rect(ctx, rgb([6, 0, 1]), x - 1, y + 3, 3, 1);
            ting(ctx, x + 4, y - 4, span(t, 0.75, 1.15), 5);
            ting(ctx, x + 2, y + 1, span(t, 3.35, 3.9), 7);
        }
        if (t > 1.4) crack(ctx, 160, 116, t - 1.4);
        if (t > 0.6 && t < 1.35) say(ctx, 'YOU AGAIN?', { x: CX + 38, y: 82, small: true });
        if (t > 2.75) for (let i = 0; i < 4; i++) { // bubbles, but in love
            const age = t - 2.75 - i * 0.22;
            if (age > 0 && age < 1.1) heart(ctx, Math.round(136 + i * 9 + Math.sin(age * 6 + i) * 3), Math.round(100 - age * 24), { big: i % 2 === 0 });
        }
        if (t > 3.9) say(ctx, 'HE LIKES ME.', { x: CX + 16, y: 84, small: true });
    },
    cues: [[0.2, snd.pop], [0.75, own.wink], [1.4, (synth) => playClink(synth)], [1.95, own.slurp(0.75)], [2.78, snd.boing], [3.35, own.wink], [3.95, snd.sigh]]
};

// --- Hias: what is under the hat -----------------------------------------------------------------

const hias = {
    name: 'KRAUTBRAND', about: ['CABBAGE BRANDY. IT RIPENS', 'UNDER THE HAT, ALL SUMMER.'], line: 'HATS OFF',
    strength: 0.3, vessel: 'bowl', seconds: 4.7,
    pose(t) {
        const off = t > 0.55 && t < 3.55;
        const pose = { hat: !off, act: { noFlies: t > 0.55 && t < 4.4 } };
        if (t < 3.9) {
            const y = [[0, 10], [0.4, -15], [0.6, -15], [1, 1], [1.45, 1], [1.75, -12], [2.75, -12], [3.05, 0], [3.3, 0], [3.55, -15], [3.7, -15], [3.9, 10]];
            pose.free = path(t, y.map(([at, dy]) => [at, dy > 5 ? -15 : -10, dy]));
            pose.right = path(t, y.map(([at, dy]) => [at, dy > 5 ? 15 : 10, dy]));
        }
        if (t < 0.55) pose.eyes = 'up';
        else if (t < 1.6) Object.assign(pose, { eyes: t < 1.2 ? 'side' : 'shut', mouth: 'smile' });
        else if (t < 2.75) Object.assign(pose, gulping(t), { belly: Math.round(span(t, 1.8, 2.7) * 2) });
        else if (t < 3.5) Object.assign(pose, { eyes: 'open', mouth: 'grin', belly: 2, flush: 2 });
        else Object.assign(pose, { eyes: 'up', mouth: t < 4.2 ? 'flat' : 'smile', flush: 1, lift: t < 3.7 ? -3 : 0 });
        return pose;
    },
    front(ctx, t, { hand, right, head, mouth }) {
        const bowl = t > 0.55 && t < 3.55;
        const [bx, by] = [CX, Math.round((hand.y + right.y) / 2) - 1];
        if (bowl) {
            drawVessel(ctx, 'bowl', bx, by, { level: Math.max(0.2, drains(t, 1.8, 2.75)), turn: 0 });
            for (const x of [hand.x, right.x]) box(ctx, rgb([7, 5, 3]), x - 2, by - 2, 4, 5); // his thumbs
            if (t < 1.7) for (let i = 0; i < 3; i++) cloud(ctx, bx - 5 + i * 5, by - 5, (t * 0.9 + i * 0.33) % 1, [rgb([4, 6, 2])], { dx: 2, dy: -12, size: 2, puffs: 2 });
        }
        if (t > 1.85 && t < 2.8) for (const side of [-1, 1]) for (let i = 0; i < 3; i++) { // not all of it finds the way
            const p = (t * 2.2 + i / 3) % 1;
            rect(ctx, rgb([5, 6, 2]), CX + side * (9 + i), Math.round(mouth.y + 3 + p * 32), 1, 3);
        }
        for (let i = 0; i < 4; i++) { // his flies have been waiting for this, and now they cannot fly any more
            if (t < 0.6 || t > 4.4) break;
            const tight = t > 1.4;
            const angle = t * (tight ? 5 : 3) + i * 1.6;
            const [cx, cy] = bowl ? [bx, by - 9] : [head.x + 7, head.y - 12];
            const [x, y] = [Math.round(cx + Math.cos(angle) * (12 + (tight ? Math.sin(t * 9 + i) * 5 : 0))), Math.round(cy + Math.sin(angle * (tight ? 2.3 : 1.2)) * 5)];
            rect(ctx, rgb([6, 6, 7]), x - 1, y - 1, 3, 1);
            rect(ctx, BLACK, x, y, 2, 2);
        }
        if (t > 2.85 && t < 3.5) say(ctx, 'VITAMINS!', { y: 82 });
        if (t > 3.6 && t < 4.65) for (let i = 0; i < 5; i++) { // there was some left
            const down = Math.max(0, (t - 3.6) * 34 - i * 5);
            rect(ctx, rgb([5, 6, 2]), head.x - 1 + i * 4, head.y - 1, 2, Math.min(13 + (i % 2) * 5, Math.round(down)));
        }
        if (t > 3.75 && t < 4.5) mark(ctx, 'HIC', 193, 92, WHITE, '7px monospace');
    },
    cues: [[0.55, own.cork], [1.05, own.blubber], [1.85, own.swallow(5, 0.18)], [2.85, snd.burp], [3.55, snd.plop], [3.7, own.thaw], [3.85, own.hic(700)]]
};

// --- Wastl: there is no tea in it --------------------------------------------------------------------

const wastl = {
    name: 'GURU TEA', about: ['108 HERBS, HUMMED AT FOR', 'A WEEK. NOT A LEAF OF TEA.'], line: 'NO HANDS, NO TEA',
    strength: 0.4, vessel: 'teabowl', seconds: 5,
    pose(t) {
        const pose = { eyes: 'shut', act: {} };
        if (t < 4.75) for (const [arm, side] of [['free', -1], ['right', 1]]) pose[arm] = path(t, [[0, side * 15, 10], [0.35, side * 23, -1], [4.2, side * 23, -1], [4.75, side * 15, 10]]);
        if (t < 1.6) pose.mouth = t > 0.3 ? 'smile' : 'flat';
        else if (t < 2.7) Object.assign(pose, { mouth: 'kiss', gulp: { at: (t * 3) % 1, hold: false }, bob: t > 1.9 ? flip(t, 5) : 0 });
        else if (t < 4.2) {
            pose.mouth = 'smile';
            pose.act.eye = t < 2.85 ? 1 : t < 3.1 ? 2 : t < 3.45 ? 3 : t < 3.8 ? 4 : t < 4.05 ? 2 : 1;
            pose.flush = 1;
        } else if (t < 4.75) Object.assign(pose, { eyes: 'wide', mouth: 'oh', flush: 1, lift: t < 4.4 ? -3 : 0 });
        return pose;
    },
    front(ctx, t, { mouth }) {
        const falls = Math.round(span(t, 4.15, 4.32) ** 2 * 60); // and then he loses the thread
        const wave = (n) => Math.round(Math.sin(t * 4 + n) * 1.6);
        if (t > 0.3 && t < 4.6) {
            const p = path(t, [[0.3, 112, frame.floor - 12], [0.8, 120, 103], [1.45, 120, 103], [1.8, 118, 95], [4.15, 118, 95]]);
            const y = Math.min(frame.floor - 5, p.y + wave(0) + falls);
            drawVessel(ctx, 'teapot', p.x, y, { mirrored: true, turn: t > 0.85 && t < 1.4 ? 2 : falls > 40 ? 3 : 0 });
            if (t > 0.9 && t < 1.4) rect(ctx, rgb([6, 4, 1]), p.x + 7, y + 5, 1, 12 + wave(2));
        }
        if (t > 0.45 && t < 4.6) {
            const q = path(t, [[0.45, 126, frame.floor - 8], [0.85, 127, 124], [1.45, 127, 124], [1.85, mouth.x - 8, mouth.y + 1], [2.7, mouth.x - 8, mouth.y + 1], [3.1, 130, 132], [4.15, 130, 132]]);
            const drinks = t > 1.8 && t < 2.75;
            const level = t < 1.45 ? span(t, 0.95, 1.4) : drains(t, 1.95, 2.65);
            drawVessel(ctx, 'teabowl', q.x, Math.min(frame.floor - 3, q.y + (drinks ? 0 : wave(1)) + falls), { turn: drinks ? Math.round(3 * span(t, 1.85, 2.2)) : falls > 30 ? 6 : 0, level });
        }
        if (t > 0.4 && t < 4.15) for (let i = 0; i < 6; i++) { // what holds them up there
            const age = (t * 0.8 + i / 6) % 1;
            rect(ctx, rgb([[7, 7, 3], [5, 2, 6]][i % 2]), 112 + ((i * 11) % 30), Math.round(frame.floor - 12 - age * 50), i % 2 ? 1 : 2, 1);
        }
        if (t > 1.95 && t < 2.65) mark(ctx, 'SLUUURP', 192, 108, WHITE);
        if (t > 2.95 && t < 3.6) say(ctx, 'I SEE IT ALL.', { y: 82, small: true });
        else if (t >= 3.6 && t < 4.15) say(ctx, 'TWICE.', { y: 82 });
        if (t > 4.3) {
            crack(ctx, 124, frame.floor - 6, t - 4.32);
            say(ctx, 'OM. OOPS.', { y: 84, small: true });
        }
    },
    cues: [[0.35, own.hover], [0.95, snd.pour], [1.95, own.slurp(0.7)], [2.8, own.third], [4.32, own.clatter], [4.5, snd.sigh]]
};

// --- Korbi: warm, shaken, and very angry ----------------------------------------------------------------

const korbi = {
    name: 'DOSENBIER', about: ['BEER FROM A CAN. WARM,', 'SHAKEN AND VERY ANGRY.'], line: 'SHAKE WELL',
    strength: 0.3, vessel: 'can', seconds: 4.4,
    pose(t) {
        const late = t > 2.75 && t < 3.9;
        const pose = { act: { dye: late ? 1 + (Math.floor((t - 2.75) * 8) % 7) : 0, raise: late ? 3 + flip(t, 8) * 2 : 0 } };
        if (t < 0.9) pose.free = t < 0.15 ? { x: -18, y: 4 } : { x: -21, y: flip(t, 12) ? -9 : 3 };
        else if (t < 1.35) Object.assign(pose, { free: { x: -14, y: -4 }, right: { x: t < 1.05 ? -4 : 17, y: t < 1.05 ? -4 : -6 } });
        else if (t < 2.95) pose.free = path(t, [[1.35, -14, -4], [1.5, -9, -11], [2.2, -9, -11], [2.35, -16, -13], [2.45, -5, -14], [2.6, -5, -14], [2.95, -15, 10]]);
        if (t < 0.9) Object.assign(pose, { mouth: 'grit', brows: 'angry', bob: flip(t, 12), knees: flip(t, 12) ? [-1, 1] : [1, -1] });
        else if (t < 1.4) Object.assign(pose, { eyes: 'wide', mouth: 'oh' });
        else if (t < 2.2) Object.assign(pose, gulping(t, 'strain'), { belly: Math.round(span(t, 1.5, 2.2) * 2) });
        else if (t < 2.65) Object.assign(pose, { eyes: 'strain', mouth: 'grit', brows: 'angry', bob: t > 2.45 ? 3 : 0, crouch: t > 2.45 ? 2 : 0 });
        else if (t < 3.5) Object.assign(pose, { eyes: 'open', mouth: 'wail', brows: 'angry', air: Math.round(Math.max(hump(t, 2.75, 0.3), hump(t, 3.1, 0.3)) * 6), belly: 1 });
        else Object.assign(pose, { eyes: 'side', mouth: 'flat', brows: 'worried' });
        return pose;
    },
    front(ctx, t, { hand, mouth, head }) {
        if (t > 0.1 && t < 2.45) drawVessel(ctx, 'can', hand.x + 1, hand.y - 1, { turn: t < 0.9 ? (flip(t, 12) ? 1 : -1) : Math.round(5 * span(t, 1.4, 1.5) * (1 - span(t, 2.15, 2.25))) });
        else if (t >= 2.45 && t < 3) { // flat now; it goes down past his ear
            const p = span(t, 2.62, 3);
            const [x, y] = [Math.round(head.x + 1 - p * 24), Math.round(head.y - 1 + p * p * 62)];
            box(ctx, rgb([5, 5, 6]), x, y, 11, 1);
            box(ctx, rgb([6, 0, 1]), x + 1, y + 2, 9, 1);
        }
        if (t > 0.95 && t < 1.7) { // half of it says goodbye
            for (let i = 0; i < 26; i++) {
                const age = (t * 2.1 + i * 0.383) % 1;
                const angle = -Math.PI / 2 + (((i * 7) % 13) / 12 - 0.5) * 2;
                rect(ctx, i % 3 ? WHITE : GOLD, Math.round(hand.x + 2 + Math.cos(angle) * age * 34), Math.round(hand.y - 7 + Math.sin(angle) * age * 36 + age * age * 26), i % 2 ? 2 : 1, 2);
            }
        }
        burst(ctx, mouth.x - 2, mouth.y + 2, t - 1.55, { count: 8, speed: 28, fall: 130, size: 1, seconds: 0.5, colours: [WHITE, GOLD] });
        crack(ctx, head.x + 5, head.y, t - 2.45);
        if (t > 2.45 && t < 2.75) mark(ctx, 'KLONK', 189, 102, WHITE);
        if (t > 2.8 && t < 3.55) say(ctx, 'OI! OI! OI!', { y: 78 });
        if (t > 3.65) say(ctx, 'PARDON ME.', { y: 84, small: true });
    },
    cues: [[0.15, own.rattle], [0.32, own.rattle], [0.48, own.rattle], [0.65, own.rattle], [0.8, own.rattle], [0.95, own.fizz], [1.5, own.swallow(5, 0.13)], [2.45, own.crush], [2.8, own.oi], [3.15, own.oi], [3.65, snd.burp]]
};

// --- Girgl: half for the angel ------------------------------------------------------------------------------

const BLACK_BEER = [rgb([2, 1, 0]), rgb([4, 2, 1]), rgb([6, 5, 3])];

const girgl = {
    name: 'RAUCHBIER', about: ['SMOKED BEER. HALF OF EVERY', 'MUG IS FOR THE ANGEL.'], line: 'HALF FOR THE ANGEL',
    strength: 0.2, vessel: 'mug', drink: BLACK_BEER, seconds: 4.9,
    pose(t) {
        const puffs = [3.35, 3.8, 4.25].some((from) => t > from && t < from + 0.17);
        const pose = { lift: puffs ? -4 : 0 };
        if (t < 3.3) pose.free = path(t, [[0, -15, 10], [0.35, -21, -1], [2.15, -21, -1], [2.4, -11, -11], [2.95, -11, -11], [3.3, -15, 10]]);
        if (t > 0.45 && t < 1.7) Object.assign(pose, { eyes: 'up', mouth: 'kiss' });       // he sees nothing
        else if (t >= 1.7 && t < 2.2) Object.assign(pose, { eyes: 'side', mouth: 'flat', brows: 'worried' });
        else if (t >= 2.4 && t < 2.95) Object.assign(pose, gulping(t));
        else if (t >= 2.95 && t < 3.3) Object.assign(pose, { eyes: 'wide', mouth: 'puffed', puff: 1 });
        else if (t >= 3.3) Object.assign(pose, { eyes: 'shut', mouth: 'grin', crouch: puffs ? 1 : 0 });
        return pose;
    },
    front(ctx, t, { hand, head }) {
        if (t > 0.1 && t < 3.15) {
            const level = t < 2.4 ? 1 - 0.55 * span(t, 0.95, 1.6) : 0.45 * drains(t, 2.45, 2.9);
            drawVessel(ctx, 'mug', hand.x, hand.y, { turn: Math.round(4 * span(t, 2.3, 2.5) * (1 - span(t, 2.95, 3.1))), level, drink: BLACK_BEER });
        }
        if (t > 0.3 && t < 2.35) { // the angel comes with its own straw
            const p = path(t, [[0.3, 92, 40], [0.85, 106, 86], [1.65, 106, 86], [2.35, 84, 22]]);
            const [ax, ay] = [p.x, p.y + flip(t, 5)];
            if (t > 0.85 && t < 1.65) stick(ctx, rgb([7, 2, 3]), ax + 14, ay + 9, hand.x + 4, hand.y - 5, 1);
            angel(ctx, ax, ay, flip(t, 9));
            if (t > 1.7) mark(ctx, 'HIC', ax + 8, ay - 3, WHITE, '7px monospace');
        }
        if (t > 0.5 && t < 1.65) [0, 1].forEach((n) => { const age = (t * 1.1 + n * 0.5) % 1; note(ctx, Math.round(178 + age * 14), Math.round(108 - age * 18), n ? WHITE : GOLD); });
        if (t > 1.75 && t < 2.3) say(ctx, 'HEY...', { y: 84 });
        [3.35, 3.8, 4.25].forEach((from, i) => cloud(ctx, head.x + 7, head.y - 15, span(t, from, from + 0.9), [rgb([3, 3, 3]), rgb([2, 2, 2]), rgb([4, 4, 4])], { dx: 8 + i * 3, dy: -20, size: 6, puffs: 3 }));
        if (t > 3.5) say(ctx, 'DRAWS WELL.', { y: 84, small: true });
    },
    cues: [[0.3, own.wings], [0.55, own.tune], [0.95, own.slurp(0.55)], [1.75, own.hic(880)], [2.45, own.swallow(3, 0.17)], [3.35, own.chimney], [3.8, own.chimney], [4.25, own.chimney]]
};

// --- Alois: one spoon a day ---------------------------------------------------------------------------------------

const alois = {
    name: 'MEDICINE', about: ['ONE SPOON A DAY, SAID THE', 'DOCTOR. IT IS A BIG SPOON.'], line: 'ONE SPOON A DAY',
    strength: 0.4, vessel: 'medicine', seconds: 5,
    pose(t) {
        const rolled = ease(span(t, 2.85, 3)) * (1 - ease(span(t, 3.85, 4.2)));
        const pose = { act: { leans: t < 4.5, rolled } };
        if (t < 1.85) pose.free = path(t, [[0, -15, 10], [0.4, -9, -9], [1.45, -9, -9], [1.85, -15, 10]]);
        if (t < 3.2) pose.right = path(t, [[0, 15, 10], [0.4, 17, 3], [1.5, 17, 3], [1.95, 17, -9], [2.75, 17, -9], [3.2, 15, 10]]);
        if (t > 0.45 && t < 1.5) pose.mouth = 'flat';
        else if (t >= 1.5 && t < 2) pose.mouth = 'wail';
        else if (t >= 2 && t < 2.75) Object.assign(pose, { mouth: 'kiss', bob: -flip(t, 7), gulp: { at: (t * 3) % 1, hold: false } });
        else if (t >= 2.75 && t < 3.85) Object.assign(pose, { mouth: 'oh', brows: 'worried', flush: 3, slip: -flip(t, 9), air: Math.round(hump(t, 2.85, 0.35) * 9), knees: flip(t, 12) ? [-1, 1] : [1, -1] });
        else if (t >= 3.85) Object.assign(pose, { mouth: 'grin', flush: 1 });
        return pose;
    },
    front(ctx, t, { hand, right }) {
        if (t > 0.1 && t < 3.05) { // a spoon for soup, for the whole village
            const level = t < 1.6 ? span(t, 0.6, 1.4) : drains(t, 2.05, 2.7);
            drawVessel(ctx, 'ladle', right.x - 1, right.y - 1, { level, turn: t > 2.05 && t < 2.75 ? -Math.round(2 * span(t, 2.05, 2.4)) : 0 });
        }
        if (t > 0.1 && t < 1.75) {
            const pours = t > 0.5 && t < 1.42;
            drawVessel(ctx, 'medicine', hand.x + 1, hand.y - 2, { turn: Math.round(5 * span(t, 0.4, 0.55) * (1 - span(t, 1.42, 1.55))), level: 0.9 - 0.5 * span(t, 0.6, 1.4) });
            if (pours) rect(ctx, rgb([5, 2, 0]), lipOf('medicine', hand.x + 1, hand.y - 2, { turn: 5 }).x, hand.y + 1, 2, Math.max(1, right.y - hand.y - 1));
        }
        if (t > 0.6 && t < 1.4) mark(ctx, String(10 * (1 + Math.floor((t - 0.6) * 11))), 196, 118, WHITE, '7px monospace'); // drops
        if (t > 2.95 && t < 3.8) say(ctx, 'SAPPERLOT!', { y: 82 });
        if (t > 4.15) say(ctx, 'SAME TOMORROW.', { y: 84, small: true });
    },
    cues: [[0.5, own.cork], [0.6, snd.pour], [2.05, own.slurp(0.65)], [2.87, own.blind], [2.95, snd.boing], [3.9, own.blind], [4.2, snd.sigh]]
};

export const MEN = { sepp, xaver, flori, hias, wastl, korbi, girgl, alois };
