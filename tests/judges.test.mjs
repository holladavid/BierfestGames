import { test } from 'node:test';
import assert from 'node:assert/strict';
import ScoringScreen from '../js/ui/ScoringScreen.js';

const judge = (base, mistakes, bac) =>
    ScoringScreen.evaluate({ calculated_score: base, mistakes, player_bac: bac });
const cards = (evaluation) => evaluation.judges.map((j) => j.score);

// The example table in doc/bierfest-games-judges.md
test('final scores match the documented examples', () => {
    const examples = [
        [10.0, 0, 0.4, 10.0],
        [9.8, 0, 0.0, 9.9],
        [9.2, 1, 0.0, 8.5],
        [7.6, 0, 0.4, 7.7],
        [4.2, 3, 0.8, 2.5]
    ];
    for (const [base, chokes, bac, expected] of examples) {
        assert.equal(judge(base, chokes, bac).finalScore, expected, `base ${base}, chokes ${chokes}, ${bac} ‰`);
    }
});

test('a perfect run gets 10.0 from everyone, also sober', () => {
    assert.deepEqual(cards(judge(10.0, 0, 0.0)), [10, 10, 10]);
    assert.equal(judge(10.0, 0, 0.0).finalScore, 10);
});

test('one choke rules out the flawless card', () => {
    assert.ok(cards(judge(10.0, 1, 0.4))[2] < 10);
});

test('cards stay between 0 and 10', () => {
    for (const base of [1, 5, 10]) {
        for (const chokes of [0, 4, 20]) {
            for (const card of cards(judge(base, chokes, 3))) {
                assert.ok(card >= 0 && card <= 10, `${card}`);
            }
        }
    }
});
