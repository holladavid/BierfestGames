// Station 1 on the children's day: candy floss. First the queue, and then one makes it oneself: sugar flies round in the drum,
// and whoever holds the stick there at the right moment catches it. A cloud in the golden moment counts twice. As soon as
// it is as big as one's own head it has to go, and for that there is only one way: bite, bite, bite. Whoever catches nothing
// but gold gets a gingerbread heart.
import Queue from './Queue.js';

const TURNS = [0.72, 1.05];     // rounds a second of the sugar: for the first tuft, and for the last one
/** Of a round, before or after the stick: near enough, and just right. Wider than anything for grown-ups. */
export const NEAR = 0.15, GOLDEN = 0.06;
export const FULL = 6;          // as big as a head; a golden tuft counts as two
const AHEAD = [0.55, 0.8];      // of a round to the next tuft
const AIR = 0.45;               // s that the stick is empty and everybody has seen it
export const BITES = 8;
const BEFORE = 0.35;            // s: it is lifted out of the drum first
const MMMH = 0.5;               // s: and then one licks one's fingers
const GONE = 18;                // s: then the wind takes it

export default class Candy extends Queue {
    constructor(context) {
        super(context, 'DRUM');
        this.cloud = 0;         // 0 to FULL
        this.at = -0.9;         // of a round to the stick: 0 is there, negative is before it
        this.caught = null;     // { golden, age }: the last tuft, for the picture
        this.bites = 0;
        this.poor = 0;          // tufts that were not golden, and those that were not there at all
    }

    get winds() { return this.phase === 'DRUM' && !this.stunned && this.ends === null; }
    /** Whether a tuft is where the stick is, and whether it is just right. */
    get near() { return this.winds && Math.abs(this.at) < NEAR; }
    get now() { return this.winds && Math.abs(this.at) < GOLDEN; }
    get hopes() { return !this.poor; }
    get eats() { return this.phase === 'EATS'; }
    /** How much of it is still there, 0 to 1. */
    get left() { return this.eats ? 1 - this.bites / BITES : this.cloud / FULL; }

    /** @returns {string[]} 'turns', 'moves', 'pushed', 'elbow', 'served', 'tuft', 'fluffy', 'air', 'made', 'nibble', 'empty', 'gone' */
    update(dt, { freshA }) {
        const news = [];
        this.age += dt;
        if (this.caught) this.caught.age += dt;
        if (this.ends !== null) {
            this.ends -= dt;
            this.over = this.ends <= 0;
            return news;
        }
        this.stunned = Math.max(0, this.stunned - dt);
        if (this.phase === 'QUEUE') this.queue(dt, freshA, news);
        else if (this.phase === 'DRUM') this.wind(dt, freshA, news);
        else this.eat(freshA, news);
        return news;
    }

    wind(dt, tries, news) {
        if (this.age > GONE) {
            this.slips++;
            this.ends = MMMH;
            news.push('gone');
            return;
        }
        const [slow, quick] = TURNS;
        this.at += (slow + (quick - slow) * (this.cloud / FULL)) * dt;
        if (this.at > 0.5) this.at -= 1; // once round, and nobody has wanted it
        if (!tries || this.stunned) return;
        const { near, now } = this;
        if (!near) {
            this.stunned = AIR;
            this.slips++;
            this.poor++;
            news.push('air');
            return;
        }
        this.cloud = Math.min(FULL, this.cloud + (now ? 2 : 1));
        if (!now) this.poor++;
        this.caught = { golden: now, age: 0 };
        this.at = -(AHEAD[0] + this.random() * (AHEAD[1] - AHEAD[0]));
        news.push(now ? 'fluffy' : 'tuft');
        if (this.cloud < FULL) return;
        this.phase = 'EATS';
        this.age = 0;
        news.push('made');
    }

    eat(bites, news) {
        if (this.age < BEFORE || !bites) return;
        this.bites++;
        if (this.bites < BITES) {
            news.push('nibble');
            return;
        }
        this.golden = !this.poor;
        this.ends = MMMH;
        news.push('empty');
    }
}
