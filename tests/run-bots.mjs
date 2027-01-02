// Legs and eyes for the Fair Run, from somebody who has never run for anything to somebody who runs for everything.
import { DOES } from '../js/disciplines/fair-run/Runner.js';
import { KINDS, RUNS, blocks } from '../js/disciplines/fair-run/course.js';
import { PYRAMID } from '../js/disciplines/fair-run/stations/Alley.js';
import { HOT } from '../js/disciplines/fair-run/stations/Grill.js';
import { WARNS } from '../js/disciplines/fair-run/stations/Loo.js';
import { BAR, SURGES, TOWERS } from '../js/disciplines/fair-run/stations/Ride.js';
import { ROOM } from '../js/disciplines/fair-run/stations/Wheat.js';

const SKILLS = {
    // `dares`: how close to the foam; `chews`: s after the last bite, and how unevenly; `nerve`: whether they go on until somebody really comes
    first: { dares: 0.5, chews: [0.2, 0.24], nerve: 0.3, late: 0.16, misses: 0.24, heart: 1.05, gaps: 0.35, ducks: 0.4, slow: 0.34, shaky: 0.13, aims: 22, waits: 1, long: 0.5, sleeps: 0.22 },
    guest: { dares: 0.5, chews: [0.13, 0.14], nerve: 0.5, late: 0.1, misses: 0.12, heart: 0.9, gaps: 0.6, ducks: 0.7, slow: 0.26, shaky: 0.075, aims: 13, waits: 1.4, long: 0.5, sleeps: 0.1 },
    regular: { dares: 0.66, chews: [0.09, 0.09], nerve: 0.75, late: 0.06, misses: 0.05, heart: 0.93, gaps: 0.8, ducks: 0.9, slow: 0.2, shaky: 0.045, aims: 9, waits: 1.8, long: 0.5, plans: 350, sleeps: 0.05 },
    champion: { dares: 0.76, chews: [0.055, 0.05], nerve: 1, late: 0.03, misses: 0.015, heart: 0.97, gaps: 0.96, ducks: 1, slow: 0.16, shaky: 0.025, aims: 9, waits: 2.4, long: 0.5, plans: 700, sleeps: 0.01 }
};
export const LEVELS = Object.keys(SKILLS);

/** What two thumbs do at a station; `slow`: s until they see something, `shaky`, `aims` (px): how exact they are. */
function hands({ slow, shaky, aims, waits, long, sleeps, dares, chews, nerve }, dice, sausage) {
    const mind = { since: null, what: null, off: 0, down: false, stroke: -1, wants: null, saw: [], beats: new Map() };
    const tap = (now) => { mind.down = now && !mind.down; return mind.down; };
    const sees = (what, time) => { // how long ago has it become like that
        if (mind.what !== what) Object.assign(mind, { what, since: time, off: (dice() - 0.5) * 2 });
        return time - mind.since;
    };
    return ({ time, pulse, station: { id, rules } }) => {
        const none = { runs: false, jumps: false };
        if (rules.phase === 'QUEUE') return { ...none, runs: tap(!rules.passing && !rules.stunned && sees(`${rules.guest.does}${rules.passed}`, time) > slow && rules.guest.does === 'away') };
        if (id === 'candy') {
            if (rules.eats) return { ...none, runs: Math.floor(time * (3.2 + 0.8 / slow)) % 2 === 0 };
            if (sees(`tuft${rules.cloud}${rules.slips}`, time) === 0) mind.wants = (dice() + dice() - 1) * shaky * 1.1; // of a round: where they think the stick is
            return { ...none, runs: tap(!rules.stunned && rules.at > mind.wants && rules.at < 0.3) };
        }
        if (id === 'wheat') {
            if (sees(Math.floor(time * 3), time) === 0) mind.wants = ROOM * dares + mind.off * shaky * 1.1;
            return { ...none, runs: !rules.stunned && rules.tilt - rules.need < mind.wants };
        }
        if (id === 'loo') {
            if (rules.phase !== 'SPOT') return { ...none, runs: Math.floor(time * (3.2 + 0.8 / slow)) % 2 === 0 }; // thumbs are as fast as eyes
            const since = sees(rules.guard.does, time);
            const seen = since > slow * 0.75 ? rules.guard.does : { away: 'looks', comes: 'away', looks: 'comes' }[rules.guard.does];
            const dares = rules.flows && rules.guard.does === 'comes' && since < (WARNS - 0.07) * nerve; // it takes them a moment to look round
            return { ...none, runs: (seen === 'away' || dares) && !rules.stunned };
        }
        if (id === 'carousel') { // it has heard a waltz before, more or less
            const next = (list, done) => { const i = done.indexOf(null); return i < 0 ? null : { i, at: list[i] * BAR }; };
            const hits = (what, one) => { // when it presses, it makes up its mind once for each
                if (!one) return false;
                const key = `${what}${one.i}`;
                if (!mind.beats.has(key)) mind.beats.set(key, dice() < sleeps ? Infinity : one.at + (dice() + dice() - 1) * shaky * 2.4 + shaky * 0.3);
                return rules.age >= mind.beats.get(key);
            };
            return { runs: tap(hits('tower', next(TOWERS, rules.seen))), jumps: hits('surge', next(SURGES, rules.gulped)) && Math.floor(rules.age * 60) % 2 === 0 };
        }
        if (id === 'cans') {
            const { aim, stands } = rules;
            const low = [0, 1, 2].filter((i) => stands[i]);
            const goal = low.length === 3 ? [-9.5, 10] : low.includes(1) && low.length === 2 ? [(PYRAMID[low[0]][0] + PYRAMID[low[1]][0]) / 2, 10] : low.length ? PYRAMID[low[0]] : [0, 30];
            mind.saw.push(aim); // eyes and thumbs are a little behind
            const seen = mind.saw[Math.max(0, mind.saw.length - 1 - Math.round(slow * 14))];
            const far = Math.hypot(seen.x - goal[0], seen.y - goal[1]);
            return { ...none, runs: tap(!rules.ball && !rules.waits && (far < aims || sees(rules.balls, time) > waits)) };
        }
        if (id === 'sausages') {
            if (!rules.kind) return rules.age > slow + 0.3 ? ((sausage ?? (dice() < long ? 'long' : 'short')) === 'short' ? { runs: true, jumps: false } : { runs: false, jumps: true }) : none;
            const steams = rules.heat > HOT + mind.off * shaky;
            const since = sees(`${rules.eaten}${rules.busy}${steams}`, time);
            if (steams) return { runs: false, jumps: tap(since > slow * 0.3 && !rules.chewing && !rules.busy) };
            if (since === 0) mind.wants = (rules.busy ? 0.3 : 0) + rules.chewing + rules.blowing + chews[0] + (dice() + dice() - 1) * chews[1]; // it is a rhythm, and one hears it more or less
            return { runs: tap(!rules.busy && since > mind.wants), jumps: false };
        }
        if (rules.does === 'READY') { if (mind.stroke !== rules.strokes) { mind.stroke = rules.strokes; mind.wants = 0.61 + (dice() + dice() - 1) * (shaky * 1.6 + 0.02); } return { ...none, runs: tap(true) }; }
        void pulse;
        return { ...none, runs: rules.does === 'RAISES' && rules.raised < mind.wants };
    };
}

/** Call it once a frame with a Runner: { runs, jumps }. `heart`: the pulse at which it takes a rest; `sausage`: which one it always takes; `loo`: the numbers of the signs at which it turns off. */
export function legs(skill, dice, { sausage = null, loo = null } = {}) {
    const { late, misses, heart, gaps, ducks, plans = 0 } = SKILLS[skill]; // `plans`: px before the high striker from which on it takes no more rests
    const atStation = hands(SKILLS[skill], dice, sausage);
    const minds = new Map(); // what it will do about each of them
    let rests = false;
    const turns = loo ?? (dice() < 0.5 ? [2] : [3]); // the signs at which it would turn off
    let frames = 0; // a thumb goes up and down frame by frame. By the clock it would never move on a machine that only manages every other frame
    return (runner) => {
        const taps = frames++ % 2 === 0;
        if (runner.does === DOES.STOPS) return atStation(runner);
        const n = runner.course.signs.findIndex(({ from, to }) => runner.x > from + 8 && runner.x < to);
        if (n >= 0 && runner.sign && (turns.includes(n + 1) || (n >= 1 && runner.presses && turns.length && skill !== 'first'))) return { runs: true, jumps: taps };
        const ahead = runner.course.station('lukas').at - runner.x;
        if (runner.pulse > heart) rests = true;
        else if (runner.pulse < 0.35 || (ahead > 0 && ahead < plans)) rests = false;
        const i = runner.way.findIndex((one, n) => runner.met[n] === null && runner.at(n) + one.w / 2 > runner.x);
        if (i < 0) return { runs: !rests, jumps: false };
        const one = runner.way[i];
        const kind = KINDS[one.kind];
        if (!minds.has(i)) minds.set(i, { sleeps: dice() < misses, off: (dice() - 0.4) * late * 2, careful: dice() < (kind.high ? ducks : gaps) });
        const mind = minds.get(i);
        const gap = runner.at(i) - one.w / 2 - runner.x - 7;
        const speed = Math.max(20, runner.speed + (kind.comes ?? 0));
        if (kind.low) {
            const jump = 0.13 + mind.off; // s before
            return { runs: !rests, jumps: !mind.sleeps && gap / speed < jump && gap > -4 && !runner.flies && taps };
        }
        if (!mind.careful) return { runs: !rests, jumps: false };
        if (kind.high) return { runs: !rests && gap > 44, jumps: false };
        const arrives = runner.time + Math.max(0, gap) / RUNS;
        const leaves = arrives + (one.w + 14) / RUNS;
        const free = [arrives, (arrives + leaves) / 2, leaves].every((t) => !blocks(one, t + mind.off));
        return { runs: !rests && (free || gap > 70), jumps: false };
    };
}
