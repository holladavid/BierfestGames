/**
 * Mass Lift: no figure may be the obvious choice here either. The same players hold the mug
 * with and without each trick, and the judges' final scores are compared.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import MassLiftRun from '../js/disciplines/mass-lift/MassLiftRun.js';
import ScoringScreen from '../js/ui/ScoringScreen.js';
import { MEN } from '../js/shared/athlete/looks.js';
import { hands, seeded } from './bots.mjs';
import { SLOW } from './slow.mjs';

const synth = new Proxy({}, { get: (_, key) => (key === 'ctx' ? null : () => {}) });
const RUNS = 120;

function average(look, perk, level) {
    let sum = 0;
    for (let seed = 1; seed <= RUNS; seed++) {
        const run = new MassLiftRun({
            player: { look, name: 'BOT', promille: 0.4 }, synth, say() {}, isMobile: () => false, random: seeded(seed)
        });
        run.begin();
        const bot = hands(level, seeded(seed * 7919));
        while (!run.play(1 / 60, bot(run)));
        const { score, mistakes, tricks } = run.outcome();
        sum += ScoringScreen.evaluate({ calculated_score: score, mistakes, player_bac: 0.4, perk, tricks }).finalScore;
    }
    return sum / RUNS;
}

// how far a trick may move the average score: [worst, best]
const LIMITS = { champion: [-0.45, 0.5], regular: [-0.25, 0.75], guest: [-0.1, 0.9], first: [-0.1, 1.2] };

for (const [level, [worst, best]] of Object.entries(LIMITS)) {
    test(`${level}: every trick stays within ${worst} and +${best} points`, SLOW, () => {
        const plain = average(undefined, undefined, level);
        const gains = MEN.map(({ id, perk }) => [perk, average(id, perk, level) - plain]);
        for (const [perk, gain] of gains) {
            assert.ok(gain >= worst && gain <= best, `${perk}: ${gain.toFixed(2)} (${gains.map(([name, g]) => `${name} ${g.toFixed(2)}`).join(', ')})`);
        }
    });
}
