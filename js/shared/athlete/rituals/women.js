import { occasion } from '../../../render/occasion.js';
import { rgb } from '../../../render/palette.js';
import { drawText } from '../../../render/PixelFont.js';
import { playSnore } from '../../trickSounds.js';
import { playHeartbeat } from '../../bodySounds.js';
import { BLACK, CX, WHITE, ball, box, rect, stick } from '../frontPixels.js';
import * as snd from './sounds.js';
import { burst, cloud, crack, ease, flip, frame, hump, mark, path, say, span, ting } from './props.js';

// What the eight women do before they start. How a ritual is described: index.js.

const GOLD = rgb([7, 6, 1]);
const RED = rgb([6, 0, 1]);
const WOOD = [rgb([5, 3, 1]), rgb([3, 1, 0])];

// --- Vroni: five mugs in each hand, and up ----------------------------------------------------

const CURLS = [[0.3, -1], [0.75, 1], [1.2, -1], [1.65, 1]]; // when, and which arm

const vroni = {
    line: 'JUST 23 KILOS',
    seconds: 3.8,
    highlight: [2.0, 3.8],
    pose(t) {
        const lift = (side) => {
            const curl = Math.max(0, ...CURLS.filter(([, which]) => which === side).map(([from]) => hump(t, from, 0.55)));
            return Math.max(curl, ease(span(t, 2.25, 2.5)) * (1 - ease(span(t, 3.3, 3.5))));
        };
        const [left, right] = [lift(-1), lift(1)];
        const both = t > 2.25 && t < 3.4;
        return {
            free: { x: -19 - Math.round(left * 3), y: Math.round(13 - left * 25) },
            right: { x: 19 + Math.round(right * 3), y: Math.round(13 - right * 25) },
            mouth: both ? 'gap' : left + right > 0.5 ? 'grit' : 'gap',
            brows: !both && left + right > 0.5 ? 'angry' : null,
            crouch: both && t < 2.4 ? 2 : 0, knees: both ? [-2, 2] : [0, 0], bob: both ? -flip(t, 6) : 0
        };
    },
    front(ctx, t, { right, hand }) {
        CURLS.forEach(([from, side], i) => {
            if (t > from + 0.12 && t < from + 0.5) mark(ctx, String(i + 1), side < 0 ? 116 : 201, 96, GOLD, 'bold 12px monospace');
        });
        if (t > 2.4) for (const at of [hand, right]) burst(ctx, at.x, at.y - 6, t - 2.45, { count: 9, speed: 34, up: 26, fall: 130, seconds: 0.7 }); // foam
        if (t > 2.5 && t < 3.35) ting(ctx, 168, 117, span(t, 2.5, 3), 6);
        if (t > 3.4) say(ctx, 'NEXT TABLE?', { y: 84, small: true });
    },
    cues: [...CURLS.flatMap(([from]) => [[from, snd.heave], [from + 0.25, snd.clinks]]), [2.25, snd.heave], [2.5, snd.tada], [3.45, snd.clinks]]
};

// --- Resi: going, going, gone ---------------------------------------------------------------------

const BIDS = ['10!', '20!', '50!', '80!', '99!', '200!', '500!', '900!', '2000!'];
const KNOCKS = [1.75, 2.2, 2.75];

const resi = {
    line: 'GOING, GOING...',
    seconds: 3.7,
    highlight: [1.9, 3.7],
    pose(t) {
        const knock = KNOCKS.findIndex((from) => t > from - 0.22 && t < from + 0.14);
        const up = knock < 0 ? 0 : 1 - ease(span(t, KNOCKS[knock] - 0.1, KNOCKS[knock]));
        const pose = { mouth: 'talk', eyes: t < 1.55 ? 'chase' : null, free: { x: -20, y: Math.round(9 - up * 21) } };
        if (t < 1.55) Object.assign(pose, { right: { x: 19 + flip(t, 7) * 4, y: -9 + flip(t, 7) * 5 }, bob: flip(t, 8) });
        if (knock >= 0) pose.bob = t > KNOCKS[knock] ? 1 : -1;
        if (t > 2.75) Object.assign(pose, { mouth: 'grin', eyes: 'wink' });
        return pose;
    },
    behind(ctx, t, { shoulders }) { // a barrel to knock on, as high as she needs it
        const [top, high] = [150 - shoulders, 21 + shoulders];
        box(ctx, WOOD[0], 122, top, 17, high);
        for (const x of [126, 131, 136]) rect(ctx, WOOD[1], x, top, 1, high);
        for (const y of [top + 3, 165]) rect(ctx, rgb([4, 4, 5]), 121, y, 19, 2);
        rect(ctx, rgb([6, 4, 2]), 122, top, 17, 1);
    },
    front(ctx, t, { hand, belt }) {
        stick(ctx, WOOD[0], hand.x - 9, hand.y + 3, hand.x, hand.y, 2); // the gavel
        box(ctx, WOOD[1], hand.x - 14, hand.y - 1, 6, 11);
        rect(ctx, WOOD[0], hand.x - 13, hand.y - 1, 2, 11);
        rect(ctx, GOLD, hand.x - 14, hand.y + 4, 6, 2);
        KNOCKS.forEach((from) => crack(ctx, 129, belt.y + 7, t - from));
        if (t > 0.15 && t < 1.55) say(ctx, BIDS[Math.min(BIDS.length - 1, Math.floor((t - 0.15) / 0.155))], { y: 82 + (Math.floor(t / 0.155) % 2) * 2 });
        else if (t > 1.6 && t < 2.05) say(ctx, 'GOING...', { y: 83 });
        else if (t > 2.05 && t < 2.6) say(ctx, 'GOING...', { y: 83 });
        else if (t > 2.6) say(ctx, t < 3.2 ? 'SOLD!' : 'WHAT WAS IT?', { y: 83, colour: t < 3.2 ? RED : BLACK });
    },
    cues: [[0.15, snd.babble], [0.95, snd.babble], ...KNOCKS.map((from) => [from, snd.gavel]), [2.8, snd.tada]]
};

// --- Zenzi: Gertrud is thirsty ------------------------------------------------------------------------

const zenzi = {
    line: 'GERTRUD IS THIRSTY',
    seconds: 4.2,
    highlight: [2.2, 4.0],
    pose(t) {
        const grown = Math.round(ease(span(t, 1, 2.4)) * 5) - (t > 2.75 ? Math.round(ease(span(t, 2.75, 2.95)) * 5) : 0) + (t > 2.5 && t < 2.75 ? flip(t, 16) : 0);
        const pose = { act: { grown }, eyes: 'up', mouth: t > 2.4 && t < 3 ? 'oh' : 'smile' };
        if (t < 2.65) pose.free = path(t, [[0, -15, 10], [0.3, -22, 4], [0.7, -20, -12], [2.35, -20, -12], [2.65, -15, 10]]);
        if (t > 2.75 && t < 3.05) Object.assign(pose, { crouch: 2, eyes: 'wide', knees: [-1, 1] });
        if (t > 3.1) pose.mouth = 'grin';
        return pose;
    },
    front(ctx, t, { hand, head }) {
        if (t < 2.6 && t > 0.15) { // a can of wheat beer
            const [tin, dark] = [rgb([2, 5, 3]), rgb([1, 3, 2])];
            const [x, y] = [hand.x - 9, hand.y - 5];
            const pours = t > 0.75 && t < 2.35;
            stick(ctx, tin, x + 11, y + 6, x + 17, y - (pours ? 9 : 5), 2);
            box(ctx, tin, x + 14, y - (pours ? 12 : 8), 6, 3);
            box(ctx, tin, x, y, 12, 10);
            rect(ctx, dark, x + 9, y, 3, 10);
            rect(ctx, rgb([5, 7, 5]), x + 1, y, 1, 10);
            rect(ctx, WHITE, x, y - 2, 12, 2);
            stick(ctx, dark, x - 3, y + 1, x - 3, y + 7);
            if (pours) {
                for (let i = 0; i < 7; i++) {
                    const p = (t * 2.6 + i / 7) % 1;
                    rect(ctx, i % 3 ? GOLD : WHITE, x + 20 + Math.round(p * 5) + (i % 2), Math.round(y - 11 + p * (head.y - 8 - y + 11)), 1, 2);
                }
            }
        }
        if (t > 1.45 && t < 2.1) say(ctx, 'MORE!', { x: head.x + 24, y: 76 });
        if (t > 2.75 && t < 3.35) say(ctx, 'BURP!', { x: head.x + 24, y: 76 });
        burst(ctx, head.x + 5, head.y - 10, t - 2.75, { count: 12, speed: 50, fall: 60, seconds: 0.6, colours: [GOLD, WHITE] });
        if (t > 3.4) say(ctx, 'HIC. DANKE.', { x: head.x + 24, y: 78, small: true });
    },
    cues: [[0.75, snd.pour], [1.45, snd.squeal], [1.6, snd.pour], [2, snd.grow], [2.75, snd.burp], [3.4, snd.pop]]
};

// --- Gretl: the wind relieving pose --------------------------------------------------------------------

const gretl = {
    line: 'WIND RELIEVING POSE',
    seconds: 4.2,
    highlight: [2.3, 4.0],
    pose(t) {
        const pose = { eyes: 'shut', mouth: 'smile' };
        const stands = t > 0.5 && t < 3.25;
        if (stands) Object.assign(pose, { arms: 'up', feet: [10, 0], knees: [6, 0], sway: Math.round(Math.sin(t * 5) * (t < 2.1 ? 2 : 0)) });
        else if (t <= 0.5) for (const [arm, side] of [['free', -1], ['right', 1]]) pose[arm] = { x: side * 22, y: Math.round(8 - span(t, 0, 0.45) * 20) };
        if (t > 1.75 && t < 2.15) Object.assign(pose, { eyes: 'strain', mouth: 'puffed', puff: 2, belly: 2, flush: 1 });
        if (t >= 2.15 && t < 2.6) Object.assign(pose, { eyes: 'wide', mouth: 'oh', air: Math.round(hump(t, 2.15, 0.35) * 7) });
        if (t >= 2.6 && t < 3.25) Object.assign(pose, { eyes: 'side', mouth: 'smile' });
        if (t >= 3.25) Object.assign(pose, { eyes: 'shut', mouth: 'grin' });
        return pose;
    },
    behind(ctx, t, { seat }) {
        cloud(ctx, CX + 6, 156 - seat, span(t, 2.15, 3.7), [rgb([3, 5, 1]), rgb([5, 6, 2]), rgb([2, 4, 0])], { dx: 46, dy: -14, size: 9, puffs: 6 });
    },
    front(ctx, t) {
        if (t > 0.65 && t < 1.7) say(ctx, 'BREATHE IN...', { x: CX + 24, y: 84, small: true });
        if (t > 2.15 && t < 2.6) mark(ctx, 'PFFT!', 206, 142, rgb([5, 7, 2]), 'bold 12px monospace');
        if (t > 2.75 && t < 3.6) say(ctx, '...AND OUT.', { x: CX + 24, y: 84, small: true });
    },
    cues: [[0.65, snd.inhale(1)], [1.75, snd.creak], [2.15, snd.puff], [2.75, snd.bliss]]
};

// --- Toni: a sleeping bouncer, and then not --------------------------------------------------------------

const toni = {
    line: 'SECURITY CHECK',
    seconds: 4,
    highlight: [2.0, 3.9],
    pose(t) {
        if (t < 1.1) return { mouth: 'snore', tilt: 0, bob: flip(t, 1.8), eyes: 'shut' };
        if (t < 1.3) return { mouth: 'flat', bob: -1, brows: 'angry' };
        const pose = { mouth: 'flat', brows: 'angry' };
        const crackAt = [1.45, 1.95].findIndex((from) => t > from && t < from + 0.35);
        if (crackAt >= 0) Object.assign(pose, { neck: { x: crackAt ? 5 : -5, y: 2 }, mouth: 'grit' });
        else if (t > 2.4 && t < 3.25) Object.assign(pose, { slip: 4, eyes: 'open', crouch: 0, free: t < 2.6 ? { x: -6, y: -10 } : null });
        else if (t >= 3.25 && t < 3.55) pose.free = { x: -5, y: -11 };
        return pose;
    },
    front(ctx, t, { head }) {
        if (t < 1.1) {
            const r = 1 + Math.round(((t * 1.8) % 1) * 4); // the bubble at her nose
            ball(ctx, rgb([5, 6, 7]), head.x + 11 + r, head.y + 9, r);
            rect(ctx, WHITE, head.x + 10 + r, head.y + 8 - (r >> 1), 1, 1);
            [0, 1].forEach((n) => { const age = (t * 0.9 + n * 0.5) % 1; mark(ctx, 'Z', head.x + 24 + Math.round(age * 8), head.y - Math.round(age * 14), rgb([5, 6, 7])); });
        }
        burst(ctx, head.x + 15, head.y + 9, t - 1.1, { count: 6, speed: 26, fall: 60, size: 1, seconds: 0.35, colours: [rgb([5, 6, 7])] });
        crack(ctx, 170, 118, t - 1.5);
        crack(ctx, 146, 118, t - 2);
        if (t > 1.5 && t < 1.85) mark(ctx, 'KNACK', 188, 112, WHITE);
        if (t > 2 && t < 2.35) mark(ctx, 'KNACK', 128, 112, WHITE);
        if (t > 2.6 && t < 3.25) say(ctx, 'NAME?', { y: 84 });
        ting(ctx, head.x + 11, head.y + 3, span(t, 3.35, 3.8), 7);
    },
    cues: [[0.1, (synth) => playSnore(synth)], [1.1, snd.pop], [1.5, snd.bone], [2, snd.bone], [2.65, snd.next], [3.35, snd.tingle]]
};

// --- Mitzi: a very careful yodel -----------------------------------------------------------------------------

/** The heap she stands in, up to the shoulders; `high` px above the ground. */
function heap(ctx, high) {
    const top = frame.floor - high;
    for (let y = top; y < frame.floor; y++) {
        const half = Math.round(16 + 25 * Math.sqrt((y - top) / high) + Math.sin(y * 0.9) * 1.5);
        rect(ctx, BLACK, CX - half - 1, y, half * 2 + 3, 1);
        rect(ctx, WHITE, CX - half, y, half * 2 + 1, 1);
        rect(ctx, rgb([5, 6, 7]), CX + half - 7, y, 7, 1);
        rect(ctx, rgb([4, 5, 6]), CX + half - 2, y, 2, 1);
    }
    rect(ctx, BLACK, CX - 15, top - 1, 31, 1);
    for (let i = 0; i < 16; i++) rect(ctx, rgb([5, 6, 7]), CX - 28 + ((i * 17) % 52), top + 12 + ((i * 23) % Math.max(1, high - 14)), 4, 1);
}

const mitzi = {
    line: 'A CAREFUL YODEL',
    seconds: 4.3,
    highlight: [2.2, 4.2],
    pose(t) {
        const pose = { act: { goggles: t > 0.35 && t < 3.9 ? 5 : 0 } };
        if (t < 0.5) pose.free = path(t, [[0, -15, 10], [0.25, -7, -15], [0.5, -7, -11]]);
        else if (t < 0.95) Object.assign(pose, { mouth: 'oh', bob: -1, puff: 1 });
        else if (t < 1.45) Object.assign(pose, { mouth: 'yodel', free: { x: -6, y: -9 } });
        else if (t < 2.25) Object.assign(pose, { mouth: 'flat', eyes: 'up', brows: 'worried', knees: flip(t, 14) && t > 1.7 ? [-1, 1] : [0, 0], bob: t > 1.7 ? flip(t, 14) : 0 });
        else if (t < 3.2) Object.assign(pose, { mouth: 'flat', bob: 3 });
        else Object.assign(pose, { mouth: 'grin', arms: t < 3.6 ? 'up' : 'rest', air: Math.round(hump(t, 3.2, 0.3) * 6) });
        return pose;
    },
    front(ctx, t, { head }) {
        if (t > 0.95 && t < 1.45) say(ctx, 'HOLLADIO?', { y: 86, small: true });
        if (t > 1.5 && t < 2.25) mark(ctx, '...', 184, 100, WHITE);
        if (t > 1.7 && t < 2.35) for (let i = 0; i < 14; i++) { // the first flakes
            const p = (t * 2.4 + i * 0.37) % 1;
            rect(ctx, WHITE, CX - 30 + ((i * 23) % 62), Math.round(44 + p * 100), i % 3 ? 2 : 3, 2);
        }
        if (t > 2.05 && t < 2.3) { // and the rest of it
            const y = Math.round(-20 + span(t, 2.05, 2.3) ** 2 * 120);
            for (const [dx, dy, r] of [[-18, 4, 13], [16, 2, 14], [0, -8, 17], [-4, 12, 15]]) ball(ctx, WHITE, CX + dx, y + dy, r);
        }
        if (t >= 2.3 && t < 3.2) {
            heap(ctx, frame.floor - 115);
            burst(ctx, CX, 118, t - 2.3, { count: 18, speed: 60, up: 20, fall: 110, seconds: 0.6 });
            if (t > 2.65) say(ctx, 'UPS.', { y: 84 });
        }
        if (t >= 3.2) burst(ctx, CX, 140, t - 3.2, { count: 26, speed: 95, up: 36, fall: 190, size: 4, seconds: 0.9, colours: [WHITE, WHITE, rgb([5, 6, 7])] });
        if (t > 3.35) ting(ctx, head.x + 13, head.y - 14, span(t, 3.4, 3.9), 5);
    },
    cues: [[0.38, snd.snap], [0.55, snd.inhale(0)], [0.95, snd.smallYodel], [1.65, snd.rumble], [2.28, snd.whump], [2.65, snd.pop], [3.2, snd.whump], [3.3, snd.tada]]
};

// --- Liesl: and the winner is... Gustl ------------------------------------------------------------------------

/** Her ticket, its left end at x; `bitten` letters of it are gone already. */
function ticket(ctx, x, y, text, colour, bitten = 0) {
    const wide = text.length * 4 + 9 - bitten * 4;
    if (wide < 6) return;
    box(ctx, colour, x, y, wide, 11);
    rect(ctx, BLACK, x + wide - 2, y, 1, 1);
    rect(ctx, BLACK, x + wide - 2, y + 10, 1, 1);
    if (bitten) for (const dy of [0, 4, 8]) rect(ctx, BLACK, x, y + dy, 1, 2); // teeth
    const rest = text.slice(bitten);
    ctx.save();
    ctx.font = '6px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = WHITE;
    drawText(ctx, rest, x + 5, y + 8);
    ctx.restore();
}

/** In her hand first, then at Gustl's mouth, then nowhere. */
function lot(ctx, t, from, eaten, text, colour, hand) {
    const p = ease(span(t, eaten - 0.25, eaten));
    const [x, y] = [Math.round(hand.x + 2 + (136 - hand.x) * p), Math.round(hand.y - 9 + (114 - hand.y + 9) * p)];
    if (t > from && t < eaten + 0.5) ticket(ctx, x, y, text, colour, t < eaten ? 0 : Math.floor((t - eaten) * 24));
}

const liesl = {
    line: 'THE LUCKY TICKET',
    seconds: 4.4,
    highlight: [2.5, 4.4],
    pose(t) {
        const pose = { act: {} };
        const gives = [[1.15, 1.42], [3, 3.55]]; // Gustl leans over and helps himself
        if (t < 1.5 || (t > 1.75 && t < 3.3)) {
            const from = t < 1.6 ? 0 : 1.75;
            pose.free = path(t - from, [[0, -15, 10], [0.3, -9, 8], [from ? 1.15 : 0.95, -9, 8], [from ? 1.4 : 1.2, -19, 1]]);
        }
        if (gives.some(([a, b]) => t > a - 0.12 && t < b)) pose.act.gape = true;
        if (t > 2.95 && t < 3.5) pose.act.reach = Math.round(hump(t, 2.95, 0.55) * 7);
        if ((t >= 1.42 && t < 1.95) || (t >= 3.55 && t < 4.2)) pose.act.munches = t > 3 ? 'gold' : 'pink';
        if (t < 1.2) Object.assign(pose, t > 0.45 ? { mouth: 'flat', brows: 'worried', eyes: 'open' } : { eyes: 'up' });
        else if (t < 2.05) pose.eyes = 'side';
        else if (t < 2.95) Object.assign(pose, { eyes: 'wide', mouth: 'grin', air: flip(t, 7) * 2, right: { x: 18, y: -11 } });
        else if (t < 3.75) Object.assign(pose, { eyes: 'wide', mouth: 'oh', brows: 'worried' });
        else Object.assign(pose, { eyes: 'sad', mouth: 'flat', brows: 'worried' });
        return pose;
    },
    front(ctx, t, { hand }) {
        lot(ctx, t, 0.25, 1.2, 'BLANK', rgb([6, 2, 4]), hand);
        lot(ctx, t, 2, 3.15, '1ST PRIZE', rgb([6, 3, 0]), hand);
        if (t > 2 && t < 3) {
            for (let i = 0; i < 5; i++) ting(ctx, 126 + ((i * 29) % 66), 92 + ((i * 17) % 40), span((t * 1.6 + i * 0.23) % 1, 0, 0.6), 4);
        }
        for (const from of [1.4, 3.15]) burst(ctx, 137, 122, t - from, { count: 7, speed: 26, fall: 120, size: 1, seconds: 0.5, colours: from > 2 ? [GOLD, WHITE] : [rgb([7, 3, 5]), WHITE] });
        if (t > 0.5 && t < 1.15) say(ctx, 'OH.', { y: 86 });
        if (t > 2.1 && t < 2.9) say(ctx, 'A TOASTER!!', { y: 83 });
        if (t > 3.3 && t < 3.85) say(ctx, 'GUSTL!!', { y: 84, colour: RED });
        if (t > 3.85) mark(ctx, 'MEEEH.', 126, 98, WHITE);
    },
    cues: [[0.3, snd.rip], [0.5, snd.blank], [1.45, snd.munch], [1.6, snd.munch], [2, snd.rip], [2.1, snd.jackpot], [3.2, snd.munch], [3.35, snd.munch], [3.5, snd.munch], [3.85, snd.bleat]]
};

// --- Traudl: just three drops ------------------------------------------------------------------------------------

const DROPS = [0.55, 1, 1.45];

const traudl = {
    line: 'JUST THREE DROPS',
    seconds: 4.2,
    highlight: [2.0, 3.9],
    pose(t) {
        const kick = t > 2.55 && t < 3.55;
        const pose = { act: { spring: kick ? 5 + Math.round(Math.sin(t * 26) * 5 * (1 - span(t, 2.6, 3.55))) + (t < 2.75 ? 4 : 0) : 0 } };
        if (t < 2.5) pose.free = path(t, [[0, -15, 10], [0.35, -7, -12], [1.7, -7, -12], [1.85, -3, -12], [2.35, -3, -12], [2.5, -15, 10]]);
        if (t > 0.35 && t < 1.7) Object.assign(pose, { mouth: 'oh', bob: DROPS.some((from) => t > from + 0.12 && t < from + 0.26) ? 1 : 0 });
        else if (t < 2.45 && t >= 1.7) Object.assign(pose, { mouth: 'kiss', bob: -1, puff: flip(t, 9), gulp: { at: (t * 4) % 1, hold: false } });
        else if (kick) Object.assign(pose, { mouth: t < 2.9 ? 'oh' : 'grin', flush: t < 3.1 ? 3 : 1, air: Math.round(hump(t, 2.55, 0.3) * 6 + (t > 2.9 ? flip(t, 6) * 2 : 0)), knees: flip(t, 12) ? [-1, 1] : [1, -1], free: { x: -21, y: flip(t, 8) ? -10 : 0 }, right: { x: 21, y: flip(t, 8) ? 0 : -10 }, slip: flip(t, 9) });
        else if (t >= 3.55) pose.mouth = 'grin';
        return pose;
    },
    front(ctx, t, { hand, mouth, head }) {
        if (t > 0.1 && t < 2.5) { // the bottle, upside down
            const [x, y] = [t < 1.7 ? mouth.x - 1 : mouth.x - 2, hand.y - 6];
            const at = t < 0.35 || t > 2.4 ? hand.x : x;
            const low = t > 1.7 && t < 2.4 ? 3 : 0;
            box(ctx, rgb(occasion.kids ? [5, 0, 2] : [4, 2, 0]), at - 4, y - 15 + low, 9, 12); // or is it raspberry syrup
            rect(ctx, rgb(occasion.kids ? [7, 4, 5] : [6, 4, 1]), at - 3, y - 14 + low, 2, 10);
            box(ctx, WHITE, at - 1, y - 3 + low, 3, 3);
            rect(ctx, WHITE, at - 3, y - 12 + low, 7, 6);
            if (occasion.kids) for (const [dx, dy, w] of [[-2, -11, 2], [1, -11, 2], [-2, -10, 5], [-1, -9, 3], [0, -8, 1]]) rect(ctx, RED, at + dx, y + dy + low, w, 1);
            else for (const [dx, dy, w, h] of [[0, -12, 1, 5], [-2, -10, 5, 1]]) rect(ctx, RED, at + dx, y + dy + low, w, h);
        }
        DROPS.forEach((from, i) => {
            if (t > from && t < from + 0.16) rect(ctx, rgb(occasion.kids ? [6, 0, 2] : [6, 3, 0]), mouth.x - 1, Math.round(hand.y - 5 + span(t, from, from + 0.16) * (mouth.y - hand.y + 6)), 2, 3);
            if (t > from && t < from + 0.42) say(ctx, `${['ONE', 'TWO', 'THREE'][i]}...`, { y: 85, small: true });
        });
        if (t > 1.75 && t < 2.45) say(ctx, '...FIFTY.', { y: 84 });
        if (t > 2.6 && t < 3.6) { // the heart drops do what they promise
            const big = flip(t, 5.5) ? 2 : 1;
            for (const [grow, colour] of [[1, BLACK], [0, RED]]) {
                [[0, 0, 2, 2], [3, 0, 2, 2], [0, 1, 5, 2], [1, 3, 3, 1], [2, 4, 1, 1]].forEach(([dx, dy, w, h]) =>
                    rect(ctx, colour, CX + 1 - 2 * big + dx * big - grow, 127 - big + dy * big - grow, w * big + grow * 2, h * big + grow * 2));
            }
        }
        for (const side of [-1, 1]) cloud(ctx, head.x + (side < 0 ? -4 : 18), head.y + 5, span(t, 2.6, 3.3), [WHITE, rgb([5, 6, 6])], { dx: side * 20, dy: -6, size: 4 }); // steam from both ears
        if (t > 3.6) say(ctx, 'HEALTHY!', { y: 85 });
    },
    cues: [...DROPS.map((from, i) => [from + 0.12, snd.drip(i)]), [1.75, snd.glug], [2.55, snd.boing], [2.65, (synth) => playHeartbeat(synth, 0.14)], [3, (synth) => playHeartbeat(synth, 0.14)], [3.3, (synth) => playHeartbeat(synth, 0.12)], [3.6, snd.tingle]]
};

export const WOMEN = { vroni, resi, zenzi, gretl, toni, mitzi, liesl, traudl };
