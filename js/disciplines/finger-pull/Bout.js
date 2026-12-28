import { bodyAt } from '../../shared/promille.js';
import { APART, TRICKS } from './tricks.js';

/**
 * One round of finger pulling, without a picture or a sound: two of them, a strap, and one button
 * each. Whoever holds it pulls, and that costs breath; whoever lets go breathes, and is weak
 * meanwhile. To start pulling while the other one breathes is a jerk, and jerks win rounds: one for every
 * breath, and the sooner the harder. Whoever is pulling already lets go for a moment and pulls again. The
 * first one is there for whoever has the better ears: both start with their hands still.
 */
const PACE = 0.68;          // of the way to the edge, a second, for one unit of force
const DRAIN = 0.34;         // breath a second while pulling
const REFILL = 0.62;        // ...and while breathing
const BOUNCE = 0.14;        // breath that it costs to start pulling against somebody who pulls
const GASP = 0.7;           // s: whoever has run dry can do nothing at all
const SLACK = 0.32;         // s after letting go in which the finger is hardly in the strap
export const OPEN = 0.9;    // s after letting go in which a jerk goes home
const JERK = { force: 1.5, seconds: 0.32, least: 0.45, more: 0.7, fades: 0.32, locked: 0.35 }; // the sooner it comes, the harder it is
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
    constructor({ promille = 0, handicap = 1, steel = false }) {
        Object.assign(this, partsOf(promille));
        this.power *= handicap;
        this.breath = 1;
        this.holding = false;
        this.since = 0;         // s since the last change between the two
        this.limp = false;      // has just let go: the finger is hardly in the strap
        this.gasp = 0;          // s until there is air again
        this.jerk = 0;          // extra force, for a short time after `since` was 0
        this.idle = 0;
        this.breaths = 0;       // how often this one has let go
        this.taken = -1;        // which breath of the other one has been answered with a jerk
        this.gasps = steel ? GASP * TRICKS.liver.gasp : GASP;
        // what the tricks do to somebody, all in s from now
        this.asleep = 0;        // the finger stays locked, whatever is pressed
        this.startled = 0;      // cannot hold on
        this.choked = 0;        // no air worth breathing
        this.weak = 0;          // a hiccup goes through the arm
        this.hiccups = [];      // when the next ones come
    }

    get force() {
        const steady = (0.6 + 0.4 * this.breath) * this.power * (this.weak > 0 ? TRICKS.turbo.grip : 1);
        if (this.holding) return steady + (this.since < JERK.seconds ? this.jerk : 0);
        if (this.asleep > 0) return TRICKS.sleeper.locked * steady;
        return this.gasp > 0 || (this.limp && this.since < this.slack) ? 0.15 : LOCKED * steady;
    }

    /**
     * @param {boolean} pressed
     * @param {{holding: boolean, since: number, gasp: number, breaths: number}} other as things stood before this step
     * @returns {{act: string, kilos?: number, home?: boolean}|null} what has just happened
     */
    update(dt, pressed, other) {
        this.since += dt;
        const slept = this.asleep > 0;
        for (const what of ['gasp', 'asleep', 'startled', 'choked', 'weak']) this[what] = Math.max(0, this[what] - dt);
        const wakes = slept && this.asleep <= 0;
        const pulls = pressed && !wakes && this.gasp <= 0 && this.asleep <= 0 && this.startled <= 0;
        this.idle = pulls || slept ? 0 : this.idle + dt;
        let done = wakes ? { act: 'wake' } : null;
        this.hiccups = this.hiccups.map((at) => at - dt);
        if (this.hiccups[0] <= 0) {
            this.hiccups.shift();
            this.weak = TRICKS.turbo.weak;
            done = { act: 'hiccup' };
        }
        if (pulls !== this.holding) {
            this.limp = !pulls;
            if (!pulls) this.breaths++;
            this.holding = pulls;
            this.since = 0;
            done = pulls ? this.start(other) : { act: 'breathe' };
        }
        if (this.holding) {
            this.breath = Math.max(0, this.breath - (DRAIN / this.lungs) * dt);
            if (this.breath <= 0) {
                this.holding = false;
                this.limp = true;
                this.breaths++;
                this.since = 0;
                this.gasp = this.gasps;
                done = { act: 'gasp' };
            }
        } else if (this.gasp <= 0 && this.choked <= 0) {
            this.breath = Math.min(1, this.breath + REFILL * dt);
        }
        return done;
    }

    /** The hand is off the strap, whatever is pressed. */
    letGo(limp) {
        if (this.holding) this.breaths++;
        this.holding = false;
        this.limp = limp;
        this.since = 0;
    }

    start(other) {
        this.jerk = 0;
        if (other.holding) {
            this.breath = Math.max(0, this.breath - BOUNCE);
            return { act: 'pull' };
        }
        if (this.taken === other.breaths) return { act: 'pull', spent: true }; // hammering is no technique
        this.taken = other.breaths;
        const home = other.since < OPEN || other.gasp > 0;
        const reach = home ? JERK.least + JERK.more * Math.exp(-other.since / JERK.fades) : JERK.locked;
        this.jerk = JERK.force * this.breath * reach * this.timing;
        return { act: 'jerk', home, kilos: KILOS * this.force };
    }
}

/**
 * What `me` could do about `other` just now: 'now' (pull, and it is a jerk), 'again' (the same, but the button has to come up
 * first), or null. `left`: how much of the moment there still is, 1 to 0.
 */
export function chanceOf(me, other) {
    if (other.holding || other.asleep > 0 || (other.since >= OPEN && other.gasp <= 0)) return null;
    if (me.taken === other.breaths || me.gasp > 0 || me.asleep > 0 || me.startled > 0 || me.breath < 0.15) return null;
    return { how: me.holding ? 'again' : 'now', left: Math.max(1 - other.since / OPEN, Math.min(1, other.gasp / GASP), 0.05) };
}

export default class Bout {
    /**
     * @param {{promille?: number, handicap?: number, trick?: string|null, steel?: boolean}[]} players the
     *        two of them, left and right; a handicap below 1 is a weaker one, `trick` is the one they
     *        still have (tricks.js), `steel` is for an iron liver, which lasts all evening
     */
    constructor(players) {
        this.pullers = players.map((player) => new Puller(player));
        this.pull = 0;          // 1: the one on the left has won; -1: the other
        this.time = 0;
        this.winner = null;     // 0 or 1
        this.timedOut = false;
        this.kilos = [0, 0];    // the hardest that each has pulled: as a rule in a jerk
        this.ahead = [0, 0];    // how close each has come to winning, 0..1
        this.tricks = players.map(({ trick = null }) => trick);
        this.played = [];       // tricks that have just been played: { side, trick }, for whoever shows them
        this.still = 0;         // s in which an angel holds everything
        this.quiet = 0;         // s until the next trick may come
    }

    /** Which tricks have been played since the last call. */
    takeTricks() {
        const { played } = this;
        this.played = [];
        return played;
    }

    play(side) {
        this.played.push({ side, trick: this.tricks[side] });
        this.tricks[side] = null; // once in a duel
        this.quiet = APART;
    }

    /** Is this the moment? `done`: what the two of them have just done; a jerk may come to nothing here. */
    playTricks(done) {
        this.tricks.forEach((trick, i) => {
            if (!trick || this.quiet > 0) return;
            const [me, other] = [this.pullers[i], this.pullers[1 - i]];
            const t = TRICKS[trick];
            const what = done[1 - i];
            switch (trick) {
                case 'regular': if (this.time >= t.at) this.play(i); break;
                case 'liver': if (me.breath < t.below) this.play(i); break;
                case 'turbo':
                    if (!['breathe', 'gasp'].includes(done[i]?.act) || me.breath > t.below) break;
                    me.breath = done[i].act === 'gasp' ? t.late : 1;
                    me.hiccups = Array.from({ length: t.hiccups }, (_, k) => t.first + k * t.every);
                    this.play(i);
                    break;
                case 'charmer':
                    if (what?.act !== 'jerk' || !what.home || what.kilos < t.from) break;
                    other.jerk = 0;
                    done[1 - i] = { act: 'melt' };
                    this.play(i);
                    break;
                case 'fart':
                    if (this.time < t.after || other.holding || other.gasp > 0 || other.breath > t.below) break;
                    other.choked = t.cloud;
                    this.pull += (i ? -1 : 1) * t.push;
                    this.play(i);
                    break;
                case 'sleeper':
                    if (!me.holding || me.breath > t.below) break;
                    me.letGo(false);
                    me.asleep = t.nap;
                    this.play(i);
                    break;
                case 'yodel':
                    if (this.time < t.after || !me.holding || !other.holding || Math.min(me.since, other.since) < t.both) break;
                    other.letGo(true);
                    other.startled = t.startles;
                    other.choked = t.startles; // nobody breathes with fright
                    me.breath = Math.max(0.05, me.breath - t.costs);
                    this.play(i);
                    break;
                default: // the angel comes at the edge, in update()
            }
        });
        done.forEach((what, i) => { // good morning
            if (what?.act === 'wake') this.pull += (i ? 1 : -1) * TRICKS.sleeper.costs;
        });
    }

    /** Somebody is at the edge, and somebody has an angel. */
    saved(side) {
        if (this.tricks[side] !== 'lucky') return false;
        const { holds, costs } = TRICKS.lucky;
        this.pullers[side].breath = Math.max(0, this.pullers[side].breath - costs);
        this.still = holds;
        this.play(side);
        return true;
    }

    /**
     * @param {boolean[]} pressed
     * @returns {(object|null)[]} what has just happened to each of the two (Puller.update())
     */
    update(dt, pressed) {
        if (this.winner !== null) return [null, null];
        if (this.still > 0) {
            this.still = Math.max(0, this.still - dt);
            const { holds, back } = TRICKS.lucky;
            this.pull = Math.sign(this.pull) * (back + (1 - back) * Math.min(1, (this.still / holds) * 1.6)); // heave-ho!
            return [null, null];
        }
        this.time += dt;
        const before = this.pullers.map(({ holding, since, gasp, breaths }) => ({ holding, since, gasp, breaths }));
        const done = this.pullers.map((puller, i) => puller.update(dt, pressed[i], before[1 - i]));
        this.quiet = Math.max(0, this.quiet - dt);
        this.playTricks(done);
        this.pullers.forEach(({ holding, force }, i) => { if (holding) this.kilos[i] = Math.max(this.kilos[i], KILOS * force); });

        const [left, right] = this.pullers;
        const idle = ({ idle: s }) => (s > IDLE.after ? IDLE.force : 0);
        const net = left.holding || right.holding ? left.force - right.force : 0;
        const tight = 1 + Math.max(0, this.time - TIGHTER.from) * TIGHTER.by;
        this.pull += PACE * (net * tight + idle(right) - idle(left)) * dt;
        this.pull = Math.max(-1, Math.min(1, this.pull));
        this.ahead = [Math.max(this.ahead[0], this.pull), Math.max(this.ahead[1], -this.pull)];

        if (Math.abs(this.pull) >= 1 && !this.saved(this.pull > 0 ? 1 : 0)) {
            this.winner = this.pull > 0 ? 0 : 1;
        } else if (this.time >= LIMIT) {
            this.timedOut = true;
            const lead = this.pull || this.kilos[0] - this.kilos[1] || Math.random() - 0.5;
            this.winner = lead > 0 ? 0 : 1;
        }
        return done;
    }
}
