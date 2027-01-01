import { rgb } from '../../../render/palette.js';
import { drawFrontFigure } from '../../../shared/athlete/front.js';
import { BLACK, CX, FEET, WHITE, rect } from '../../../shared/athlete/frontPixels.js';
import { SVETLANA_LOOK } from '../../../shared/athlete/looks.js';
import * as snd from '../../../shared/athlete/rituals/sounds.js';
import { burst, bus, cloud, cushion, ease, flip, frame, hump, mark, path, span, ting } from '../../../shared/athlete/rituals/props.js';
import { playSmooch, playSnore } from '../../../shared/trickSounds.js';
import { halo, heart } from '../../../shared/trickArt.js';
import { playStamp } from '../../../shared/inn/sounds.js';
import { view } from '../../../render/view.js';
import { bubble } from '../../../shared/tent/pixelMaps.js';
import { GOLD, RED, bill, dumpling, heaven, heavenlyArm, lipstick, mass, peg, pretzel, tell, voice, wind } from './things.js';
import * as own from './sounds.js';

// What the eight men have signed up for, and get. How a wish is described: index.js.

const hands = (x, y) => ({ free: { x: -x, y }, right: { x, y } });

// --- Sepp: a cushion. For the chair ---------------------------------------------------------------------------------

const SITS = 1.35;
const sepp = {
    seconds: 5.4,
    gift: { at: 0, end: 2, draw: (ctx, x, y) => cushion(ctx, x, y + 6, 27, 10) },
    pose(t) {
        const down = Math.round(ease(span(t, SITS, SITS + 0.18)) * 9) - (t > 4.5 ? flip(t, 5) * 2 : 0);
        const pose = { crouch: down, knees: down > 3 ? [-2, 2] : [0, 0] };
        if (t < 1.05) Object.assign(pose, { eyes: 'side', mouth: 'oh' });
        else if (t < SITS) Object.assign(pose, { eyes: 'side', mouth: 'smile', ...(t < 1.2 ? hands(12, 12) : { right: { x: 20, y: 14 } }) }); // round the back
        else if (t < 2.1) Object.assign(pose, { eyes: 'wide', mouth: 'oh', puff: 1 });
        else if (t < 3.1) Object.assign(pose, { eyes: 'shut', mouth: 'smile' });
        else if (t < 4.2) Object.assign(pose, { eyes: 'side', mouth: 'oh', brows: 'worried' });
        else Object.assign(pose, { eyes: 'shut', mouth: 'grin' });
        return pose;
    },
    behind(ctx, t, { seat }) {
        if (t < 1.2) return;
        const down = ease(span(t, SITS, SITS + 0.18)) * 9;
        cushion(ctx, CX, 163 - seat + down * 0.5, 42 + Math.round(down * 0.7), 9 - Math.round(down * 0.3));
    },
    front(ctx, t, { belt }) {
        if (t > 1.05 && t < 1.2) cushion(ctx, belt.x, belt.y - 2, 27, 10);
        burst(ctx, CX, 150, t - SITS - 0.1, { count: 14, speed: 40, fall: 30, up: 22, seconds: 1 }); // feathers
        const oak = rgb([7, 5, 2]); // it is the chair that talks, and it has no mouth
        const top = 98 + frame.floor - FEET;
        if (t > 2 && t < 3.1) mark(ctx, 'AAAAAH...', CX - 40, top, oak);
        if (t > 3.1 && t < 4.1) tell(ctx, 'WHO WAS THAT?');
        if (t > 4.2) mark(ctx, 'NOBODY.', CX - 40, top, oak);
    },
    cues: [[0.4, snd.swish], [1.1, snd.pat], [1.25, snd.pat], [SITS + 0.05, snd.whoopee], [2, own.woodSigh], [3.1, snd.next], [4.2, snd.creak]],
    stays: { under: (ctx, { x, y, look }) => cushion(ctx, x, y - 9 - look.build.legs, 42, 8) }
};

// --- Xaver: something that goes down smoother --------------------------------------------------------------------------

const BITE = 1.6;
const DOWN = 3.8;
const chews = (t) => t > BITE + 0.1 && t < DOWN;
const xaver = {
    seconds: 5.3,
    gift: { at: 0, end: 10, draw: (ctx, x, y, t) => dumpling(ctx, x, y, t) },
    pose(t) {
        const pose = this.eats(t);
        return t < 1.05 || t > 4.6 ? pose : { ...pose, right: path(t, [[1.05, 4, 10], [1.3, 12, 2], [1.5, 6, -6], [BITE + 0.1, 6, -6], [2, 21, -2], [4.3, 21, -2], [4.6, 15, 10]]) };
    },
    eats(t) {
        if (t < 0.6) return { eyes: 'up', mouth: 'oh' };
        if (t < 1.3) return { eyes: 'wide', mouth: 'oh' };
        if (t < BITE) return { eyes: 'wide', mouth: 'wail' };
        if (chews(t)) {
            const side = flip(t, 4);
            return { eyes: t < 2 ? 'wide' : 'shut', mouth: side ? 'puffed' : 'grit', puff: side ? 3 : 1, bob: side, brows: t < 2 ? 'worried' : null };
        }
        if (t < DOWN + 0.35) return { eyes: 'shut', mouth: 'smile', gulp: { at: span(t, DOWN, DOWN + 0.35), hold: false }, bob: -1 };
        return { eyes: 'hearts', mouth: 'gold', flush: 1 };
    },
    front(ctx, t, { mouth, right }) {
        if (t > 1.05 && t < 4.4) dumpling(ctx, right.x + 1, right.y - 14, t, t < BITE ? 1 : t < DOWN - 0.9 ? 0.5 : 0);
        burst(ctx, mouth.x, mouth.y, t - BITE, { count: 9, speed: 26, fall: 110, size: 1, seconds: 0.5, colours: [rgb([7, 6, 3]), rgb([5, 6, 2])] });
        if (t > 1.8 && t < DOWN) mark(ctx, flip(t, 2) ? 'NOM' : 'MMH', CX - 34, 104 - flip(t, 2) * 3, rgb([7, 6, 3]));
        if (t > DOWN + 0.5) tell(ctx, 'TEETH! WHO KNEW?');
    },
    others: (t) => (chews(t) && t > 1.8 ? { puff: flip(t, 4) ? 3 : 0, mouth: flip(t, 4) ? 'puffed' : 'grit' } : null),
    row: (t) => ({ chews: chews(t) && t > 1.8 }),
    cues: [[0.4, snd.swish], [BITE, snd.munch], ...[1.8, 2.3, 2.8, 3.3].map((from) => [from, own.munches]), [DOWN + 0.05, snd.gulp], [DOWN + 0.5, snd.tingle]]
};

// --- Flori: officially, the beer. Also, Svetlana --------------------------------------------------------------------------

const KISS = 1.55;
const flori = {
    seconds: 5.5,
    pose(t) {
        if (t < 0.5) return { eyes: 'up', mouth: 'smirk' };
        if (t < KISS) return { eyes: 'side', mouth: t < 1.1 ? 'grin' : 'oh', free: path(t, [[0.5, -15, 10], [0.75, -9, -15], [1.1, -3, -17], [1.4, -15, 10]]) };
        if (t < 4) return { eyes: 'hearts', mouth: 'grin', flush: 3, knees: flip(t, 7) ? [-3, 3] : [-1, 1], crouch: 2 + flip(t, 7), act: { poof: t < 2.2 ? 3 : 0 } };
        return { eyes: 'wide', mouth: 'oh', brows: 'worried', flush: 1 };
    },
    behind(ctx, t) { // she comes up the steps at the back, as she comes everywhere: as if there was applause
        const up = ease(span(t, 0.4, 0.8)) * (1 - ease(span(t, 5, 5.4)));
        if (up <= 0) return;
        const leans = Math.round(hump(t, KISS - 0.4, 0.8) * 9);
        const books = t > 2.7 && t < 5;
        const her = drawFrontFigure(ctx, SVETLANA_LOOK, CX + 35 - leans, FEET + Math.round((1 - up) * 70), {
            time: t, shadow: false, bob: flip(t, 2), sway: -leans >> 1, eyes: t > KISS - 0.2 && t < KISS + 0.3 ? 'shut' : books ? 'side' : 'wink', mouth: t > KISS - 0.35 && t < KISS + 0.2 ? 'kiss' : 'smirk',
            ...(books ? { free: { x: -9, y: 5 }, right: { x: 7 + flip(t, 9) * 3, y: 2 + flip(t, 5) } } : {})
        });
        for (const [colour, x, y, w, h] of [[BLACK, 6, -3, 6, 6], [rgb([1, 4, 1]), 10, 1, 3, 2], [rgb([7, 0, 1]), 7, -2, 4, 4], [rgb([4, 0, 0]), 8, -1, 2, 2]]) rect(ctx, colour, her.head.x + x, her.head.y + y, w, h); // the rose she wears at the judges' table
        if (!books) return;
        const [x, y] = [her.hand.x + 6, her.hand.y - 1]; // she is the treasurer
        rect(ctx, BLACK, x - 9, y - 6, 19, 12); rect(ctx, rgb([4, 1, 0]), x - 8, y - 5, 17, 10); rect(ctx, WHITE, x - 7, y - 5, 7, 8); rect(ctx, WHITE, x + 1, y - 5, 7, 8);
        for (let i = 0; i < 3; i++) rect(ctx, rgb([2, 2, 5]), x + 2, y - 4 + i * 2, Math.max(0, Math.min(5, Math.round((t - 2.8 - i * 0.35) * 14))), 1);
    },
    front(ctx, t, { mouth }) {
        if (t > KISS) lipstick(ctx, mouth.x + 4, mouth.y - 5);
        burst(ctx, mouth.x + 8, mouth.y - 3, t - KISS, { count: 12, speed: 50, fall: 30, seconds: 0.8, colours: [rgb([7, 0, 2]), rgb([7, 4, 5])] });
        for (let i = 0; i < 4; i++) { const age = t - KISS - i * 0.25; if (age > 0 && age < 1.1) heart(ctx, Math.round(mouth.x - 20 + i * 9 + Math.sin(age * 6 + i) * 3), Math.round(mouth.y - 14 - age * 22), { big: i % 2 === 0 }); }
        if (t > KISS && t < KISS + 0.6) mark(ctx, 'SMACK!', CX - 34, 100, rgb([7, 2, 4]));
        if (t > 3.9 && t < 5.2) tell(ctx, 'KISS: 2 MARKS.', { x: CX + 42 });
    },
    cues: [[0.5, snd.shriek], [KISS, (synth) => playSmooch(synth)], [KISS + 0.1, snd.tingle], [2.9, snd.swish], [3.3, snd.swish], [3.9, own.fullStop]],
    stays: { draw: (ctx, { body: { mouth } }) => lipstick(ctx, mouth.x + 4, mouth.y - 5) }
};

// --- Hias: fresh air. Everybody else wants it too ----------------------------------------------------------------------------

const PEGS = [0.5, 0.85];                   // second, third
const GALE = 1.7;
const STILL = 3.5;
const nose = ({ mouth }) => [mouth.x, mouth.y - 1];
const hias = {
    seconds: 5.7,
    pose(t) {
        const blows = t > GALE && t < STILL;
        const pose = { act: { noFlies: t > GALE + 0.35 } };
        if (t < GALE) Object.assign(pose, { eyes: 'side', mouth: 'flat' });
        else if (blows) Object.assign(pose, { eyes: 'shut', mouth: 'oh', lift: -1 - flip(t, 11) * 2, tilt: -2 - flip(t, 9), sway: -2, puff: 2, belly: Math.round(span(t, GALE, STILL) * 4), bob: -1 });
        else if (t < 4.4) Object.assign(pose, { eyes: 'shut', mouth: 'smile', belly: Math.round((1 - span(t, STILL, 4)) * 4) });
        else Object.assign(pose, { eyes: 'side', mouth: 'smile' });
        return pose;
    },
    front(ctx, t, { mouth, belt }) {
        if (t < GALE + 0.3) for (let i = 0; i < 3; i++) cloud(ctx, belt.x - 14 + i * 14, belt.y, (t * 0.7 + i * 0.33) % 1, [rgb([3, 5, 1]), rgb([5, 6, 2])], { dx: 8, dy: -26, size: 4, puffs: 2 });
        cloud(ctx, mouth.x - 14, mouth.y + 14, span(t, GALE + 0.1, 3.4), [rgb([3, 5, 1]), rgb([5, 6, 2]), rgb([2, 4, 0])], { dx: -150, dy: -40, size: 13, puffs: 8 }); // twenty years of cabbage
        cloud(ctx, belt.x, belt.y - 6, span(t, GALE + 0.3, 3.5), [rgb([3, 5, 1]), rgb([5, 6, 2]), rgb([2, 4, 0])], { dx: -190, dy: -60, size: 15, puffs: 8 });
        if (t > STILL + 0.1 && t < 4.5) tell(ctx, 'AAAH. FRESH.');
    },
    over(ctx, t, { bodies }) {
        PEGS.forEach((from, i) => { if (t > from && bodies[i + 1]) peg(ctx, ...nose(bodies[i + 1]), Math.min(1, (t - from) * 6)); });
        if (t > GALE && t < STILL) wind(ctx, t, view);
        for (const [from, text] of [[4.5, 'COUGH...'], [5.1, 'COUGH?']]) if (t > from && t < from + 0.6) voice(ctx, text, view.left + 30, 46 - Math.floor((t - from) * 5)); // and there lives the echo
    },
    others: (t, rank) => (t > PEGS[rank - 1] ? { eyes: t < PEGS[rank - 1] + 0.5 ? 'wide' : null, mouth: 'flat', ...(t > GALE && t < STILL ? { sway: -2, lift: -flip(t, 9) } : {}) } : { eyes: 'side', mouth: 'puffed', puff: 2 }),
    row: (t) => ({ holds: t > 0.2 && t < STILL }),
    cues: [[PEGS[0], own.clack], [PEGS[1], own.clack], [1.3, snd.rumble], [GALE, own.gale], [STILL + 0.1, snd.bliss], [4.5, own.cough(1.3, -0.6)], [5.1, own.cough(1, -0.8)]],
    stays: { draw: (ctx, { bodies }) => [1, 2].forEach((rank) => { if (bodies[rank]) peg(ctx, ...nose(bodies[rank])); }) }
};

// --- Wastl: nobody has told him he entered ---------------------------------------------------------------------------------------

const wastl = {
    seconds: 5.4,
    pose(t) {
        if (t < 1.2) return { mouth: 'snore', eyes: 'shut', tilt: 1, bob: flip(t, 1.6), neck: { x: 2, y: 2 } };
        if (t < 1.75) return { mouth: 'snore', eyes: 'shut', bob: flip(t, 9) }; // somebody taps him on the shoulder
        if (t < 4) return { eyes: 'shut', mouth: t > 2.7 && t < 3.5 ? 'talk' : 'flat', act: { eye: t < 1.95 ? 1 : t < 2.3 ? 3 : t < 2.65 ? 4 : t < 3.75 ? 2 : 1 } };
        return { mouth: t > 4.8 ? 'snore' : 'smile', eyes: 'shut', bob: flip(t, 1.6), ...hands(23, -1) };
    },
    front(ctx, t, { head }) {
        if (t < 1.2 || t > 4.9) [0, 1].forEach((n) => { const age = (t * 0.9 + n * 0.5) % 1; mark(ctx, 'Z', head.x - 10 - Math.round(age * 8), head.y - Math.round(age * 14), rgb([5, 6, 7])); });
        if (t > 2.65 && t < 3.9) tell(ctx, 'ENTERED WHAT?');
        if (t > 4.1 && t < 4.9) tell(ctx, 'OM.', { small: true });
    },
    over(ctx, t) {
        if (t > 0.25 && t < 1.7) bubble(ctx, 'YOU WON, WASTL!', 131, 30, 194); // the loudspeaker on the mast
    },
    pats: [1.2, 1.75],
    row: (t) => ({ still: t > 1.8 && t < 4 }),
    cues: [[0.1, (synth) => playSnore(synth)], [0.35, snd.babble], [1.25, own.knock], [1.5, own.knock], [1.85, snd.rise], [2.65, snd.next], [4.1, snd.om]]
};

// --- Korbi: anarchy. And a small pretzel, please --------------------------------------------------------------------------------------

const korbi = {
    seconds: 5.6,
    gift: { at: 0, end: 8, draw: (ctx, x, y) => pretzel(ctx, x, y) },
    pose(t) {
        if (t < 1.1) return { eyes: t > 0.5 ? 'up' : 'side', mouth: t > 0.5 ? 'smile' : 'sneer' };
        const both = hands(5, 5);
        if (t < 2.9) return { ...both, eyes: t < 1.7 ? 'up' : 'shut', mouth: 'smile', flush: 1, knees: [1, -1] };
        if (t < 3.3) return { ...both, eyes: 'chase', mouth: 'flat', brows: 'worried', flush: 1 }; // somebody may have heard that
        if (t < 4.4) return { arms: 'up', eyes: 'strain', mouth: 'wail', brows: 'angry', act: { raise: 2 + flip(t, 9) * 2 }, bob: flip(t, 9), knees: flip(t, 9) ? [-2, 2] : [0, 0] };
        return { ...hands(4, -8 - flip(t, 6)), eyes: 'shut', mouth: flip(t, 6) ? 'puffed' : 'smile', flush: 1 };
    },
    front(ctx, t, { belt, mouth, hand, head }) {
        if (t > 1.05 && t < 3.3) pretzel(ctx, belt.x, belt.y - 14);
        else if (t >= 3.3 && t < 4.4) pretzel(ctx, CX - 17, head.y - 6 + flip(t, 9));
        else if (t >= 4.4) pretzel(ctx, (hand?.x ?? mouth.x) + 4, mouth.y + 3);
        if (t > 1.3 && t < 1.8) ting(ctx, belt.x + 3, belt.y - 17, span(t, 1.3, 1.8), 5);
        if (t > 1.7 && t < 2.9) tell(ctx, 'THANK YOU.', { small: true });
        if (t > 3.35 && t < 4.4) tell(ctx, 'I MEAN: ANARCHY!', { colour: RED });
        if (t > 4.5) burst(ctx, mouth.x, mouth.y + 2, (t - 4.5) % 0.34, { count: 5, speed: 18, fall: 90, size: 1, seconds: 0.3, colours: [rgb([6, 3, 0])] });
        if (t > 4.7) heart(ctx, head.x + 19, head.y - Math.round((t - 4.7) * 10), { big: false });
    },
    cues: [[0.4, snd.swish], [1.3, snd.tingle], [1.7, snd.pop], [2.95, snd.plop], [3.35, snd.chord(164.81)], [3.7, snd.chord(220)], [4.5, snd.munch], [4.85, snd.munch], [5.2, snd.munch]]
};

// --- Girgl: the angel has not been paid since May ----------------------------------------------------------------------------------------

const HEAVEN = { x: 166, y: 38 };
const girgl = {
    seconds: 6.4,
    pose(t) {
        if (t < 0.8) return { eyes: 'up', mouth: 'flat', brows: 'worried' };
        if (t < 2) return { eyes: t < 1.4 ? 'side' : 'wide', mouth: t < 1.4 ? 'flat' : 'oh', brows: 'worried', gulp: t > 1.5 ? { at: span(t, 1.5, 1.9), hold: false } : null };
        if (t < 2.7) return { right: path(t, [[2, 15, 10], [2.35, 21, -4], [2.7, 21, -10]]), eyes: 'side', mouth: 'grin', brows: 'worried' };
        const reads = { right: { x: 22, y: -4 } }; // now he may keep it
        if (t < 4.4) return { ...reads, eyes: 'up', mouth: t < 3.8 ? 'flat' : 'oh' };
        return { ...reads, eyes: 'up', mouth: 'gold' };
    },
    front(ctx, t, { right }) {
        if (t > 2.75) bill(ctx, right.x + 9, right.y - 4, t > 4.4);
        if (t > 2.05 && t < 2.72) mass(ctx, right.x + 3, right.y - 10);
        if (t > 4.6) halo(ctx, CX, 74 + frame.floor - FEET + 6);
    },
    over(ctx, t) {
        const down = ease(span(t, 0.15, 0.65)) * (1 - ease(span(t, 5.8, 6.3)));
        const [x, y] = [HEAVEN.x, Math.round(HEAVEN.y - (1 - down) * 40)];
        const drinks = t > 3 && t < 4;
        const reach = path(t, [[0.7, 156, 30], [1, 134, 58], [2.35, 134, 58], [2.65, 126, 60], [3, 160, 30], [4, 160, 30], [4.25, 138, 40], [4.4, 138, 50], [4.6, 138, 40], [4.9, 156, 30]]);
        const out = t > 0.75 && t < 3 || t > 4 && t < 4.9;
        if (t > 1 && t < 2.75) bill(ctx, t < 2.4 ? 134 : 144, 66);
        if (out) heavenlyArm(ctx, x, y - 6, reach.x, reach.y);
        if (t >= 2.72 && t < 3.05) mass(ctx, reach.x, reach.y - 8);
        heaven(ctx, x, y, t, drinks);
        if (drinks) voice(ctx, flip(t, 4) ? 'GLUG' : 'GLUG GLUG', x, y - 5, rgb([2, 3, 6]), '6px monospace');
        if (t > 4.7 && t < 5.8) bubble(ctx, 'NEXT YEAR: TWO.', 145, y + 8, x);
    },
    cues: [[0.2, snd.rise], [1, snd.swish], [1.55, snd.gulp], [2.3, snd.heave], [2.7, snd.pop], [3.05, own.longDrink], [4.4, (synth) => playStamp(synth)], [4.6, snd.tingle], [4.75, snd.burp]],
    stays: { draw: (ctx, { body: { head } }) => halo(ctx, head.x + 7, Math.max(27, head.y - 24)) }
};

// --- Alois: he thought this was the bus stop ------------------------------------------------------------------------------------------------

const STOPS_AT = 72;                          // x of its tail, in screen coordinates; right behind him
const HILL = 121;                             // y of the road
const [ARRIVES, GOES] = [1.4, 4.1];
const busAt = (t) => (t < ARRIVES ? STOPS_AT + (1 - ease(span(t, 0.1, ARRIVES))) * (view.right - STOPS_AT + 10) : STOPS_AT - ease(span(t, GOES, GOES + 1.3)) * (STOPS_AT - view.left + 80));
const alois = {
    seconds: 6.4,
    pose(t) {
        if (t < 1.4) return { eyes: null, mouth: t > 0.5 ? 'oh' : 'flat', bob: t > 0.5 ? -1 : 0 };
        if (t < 2.5) return { mouth: 'grin', air: flip(t, 6), flush: 2 };                                 // sixty years, and there it is
        if (t < 3) return { mouth: 'flat', brows: 'worried' };                                             // the medal. The bus. The medal
        if (t < 4.6) return { free: { x: -22, y: -8 - flip(t, 6) * 4 }, mouth: 'smile', brows: null };
        if (t < 5.5) return { mouth: 'smile' };
        return { mouth: 'oh', brows: 'worried', flush: 1 };
    },
    far(ctx, t) {
        const x = Math.round(busAt(t));
        const drives = t < ARRIVES - 0.1 || t > GOES;
        ctx.save();
        ctx.translate(0, HILL - FEET);
        ctx.translate(x + 67, 0); // it comes from the right, so it looks to the left
        ctx.scale(-1, 1);
        bus(ctx, 0, drives ? t : 0);
        if (!drives) { rect(ctx, BLACK, 45, FEET - 25, 11, 21); rect(ctx, rgb([7, 6, 3]), 46, FEET - 24, 9, 19); } // the door is open. Nobody has ever seen that
        ctx.restore();
        if (drives) cloud(ctx, x + 72, HILL - 4, (t * 2) % 1, [rgb([4, 4, 4]), rgb([3, 3, 3])], { dx: 16, dy: -8, size: 4, puffs: 3 });
    },
    front(ctx, t) {
        if (t > 2.6 && t < 3.3) tell(ctx, 'NOT NOW.');
        if (t >= 3.3 && t < 4.3) tell(ctx, 'I HAVE WON.');
        if (t > 5 && t < 5.7) tell(ctx, 'AND THE NEXT ONE?');
    },
    over(ctx, t) {
        if (t > 1.6 && t < 2.5) bubble(ctx, 'ALOIS! GET IN!', 18, 58, 78);
        if (t > 5.75) voice(ctx, '...2062!', view.left + 30, 60, GOLD);
    },
    row: (t) => ({ still: t > 1.3 && t < 3.3 }),
    cues: [[0.1, snd.honk], [0.3, snd.engine], [1.1, own.brakes], [1.5, own.doors], [1.7, snd.next], [2.6, snd.pop], [3.3, snd.tada], [3.95, own.doors], [4.1, snd.honk], [4.3, snd.engine], [5, snd.pop], [5.75, snd.honk]]
};

export const MEN = { sepp, xaver, flori, hias, wastl, korbi, girgl, alois };
