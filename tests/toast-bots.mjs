// Eyes and thumbs for Table Four, from somebody who has never been abroad to somebody who drives the bus.
import DisciplineRunner from '../js/disciplines/DisciplineRunner.js';
import tableFour from '../js/disciplines/table-four/index.js';
import { DOES } from '../js/disciplines/table-four/Toast.js';
import { seeded } from './bots.mjs';

const DT = 1 / 60;
const silent = new Proxy({}, { get: (_, key) => (key === 'ctx' ? null : () => {}) });

const SKILLS = {
    // `sees`: s from the call to the answer, and how unevenly; `mixes`: how often it is the wrong mat, `twins`: if they look the same;
    // `falls`: how often for a feint; `slow`: s until the thumb is on A again
    // `gold`: s until a golden barrel has been noticed, and how unevenly; `forgets`: how often it has not; `counts`: s that they are
    // off the beat; `both`: s until the second thumb is there as well
    first: { sees: [1.02, 0.24], mixes: 0.14, twins: 0.3, falls: 0.32, slow: 0.42, gold: [0.42, 0.1], forgets: 0.22, counts: 0.15, both: 0.9 },
    guest: { sees: [0.78, 0.17], mixes: 0.07, twins: 0.2, falls: 0.18, slow: 0.3, gold: [0.35, 0.07], forgets: 0.1, counts: 0.1, both: 0.45 },
    regular: { sees: [0.6, 0.11], mixes: 0.03, twins: 0.1, falls: 0.08, slow: 0.2, gold: [0.29, 0.045], forgets: 0.03, counts: 0.06, both: 0.2 },
    champion: { sees: [0.47, 0.07], mixes: 0.012, twins: 0.045, falls: 0.02, slow: 0.13, gold: [0.24, 0.03], forgets: 0.01, counts: 0.035, both: 0.08 }
};
export const LEVELS = Object.keys(SKILLS);

/** Two thumbs for one toast after the other: call it once a frame, it says what is down. */
export function thumbs(skill, dice) {
    const { sees, mixes, twins, falls, slow, gold, forgets, counts, both } = SKILLS[skill];
    const bell = () => (dice() + dice() + dice() + dice() - 2) * 1.73;
    let toast = null;
    let plan = null;
    let feint = null;
    let slips = false;
    let moment = null;  // the golden one, and when it is answered
    let again = 0;      // s until the thumb is down again after one that wanted it off
    let last = 0;
    return (now) => {
        if (now !== toast) {
            [toast, feint, moment, again] = [now, null, null, 0];
            const wrong = dice() < (now.plan.mats.some(({ vessel }) => !vessel) ? twins : mixes);
            plan = { at: Math.max(0.24, sees[0] + bell() * sees[1]), wrong, side: 0, do: (now.custom.counts?.at(-1) ?? 0) + 0.02 + bell() * counts };
        }
        const dt = Math.max(0, now.clock - last);
        last = now.clock;
        if (now.does === DOES.LURK) {
            if (now.feint && now.feint !== feint) slips = dice() < falls;
            feint = now.feint;
            const taps = Boolean(feint && slips && now.quiet - feint.at > sees[0] * 0.7 && now.quiet - feint.at < sees[0] * 0.7 + 0.1);
            return [taps, false];
        }
        if (now.does === DOES.CALL) {
            if (now.asleep) return [false, false];
            plan.side = plan.wrong ? 1 - now.plan.side : now.plan.side; // a hiccup may have changed it
            const at = now.anything ? plan.at * 0.75 : Math.max(plan.at, now.hops + sees[0] * 0.35); // they have read it on its way
            return now.age >= at ? [plan.side === 0, plan.side === 1] : [false, false];
        }
        if (now.does === DOES.CLINK && now.custom.counts) return [false, now.age >= plan.do && now.age < plan.do + 0.1]; // they have heard it before
        if (now.does === DOES.DRINK || now.does === DOES.LOOK) {
            if (now.moment && now.moment !== moment?.of) moment = { of: now.moment, at: dice() < forgets ? Infinity : Math.max(0.16, gold[0] + bell() * gold[1]) };
            const acts = now.moment && now.moment.age >= moment.at;
            if (acts && now.moment.up) again = 0.12 + slow * 0.5;
            again = Math.max(0, again - dt);
            const a = !(acts && now.moment.up) && !again && (plan.side === 0 && now.plan.side === 0 ? true : now.age >= slow);
            const b = now.custom.hands === 2 ? !(acts && now.moment.up) && now.age >= both : Boolean(acts && now.moment.thumb === 1);
            return [a, b];
        }
        return [plan.side === 0, false];
    };
}

/** A whole turn at Table Four, cards included. `watch` sees every frame. */
export function evening(looks, { levels = looks.map(() => 'guest'), promille = 0, seed = 1, synth = silent, records, musicPlayer = null, watch = () => {} } = {}) {
    const runner = new DisciplineRunner({ synth, records, musicPlayer });
    const players = looks.map((look, i) => ({ id: `p${i}`, name: `P${i}`, look, sponsor: null, promille }));
    const random = Math.random;
    Math.random = seeded(seed);
    try {
        runner.start(tableFour, players, 3);
        const { run } = runner;
        const bots = levels.map((level, i) => thumbs(level, seeded(seed * 100 + i)));
        let was = [];
        const frame = (now) => {
            runner.update(DT, { isPressed: (key) => now.includes(key), isJustPressed: (key) => now.includes(key) && !was.includes(key) });
            was = now;
        };
        for (let t = 0; t < 0.5; t += DT) frame([]);
        frame(['START']);
        for (runner.took = 0; runner.took < 500 && runner.phase === 'PLAYING'; runner.took += DT) {
            const [a, b] = run.phase === 'TOAST' && run.toast ? bots[run.current](run.toast) : [run.phase === 'RITUAL' && run.age > 0.5, false];
            frame([a && 'BUTTON_A', b && 'BUTTON_B'].filter(Boolean));
            watch(runner, run);
        }
    } finally { Math.random = random; }
    return runner;
}
