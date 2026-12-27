/** Players for Bottle Caps who are as good as people are, and a table for them (bottle-caps.test.mjs, caps-balance.test.mjs). */
import DisciplineRunner from '../js/disciplines/DisciplineRunner.js';
import bottleCaps from '../js/disciplines/bottle-caps/index.js';
import { MATS, START } from '../js/disciplines/bottle-caps/Table.js';
import { seeded } from './bots.mjs';

const DT = 1 / 60;
const synth = new Proxy({}, { get: (_, key) => (key === 'ctx' ? null : () => {}) });

const ERRORS = { first: [0.11, 0.16], guest: [0.07, 0.1], champion: [0.02, 0.03] }; // s: direction, strength

/** Presses like somebody of that level; `dice` for the hand. */
export function thumb(level, dice) {
    const [aims, bends] = ERRORS[level];
    const gauss = () => Math.sqrt(-2 * Math.log(1 - dice())) * Math.cos(2 * Math.PI * dice());
    let turn = null;
    let plan = null;
    return (run) => {
        if (run.phase !== 'AIM') return [];
        const go = `${run.turn} ${run.finger.led}`; // an angel gives a second one
        if (turn !== go) {
            turn = go;
            const goals = level === 'champion' ? [4, 5] : level === 'guest' ? [2, 3] : [0, 1, 2, 3, 4, 5];
            const mat = MATS[goals[Math.floor(dice() * goals.length)]];
            plan = { angle: Math.atan2(mat.x, mat.z - START), metres: Math.hypot(mat.x, mat.z - START), late: Math.abs(gauss()) * aims, off: gauss() * bends, press: null };
        }
        const { finger } = run;
        if (plan.press === null && run.age > 0.2 && (Math.abs(finger.angle - plan.angle) < 0.02 || run.age > 4)) plan.press = run.age + plan.late;
        const held = plan.press !== null && run.age >= plan.press && (finger.locked === null || finger.metres < plan.metres + plan.off * 1.67 * finger.pace);
        return held ? ['BUTTON_A'] : [];
    };
}

/** A whole turn at Bottle Caps; a look that is null plays without a trick. */
export function evening(looks, { levels = looks.map(() => 'guest'), seed = 1, records, musicPlayer = null, watch = () => {} } = {}) {
    const runner = new DisciplineRunner({ synth, records, musicPlayer });
    const players = looks.map((look, i) => ({ id: `p${i}`, name: `P${i}`, look, sponsor: null, promille: 0 }));
    const random = Math.random;
    Math.random = seeded(seed);
    try {
        runner.start(bottleCaps, players, 4);
        const { run } = runner;
        const thumbs = levels.map((level, i) => thumb(level, seeded(seed * 100 + i)));
        let was = [];
        const frame = (now) => {
            runner.update(DT, { isPressed: (key) => now.includes(key), isJustPressed: (key) => now.includes(key) && !was.includes(key) });
            was = now;
        };
        for (let t = 0; t < 0.5; t += DT) frame([]);
        frame(['START']);
        for (let t = 0; t < 400 && runner.phase === 'PLAYING'; t += DT) {
            frame(run.phase === 'RITUAL' && Math.floor(t * 10) % 4 === 0 ? ['BUTTON_A'] : thumbs[run.current](run));
            watch(runner, run);
        }
    } finally { Math.random = random; }
    return runner;
}
