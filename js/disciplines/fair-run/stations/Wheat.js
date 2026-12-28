// Station 1, the wheat beer stand. There is a queue, and whoever stands in it will miss the finish: one squeezes past
// whenever the one in front does not look. Then the glass: beer comes when it is tipped far enough, and foam gets
// into the nose when it is tipped too far. The emptier the glass, the further it has to be tipped. Just below the foam it
// runs fastest: whoever dares to stay there, and never puts it down, gets a gingerbread heart.
import { TRICKS } from '../tricks.js';

export const QUEUE = 3;         // people
const AWAY = [0.55, 1.25];      // s that somebody looks at the tap...
const WARNS = 0.28;             // ...turns his head...
const LOOKS = [0.75, 1.15];     // ...and looks round
const PASSES = 0.34;            // s to get past one
const ELBOW = 1;                // s that an elbow costs, and one place
const MOVES = 4.5;              // s: the queue does move, it is only slow
const GONE = 16;                // s: then somebody else has drunk it

const TIPS = 0.95;              // of the way from upright to upside down, a second
const RIGHTS = 1.15;
const FIRST = 0.24, LAST = 0.8; // how far it has to be tipped for the first and for the last sip
export const ROOM = 0.21;       // further than that, and it goes into the nose
const FLOW = 0.36;              // of the glass a second...
const GUSHES = 0.64;            // ...and in the golden part
/** Of the room there is: from here on it is golden. */
export const GOLD = 0.56;
const DARES = 0.55;             // of the beer that has to go down there, for the heart
const SNEEZE = 1.05;            // s
const AAH = 0.45;               // s: the glass comes down again

const between = ([from, to], random) => from + random() * (to - from);

export default class Wheat {
    /** `perk`: 'regular' if somebody has kept the place. */
    constructor({ random = Math.random, perk = null } = {}) {
        this.random = random;
        this.held = perk === 'regular';
        this.phase = 'QUEUE';
        this.age = 0;           // s in that phase
        this.passed = 0;        // of the people in front
        this.guest = { does: 'away', left: between(AWAY, random) }; // the next one
        this.passing = 0;       // s left of squeezing past
        this.stunned = 0;       // s left of an elbow or a sneeze
        this.tilt = 0;          // 0 upright, 1 upside down
        this.left = 1;          // of the beer
        this.idle = 0;          // s since somebody was got past
        this.slips = 0;
        this.gushed = 0;        // of the beer, down the golden way
        this.stops = 0;         // how often it has stopped running
        this.ran = false;
        this.golden = false;    // down in one
        this.ends = null;       // s left of the last moment
        this.over = false;
    }

    /** How far the glass has to be tipped just now. */
    get need() { return FIRST + (LAST - FIRST) * (1 - this.left); }
    get flows() { return this.phase === 'GLASS' && !this.stunned && this.ends === null && this.tilt > this.need; }

    /** Whether it runs as fast as it can. */
    get gushes() { return this.flows && this.tilt - this.need > ROOM * GOLD; }

    /** Whether there is still a heart to be won. */
    get hopes() { return !this.stops && this.gushed + this.left > DARES; }

    /** @returns {string[]} 'turns', 'moves', 'pushed', 'elbow', 'served', 'sneeze', 'empty', 'gone' */
    update(dt, { a, freshA }) {
        const news = [];
        this.age += dt;
        if (this.ends !== null) {
            this.ends -= dt;
            this.tilt = Math.max(0, this.tilt - RIGHTS * 1.6 * dt);
            this.over = this.ends <= 0;
            return news;
        }
        if (this.stunned > 0) this.stunned = Math.max(0, this.stunned - dt);
        if (this.phase === 'QUEUE') this.queue(dt, freshA, news);
        else this.drink(dt, a, news);
        return news;
    }

    queue(dt, tries, news) {
        const { guest, random } = this;
        if (this.held && !this.passing) { // nobody says a word: he is a judge
            guest.does = 'away';
            this.passing = TRICKS.regular.slot;
        }
        if (this.passing > 0) {
            this.passing = Math.max(0, this.passing - dt);
            if (this.passing > 0) return;
            this.passed++;
            this.idle = 0;
            news.push('pushed');
            Object.assign(guest, { does: 'away', left: between(AWAY, random) });
            if (this.passed < QUEUE) return;
            this.phase = 'GLASS';
            this.age = 0;
            news.push('served');
            return;
        }
        this.idle += dt;
        if (this.idle > MOVES) {
            this.idle = 0;
            this.passing = PASSES;
            news.push('moves');
            return;
        }
        guest.left -= dt;
        if (guest.left <= 0) {
            const [does, left] = { away: ['turns', WARNS], turns: ['looks', between(LOOKS, random)], looks: ['away', between(AWAY, random)] }[guest.does];
            Object.assign(guest, { does, left });
            if (does === 'turns') news.push('turns');
        }
        if (!tries || this.stunned) return;
        if (guest.does !== 'looks') {
            this.passing = PASSES;
            return;
        }
        this.stunned = ELBOW;
        this.slips++;
        this.passed = Math.max(0, this.passed - 1);
        news.push('elbow');
    }

    drink(dt, holds, news) {
        const tips = holds && !this.stunned;
        this.tilt = Math.max(0, Math.min(1.05, this.tilt + (tips ? TIPS : -RIGHTS) * dt));
        if (this.age > GONE) {
            this.slips++;
            this.ends = AAH;
            news.push('gone');
            return;
        }
        if (this.ran && !this.flows) this.stops++;
        this.ran = this.flows;
        if (this.stunned) return;
        const over = this.tilt - this.need;
        if (over > ROOM) {
            this.stunned = SNEEZE;
            this.slips++;
            news.push('sneeze');
            return;
        }
        if (over <= 0) return;
        const sip = Math.min(this.left, (this.gushes ? GUSHES : FLOW * Math.min(1, 0.35 + over / 0.1)) * dt);
        if (this.gushes) this.gushed += sip;
        this.left -= sip;
        if (this.left > 0) return;
        this.golden = !this.stops && this.gushed > DARES;
        this.ends = AAH;
        news.push('empty');
    }
}
