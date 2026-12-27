// Station 4, the high striker, and the Smith holds the mallet out to you. Hold to raise it, let go at the right moment:
// too early it is only a tap, too late the arms are tired. Here a racing heart helps, and so does half a metre of
// sausage. One hits until the bell rings.
import { TRICKS } from '../tricks.js';

const BEST = 0.62;              // s of holding: then it is all the way up
const TIRES = 0.75;             // s after that it is only worth as much as LAZY
const LAZY = 0.45;
const BASE = 0.68, HEART = 0.4; // what a calm arm can do, and what the pulse adds
const HELPS = 0.045;            // each time once more: everybody shouts along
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

    /** 0 to 1: what letting go would be worth now. */
    get charge() {
        const t = this.raised;
        return t < BEST ? 0.15 + 0.85 * (t / BEST) ** 1.3 : Math.max(LAZY, 1 - ((t - BEST - 0.06) / TIRES) * (1 - LAZY) * (t > BEST + 0.06 ? 1 : 0));
    }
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
            if (a && this.raised < BEST + TIRES + 0.5) return news;
            this.force = this.charge * (BASE + HEART * pulse + this.power + this.strokes * HELPS) * this.strength;
            this.strokes++;
            this.effort = EFFORT;
            this.enter('STRIKES');
        } else if (this.does === 'STRIKES' && this.age >= FALLS) {
            this.enter('RISES');
            news.push('strike');
        } else if (this.does === 'RISES' && this.age >= RISES) {
            if (this.rings) {
                this.ends = CHEERS;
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
