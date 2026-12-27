// Who comes round. A shadow walks along the canvas to the way out, the canvas opens, and if it is the
// innkeeper, nobody has ever had a can in his life. It is the same for both, whatever they do.

export const WHO = ['host', 'waitress', 'grandpa', 'hare'];
const HARMLESS = WHO.slice(1);

export const OPENS = 0.35;      // s that the canvas moves: the last chance
const CLOSES = 0.3;
const HARMLESS_FOR = 0.9;       // s that somebody else stands there and wants nothing
const GRACE = 0.1;              // s that his eyes need to get used to the dark

/**
 * What each can has in store. `gap`: s with nobody about, [from, to]; `walks`: s along the canvas; `looks`: s;
 * `harmless`: how often it is somebody else; `twice`: how often he turns round once more in the door.
 */
export const PLANS = [
    { gap: [2.1, 3], walks: 2.1, looks: [0.9, 1.2], harmless: 0, twice: 0 },
    { gap: [1.3, 2.3], walks: 1.8, looks: [0.9, 1.3], harmless: 0.45, twice: 0 },
    { gap: [1.2, 2.2], walks: 1.6, looks: [0.8, 1.1], harmless: 0.35, twice: 0.6 }
];

const between = ([from, to], random) => from + random() * (to - from);

export default class Patrol {
    /** `sure`: somebody's trick needs him, so he is the first one to come. */
    constructor(number = 0, random = Math.random, sure = false) {
        this.number = Math.min(number, PLANS.length - 1);
        this.plan = PLANS[this.number];
        this.random = random;
        this.visits = 0;
        this.hosts = 0;
        this.scolds = null;     // [bool, bool] while he does
        this.blames = null;     // the side he looks at, and at no other
        this.sure = sure;
        this.rest();
    }

    /** What happens next, one after the other: [what, s]. */
    rest() {
        this.who = null;
        this.back = false;      // he has turned round in the door
        this.blames = null;
        this.steps = [];
        this.enter('gap', between(this.plan.gap, this.random));
    }

    enter(does, seconds) {
        this.does = does;
        this.age = 0;
        this.seconds = seconds;
    }

    /** Somebody sets out. In the second can one of the first two is harmless, in the last one he always turns round once. */
    send() {
        const { plan, random, number } = this;
        const n = this.visits++;
        let harmless = random() < plan.harmless;
        if (number === 1 && n === 1) harmless = this.hosts > 0;
        if ((n > 1 && !this.hosts) || (this.sure && n === 0)) harmless = false; // he does come
        this.who = harmless ? HARMLESS[Math.floor(random() * HARMLESS.length)] : 'host';
        const twice = !harmless && (random() < plan.twice || (number === 2 && this.hosts === 0));
        if (!harmless) this.hosts++;
        this.steps = harmless ? [['opens', OPENS], ['stands', HARMLESS_FOR], ['closes', CLOSES]]
            : [['opens', OPENS], ['looks', between(plan.looks, random)],
                ...(twice ? [['turns', 0.55 + random() * 0.5], ['looks', 0.55 + random() * 0.3]] : []), ['closes', CLOSES]];
        this.enter('walks', plan.walks);
    }

    /** Whoever has a can at the mouth now has had it. */
    get watching() { return this.does === 'looks' && this.age >= GRACE; }

    /** 0..1: how far the canvas is open. While he only turns round, it stays open a crack. */
    get open() {
        const p = Math.min(1, this.age / this.seconds);
        if (this.does === 'opens') return p;
        if (this.does === 'closes') return 1 - p;
        return ['looks', 'stands', 'turns', 'scolds', 'admires'].includes(this.does) ? 1 : 0;
    }

    /** 0..1 along the canvas, or null: nobody walks. */
    get way() { return this.does === 'walks' ? Math.min(1, this.age / this.seconds) : null; }

    /** @returns {string|null} what begins now: 'walks', 'opens', 'looks', 'stands', 'turns', 'closes', 'gap' */
    update(dt) {
        this.age += dt;
        if (this.age < this.seconds) return null;
        if (this.does === 'gap') this.send();
        else if (this.steps.length) {
            this.scolds = null;
            this.back ||= this.does === 'turns';
            this.enter(...this.steps.shift());
        } else this.rest();
        return this.does;
    }

    /** Nobody is drinking any more: whoever is at the door goes in again, and whoever is on the way thinks better of it. */
    goHome(dt) {
        this.age += dt;
        if (this.does === 'gap') return;
        if (this.does !== 'closes') {
            if (this.open > 0.5) this.enter('closes', CLOSES);
            else this.rest();
        } else if (this.age >= this.seconds) this.rest();
    }

    /** What he has seen is a flower pot, and a nice one. */
    admire(seconds) {
        this.steps = [['closes', CLOSES]];
        this.enter('admires', seconds);
    }

    /** He has seen somebody, and that is all he sees for a while. `sides`: [bool, bool] */
    catch(sides, seconds) {
        this.scolds = sides;
        this.steps = [['closes', CLOSES]];
        this.enter('scolds', seconds);
    }
}
