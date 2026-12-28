// Station 4, the high striker, and the Smith holds the mallet out to you. Hold to raise it and let go in the golden
// part: too early it is only a tap, too late the arms are tired. A racing heart makes that part wider, and so does half a
// metre of sausage. One hits until the bell rings, and who needs only one blow gets a heart.
import { TRICKS } from '../tricks.js';

const BEST = 0.62;              // s of holding: then it is all the way up
/** s of holding after which one cannot any more: that is the end of the gauge. */
export const LONGEST = 0.95;
const DROPS = 0.35;             // s later the mallet comes down by itself
const NEAR = { calm: 0.026, heart: 0.044, sausage: 0.25, helps: 0.015 }; // s to either side: at rest, with a racing heart, of what the sausage is worth, and for each try, because everybody shouts along
const MISSES = 0.9;             // what the best of the others are worth...
const TIRED = 1.5;              // ...and what every second too late costs
const LAZY = 0.3;
const BELL = 0.93;
const FALLS = 0.12;             // s until it hits
const RISES = 0.42;             // s that the weight needs for the whole way up
const SINKS = 0.5;              // s until one can try again
const SMITH = 5;                // s of nothing, or...
const ENOUGH = 7;               // ...so many strokes: then he does it himself, with one finger
const CHEERS = 0.5;             // s under the bell
const EFFORT = 0.1;             // more pulse for every stroke
/** Which mark it has reached, 0 to 1. */
export const MARKS = [[0.2, 'GRANDMA'], [0.4, 'A FLY'], [0.55, 'THE CLERK'], [0.7, 'THE BAKER'], [0.82, 'AN OX'], [BELL, 'A BULL']];

export default class Striker {
    /** `perk`: 'liver' for whoever does it with the forehead. */
    constructor({ strength = 1, power = 0, perk = null } = {}) {
        this.iron = perk === 'liver';
        this.strength = strength ** 0.6;
        this.power = power;     // from the sausage
        this.pulse = 0;
        this.golden = this.iron ? null : false; // with one blow
        this.does = 'READY';    // RAISES, STRIKES, RISES, SINKS
        this.age = 0;           // s in that
        this.raised = 0;        // s that it has been held
        this.force = 0;         // of the last stroke, 1 is far beyond the bell
        this.strokes = 0;
        this.slips = 0;
        this.helped = false;    // by the Smith
        this.ends = null;       // s left of the last moment
        this.over = false;
        this.effort = 0;        // pulse to be added
    }

    /** From when to when letting go rings the bell, in s of holding. */
    get zone() {
        const near = (NEAR.calm + NEAR.heart * this.pulse + NEAR.sausage * this.power + NEAR.helps * this.strokes) * this.strength;
        return [BEST - near, BEST + near];
    }
    /** What letting go would be worth now. */
    get charge() {
        const [from, to] = this.zone;
        const t = this.raised;
        if (t < from) return MISSES * (0.1 + 0.9 * (t / from) ** 1.4);
        return t <= to ? 1 : Math.max(LAZY, MISSES - (t - to) * TIRED);
    }
    /** Whether there is still a heart to be won. */
    get hopes() { return !this.strokes || (this.strokes === 1 && this.rings); }
    get now() { return this.does === 'RAISES' && this.charge === 1; }
    /** Where the weight is, 0 at the bottom to 1 at the bell. */
    get high() {
        const top = Math.min(1, this.force / BELL);
        if (this.does === 'RISES') return top * (1 - (1 - Math.min(1, this.age / RISES)) ** 2);
        return this.does === 'SINKS' ? top * (1 - Math.min(1, this.age / SINKS) ** 2) : 0;
    }
    get rings() { return this.force >= BELL; }
    get mark() { return MARKS.findLast(([from]) => this.force >= from)?.[1] ?? 'NOBODY'; }

    enter(does) {
        this.does = does;
        this.age = 0;
    }

    /** @returns {string[]} 'raise', 'strike', 'bell', 'mark', 'smith', 'bows', 'clang' */
    update(dt, { a, freshA, pulse }) {
        const news = [];
        this.age += dt;
        this.pulse = pulse;
        this.effort = 0;
        if (this.ends !== null) {
            this.ends -= dt;
            this.over = this.ends <= 0;
            return news;
        }
        if (this.iron && this.does === 'READY') {
            this.force = 1.2;
            this.strokes = 1;
            this.enter('BOWS');
            news.push('bows');
        } else if (this.does === 'BOWS') {
            if (this.age < TRICKS.liver.bow) return news;
            this.enter('RISES');
            news.push('clang');
        } else if (this.does === 'READY' && (this.age > SMITH || this.strokes >= ENOUGH)) {
            this.slips++;
            this.helped = true;
            this.force = 1;
            this.ends = CHEERS + RISES;
            this.enter('RISES');
            news.push('smith');
        } else if (this.does === 'READY' && freshA) {
            this.raised = 0;
            this.enter('RAISES');
            news.push('raise');
        } else if (this.does === 'RAISES') {
            this.raised += dt;
            if (a && this.raised < LONGEST + DROPS) return news;
            this.force = this.charge;
            this.strokes++;
            this.effort = EFFORT;
            this.enter('STRIKES');
        } else if (this.does === 'STRIKES' && this.age >= FALLS) {
            this.enter('RISES');
            news.push('strike');
        } else if (this.does === 'RISES' && this.age >= RISES) {
            if (this.rings) {
                this.ends = CHEERS;
                if (!this.iron) this.golden = this.strokes === 1;
                news.push('bell');
                return news;
            }
            this.slips++;
            this.enter('SINKS');
            news.push('mark');
        } else if (this.does === 'SINKS' && this.age >= SINKS) this.enter('READY');
        return news;
    }
}
