/**
 * Bottle Caps, played by many guests of the same kind: a trick helps, and none of them is the obvious choice.
 * With `node --test` it is a small sample; the numbers in tricks.js were found with a larger one.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scoreOf } from '../js/disciplines/bottle-caps/BottleCapsRun.js';
import { evening } from './caps-bots.mjs';
import { SLOW } from './slow.mjs';

const EVENINGS = 36;
const FIGURES = { regular: 'sepp', turbo: 'xaver', charmer: 'flori', fart: 'hias', sleeper: 'wastl', yodel: 'korbi', lucky: 'girgl', liver: 'alois' };
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;

/** The scores of one player among three guests. */
const scores = (look) => Array.from({ length: EVENINGS }, (_, n) => {
    const looks = [null, null, null];
    looks[n % 3] = look;
    return scoreOf(evening(looks, { seed: n + 1 }).outcomes[n % 3].value);
});

test('no trick is a burden, and none wins the evening alone', SLOW, () => {
    const without = mean(scores(null));
    for (const [id, look] of Object.entries(FIGURES)) {
        const more = mean(scores(look)) - without;
        assert.ok(more > -0.45 && more < 1.7, `${id}: ${more.toFixed(2)} points of the jury`);
    }
});
