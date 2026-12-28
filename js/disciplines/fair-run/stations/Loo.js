// The pit stop. The wheat beer wants out again, the sign says 2 km, and it has always said that. So one runs, knees
// together, and then somebody is sitting in there. What is left is whatever stands about and is about as high as a hat.
import { TRICKS } from '../tricks.js';

/** Where one ends up, by the stretch in which one has turned off: whose it is, and how long nobody comes. */
export const PLACES = {
    geraniums: { away: [1, 1.9], looks: [0.7, 1] },     // the innkeeper's, and he loves them
    tuba: { away: [0.6, 1.1], looks: [0.7, 1.1] },      // its owner has only gone to fetch a beer
    bulldog: { away: [0.9, 1.7], looks: [0.8, 1.1] },   // it has been boiling anyway
    drum: { away: [0.8, 1.4], looks: [0.7, 1] }         // the fire brigade warms its hands on it
};

const RUNS_BY_ITSELF = 0.24;    // of the way a second...
const TAP = 0.085;              // ...and for every tap
const LATE = 1.45;              // so much further it is for whoever has not turned off in time
const RATTLES = 1.05;           // s in front of a door that stays shut
export const WARNS = 0.34;             // s: one hears them coming...
const FLOWS = [0.28, 0.72];     // of a full bladder a second, at first and once it runs...
const RUNS_IN = 0.9;            // ...which takes so many s without a break
const THRONE = 0.46;            // for whoever sits
const CAUGHT = 1.1;             // s
const NATURE = 2.4;             // s without a thumb: then it runs by itself
const RELIEF = 0.55;            // s for the face

const between = ([from, to], random) => from + random() * (to - from);

export default class Loo {
    /** `full`: how full the bladder is; `place`: see above; `forced`: it could not wait for a sign; `perk`: 'lucky' for whoever knows an angel. */
    constructor({ random = Math.random, full = 1, place = 'geraniums', forced = false, perk = null } = {}) {
        this.random = random;
        this.place = place;
        this.forced = forced;
        this.phase = perk === 'lucky' ? 'ANGEL' : 'SPRINT';     // DOOR, SPOT; or THRONE
        this.age = 0;           // s in that
        this.way = 0;           // 0 the sign, 1 the door
        this.full = full;
        this.left = full;
        this.guard = { does: 'away', left: between(PLACES[place].away, random) }; // 'comes', 'looks'
        this.flows = false;
        this.runs = 0;          // s that it has been running without a break
        this.breaks = 0;
        this.golden = perk === 'lucky' ? null : false; // in one go, and nobody has seen anything
        this.idle = 0;
        this.stunned = 0;       // s left of being told off
        this.slips = forced && perk !== 'lucky' ? 1 : 0;
        this.effort = 0;
        this.ends = null;       // s left of the last moment
        this.over = false;
    }

    /** 0 to 1: how much of it is out. */
    get done() { return 1 - this.left / this.full; }

    /** Whether there is still a heart to be won. */
    get hopes() { return !this.forced && !this.slips && !this.breaks; }
    /** 0 to 1: how well it runs. */
    get rush() { return this.flows ? Math.min(1, this.runs / RUNS_IN) : 0; }
    /** What runs a second: the longer without a break, the more. */
    get stream() { return FLOWS[0] + (FLOWS[1] - FLOWS[0]) * Math.min(1, this.runs / RUNS_IN); }

    enter(phase) {
        this.phase = phase;
        this.age = 0;
    }

    /** @returns {string[]} 'rattle', 'occupied', 'found', 'comes', 'caught', 'relief', 'free' */
    update(dt, { a, freshA }) {
        const news = [];
        this.age += dt;
        this.effort = 0;
        this.flows = false;
        if (this.ends !== null) {
            this.ends -= dt;
            this.over = this.ends <= 0;
            return news;
        }
        if (this.phase === 'ANGEL') {
            if (this.age < TRICKS.lucky.comes) return news;
            this.enter('THRONE');
            news.push('free');
        } else if (this.phase === 'THRONE') { // it is warm, and there is paper
            this.flows = true;
            this.left = Math.max(0, this.left - THRONE * TRICKS.lucky.flows * dt);
            if (this.left > 0) return news;
            this.flows = false;
            this.ends = RELIEF;
            news.push('relief');
        } else if (this.phase === 'SPRINT') {
            this.way = Math.min(1, this.way + (RUNS_BY_ITSELF * dt + (freshA ? TAP : 0)) / (this.forced ? LATE : 1));
            if (freshA) this.effort = 0.012;
            if (this.way < 1) return news;
            this.enter('DOOR');
            news.push('rattle');
        } else if (this.phase === 'DOOR') {
            if (this.age - dt < RATTLES * 0.4 && this.age >= RATTLES * 0.4) news.push('occupied');
            if (this.age < RATTLES) return news;
            this.enter('SPOT');
            news.push('found');
        } else this.stand(dt, a, news);
        return news;
    }

    stand(dt, holds, news) {
        const { guard, random } = this;
        const { away, looks } = PLACES[this.place];
        guard.left -= dt;
        if (guard.left <= 0) {
            const [does, left] = { away: ['comes', WARNS], comes: ['looks', between(looks, random)], looks: ['away', between(away, random)] }[guard.does];
            Object.assign(guard, { does, left });
            if (does === 'comes') news.push('comes');
        }
        if (this.stunned > 0) {
            this.stunned = Math.max(0, this.stunned - dt);
            return;
        }
        this.idle = holds ? 0 : this.idle + dt;
        const lets = holds || (this.idle > NATURE && guard.does === 'away');
        if (!lets) {
            if (this.runs > 0) this.breaks++;
            this.runs = 0;
            return;
        }
        if (guard.does === 'looks') {
            this.runs = 0;
            this.stunned = CAUGHT;
            this.slips++;
            Object.assign(guard, { does: 'looks', left: CAUGHT * 0.9 });
            news.push('caught');
            return;
        }
        this.flows = true;
        this.runs += dt;
        this.left = Math.max(0, this.left - this.stream * dt);
        if (this.left > 0) return;
        this.flows = false;
        Object.assign(guard, { does: 'away', left: 9 }); // whoever was on their way has found nobody
        this.golden = !this.forced && !this.slips && !this.breaks;
        this.ends = RELIEF;
        news.push('relief');
    }
}
