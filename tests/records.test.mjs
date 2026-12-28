/**
 * World records: who holds them, how they are kept, and the toast when one falls.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WRITTEN } from '../js/shared/inn/slate.js';
import Records, { STORAGE_KEY } from '../js/core/Records.js';
import DisciplineRunner from '../js/disciplines/DisciplineRunner.js';
import { formatDate } from '../js/shared/metrics.js';
import tapSprint from './fixtures/tap-sprint.js';

const sprint = { id: 'sprint', metric: { unit: 's', decimals: 2, better: 'lower' }, record: 4.5 };
const NOW = new Date(2026, 11, 25, 8, 49);

function memory(initial = {}) {
    const data = { ...initial };
    return {
        data,
        getItem: (key) => data[key] ?? null,
        setItem: (key, value) => { data[key] = String(value); }
    };
}

const records = (storage = memory()) => new Records(storage, () => NOW);

test('the default stands until somebody does better', () => {
    const table = records();
    assert.deepEqual(table.get(sprint), { value: 4.5, player_name: null, look: null, date: null });
    assert.equal(table.submit(sprint, { value: 5.1, player_name: 'ANNA' }), null);
    assert.equal(table.submit(sprint, { value: 4.5, player_name: 'ANNA' }), null, 'a tie is no record');
    assert.equal(table.submit(sprint, { value: 4.499, player_name: 'ANNA' }), null, 'it reads 4.50 s');
    assert.equal(table.get(sprint).player_name, null);
});

test('a new record keeps name, figure, result and the moment it was set', () => {
    const storage = memory();
    const first = records(storage).submit(sprint, { value: 4.12, player_name: 'ANNA', look: 'vroni' });
    assert.equal(first.previous.value, 4.5);
    assert.deepEqual(first.record, { value: 4.12, player_name: 'ANNA', look: 'vroni', date: NOW.toISOString() });
    assert.deepEqual(JSON.parse(storage.data[STORAGE_KEY]), { sprint: first.record });

    // the next visit finds it, and only a better time replaces it
    const later = records(storage);
    assert.equal(later.get(sprint).player_name, 'ANNA');
    assert.equal(later.submit(sprint, { value: 4.3, player_name: 'BERT' }), null);
    assert.equal(later.submit(sprint, { value: 3.9, player_name: 'BERT' }).previous.player_name, 'ANNA');
    assert.equal(records(storage).get(sprint).value, 3.9);
});

test('where more is better, a record is a higher number', () => {
    const table = records();
    assert.equal(table.submit(tapSprint, { value: 12, player_name: 'ANNA' }), null);
    assert.equal(table.submit(tapSprint, { value: 13, player_name: 'ANNA' }).record.value, 13);
});

test('each discipline has a record of its own', () => {
    const table = records();
    table.submit(sprint, { value: 4, player_name: 'ANNA' });
    table.submit(tapSprint, { value: 20, player_name: 'BERT' });
    assert.equal(table.get(sprint).player_name, 'ANNA');
    assert.equal(table.get(tapSprint).player_name, 'BERT');
});

test('a discipline without a default has no records', () => {
    const table = records();
    const casual = { id: 'casual', metric: sprint.metric };
    assert.equal(table.get(casual), null);
    assert.equal(table.submit(casual, { value: 1, player_name: 'ANNA' }), null);
});

test('records from before the game was renamed move along', () => {
    const old = { sprint: { value: 4.2, player_name: 'ANNA', look: 'vroni', date: NOW.toISOString() } };
    const storage = memory({ 'drinking-games.records': JSON.stringify(old) });
    const table = records(storage);
    assert.equal(table.get(sprint).player_name, 'ANNA');
    table.submit(sprint, { value: 4.0, player_name: 'BERT' });
    assert.equal(JSON.parse(storage.data[STORAGE_KEY]).sprint.player_name, 'BERT');
    assert.equal(records(storage).get(sprint).player_name, 'BERT', 'the new store wins from then on');
});

test('a damaged or blocked store does not stop the game', () => {
    for (const stored of ['not json', 'null', '{"sprint":{"value":"fast"}}', '{"sprint":{"value":1}}']) {
        assert.equal(records(memory({ [STORAGE_KEY]: stored })).get(sprint).value, 4.5, stored);
    }
    const blocked = {
        getItem() { throw new Error('SecurityError'); },
        setItem() { throw new Error('QuotaExceededError'); }
    };
    for (const table of [records(blocked), records(null)]) {
        assert.equal(table.submit(sprint, { value: 4, player_name: 'ANNA' }).record.value, 4);
        assert.equal(table.get(sprint).player_name, 'ANNA', 'kept for as long as the page is open');
    }
});

test('a stored result that does not beat the default any more is ignored', () => {
    const storage = memory();
    records(storage).submit(sprint, { value: 4.2, player_name: 'ANNA' });
    assert.equal(records(storage).get({ ...sprint, record: 4 }).player_name, null);
});

test('dates read day first', () => {
    const iso = NOW.toISOString();
    assert.equal(formatDate(iso), '25.12.2026 08:49');
    assert.equal(formatDate(iso, { time: false }), '25.12.2026');
});

// --- in the game ------------------------------------------------------------

const synth = new Proxy({}, { get: (_, key) => (key === 'ctx' ? null : () => {}) });
const input = (...pressed) => ({ isJustPressed: (action) => pressed.includes(action) });
const player = { id: 'p1', name: 'BOT', sponsor: null, look: 'vroni', promille: 0 };
const anthem = { id: 'ein_prosit', tempo_bpm: 132 };

function step(runner, seconds, ...pressed) {
    runner.update(1 / 60, input(...pressed));
    for (let t = 1 / 60; t < seconds; t += 1 / 60) runner.update(1 / 60, input());
}

/** A turn of the tap sprint with `taps` taps, up to 2.7 s after it ended. */
function turn(table, taps) {
    const played = [];
    const musicPlayer = { stop() {}, playTrack: (track, bac, options) => played.push([track.id, options]) };
    const runner = new DisciplineRunner({ synth, musicPlayer, records: table, recordTrack: anthem });
    runner.start(tapSprint, player);
    step(runner, 0.4);
    step(runner, 0.1, 'START');
    step(runner, 2.4);
    for (let i = 0; i < taps; i++) step(runner, 0.1, 'BUTTON_A');
    while (runner.phase !== 'FINISHED') step(runner, 0.1);
    step(runner, 2.7);
    return { runner, played };
}

test('a turn that beats the record gets a toast with its song, then the result card', () => {
    const table = records();
    const { runner, played } = turn(table, 14);
    assert.equal(table.get(tapSprint).player_name, 'BOT', 'saved as soon as the run ends');
    assert.equal(runner.card, 'record');
    assert.deepEqual(played, [['ein_prosit', { loop: false }]]);

    step(runner, 0.1, 'START');
    assert.equal(runner.card, 'record', 'the toast cannot be tapped away at once');
    step(runner, 1.6);
    step(runner, 0.1, 'START');
    assert.equal(runner.card, 'result');
    step(runner, 0.1, 'START');
    assert.ok(!runner.done, 'a double tap stays on the result card');
    step(runner, WRITTEN);
    step(runner, 0.1, 'START');
    assert.ok(runner.done);
    assert.equal(played.length, 1);
});

test('without a new record the result card comes at once and nothing is sung', () => {
    const table = records();
    const { runner, played } = turn(table, 6);
    assert.equal(runner.card, 'result');
    assert.deepEqual(played, []);
    assert.equal(table.get(tapSprint).player_name, null);
    runner.cardTimer = 0;
    step(runner, 0.1, 'START');
    assert.ok(!runner.done && runner.cardTimer >= WRITTEN, 'whoever cannot wait gets the numbers first');
    step(runner, 0.1, 'START');
    assert.ok(runner.done);
});
