// Station 5, the chairoplane, and everything has to stay where it is. It goes round in waltz time: once a round the
// church tower comes past, and whoever looks at it on the first beat feels better. Three times something comes up all the
// same, and then one swallows. Half way through it goes backwards. The ride takes the same time for everybody; only
// what one makes of it is different.
import { TRICKS } from '../tricks.js';

export const BAR = 1;           // s, three beats: so slowly that a whole tent can sway to it. The waltz has as long a breath (`wellen`)
/** The bars on whose first beat the tower is there. The first time it comes past, at SHOWN, it is only pointed out. */
export const SHOWN = 2;
export const TOWERS = [4, 6, 8, 11, 13, 14, 15];
/** When what comes up has to be swallowed; the last one comes when it has stopped already. */
export const SURGES = [5, 9.4, 16.5];
export const TURNS = 8.6, BACK = 10, STOPS = 15.6, ENDS = 17.4; // bars
export const RISES = 1;         // bars that it takes from the stomach to the teeth
export const LOOK = { great: 0.1, good: 0.21 };     // s before and after
export const GULP = 0.2;        // s before and after

const CALMS = { great: 0.13, good: 0.07 };
const MISSED = 0.09;            // the tower
const DIZZY = 0.045;            // looked, but at a cow
const COMES_UP = 0.3;           // not swallowed
const DRY = 0.05;               // swallowed, but there was nothing
const STARTS = 0.06, GROWS = 0.041;     // and more a second
const HEAVY = 0.4;              // times what the sausage weighs
const FULL = 0.12;              // with a bladder that presses
const AFTER = 0.3;              // afterwards one feels a lot better
const SPITS = 1.2;              // s

/** How far round one is, in rounds, in bar `b`: 0 is the tower. Forwards, a stop, and faster backwards. */
const WAY = [[0, -0.5], [2, 0], [4, 1], [6, 2], [8, 3], [9.4, 3.42], [11, 3], [13, 2], [14, 1], [15, 0], [17.4, -0.6]];
const SLOPES = [0.12, 0.42, 0.5, 0.5, 0.45, 0, -0.42, -0.72, -1, -0.85, 0];
export function roundsAt(b) {
    if (b <= 0) return WAY[0][1];
    const i = Math.min(WAY.length - 2, WAY.findLastIndex(([from]) => b >= from));
    const [[x0, y0], [x1, y1]] = [WAY[i], WAY[i + 1]];
    const h = x1 - x0;
    const t = Math.min(1, (b - x0) / h);
    return (2 * t ** 3 - 3 * t ** 2 + 1) * y0 + (t ** 3 - 2 * t ** 2 + t) * h * SLOPES[i] + (3 * t ** 2 - 2 * t ** 3) * y1 + (t ** 3 - t ** 2) * h * SLOPES[i + 1];
}

export default class Ride {
    /** `weight`: what the sausage weighs (Grill.js), `balance`: 1 is sober, `presses`: the bladder has come along; `perk`: 'sleeper'. */
    constructor({ weight = 0, balance = 1, presses = false, perk = null } = {}) {
        this.sleepy = perk === 'sleeper';
        this.age = 0;
        this.queasy = STARTS + weight * HEAVY + (presses ? FULL : 0); // 1: out with it
        this.grows = GROWS * (1 + (1 - balance) * 0.7);
        this.seen = TOWERS.map(() => null);     // 'great', 'good' or 'missed'
        this.gulped = SURGES.map(() => null);   // 'gulp' or 'up'
        this.spits = 0;         // s left of that
        this.spat = false;
        this.spatAt = 0;        // when, for the umbrellas
        this.last = null;       // { what, at }: for the picture
        this.slips = 0;
        this.golden = false;    // nothing missed and nothing come up
        this.over = false;
    }

    get bar() { return this.age / BAR; }
    /** Since it goes backwards; whoever sleeps does not know which way is up, and neither does the sausage. */
    get asleep() { return this.sleepy && this.bar >= TURNS; }
    get rounds() { return roundsAt(this.bar); }
    /** Whether there is still a heart to be won. */
    get hopes() { return !this.slips && !this.spat; }
    /** Which way it goes, and how fast: rounds a bar. */
    get speed() { return (roundsAt(this.bar + 0.05) - roundsAt(this.bar - 0.05)) * 10; }
    /** The number of the tower that comes next or is just passing, or -1. */
    get tower() { return this.seen.indexOf(null); }
    /** What is on its way up: 0 the stomach, 1 where one swallows; or null. */
    get surge() {
        const i = this.gulped.indexOf(null);
        if (i < 0) return null;
        const at = 1 - (SURGES[i] - this.bar) / RISES;
        return at > 0 ? at : null;
    }

    is(what) { this.last = { what, at: this.age }; }

    feels(more, news) {
        this.queasy = Math.max(0, Math.min(this.spat ? 0.9 : 1, this.queasy + more));
        if (this.queasy < 1) return;
        this.spat = true;
        this.spatAt = this.age;
        this.spits = SPITS;
        this.queasy = AFTER;
        this.is('spat');
        news.push('spat');
    }

    /** @returns {string[]} 'great', 'good', 'missed', 'cow', 'rises', 'gulp', 'dry', 'up', 'backwards', 'stops', 'spat', 'sleeps' */
    update(dt, { freshA, freshB }) {
        const news = [];
        const before = this.bar;
        this.age += dt;
        const { bar } = this;
        const passes = (at) => before < at && bar >= at;
        if (passes(TURNS)) news.push('backwards');
        if (passes(STOPS)) news.push('stops');
        if (bar >= ENDS) {
            this.over = true;
            this.golden = this.sleepy ? null : !this.slips && !this.spat;
            return news;
        }
        if (this.spits > 0) this.spits = Math.max(0, this.spits - dt);
        if (this.asleep) {
            if (passes(TURNS)) news.push('sleeps');
            this.queasy = Math.max(0, this.queasy - TRICKS.sleeper.calms * dt);
            this.seen = this.seen.map((what) => what ?? 'slept');
            this.gulped = this.gulped.map((what) => what ?? 'slept');
            return news;
        }
        if (bar < STOPS) this.feels(this.grows * dt, news);
        this.look(freshA, news);
        this.swallow(freshB, news, passes);
        return news;
    }

    look(fresh, news) {
        const i = this.tower;
        const late = i < 0 ? -Infinity : this.age - TOWERS[i] * BAR; // s, below 0: not there yet
        if (i >= 0 && late > LOOK.good) {
            this.seen[i] = 'missed';
            this.slips++;
            news.push('missed');
            if (!this.spits) this.feels(MISSED, news);
            return;
        }
        if (!fresh || this.spits || this.bar > STOPS || this.bar < SHOWN + 0.5) return; // before that nobody can do anything wrong
        if (Math.abs(late) > LOOK.good) {
            this.is('cow');
            news.push('cow');
            this.feels(DIZZY, news);
            return;
        }
        const how = Math.abs(late) <= LOOK.great ? 'great' : 'good';
        this.seen[i] = how;
        this.is(how);
        news.push(how);
        this.feels(-CALMS[how], news);
    }

    swallow(fresh, news, passes) {
        const i = this.gulped.indexOf(null);
        if (i < 0) return;
        if (passes(SURGES[i] - RISES)) news.push('rises');
        const late = this.age - SURGES[i] * BAR;
        if (late > GULP) {
            this.gulped[i] = 'up';
            this.slips++;
            this.is('up');
            news.push('up');
            if (!this.spits) this.feels(COMES_UP, news);
            return;
        }
        if (!fresh || this.spits) return;
        if (late < -GULP) {
            this.is('dry');
            news.push('dry');
            this.feels(DRY, news);
            return;
        }
        this.gulped[i] = 'gulp';
        this.is('gulp');
        news.push('gulp');
        this.feels(-0.05, news);
    }
}
