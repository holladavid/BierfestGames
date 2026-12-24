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

const synth = new Proxy({}, { get: (_, key) => (key === 'ctx' ? null : () => {}) });
const RUNS = 150;
// seconds to react to the green bar, chance per gulp to tap too early
const LEVELS = { pro: [0.05, 0], good: [0.1, 0.03], average: [0.15, 0.07], casual: [0.22, 0.13] };

function seeded(seed) {
    return () => {
        seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** A whole turn of one bot; returns the judges' final score. */
function turn(look, [reaction, clumsy], seed) {
    const dice = seeded(seed * 7 + 1);
    const runner = new DisciplineRunner({ synth });
    runner.start(chugSiphon, { id: 'p', name: 'BOT', promille: 0, look });
    let waited = 0;
    let gulp = -1;
    let early = false;
    let wakes = null;
    for (let frame = 0; frame < 60 * 60 && runner.phase !== 'FINISHED'; frame++) {
        const { run } = runner;
        let press = null;
        if (runner.phase === 'INTRO' && runner.actionLock <= 0) press = 'START';
        else if (runner.phase === 'PLAYING' && run.napTimer > 0) {
            wakes ??= dice() < clumsy * 2; // did not notice the snoring
            if (wakes && run.napTimer < 0.7) press = run.expectedButton;
        } else if (runner.phase === 'PLAYING' && run.chokeTimer <= 0) {
            if (gulp !== run.gulpCount) {
                gulp = run.gulpCount;
                early = dice() < clumsy;
            }
            const green = run.swallowTimer <= 0 || run.getSwallowProgress() >= run.holdRatio;
            if (green) {
                waited += 1 / 60;
                if (waited >= reaction) {
                    press = run.expectedButton;
                    waited = 0;
                }
            } else {
                waited = 0;
                if (early && run.getSwallowProgress() >= run.holdRatio * 0.75) {
                    press = run.expectedButton;
                    early = false;
                }
            }
        }
        runner.update(1 / 60, { isJustPressed: (action) => action === press });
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
            sum += turn(look, LEVELS[level], seed);
        }
    } finally {
        Math.random = random;
    }
    return sum / RUNS;
}

// how far a trick may move the average score: [worst, best]
const LIMITS = { pro: [-0.3, 0], good: [-0.2, 0.45], average: [0, 0.55], casual: [0.1, 1.4] };

for (const [level, [worst, best]] of Object.entries(LIMITS)) {
    test(`${level} players: every trick stays within ${worst} and +${best} points`, () => {
        const plain = average(undefined, level);
        for (const { perk, id } of MEN) {
            const gain = average(id, level) - plain;
            assert.ok(gain >= worst - 0.001 && gain <= best + 0.001, `${perk}: ${gain.toFixed(2)}`);
        }
    });
}
