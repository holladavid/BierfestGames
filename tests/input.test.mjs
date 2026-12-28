/** Gamepads in whatever slot they are, and data files that need a second try. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchJson } from '../js/core/fetchJson.js';
import { readPads } from '../js/input/UnifiedInput.js';

const pad = (pressed = [], axes = [0, 0]) => ({ connected: true, axes, buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: pressed.includes(i) })) });
const held = (state) => Object.keys(state).filter((key) => state[key] === true).sort();

test('no gamepad, an empty list, a browser without any: nothing is held', () => {
    for (const none of [undefined, null, [], [null, null, null, null]]) assert.deepEqual(held(readPads(none)), []);
});

test('a gamepad counts in whichever slot it has come back', () => {
    assert.deepEqual(held(readPads([null, null, pad([0])])), ['a']);
    assert.deepEqual(held(readPads([null, pad([9, 15])])), ['b', 'start']);
    assert.deepEqual(held(readPads([{ ...pad([0]), connected: false }, pad([8])])), ['pause'], 'one that has been unplugged is not held any more');
    assert.deepEqual(held(readPads([pad([], [-1, 1])])), ['a', 'down']);
    assert.deepEqual(held(readPads([{ buttons: [], axes: [] }])), [], 'something with neither buttons nor sticks');
});

test('two gamepads: anybody may press anything, but in a duel each of them has a side', () => {
    const [left, right] = [pad([1]), pad([0])]; // on purpose the other way round
    assert.deepEqual(held(readPads([left, right])), ['a', 'b']);
    assert.deepEqual(held(readPads([left, pad()], true)), ['a'], 'the left one, whatever is pressed on it');
    assert.deepEqual(held(readPads([null, pad(), null, right], true)), ['b']);
    assert.deepEqual(held(readPads([right], true)), ['a'], 'one pad for two: as it has always been');
    assert.equal(readPads([left, right]).each.length, 2);
});

test('a file that does not come is asked for again, but not for ever', async () => {
    const log = [];
    const wait = async (ms) => { log.push(ms); };
    const answers = (...list) => async () => { const next = list.shift(); if (next instanceof Error) throw next; return next; };
    const good = { ok: true, json: async () => ({ beer: 8 }) };
    assert.deepEqual(await fetchJson('x', { wait, fetcher: answers(good) }), { beer: 8 });
    assert.equal(log.length, 0);
    assert.deepEqual(await fetchJson('x', { wait, fetcher: answers(new Error('offline'), { ok: false, status: 502 }, good) }), { beer: 8 });
    assert.equal(log.length, 2);
    assert.ok(log[1] > log[0], 'and every time a little later');
    await assert.rejects(fetchJson('x', { wait, fetcher: answers(...Array(3).fill({ ok: false, status: 404 })) }), /404/);
});
