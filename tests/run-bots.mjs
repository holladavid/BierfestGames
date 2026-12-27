// Legs and eyes for the Fair Run, from somebody who has never run for anything to somebody who runs for everything.
import { KINDS, RUNS, blocks } from '../js/disciplines/fair-run/course.js';

const SKILLS = {
    first: { late: 0.16, misses: 0.24, heart: 1.05, gaps: 0.35, ducks: 0.4 },
    guest: { late: 0.1, misses: 0.12, heart: 0.9, gaps: 0.6, ducks: 0.7 },
    regular: { late: 0.06, misses: 0.05, heart: 0.93, gaps: 0.8, ducks: 0.9 },
    champion: { late: 0.03, misses: 0.015, heart: 0.97, gaps: 0.96, ducks: 1 }
};
export const LEVELS = Object.keys(SKILLS);

/** Call it once a frame with a Runner: { runs, jumps }. `heart`: the pulse at which it takes a rest. */
export function legs(skill, dice) {
    const { late, misses, heart, gaps, ducks } = SKILLS[skill];
    const minds = new Map(); // what it will do about each of them
    let rests = false;
    return (runner) => {
        if (runner.pulse > heart) rests = true;
        else if (runner.pulse < 0.35) rests = false;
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
            return { runs: !rests, jumps: !mind.sleeps && gap / speed < jump && gap > -4 && !runner.flies && Math.floor(runner.time * 60) % 2 === 0 };
        }
        if (!mind.careful) return { runs: !rests, jumps: false };
        if (kind.high) return { runs: !rests && gap > 44, jumps: false };
        const arrives = runner.time + Math.max(0, gap) / RUNS;
        const leaves = arrives + (one.w + 14) / RUNS;
        const free = [arrives, (arrives + leaves) / 2, leaves].every((t) => !blocks(one, t + mind.off));
        return { runs: !rests && (free || gap > 70), jumps: false };
    };
}
