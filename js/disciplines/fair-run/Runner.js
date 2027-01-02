import { bodyAt } from '../../shared/promille.js';
import { KINDS, LONG, RUNS, TROTS, blocks, placeOf } from './course.js';
import { KINDS as SAUSAGES } from './stations/Grill.js';
import { OPEN } from './stations/index.js';
import { TRICKS } from './tricks.js';

// Somebody who runs across the fair, without a picture and without a sound: a bot can do it as well. One button
// is for running, the other one for jumping. Running drives up the pulse, trotting brings it down again; whoever
// overdoes it gets a stitch in the side.

export const DOES = { READY: 'READY', RUNS: 'RUNS', WAITS: 'WAITS', STITCH: 'STITCH', DOWN: 'DOWN', STOPS: 'STOPS', LAPS: 'LAPS', REELS: 'REELS', RIDES: 'RIDES', ROCKET: 'ROCKET', DREAMS: 'DREAMS', DONE: 'DONE' };

const GAINS = 190;              // px/s more every second
const LOSES = 260;
const PULSE = { runs: 0.105, trots: 0.21, jumps: 0.025 }; // a second, and a jump; 1 is full
const STITCH = { lasts: 1.9, speed: 30, leaves: 0.5 };
const JUMP = { up: 168, falls: 560, far: 98 }; // px/s, px/s²: 0.6 s, 25 px high; and whoever trots gets on that fast in the air
const CLEARS = 6;               // px above the ground that are enough
const HOPS = { from: 130, up: 0.05, lasts: 0.55 };     // px ahead that one gets ready; s until that is high enough, and until it no longer is
const DUCKS = 84;               // px/s: whoever is slower ducks in time
const SEES = 210;               // px: then what comes towards somebody starts to come
const FEET = 7;                 // px that they are wide, to each side...
const TOES = 5;                 // ...and for what one jumps over
/** Of a full bladder: at the start, more for every promille, a second, and what a wheat beer adds, in so many seconds. */
const BLADDER = { starts: 0.12, drunk: 0.1, most: 0.4, fills: 0.007, wheat: 0.45, takes: 30 };
export const PRESSES = 0.72;    // from here on one runs with the knees together...
export const CROSSED = 0.9;            // ...and here one does not lift a leg any more
const SQUEEZED = 0.9;           // of the speed
export const WORTH = 0.3;              // below that nobody turns off
const REELS = { least: 0.5, most: 2.4, speed: 36 };     // s and px/s after the ride: the world still goes round
/** Of the pulse, for a gingerbread heart: a good belch gives room, and those who have rung the bell are carried for a while. */
const HEARTENS = { wheat: 0.4, candy: 0.4, lukas: 0.3 };
export const SAFE = 0.9;               // s after a mishap in which nothing else happens

/** What a mishap costs: s, and the speed during that. */
export const MISHAPS = {
    fall: { lasts: 1.7, speed: 14 },
    slide: { lasts: 1.6, speed: 44 },  // on the belly one gets on quite well, and then one has to get up
    foam: { lasts: 1.5, speed: 8 },
    hug: { lasts: 2, speed: 0 },
    bounce: { lasts: 1.6, speed: -12 },
    sticks: { lasts: 2.4, speed: 36 }
};

export default class Runner {
    /**
     * @param {object} player `promille`: more breath, less balance
     * @param {object[]|null} way what is in it (course.js)
     * @param {object} [options] `course`; `random` for the stations; `open`: which of them, by id; `perk`: the trick (tricks.js)
     */
    constructor(player, way = null, { course = LONG, random = Math.random, open = Object.keys(OPEN), perk = null } = {}) {
        this.course = course;
        way ??= course.obstacles(Math.random);
        const body = bodyAt(player.promille);
        this.body = body;
        this.random = random;
        this.open = open;
        this.breath = body.stamina;
        this.balance = body.balance;
        this.way = way;
        this.seen = way.map(() => null);    // when each of them has started to come
        this.met = way.map(() => null);     // 'missed' or 'hit'
        this.through = way.map(() => false); // it was free when they got there: whoever is in between is let through
        this.does = DOES.READY;
        this.age = 0;       // s in that
        this.time = 0;      // s since the start
        this.x = 0;
        this.speed = 0;
        this.z = 0;         // px above the ground
        this.rise = 0;      // px/s
        this.pulse = 0;
        this.mishap = null; // { how, kind, id }
        this.safe = 0;
        this.waitsFor = null; // the number of what is in the way
        this.splits = [];   // s at each station
        this.hits = 0;
        this.stitches = 0;
        this.was = false;       // whether each button was down the last time
        this.wasA = false;
        this.station = null;    // { id, rules } while one is at one of them
        this.slips = 0;         // what has gone wrong there
        this.tried = [];        // where there was a gingerbread heart to be won, by id...
        this.hearts = [];       // ...where it was,
        this.heartAt = {};      // and at which place of the way that has been
        this.snack = null;      // 'short' or 'long'
        this.cans = null;       // how many were left standing
        this.laps = 0;          // still to run round the heap
        this.lap = 0;           // px of this one
        this.bladder = open.includes('loo') ? Math.min(BLADDER.most, BLADDER.starts + BLADDER.drunk * (player.promille ?? 0)) : 0; // 1: now
        this.kidneys = 0;       // what is still on its way there
        this.stops = 0;         // how often one has been
        this.spat = false;      // it has not stayed down
        this.perk = perk;
        this.tricks = {};       // how often: { yodel: 2 }
        this.sings = 0;         // s left of a yodel
        this.sangAt = null;     // when it began
        this.fled = way.map(() => null);    // when each of them has got out of the way because of that
        this.fuse = null;       // s until the rocket goes off
        this.hics = null;       // s since the sausage has gone down in one
        this.kissing = null;    // s left of that
        this.sheAt = null;      // px: where she has been left
        this.reels = 0;         // s left of not knowing where the ground is
    }

    /** Reeling costs a little as well. */
    get top() { return RUNS * (0.86 + 0.14 * this.balance ** 0.35) * (this.presses ? SQUEEZED : 1); }
    get presses() { return this.bladder >= PRESSES; }
    /** The sign at which one could turn off just now, or null. */
    get sign() { return this.does === DOES.RUNS && !this.flies && this.bladder >= WORTH && this.open.includes('loo') ? this.course.signs.find(({ from, to }) => this.x >= from && this.x <= to) ?? null : null; }
    get flies() { return this.z > 0 || this.rise > 0; }
    /**
     * The next thing to jump over: { i, now }, or null if it is still far away. `now`: whoever jumps in this moment gets over it.
     */
    get hop() {
        const i = this.does === DOES.RUNS && !this.flies ? this.nearest('low', HOPS.from) : null;
        if (i === null) return null;
        const one = this.way[i];
        const gap = this.at(i) - one.w / 2 - this.x - TOES;
        const comes = Math.max(this.speed, JUMP.far) + (KINDS[one.kind].comes ?? 0);
        return { i, now: gap >= comes * HOPS.up && gap <= comes * HOPS.lasts - one.w - TOES * 2 };
    }

    /** Something that whoever runs on will run into: a tray, or somebody who will be in the way by then. Its number, or null. */
    get trouble() {
        const i = this.does === DOES.RUNS && !this.flies ? this.way.findIndex((one, n) => !KINDS[one.kind].low && this.met[n] === null && !this.through[n] && this.at(n) + one.w / 2 > this.x) : -1;
        if (i < 0) return null;
        const one = this.way[i];
        const kind = KINDS[one.kind];
        const gap = this.at(i) - one.w / 2 - this.x - FEET;
        if (gap > (kind.high ? 90 : 120)) return null;
        const [from, to] = [this.time + Math.max(0, gap) / RUNS, this.time + Math.max(0, gap + one.w + FEET * 2) / RUNS];
        return kind.high || [from, (from + to) / 2, to].some((at) => blocks(one, at)) ? i : null;
    }

    get ducks() { return this.does === DOES.RUNS && !this.flies && this.speed < DUCKS && this.nearest('high', 46) !== null; }

    enter(does) {
        this.does = does;
        this.age = 0;
    }

    start() { this.enter(DOES.RUNS); }

    /** Where something is just now. */
    at(i) { return placeOf(this.way[i], this.seen[i] === null ? 0 : this.time - this.seen[i]); }

    /** The next one of a sort that is not further away than that, or null. */
    nearest(sort, within) {
        const i = this.way.findIndex((one, n) => KINDS[one.kind][sort] && this.met[n] === null && this.at(n) + one.w / 2 > this.x - FEET);
        return i >= 0 && this.at(i) - this.way[i].w / 2 - this.x < within ? i : null;
    }

    /**
     * One frame.
     * @param {boolean} runs the button for running is down
     * @param {boolean} jumps the one for jumping
     * @returns {string[]} what has happened: 'jump', 'land', 'step', 'stitch', 'waits', 'missed', 'split', 'finish', 'presses', 'off' or 'must' (to the loo), 'crossed' (too late to jump), 'trick', 'kiss', 'hic', or a mishap (MISHAPS)
     */
    update(dt, runs, jumps) {
        const news = [];
        const fresh = jumps && !this.was;
        const freshA = runs && !this.wasA;
        this.was = jumps;
        this.wasA = runs;
        this.age += dt;
        if (this.does === DOES.READY || this.does === DOES.DONE) return news;
        this.time += dt;
        if (this.safe > 0) this.safe = Math.max(0, this.safe - dt);
        this.fill(dt, news);
        if (this.sings > 0) this.sings = Math.max(0, this.sings - dt);
        if (this.hics !== null) {
            const before = this.hics;
            this.hics += dt;
            if (TRICKS.turbo.hiccups.some((at) => before < at && this.hics >= at)) news.push('hic');
        }
        if (this.does === DOES.RIDES || this.does === DOES.ROCKET) {
            this.carried(dt, news);
            return news;
        }

        if (this.does === DOES.STOPS) {
            this.visit(dt, { a: runs, b: jumps, freshA, freshB: fresh, pulse: this.pulse }, news);
            return news;
        }
        if (this.does === DOES.LAPS) {
            this.goRound(dt, runs, news);
            return news;
        }
        if (this.does === DOES.DOWN && this.age >= MISHAPS[this.mishap.how].lasts) {
            this.mishap = null;
            this.safe = SAFE;
            this.enter(DOES.RUNS);
        } else if (this.does === DOES.STITCH && this.age >= STITCH.lasts) this.enter(DOES.RUNS);
        else if (this.does === DOES.REELS && this.age >= this.reels) this.enter(DOES.RUNS);
        if (this.perk && this.does === DOES.RUNS && !this.flies && this.takesOff(dt, news)) return news;
        const { sign } = this;
        if (this.does === DOES.RUNS && !this.flies && (this.bladder >= 1 || (fresh && sign))) {
            const forced = this.bladder >= 1;
            this.station = { id: 'loo', rules: new OPEN.loo.Rules({ random: this.random, full: this.bladder, place: forced ? this.course.placeNear(this.x) : sign.place, forced, perk: this.once('lucky', news) }) };
            this.speed = 0;
            this.enter(DOES.STOPS);
            news.push(forced ? 'must' : 'off');
            return news;
        }
        if (fresh && this.bladder >= CROSSED && this.does === DOES.RUNS && !this.flies) news.push('crossed');
        else if (fresh && this.does === DOES.RUNS && !this.flies) {
            this.rise = JUMP.up;
            this.speed = Math.max(this.speed, JUMP.far);
            this.pulse += PULSE.jumps;
            news.push('jump');
        }
        this.fly(dt, news);
        this.breathe(dt, runs, news);
        this.move(dt, runs, news);
        return news;
    }

    /** What one has drunk comes round, slowly. */
    fill(dt, news) {
        if (!this.open.includes('loo') || this.station?.id === 'loo') return;
        const before = this.presses;
        const comes = Math.min(this.kidneys, (BLADDER.wheat / BLADDER.takes) * dt);
        this.kidneys -= comes;
        this.bladder = Math.min(1, this.bladder + comes + BLADDER.fills * dt);
        if (this.presses && !before) news.push('presses');
    }

    fly(dt, news) {
        if (!this.flies) return;
        this.z += this.rise * dt - 0.5 * JUMP.falls * dt * dt;
        this.rise -= JUMP.falls * dt;
        if (this.z > 0) return;
        this.z = 0;
        this.rise = 0;
        news.push('land');
    }

    breathe(dt, runs, news) {
        const tries = runs && (this.does === DOES.RUNS || this.does === DOES.LAPS);
        const rests = this.does === DOES.DOWN ? 0 : PULSE.trots; // lying in a puddle is no rest
        this.pulse = Math.max(0, this.pulse + (tries ? PULSE.runs / this.breath : -rests) * dt);
        if (this.does === DOES.STITCH) this.pulse = Math.max(this.pulse, STITCH.leaves);
        if (this.pulse < 1 || this.flies) return;
        this.pulse = 1;
        if (this.does !== DOES.RUNS) return; // round the heap the goose sees to it that nobody stops
        this.stitches++;
        this.enter(DOES.STITCH);
        news.push('stitch');
    }

    move(dt, runs, news) {
        const wanted = this.does === DOES.DOWN ? MISHAPS[this.mishap.how].speed
            : this.does === DOES.STITCH ? STITCH.speed
                : this.does === DOES.REELS ? REELS.speed
                : this.does === DOES.DREAMS ? TRICKS.sleeper.walks // straight on; nobody dares to wake them
                : this.does === DOES.WAITS ? 0 : runs ? this.top : this.flies ? JUMP.far : TROTS;
        const step = (wanted > this.speed ? GAINS : LOSES) * dt;
        this.speed = Math.abs(wanted - this.speed) <= step ? wanted : this.speed + Math.sign(wanted - this.speed) * step;
        const from = this.x;
        this.x = Math.max(0, this.x + this.speed * dt);
        this.watch(runs, news);
        for (const { id, at } of this.course.stations) if (from < at && this.x >= at) {
            this.splits.push(this.time);
            news.push('split');
            if (this.open.includes(id)) this.arriveAt(id, at, news);
        }
        if (this.x < this.course.length) return;
        this.x = this.course.length;
        this.enter(DOES.DONE);
        news.push('finish');
    }

    // --- Tricks ----------------------------------------------------------------------------------------------------

    /** The trick if it is this one and has not been used yet, or null. */
    once(id, news) {
        if (!id || this.perk !== id || this.tricks[id]) return null;
        this.tricks[id] = 1;
        news.push('trick');
        return id;
    }

    /** Those that do not wait for a station. @returns {boolean} whether somebody has left the ground */
    takesOff(dt, news) {
        const show = this.course.props.find(({ what }) => what === 'show');
        if (this.fuse !== null) {
            this.fuse -= dt;
            if (this.fuse <= 0) {
                this.fuse = null;
                this.once('fart', news);
                this.enter(DOES.ROCKET);
                return true;
            }
        }
        if (this.x >= show.x + show.w * TRICKS.charmer.from && this.x < show.x + show.w + 40 && this.once('charmer', news)) {
            this.enter(DOES.RIDES);
            return true;
        }
        if (this.perk === 'yodel') this.yodels(news);
        return false;
    }

    /** Behind the wheat beer stand, and once more behind the sausages. */
    yodels(news) {
        const done = this.tricks.yodel ?? 0;
        const { times, hears, clears, sings } = TRICKS.yodel;
        if (done >= times || this.splits.length < [1, 3][done]) return;
        const near = this.way.some((_, i) => this.met[i] === null && this.at(i) > this.x && this.at(i) - this.x < hears);
        if (!near) return;
        this.tricks.yodel = done + 1;
        this.sings = sings;
        this.sangAt = this.time;
        this.way.forEach((_, i) => {
            if (this.met[i] !== null || this.at(i) < this.x || this.at(i) - this.x > clears) return;
            this.met[i] = 'missed';
            this.fled[i] = this.time;
        });
        news.push('trick');
    }

    /** On a cow, or on what is left of the cabbage: nothing gets in the way. */
    carried(dt, news) {
        const rides = this.does === DOES.RIDES;
        const { speed, lasts, kiss = 0, high = 0 } = TRICKS[rides ? 'charmer' : 'fart'];
        const kisses = rides && this.kissing !== null;
        if (kisses) {
            this.kissing -= dt;
            if (this.kissing > 0) return;
            this.kissing = null;
            this.safe = SAFE;
            this.enter(DOES.RUNS);
            return;
        }
        this.speed = Math.min(speed, this.speed + GAINS * 2 * dt);
        this.x += this.speed * dt;
        if (rides) this.pulse = Math.max(0, this.pulse - TRICKS.charmer.calms * dt);
        else this.z = high * Math.min(1, this.age / 0.3, Math.max(0, (lasts - this.age) / 0.3));
        this.way.forEach((one, i) => {
            if (this.met[i] !== null) return;
            if (this.seen[i] === null && one.x - this.x < SEES) this.seen[i] = this.time;
            if (this.at(i) + one.w / 2 < this.x - FEET) this.met[i] = 'missed';
        });
        const sign = this.course.signs.find(({ from, to }) => to > this.x && from - this.x < 26);
        const ahead = this.course.stations.find(({ at }) => at > this.x);
        if (this.age < lasts && !(sign && this.bladder >= WORTH && rides) && ahead.at - this.x > 60) return;
        this.z = 0;
        if (rides) {
            this.kissing = kiss;
            this.sheAt = this.x;
            this.speed = 0;
            news.push('kiss');
            return;
        }
        this.safe = SAFE;
        this.enter(DOES.RUNS);
        news.push('land');
    }

    // --- At a station ------------------------------------------------------------------------------------------

    arriveAt(id, at, news) {
        const { Rules } = OPEN[id];
        this.x = at;
        this.speed = 0;
        this.z = 0;
        this.rise = 0;
        this.mishap = null;
        this.station = { id, rules: new Rules({ random: this.random, technique: this.body.technique, strength: this.body.strength, power: SAUSAGES[this.snack]?.power ?? 0, weight: (SAUSAGES[this.snack]?.weight ?? 0) + (this.perk === 'turbo' ? TRICKS.turbo.heavier : 0), balance: this.balance, presses: this.presses, perk: this.once({ wheat: 'regular', candy: 'regular', sausages: 'turbo', lukas: 'liver', carousel: 'sleeper' }[id], news) }) };
        this.enter(DOES.STOPS);
    }

    /** What happens there; the pulse comes down meanwhile. */
    visit(dt, buttons, news) {
        const { id, rules } = this.station;
        this.pulse = Math.max(0, this.pulse - OPEN[id].calms * dt);
        news.push(...rules.update(dt, buttons));
        this.pulse = Math.min(0.99, this.pulse + (rules.effort ?? 0));
        if (!rules.over) return;
        this.slips += rules.slips ?? 0;
        this.station = null;
        if (rules.golden !== null) this.tried.push(id); // a trick is a trick, and wins nothing
        if (rules.golden) {
            this.hearts.push(id);
            this.heartAt[id] = this.x;
            this.pulse *= HEARTENS[id] ?? 1;
            news.push('heart');
        }
        this.safe = SAFE;
        this.age = 0;
        if (id === 'wheat' || id === 'candy') {
            const { x, w } = this.course.station(id);
            this.x = x + w - 24; // at the other end of the counter
            this.kidneys += BLADDER.wheat; // sugar makes thirsty: with the floss comes a pop
        } else if (id === 'carousel') {
            this.spat = rules.spat;
            this.reels = rules.golden ? 0 : REELS.least + REELS.most * rules.queasy;
            news.push('leaves');
            this.enter(rules.asleep ? DOES.DREAMS : DOES.REELS);
            return;
        } else if (id === 'loo') {
            this.bladder = 0;
            this.stops++;
        } else if (id === 'sausages') {
            this.snack = rules.kind;
            this.breath *= SAUSAGES[rules.kind].breath;
            if (this.perk === 'turbo') this.hics = 0;
            if (this.perk === 'fart') this.fuse = TRICKS.fart.fuse;
        } else if (id === 'cans') {
            this.cans = rules.left;
            this.laps = rules.laps;
        }
        news.push('leaves');
        if (!this.laps) {
            this.enter(DOES.RUNS);
            return;
        }
        this.x = this.course.heap.x;
        this.lap = 0;
        this.speed = TROTS;
        this.enter(DOES.LAPS);
    }

    /** Once round the dung heap for every can, and the goose is behind. */
    goRound(dt, runs, news) {
        const tries = runs && this.pulse < 1;
        this.breathe(dt, tries, news);
        const wanted = tries ? this.top : TROTS;
        this.speed += Math.sign(wanted - this.speed) * Math.min(Math.abs(wanted - this.speed), GAINS * dt);
        this.lap += this.speed * dt;
        if (this.lap < this.course.lap) return;
        this.lap -= this.course.lap;
        this.laps--;
        news.push('lap');
        if (!this.laps) this.enter(DOES.RUNS);
    }

    /** What is in the way, and whether it still is. */
    watch(runs, news) {
        this.waitsFor = null;
        this.way.forEach((one, i) => {
            if (this.met[i] !== null) return;
            const near = one.x - this.x;
            if (near > SEES + 60) return;
            if (this.seen[i] === null && near < SEES) this.seen[i] = this.time;
            const [left, right] = [this.at(i) - one.w / 2, this.at(i) + one.w / 2];
            if (right < this.x - FEET) {
                this.met[i] = 'missed';
                news.push('missed');
                return;
            }
            const kind = KINDS[one.kind];
            if (kind.moves && this.does !== DOES.DOWN && !this.safe && this.speed <= DUCKS && !runs && left - this.x < FEET + 5 && left > this.x - 4 && blocks(one, this.time)) {
                this.waitsFor = i; // after you
                return;
            }
            const feet = kind.low ? TOES : FEET;
            if (left > this.x + feet || right < this.x - feet || this.safe || this.does === DOES.DOWN) return;
            if (kind.low && this.z >= CLEARS) return;
            if (kind.high && this.speed < DUCKS && !this.flies) return;
            if (kind.moves && !blocks(one, this.time)) this.through[i] = true;
            if (this.through[i]) return;
            this.met[i] = 'hit';
            this.hits++;
            this.mishap = { how: kind.costs, kind: one.kind, id: i };
            this.z = 0;
            this.rise = 0;
            this.enter(DOES.DOWN);
            news.push(kind.costs);
        });
        if (this.waitsFor !== null && this.does === DOES.RUNS) {
            this.enter(DOES.WAITS);
            this.speed = 0;
            news.push('waits');
        } else if (this.waitsFor === null && this.does === DOES.WAITS) this.enter(DOES.RUNS);
    }
}
