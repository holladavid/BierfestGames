/**
 * Table Four, played by many guests of the same kind: a trick helps, and none of them is the obvious choice. With
 * `node --test` it is a small sample; the numbers in tricks.js were found with a larger one.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TRICKS } from '../js/disciplines/table-four/tricks.js';
import { LOOKS } from '../js/shared/athlete/looks.js';
import ScoringScreen from '../js/ui/ScoringScreen.js';
import { SLOW } from './slow.mjs';
import { LEVELS, evening } from './toast-bots.mjs';

const EVENINGS = 40; // with four of them at the table
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;

/** What the jury thinks of a hundred and sixty people with that trick, and how long they have needed. */
function played(level, perk) {
    const look = LOOKS.find((one) => one.perk === perk)?.id ?? null;
    const all = Array.from({ length: EVENINGS }, (_, i) => evening(Array(4).fill(look), { seed: i + 1, promille: 0.3, levels: Array(4).fill(level) }).outcomes).flat();
    return {
        seconds: mean(all.map(({ value }) => value)),
        score: mean(all.map(({ score, mistakes, tricks }) => ScoringScreen.evaluate({ calculated_score: score, mistakes, player_bac: 0.3, perk, tricks }).finalScore))
    };
}

test('no trick is a burden, and none is worth more than all the practice', SLOW, () => {
    const found = [];
    const steps = LEVELS.map((level) => played(level, null));
    LEVELS.forEach((level, i) => {
        for (const perk of Object.keys(TRICKS)) {
            const { seconds, score } = played(level, perk);
            const more = score - steps[i].score;
            if (seconds > steps[i].seconds + 0.25) found.push(`${level}, ${perk}: ${(seconds - steps[i].seconds).toFixed(2)} s slower`);
            if (more < -0.2 || more > 1.1) found.push(`${level}, ${perk}: ${more.toFixed(2)} points of the jury`);
        }
    });
    assert.deepEqual(found, []);
    steps.slice(1).forEach(({ score }, i) => assert.ok(score - steps[i].score > 1.2, 'practice is worth more'));
});
