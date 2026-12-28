/**
 * What goes on at the front table left of the stage while nothing goes on up there: Sepp and Resi play cards, and
 * Leni, who sits behind him, tells Resi what he has. Alois takes a bite of what Hansi has fallen asleep over, puts it
 * back, and looks as if he had never seen a pretzel. When there is nothing left of it he gets him a new one.
 */
import { rgb } from '../../render/palette.js';
import { at } from '../trickSounds.js';
import { limb } from './faces.js';
import { stamp } from './pixelMaps.js';

const box = (ctx, colour, x, y, w, h) => {
    ctx.fillStyle = Array.isArray(colour) ? rgb(colour) : colour;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
};
const TOP = 113;        // the table
const within = (t, from, to) => t >= from && t < to;

// --- Cards ----------------------------------------------------------------------------------------------------------

const TRICK = { long: 4.2, tells: [0.2, 1], his: 1.3, hers: 2.5, up: 0.4, takes: 3.4 }; // s
const TRICKS = 3;
const DEAL = { shuffles: 1.6, long: 3 };
const EVENING = TRICKS * TRICK.long + DEAL.long;
const MIDDLE = 36;      // where the cards go, between the two
const PIPS = [[7, 0, 0], [0, 4, 1], [6, 4, 0], [7, 0, 0], [0, 4, 1], [7, 0, 0]]; // hearts, leaves, acorns

/**
 * The game at that time. For `his` and `hers`: `cards` in the hand, and what the arm does: 'up', 'down' on the table, or
 * null. `lies`: how many are on the table, `tells`: Leni does, `won`: s since Resi has taken the trick, `shuffles`.
 */
export function gameAt(time) {
    const t = ((time % EVENING) + EVENING) % EVENING;
    const n = Math.floor(t / TRICK.long);
    if (n >= TRICKS) {
        const age = t - TRICKS * TRICK.long;
        const dealt = Math.max(0, Math.min(TRICKS, Math.floor((age - DEAL.shuffles) / 0.2)));
        return { n: 0, his: { cards: dealt, arm: null }, hers: { cards: dealt, arm: null }, lies: 0, tells: false, won: null, shuffles: age < DEAL.shuffles };
    }
    const age = t - n * TRICK.long;
    const plays = (at) => ({ cards: TRICKS - n - (age >= at - TRICK.up ? 1 : 0), arm: within(age, at - TRICK.up, at) ? 'up' : within(age, at, at + 0.3) ? 'down' : null });
    const hers = plays(TRICK.hers);
    if (within(age, TRICK.takes, TRICK.takes + 0.35)) hers.arm = 'down';
    return {
        n, his: plays(TRICK.his), hers, tells: within(age, ...TRICK.tells), shuffles: false,
        lies: age >= TRICK.takes + 0.2 ? 0 : (age >= TRICK.his ? 1 : 0) + (age >= TRICK.hers ? 1 : 0), won: age >= TRICK.takes ? age - TRICK.takes : null
    };
}

/** Whether hers has hit the table since `before`: that is the one she is proud of, and the only one to be heard. */
export const slams = (before, time) => gameAt(time).lies === 2 && gameAt(before).lies === 1;

/** A knuckle and a card on a table that has seen worse. */
export function playSlam(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.025, 0.2, null, 2400, 'bandpass', 1, -0.5);
    synth.playNoise(now + 0.008, 0.05, 0.2, null, 700, 'bandpass', 1, -0.5);
}

function card(ctx, x, y, face = null) {
    box(ctx, '#000000', x - 1, y - 1, 5, 6);
    box(ctx, face ? [7, 7, 6] : [1, 2, 6], x, y, 3, 4);
    box(ctx, face ?? [6, 6, 7], x + 1, y + 1, 1, 2);
}

/** One of the two: `side` 1 plays to the right, -1 to the left. In the hand one only sees the backs. */
export function drawCards(ctx, parts, { cards, arm }, side, { n, shuffles }, time) {
    const { bodyX, bodyY, colours } = parts;
    const sleeve = colours.s || colours.w || colours.b;
    const own = side === 1 ? 1 : 8; // the hand that holds the others
    const throws = side === 1 ? 9 : -1;
    limb(ctx, bodyX + (side === 1 ? -2 : 10), bodyY + 2, bodyX + own, bodyY + 4, sleeve);
    if (shuffles && side === -1) { // the other half flies from hand to hand
        const k = Math.floor(time * 8) % 3;
        limb(ctx, bodyX - 2, bodyY + 2, bodyX + 1, bodyY + 4, sleeve);
        card(ctx, bodyX + 1 + k * 2, bodyY + (k === 1 ? -1 : 1));
    }
    for (let i = 0; i < cards; i++) card(ctx, bodyX + (side === 1 ? 1 : 6) + i * 2 * side, bodyY + 1 - (i === 1 ? 1 : 0));
    box(ctx, colours.f, bodyX + own, bodyY + 4, 2, 2);
    if (arm === 'up') { // high above the head, or it does not count
        const x = bodyX + throws + side * 2;
        limb(ctx, bodyX + throws, bodyY + 2, x, bodyY - 4, sleeve);
        card(ctx, x - (side === 1 ? 0 : 1), bodyY - 10, PIPS[n * 2 + (side === 1 ? 0 : 1)]);
        box(ctx, colours.f, x, bodyY - 6, 2, 2);
    } else if (arm === 'down') {
        limb(ctx, bodyX + throws, bodyY + 2, MIDDLE - side * 2, TOP - 4, sleeve);
        box(ctx, colours.f, MIDDLE - side * 2, TOP - 4, 2, 2);
    } else if (!shuffles) limb(ctx, bodyX + throws + side, bodyY + 2, bodyX + throws + side, bodyY + 4, sleeve);
}

/** What lies between them. */
export function drawTrick(ctx, { lies, n }) {
    for (let i = 0; i < lies; i++) {
        const x = MIDDLE - 3 + i * 3;
        box(ctx, '#000000', x - 1, TOP - 3 - i, 6, 4);
        box(ctx, [7, 7, 6], x, TOP - 2 - i, 4, 2);
        box(ctx, PIPS[n * 2 + i], x + 1, TOP - 2 - i, 2, 1);
    }
}

/** So many of them, says Leni, behind his back. */
export function drawTelling(ctx, { bodyX, bodyY, colours }, n) {
    const x = bodyX + 10; // beside her cheek, the elbow well out
    limb(ctx, bodyX + 9, bodyY + 3, x + 4, bodyY + 2, colours.s || colours.b);
    limb(ctx, x + 4, bodyY + 2, x + 1, bodyY - 2, colours.s || colours.b);
    box(ctx, '#000000', x - 1, bodyY - 5, 7, 4);
    for (let i = 0; i <= n; i++) {
        box(ctx, '#000000', x + i * 2 - 1, bodyY - 8, 3, 4);
        box(ctx, colours.f, x + i * 2, bodyY - 7, 1, 3);
    }
    box(ctx, colours.f, x, bodyY - 4, 5, 2);
}

// --- The pretzel ----------------------------------------------------------------------------------------------------

const PRETZEL = [ // bite by bite
    ['.kkkkkkk.', 'kbwkkkwbk', 'kbkbkbkbk', 'kwbkbkbbk', '.kbbkwbk.', '..kkkkk..'],
    ['.kkkkk...', 'kbwkkbk..', 'kbkbkbk..', 'kwbkbkbk.', '.kbbkwbk.', '..kkkkk..'],
    ['.kkkk....', 'kbwkk....', 'kbkbk....', 'kwbkbk...', '.kbbbk...', '..kkk....'],
    ['.........', '.kk......', 'kbwk.....', 'kbbbk....', '.kkk.....', '.........'],
    ['.........', '.........', '.........', '.........', '.........', '.........']
];
const CRUST = { k: '#000000', b: rgb([6, 3, 0]), w: rgb([7, 7, 6]) }; // with salt
const BITE = { looks: 2.6, takes: 3.2, eats: 3.8, back: 5.4, done: 5.9, long: 10 }; // s
const BITES = 4;
const ROUND = (BITES + 1) * BITE.long;
const LIES = { x: 73, y: TOP - 5 };

/** `left`: how often he has bitten into it, `at`: 'table', 'way', 'mouth' or 'new'; `whistles`: as if nothing had happened; `peeps`: is he asleep? */
export function theftAt(time) {
    const t = ((time % ROUND) + ROUND) % ROUND;
    const bites = Math.floor(t / BITE.long);
    const age = t - bites * BITE.long;
    if (bites === BITES) return { left: age < BITE.eats ? BITES : 0, at: within(age, BITE.takes, BITE.eats) ? 'way' : within(age, BITE.eats, BITE.back) ? 'new' : 'table', whistles: false, peeps: age < BITE.takes, age };
    return {
        left: bites + (age >= BITE.eats + 0.4 ? 1 : 0), age, peeps: within(age, BITE.looks, BITE.takes), whistles: age >= BITE.done && age < BITE.done + 2.6,
        at: within(age, BITE.takes, BITE.eats) || within(age, BITE.back, BITE.done) ? 'way' : within(age, BITE.eats, BITE.back) ? 'mouth' : 'table'
    };
}

const NOTE = ['..kk.', '..kwk', '..kwk', 'kkkk.', 'kwwk.', '.kk..'];

/** What is left of it, and whose hand is on it; `parts`: the thief, or null while he has other things to do. */
export function drawPretzel(ctx, parts, { left, at, whistles, age }, time) {
    const lies = [LIES.x, LIES.y];
    if (!parts) return void stamp(ctx, PRETZEL[at === 'new' ? 0 : left], ...lies, CRUST);
    const { headX, headY, bodyX, bodyY, colours } = parts;
    const sleeve = colours.s || colours.w;
    const shoulder = [bodyX + 9, bodyY + 2];
    if (at === 'table') {
        stamp(ctx, PRETZEL[left], ...lies, CRUST);
        limb(ctx, bodyX + 10, bodyY + 2, bodyX + 10, bodyY + 4, sleeve);
        if (whistles && Math.floor(age * 2.4) % 3) { // where does this wind come from?
            box(ctx, '#000000', headX + 4, headY + 8, 2, 1);
            stamp(ctx, NOTE, headX + 9 + Math.floor(age * 1.2) % 2, headY - 1 - Math.floor(age * 2.4) % 3, { k: '#000000', w: rgb([7, 7, 7]) });
        }
        return;
    }
    if (at === 'mouth') {
        const chews = Math.floor(time * 5) % 2;
        limb(ctx, ...shoulder, headX + 9, headY + 11, sleeve);
        stamp(ctx, PRETZEL[left], headX + 4, headY + 5 + chews, CRUST);
        box(ctx, colours.f, headX + 8, headY + 9 + chews, 2, 2);
        for (const n of [0, 1]) box(ctx, [6, 4, 1], headX + 3 - n * 3, headY + 10 + ((Math.floor(time * 6) + n) % 3), 1, 1); // crumbs
        return;
    }
    const up = at === 'new' ? Math.max(0, 3 - Math.floor((age - BITE.eats) * 5)) : 0; // out of his bag, from under the table
    stamp(ctx, PRETZEL[at === 'new' ? 0 : left], lies[0], lies[1] + up * 2, CRUST);
    limb(ctx, ...shoulder, LIES.x, TOP - 3, sleeve);
    box(ctx, colours.f, LIES.x, TOP - 3, 2, 2);
}
