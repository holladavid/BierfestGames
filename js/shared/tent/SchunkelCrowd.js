/**
 * The guests of the opening ceremony: a bench full of them behind the front table (frontTable.js),
 * regulars with habits of their own among them (regulars.js), and a few at the painted tables. Before
 * the keg is tapped they sit still; after it they sway to the waltz (Schunkeln), feet and all, and now
 * and then somebody stands up on the downbeat and raises the Maßkrug: alone, clinking with a
 * neighbour, or a few together when a new phrase of the tune begins. Drawn from small pixel maps.
 */
import { rgb } from '../../render/palette.js';
import { bayShifts } from './bays.js';
import { drawBelow, drawLegs, drawTop, edgeAt, floorAt, seatAt } from './frontTable.js';
import { bubble, coloursOf, stamp } from './pixelMaps.js';
import { drawChild, drawDog, drawFootBath, drawGamsbart, drawKnitting, drawScarf, drawSleeper } from './regulars.js';
import { STAGE, view } from '../../render/view.js';
import { HEADS, BODIES, ARM_REST, ARM_RAISED, ARM_CHEST, MUG, PLATES, SPARK } from './schunkelSprites.js';
import { swayOffset } from './sway.js';

export { swayOffset };
const BEATS_PER_BAR = 3; // waltz
export const TOAST_BEATS = 6; // two bars: up, mug high, down again
const CHEER_BEATS = 7; // the whole Tusch, into the first bar of the waltz
const MAX_STANDING = 3;
const PHRASE_BARS = 16; // a few get up together when the tune starts a new phrase

/** Atari ST colours (0-7 per channel) of each outfit. */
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
// seats is not taken there: it is behind the post.
const BAYS = [
    [['rosi', 'hansi', 'burgl', 'gustl', 'kathi', 'sigi'], ['resi', 'gustl', 'vroni', 'xaver']],
    [['vroni', 'gustl', 'resi', 'franz', 'zenzi', 'leni'], ['sigi', 'burgl', 'alois', 'rosi']]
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
    front: { size: 'big', sway: 2, rise: 7, dim: 0, phase: 0 },
    rear: { size: 'big', sway: 2, rise: 7, dim: 1, phase: Math.PI },
    mid: { size: 'small', sway: 1, rise: 5, dim: 1, phase: Math.PI } // the bench behind leans the other way
};

/** The pose of a toast `age` beats after it began, or null when the guest is sitting. */
export function toastPose(age, length = TOAST_BEATS) {
    if (age < 0 || age >= length) return null;
    const edge = Math.min(age, length - age);
    if (edge < 0.5) return { up: 0.5, mug: 'chest' };
    if (edge < 1) return { up: 1, mug: 'chest' };
    return { up: 1, mug: 'high' };
}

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
    const pose = toast ? toastPose(toast.age, toast.length) : null;
    const lean = beat === null ? 0 : swayOffset(beat, row.sway, row.phase);

    const body = BODIES[sizes][look.body];
    const head = HEADS[sizes][look.head];
    const up = pose ? Math.round(pose.up * row.rise) : 0;
    const bodyX = guest.x + Math.trunc(lean / 2);
    const bodyY = guest.seat - body.length + (sizes === 'big' ? 3 : 2) - up;
    const headX = guest.x + lean;
    const headY = bodyY - head.length + 1 + (Math.abs(lean) === 2 ? 1 : 0);

    // Standing up shows more of the body; the table hides it while sitting.
    stamp(ctx, body, bodyX, bodyY, colours);
    for (let i = 0; i < up; i++) stamp(ctx, hemOf(body), bodyX, bodyY + body.length + i, colours);

    const rest = ARM_REST[sizes];
    const restY = bodyY + 1;
    const width = body[0].length;
    const armWidth = rest[0].length;
    const resting = guest.arms !== false;
    if (resting && (!pose || toast.side === 1)) stamp(ctx, rest, bodyX - armWidth + 1, restY, colours);
    if (resting && (!pose || toast.side === -1)) stamp(ctx, rest, bodyX + width - 1, restY, colours, true);
    stamp(ctx, head, headX, headY, colours);

    const parts = { headX, headY, bodyX, bodyY, colours, head: look.head };
    if (!pose) return parts;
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
    stamp(ctx, mug, mugX, mugY, colours, flip);

    if (toast.shout && pose.mug === 'high' && guest.row === 'front' && toast.age < 4) {
        shouts.push({ x: mugX + Math.floor(mug[0].length / 2), y: mugY - 3 });
    }
    if (toast.clink && toast.side === 1 && toast.age >= 2.4 && toast.age < 3.2) {
        sparks.push([mugX + mug[0].length + 1, mugY + 1]);
    }
    return parts;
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
        } else if (this.random() < 0.5) {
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
        const i = this.pick(free);
        this.toasts[i] = { age: 0, length: TOAST_BEATS, side: this.pickSide(this.guests[i]), shout: this.random() < 0.4 };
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
        this.toasts[left] = { age: 0, length: TOAST_BEATS, side: 1, clink: true, shout: true };
        this.toasts[right] = { age: 0, length: TOAST_BEATS, side: -1, clink: true };
    }

    /**
     * beat: the waltz while the guests sway, null while they sit still.
     * betweenRows() draws whoever walks behind the front table.
     */
    draw(ctx, { beat = null, betweenRows = null } = {}) {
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
        seated.forEach(({ guest, toast }) => {
            const { habit } = guest;
            if (habit === 'sleeps') return later.push(drawSleeper(ctx, guest, LOOKS[guest.look], toast, time));
            if (habit === 'child') return later.push(drawChild(ctx, guest, LOOKS[guest.look], beat, time));
            const parts = drawGuest(ctx, { ...guest, arms: habit !== 'knits' }, habit === 'knits' ? null : toast, beat, shouts, sparks);
            if (habit === 'gamsbart') drawGamsbart(ctx, parts, beat, time);
            if (habit === 'knits') later.push(() => drawKnitting(ctx, guest, parts, beat, time));
        });
        drawTop(ctx, shift);
        this.layTable(ctx, shift, seated);
        later.forEach((draw) => draw());

        const by = (habit) => seated.find(({ guest }) => guest.habit === habit)?.guest;
        if (by('bathes')) drawFootBath(ctx, by('bathes').x, floorAt(by('bathes').x + 5) - 2, beat, time);
        if (by('knits')) drawScarf(ctx, by('knits'), time);
        if (shift === 0) drawDog(ctx, { x: 26, table: edgeAt(47), beat, time, party: this.party });
    }

    /** A mug in front of everybody who is not holding theirs up, and something to eat. */
    layTable(ctx, shift, seated) {
        seated.forEach(({ guest, toast }) => {
            const pose = toast ? toastPose(toast.age, toast.length) : null;
            if (!pose && !guest.busy) stamp(ctx, MUG.small, guest.x + 4, guest.seat + 1 - MUG.small.length + 3, PLAIN);
        });
        PLATES.forEach(({ x, rows }, n) => {
            if (shift && n === 1) return; // that plate belongs to the dog
            stamp(ctx, rows, x + shift, edgeAt(x + 4) - 2 - rows.length, PLAIN);
        });
    }

    /** A small speech bubble above the mug. */
    drawShout(ctx, { x, y }) {
        const [first, last] = x > STAGE.width ? [STAGE.width, view.right - 28] : [view.left + 1, 72];
        bubble(ctx, 'PROST!', Math.max(first, Math.min(last, x - 13)), y - 8, x);
    }
}
