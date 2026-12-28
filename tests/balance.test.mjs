/**
 * No figure may be the obvious choice. Bots of four skill levels drink with each trick;
 * the score the judges give them must stay close to drinking without one.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import DisciplineRunner from '../js/disciplines/DisciplineRunner.js';
import chugSiphon from '../js/disciplines/chug-siphon/index.js';
import ScoringScreen from '../js/ui/ScoringScreen.js';
import { MEN } from '../js/shared/athlete/looks.js';
import { seeded, throat } from './bots.mjs';
import { SLOW } from './slow.mjs';

const synth = new Proxy({}, { get: (_, key) => (key === 'ctx' ? null : () => {}) });
const RUNS = 200;
const IDLE = { isPressed: () => false, isJustPressed: () => false };

/** A whole turn of one bot; returns the judges' final score. */
function turn(look, level, seed) {
    const runner = new DisciplineRunner({ synth });
    runner.start(chugSiphon, { id: 'p', name: 'BOT', promille: 0, look });
    runner.startCountdown();
    const bot = throat(level, seeded(seed * 7919));
    for (let frame = 0; frame < 60 * 90 && runner.phase !== 'FINISHED'; frame++) {
        runner.update(1 / 60, runner.phase === 'PLAYING' ? bot(runner.run) : IDLE);
    }
    assert.equal(runner.phase, 'FINISHED');
    return ScoringScreen.evaluate({ ...runner.result, player_bac: 0 }).finalScore;
}

function average(look, level) {
    const random = Math.random;
    let sum = 0;
    try {
        for (let seed = 1; seed <= RUNS; seed++) {
            Math.random = seeded(seed);
            sum += turn(look, level, seed);
        }
    } finally {
        Math.random = random;
    }
    return sum / RUNS;
}

// how far a trick may move the average score: [worst, best]
const LIMITS = { champion: [-0.35, 0.2], regular: [-0.25, 0.6], guest: [0, 0.6], first: [-0.1, 1.1] };

for (const [level, [worst, best]] of Object.entries(LIMITS)) {
    test(`${level} players: every trick stays within ${worst} and +${best} points`, SLOW, () => {
        const plain = average(undefined, level);
        for (const { perk, id } of MEN) {
            const gain = average(id, level) - plain;
            assert.ok(gain >= worst - 0.001 && gain <= best + 0.001, `${perk}: ${gain.toFixed(2)}`);
        }
    });
}
