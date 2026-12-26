import { bodyAt } from '../../shared/promille.js';

/**
 * One round of finger pulling, without a picture or a sound: two of them, a strap, and one button
 * each. Whoever holds it pulls, and that costs breath; whoever lets go breathes, and is weak
 * meanwhile. To pull at the very moment the other one lets go is a jerk, and jerks win rounds. The
 * first one is there for whoever has the better ears: both start with their hands still.
 */
const PACE = 0.68;          // of the way to the edge, a second, for one unit of force
const DRAIN = 0.34;         // breath a second while pulling
const REFILL = 0.62;        // ...and while breathing
const BOUNCE = 0.14;        // breath that it costs to start pulling against somebody who pulls
const GASP = 0.7;           // s: whoever has run dry can do nothing at all
const SLACK = 0.32;         // s after letting go in which the finger is hardly in the strap
const OPEN = 0.64;          // s after letting go in which a jerk goes home
const JERK = { force: 1.5, seconds: 0.32, least: 0.45, more: 0.7, fades: 0.25, locked: 0.35 }; // the sooner it comes, the harder it is
const LOCKED = 0.62;        // of the strength holds while somebody breathes
const TIGHTER = { from: 5, by: 0.2 }; // s, and per second: later on everything goes faster
const IDLE = { after: 2.2, force: 0.9 }; // whoever does not pull at all is pulled
export const LIMIT = 20;    // s: then the referee has seen enough
const KILOS = 42;           // for one unit of force

/** What the drink does to a puller: more power, a longer breath, a worse jerk, and a finger that takes its time. */
const partsOf = (promille) => {
    const { strength, stamina, technique } = bodyAt(promille);
    return { power: 1 + (strength - 1) * 0.2, lungs: 1 + (stamina - 1) * 0.1, timing: 0.1 + technique * 0.9, slack: SLACK * (1 + (1 - technique) ** 2 * 2.4) };
};

class Puller {
    constructor({ promille = 0, handicap = 1 }) {
        Object.assign(this, partsOf(promille));
        this.power *= handicap;
        this.breath = 1;
        this.holding = false;
        this.since = 0;         // s since the last change between the two
        this.limp = false;      // has just let go: the finger is hardly in the strap
        this.gasp = 0;          // s until there is air again
        this.jerk = 0;          // extra force, for a short time after `since` was 0
        this.idle = 0;
    }

    get force() {
        const steady = (0.6 + 0.4 * this.breath) * this.power;
        if (this.holding) return steady + (this.since < JERK.seconds ? this.jerk : 0);
        return this.gasp > 0 || (this.limp && this.since < this.slack) ? 0.15 : LOCKED * steady;
    }

    /**
     * @param {boolean} pressed
     * @param {{holding: boolean, since: number, gasp: number}} other as things stood before this step
     * @returns {{act: string, kilos?: number, home?: boolean}|null} what has just happened
     */
    update(dt, pressed, other) {
        this.since += dt;
        this.gasp = Math.max(0, this.gasp - dt);
        const pulls = pressed && this.gasp <= 0;
        this.idle = pulls ? 0 : this.idle + dt;
        let done = null;
        if (pulls !== this.holding) {
            this.limp = !pulls;
            this.holding = pulls;
            this.since = 0;
            done = pulls ? this.start(other) : { act: 'breathe' };
        }
        if (this.holding) {
            this.breath = Math.max(0, this.breath - (DRAIN / this.lungs) * dt);
            if (this.breath <= 0) {
                this.holding = false;
                this.limp = true;
                this.since = 0;
                this.gasp = GASP;
                done = { act: 'gasp' };
            }
        } else if (this.gasp <= 0) {
            this.breath = Math.min(1, this.breath + REFILL * dt);
        }
        return done;
    }

    start(other) {
        this.jerk = 0;
        if (other.holding) {
            this.breath = Math.max(0, this.breath - BOUNCE);
            return { act: 'pull' };
        }
        const home = other.since < OPEN || other.gasp > 0;
        const reach = home ? JERK.least + JERK.more * Math.exp(-other.since / JERK.fades) : JERK.locked;
        this.jerk = JERK.force * this.breath * reach * this.timing;
        return { act: 'jerk', home, kilos: KILOS * this.force };
    }
}

export default class Bout {
    /** @param {{promille?: number, handicap?: number}[]} players the two of them, left and right; a handicap below 1 is a weaker one */
    constructor(players) {
        this.pullers = players.map((player) => new Puller(player));
        this.pull = 0;          // 1: the one on the left has won; -1: the other
        this.time = 0;
        this.winner = null;     // 0 or 1
        this.timedOut = false;
        this.kilos = [0, 0];    // the hardest that each has pulled: as a rule in a jerk
        this.ahead = [0, 0];    // how close each has come to winning, 0..1
    }

    /**
     * @param {boolean[]} pressed
     * @returns {(object|null)[]} what has just happened to each of the two (Puller.update())
     */
    update(dt, pressed) {
        if (this.winner !== null) return [null, null];
        this.time += dt;
        const before = this.pullers.map(({ holding, since, gasp }) => ({ holding, since, gasp }));
        const done = this.pullers.map((puller, i) => puller.update(dt, pressed[i], before[1 - i]));
        this.pullers.forEach(({ holding, force }, i) => { if (holding) this.kilos[i] = Math.max(this.kilos[i], KILOS * force); });

        const [left, right] = this.pullers;
        const idle = ({ idle: s }) => (s > IDLE.after ? IDLE.force : 0);
        const net = left.holding || right.holding ? left.force - right.force : 0;
        const tight = 1 + Math.max(0, this.time - TIGHTER.from) * TIGHTER.by;
        this.pull += PACE * (net * tight + idle(right) - idle(left)) * dt;
        this.pull = Math.max(-1, Math.min(1, this.pull));
        this.ahead = [Math.max(this.ahead[0], this.pull), Math.max(this.ahead[1], -this.pull)];

        if (Math.abs(this.pull) >= 1) {
            this.winner = this.pull > 0 ? 0 : 1;
        } else if (this.time >= LIMIT) {
            this.timedOut = true;
            const lead = this.pull || this.kilos[0] - this.kilos[1] || Math.random() - 0.5;
            this.winner = lead > 0 ? 0 : 1;
        }
        return done;
    }
}
