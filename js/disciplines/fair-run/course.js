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
 * blame. `wide`: px, `costs`: what happens then (Runner.js), `comes`: px a second towards the runner.
 * moves: [s for one round, how much of it (0..1) it is in the way].
 */
export const KINDS = {
    puddle: { low: true, wide: 28, costs: 'slide', says: 'SLIPPERY WHEN GOLDEN!' },
    hen: { low: true, wide: 12, costs: 'fall', says: 'THE HEN IS FINE.' },
    crate: { low: true, wide: 18, costs: 'fall', says: 'EMPTIES!' },
    leash: { low: true, wide: 32, costs: 'fall', says: 'WALDI! HEEL!' },
    floss: { low: true, wide: 16, costs: 'sticks', says: 'STICKY!' },
    bale: { low: true, wide: 26, costs: 'fall', says: 'SOFT, AT LEAST.' },
    goose: { low: true, wide: 14, costs: 'fall', comes: 34, says: 'THE GOOSE IS NOT SORRY.' },
    rope: { low: true, wide: 10, costs: 'fall', says: 'LET GO, LOWER VILLAGE!' },
    hose: { low: true, wide: 12, costs: 'slide', says: 'THERE IS THE HOSE!' },
    sleeper: { low: true, wide: 30, costs: 'fall', says: 'SHHH! HE SLEEPS.' },
    tray: { high: true, wide: 14, costs: 'foam', comes: 26, says: 'FIVE MASS, ON THE HOUSE.' },
    drunks: { moves: [2.6, 0.42], wide: 34, costs: 'hug', says: 'ONE MORE SONG!' },
    band: { moves: [4.4, 0.45], wide: 40, costs: 'bounce', says: 'BOING! A TUBA.' },
    cow: { moves: [4.6, 0.5], wide: 34, costs: 'bounce', says: 'SHE HAS RIGHT OF WAY.' },
    tractor: { moves: [5, 0.44], wide: 56, costs: 'bounce', says: 'MUH 1 WAS HERE FIRST.' },
    grandpa: { moves: [3.4, 0.4], wide: 16, costs: 'bounce', says: 'IS THIS THE LOO?' }
};

/** What stands beside the way: [what, how wide]; `gap` px between two of them. */
const GAP = 24;
const STRETCHES = [
    { id: 'tent', station: 'wheat', wide: 116, stop: 10, props: [['birch', 30], ['hearts', 84], ['table', 60], ['almonds', 66], ['photos', 108], ['table', 60], ['candy', 70], ['loo', 50], ['table', 60], ['kiddy', 100]],
        kinds: ['puddle', 'hen', 'drunks', 'crate', 'tray'] },
    { id: 'lane', station: 'cans', wide: 118, props: [['lottery', 142], ['table', 60], ['shooting', 104], ['fish', 80], ['birch', 30], ['fortune', 74], ['table', 60], ['almonds', 66], ['loo', 50], ['birch', 30]],
        kinds: ['leash', 'tray', 'floss', 'drunks', 'crate'] },
    { id: 'cows', station: 'sausages', wide: 118, props: [['dung', 92], ['show', 172], ['cows', 96], ['hay', 132], ['birch', 30], ['cows', 96], ['table', 60], ['loo', 50]],
        kinds: ['bale', 'cow', 'goose', 'band', 'puddle'] },
    { id: 'power', station: 'lukas', wide: 96, stop: 14, props: [['engine', 146], ['birch', 30], ['tractors', 88], ['table', 60], ['hearts', 84], ['harvester', 150], ['loo', 50], ['table', 60]],
        kinds: ['hose', 'tractor', 'rope', 'tray', 'drunks'] },
    { id: 'dawn', station: 'carousel', wide: 176, props: [['birch', 30], ['van', 198], ['table', 60], ['cows', 96], ['photos', 108], ['van', 198], ['birch', 30]],
        kinds: ['sleeper', 'grandpa', 'goose', 'sleeper', 'crate', 'cow'] }
];

const FIRST = 40;               // px from the start to the first thing beside the way
const CLEAR = 150;              // px without anything in the way after the start and after a station
const APART = 50;               // px between two of them, if they have to make room
const FINISH = 150;             // px from the carousel to the line

/** Everything that stands beside the way, from left to right, and where the stretches begin and the stations are. */
export const PROPS = [];
export const STATIONS = [];     // { id, x: left edge, at: where one stops and the time is taken, from: where the stretch began }
{
    let x = FIRST;
    for (const [n, { props, station, wide, stop = wide / 2 }] of STRETCHES.entries()) {
        const from = n ? x : 0;
        for (const [what, w] of props) {
            PROPS.push({ what, x: Math.round(x), w });
            x += w + GAP;
        }
        STATIONS.push({ id: station, x: Math.round(x), w: wide, at: Math.round(x + stop), from: Math.round(from) });
        x += wide + GAP + 20;
    }
}
/** The signs at which one can turn off: [from, to] px, and what stands about where one ends up. */
export const SIGNS = PROPS.filter(({ what }) => what === 'loo').map(({ x, w }, i) => ({ from: x - 14, to: x + w + 14, at: x + w / 2, place: ['geraniums', 'tuba', 'bulldog', 'drum'][i] }));
/** What there is for whoever cannot wait any longer: always what comes next. */
export const placeNear = (x) => (SIGNS.find(({ to }) => to > x) ?? SIGNS.at(-1)).place;

/** Round this one runs for every can that has been left standing. */
export const HEAP = (() => { const { x, w } = PROPS.find(({ what }) => what === 'dung'); return { x: x + w / 2, rx: 58, ry: 13 }; })();
export const LAP = Math.round(Math.PI * 2 * Math.sqrt((HEAP.rx ** 2 + HEAP.ry ** 2) / 2)); // px, once round
export const LENGTH = STATIONS.at(-1).at + FINISH; // the finish line
export const metres = (px) => Math.max(0, Math.round(px / PER_METRE));

const mod = (a, b) => ((a % b) + b) % b;

/**
 * What is in the way tonight.
 * @param {() => number} random
 * @returns {object[]} { id, kind, x, w, phase }: from left to right
 */
export function obstacles(random) {
    const list = [];
    STATIONS.forEach(({ from, at }, n) => {
        const kinds = [...STRETCHES[n].kinds];
        const room = (at - 70 - from - CLEAR) / kinds.length;
        for (let i = kinds.length - 1; i > 1; i--) { // shuffled, but never the same twice in a row; the first one is what the stretch is about
            const j = 1 + Math.floor(random() * i);
            [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
        }
        for (let i = 1; i < kinds.length - 1; i++) if (kinds[i] === kinds[i - 1]) [kinds[i], kinds[i + 1]] = [kinds[i + 1], kinds[i]];
        const there = kinds.map((kind, i) => ({ kind, x: Math.round(from + CLEAR + room * (i + 0.25 + random() * 0.3)), w: KINDS[kind].wide, phase: random() }));
        // B is for turning off at a sign, so there is nothing to jump over; and whoever has to make room for that does
        const sign = SIGNS.find(({ at: where }) => where > from && where < at);
        if (sign) {
            let edge = sign.from - 12;
            for (const one of there.filter(({ x }) => x < sign.at).reverse()) {
                one.x = Math.min(one.x, Math.floor(edge - one.w / 2));
                edge = one.x - one.w / 2 - APART;
            }
            edge = sign.to + 12;
            for (const one of there.filter(({ x }) => x >= sign.at)) {
                one.x = Math.max(one.x, Math.ceil(edge + one.w / 2));
                edge = one.x + one.w / 2 + APART;
            }
        }
        for (const one of there) list.push({ id: list.length, ...one });
    });
    return list;
}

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
