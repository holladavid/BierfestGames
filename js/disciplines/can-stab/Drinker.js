import { bodyAt } from '../../shared/promille.js';

// One of the two at the trailer, and one can. No drawing in here: a bot can drink it as well.
//
//   STAB   a bubble of air wanders along the can that is held level; the key goes in where it is just then
//   WAIT   a thumb on the hole, until the tractor hoots
//   DRINK  button down: the can is at the mouth and runs; let go: thumb on the hole, can behind the back
//   EMPTY  one more tap, and it is flat
//   DONE

export const DOES = { STAB: 'STAB', WAIT: 'WAIT', DRINK: 'DRINK', EMPTY: 'EMPTY', DONE: 'DONE' };

export const PATIENCE = 5;      // s for the hole; then somebody jogs the elbow
const WANDERS = [2.1, 2.7, 3.3]; // rad/s: how fast the bubble is, can after can
const SPOT = 0.1;               // so far from the middle (0) to the end (1) is as good as the middle
const AIM = 0.62;               // ...and from here on it could not be worse
const FLOW = 0.2;               // cans a second out of a perfect hole
const DRIPS = 0.3;              // so much of that is lost with the worst one
const SEEPS = 0.05;             // cans a second that go down while it runs in
const MOUTHFUL = 0.16;          // cans that fit into two cheeks
export const FULL = 0.72;       // of a mouthful: from here on it goes down in one
const GULP = 0.5;               // cans a second, for whoever has waited that long...
const SIPS = 0.17;              // ...and for everybody else
const RAISE = 0.12;             // s from behind the back to the mouth
const COUGH = 1.3;              // s, for whoever could not get enough
export const SCOLDED = 1.8;     // s, for whoever has been seen
const SHOWER = 1;               // s after the horn that somebody still wipes their eyes who was too early

const clamp = (v, from = 0, to = 1) => Math.max(from, Math.min(to, v));

export default class Drinker {
    /**
     * @param {object} player `promille` makes the cheeks wider and the hands worse; `handicap` for the house
     * @param {number} number which can it is, 0 to 2
     * @param {() => number} [random]
     */
    constructor(player, number = 0, random = Math.random) {
        const body = bodyAt(player.promille);
        this.room = MOUTHFUL * body.stamina ** 0.75 * (player.handicap ?? 1);
        this.raise = RAISE / body.technique ** 0.6;
        this.shakes = body.technique ** -0.55;
        this.wanders = WANDERS[Math.min(number, WANDERS.length - 1)] * this.shakes;
        this.phases = [random() * 7, random() * 7];
        this.does = DOES.STAB;
        this.age = 0;           // s in that
        this.hole = null;       // how good it is, 0..1
        this.left = 1;          // of the can
        this.mouth = 0;         // of what fits in
        this.up = 0;            // 0 behind the back, 1 at the mouth
        this.gulping = null;    // 'quick' or 'slow' while it goes down
        this.cough = 0;         // s left of each of these
        this.scolded = 0;
        this.shower = 0;
        this.clock = 0;         // s since the horn
        this.time = null;       // ...at which it was flat
        this.faults = { early: 0, coughs: 0, caught: 0 };
        this.held = false;      // it runs, or will as soon as the can is up
        this.was = true;        // a button that is still down from before does not count
    }

    /** Where the bubble is, -1 to 1; the key is at 0. */
    get bubble() {
        const t = this.age * this.wanders;
        const [a, b] = this.phases;
        return Math.sin(t + a) * 0.62 + Math.sin(t * 1.73 + b) * 0.38;
    }

    /** The can is where everybody can see it. */
    get visible() { return this.up > 0; }

    get busy() { return this.cough > 0 || this.scolded > 0 || this.shower > 0; }

    get mistakes() { return this.faults.early + this.faults.coughs + this.faults.caught; }

    enter(does) {
        this.does = does;
        this.age = 0;
    }

    /** The tractor has hooted: from now on it counts. */
    open() {
        if (this.does === DOES.WAIT) this.enter(DOES.DRINK);
        this.clock = 0;
    }

    /**
     * One frame.
     * @param {boolean} pressed
     * @returns {string[]} what has happened: 'stab', 'early', 'lift', 'hide', 'gulp', 'sip', 'cough', 'empty', 'crush'
     */
    update(dt, pressed) {
        const fresh = pressed && !this.was;
        this.was = pressed;
        this.age += dt;
        const news = [];
        if (this.does === DOES.STAB) {
            if (fresh || this.age >= PATIENCE) this.stab(!fresh, news);
        } else if (this.does === DOES.WAIT) {
            if (fresh && !this.shower) this.tooEarly(news);
        } else if (this.does !== DOES.DONE) {
            this.clock += dt;
            this.drink(dt, pressed, fresh, news);
        }
        return news;
    }

    stab(jogged, news) {
        const off = Math.abs(this.bubble);
        const good = clamp(1 - (off - SPOT) / (AIM - SPOT));
        this.hole = jogged ? Math.min(0.25, good) : good;
        this.enter(DOES.WAIT);
        news.push('stab');
    }

    tooEarly(news) {
        this.faults.early++;
        this.shower = SHOWER; // it does not run before the horn
        news.push('early');
    }

    drink(dt, pressed, fresh, news) {
        const spent = ['cough', 'scolded', 'shower'].filter((what) => this[what] > 0);
        spent.forEach((what) => { this[what] = Math.max(0, this[what] - dt); });
        if (spent.length) {
            this.up = 0;
            this.swallow(dt);
            this.held = false;
            return;
        }
        if (this.does === DOES.EMPTY) {
            this.up = 0;
            this.swallow(dt);
            if (fresh) this.crush(news);
            return;
        }
        // whoever has been stopped has to press again
        if (fresh) this.held = true;
        if (!pressed) this.held = false;
        if (this.held) this.pour(dt, news);
        else {
            if (this.up > 0) {
                this.up = 0;
                if (this.mouth > 0) news.push('hide');
                this.gulping = this.mouth >= FULL ? 'quick' : 'slow';
                if (this.mouth > 0.15) news.push(this.gulping === 'quick' ? 'gulp' : 'sip');
            }
            this.swallow(dt);
        }
    }

    pour(dt, news) {
        if (this.up === 0) news.push('lift');
        this.up = Math.min(1, this.up + dt / this.raise);
        if (this.up < 1) return;
        this.gulping = null;
        const runs = Math.min(this.left, FLOW * (1 - DRIPS * (1 - this.hole)) * dt);
        this.left -= runs;
        this.mouth = Math.max(0, this.mouth + (runs - SEEPS * dt) / this.room);
        if (this.left <= 1e-9) {
            this.left = 0;
            this.gulping = 'quick';
            this.enter(DOES.EMPTY);
            news.push('empty');
        } else if (this.mouth >= 1) {
            this.faults.coughs++;
            this.cough = COUGH;
            this.mouth = 0;
            this.up = 0;
            news.push('cough');
        }
    }

    swallow(dt) {
        if (this.mouth <= 0) return;
        const pace = this.gulping === 'quick' ? GULP : SIPS;
        this.mouth = Math.max(0, this.mouth - (pace * dt) / this.room);
        if (this.mouth === 0) this.gulping = null;
    }

    /** Seen: the can goes behind the back, what is in the mouth goes down for sheer fright. */
    catch() {
        this.faults.caught++;
        if (this.does === DOES.DONE) { // flattened under his eyes: that was loud
            this.time += SCOLDED;
            return;
        }
        this.scolded = SCOLDED;
        this.gulping = 'quick';
        this.up = 0;
        this.held = false;
    }

    crush(news) {
        this.time = this.clock;
        this.mouth = 0;
        this.enter(DOES.DONE);
        news.push('crush');
    }
}
