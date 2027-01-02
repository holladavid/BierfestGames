// Station 1 has something that everybody wants, so there is a queue. Whoever stands in it will miss the finish: one squeezes
// past whenever the one in front does not look. What is sold behind it is a matter of Wheat.js, or on the children's day of Candy.js.
import { TRICKS } from '../tricks.js';

export const QUEUE = 3;         // people
const AWAY = [0.55, 1.25];      // s that somebody looks at the tap...
const WARNS = 0.28;             // ...turns his head...
const LOOKS = [0.75, 1.15];     // ...and looks round
const PASSES = 0.34;            // s to get past one
const ELBOW = 1;                // s that an elbow costs, and one place
const MOVES = 4.5;              // s: the queue does move, it is only slow

const between = ([from, to], random) => from + random() * (to - from);

export default class Queue {
    /** `perk`: 'regular' if somebody has kept the place. `serves`: the phase that begins at the counter. */
    constructor({ random = Math.random, perk = null } = {}, serves = 'SERVED') {
        this.random = random;
        this.serves = serves;
        this.held = perk === 'regular';
        this.phase = 'QUEUE';
        this.age = 0;           // s in that phase
        this.passed = 0;        // of the people in front
        this.guest = { does: 'away', left: between(AWAY, random) }; // the next one
        this.passing = 0;       // s left of squeezing past
        this.stunned = 0;       // s left of an elbow, or of whatever goes wrong at the counter
        this.idle = 0;          // s since somebody was got past
        this.slips = 0;
        this.golden = false;
        this.ends = null;       // s left of the last moment
        this.over = false;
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
            this.phase = this.serves;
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
}
