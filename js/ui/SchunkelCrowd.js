/**
 * The guests at the front tables of the opening ceremony. Before the keg is tapped they sit
 * still; after it they sway to the waltz (Schunkeln), and now and then somebody stands up on
 * the downbeat and raises the Maßkrug: alone, clinking with a neighbour, or a few together
 * when a new phrase of the tune begins. Drawn from small pixel maps, so they need no image.
 */
import { rgb } from '../render/palette.js';
import { drawText } from '../render/PixelFont.js';
import { HEADS, BODIES, ARM_REST, ARM_RAISED, ARM_CHEST, MUG, SPARK } from './schunkelSprites.js';

const BEATS_PER_BAR = 3; // waltz
export const TOAST_BEATS = 6; // two bars: up, mug high, down again
const CHEER_BEATS = 7; // the whole Tusch, into the first bar of the waltz
const MAX_STANDING = 3;
const PHRASE_BARS = 16; // a few get up together when the tune starts a new phrase

const TABLE_Y = 167; // top of the table the front row sits behind

/** Atari ST colours (0-7 per channel) of each outfit. */
const LOOKS = {
    sepp: { head: 'hat', body: 'leder', t: [0, 3, 1], T: [5, 0, 1], h: [3, 1, 0], s: [6, 6, 5], v: [2, 1, 0], l: [3, 1, 0] },
    resi: { head: 'braids', body: 'dirndl', h: [7, 5, 1], H: [7, 7, 3], b: [6, 6, 5], v: [5, 0, 1], a: [1, 3, 6] },
    xaver: { head: 'short', body: 'jacket', h: [3, 1, 0], s: [1, 2, 4], S: [0, 1, 2], w: [6, 6, 5], v: [2, 1, 0], l: [1, 1, 1] },
    vroni: { head: 'bun', body: 'dirndl', h: [3, 1, 0], H: [5, 2, 0], b: [6, 6, 5], v: [0, 4, 2], a: [6, 1, 3] },
    alois: { head: 'bald', body: 'check', h: [5, 5, 5], s: [5, 1, 1], S: [7, 6, 5], v: [2, 1, 0], l: [3, 1, 0] },
    zenzi: { head: 'bun', body: 'dirndl', h: [6, 3, 0], H: [7, 4, 0], b: [6, 6, 5], v: [1, 2, 5], a: [5, 1, 4] },
    franz: { head: 'short', body: 'leder', h: [1, 0, 0], s: [2, 4, 6], v: [2, 1, 0], l: [3, 1, 0] },
    wastl: { head: 'hat', body: 'check', t: [3, 3, 3], T: [1, 1, 1], h: [2, 1, 0], s: [1, 3, 6], S: [6, 6, 7], v: [2, 1, 0], l: [2, 1, 0] },
    leni: { head: 'braids', body: 'dirndl', h: [4, 2, 0], H: [6, 3, 0], b: [6, 6, 5], v: [0, 3, 2], a: [6, 0, 2] }
};

/**
 * x is the left edge of the body, seat the table line that hides the legs. The mid row sits
 * at the painted tables (their tops are copied back over the guests), drawn first.
 */
export const GUESTS = [
    { row: 'mid', x: 10, seat: 123, look: 'wastl' },
    { row: 'mid', x: 25, seat: 126, look: 'zenzi' },
    { row: 'mid', x: 63, seat: 121, look: 'franz' },
    { row: 'mid', x: 77, seat: 122, look: 'leni' },
    { row: 'mid', x: 92, seat: 124, look: 'alois' },
    { row: 'front', x: 3, seat: TABLE_Y, look: 'sepp' },
    { row: 'front', x: 19, seat: TABLE_Y, look: 'resi' },
    { row: 'front', x: 35, seat: TABLE_Y, look: 'xaver' },
    { row: 'front', x: 51, seat: TABLE_Y, look: 'vroni' },
    { row: 'front', x: 67, seat: TABLE_Y, look: 'alois' },
    { row: 'front', x: 83, seat: TABLE_Y, look: 'wastl' }
];

/** Size of a guest by row, and how far the row leans while swaying. */
const ROWS = {
    front: { size: 'big', sway: 2, rise: 7, dim: 0, phase: 0 },
    mid: { size: 'small', sway: 1, rise: 5, dim: 1, phase: Math.PI } // the bench behind leans the other way
};

/** How far a guest leans: reaches one side on every downbeat, the other side on the next. */
export function swayOffset(beat, amplitude, phase = 0) {
    return Math.round(amplitude * Math.cos((Math.PI * beat) / BEATS_PER_BAR + phase)) || 0;
}

/** The pose of a toast `age` beats after it began, or null when the guest is sitting. */
export function toastPose(age, length = TOAST_BEATS) {
    if (age < 0 || age >= length) return null;
    const edge = Math.min(age, length - age);
    if (edge < 0.5) return { up: 0.5, mug: 'chest' };
    if (edge < 1) return { up: 1, mug: 'chest' };
    return { up: 1, mug: 'high' };
}

export default class SchunkelCrowd {
    constructor(random = Math.random) {
        this.random = random;
        this.reset();
    }

    reset() {
        this.party = false;
        this.toasts = GUESTS.map(() => null);
        this.lastBar = null;
    }

    /** O'zapft is: everybody up, mugs high. */
    cheer() {
        this.party = true;
        this.lastBar = null;
        this.toasts = GUESTS.map((guest) => ({
            age: -this.random() * 0.8, length: CHEER_BEATS, side: this.pickSide(guest)
        }));
    }

    /**
     * dt in seconds. While the waltz plays: its position in beats and its tempo.
     * New toasts only start on a downbeat.
     */
    update(dt, { beat = null, bpm = 170 } = {}) {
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
            for (let i = 0; i < MAX_STANDING; i++) this.startToast();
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
        const { row, x } = GUESTS[i];
        return GUESTS.map((g, j) => j).filter((j) => j !== i && GUESTS[j].row === row && Math.abs(GUESTS[j].x - x) <= 17);
    }

    /** Sitting, and nobody right beside them is up: a toast has room. */
    isFree(i) {
        return !this.toasts[i] && this.neighbours(i).every((j) => !this.toasts[j]);
    }

    pick(list) {
        return list[Math.floor(this.random() * list.length)];
    }

    /** Which hand goes up: 1 right, -1 left. At the edge of the picture only the right one. */
    pickSide(guest) {
        return guest.x < 8 || this.random() < 0.5 ? 1 : -1;
    }

    startToast() {
        const free = GUESTS.map((g, i) => i).filter((i) => this.isFree(i));
        if (this.standing() >= MAX_STANDING || !free.length) return;
        const i = this.pick(free);
        this.toasts[i] = { age: 0, length: TOAST_BEATS, side: this.pickSide(GUESTS[i]), shout: this.random() < 0.4 };
    }

    /** Two neighbours get up together and clink. */
    startClink() {
        const pairs = [];
        GUESTS.forEach((g, i) => {
            for (const j of this.neighbours(i)) {
                if (GUESTS[j].x > g.x && this.isFree(i) && this.isFree(j)) pairs.push([i, j]);
            }
        });
        if (this.standing() > MAX_STANDING - 2 || !pairs.length) return;
        const [left, right] = this.pick(pairs);
        this.toasts[left] = { age: 0, length: TOAST_BEATS, side: 1, clink: true, shout: true };
        this.toasts[right] = { age: 0, length: TOAST_BEATS, side: -1, clink: true };
    }

    /**
     * beat: the waltz while the guests sway, null while they sit still.
     * background: the painted tent, whose tables hide the legs of the mid row.
     */
    draw(ctx, { beat = null, background = null } = {}) {
        const dancing = this.party && beat !== null;
        const shouts = [];
        const sparks = [];

        GUESTS.forEach((guest, i) => {
            if (guest.row !== 'mid') return;
            this.drawGuest(ctx, guest, this.toasts[i], dancing ? beat : null, shouts, sparks);
            if (background) {
                // The painted table in front of this guest goes back on top.
                const x = Math.max(0, guest.x - 7);
                ctx.drawImage(background, x, guest.seat, 24, 14, x, guest.seat, 24, 14);
            }
        });
        GUESTS.forEach((guest, i) => {
            if (guest.row === 'front') {
                this.drawGuest(ctx, guest, this.toasts[i], dancing ? beat : null, shouts, sparks);
            }
        });
        this.drawTable(ctx);

        for (const [x, y] of sparks) stamp(ctx, SPARK, x - 2, y - 2, { w: rgb([7, 7, 7]), y: rgb([7, 6, 1]) });
        if (shouts.length) this.drawShout(ctx, shouts[0]);
    }

    drawGuest(ctx, guest, toast, beat, shouts, sparks) {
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
        const legs = Array(up).fill(body[body.length - 1]);
        stamp(ctx, [...body, ...legs], bodyX, bodyY, colours);

        const rest = ARM_REST[sizes];
        const restY = bodyY + 1;
        const width = body[0].length;
        const armWidth = rest[0].length;
        if (!pose || toast.side === 1) stamp(ctx, rest, bodyX - armWidth + 1, restY, colours);
        if (!pose || toast.side === -1) stamp(ctx, rest, bodyX + width - 1, restY, colours, true);
        stamp(ctx, head, headX, headY, colours);

        if (!pose) return;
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
    }

    drawTable(ctx) {
        ctx.fillStyle = rgb([1, 0, 0]);
        ctx.fillRect(0, TABLE_Y - 1, 100, 7);
        ctx.fillStyle = rgb([4, 2, 0]);
        ctx.fillRect(0, TABLE_Y, 99, 3);
        ctx.fillStyle = rgb([6, 4, 1]);
        ctx.fillRect(0, TABLE_Y, 99, 1);
        ctx.fillStyle = rgb([2, 1, 0]);
        ctx.fillRect(0, TABLE_Y + 3, 99, 2);
        for (const x of [6, 48, 90]) ctx.fillRect(x, TABLE_Y + 6, 3, 12);

        // A mug on the table in front of everybody who is not holding theirs up.
        const colours = coloursOf({}, 0);
        GUESTS.forEach((guest, i) => {
            const pose = this.toasts[i] ? toastPose(this.toasts[i].age, this.toasts[i].length) : null;
            if (guest.row === 'front' && !pose) {
                stamp(ctx, MUG.small, guest.x + 5, TABLE_Y - MUG.small.length + 2, colours);
            }
        });
    }

    /** A small speech bubble above the mug. */
    drawShout(ctx, { x, y }) {
        const left = Math.max(1, Math.min(72, x - 13));
        ctx.fillStyle = '#000000';
        ctx.fillRect(left, y - 8, 27, 11);
        ctx.fillRect(x - 1, y + 3, 3, 2);
        ctx.fillStyle = rgb([7, 7, 7]);
        ctx.fillRect(left + 1, y - 7, 25, 9);
        ctx.fillRect(x, y + 2, 1, 2);
        ctx.save();
        ctx.font = '6px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#000000';
        drawText(ctx, 'PROST!', left + 14, y);
        ctx.restore();
    }
}

/** Common colours plus the outfit's own, darker for the bench further away. */
function coloursOf(look, dim) {
    const shade = (c) => rgb(c.map((v) => Math.max(0, v - dim)));
    const colours = {
        k: '#000000',
        f: shade([6, 4, 2]), F: shade([5, 3, 1]), e: shade([1, 0, 0]), m: shade([4, 1, 1]),
        w: shade([7, 7, 6]), c: shade([6, 0, 1]), p: shade([7, 7, 7]),
        y: shade([7, 6, 1]), Y: shade([7, 4, 0]), g: shade([5, 5, 6])
    };
    for (const [key, value] of Object.entries(look)) {
        if (Array.isArray(value)) colours[key] = shade(value);
    }
    colours.s ??= colours.b; // a Dirndl has blouse sleeves
    return colours;
}

/** Draws a pixel map with its top left corner at (x, y); '.' is transparent. */
function stamp(ctx, rows, x, y, colours, flip = false) {
    rows.forEach((row, j) => {
        const width = row.length;
        for (let i = 0; i < width; i++) {
            const key = row[flip ? width - 1 - i : i];
            if (key === '.') continue;
            ctx.fillStyle = colours[key];
            ctx.fillRect(x + i, y + j, 1, 1);
        }
    });
}
