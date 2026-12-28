import { bodyAt } from '../../shared/promille.js';
import { CUSTOMS, patience } from './customs.js';
import { TRICKS } from './tricks.js';

// One toast for one of them, from the moment the band stops to the empty glass. No pictures and no sound in here: a bot
// can drink it as well.
//
//   LURK    nobody has meant you yet: hands off
//   CALL    gold: which of the two mats?
//   WRONG   that was another language; the neighbour helps
//   CLINK   glass against glass; with Lan it is counted first
//   DRINK   A down: it runs, and what belongs to it is in customs.js
//   LOOK    empty, but it is not over before somebody has looked up
//   DONE    the glass is on the table
//
// The tricks (tricks.js) are in here as well: each is a rule that does not count for once.

export const DOES = { LURK: 'LURK', CALL: 'CALL', WRONG: 'WRONG', CLINK: 'CLINK', DRINK: 'DRINK', LOOK: 'LOOK', DONE: 'DONE' };

export const EARLY = 1.2;       // s on the clock for whoever has answered before there was a question
export const LOST = 1.5;        // s until the neighbour has whispered the right word
export const PATIENCE = 5;      // s that a guest waits for an answer
export const FUMBLE = 0.3;      // s for a B that nobody has asked for, at most one in so long
const SORRY = 0.6;              // s in which nobody can make a fool of himself twice
const CLINKS = 0.3;             // s
const ONE_HAND = 0.25;          // so much of it runs if there should be two
const LIMIT = 18;               // s: then the hen has it
const FINE = 1 / 120;           // s: a slow phone draws fewer pictures, but its clock goes just as well

export default class Toast {
    /**
     * @param {object} plan what evening.js has thought of: { guest, side, mats, feints, callsAt }
     * @param {object} player `promille`: whoever has had some drinks faster, and notices later; `trick`: the one that may come with this toast;
     *          `last`: it is the last toast; `hiccups`: from the ice in the toast before
     */
    constructor(plan, { promille, trick = null, last = false, hiccups = false } = {}) {
        const { stamina, technique } = bodyAt(promille);
        this.plan = plan;
        this.takes = plan.guest.takes / stamina;
        this.custom = CUSTOMS[plan.guest.vessel];
        this.eye = patience(technique);
        this.does = DOES.LURK;
        this.age = 0;           // s in that
        this.quiet = 0;         // s since the band has stopped
        this.clock = 0;         // s since the call, and what has been owed before
        this.reacted = null;    // s from the call to the answer
        this.answer = null;     // 0 or 1
        this.left = 1;          // of what is in the glass
        this.hands = 0;         // how many thumbs hold it
        this.sorry = 0;
        this.feint = null;      // the one that is going on
        this.beat = -1;         // of the count, 0 to 3
        this.coming = [...this.custom.moments];
        this.from = 1;          // how much was left when the last one was over
        this.moment = null;     // the golden one that is going on: { ...of customs.js, age }
        this.kept = 0;          // customs that have been observed
        this.result = null;     // of the last one: { what: 'custom' | 'missed' | 'saved', during, clock }
        this.faults = { early: 0, wrong: 0, slow: 0, custom: 0 };
        this.was = [true, true]; // buttons that are still down from before do not count
        this.trick = trick;     // still to come, or null
        this.last = last;
        this.used = null;       // { id, how, clock } once it has come
        this.asleep = false;
        this.anything = false;  // whatever is said is right
        this.hops = hiccups ? TRICKS.turbo.hops : 0; // s until both mats have landed, each in the other's place
        this.flows = null;      // it runs by itself, thumb or no thumb: { pace, until }
        this.clinks = CLINKS;
    }

    get done() { return this.does === DOES.DONE; }
    get mistakes() { return this.faults.early + this.faults.wrong + this.faults.slow + this.faults.custom; }
    /** 0..1: how close the next golden moment is. */
    get near() {
        const [next] = this.coming;
        return this.moment || !next ? Number(Boolean(this.moment)) : Math.max(0, Math.min(1, (this.from - this.left) / (this.from - next.at)));
    }
    /** It runs. */
    get drinks() { return this.does === DOES.DRINK && (this.hands > 0 || Boolean(this.flows)); }
    /** The mats are in the air. */
    get hopping() { return this.does === DOES.CALL && this.age < this.hops; }

    enter(does) {
        this.does = does;
        this.age = 0;
    }

    /**
     * One frame.
     * @param {boolean[]} pressed A and B
     * @returns {string[]} what has happened: 'feint', 'early', 'call', 'right', 'wrong', 'slow', 'clink', 'beat', 'gold',
     *          'custom', 'missed', 'fumble', 'lifts', 'rests', 'look', 'empty', 'trick' (see `used`), 'hic'
     */
    update(dt, pressed) {
        const steps = Math.max(1, Math.ceil(dt / FINE - 1e-6));
        const news = [];
        for (let i = 0; i < steps; i++) news.push(...this.step(dt / steps, pressed));
        return news;
    }

    step(dt, pressed) {
        const fresh = pressed.map((down, i) => down && !this.was[i]);
        this.was = [...pressed];
        this.age += dt;
        this.sorry = Math.max(0, this.sorry - dt);
        const news = [];
        if (this.does === DOES.LURK) this.lurk(dt, fresh, news);
        else if (!this.done) {
            this.clock += dt;
            if (this.does === DOES.CALL) this.choose(fresh, news);
            else if (this.does === DOES.WRONG) { if (this.age >= LOST) this.clink(news); }
            else if (this.does === DOES.CLINK) this.meet(dt, pressed, fresh, news);
            else if (this.does === DOES.DRINK) this.drink(dt, pressed, fresh, news);
            else this.look(dt, pressed, fresh, news);
        }
        return news;
    }

    lurk(dt, fresh, news) {
        const { feints, callsAt } = this.plan;
        this.quiet += dt;
        const now = feints.find(({ at, until }) => this.quiet >= at && this.quiet < until) ?? null;
        if (now && now !== this.feint) news.push('feint');
        this.feint = now;
        if (this.trick === 'sleeper' && this.quiet >= TRICKS.sleeper.nods) {
            this.asleep = true;
            this.use('nods', news);
        }
        if (fresh.some(Boolean) && !this.sorry && !this.asleep) {
            this.sorry = SORRY;
            if (this.trick === 'lucky') this.use('early', news);
            else {
                this.faults.early++;
                this.clock += EARLY;
                news.push('early');
            }
        }
        if (this.quiet < callsAt) return;
        this.feint = null;
        this.enter(DOES.CALL);
        news.push('call');
        if (this.hops) {
            this.plan.mats.reverse();
            this.plan.side = 1 - this.plan.side;
            news.push('hic');
        }
        if (this.trick !== 'yodel') return;
        this.anything = true;
        this.takes *= TRICKS.yodel.opens;
        this.use('call', news);
    }

    /** Somebody's big moment. */
    use(how, news) {
        this.used = { id: this.trick, how, clock: this.clock };
        if (this.trick === 'lucky') this.clock += TRICKS.lucky.sips;
        this.trick = null;
        news.push('trick');
    }

    choose([a, b], news) {
        if (this.asleep) {
            if (this.age < TRICKS.sleeper.murmurs) return;
            this.reacted = this.age;
            this.answer = this.plan.side;
            news.push('right');
            this.clink(news);
            return;
        }
        if (this.hopping) return;
        if (!a && !b) {
            if (this.age < PATIENCE) return;
            this.faults.slow++;
            news.push('slow');
            this.clink(news);
            return;
        }
        this.reacted = this.age;
        this.answer = a ? 0 : 1;
        if (a && b) this.answer = 1 - this.plan.side; // both at once is no language at all
        if (this.anything || this.answer === this.plan.side) {
            news.push('right');
            this.clink(news);
            return;
        }
        if (this.trick === 'lucky') {
            this.answer = this.plan.side;
            this.use('word', news);
            news.push('right');
            this.clink(news);
            return;
        }
        this.faults.wrong++;
        news.push('wrong');
        this.enter(DOES.WRONG);
    }

    clink(news) {
        news.push('clink');
        this.sorry = 0;
        this.clinks = CLINKS + (this.asleep ? TRICKS.sleeper.wakes : 0);
        this.asleep = false;
        this.enter(DOES.CLINK);
        if (this.trick !== 'liver' || this.custom.counts) return;
        this.clinks = TRICKS.liver.clinks;
        this.use('clang', news);
    }

    /** At the lips. */
    lift(news) {
        this.enter(DOES.DRINK);
        const { trick, plan: { guest: { vessel } } } = this;
        if (trick === 'charmer') { // nobody has seen anything, and one hand will do
            this.custom = { ...this.custom, moments: [], after: null, hands: 1 };
            this.coming = [];
            this.use('kiss', news);
        } else if ((trick === 'regular' || trick === 'turbo') && TRICKS[trick].vessel === vessel) {
            const { takes, leaves = 0 } = TRICKS[trick];
            this.flows = { pace: (1 - leaves) / takes, until: leaves };
            this.coming = this.coming.filter(({ at }) => at < leaves - 0.1);
            this.use(trick === 'regular' ? 'straw' : 'gulp', news);
        }
    }

    /** Glass on glass. Lan counts: whoever comes on the fourth beat, and not before, has understood something. */
    meet(dt, pressed, fresh, news) {
        const { counts, early, lasts, thumb, word, costs } = this.custom;
        if (!counts) {
            if (this.age >= this.clinks) this.lift(news);
            return;
        }
        while (this.age >= (counts[this.beat + 1] ?? Infinity)) {
            this.beat++;
            news.push('beat');
        }
        const from = counts.at(-1) - early;
        if (!this.moment && this.age >= from) this.open({ thumb, word, costs, lasts: early + lasts }, news, this.age - from);
        const open = this.moment;
        this.watch(open ? dt : 0, pressed, fresh, news);
        if (!open || this.moment) return;
        if (this.trick === 'liver' && this.result.what === 'custom') this.use('clang', news);
        this.lift(news);
    }

    /** A barrel turns gold. */
    open(moment, news, age = 0) {
        this.moment = { ...moment, lasts: moment.lasts * this.eye, age };
        news.push('gold');
    }

    /** Has the right thumb moved? `up` moments want it off, all others want it down, and freshly. */
    watch(dt, pressed, fresh, news) {
        const { moment } = this;
        const asked = moment && !moment.up && fresh[moment.thumb];
        if (fresh[1] && !asked && this.custom.hands !== 2 && !this.sorry) {
            this.clock += FUMBLE;
            this.sorry = FUMBLE;
            news.push('fumble');
        }
        if (!moment) return;
        moment.age += dt;
        if (asked || (moment.up && !pressed[0] && (moment.thumb < 2 || !pressed[1]))) {
            this.kept++;
            this.close('custom', news);
        } else if (moment.age >= moment.lasts && (this.trick === 'lucky' || this.trick === 'fart')) {
            this.use('custom', news);
            this.close('saved', news);
        } else if (moment.age >= moment.lasts) {
            this.clock += moment.costs;
            this.faults.custom = 1; // however often: it was one toast
            this.close('missed', news);
        }
    }

    close(what, news) {
        this.moment = null;
        this.from = this.left;
        this.result = { what, during: this.does, clock: this.clock };
        if (what !== 'saved') news.push(what);
    }

    /** Whoever has answered with A and leaves the thumb where it is drinks at once. */
    drink(dt, pressed, fresh, news) {
        const { hands: needs = 1, after } = this.custom;
        const hands = needs === 2 ? pressed.filter(Boolean).length : pressed[0] ? 1 : 0;
        if ((hands > 0) !== (this.hands > 0)) news.push(hands ? 'lifts' : 'rests');
        this.hands = hands;
        const open = this.moment;
        this.watch(dt, pressed, fresh, news);
        if (this.trick === 'fart' && this.last && hands && this.age > TRICKS.fart.waits && !this.moment) { // now or never
            const { takes, push } = TRICKS.fart;
            const until = Math.max(this.left - push, (this.coming[0]?.at ?? 0) + 0.02); // up to the next custom, and that one has to be observed
            if (until < this.left) this.flows = { pace: push / takes + 1 / this.takes, until };
            this.use('push', news);
        }
        if (this.flows) this.left = Math.max(this.flows.until, this.left - dt * this.flows.pace);
        else if (hands) this.left -= (dt / this.takes) * (hands < needs ? ONE_HAND : 1);
        if (this.flows && this.left <= this.flows.until) this.flows = null;
        if (this.moment) this.left = Math.max(0.02, this.left); // nobody gets round it by being quick
        else if (this.left <= (this.coming[0]?.at ?? -1)) this.open(this.coming.shift(), news);
        const enough = needs === 2 && open && !this.moment; // the carpenter's drop
        if (this.left > 1e-9 && !enough && this.clock < LIMIT) return;
        this.left = 0;
        this.hands = 0;
        this.moment = null;
        if (!after || this.clock >= LIMIT) return this.finish(news);
        this.enter(DOES.LOOK);
        news.push('look');
        return this.open(after, news);
    }

    /** Empty, and on its way down. Now, or never. */
    look(dt, pressed, fresh, news) {
        this.watch(dt, pressed, fresh, news);
        if (!this.moment) this.finish(news);
    }

    finish(news) {
        this.enter(DOES.DONE);
        news.push('empty');
    }
}
