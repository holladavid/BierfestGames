// Station 3, half a metre. Or a short one: that is quicker, but the long one gives strength for the high striker and
// breath for the rest of the way (and lies in the stomach when the carousel starts to turn). It comes straight from the
// fire: whoever bites while it steams has burnt their tongue. So one blows, and inside it is hot again. Whoever bites the
// moment there is room again gets faster with every bite, and a heart if hardly one of them came late.
import { TRICKS } from '../tricks.js';

export const KINDS = {
    short: { late: 1, bites: 4, breath: 1.1, power: 0, weight: 0.25 },
    long: { late: 2, bites: 9, breath: 1.7, power: 0.14, weight: 0.6 }
};
export const HOT = 0.42;        // from here on it burns
const CHOOSES = 2.5;            // s; then the cook decides, and he only knows the long one
const COOLS = 0.05;             // a second; five times as fast when the cook is blowing
const BLOW = 0.24;              // each
const BLOWS = 0.16;             // s
const INSIDE = 0.34;            // hotter after every third bite
const CHEWS = [0.26, 0.23, 0.19, 0.16, 0.14]; // s for a bite, and for each that follows at once
/** s in which it has to follow. */
export const PROMPT = 0.16;
const BURNT = 1.1;              // s, with the tongue out
const FED = 1.3;                // s: the cook has a big heart, and a fork
const GREEDY = 0.7;             // s: one more while the mouth is full

export default class Grill {
    /** `perk`: 'turbo' if it goes down in one. */
    constructor({ perk = null } = {}) {
        this.turbo = perk === 'turbo';
        this.chosen = 0;        // s since then
        this.inhaled = false;
        this.kind = null;       // 'short' or 'long'
        this.age = 0;
        this.eaten = 0;         // bites
        this.idle = 0;          // s since the last one
        this.heat = 1;
        this.blowing = 0;       // s left of each of these
        this.chewing = 0;
        this.chews = CHEWS[0];  // s that this one takes
        this.burnt = 0;
        this.choking = 0;
        this.slips = 0;
        this.free = 0;          // s that there has been nothing in the way of the next bite
        this.row = 0;           // bites that followed at once
        this.late = 0;          // those that did not
        this.golden = this.turbo ? null : false;
        this.over = false;
    }

    /** Whether there is still a heart to be won. */
    get hopes() { return !this.slips && (!this.kind || this.late <= KINDS[this.kind].late); }
    /** Now it would count. */
    get prompt() { return this.kind !== null && !this.turbo && this.eaten < this.bites && !this.hot && !this.chewing && !this.blowing && !this.busy && this.free <= PROMPT; }

    get bites() { return this.kind ? KINDS[this.kind].bites : 0; }
    /** 1: all of it is still there. */
    get left() { return this.kind ? 1 - this.eaten / this.bites : 1; }
    get hot() { return this.heat > HOT; }
    get busy() { return this.burnt > 0 || this.choking > 0; }

    /** @returns {string[]} 'chosen', 'blow', 'bite', 'burnt', 'choke', 'eaten', 'inhales' */
    update(dt, { freshA, freshB }) {
        const news = [];
        this.age += dt;
        if (!this.kind) {
            if (freshA || freshB || this.age > CHOOSES) {
                this.kind = freshA ? 'short' : 'long';
                news.push('chosen');
            }
            return news;
        }
        this.chosen += dt;
        if (this.turbo) return this.inhale(news);
        for (const what of ['blowing', 'chewing', 'burnt', 'choking']) this[what] = Math.max(0, this[what] - dt);
        this.heat = Math.max(0, this.heat - COOLS * (this.idle > FED ? 5 : 1) * dt);
        if (this.eaten >= this.bites) {
            if (this.chewing > 0 || this.busy) return news;
            this.over = true;
            this.golden = !this.slips && this.late <= KINDS[this.kind].late;
            news.push('eaten');
            return news;
        }
        if (this.busy) {
            this.free = 0;
            return news;
        }
        this.free = this.hot || this.chewing || this.blowing ? 0 : this.free + dt;
        this.idle += dt;
        const fed = this.idle > FED && !this.hot && !this.chewing;
        if (freshB && !this.blowing && !this.chewing) {
            this.blowing = BLOWS;
            this.heat = Math.max(0, this.heat - BLOW);
            news.push('blow');
        }
        if (!freshA && !fed) return news;
        if (this.chewing > 0) {
            this.choking = GREEDY;
            this.row = 0;
            this.slips++;
            news.push('choke');
        } else if (this.hot) {
            this.burnt = BURNT;
            this.row = 0;
            this.slips++;
            news.push('burnt');
        } else {
            const follows = freshA && this.free <= PROMPT;
            this.row = follows ? this.row + 1 : 0;
            if (!follows) this.late++;
            this.eaten++;
            this.idle = 0;
            this.free = 0;
            this.chews = CHEWS[Math.min(CHEWS.length - 1, this.row)];
            this.chewing = this.chews;
            if (this.eaten % 3 === 0 && this.eaten < this.bites) this.heat = Math.min(1, this.heat + INSIDE);
            news.push('bite');
        }
        return news;
    }

    /** No bites, no blowing: it is hot only for a moment, and then it is somewhere else. */
    inhale(news) {
        const { waits, takes } = TRICKS.turbo;
        if (!this.inhaled && this.chosen >= waits) {
            this.inhaled = true;
            news.push('inhales');
        }
        this.eaten = Math.min(this.bites, Math.floor(Math.max(0, (this.chosen - waits) / takes) * this.bites));
        if (this.chosen < waits + takes + 0.35) return news;
        this.over = true;
        news.push('eaten');
        return news;
    }
}
