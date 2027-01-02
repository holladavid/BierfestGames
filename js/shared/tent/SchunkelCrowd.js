/**
 * The guests of the opening ceremony: a bench full of them behind the front table (frontTable.js),
 * regulars with habits of their own among them (regulars.js), and a few at the painted tables. Before
 * the keg is tapped they clap to the march and hold their breath at the drum roll; after it they link arms and
 * sway to the waltz (Schunkeln), feet and all. Now and then somebody stands up on the downbeat, raises the
 * Maßkrug, says so, drinks, and has foam on the lip: alone, clinking with a neighbour, or a few together when a
 * new phrase of the tune begins. Drawn from small pixel maps.
 */
import { rgb } from '../../render/palette.js';
import { bayShifts, POST_WIDTH } from './bays.js';
import { drawFace, drawHands, limb } from './faces.js';
import { drawBelow, drawLegs, drawTop, edgeAt, floorAt, seatAt } from './frontTable.js';
import { bubble, coloursOf, stamp } from './pixelMaps.js';
import { textWidth } from '../../render/PixelFont.js';
import { drawChild, drawDog, drawFootBath, drawGamsbart, drawKnitting, drawScarf, drawSleeper } from './regulars.js';
import { STAGE, view } from '../../render/view.js';
import { pouredSet } from '../../render/occasion.js';
import { HEADS, BODIES, ARM_REST, ARM_RAISED, ARM_CHEST, MUG, PLATES, SPARK } from './schunkelSprites.js';
import { swayOffset } from './sway.js';

export { swayOffset };
const BEATS_PER_BAR = 3; // waltz
export const TOAST_BEATS = 6; // two bars: up, mug high, down again
export const DRAUGHT = 12;    // four bars, for whoever drinks as well: up, mug high, a good pull, aah, down
const CHEER_BEATS = 7; // the whole Tusch, into the first bar of the waltz
const MAX_STANDING = 3;
/** What is said when the mug is up; most of them keep to what has always been said. */
export const SHOUTS = ['PROST!', 'PROST!', 'PROST!', 'SAUBA!', 'HOCH!', 'SERVUS!', 'OANS GEHT NO!'];
const PHRASE_BARS = 16; // a few get up together when the tune starts a new phrase

/** Atari ST colours (0-7 per channel) of each outfit. The names are only for us: whoever is on the stage has a face of their own, and is not here. */
export const LOOKS = {
    sepp: { head: 'hat', body: 'leder', t: [0, 3, 1], T: [5, 0, 1], h: [3, 1, 0], s: [6, 6, 5], v: [2, 1, 0], l: [3, 1, 0] },
    resi: { head: 'braids', body: 'dirndl', h: [7, 5, 1], H: [7, 7, 3], b: [6, 6, 5], v: [5, 0, 1], a: [1, 3, 6] },
    xaver: { head: 'short', body: 'jacket', h: [3, 1, 0], s: [1, 2, 4], S: [0, 1, 2], w: [6, 6, 5], v: [2, 1, 0], l: [1, 1, 1] },
    vroni: { head: 'bun', body: 'dirndl', h: [3, 1, 0], H: [5, 2, 0], b: [6, 6, 5], v: [0, 4, 2], a: [6, 1, 3] },
    alois: { head: 'bald', body: 'check', h: [5, 5, 5], s: [5, 1, 1], S: [7, 6, 5], v: [2, 1, 0], l: [3, 1, 0] },
    zenzi: { head: 'bun', body: 'dirndl', h: [6, 3, 0], H: [7, 4, 0], b: [6, 6, 5], v: [1, 2, 5], a: [5, 1, 4] },
    franz: { head: 'short', body: 'leder', h: [1, 0, 0], s: [2, 4, 6], v: [2, 1, 0], l: [3, 1, 0] },
    wastl: { head: 'hat', body: 'check', t: [3, 3, 3], T: [1, 1, 1], h: [2, 1, 0], s: [1, 3, 6], S: [6, 6, 7], v: [2, 1, 0], l: [2, 1, 0] },
    leni: { head: 'braids', body: 'dirndl', h: [4, 2, 0], H: [6, 3, 0], b: [6, 6, 5], v: [0, 3, 2], a: [6, 0, 2] },
    // they have seats beside the stage, where the screen is wide enough
    gustl: { head: 'bald', body: 'leder', h: [6, 6, 6], s: [7, 5, 0], v: [2, 1, 0], l: [3, 1, 0] },
    rosi: { head: 'bun', body: 'dirndl', h: [1, 1, 2], H: [2, 2, 4], b: [7, 7, 6], v: [6, 1, 3], a: [7, 6, 2] },
    hansi: { head: 'hat', body: 'jacket', t: [4, 1, 0], T: [7, 6, 1], h: [6, 3, 0], s: [0, 3, 2], S: [0, 2, 1], w: [7, 7, 6], v: [2, 1, 0], l: [1, 1, 1] },
    kathi: { head: 'braids', body: 'dirndl', h: [2, 1, 0], H: [4, 2, 1], b: [6, 6, 5], v: [3, 1, 5], a: [2, 5, 6] },
    sigi: { head: 'short', body: 'check', h: [5, 4, 2], s: [0, 4, 1], S: [6, 7, 5], v: [2, 1, 0], l: [2, 1, 0] },
    burgl: { head: 'bun', body: 'dirndl', h: [6, 6, 6], H: [7, 7, 7], b: [6, 6, 5], v: [2, 2, 3], a: [7, 3, 1] },
    marei: { head: 'braids', body: 'dirndl', h: [1, 1, 2], H: [3, 3, 5], b: [7, 7, 6], v: [6, 3, 0], a: [5, 6, 3] },
    loisl: { head: 'bald', body: 'jacket', h: [3, 2, 1], s: [3, 3, 4], S: [2, 2, 3], w: [7, 7, 6], v: [2, 1, 0], l: [2, 1, 0] },
    fanny: { head: 'bun', body: 'dirndl', h: [7, 5, 1], H: [7, 7, 3], b: [6, 6, 5], v: [1, 1, 4], a: [7, 6, 5] },
    barthl: { head: 'short', body: 'leder', h: [6, 3, 0], s: [6, 5, 6], v: [1, 1, 1], l: [2, 2, 2] },
    cilli: { head: 'braids', body: 'dirndl', h: [5, 1, 0], H: [7, 3, 0], b: [6, 6, 5], v: [1, 4, 4], a: [6, 5, 1] },
    jakl: { head: 'hat', body: 'leder', t: [1, 1, 4], T: [6, 6, 6], h: [5, 5, 5], s: [3, 5, 4], v: [2, 1, 0], l: [2, 1, 0] },
    walli: { head: 'bun', body: 'dirndl', h: [4, 1, 0], H: [6, 2, 1], b: [7, 7, 6], v: [4, 4, 1], a: [2, 3, 6] },
    schorsch: { head: 'bald', body: 'check', h: [1, 1, 1], s: [3, 1, 5], S: [6, 6, 7], v: [2, 1, 0], l: [1, 1, 1] },
    nandl: { head: 'braids', body: 'dirndl', h: [7, 7, 4], H: [7, 7, 6], b: [6, 6, 5], v: [6, 2, 4], a: [3, 4, 6] },
    pankraz: { head: 'hat', body: 'check', t: [5, 0, 1], T: [7, 7, 6], h: [3, 1, 0], s: [5, 3, 0], S: [7, 6, 4], v: [2, 1, 0], l: [3, 1, 0] },
    kuni: { head: 'bun', body: 'dirndl', h: [5, 3, 1], H: [7, 5, 2], b: [7, 7, 6], v: [5, 1, 0], a: [2, 5, 3] },
    bene: { head: 'short', body: 'jacket', h: [7, 5, 2], s: [4, 1, 1], S: [3, 0, 0], w: [7, 7, 6], v: [2, 1, 0], l: [2, 1, 0] },
    ferdl: { head: 'hat', body: 'leder', t: [4, 3, 1], T: [1, 4, 1], h: [6, 6, 6], s: [7, 7, 6], v: [0, 2, 1], l: [2, 1, 0] },
    gerdi: { head: 'braids', body: 'dirndl', h: [6, 6, 6], H: [7, 7, 7], b: [6, 6, 5], v: [0, 2, 4], a: [7, 5, 1] },
    oma: { head: 'bun', body: 'dirndl', h: [5, 5, 6], H: [7, 7, 7], b: [6, 6, 7], v: [3, 1, 4], a: [5, 5, 5] },
    kid: { head: 'braids', body: 'dirndl', h: [6, 3, 0], H: [7, 5, 1], b: [7, 7, 6], v: [1, 4, 2], a: [7, 7, 6] }
};

const SEATS = [5, 20, 35, 50, 65, 80]; // at the front table, from its near end to the far one
/** Behind the painted tables: [left edge of the body, edge of the table that hides the legs]. */
const PAINTED = [[8, 118], [24, 129], [62, 115], [77, 121], [92, 121]];
const BAY = 95;     // a table is so long
const GLIMPSE = 20; // of which so much has to be seen to be a table
const BODY = 14;    // as wide as they are, arms on the table and all

const row = (shift, front, mid) => [
    ...mid.map((look, n) => ({ row: 'mid', x: PAINTED[n][0] + shift, seat: PAINTED[n][1], look })),
    ...front.map((guest, n) => ({ row: 'front', x: SEATS[n] + shift, seat: seatAt(SEATS[n]), shift, ...guest }))
];
const plain = (...looks) => looks.map((look) => ({ look }));

/**
 * x is the left edge of the body, seat the far edge of the table that hides the rest; `habit`: what
 * makes a regular a regular, `busy`: has no hand free for a toast.
 */
export const GUESTS = row(0, [
    { look: 'sepp', habit: 'sleeps', busy: true }, { look: 'oma', habit: 'knits', busy: true }, { look: 'xaver' },
    { look: 'alois', habit: 'bathes' }, { look: 'wastl', habit: 'gamsbart' }, { look: 'kid', habit: 'child', busy: true }
], ['hansi', 'zenzi', 'franz', 'leni', 'sigi']);

// Beside the stage every bay has the same tables, and other people at them. The last of the painted
// seats is not taken there: it is behind the post. Nobody is there twice, however wide the screen is.
const BAYS = [
    [['rosi', 'loisl', 'marei', 'gustl', 'kathi', 'barthl'], ['resi', 'pankraz', 'fanny', 'schorsch']],
    [['vroni', 'jakl', 'burgl', 'cilli', 'nandl', 'walli'], ['kuni', 'ferdl', 'gerdi', 'bene']]
];

/** Whoever has a whole seat in a wing of that width. */
export function guestsBeside(wing) {
    return bayShifts(wing).flatMap((shift, n) => {
        const [front, mid] = BAYS[(shift < 0 ? 0 : 1) + (n % 2 && shift < -150 ? 1 : 0)];
        return row(shift, plain(...front), mid).filter(({ x }) => x - 2 > -wing && x + BODY < STAGE.width + wing);
    });
}

/** Size of a guest by row, and how far the row leans while swaying. */
const ROWS = {
    front: { size: 'big', sway: 3, rise: 8, dim: 0, phase: 0 },
    rear: { size: 'big', sway: 2, rise: 7, dim: 1, phase: Math.PI },
    mid: { size: 'small', sway: 1, rise: 5, dim: 1, phase: Math.PI } // the bench behind leans the other way
};

/**
 * The pose of a toast `age` beats after it began, or null when the guest is sitting. mug: 'chest', 'high' or, if it is
 * a long one, 'mouth'; `foam`: there is some left on the lip.
 */
export function toastPose(age, length = TOAST_BEATS) {
    if (age < 0 || age >= length) return null;
    const edge = Math.min(age, length - age);
    if (edge < 0.5) return { up: 0.5, mug: 'chest' };
    if (edge < 1) return { up: 1, mug: 'chest' };
    if (length < DRAUGHT || age < 4.5) return { up: 1, mug: 'high' };
    if (age < 5 || age >= 9) return { up: 1, mug: 'chest', foam: age >= 9 };
    return { up: 1, mug: 'mouth' };
}
/** The bottom of a mug is all one sees of somebody who drinks. */
const DRINKING = ['.kkkkkk.', 'kgwyyygk', 'kgyyyygk', 'kgyyyYgk', 'kgyyYYgk', 'kkggggkk', '..kkkk..'];
const FOAM = ['w.ww.w', '.wwww.'];

const PLAIN = coloursOf({});
const SPARK_COLOURS = { w: rgb([7, 7, 7]), y: rgb([7, 6, 1]) };
const hems = new Map(); // the last row of a body, repeated for whoever stands up
function hemOf(body) {
    if (!hems.has(body)) hems.set(body, [body[body.length - 1]]);
    return hems.get(body);
}

/**
 * One guest: { row, x, seat, look } as in GUESTS. toast { age, length, side } or null; beat null
 * sits still. What they shout and where mugs meet is added to shouts and sparks, to be drawn on top.
 * `arms: false` in the guest leaves out the arms on the table. Returns where the parts are, for
 * whoever adds a face or hands: { headX, headY, bodyX, bodyY, colours, head }.
 */
export function drawGuest(ctx, guest, toast, beat, shouts = [], sparks = []) {
    const row = ROWS[guest.row];
    const sizes = row.size;
    const look = LOOKS[guest.look];
    const colours = coloursOf(look, row.dim);
    const drink = pouredSet(colours, 'yY');
    const pose = toast ? toastPose(toast.age, toast.length) : null;
    const lean = beat === null ? 0 : swayOffset(beat, row.sway, row.phase);

    const body = BODIES[sizes][look.body];
    const head = HEADS[sizes][look.head];
    const up = pose ? Math.round(pose.up * row.rise) : 0;
    const bodyX = guest.x + Math.trunc(lean / 2);
    const bodyY = guest.seat - body.length + (sizes === 'big' ? 3 : 2) - up;
    const headX = guest.x + lean;
    const headY = bodyY - head.length + 1 + (Math.abs(lean) >= 2 ? 1 : 0) - (pose?.mug === 'mouth' ? 1 : 0);

    // Standing up shows more of the body; the table hides it while sitting.
    stamp(ctx, body, bodyX, bodyY, colours);
    for (let i = 0; i < up; i++) stamp(ctx, hemOf(body), bodyX, bodyY + body.length + i, colours);

    const rest = ARM_REST[sizes];
    const restY = bodyY + 1;
    const width = body[0].length;
    const armWidth = rest[0].length;
    const resting = guest.arms !== false;
    const [left, right] = guest.linked ?? [false, false]; // that arm is round somebody else's
    if (resting && !left && (!pose || toast.side === 1)) stamp(ctx, rest, bodyX - armWidth + 1, restY, colours);
    if (resting && !right && (!pose || toast.side === -1)) stamp(ctx, rest, bodyX + width - 1, restY, colours, true);
    stamp(ctx, head, headX, headY, colours);

    const parts = { headX, headY, bodyX, bodyY, colours, head: look.head };
    if (!pose) return parts;
    if (pose.mug === 'mouth') {
        const wide = sizes === 'big' ? 8 : 5;
        for (const side of [0, 1]) limb(ctx, bodyX + (side ? width - 1 : -1), bodyY + 2, headX + (side ? wide + 1 : -1), headY + (wide === 8 ? 8 : 5), colours.s || colours.w);
        if (wide === 8) stamp(ctx, DRINKING, headX + 1, headY + 5 + (toast.age % 1 < 0.5 ? 0 : 1), drink); // the throat at work
        else stamp(ctx, MUG.small, headX + 1, headY + 3, drink);
        return parts;
    }
    // The raised arm, drawn for the right side and mirrored for the left.
    const flip = toast.side === -1;
    const at = (dx, w) => bodyX + (flip ? width - dx - w : dx);
    const bob = pose.mug === 'high' && toast.age % 1 < 0.25 ? 1 : 0;
    const raised = pose.mug === 'high' ? ARM_RAISED[sizes] : ARM_CHEST[sizes];
    const mug = MUG[sizes];
    const arm = raised.arm;
    stamp(ctx, arm, at(raised.armX, arm[0].length), bodyY + raised.armY + bob, colours, flip);
    const mugX = at(toast.clink ? raised.clinkX ?? raised.mugX : raised.mugX, mug[0].length);
    const mugY = bodyY + raised.mugY + bob;
    stamp(ctx, mug, mugX, mugY, drink, flip);

    if (toast.shout && pose.mug === 'high' && guest.row === 'front' && toast.age < 4) {
        shouts.push({ x: mugX + Math.floor(mug[0].length / 2), y: mugY - 3, text: toast.shout });
    }
    if (pose.foam && sizes === 'big') {
        stamp(ctx, FOAM, headX + 2, headY + 7, colours);
        if (toast.length - toast.age > 1.6) shouts.push({ x: headX + 5, y: headY - 3, text: 'AAAH!' });
    }
    if (toast.clink && toast.side === 1 && toast.age >= 2.4 && toast.age < 3.2) {
        sparks.push([mugX + mug[0].length + 1, mugY + 1]);
    }
    return parts;
}

/** Elbow in elbow: that is what makes it Schunkeln. */
function drawLink(ctx, left, right) {
    if (!left || !right) return;
    const [ax, ay] = [left.bodyX + 9, left.bodyY + 3];
    const [bx, by] = [right.bodyX, right.bodyY + 3];
    const [mx, my] = [Math.round((ax + bx) / 2), Math.round((ay + by) / 2) + 3];
    limb(ctx, ax, ay, mx, my, left.colours.s || left.colours.w);
    limb(ctx, bx, by, mx, my, right.colours.s || right.colours.w);
    ctx.fillStyle = left.colours.f;
    ctx.fillRect(mx + 2, my - 1, 2, 2);
    ctx.fillStyle = right.colours.f;
    ctx.fillRect(mx - 2, my + 1, 2, 2);
}

/** From where to where a bubble at `x` can go: the posts between the bays are in front of it. */
export function shoutSpace(x) {
    if (x < 0) return [view.left + 1, -POST_WIDTH - 1];
    return x > STAGE.width ? [STAGE.width + POST_WIDTH + 1, view.right - 1] : [1, 100];
}

export default class SchunkelCrowd {
    constructor(random = Math.random) {
        this.random = random;
        this.reset();
    }

    reset() {
        this.time = 0;
        this.party = false;
        this.seat();
        this.toasts = this.guests.map(() => null);
        this.lastBar = null;
    }

    /** Fills the seats that can be seen; those of the 4:3 picture always come first. */
    seat() {
        if (this.wing === view.wing) return;
        this.wing = view.wing;
        this.guests = [...GUESTS, ...guestsBeside(view.wing)];
        this.toasts = this.guests.map((_, i) => this.toasts?.[i] ?? null);
        this.maxStanding = Math.round((MAX_STANDING * this.guests.length) / GUESTS.length);
    }

    /** O'zapft is: everybody up, mugs high. */
    cheer() {
        this.party = true;
        this.lastBar = null;
        this.toasts = this.guests.map((guest) => ({
            age: -this.random() * 0.8, length: CHEER_BEATS, side: this.pickSide(guest)
        }));
    }

    /**
     * dt in seconds. While the waltz plays: its position in beats and its tempo.
     * New toasts only start on a downbeat.
     */
    update(dt, { beat = null, bpm = 170 } = {}) {
        this.seat();
        this.time += dt;
        if (!this.party) return;
        this.toasts = this.toasts.map((toast) => {
            if (!toast) return null;
            toast.age += (dt * bpm) / 60;
            return toast.age < toast.length ? toast : null;
        });
        if (beat === null) return;

        const bar = Math.floor(beat / BEATS_PER_BAR);
        if (bar === this.lastBar) return;
        const firstBar = this.lastBar === null;
        this.lastBar = bar;
        if (firstBar) return; // they are still up from the Tusch

        if (bar % PHRASE_BARS === 0) {
            for (let i = 0; i < this.maxStanding; i++) this.startToast();
        } else if (bar % PHRASE_BARS <= PHRASE_BARS - DRAUGHT / BEATS_PER_BAR && this.random() < 0.6) { // then they wait for the new phrase
            if (this.random() < 0.3) this.startClink();
            else this.startToast();
        }
    }

    standing() {
        return this.toasts.filter(Boolean).length;
    }

    /** The guests next to this one on the same bench. */
    neighbours(i) {
        const { guests } = this;
        const { row, x } = guests[i];
        return guests.map((g, j) => j).filter((j) => j !== i && guests[j].row === row && Math.abs(guests[j].x - x) <= 17);
    }

    /** Sitting, and nobody right beside them is up: a toast has room. */
    isFree(i) {
        return !this.toasts[i] && !this.guests[i].busy && this.neighbours(i).every((j) => !this.toasts[j]);
    }

    pick(list) {
        return list[Math.floor(this.random() * list.length)];
    }

    /** Which hand goes up: 1 right, -1 left. At the edge of the picture only the inner one. */
    pickSide(guest) {
        if (guest.x + BODY > view.right - 8) return -1;
        return guest.x < view.left + 8 || this.random() < 0.5 ? 1 : -1;
    }

    startToast() {
        const free = this.guests.map((g, i) => i).filter((i) => this.isFree(i));
        if (this.standing() >= this.maxStanding || !free.length) return;
        const close = free.filter((n) => this.guests[n].row === 'front' && !this.guests[n].shift);
        const i = this.pick(close.length && this.random() < 0.6 ? close : free); // one wants to see them do it
        this.toasts[i] = { age: 0, length: DRAUGHT, side: this.pickSide(this.guests[i]), shout: this.random() < 0.6 ? this.pick(SHOUTS) : null };
    }

    /** Two neighbours get up together and clink. */
    startClink() {
        const pairs = [];
        this.guests.forEach((g, i) => {
            for (const j of this.neighbours(i)) {
                if (this.guests[j].x > g.x && this.isFree(i) && this.isFree(j)) pairs.push([i, j]);
            }
        });
        if (this.standing() > this.maxStanding - 2 || !pairs.length) return;
        const [left, right] = this.pick(pairs);
        this.toasts[left] = { age: 0, length: TOAST_BEATS, side: 1, clink: true, shout: 'PROST!' };
        this.toasts[right] = { age: 0, length: TOAST_BEATS, side: -1, clink: true };
    }

    /**
     * beat: the waltz while the guests sway, null while they sit still; before that `march` is the beat they clap to,
     * and `mood` 'hush' (nobody breathes) or 'shock' (somebody has missed).
     * betweenRows() draws whoever walks behind the front table.
     */
    draw(ctx, { beat = null, march = null, mood = 'calm', betweenRows = null } = {}) {
        this.listening = { march: this.party ? null : march, mood: this.party ? 'party' : mood };
        this.seat();
        const now = this.party ? beat : null;
        const shouts = [];
        const sparks = [];

        this.guests.forEach((guest, i) => {
            if (guest.row !== 'mid') return;
            ctx.save();
            ctx.beginPath();
            ctx.rect(view.left, 0, view.width, guest.seat); // the painted table hides the rest of them
            ctx.clip();
            drawGuest(ctx, guest, this.toasts[i], now, shouts, sparks);
            ctx.restore();
        });
        betweenRows?.();
        const seen = (shift) => Math.min(view.right, shift + BAY) - Math.max(view.left, shift) > GLIMPSE;
        for (const shift of [...bayShifts().filter(seen), 0]) this.drawTable(ctx, shift, now, shouts, sparks);

        for (const [x, y] of sparks) stamp(ctx, SPARK, x - 2, y - 2, SPARK_COLOURS);
        if (shouts.length) this.drawShout(ctx, shouts[0]);
    }

    /** One table with everything from the floor up: feet, people, the top, and what is on it. */
    drawTable(ctx, shift, beat, shouts, sparks) {
        const { time } = this;
        const seated = this.guests.map((guest, i) => ({ guest, toast: this.toasts[i] })).filter(({ guest }) => guest.shift === shift);
        const later = []; // what lies on the table
        drawBelow(ctx, shift);
        seated.forEach(({ guest, toast }, n) => {
            if (guest.habit === 'child' || guest.habit === 'bathes') return;
            const keepsTime = beat !== null && !toast && guest.habit !== 'sleeps' && beat % 1 < 0.45;
            drawLegs(ctx, LOOKS[guest.look], guest.x, floorAt(guest.x + 5 - shift) - 4, keepsTime ? (n % 2 ? 1 : -1) : 0);
        });
        const links = this.linksOf(seated, beat);
        const drawn = [];
        seated.forEach(({ guest, toast }, n) => {
            const { habit } = guest;
            if (habit === 'sleeps') return later.push(drawSleeper(ctx, guest, LOOKS[guest.look], toast, time));
            if (habit === 'child') return later.push(drawChild(ctx, guest, LOOKS[guest.look], beat, time));
            const claps = habit !== 'knits' && !toast && this.handsAt(n) !== null;
            const parts = drawGuest(ctx, { ...guest, arms: habit !== 'knits' && !claps, linked: [links.has(n - 1), links.has(n)] }, habit === 'knits' ? null : toast, beat, shouts, sparks);
            drawn[n] = parts;
            if (!toast) this.drawListener(ctx, parts, n, claps);
            if (habit === 'gamsbart') drawGamsbart(ctx, parts, beat, time);
            if (habit === 'knits') later.push(() => drawKnitting(ctx, guest, parts, beat, time));
        });
        links.forEach((n) => drawLink(ctx, drawn[n], drawn[n + 1]));
        drawTop(ctx, shift);
        this.layTable(ctx, shift, seated);
        later.forEach((draw) => draw());

        const by = (habit) => seated.find(({ guest }) => guest.habit === habit)?.guest;
        if (by('bathes')) drawFootBath(ctx, by('bathes').x, floorAt(by('bathes').x + 5) - 2, beat, time);
        if (by('knits')) drawScarf(ctx, by('knits'), time);
        if (shift === 0) drawDog(ctx, { x: 26, table: edgeAt(47), beat, time, party: this.party });
    }

    /** Who has linked arms with the next one: indexes of the left one of each pair. */
    linksOf(seated, beat) {
        const free = ({ guest, toast }) => !toast && !guest.busy;
        return new Set(beat === null ? [] : seated.map((_, n) => n).filter((n) => n + 1 < seated.length && free(seated[n]) && free(seated[n + 1])));
    }

    /** What their hands do while they listen: 'clap', 'cheeks' or null. Not everybody claps, and not all of them on the beat. */
    handsAt(n) {
        const { march, mood } = this.listening;
        if (mood === 'shock') return n % 2 ? 'cheeks' : null;
        return march !== null && mood === 'calm' && n % 3 !== 1 ? 'clap' : null;
    }

    drawListener(ctx, parts, n, busy) {
        const { march, mood } = this.listening;
        if (mood === 'hush' || mood === 'shock') drawFace(ctx, parts, { eyes: 'tall', mouth: 'o' }, this.time);
        if (busy) drawHands(ctx, parts, { hands: this.handsAt(n), together: march !== null && (march + (n % 2) * 0.08) % 1 < 0.42 });
    }

    /** A mug in front of everybody who is not holding theirs up, and something to eat. */
    layTable(ctx, shift, seated) {
        seated.forEach(({ guest, toast }) => {
            const pose = toast ? toastPose(toast.age, toast.length) : null;
            if (!pose && !guest.busy) stamp(ctx, MUG.small, guest.x + 4, guest.seat + 1 - MUG.small.length + 3, pouredSet(PLAIN, 'yY'));
        });
        PLATES.forEach(({ x, rows }, n) => {
            if (shift && n === 1) return; // that plate belongs to the dog
            stamp(ctx, rows, x + shift, edgeAt(x + 4) - 2 - rows.length, PLAIN);
        });
    }

    /** A small speech bubble above the mug. */
    drawShout(ctx, { x, y, text }) {
        const [from, to] = shoutSpace(x);
        for (const words of [text, 'PROST!', 'HOCH!']) { // what there is room for
            const wide = textWidth(words, '6px monospace') + 5;
            if (wide > to - from) continue;
            bubble(ctx, words, Math.max(from, Math.min(to - wide, x - (wide >> 1))), y - 8, x);
            return;
        }
    }
}
