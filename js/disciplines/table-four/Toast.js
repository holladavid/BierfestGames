import { bodyAt } from '../../shared/promille.js';
import { CUSTOMS, patience } from './customs.js';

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

export const DOES = { LURK: 'LURK', CALL: 'CALL', WRONG: 'WRONG', CLINK: 'CLINK', DRINK: 'DRINK', LOOK: 'LOOK', DONE: 'DONE' };

export const EARLY = 1.2;       // s on the clock for whoever has answered before there was a question
export const LOST = 1.5;        // s until the neighbour has whispered the right word
export const PATIENCE = 5;      // s that a guest waits for an answer
export const FUMBLE = 0.3;      // s for a B that nobody has asked for, at most one in so long
const SORRY = 0.6;              // s in which nobody can make a fool of himself twice
const CLINKS = 0.3;             // s
const ONE_HAND = 0.25;          // so much of it runs if there should be two
const LIMIT = 18;               // s: then the hen has it

export default class Toast {
    /**
     * @param {object} plan what evening.js has thought of: { guest, side, mats, feints, callsAt }
     * @param {object} player `promille`: whoever has had some drinks faster, and notices later
     */
    constructor(plan, player = {}) {
        const { stamina, technique } = bodyAt(player.promille);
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
        this.result = null;     // of the last one: { what: 'custom' | 'missed', during, clock }
        this.faults = { early: 0, wrong: 0, slow: 0, custom: 0 };
        this.was = [true, true]; // buttons that are still down from before do not count
    }

    get done() { return this.does === DOES.DONE; }
    get mistakes() { return this.faults.early + this.faults.wrong + this.faults.slow + this.faults.custom; }
    /** 0..1: how close the next golden moment is. */
    get near() {
        const [next] = this.coming;
        return this.moment || !next ? Number(Boolean(this.moment)) : Math.max(0, Math.min(1, (this.from - this.left) / (this.from - next.at)));
    }
    /** It runs. */
    get drinks() { return this.does === DOES.DRINK && this.hands > 0; }

    enter(does) {
        this.does = does;
        this.age = 0;
    }

    /**
     * One frame.
     * @param {boolean[]} pressed A and B
     * @returns {string[]} what has happened: 'feint', 'early', 'call', 'right', 'wrong', 'slow', 'clink', 'beat', 'gold',
     *          'custom', 'missed', 'fumble', 'lifts', 'rests', 'look', 'empty'
     */
    update(dt, pressed) {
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
        if (fresh.some(Boolean) && !this.sorry) {
            this.faults.early++;
            this.clock += EARLY;
            this.sorry = SORRY;
            news.push('early');
        }
        if (this.quiet < callsAt) return;
        this.feint = null;
        this.enter(DOES.CALL);
        news.push('call');
    }

    choose([a, b], news) {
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
        if (this.answer === this.plan.side) {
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
        this.enter(DOES.CLINK);
    }

    /** Glass on glass. Lan counts: whoever comes on the fourth beat, and not before, has understood something. */
    meet(dt, pressed, fresh, news) {
        const { counts, early, lasts, thumb, word, costs } = this.custom;
        if (!counts) {
            if (this.age >= CLINKS) this.enter(DOES.DRINK);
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
        if (open && !this.moment) this.enter(DOES.DRINK);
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
        news.push(what);
    }

    /** Whoever has answered with A and leaves the thumb where it is drinks at once. */
    drink(dt, pressed, fresh, news) {
        const { hands: needs = 1, after } = this.custom;
        const hands = needs === 2 ? pressed.filter(Boolean).length : pressed[0] ? 1 : 0;
        if ((hands > 0) !== (this.hands > 0)) news.push(hands ? 'lifts' : 'rests');
        this.hands = hands;
        const open = this.moment;
        this.watch(dt, pressed, fresh, news);
        if (hands) this.left -= (dt / this.takes) * (hands < needs ? ONE_HAND : 1);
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
