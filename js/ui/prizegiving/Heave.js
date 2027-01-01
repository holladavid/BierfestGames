/**
 * The flag goes up, or rather it does not: the Lower Village has got hold of the other end of the rope. HAU..., RUCK!, and with every
 * RUCK it goes up a bit. Everybody round the phone pulls along, every tap is a pair of hands. It gets there without them as well,
 * only not as soon: nobody can lose anything here any more.
 *
 * No drawing and no sound in here; the rope is flagPicture.js.
 */
/** How far the fire brigade gets alone, and in how many s. */
export const STUCK = 0.3;
export const ALONE = 1.3;
/** s after which everybody has the rope in their hands, and the first HAU is called. */
export const CALLED = 2.3;
/** s of a round, and within it from when on it is RUCK. */
export const ROUND = 1.25;
export const RUCK = 0.75;
/** Of the whole way with one RUCK: without any help, and what comes on top of that when everybody pulls. */
const EACH = (1 - STUCK) / 6;
const HELP = (1 - STUCK) / 6;
/** Taps in one round that are as much as anybody can do. */
export const ENOUGH = 6;
const JERK = 0.22;   // s that a RUCK takes
/** s that the picture lasts once it is up there. */
export const WAVES = 2.2;

const ease = (t) => 1 - (1 - t) ** 3;

export default class Heave {
    constructor() { this.reset(); }

    reset() {
        this.time = 0;
        this.from = 0;           // where the flag was before the last jerk, 0 to 1...
        this.to = STUCK;         // ...and where it is after that
        this.jerked = 0;         // s at which that jerk began
        this.taps = 0;           // in this round
        this.pulled = -Infinity; // s of the last one
        this.up = null;          // s at which it was at the top
    }

    /** How hard they pull right now, 0 to 1. */
    get power() { return Math.min(1, this.taps / ENOUGH); }
    get isPulling() { return this.time >= CALLED && this.up === null; }
    /** Seconds into the round: until RUCK they only lean back. */
    get since() { return this.isPulling ? (this.time - CALLED) % ROUND : 0; }
    get isRuck() { return this.isPulling && this.since >= RUCK; }
    get isOver() { return this.up !== null && this.time - this.up >= WAVES; }

    /** Where the flag is, 0 behind the band to 1 at the top. While they breathe in it slips back a bit: there are four of them down there. */
    get height() {
        if (this.time < ALONE) return STUCK * (this.time / ALONE);
        const t = Math.min(1, (this.time - this.jerked) / JERK);
        const slips = this.isPulling && !this.isRuck ? Math.sin((this.since / RUCK) * Math.PI) * 0.015 : 0;
        return this.from + (this.to - this.from) * ease(t) - slips;
    }

    /** How far the Lower Village has come: 0 out of the picture, 1 below the flag. */
    get dragged() { return Math.max(0, (this.height - STUCK) / (1 - STUCK)); }

    /** `many` thumbs. */
    pull(many) {
        if (!many || this.time < ALONE || this.up !== null) return false;
        this.taps += many;
        this.pulled = this.time;
        return true;
    }

    /** Somebody in a hurry. */
    finish() {
        if (this.up !== null) return;
        this.time = Math.max(this.time, CALLED);
        Object.assign(this, { from: this.height, to: 1, jerked: this.time, up: this.time });
    }

    /** What has happened meanwhile: 'stuck', 'hau', 'ruck', 'up'. */
    update(dt) {
        const before = this.time;
        this.time += dt;
        const news = [];
        const passes = (moment) => before < moment && this.time >= moment;
        if (passes(ALONE)) {
            Object.assign(this, { from: STUCK, to: STUCK, jerked: ALONE });
            news.push('stuck');
        }
        if (this.up !== null || this.time < CALLED) return news;
        const round = Math.floor((this.time - CALLED) / ROUND);
        if (passes(CALLED + round * ROUND)) {
            this.taps = 0;
            news.push('hau');
        }
        if (passes(CALLED + round * ROUND + RUCK)) {
            const to = Math.min(1, this.to + EACH + HELP * this.power);
            Object.assign(this, { from: this.to, to: to > 0.995 ? 1 : to, jerked: this.time });
            news.push('ruck');
            if (this.to === 1) {
                this.up = this.time + JERK;
                news.push('up');
            }
        }
        return news;
    }
}
