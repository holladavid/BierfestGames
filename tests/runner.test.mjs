/**
 * What every discipline gets from DisciplineRunner, shown with the smallest one.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import DisciplineRunner from '../js/disciplines/DisciplineRunner.js';
import { DISCIPLINES, eventsFor } from '../js/disciplines/registry.js';
import { TRAITS } from '../js/shared/promille.js';
import tapSprint from './fixtures/tap-sprint.js';

const synth = new Proxy({}, { get: (_, key) => (key === 'ctx' ? null : () => {}) });
const input = (...pressed) => ({ isJustPressed: (action) => pressed.includes(action) });
const player = { id: 'p1', name: 'BOT', sponsor: null, look: 'vroni', promille: 0 };

function step(runner, seconds, ...pressed) {
    runner.update(1 / 60, input(...pressed));
    for (let t = 1 / 60; t < seconds; t += 1 / 60) runner.update(1 / 60, input());
}

test('a turn goes through rules, countdown, play and result', () => {
    const runner = new DisciplineRunner({ synth });
    runner.start(tapSprint, player);

    step(runner, 0.1, 'START');
    assert.equal(runner.phase, 'INTRO', 'the press that opened the turn does not skip the rules');
    assert.equal(runner.controls().labels.start, 'START');

    step(runner, 0.4);
    step(runner, 0.1, 'START');
    assert.equal(runner.phase, 'COUNTDOWN');
    step(runner, 2.4);
    assert.equal(runner.phase, 'PLAYING');
    assert.equal(runner.message, 'TAP A!');
    assert.equal(runner.controls().labels.a, 'A');

    for (let i = 0; i < 6; i++) step(runner, 0.1, 'BUTTON_A');
    step(runner, 3);
    assert.equal(runner.phase, 'FINISHED');
    assert.deepEqual(runner.result, {
        discipline_id: 'tap_sprint',
        player_id: 'p1',
        player_name: 'BOT',
        sponsor: null,
        look: 'vroni',
        raw_value: 6,
        calculated_score: 3,
        mistakes: 0,
        perk: 'regular',
        tricks: {},
        promille_added: 0.2
    });

    assert.ok(!runner.done);
    step(runner, 0.1, 'START');
    assert.ok(!runner.done, 'the result cannot be tapped away at once');
    step(runner, 3);
    step(runner, 0.1, 'START');
    assert.ok(runner.done);
});

test('a run is told once when its turn is over, however it ends', () => {
    let destroyed = 0;
    const event = {
        ...tapSprint,
        createRun: (context) => Object.assign(tapSprint.createRun(context), { destroy: () => destroyed++ })
    };
    const runner = new DisciplineRunner({ synth });
    runner.start(event, player);
    runner.leave(); // skipped or aborted
    runner.leave();
    assert.equal(destroyed, 1);
    runner.start(event, player);
    assert.equal(destroyed, 1, 'the run that was left is not told again');
    runner.start(event, player);
    assert.equal(destroyed, 2, 'starting over ends the run before');
});

test('a trick is only announced where it does something', () => {
    const runner = new DisciplineRunner({ synth });
    const trickOf = (look) => {
        runner.start(tapSprint, { ...player, look });
        return runner.trick()?.name ?? null;
    };
    assert.equal(trickOf('sepp'), 'THE REGULAR', 'the judges are there in every event');
    assert.equal(trickOf('alois'), 'IRON LIVER', 'so is the promille');
    assert.equal(trickOf('hias'), null, 'this event knows no farts');
    assert.equal(trickOf(undefined), null);
});

test('an iron liver takes half the promille', () => {
    const runner = new DisciplineRunner({ synth });
    runner.start(tapSprint, { ...player, look: 'traudl' });
    step(runner, 0.4);
    step(runner, 0.1, 'START');
    step(runner, 2.4);
    step(runner, 3.1);
    assert.equal(runner.result.promille_added, 0.1);
});

test('every registered discipline describes itself completely', () => {
    const ids = new Set();
    for (const discipline of [...DISCIPLINES, tapSprint]) {
        for (const key of ['id', 'name', 'short', 'title', 'mistakes']) {
            assert.equal(typeof discipline[key], 'string', `${discipline.id}.${key}`);
        }
        assert.ok(discipline.rules.length > 0 && discipline.rules.length <= 4, `${discipline.id}.rules`);
        assert.ok(['lower', 'higher'].includes(discipline.metric.better), `${discipline.id}.metric.better`);
        assert.equal(typeof discipline.metric.label, 'string');
        assert.ok(Math.abs(discipline.promille) <= 0.5, 'below 0 where nobody drinks');
        assert.ok(discipline.needs.length > 0 && discipline.needs.every((trait) => TRAITS.includes(trait)), `${discipline.id}: what is it about?`);
        assert.ok(Number.isFinite(discipline.record) && discipline.record > 0, `${discipline.id}.record`);
        assert.equal(typeof discipline.createRun, 'function');
        assert.ok(!ids.has(discipline.id), `${discipline.id} is taken`);
        ids.add(discipline.id);
    }
});

test('a link can ask for certain events; anything else is up to the slate of the innkeeper', () => {
    assert.deepEqual(eventsFor('?event=3'), [DISCIPLINES[2]]);
    assert.deepEqual(eventsFor('?event=3,1,3'), [DISCIPLINES[2], DISCIPLINES[0]]);
    for (const search of ['', '?event=', '?event=0', '?event=99', '?event=beer', '?x=1']) assert.equal(eventsFor(search), null, search);
});
