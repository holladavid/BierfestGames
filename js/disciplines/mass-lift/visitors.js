import { rgb } from '../../render/palette.js';
import { view } from '../../render/view.js';
import { drawFrontFigure } from '../../shared/athlete/front.js';
import { getLook } from '../../shared/athlete/looks.js';
import { mug, sparks } from '../../shared/trickArt.js';
import { sausageEnd } from './hud.js';
import { GROUND } from './scene.js';

// Everybody who drops in while somebody holds the Mass: see nuisances.js for when and why.

const put = (ctx, colour, x, y, w, h) => {
    ctx.fillStyle = Array.isArray(colour) ? rgb(colour) : colour;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
};
const ease = (t) => { const p = Math.max(0, Math.min(1, t)); return p * p * (3 - 2 * p); };
/** The middle of the glass; before the first picture a good guess. */
const massOf = (run) => ({ x: (run.anchors?.mass?.x ?? 178) + 14, y: run.anchors?.mass?.y ?? 128 });

// --- The waitress: brings the Mass, and brings more ------------------------------

const WAITRESS = {
    ...getLook('vroni'), id: 'waitress', strong: false, mouth: 'grin', style: 'braids',
    hair: [[4, 1, 0], [2, 1, 0]], top: [[1, 3, 6], [0, 2, 4]], apron: [[7, 7, 7], [5, 5, 6]]
};
const AT_STAGE = 238;

/** Out of sight, however wide the tent is. */
const away = () => view.right + 20;

/** Where she is and what she does, or null. */
function waitressOf(run) {
    const far = away();
    const refill = run.visitor('refill');
    if (refill) {
        const { age } = refill;
        const come = ease(age / 0.8);
        const go = ease((age - 2.35) / 0.6);
        return {
            x: far - (far - AT_STAGE) * (come - go), walking: age < 0.8 || age > 2.35,
            jug: true, pours: age > refill.hits && age < refill.hits + 1.2, reach: ease((age - 0.6) / 0.3) * ease((2.4 - age) / 0.2)
        };
    }
    if (run.served === null) return null;
    const age = run.time - run.served + 0.3; // she sets off when the hand is free
    if (age > 2.4) return null;
    const go = ease((age - 1.3) / 0.9);
    return { x: far - (far - AT_STAGE) * (ease(age / 0.8) - go), walking: age < 0.8 || age > 1.3, brings: age < 1.0, reach: ease((age - 0.4) / 0.4) * ease((1.4 - age) / 0.2) };
}

export function drawWaitress(ctx, run) {
    const her = waitressOf(run);
    if (!her || her.x > away() - 4) return;
    const step = her.walking ? (Math.floor(run.time * 9) % 2 ? 1 : 0) : 0;
    const glass = massOf(run);
    const free = her.reach > 0.02
        ? { x: -14 - Math.round(6 * her.reach), y: her.jug ? Math.round(8 - 24 * her.reach) : Math.round(12 - 9 * her.reach) }
        : { x: -17, y: 8 };
    const { hand } = drawFrontFigure(ctx, WAITRESS, her.x, GROUND, {
        time: run.time, bob: step, knees: her.walking ? (step ? [-2, 1] : [1, -2]) : [0, 0], free, mouth: her.pours ? 'smile' : null
    });
    if (her.brings) mug(ctx, hand.x - 24, hand.y - 12, { size: 2 });
    if (her.jug) jug(ctx, hand, her.pours ? glass : null, run);
}

/** A stoneware jug, and out of it a stream that hits the glass. */
function jug(ctx, hand, glass, run) {
    const [x, y] = [hand.x - 17, hand.y - 12];
    const tipped = glass ? 1 : 0;
    put(ctx, '#000000', x - 1 - tipped * 3, y - 1 + tipped * 2, 16, 18);
    put(ctx, '#000000', x + 13, y + 2, 5, 11);
    put(ctx, [4, 4, 5], x + 14, y + 3, 3, 9);
    put(ctx, '#000000', x + 13, y + 5, 3, 5);
    put(ctx, [5, 5, 6], x - tipped * 3, y + tipped * 2, 14, 16);
    put(ctx, [6, 6, 7], x - tipped * 3 + 1, y + tipped * 2, 3, 16);
    put(ctx, [1, 2, 6], x - tipped * 3 + 4, y + 5 + tipped * 2, 7, 5); // the blue seal
    put(ctx, [7, 7, 7], x - tipped * 3 + 6, y + 6 + tipped * 2, 3, 3);
    put(ctx, '#FFFFFF', x - tipped * 3 - 1, y - 2 + tipped * 2, 13, 3);
    if (!glass) return;
    const to = glass.y - 14;
    const from = { x: x - 5, y: y + 3 };
    for (let py = from.y; py < to; py++) {
        const t = (py - from.y) / Math.max(1, to - from.y);
        const px = from.x + (glass.x - from.x) * Math.sqrt(t) + Math.sin(run.time * 30 + py) * 0.6;
        put(ctx, [7, 5, 0], px - 1, py, 3, 1);
        put(ctx, [7, 7, 3], px, py, 1, 1);
    }
    for (let i = 0; i < 4; i++) put(ctx, '#FFFFFF', glass.x - 6 + ((i * 5 + Math.floor(run.time * 20)) % 13), to - 2 - ((i * 3 + Math.floor(run.time * 15)) % 5), 2, 2);
}

// --- The neighbour, who only wants to clink ----------------------------------------

/** An arm with a Mass, up from the first row on the right. */
export function drawNeighbour(ctx, run) {
    const one = run.visitor('neighbour');
    if (!one) return;
    const { age, hits } = one;
    const glass = massOf(run);
    const wind = Math.sin(Math.min(1, age / 0.5) * Math.PI * 0.5);
    const strike = age < hits ? ease((age - hits + 0.16) / 0.16) : ease(1 - (age - hits) / 0.5);
    const low = { x: 222, y: 178 - wind * 22 };
    const hand = { x: low.x + (glass.x + 14 - low.x) * strike, y: low.y + (glass.y + 27 - low.y) * strike + (age < hits - 0.2 ? Math.sin(age * 14) * 2 : 0) };
    const gone = age > 1.7 ? (age - 1.7) * 90 : 0;
    const from = { x: 238, y: 196 };
    const steps = 26;
    for (const [grow, sleeve, skin] of [[1, '#000000', '#000000'], [0, [1, 3, 5], [6, 4, 2]]]) {
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const x = from.x + (hand.x - from.x) * t;
            const y = from.y + (hand.y + gone - from.y) * t;
            put(ctx, t > 0.7 ? skin : sleeve, x - 3 - grow, y - 3 - grow, 6 + grow * 2, 6 + grow * 2);
        }
    }
    mug(ctx, Math.round(hand.x) - 22, Math.round(hand.y + gone) - 18, { size: 2, mirrored: true });
    put(ctx, '#000000', hand.x - 4, hand.y + gone - 9, 8, 11);
    put(ctx, [6, 4, 2], hand.x - 3, hand.y + gone - 8, 6, 9);
    [-6, -3, 0].forEach((dy) => put(ctx, [5, 3, 1], hand.x - 3, hand.y + gone + dy, 4, 1));
    sparks(ctx, glass.x + 2, glass.y + 8, age - hits);
}

// --- The wasp ------------------------------------------------------------------------

function waspAt(run, wasp, age) {
    const glass = massOf(run);
    const angle = age * 5.2;
    const orbit = { x: glass.x + Math.cos(angle) * 19, y: glass.y - 15 + Math.sin(angle * 1.4) * 8 };
    const p = ease(age / 1.0) * (1 - ease((age - 3.4) / 0.6));
    const outside = age < 2 ? { x: 262, y: 74 } : { x: 236, y: 40 };
    return { x: outside.x + (orbit.x - outside.x) * p, y: outside.y + (orbit.y - outside.y) * p + Math.sin(age * 17) * 2 };
}

export function drawWasp(ctx, run) {
    const wasp = run.visitors.find((one) => one.kind === 'wasp');
    if (!wasp) return;
    let at = waspAt(run, wasp, wasp.gone ?? wasp.age);
    const flying = wasp.gone === null;
    if (!flying) { // blown away, head over heels
        const t = wasp.age - wasp.gone;
        at = { x: at.x + t * 170, y: at.y - t * 60 + t * t * 40 };
        if (at.x > view.right + 10) return;
    } else {
        for (let i = 2; i < 9; i++) { // where it has just been
            const before = waspAt(run, wasp, Math.max(0, wasp.age - i * 0.055));
            if (i % 2) put(ctx, [6, 6, 5], before.x, before.y, 1, 1);
        }
    }
    const turn = flying ? 0 : Math.floor((wasp.age - wasp.gone) * 14) % 2;
    const { x, y } = at;
    const wing = Math.floor(run.time * 40) % 2;
    put(ctx, [5, 7, 7], x + 1, y - 5 + wing + turn * 9, 3, 4);
    put(ctx, [7, 7, 7], x + 4, y - 4 - wing + turn * 9, 3, 4);
    put(ctx, '#000000', x - 1, y - 1, 11, 6);
    put(ctx, [7, 6, 0], x, y, 9, 4);
    [2, 4, 6].forEach((dx) => put(ctx, '#000000', x + dx, y, 1, 4));
    put(ctx, '#000000', x + 9, y + 1, 2, 1); // the sting
    put(ctx, '#FFFFFF', x, y, 2, 2);
    put(ctx, '#000000', x, y + 1, 1, 1);
    put(ctx, '#000000', x - 2, y - 2, 1, 2);
}

// --- Waldi, the dachshund ----------------------------------------------------------------

const [COAT, DARK, TAN] = [[5, 2, 0], [3, 1, 0], [7, 4, 1]];

/** (x, y): the ground under his front paws. He looks to the left unless `flip`. */
function waldi(ctx, x, y, { flip = false, step = 0, down = 0, eager = 0, ears = 0 }) {
    const at = (colour, dx, dy, w, h) => put(ctx, colour, flip ? x - dx - w : x + dx, y + dy, w, h);
    const boxed = (colour, dx, dy, w, h) => { at('#000000', dx - 1, dy - 1, w + 2, h + 2); at(colour, dx, dy, w, h); };
    const wag = eager ? Math.floor(eager * 14) % 2 : 0;
    boxed(COAT, 24, -12 - wag * 2, 2, 5); // the tail
    at(COAT, 25 + wag, -14 - wag, 2, 3);
    [[2, step], [5, 1 - step], [19, 1 - step], [22, step]].forEach(([dx, up], i) => boxed(i % 2 ? DARK : COAT, dx, -4 - up, 2, 4));
    boxed(COAT, 0, -10, 25, 6);       // as long as he is
    at(DARK, 2, -10, 22, 1);
    at(TAN, 1, -5, 20, 1);
    boxed([6, 0, 1], 0, -11, 2, 5);   // the collar
    at([7, 6, 0], 0, -6, 2, 2);
    const hy = -17 + down;
    boxed(COAT, -8, hy, 8, 7);
    boxed(TAN, -13, hy + 3, 6, 3);
    at('#000000', -14, hy + 2, 2, 2); // the nose
    at('#FFFFFF', -6, hy + 1, 2, 2);
    at('#000000', -6, hy + 2, 1, 1);
    boxed(DARK, -3 + ears, hy + 1 - ears, 3, 8 - ears * 2);
    if (eager && !down) at([7, 2, 3], -11, hy + 6, 2, 3); // and the tongue
}

/** On the edge of the board, on his way to the end of the sausage. Drawn over the readouts. */
export function drawDog(ctx, run) {
    const dog = run.visitors.find((one) => one.kind === 'dog');
    if (!dog || run.finishedFor !== null) return;
    const { age, hits } = dog;
    const ground = 177;
    const goal = Math.min(200, sausageEnd(run.power) + 9);
    const start = 250;
    if (dog.gone !== null) { // off he goes, ears flying
        const t = age - dog.gone;
        const from = goal + (start - goal) * (1 - ease(Math.min(1, dog.gone / 1.5)));
        const x = from + t * 130;
        if (x < view.right + 10) waldi(ctx, x, ground - Math.abs(Math.sin(t * 16)) * 5, { flip: true, step: Math.floor(t * 18) % 2, ears: 2 });
        return;
    }
    if (age < 1.5) {
        waldi(ctx, goal + (start - goal) * (1 - ease(age / 1.5)), ground, { step: Math.floor(age * 12) % 2, eager: age });
    } else if (age < hits) { // sniff...
        waldi(ctx, goal, ground, { eager: age, down: 5 + Math.round(Math.sin(age * 16) * 2) });
    } else if (age < hits + 0.4) {
        waldi(ctx, goal, ground, { eager: age, down: 13 });
    } else { // ...and away with it
        const t = age - hits - 0.4;
        const x = goal + 14 + t * 105;
        waldi(ctx, x, ground - Math.abs(Math.sin(t * 13)) * 3, { flip: true, step: Math.floor(t * 16) % 2, eager: age });
        put(ctx, '#000000', x + 9, ground - 13, 9, 6);
        put(ctx, [6, 6, 5], x + 10, ground - 12, 7, 4);
        put(ctx, [7, 7, 7], x + 11, ground - 12, 4, 1);
    }
}

// --- The referee ---------------------------------------------------------------------------

/** A hand with a yellow card, up from below the stage on the left. */
export function drawReferee(ctx, run) {
    if (run.card === null) return;
    const up = ease(run.card / 0.16) * ease((1.5 - run.card) / 0.25);
    const [x, y] = [108, 182 - Math.round(up * 32)];
    put(ctx, '#000000', x - 1, y + 8, 8, 40);
    put(ctx, '#FFFFFF', x, y + 15, 6, 33);
    put(ctx, [6, 0, 1], x, y + 18, 6, 2);    // Clara's colours
    put(ctx, [7, 5, 3], x, y + 9, 6, 6);
    put(ctx, '#000000', x - 2, y - 7, 11, 16);
    put(ctx, [7, 6, 0], x - 1, y - 6, 9, 14);
    put(ctx, [7, 7, 4], x, y - 5, 2, 12);
    put(ctx, [7, 5, 3], x + 4, y + 6, 3, 4);
}
