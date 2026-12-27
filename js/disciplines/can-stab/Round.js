import Drinker, { DOES, SCOLDED } from './Drinker.js';
import Patrol from './Patrol.js';
import { NEEDS_HOST, TRICKS } from './tricks.js';

// One can each, side by side: the holes, the horn of the tractor, and who has flattened his first.

export const CANS = 3;
export const LIMIT = 24;        // s: then it is enough, and what is left goes to the snails
const HOOTS = [1.1, 2.5];       // s after the second hole
const COW = [0, 0.75, 0.85];    // how often she says something before, can after can
const MOOS = 0.6;               // s that are left at least from her to the horn
const COMES = 0.7;              // s before the canvas opens nobody begins anything big any more

export default class Round {
    /**
     * @param {object[]} players two of them
     * @param {number} [number] which can, 0 to 2
     * @param {() => number} [random]
     * @param {(string|null)[]} [tricks] what each of them still has up the sleeve in this can (tricks.js)
     */
    constructor(players, number = 0, random = Math.random, tricks = [null, null]) {
        this.number = number;
        this.drinkers = players.map((player) => new Drinker(player, number, random));
        this.tricks = [...tricks];
        this.drinkers.forEach((drinker, side) => {
            drinker.lucky = tricks[side] === 'lucky';
            drinker.iron = tricks[side] === 'liver';
        });
        this.patrol = new Patrol(number, random, tricks.some((id) => NEEDS_HOST.has(id)));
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
     * @returns {{sides: string[][], news: string[], tricks: {side: number, id: string, how: string}[]}} what each of
     *          them has done (Drinker.js), what else has happened: 'moo', 'hoot', 'caught', and whatever the patrol
     *          begins ('walks', 'opens', ...); and whose trick has begun just now
     */
    update(dt, pressed) {
        const news = [];
        this.shows = [];
        if (this.clock !== null) this.clock += dt;
        const { patrol } = this;
        const looks = patrol.who === 'host' && ['looks', 'turns'].includes(patrol.does);
        this.drinkers.forEach((drinker) => {
            drinker.lend(drinker.guarded && looks);
            drinker.watched = patrol.open > 0 && patrol.who === 'host' && !drinker.covered;
        });
        const sides = this.drinkers.map((drinker, i) => drinker.update(dt, pressed[i]));
        sides.forEach((acts, side) => {
            for (const how of ['umbrella', 'pats']) if (acts.includes(how)) this.play(side, how);
            if (acts.includes('crush') && this.tricks[side] === 'liver') this.play(side);
        });
        if (this.clock === null) this.wait(dt, news);
        else {
            sides.forEach((acts, side) => { if (acts.includes('lift')) this.pullOff(side); });
            const begins = patrol.update(dt);
            if (begins) {
                news.push(begins);
                this.stage(begins);
            }
            this.watch(sides, news);
        }
        return { sides, news, tricks: this.shows };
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
        const { patrol } = this;
        if (!patrol.watching) return;
        const seen = this.drinkers.map((drinker, i) => {
            if (drinker.safe || drinker.potted) return false;
            return drinker.does !== DOES.DONE ? drinker.visible : sides[i].includes('crush');
        });
        seen.forEach((it, side) => {
            if (!it || !this.drinkers[side].lucky) return;
            seen[side] = false;
            const drinker = this.drinkers[side];
            drinker.lucky = false;
            drinker.potted = drinker.does !== DOES.DONE;
            drinker.gulping = 'quick';
            drinker.stop();
            this.play(side, 'pot');
        });
        if (!seen.some(Boolean)) {
            if (this.shows.some(({ how }) => how === 'pot')) patrol.admire(TRICKS.lucky.admires);
            return;
        }
        this.drinkers.forEach((drinker, i) => { if (seen[i]) drinker.catch(); });
        patrol.catch(seen, SCOLDED);
        news.push('caught');
    }

    // --- The tricks ------------------------------------------------------------------------------------

    /** It has begun, and it was the only one. */
    play(side, how = '') {
        this.shows.push({ side, id: this.tricks[side], how });
        if (this.tricks[side] !== 'liver') this.tricks[side] = null;
    }

    /** Those that begin with the can at the mouth. */
    pullOff(side) {
        const { patrol, tricks } = this;
        const me = this.drinkers[side];
        if (patrol.open > 0 || (patrol.does === 'walks' && patrol.seconds - patrol.age < COMES)) return;
        if (tricks[side] === 'turbo' && me.left <= TRICKS.turbo.from) me.drain();
        else if (tricks[side] === 'fart') me.takeOff();
        else return;
        this.play(side);
    }

    /** Those that need the innkeeper, and what is over when he is gone. */
    stage(begins) {
        const { patrol, tricks, drinkers } = this;
        if (begins === 'gap') {
            drinkers.forEach((drinker) => {
                if (drinker.asleep) drinker.wake();
                if (drinker.cow && drinker.does === DOES.DRINK) drinker.kissed();
                drinker.cow = drinker.covered = false;
                drinker.potted = false;
            });
            return;
        }
        if (patrol.who !== 'host') return;
        drinkers.forEach((drinker, side) => {
            const id = tricks[side];
            if (drinker.does !== DOES.DRINK) return; // too late, or there is nothing to hide
            if (begins === 'walks' && id === 'regular') drinker.guarded = true;
            else if (begins === 'walks' && id === 'charmer') drinker.covered = drinker.cow = true;
            else if (begins === 'opens' && id === 'sleeper' && !drinker.busy) drinker.covered = drinker.asleep = true;
            else if (begins === 'opens' && id === 'yodel' && !drinker.busy) {
                drinker.covered = true;
                drinker.sing();
                patrol.blames = 1 - side;
            } else return;
            this.play(side);
        });
    }
}
