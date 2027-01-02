import { grainAt } from '../../render/woodwork.js';

// The way across the fair: five stretches, each with a station at its end, and what gets in the way. What stands
// beside the way never changes; what stands on it is new every evening, but the same for everybody who runs that
// evening. Nothing is drawn in here. Pixels are the pixels of the way, seconds are seconds.

export const RUNS = 118;        // px a second for whoever holds the button...
export const TROTS = 62;        // ...and for whoever does not
export const PER_METRE = 5;     // px

/**
 * What is in the way. `low`: jump over it. `high`: whoever trots ducks in time, whoever runs does not. `moves`:
 * it is in the way only now and then; whoever trots waits until it is gone, whoever runs into it has himself to
 * blame. `wide`: px that cost something, which is less than one sees of it, `costs`: what happens then (Runner.js), `comes`: px a second towards the runner.
 * moves: [s for one round, how much of it (0..1) it is in the way].
 */
export const KINDS = {
    puddle: { low: true, wide: 18, costs: 'slide', says: 'SLIPPERY WHEN GOLDEN!' },
    hen: { low: true, wide: 10, costs: 'fall', says: 'THE HEN IS FINE.' },
    crate: { low: true, wide: 16, costs: 'fall', says: 'EMPTIES!' },
    leash: { low: true, wide: 18, costs: 'fall', says: 'WALDI! HEEL!' },
    floss: { low: true, wide: 12, costs: 'sticks', says: 'STICKY!' },
    bale: { low: true, wide: 18, costs: 'fall', says: 'SOFT, AT LEAST.' },
    goose: { low: true, wide: 12, costs: 'fall', comes: 34, says: 'THE GOOSE IS NOT SORRY.' },
    rope: { low: true, wide: 10, costs: 'fall', says: 'LET GO, LOWER VILLAGE!' },
    hose: { low: true, wide: 10, costs: 'slide', says: 'THERE IS THE HOSE!' },
    sleeper: { low: true, wide: 18, costs: 'fall', says: 'SHHH! HE SLEEPS.' },
    tray: { high: true, wide: 14, costs: 'foam', comes: 26, says: 'FIVE MASS, ON THE HOUSE.' },
    drunks: { moves: [2.6, 0.42], wide: 34, costs: 'hug', says: 'ONE MORE SONG!' },
    band: { moves: [4.4, 0.45], wide: 40, costs: 'bounce', says: 'BOING! A TUBA.' },
    cow: { moves: [4.6, 0.5], wide: 34, costs: 'bounce', says: 'SHE HAS RIGHT OF WAY.' },
    tractor: { moves: [5, 0.44], wide: 56, costs: 'bounce', says: 'MUH 1 WAS HERE FIRST.' },
    grandpa: { moves: [3.4, 0.4], wide: 16, costs: 'bounce', says: 'IS THIS THE LOO?' }
};

/**
 * What stands beside the way: [what, how wide]; `gap` px between two of them. `less`: what is left of it on the short
 * course, for evenings on which more than a handful want to run.
 */
const GAP = 24;
const STRETCHES = [
    { id: 'tent', station: 'wheat', wide: 116, stop: 10, props: [['hearts', 84], ['table', 60], ['almonds', 66], ['photos', 108], ['table', 60], ['candy', 70], ['loo', 50], ['table', 60], ['kiddy', 100]],
        kinds: ['puddle', 'hen', 'drunks', 'crate', 'tray'], less: { props: [0, 1, 3, 6, 8], kinds: 3 } },
    { id: 'lane', station: 'cans', wide: 118, props: [['lottery', 142], ['table', 60], ['shooting', 104], ['fish', 80], ['birch', 30], ['fortune', 74], ['table', 60], ['almonds', 66], ['loo', 50], ['birch', 30]],
        kinds: ['leash', 'tray', 'floss', 'drunks', 'crate'], less: { props: [0, 2, 5, 6, 8], kinds: 3 } },
    { id: 'cows', station: 'sausages', wide: 118, props: [['dung', 92], ['show', 172], ['cows', 96], ['hay', 132], ['birch', 30], ['cows', 96], ['table', 60], ['loo', 50]],
        kinds: ['bale', 'cow', 'goose', 'band', 'puddle'], less: { props: [0, 1, 3, 7], kinds: 3 } },
    { id: 'power', station: 'lukas', wide: 96, stop: 14, props: [['engine', 146], ['birch', 30], ['tractors', 88], ['table', 60], ['hearts', 84], ['harvester', 150], ['loo', 50], ['table', 60]],
        kinds: ['hose', 'tractor', 'rope', 'tray', 'drunks'], less: { props: [0, 2, 3, 6, 7], kinds: 3 } },
    { id: 'dawn', station: 'carousel', wide: 176, props: [['birch', 30], ['van', 198], ['table', 60], ['cows', 96], ['photos', 108], ['van', 198], ['stop', 30]],
        kinds: ['sleeper', 'grandpa', 'goose', 'sleeper', 'crate', 'cow'], less: { props: [1, 2, 3, 6], kinds: 3 } }
];

/** On the children's day: a shorter way, nobody who sways, and the first stall has candy floss. */
const FOR_CHILDREN = [
    { id: 'tent', station: 'candy', wide: 70, stop: 10, props: [['hearts', 84], ['table', 60], ['photos', 108], ['loo', 50], ['kiddy', 100]], kinds: ['puddle', 'hen', 'crate'] },
    { id: 'lane', station: 'cans', wide: 118, props: [['lottery', 142], ['fish', 80], ['fortune', 74], ['birch', 30], ['loo', 50]], kinds: ['leash', 'floss', 'tray'] },
    { id: 'cows', station: 'sausages', wide: 118, props: [['dung', 92], ['show', 172], ['cows', 96], ['loo', 50]], kinds: ['bale', 'cow', 'goose'] },
    { id: 'power', station: 'lukas', wide: 96, stop: 14, props: [['engine', 146], ['tractors', 88], ['almonds', 66], ['loo', 50], ['table', 60]], kinds: ['hose', 'tractor', 'rope'] },
    { id: 'dawn', station: 'carousel', wide: 176, props: [['van', 198], ['birch', 30], ['cows', 96], ['van', 198]], kinds: ['sleeper', 'grandpa', 'goose'] }
];

const FIRST = 84;               // px from the start to the first thing beside the way: until there it is the arch
const CLEAR = 150;              // px without anything in the way after the start and after a station
const APART = 50;               // px between two of them, if they have to make room
const RUN_UP = [52, 100];       // px after a sign without anything to jump over, or one would turn off instead; and for what comes towards one
const FINISH = 150;             // px from the carousel to the line
export const START = 14;        // the middle of the arch at the start; that at the finish stands on the line
const LEG = 46;                 // px from there to its legs
const PLACES = ['geraniums', 'tuba', 'bulldog', 'drum']; // what there is at which sign, if the door is locked (stations/Loo.js)

const mod = (a, b) => ((a % b) + b) % b;

/**
 * One way across the fair.
 *   props     everything that stands beside it, from left to right: { what, x, w }
 *   stations  { id, x: left edge, at: where one stops and the time is taken, from: where the stretch began }
 *   signs     where one can turn off: { from, to, at, place }
 *   heap, lap the dung heap, and px once round it, for every can that has been left standing
 *   poles     where the lamps hang
 *   length    where the finish line is
 */
class Course {
    constructor(short, stretches = STRETCHES) {
        this.short = short;
        this.stretches = stretches.map((one) => (one.less && short ? { ...one, props: one.less.props.map((i) => one.props[i]), kinds: one.kinds.slice(0, one.less.kinds) } : one));
        this.props = [];
        this.stations = [];
        let x = FIRST;
        for (const [n, { props, station, wide, stop = wide / 2 }] of this.stretches.entries()) {
            const from = n ? x : 0;
            for (const [what, w] of props) {
                this.props.push({ what, x: Math.round(x), w });
                x += w + GAP;
            }
            this.stations.push({ id: station, x: Math.round(x), w: wide, at: Math.round(x + stop), from: Math.round(from) });
            x += wide + GAP + 20;
        }
        this.length = this.stations.at(-1).at + FINISH;
        this.signs = this.props.filter(({ what }) => what === 'loo').map(({ x: left, w }, i) => ({ from: left - 14, to: left + w + 14, at: left + w / 2, place: PLACES[i] }));
        const dung = this.props.find(({ what }) => what === 'dung');
        this.heap = { x: dung.x + dung.w / 2, rx: 58, ry: 13 };
        this.lap = Math.round(Math.PI * 2 * Math.sqrt((this.heap.rx ** 2 + this.heap.ry ** 2) / 2));
        this.poles = this.lampPoles();
    }

    station(id) { return this.stations.find((one) => one.id === id); }
    /** The first one, where there is a queue. */
    get queue() { return this.stations[0]; }

    /** What there is for whoever cannot wait any longer: always what comes next. */
    placeNear(x) { return (this.signs.find(({ to }) => to > x) ?? this.signs.at(-1)).place; }

    /** In the gaps, so that no pole comes out of a roof or from under a cart; at both ends they hang from the arch. */
    lampPoles() {
        const { length } = this;
        const all = [...this.props, ...this.stations].sort((a, b) => a.x - b.x);
        const gaps = all.slice(0, -1).map(({ x, w }, i) => Math.round((x + w + all[i + 1].x) / 2));
        const list = [-310, -170, START - LEG, START + LEG];
        for (const [i, x] of gaps.entries()) {
            const next = gaps[i + 1] ?? length - LEG;
            if (x - list.at(-1) > 84) list.push(x);
            else if (next - list.at(-1) > 230 && x - list.at(-2) <= 230) list[list.length - 1] = x; // rather this one than both
            else if (next - list.at(-1) > 262) list.push(x);
        }
        return [...list, length - LEG, length + LEG, length + 174, length + 302, length + 430];
    }

    /**
     * What is in the way tonight.
     * @param {() => number} random
     * @returns {object[]} { id, kind, x, w, phase }: from left to right
     */
    obstacles(random) {
        const list = [];
        this.stations.forEach(({ from, at }, n) => {
            const kinds = [...this.stretches[n].kinds];
            const room = (at - 70 - from - CLEAR) / kinds.length;
            for (let i = kinds.length - 1; i > 1; i--) { // shuffled, but never the same twice in a row; the first one is what the stretch is about
                const j = 1 + Math.floor(random() * i);
                [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
            }
            for (let i = 1; i < kinds.length - 1; i++) if (kinds[i] === kinds[i - 1]) [kinds[i], kinds[i + 1]] = [kinds[i + 1], kinds[i]];
            const there = kinds.map((kind, i) => ({ kind, x: Math.round(from + CLEAR + room * (i + 0.25 + random() * 0.3)), w: KINDS[kind].wide, phase: random() }));
            // B is for turning off at a sign, so there is nothing to jump over; and whoever has to make room for that does
            const sign = this.signs.find(({ at: where }) => where > from && where < at);
            if (sign) {
                let edge = sign.from - 12;
                for (const one of there.filter(({ x }) => x < sign.at).reverse()) {
                    one.x = Math.min(one.x, Math.floor(edge - one.w / 2));
                    edge = one.x - one.w / 2 - APART;
                }
                edge = sign.to;
                for (const one of there.filter(({ x }) => x >= sign.at)) {
                    const { low, comes } = KINDS[one.kind];
                    one.x = Math.max(one.x, Math.ceil(edge + one.w / 2), Math.ceil(sign.to + (low ? RUN_UP[comes ? 1 : 0] : 12) + one.w / 2));
                    edge = one.x + one.w / 2 + APART;
                }
            }
            for (const one of there) list.push({ id: list.length, ...one });
        });
        return list;
    }
}
export const LONG = new Course(false);
export const SHORT = new Course(true);
export const KIDS = new Course(true, FOR_CHILDREN);
/** From so many players on it is the short one: by then the first of them has been asleep for a while. */
export const MANY = 5;
export const metres = (px) => Math.max(0, Math.round(px / PER_METRE));

/** Where it is `t` s after the start: some of them come towards the runner once he is near enough (`seen`: s since then). */
export const placeOf = ({ kind, x }, seen = 0) => x - (KINDS[kind].comes ?? 0) * Math.max(0, seen);

/**
 * How far through its round something that moves is: 0..1, and it is in the way from 0 to the second number of
 * `moves`. For the drawing as well, so nobody runs into anything that is not there.
 */
export function roundOf({ kind, phase }, t) {
    const { moves } = KINDS[kind];
    return moves ? mod(t / moves[0] + phase, 1) : 0;
}
export const blocks = (obstacle, t) => { const { moves } = KINDS[obstacle.kind]; return !moves || roundOf(obstacle, t) < moves[1]; };
/** s until the way is free, 0 if it is. */
export const waitFor = (obstacle, t) => { const { moves } = KINDS[obstacle.kind]; return moves && blocks(obstacle, t) ? (moves[1] - roundOf(obstacle, t)) * moves[0] : 0; };

/** Always the same "chance" for a seed: so everybody of one evening meets the same drunks. */
export function dice(seed) {
    let n = 0;
    return () => grainAt(seed + n * 1.37, 7.1 * ++n + seed * 0.31);
}
