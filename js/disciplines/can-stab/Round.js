import Drinker, { DOES, SCOLDED } from './Drinker.js';
import Patrol from './Patrol.js';

// One can each, side by side: the holes, the horn of the tractor, and who has flattened his first.

export const CANS = 3;
export const LIMIT = 24;        // s: then it is enough, and what is left goes to the snails
const HOOTS = [1.1, 2.5];       // s after the second hole
const COW = [0, 0.75, 0.85];    // how often she says something before, can after can
const MOOS = 0.6;               // s that are left at least from her to the horn

export default class Round {
    /** @param {object[]} players two of them; `number`: which can, 0 to 2 */
    constructor(players, number = 0, random = Math.random) {
        this.number = number;
        this.drinkers = players.map((player) => new Drinker(player, number, random));
        this.patrol = new Patrol(number, random);
        this.waited = 0;        // s since both have their hole
        this.hootsAt = HOOTS[0] + random() * (HOOTS[1] - HOOTS[0]);
        const moos = random() < COW[Math.min(number, COW.length - 1)];
        this.hootsAt += moos ? 0.7 : 0;
        this.moosAt = moos ? 0.5 + random() * (this.hootsAt - MOOS - 0.5) : Infinity;
        this.clock = null;      // s since the horn
    }

    get ready() { return this.drinkers.every(({ does }) => does !== DOES.STAB); }

    get over() { return this.drinkers.every(({ does }) => does === DOES.DONE) || this.clock >= LIMIT; }

    /** What everybody has needed for it, or what the clock says so far. */
    get times() { return this.drinkers.map(({ time }) => time ?? Math.min(LIMIT, this.clock ?? 0)); }

    /**
     * @param {boolean[]} pressed
     * @returns {{sides: string[][], news: string[]}} what each of them has done (Drinker.js), and what else has
     *          happened: 'moo', 'hoot', 'caught', and whatever the patrol begins ('walks', 'opens', ...)
     */
    update(dt, pressed) {
        const news = [];
        if (this.clock !== null) this.clock += dt;
        const sides = this.drinkers.map((drinker, i) => drinker.update(dt, pressed[i]));
        if (this.clock === null) this.wait(dt, news);
        else {
            const begins = this.patrol.update(dt);
            if (begins) news.push(begins);
            this.watch(sides, news);
        }
        return { sides, news };
    }

    wait(dt, news) {
        if (!this.ready) return;
        const before = this.waited;
        this.waited += dt;
        if (before < this.moosAt && this.waited >= this.moosAt) news.push('moo');
        if (this.waited < this.hootsAt) return;
        this.clock = 0;
        this.drinkers.forEach((drinker) => drinker.open());
        news.push('hoot');
    }

    /** A can that can be seen, or heard, while he looks. */
    watch(sides, news) {
        if (!this.patrol.watching) return;
        const seen = this.drinkers.map((drinker, i) => drinker.does !== DOES.DONE ? drinker.visible : sides[i].includes('crush'));
        if (!seen.some(Boolean)) return;
        this.drinkers.forEach((drinker, i) => { if (seen[i]) drinker.catch(); });
        this.patrol.catch(seen, SCOLDED);
        news.push('caught');
    }
}
