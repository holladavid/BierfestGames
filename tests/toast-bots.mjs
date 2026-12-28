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
    first: { sees: [1.02, 0.24], mixes: 0.14, twins: 0.3, falls: 0.32, slow: 0.42 },
    guest: { sees: [0.78, 0.17], mixes: 0.07, twins: 0.2, falls: 0.18, slow: 0.3 },
    regular: { sees: [0.6, 0.11], mixes: 0.03, twins: 0.1, falls: 0.08, slow: 0.2 },
    champion: { sees: [0.47, 0.07], mixes: 0.012, twins: 0.045, falls: 0.02, slow: 0.13 }
};
export const LEVELS = Object.keys(SKILLS);

/** Two thumbs for one toast after the other: call it once a frame, it says what is down. */
export function thumbs(skill, dice) {
    const { sees, mixes, twins, falls, slow } = SKILLS[skill];
    const bell = () => (dice() + dice() + dice() + dice() - 2) * 1.73;
    let toast = null;
    let plan = null;
    let feint = null;
    let slips = false;
    return (now) => {
        if (now !== toast) {
            [toast, feint] = [now, null];
            const wrong = dice() < (now.plan.mats.some(({ vessel }) => !vessel) ? twins : mixes);
            plan = { at: Math.max(0.24, sees[0] + bell() * sees[1]), side: wrong ? 1 - now.plan.side : now.plan.side };
        }
        if (now.does === DOES.LURK) {
            if (now.feint && now.feint !== feint) slips = dice() < falls;
            feint = now.feint;
            const taps = Boolean(feint && slips && now.quiet - feint.at > sees[0] * 0.7 && now.quiet - feint.at < sees[0] * 0.7 + 0.1);
            return [taps, false];
        }
        if (now.does === DOES.CALL) return now.age >= plan.at ? [plan.side === 0, plan.side === 1] : [false, false];
        if (now.does === DOES.DRINK) return [plan.side === 0 && now.plan.side === 0 ? true : now.age >= slow, false];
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
