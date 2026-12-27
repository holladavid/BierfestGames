import { BURGL_LOOK } from '../../shared/athlete/looks.js';
import { DOES, FULL } from './Drinker.js';

/** Drinks with whoever has nobody to drink with. Hers is the tractor; what the two of them have been through is nobody's business. */
export const BURGL = { id: 'house_burgl', name: 'BURGL', look: BURGL_LOOK.id, sponsor: null, promille: 0, house: true, handicap: 0.92 };

/** How good she is; the tests have others (tests/can-bots.mjs). */
const HERS = {
    delay: 0.3,     // s until the eye has told the thumb
    off: 0.09,      // ...and how far off that is
    wants: 0.76,    // how full she wants her cheeks
    unsure: 0.15,   // ...and how sure she is of it
    dreams: 0.25,   // how often she does not look at the canvas at all
    fooled: 0.45    // how often somebody harmless is good enough to hide from
};

const EYES_OPEN = 0.5;  // s until anybody looks at the bubble
const NEAR = 0.12;      // so close to the key it has to come

/** Eyes, a thumb and a gullet: decide() says once a frame whether the button is down, as if it were a finger. */
export default class Head {
    constructor(random = Math.random, skill = HERS) {
        Object.assign(this, skill);
        this.random = random;
        this.round = null;
    }

    /** About normal, 0 and 1. */
    bell() {
        const { random } = this;
        return (random() + random() + random() + random() - 2) * 1.73;
    }

    late() { return Math.max(0.1, this.delay + this.bell() * this.off); }

    nextCan(round) {
        this.round = round;
        this.before = null;     // where the bubble was
        this.stabsAt = null;
        this.fallsFor = round.moosAt < Infinity && this.random() < this.fooled * 0.3 ? round.moosAt + this.late() : Infinity;
        this.reacts = this.late();
        this.goal = this.wants + this.bell() * this.unsure;
        this.crushes = this.late();
        this.visit = 0;
        this.drinks = false;
        this.back = 0;          // s until the can comes out again
    }

    /** `round` is a Round, `side` hers. */
    decide(dt, round, side) {
        if (round !== this.round) this.nextCan(round);
        const me = round.drinkers[side];
        if (me.does === DOES.STAB) return this.stab(dt, me);
        if (me.does === DOES.WAIT) return round.waited >= this.fallsFor && round.waited < this.fallsFor + 0.1;
        if (me.does === DOES.DONE || me.clock < this.reacts) return false;
        if (this.hides(dt, round.patrol, me) || me.busy) {
            this.back = this.late() * 0.6;
            this.drinks = false;
            return false;
        }
        if (this.back > 0) {
            this.back -= dt;
            return false;
        }
        if (me.does === DOES.EMPTY) {
            this.crushes -= dt;
            return this.crushes <= 0;
        }
        if (this.drinks && me.mouth >= this.goal) {
            this.drinks = false;
            this.goal = Math.max(0.3, this.wants + this.bell() * this.unsure);
        } else if (!this.drinks) this.drinks = me.mouth <= 0.02 || (me.gulping === 'slow' && me.mouth < FULL * 0.3);
        return this.drinks;
    }

    /** Waits for the bubble to come by. */
    stab(dt, me) {
        if (me.age < EYES_OPEN) return false;
        if (this.stabsAt === null) {
            const soon = this.before === null ? 1 : me.bubble + ((me.bubble - this.before) / dt) * this.delay;
            this.before = me.bubble;
            if (Math.abs(soon) < NEAR) this.stabsAt = me.age + this.late();
        }
        return this.stabsAt !== null && me.age >= this.stabsAt;
    }

    /** Is that him? */
    hides(dt, patrol, me) {
        if (patrol.visits !== this.visit) {
            this.visit = patrol.visits;
            this.minds = patrol.who === 'host' ? this.random() > this.dreams : this.random() < this.fooled;
            this.knows = this.random() > this.dreams; // that he likes to turn round once more
            this.notices = this.late();
            this.trusts = this.late(); // somebody helps: also that has to be noticed
        }
        if (!['opens', 'looks', 'turns', 'stands'].includes(patrol.does)) return false;
        this.notices -= dt;
        this.trusts -= dt;
        if (me.safe && this.trusts <= 0) return false;
        const gone = patrol.does === 'turns' && !this.knows && patrol.age > this.delay;
        return this.minds && this.notices <= 0 && !gone;
    }
}
