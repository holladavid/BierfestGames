import { bodyAt } from '../../shared/promille.js';
import { TRICKS } from './tricks.js';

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
export const FULL = 0.72;       // of a mouthful: from here on it goes down in one, and that is worth a stroke of chalk...
export const BRIM = 0.9;        // ...and from here on two
export const STROKES = 5;       // more than that nobody can count
const THROAT = 0.04;            // of the flow for each of them: a gullet that has got the hang of it
export const LAST = 0.1;        // of the can: the last sip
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
        this.strokes = 0;       // of chalk: gulps in one go, as long as nothing goes wrong
        this.sighs = false;     // "aaah!", as soon as it is down
        this.cough = 0;         // s left of each of these
        this.scolded = 0;
        this.shower = 0;
        this.clock = 0;         // s since the horn
        this.time = null;       // ...at which it was flat
        this.faults = { early: 0, coughs: 0, caught: 0 };
        // what the tricks do to somebody (tricks.js); Round.js says when
        this.covered = false;   // he cannot see it, whatever they do...
        this.cow = false;       // ...because of her
        this.guarded = false;   // Dieter takes the can when he looks...
        this.lent = false;      // ...and has it just now
        this.asleep = false;
        this.sings = 0;         // s left of each of these
        this.drains = 0;
        this.rises = 0;
        this.hic = 0;
        this.kiss = 0;
        this.lands = 0;
        this.patted = 0;
        this.hiccups = [];      // s until the next ones
        this.lucky = false;     // the next mishap is somebody else's business
        this.potted = false;    // it is a flower pot
        this.iron = false;      // no tap is needed for the last thing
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
    get visible() { return this.up > 0 && !this.covered; }

    /** It is at the mouth, whoever can see that. */
    get drinks() { return this.up > 0; }

    /** One can go on, whoever looks: the thumb should know. */
    get safe() { return this.covered || this.guarded; }

    get busy() { return this.cough > 0 || this.scolded > 0 || this.shower > 0; }

    /** "Now": the cheeks are as full as they should be. */
    get golden() { return this.up >= 1 && !this.asleep && !this.drains && !this.rises && this.mouth >= FULL; }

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
     * @returns {string[]} what has happened: 'stab', 'early', 'lift', 'hide', 'gulp', 'brim', 'sip', 'aah', 'cough', 'empty', 'crush'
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
        if (this.lucky) {
            this.lucky = false;
            news.push('umbrella');
            return;
        }
        this.faults.early++;
        this.shower = SHOWER; // it does not run before the horn
        news.push('early');
    }

    drink(dt, pressed, fresh, news) {
        if (this.asleep) return this.nap(dt, news);
        if (this.elsewhere(dt)) { // the can is; the thumb may stay where it is
            this.up = 0;
            if (fresh || (pressed && (this.potted || this.patted > 0))) this.held = true; // helped is helped: no other press is needed
            if (!pressed) this.held = false;
            this.swallow(dt);
            if (this.does === DOES.EMPTY && fresh && this.lent) this.crush(news);
            return;
        }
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
            if (fresh || (this.iron && this.age >= TRICKS.liver.bangs && !this.watched)) this.crush(news);
            return;
        }
        if (this.drains > 0 || this.rises > 0) return this.pull(dt, news);
        // whoever has been stopped has to press again
        if (fresh) this.held = true;
        if (!pressed) this.held = false;
        if (this.held) this.pour(dt, news);
        else {
            if (this.up > 0) {
                this.up = 0;
                if (this.mouth > 0) news.push('hide');
                this.gulping = this.mouth >= FULL ? 'quick' : 'slow';
                if (this.gulping === 'quick') this.score(news);
                else if (this.mouth > 0.15) news.push('sip');
            }
            this.swallow(dt, news);
        }
    }

    /** All of it at once: chalk it up. */
    score(news) {
        const brim = this.mouth >= BRIM;
        this.strokes = Math.min(STROKES, this.strokes + (brim ? 2 : 1));
        this.sighs = true;
        news.push(brim ? 'brim' : 'gulp');
    }

    pour(dt, news) {
        if (this.up === 0) news.push('lift');
        this.up = Math.min(1, this.up + dt / this.raise);
        if (this.up < 1) return;
        this.gulping = null;
        const runs = Math.min(this.left, FLOW * (1 - DRIPS * (1 - this.hole)) * (1 + THROAT * this.strokes) * dt);
        this.left -= runs;
        this.mouth = Math.max(0, this.mouth + (runs - SEEPS * dt) / this.room);
        if (this.left <= 1e-9) {
            this.runDry(news);
        } else if (this.mouth >= 1 && this.lucky) { // somebody pats them on the back
            this.lucky = false;
            this.mouth = 0;
            this.stop();
            this.patted = TRICKS.lucky.pats;
            news.push('pats');
        } else if (this.mouth >= 1) {
            this.faults.coughs++;
            this.cough = COUGH;
            this.strokes = 0;
            this.mouth = 0;
            this.up = 0;
            news.push('cough');
        }
    }

    runDry(news) {
        this.left = 0;
        this.gulping = 'quick';
        this.drains = this.rises = 0;
        this.enter(DOES.EMPTY);
        news.push('empty');
    }

    /** The can is down, and it takes another press. */
    stop() {
        this.up = 0;
        this.held = false;
    }

    // --- The tricks -------------------------------------------------------------------------------

    /** Is the can in other hands, or the mouth busy with something else? */
    elsewhere(dt) {
        for (const what of ['sings', 'hic', 'kiss', 'lands', 'patted']) this[what] = Math.max(0, this[what] - dt);
        if (this.does === DOES.DRINK && this.hiccups.length) {
            this.hiccups = this.hiccups.map((s) => s - dt);
            if (this.hiccups[0] <= 0) {
                this.hiccups.shift();
                this.hic = TRICKS.turbo.hic;
            }
        }
        return this.lent || this.potted || this.sings > 0 || this.hic > 0 || this.kiss > 0 || this.lands > 0 || this.patted > 0;
    }

    /** One long pull, or a rocket: it goes down without touching the cheeks. */
    pull(dt, news) {
        const [what, { takes, lasts }] = this.drains > 0 ? ['drains', TRICKS.turbo] : ['rises', TRICKS.fart];
        this.up = 1;
        this[what] = Math.max(0, this[what] - dt);
        if (what === 'rises' && !this.rises) this.lands = TRICKS.fart.lands;
        this.left -= (takes / lasts) * dt;
        if (this.left <= 1e-9) this.runDry(news);
    }

    drain() {
        this.drains = TRICKS.turbo.lasts;
        this.hiccups = [...TRICKS.turbo.hiccups];
    }

    takeOff() { this.rises = TRICKS.fart.lasts; }

    /** Drinks on, and no thumb is needed for it. */
    nap(dt, news) {
        this.up = 1;
        this.mouth = 0;
        this.left -= TRICKS.sleeper.flow * dt;
        if (this.left > 1e-9) return;
        this.runDry(news); // nothing wakes one up like nothing
        this.asleep = false;
        this.up = 0;
    }

    wake() {
        this.asleep = false;
        this.stop();
        this.cough = TRICKS.sleeper.wakes;
    }

    sing() {
        this.up = 0;
        this.sings = TRICKS.yodel.sings;
    }

    /** She has been standing there for quite a while. */
    kissed() {
        this.up = 0;
        this.kiss = TRICKS.charmer.kiss;
    }

    /** Dieter has it. He is a judge, he may. */
    lend(it) {
        if (it && !this.lent && this.left > TRICKS.regular.sip * 2) this.left -= TRICKS.regular.sip;
        this.lent = it;
    }

    swallow(dt, news = null) {
        if (this.mouth <= 0) return;
        const pace = this.gulping === 'quick' ? GULP : SIPS;
        this.mouth = Math.max(0, this.mouth - (pace * dt) / this.room);
        if (this.mouth > 0) return;
        this.gulping = null;
        if (this.sighs) news?.push('aah');
        this.sighs = false;
    }

    /** Seen: the can goes behind the back, what is in the mouth goes down for sheer fright. */
    catch() {
        this.faults.caught++;
        this.strokes = 0;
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
