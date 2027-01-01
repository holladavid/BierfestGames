import { rgb } from '../../../render/palette.js';
import { view } from '../../../render/view.js';
import { CX, WHITE, ball, box, rect, stick } from '../../../shared/athlete/frontPixels.js';
import * as snd from '../../../shared/athlete/rituals/sounds.js';
import { burst, cloud, crack, ease, flip, frame, hump, mark, path, say, span, ting } from '../../../shared/athlete/rituals/props.js';
import { drawPrint } from '../../../shared/inn/paper.js';
import { bubble } from '../../../shared/tent/pixelMaps.js';
import { playSnore } from '../../../shared/trickSounds.js';
import { playShush } from '../sounds.js';
import { GOLD, RED, STEEL, WOOD, camera, dove, hangingSign, mass, parcel, skier, smallMedal, tell, toast, toaster, tray, wind } from './things.js';
import * as own from './sounds.js';

// What the eight women have signed up for, and get. How a wish is described: index.js.

const hands = (x, y) => ({ free: { x: -x, y }, right: { x, y } });

// --- Vroni: to be served. Just once -------------------------------------------------------------------------------------------

const SEAT = 25;
const vroni = {
    seconds: 6.2,
    gift: { at: 1.7, end: 4, by: 'master', draw: (ctx, x, y, t) => tray(ctx, x, y, { shake: flip(t, 12) * 2 - 1 }) },
    pose(t) {
        if (t < 0.7) return { crouch: Math.round(hump(t, 0.1, 0.6) * 6), eyes: 'side', mouth: 'gap', act: { handsFree: t > 0.35 } };
        const sits = { seat: SEAT, act: { handsFree: true } };
        if (t < 0.95) return { ...sits, crouch: -3, eyes: 'wide', mouth: 'oh' };
        if (t < 1.7) return { ...sits, eyes: 'wide', mouth: 'oh', ...hands(14, 22) };                                 // it is soft. It does not walk
        if (t < 2.9) return { ...sits, eyes: 'up', mouth: 'oh', brows: 'worried', ...hands(14, 22) };                // one does not hold a tray like that
        if (t < 4.4) return { ...sits, right: path(t, [[2.9, 6, 10], [3.2, 8, -3], [4.1, 8, -3], [4.4, 12, 16]]), eyes: 'shut', mouth: 'smile', bob: t > 3.2 && t < 4.1 ? -1 : 0 };
        return { ...sits, right: { x: 12, y: 16 }, free: path(t, [[4.4, -14, 20], [4.7, -22, -2], [5.9, -22, -2]]), eyes: 'wink', mouth: 'grin' };
    },
    behind(ctx, t, { seat }) {
        if (t < 0.6) return;
        for (const x of [CX - 12, CX + 9]) box(ctx, WOOD[0], x, 172 - SEAT + 3 + seat, 3, SEAT - 4 - seat); // a stool
        box(ctx, WOOD[0], CX - 15, 172 - SEAT + seat - 1, 30, 4);
    },
    front(ctx, t, { right, hand, belt }) {
        for (let i = 0; i < 5; i++) for (const side of [-1, 1]) if (t > 0.4) mass(ctx, CX + side * (23 + (i % 3) * 5) - 1, frame.floor - 13 - (i > 2 ? 12 : 0)); // ten of them, out of the way
        if (t > 1 && t < 2.1) tell(ctx, 'SO THIS IS SITTING.');
        if (t > 2.74 && t <= 2.95) tray(ctx, belt.x, belt.y - 10);
        if (t > 2.95) mass(ctx, right.x + 1, right.y - 11, t < 3.3 ? 1 : 1 - span(t, 3.3, 4.1) * 0.9);
        if (t > 4.65 && t < 5.9) { ball(ctx, GOLD, hand.x - 1, hand.y - 5, 2); ting(ctx, hand.x - 1, hand.y - 6, span(t, 4.7, 5.2), 5); }
        if (t > 4.7) tell(ctx, 'KEEP THE CHANGE.');
    },
    cues: [[0.35, snd.clinks], [0.75, snd.whoopee], [1.9, snd.clinks], [2.2, snd.clinks], [2.5, snd.clinks], [3.3, snd.gulp], [3.6, snd.gulp], [3.9, snd.gulp], [4.2, snd.sigh], [4.75, snd.tingle]]
};

// --- Resi: to finish a sentence. Any sentence ---------------------------------------------------------------------------------------

const SENTENCE = 'I AM SO HAPPY';
const [BEGINS, STOP, SOLD] = [0.9, 3.35, 5];
const saidBy = (t) => Math.max(0, Math.min(SENTENCE.length, Math.floor((t - BEGINS) / 0.165)));
const SHELF = { x: 226, y: 121 };             // the cloth of the bandstand, in screen coordinates
const soldSign = (ctx) => {
    box(ctx, rgb([7, 7, 5]), SHELF.x, SHELF.y, 36, 15);
    drawPrint(ctx, 'SOLD', SHELF.x + 7, SHELF.y + 2);
};
const resi = {
    seconds: 6,
    pose(t) {
        if (t < BEGINS) return { eyes: 'shut', mouth: 'oh', bob: -1, puff: 1, ...hands(12, 6) };
        if (t < STOP) return { eyes: t < 2 ? 'strain' : 'up', mouth: saidBy(t) % 2 ? 'oh' : 'flat', ...hands(12, 6) }; // one letter after the other
        if (t < 4.1) return { eyes: 'wide', mouth: 'oh', flush: 2, air: Math.round(hump(t, STOP + 0.1, 0.3) * 3) };
        if (t < SOLD - 0.25) return { eyes: 'side', mouth: 'flat', free: path(t, [[4.1, -15, 10], [SOLD - 0.3, -21, -12]]) };
        if (t < 5.3) return { eyes: 'wink', mouth: 'grin', free: { x: -21, y: 7 }, bob: 1 };
        return { eyes: 'wide', mouth: 'oh', brows: 'worried' };                                                           // that was the band
    },
    front(ctx, t, { hand }) {
        const letters = saidBy(t);
        if (letters && t < 4.15) say(ctx, `${SENTENCE.slice(0, letters)}${t > STOP ? '.' : ''}`, { x: CX + 16, y: 82 + frame.floor - 172 });
        if (t > STOP) burst(ctx, CX + 60, 100, t - STOP, { count: 16, speed: 60, up: 20, fall: 70, seconds: 0.9, colours: [GOLD, WHITE, RED] });
        if (t > 4.2 && t < 5.3) { stick(ctx, WOOD[0], hand.x - 9, hand.y + 3, hand.x, hand.y, 2); box(ctx, WOOD[1], hand.x - 14, hand.y - 1, 6, 11); }
        crack(ctx, CX - 34, 140, t - SOLD);
        if (t > SOLD) tell(ctx, 'SOLD!', { colour: RED });
    },
    over(ctx, t) {
        if (t > 4.2 && t < 5) bubble(ctx, '10 MARKS FOR THE BAND!', 118, 146, 163); // the butcher. He has always wanted one
        if (t > SOLD + 0.1) soldSign(ctx);
    },
    quiet: (t) => t < STOP,
    row: (t) => ({ still: t < STOP, claps: t > STOP && t < 4.2 }),
    cues: [[0.2, snd.inhale(1)], ...[...SENTENCE].map((char, i) => [BEGINS + (i + 1) * 0.165, own.letter(i), char]).filter(([, , char]) => char !== ' '), [STOP, own.fullStop], [4.2, snd.next], [SOLD, snd.gavel], [SOLD + 0.1, snd.tada]],
    stays: { draw: (ctx) => soldSign(ctx) }
};

// --- Zenzi: Gertrud made her do it ----------------------------------------------------------------------------------------------------------

/** Where Gertrud's face is, as quirks.js has it: `head` is the top left corner of Zenzi's. */
const gertrud = ({ head }, time, bloom = 0) => ({ x: head.x + 3 + Math.round(Math.sin(time * 1.6) + bloom * 40), y: head.y - 9 - Math.round(Math.sin(bloom * Math.PI) * 14 - bloom * 7) });
const bows = (t) => hump(t, 1.35, 0.75) * 0.24;
const zenzi = {
    seconds: 5.4,
    gift: { at: 0, end: 0, to: (body, t) => { const { x, y } = gertrud(body, t); return { x, y: y + 9 }; }, high: 14, draw: (ctx, x, y) => smallMedal(ctx, x, y) },
    pose(t) {
        const pose = { eyes: 'up', mouth: 'smile', bloom: Math.round(bows(t) * 12) / 12, act: { grown: t > 1.1 ? 3 : 0 } };
        if (t < 1.1) pose.mouth = 'oh';
        if (t > 3.3 && t < 4.2) Object.assign(pose, { mouth: 'talk', brows: 'worried' });
        if (t >= 4.2) Object.assign(pose, { eyes: 'up', mouth: 'flat', brows: 'worried' });
        return pose;
    },
    front(ctx, t, { head }) {
        const { x, y } = gertrud({ head }, t, Math.round(bows(t) * 12) / 12);
        if (t > 1.05) smallMedal(ctx, x, y + 10);
        if (t > 1.05 && t < 1.6) ting(ctx, x + 3, y + 8, span(t, 1.05, 1.5), 6);
        if (t > 2.1 && t < 3.3) tell(ctx, 'I THANK MYSELF.', { x: head.x + 22 });
        if (t > 3.35 && t < 4.2) tell(ctx, 'AND ME?', { small: true, y: 100 });
        if (t > 4.3) tell(ctx, 'WHO?', { x: head.x + 22 });
    },
    cues: [[0.4, snd.swish], [1.05, snd.tingle], [1.4, snd.grow], [2.1, snd.squeal], [3.35, snd.pop], [4.3, snd.squeal]],
    stays: { act: { grown: 3 }, draw: (ctx, { body, time }) => { const { x, y } = gertrud(body, time); smallMedal(ctx, x, y + 10); } }
};

// --- Gretl: inner peace. It has to get out ----------------------------------------------------------------------------------------------------------

const [OUT, OVER] = [1.7, 3.7];
const TUBA = { x: 267, y: 81 };               // the bell of it: the only place up there where nobody waves about with something
const gretl = {
    seconds: 5.8,
    pose(t) {
        if (t < 1.2) return { arms: 'up', eyes: 'shut', mouth: 'smile', puff: Math.round(span(t, 0.2, 1.2) * 2), bob: -1 };
        if (t < OUT) return { arms: 'up', eyes: 'strain', mouth: 'puffed', puff: 3, belly: 3, flush: 2, crouch: 2, knees: flip(t, 14) ? [-2, 2] : [-1, 1] };
        if (t < OVER) return { ...hands(21, -4), eyes: t < 2.1 ? 'wide' : 'shut', mouth: t < 2.1 ? 'oh' : 'smile', air: Math.round(ease(span(t, OUT, 2.3)) * 6 * (1 - ease(span(t, 3.4, OVER)))) + flip(t, 12), feet: [3, 3] };
        return { eyes: t < 4.6 ? 'up' : 'shut', mouth: 'smile', ...hands(3, 2) };
    },
    behind(ctx, t, { seat }) {
        for (const [from, dx, dy] of [[OUT, 60, -6], [OUT + 0.1, -60, -4], [2.3, 74, -16], [2.5, -74, -14], [2.9, 40, -30]]) cloud(ctx, CX, 158 - seat, span(t, from, from + 1.5), [rgb([3, 5, 1]), rgb([5, 6, 2]), rgb([2, 4, 0])], { dx, dy, size: 11, puffs: 7 });
    },
    front(ctx, t) {
        if (t > 0.3 && t < 1.3) tell(ctx, 'BREATHE IN...', { small: true });
        if (t > OUT && t < 3.3) mark(ctx, 'FFFFFFFFFFFT'.slice(0, 2 + Math.floor((t - OUT) * 8)), CX + 50, frame.floor - 12, rgb([5, 7, 2]), 'bold 8px monospace');
        if (t > 4 && t < 5.4) tell(ctx, '...AND OUT.', { small: true });
    },
    over(ctx, t) {
        if (t > OUT && t < OVER) { wind(ctx, t, { ...view, left: 104, way: 1, many: 16, top: 60 }); wind(ctx, t, { ...view, right: 104, many: 10, top: 60 }); }
        if (t > 2.9) { // peace has got out, and it is white
            const at = path(t, [[2.9, 118, 100], [3.6, 152, 62], [4.2, 200, 58], [4.7, 234, 80], [5.2, TUBA.x, TUBA.y - 2]]);
            dove(ctx, at.x, at.y, t, t > 5.2);
        }
    },
    others: (t, rank) => (t > OUT && t < OVER ? { sway: rank === 1 ? -3 : 3, lift: -4 - flip(t, 10) * 2, eyes: 'wide', mouth: 'oh' } : null),
    rush: (t) => (t > OUT && t < OVER ? 9 : 1), // the Ferris wheel has never been that fast
    row: (t) => ({ ducks: Math.round(17 * ease(span(t, 1.45, 1.65)) * (1 - ease(span(t, 4, 4.4)))) }),
    cues: [[0.3, snd.inhale(2)], [1.25, snd.creak], [OUT, own.release], [2.9, own.flutter], [3.4, own.flutter], [3.9, own.coo], [4.05, snd.bliss], [4.6, own.flutter]],
    stays: { draw: (ctx) => dove(ctx, TUBA.x, TUBA.y, 0, true) }
};

// --- Toni: she is on duty. This is her break --------------------------------------------------------------------------------------------------------------

const HOOKED = 1.15;
const FLASH = 3.1;
const toni = {
    seconds: 5.8,
    pose(t) {
        if (t < HOOKED) return { mouth: 'flat', brows: t > 0.4 ? 'angry' : null, bob: 0 };
        if (t < 1.7) return { mouth: 'oh', bob: -1 };
        const pose = { mouth: 'snore', bob: flip(t, 1.6), sway: Math.round(Math.sin(t * 1.6) * 2) };
        if (t > FLASH + 0.1 && t < 5.1) pose.right = t < FLASH + 0.25 ? { x: 20, y: 2 } : { x: 25, y: -5 };       // she sees everything, also with her eyes shut
        return pose;
    },
    front(ctx, t, { head, belt, right }) {
        const trembles = t < HOOKED ? flip(t, 11) : 0;
        const low = Math.round(ease(span(t, 0.1, HOOKED)) * 70) - 70;
        if (t < 1.9) { // a very long pole, and at the other end of it somebody whom one cannot see
            const end = t < HOOKED ? belt.y - 2 + low : belt.y - 2 - Math.round(ease(span(t, HOOKED + 0.15, 1.9)) * 90);
            stick(ctx, WOOD[0], belt.x + 1 + trembles, 60, belt.x + 1 + trembles, end - 9, 2);
        }
        hangingSign(ctx, belt.x + trembles, belt.y - 2 + (t < HOOKED ? low : 0), 'BREAK');
        if (t > 1.8) {
            const r = 1 + Math.round(((t * 1.6) % 1) * 4);
            ball(ctx, rgb([5, 6, 7]), head.x + 11 + r, head.y + 9, r);
            [0, 1].forEach((n) => { const age = (t * 0.9 + n * 0.5) % 1; mark(ctx, 'Z', head.x - 8 - Math.round(age * 8), head.y - Math.round(age * 14), rgb([5, 6, 7])); });
        }
        if (t > FLASH + 0.22 && t < 5.1) camera(ctx, right.x + 4, right.y - 2);
        crack(ctx, right.x + 4, right.y - 2, t - FLASH - 0.24);
        if (t > FLASH + 0.5 && t < 5) tell(ctx, 'NO PHOTOS.');
    },
    over(ctx, t) {
        if (t > 1.9 && t < 2.8) for (const [x, y] of [[22, 148], [142, 150], [226, 146]]) bubble(ctx, 'PSSST!', x, y, x + 6);
        if (t > FLASH && t < FLASH + 0.1) { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(view.left, 24, view.width, 176); }
    },
    quiet: (t) => t > 0.3,
    row: (t) => ({ still: t > 0.3 }),
    cues: [[0.2, snd.creak], [0.7, snd.creak], [HOOKED, snd.plop], [1.8, (synth) => playSnore(synth)], [1.95, (synth) => playShush(synth)], [FLASH, (synth) => synth.playCameraFlashSFX?.()], [FLASH + 0.24, own.crunch], [FLASH + 0.5, snd.next], [4.6, (synth) => playSnore(synth)]],
    stays: { draw: (ctx, { body: { belt } }) => hangingSign(ctx, belt.x, belt.y + 9, 'BREAK') }
};

// --- Mitzi: to thaw. From the inside ------------------------------------------------------------------------------------------------------------------------------

const [APPEARS, LEAVES] = [1.9, 3.7];
const thaw = (t) => Math.round(ease(span(t, 0.5, 2.5)) * 6) / 6;
const mitzi = {
    seconds: 5.7,
    pose(t) {
        const pose = { act: { melt: thaw(t) } };
        if (t < 0.6) Object.assign(pose, { eyes: 'up', mouth: 'smile' });
        else if (t < APPEARS) Object.assign(pose, { eyes: 'shut', mouth: 'smile', flush: 1 });
        else if (t < 2.6) Object.assign(pose, { eyes: 'up', mouth: 'flat', bob: 1 });
        else if (t < LEAVES) Object.assign(pose, { eyes: 'up', mouth: 'flat', brows: 'worried' });
        else if (t < 4.7) Object.assign(pose, { eyes: 'side', mouth: 'smile' });
        else Object.assign(pose, { mouth: 'grin', eyes: 'shut', flush: 1, arms: 'up' });
        return pose;
    },
    front(ctx, t, { head }) {
        const top = head.y - 11;
        for (let i = 0; i < 9 && t < 5; i++) { // the sun has a look at it, too
            const p = (t * 0.7 + i / 9) % 1;
            rect(ctx, i % 2 ? GOLD : rgb([7, 7, 4]), Math.round(CX + 82 - p * 62), Math.round(frame.floor - 84 + p * 18 + (i % 3) * 5), 5, 1);
        }
        for (let i = 0; i < 7; i++) { // drip, drip
            const age = (t * 1.5 + i * 0.29) % 1;
            if (t > 0.6 && t < 3.4) rect(ctx, rgb([5, 6, 7]), head.x - 4 + i * 4, Math.round(top + 8 + age * age * (frame.floor - top - 10)), 1, 3);
        }
        const wide = Math.round(span(t, 0.9, 2.8) * 24);
        if (wide) { rect(ctx, rgb([3, 5, 7]), CX - wide, frame.floor - 1, wide * 2, 2); rect(ctx, WHITE, CX - (wide >> 1), frame.floor - 1, wide >> 1, 1); }
        if (t > APPEARS && t < LEAVES) {
            const rises = Math.round((1 - ease(span(t, APPEARS, 2.3))) * 12);
            skier(ctx, CX - 7, top + 2 + rises, t > 2.4 && flip(t, 4) ? 'waves' : 'stands');
            if (t > 2.45) tell(ctx, 'WHERE IS THE LIFT?', { x: CX + 6 });
        } else if (t >= LEAVES && t < 5) { // over the shoulder, the elbow and the edge of the podium
            const at = path(t, [[LEAVES, CX - 7, top + 2], [3.95, CX - 14, head.y + 12], [4.15, CX - 24, head.y + 22], [4.4, CX - 34, frame.floor], [4.7, CX - 70, frame.floor + 24], [5, CX - 130, frame.floor + 44]]);
            skier(ctx, at.x, at.y, 'skis', true);
            for (let i = 1; i < 4; i++) rect(ctx, WHITE, at.x + 4 + i * 4, at.y - (i % 2) - 1, 2, 2);
        }
        if (t > 4.7) ting(ctx, head.x + 13, head.y - 6, span(t, 4.7, 5.3), 5);
    },
    cues: [[0.5, snd.drip(2)], [0.8, own.sizzle], [1.1, snd.drip(0)], [1.5, snd.drip(3)], [APPEARS, snd.pop], [2.45, snd.smallYodel], [LEAVES, own.downhill], [4.4, snd.whump], [4.7, snd.tada]],
    stays: { act: { melt: 1 } }
};

// --- Liesl: toaster number 15. Gustl wants the hops ----------------------------------------------------------------------------------------------------------------------

const [DING, CAUGHT] = [3, 3.75];
const liesl = {
    seconds: 5.8,
    gift: { at: 0, end: 4, draw: (ctx, x, y) => toaster(ctx, x, y, { hops: 1 }) },
    pose(t) {
        const eats = t > 1.5 && t < 2.6;
        const pose = { act: { munches: eats && flip(t, 5) ? 'gold' : null, reach: eats ? 4 + flip(t, 5) * 3 : t > DING + 0.3 && t < CAUGHT + 0.1 ? 6 : 0, gape: (eats && !flip(t, 5)) || (t > DING + 0.3 && t < CAUGHT) } };
        if (t < 1.05) return { ...pose, eyes: 'wide', mouth: 'oh' };
        Object.assign(pose, hands(8, 14));
        if (t < 2.4) Object.assign(pose, { eyes: 'wide', mouth: 'grin', air: t < 1.9 ? flip(t, 7) * 2 : 0, flush: 1 });
        else if (t < DING) Object.assign(pose, { eyes: 'side', mouth: 'smile', bob: 1 });
        else if (t < CAUGHT) Object.assign(pose, { eyes: 'up', mouth: 'oh', bob: -1 });
        else if (t < 4.5) { Object.assign(pose, { eyes: 'wide', mouth: 'oh', brows: 'worried' }); pose.act.munches = 'gold'; } else Object.assign(pose, { eyes: 'side', mouth: 'grin' });
        return pose;
    },
    front(ctx, t, { belt }) {
        if (t > 1.05) toaster(ctx, belt.x, belt.y - 8, { hops: 1 - span(t, 1.5, 2.6), up: t > DING && t < DING + 0.06 ? 5 : 0 });
        if (t > 1.1 && t < 2.2) tell(ctx, 'NUMBER 15!');
        const p = span(t, DING + 0.05, CAUGHT);
        if (p > 0 && p < 1) toast(ctx, Math.round(belt.x + (128 - belt.x) * p), Math.round(belt.y - 18 + (112 - belt.y + 18) * p - Math.sin(p * Math.PI) * 42));
        burst(ctx, 130, 114, t - CAUGHT, { count: 7, speed: 24, fall: 110, size: 1, seconds: 0.5, colours: [rgb([6, 4, 1]), rgb([7, 6, 3])] });
        if (t > CAUGHT + 0.25 && t < 4.7) mark(ctx, 'MEEEH.', 122, 96, WHITE);
        if (t > 4.6) tell(ctx, 'NOW I NEED BREAD.');
    },
    cues: [[0.4, snd.swish], [1.1, snd.jackpot], [1.6, snd.munch], [1.9, snd.munch], [2.2, snd.munch], [2.5, own.lever], [DING, own.ding], [CAUGHT, snd.munch], [CAUGHT + 0.2, snd.bleat], [4.6, snd.pop]],
    stays: { draw: (ctx, { x, y }) => toaster(ctx, x + 22, y - 6) }
};

// --- Traudl: new knees. First prize will do ---------------------------------------------------------------------------------------------------------------------------------

const [FITTED, DANCES, GIVES_UP] = [1.5, 1.9, 4.1];
const steps = (t) => Math.floor((t - DANCES) * (t < 3 ? 6 : 9)); // faster and faster
/** They are made of the same steel as the tent. */
const newKnees = (ctx, look, x, floor, knees = [0, 0], up = [0, 0]) => [-6, 6].forEach((dx, i) => {
    const at = x + dx + knees[i] - 3;
    box(ctx, STEEL[0], at, floor - 12 - up[i], 6, 5);
    rect(ctx, WHITE, at + 1, floor - 12 - up[i], 2, 1);
    rect(ctx, RED, at + 2, floor - 10 - up[i], 2, 2);
});
const dance = (t) => {
    const n = steps(t);
    const out = n % 4 < 2;
    return { knees: out ? [-3, 3] : [3, -3], feet: n % 2 ? [6, 0] : [0, 6], air: n % 2 ? 2 : 0 };
};
const traudl = {
    seconds: 6,
    gift: { at: 0, end: -4, draw: (ctx, x, y) => parcel(ctx, x, y, ['KNEES']) },
    pose(t) {
        if (t < 1.05) return { eyes: null, mouth: 'oh' };
        if (t < DANCES) return { crouch: t < FITTED ? 5 : 0, knees: t < FITTED ? [-3, 3] : [0, 0], mouth: 'grin', ...(t < FITTED ? hands(10, 22) : {}) };
        if (t < 5.2) return { ...dance(t), mouth: 'grin', flush: 2, act: { spring: 2 + (steps(t) % 2) * 3 }, ...(steps(t) % 8 < 4 ? { free: { x: -21, y: -8 }, right: { x: 21, y: 2 } } : { free: { x: -21, y: 2 }, right: { x: 21, y: -8 } }), mirrored: t > 3 && steps(t) % 6 === 5 };
        return { mouth: 'grin', flush: 1, act: { spring: flip(t, 9) }, ...hands(17, 8) };
    },
    front(ctx, t, { head }) {
        burst(ctx, CX, 142, t - 1.1, { count: 14, speed: 50, fall: 80, seconds: 0.6, size: 3, colours: [rgb([6, 4, 2]), rgb([7, 5, 3]), RED] }); // paper
        const { knees, feet, air } = t >= DANCES && t < 5.2 ? dance(t) : { knees: [0, 0], feet: [0, 0], air: 0 };
        if (t > FITTED) newKnees(ctx, null, CX, frame.floor - air, knees, feet);
        if (t > FITTED) for (const dx of [-6, 6]) ting(ctx, CX + dx, frame.floor - 14, span(t, FITTED, FITTED + 0.4), 7);
        if (t > DANCES && t < 5.2 && steps(t) % 3 === 0) mark(ctx, 'KLACK', CX + (steps(t) % 2 ? 34 : -34), frame.floor - 8, STEEL[0], '6px monospace');
        if (t > 4.9) tell(ctx, 'ONCE MORE!', { x: head.x + 24 });
    },
    over(ctx, t, { seat }) {
        if (t > GIVES_UP && t < 5.8 && seat) bubble(ctx, 'MEDIC!', seat.x - 13, 158, seat.x);
    },
    others: (t, rank) => (t > DANCES && t < 5 ? { bob: flip(t + rank * 0.1, 6), knees: flip(t, 6) ? [-1, 1] : [1, -1], mouth: 'grin' } : null),
    row: (t) => ({ hops: t > DANCES && t < 5.2 ? steps(t) % 2 : 0, who: { kommandant: t < DANCES ? 0 : t < GIVES_UP ? -(steps(t) % 2) * 5 : Math.min(13, Math.floor((t - GIVES_UP) * 40)) } }), // he wanted to show her how it is done
    cues: [[0.4, snd.swish], [1.1, snd.rip], [1.3, own.lever], [FITTED, snd.tingle], [DANCES, own.twoStep], [DANCES, own.taps(7, 1 / 6)], [3, own.taps(20, 1 / 9)], [3.2, own.twoStep], [GIVES_UP, snd.thud], [4.9, snd.tada]],
    stays: { draw: (ctx, { x, y, look, air = 0 }) => newKnees(ctx, look, x, y - air) }
};

export const WOMEN = { vroni, resi, zenzi, gretl, toni, mitzi, liesl, traudl };
