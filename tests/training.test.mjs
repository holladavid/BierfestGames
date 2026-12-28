/**
 * Training: what can be chosen, what is remembered, and that nothing of it reaches the evening.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Records from '../js/core/Records.js';
import Training, { HEADS, STORAGE_KEY } from '../js/core/Training.js';
import DisciplineRunner from '../js/disciplines/DisciplineRunner.js';
import { DISCIPLINES } from '../js/disciplines/registry.js';
import { textWidth } from '../js/render/PixelFont.js';
import { LOOKS } from '../js/shared/athlete/looks.js';
import { sweeperAt, upturnedAt } from '../js/shared/tent/morning.js';
import { snoreAt } from '../js/shared/tent/grandpa.js';
import { DREAMS, PRACTICE_BUTTONS, VERDICTS, coachOf, hitPractice, tipFor, verdictOn } from '../js/shared/training/PracticeCard.js';
import TrainingScreen from '../js/ui/TrainingScreen.js';
import tapSprint from './fixtures/tap-sprint.js';

const DT = 1 / 60;
const synth = new Proxy({}, { get: (_, key) => (key === 'ctx' ? null : () => {}) });
const press = (...keys) => ({ isJustPressed: (key) => keys.includes(key), isPressed: (key) => keys.includes(key), takeTaps: () => ({ left: 0, right: 0 }) });
const at = (id) => DISCIPLINES.findIndex((discipline) => discipline.id === id);

function memory(initial = {}) {
    const data = { ...initial };
    return { data, getItem: (key) => data[key] ?? null, setItem: (key, value) => { data[key] = String(value); } };
}
const result = (raw_value, calculated_score = 5, look = 'sepp') => ({ raw_value, calculated_score, look, mistakes: 0 });

test('everything goes round in a circle, and a friend only comes along where there is a place for one', () => {
    const training = new Training(DISCIPLINES);
    assert.deepEqual([training.discipline, training.lookId, training.promille, training.friend], [DISCIPLINES[0], LOOKS[0].id, 0, false]);
    training.step('event', -1);
    assert.equal(training.discipline, DISCIPLINES.at(-1));
    training.step('event', 1);
    training.step('look', -1);
    assert.equal(training.lookId, LOOKS.at(-1).id);
    HEADS.forEach(({ promille }) => { assert.equal(training.promille, promille); training.step('head', 1); });
    assert.equal(training.promille, 0);
    DISCIPLINES.forEach((discipline, i) => {
        training.event = i;
        training.friend = false;
        const room = Boolean(discipline.duel || discipline.table);
        assert.equal(training.rows.includes('friend'), room, discipline.id);
        training.step('friend', 1);
        assert.equal(training.withFriend, room);
    });
    LOOKS.forEach((_, i) => { training.look = i; assert.notEqual(training.friendId, training.lookId); });
});

test('who goes up: alone, with a friend, or against the Smith, and always with the same head', () => {
    const training = new Training(DISCIPLINES);
    const sponsors = [{ id: 'a' }, { id: 'b' }];
    training.head = 1;
    training.event = at('fingerhakeln');
    training.start(sponsors);
    assert.deepEqual(training.activePlayers.map(({ name }) => name), ['SEPP', 'THE SMITH']);
    assert.equal(training.players[1].promille, 0, 'the house stays sober');
    training.friend = true;
    training.start(sponsors);
    assert.equal(training.players.length, 2);
    assert.ok(training.players.every(({ house, promille, sponsor }) => !house && promille === HEADS[1].promille && sponsor));
    training.players[0].promille = 2.4;
    training.repeat();
    assert.deepEqual([training.players[0].promille, training.again], [HEADS[1].promille, true]);
    training.event = at('trichter_exen');
    training.start([]);
    assert.deepEqual([training.players.length, training.players[0].sponsor, training.again], [1, null, false]);
    training.leave();
    assert.deepEqual([training.activePlayers, training.turnName], [[], '']);
});

test('the slate: the best of all days, whichever way the event counts, and the last ten tries', () => {
    const storage = memory();
    const training = new Training(DISCIPLINES, storage);
    training.event = at('trichter_exen'); // less is better
    training.start();
    assert.deepEqual(training.note([result(12.344)]), { number: 1, tries: [{ number: 1, value: 12.34, score: 5 }], best: { value: 12.34, look: 'sepp' }, before: null, improved: false });
    assert.equal(training.note([result(13)]).improved, false);
    assert.equal(training.note([result(12.341)]).improved, false, 'it reads the same');
    const better = training.note([result(11)]);
    assert.deepEqual([better.improved, better.before.value, better.best.value], [true, 12.34, 11]);
    training.event = at('masskrug_stemmen'); // more is
    training.start();
    training.note([result(8)]);
    assert.equal(training.note([result(7)]).improved, false);
    assert.equal(training.note([result(9.5, 6, 'resi')]).improved, true);
    for (let i = 0; i < 12; i++) training.note([result(1)]);
    assert.deepEqual([training.triesOf().length, training.triesOf().at(-1).number], [10, 15]);

    const later = new Training(DISCIPLINES, storage);
    assert.deepEqual([later.discipline.id, later.bestOf(), later.triesOf()], ['masskrug_stemmen', { value: 9.5, look: 'resi' }, []]);
    assert.equal(later.bestOf(DISCIPLINES[at('trichter_exen')]).value, 11);
});

test('the Smith has no best, and a slate that cannot be read is an empty one', () => {
    const training = new Training(DISCIPLINES);
    training.event = at('fingerhakeln');
    training.start();
    assert.equal(training.note([result(70), result(99)]).best.value, 70);
    for (const broken of ['{', 'null', '[]', '{"best":7,"choice":"x"}', '{"best":{"trichter_exen":{"value":"9"}},"choice":{"event":"gone","head":9,"friend":"yes"}}']) {
        const fresh = new Training(DISCIPLINES, memory({ [STORAGE_KEY]: broken }));
        assert.deepEqual([fresh.event, fresh.look, fresh.head, fresh.friend, fresh.bestOf()], [0, 0, 0, false, null], broken);
    }
    const refuses = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } };
    const stubborn = new Training(DISCIPLINES, refuses);
    stubborn.start();
    assert.equal(stubborn.note([result(9)]).number, 1);
});

/** Through the cards to the end of a go. */
function goOnce(runner, training) {
    for (let i = 0; i < 1200 && runner.phase !== 'PLAYING'; i++) runner.update(DT, press(...(i % 40 === 39 ? ['START'] : [])));
    assert.equal(runner.phase, 'PLAYING');
    const value = training.discipline.metric.better === 'lower' ? 0.5 : 9999;
    runner.run.outcome = () => training.players.map((_, i) => ({ value: i ? 1 : value, score: 9.9, mistakes: 0, rating: 'R', details: 'D' }));
    runner.finish();
}

test('a go in training breaks no record, and the next one starts at once', () => {
    for (const [i, discipline] of DISCIPLINES.entries()) {
        const records = new Records(memory());
        const training = new Training(DISCIPLINES, memory());
        const runner = new DisciplineRunner({ synth, records });
        training.event = i;
        training.start();
        runner.start(discipline, training.activePlayers, 0, null, training);
        assert.deepEqual([runner.phase, runner.run.early, (runner.run.tent ?? runner.run).early], ['INTRO', true, true]); // Can Stab is outside
        goOnce(runner, training);
        assert.equal(runner.newRecord, null);
        assert.equal(records.get(discipline).player_name, null, `${discipline.id}: nobody has seen it`);
        assert.ok(runner.practiceCard.unseen);
        assert.equal(training.triesOf().length, 1);

        runner.update(DT, press('START'));
        assert.equal(runner.card, null, 'whoever still hammers away does not skip the end of it');
        for (let k = 0; k < 80; k++) runner.update(DT, press());
        runner.update(DT, press('BUTTON_B'));
        assert.deepEqual([runner.card, runner.done], ['result', false], 'a tap opens the card, but chooses nothing');
        runner.update(DT, press('BUTTON_B'));
        assert.equal(runner.done, false, 'nor does a second one right away');
        for (let k = 0; k < 60; k++) runner.update(DT, press());
        runner.update(DT, press('START'));
        assert.deepEqual([runner.done, runner.choice], [true, 'again']);

        training.repeat();
        runner.start(discipline, training.activePlayers, 0, null, training);
        assert.equal(runner.phase, discipline.duel || discipline.table ? 'PLAYING' : 'COUNTDOWN', `${discipline.id}: no cards, no rituals`);
        goOnce(runner, training);
        for (let k = 0; k < 600 && !runner.card; k++) runner.update(DT, press());
        for (let k = 0; k < 60; k++) runner.update(DT, press());
        runner.update(DT, press('BUTTON_B'));
        assert.deepEqual([runner.done, runner.choice, training.triesOf().length], [true, 'enough', 2]);
        runner.leave();
    }
});

test('in the evening everything is as it was', () => {
    const records = new Records(memory());
    const runner = new DisciplineRunner({ synth, records });
    runner.start(tapSprint, { id: 'p', name: 'BOT', look: 'sepp', promille: 0 });
    assert.deepEqual([runner.practice, runner.run.early, runner.run.again], [null, false, false]);
});

test('grandpa has something to say about every event, and it fits into his dream', () => {
    const wide = (line) => textWidth(line, '7px monospace');
    for (const discipline of [...DISCIPLINES, tapSprint]) {
        const coach = coachOf(discipline);
        assert.equal(coach.boast.length, 2);
        for (const line of coach.boast) assert.ok(wide(line) <= DREAMS.boast, `${discipline.id}: ${line}`);
        for (const pool of ['mistakes', 'low', 'high']) for (const tip of coach[pool]) {
            assert.equal(tip.length, 2);
            for (const line of tip) assert.ok(wide(line) <= DREAMS.tip, `${discipline.id}: ${line} is ${wide(line)} wide`);
        }
    }
    for (const { coach, id } of DISCIPLINES) {
        assert.ok(coach, `${id} needs a coach.js`);
        assert.ok(coach.icon.length === 17 && coach.icon.every((row) => row.length === coach.icon[0].length) && coach.icon[0].length % 2 && coach.icon[0].length <= 21, id);
        assert.notDeepEqual(tipFor(coach, { score: 3, mistakes: 0 }, 1), tipFor(coach, { score: 3, mistakes: 0 }, 2));
        assert.ok(coach.mistakes.includes(tipFor(coach, { score: 3, mistakes: 2 }, 1)));
        assert.ok(coach.high.includes(tipFor(coach, { score: 9.5, mistakes: 1 }, 2)));
    }
});

test('the cow: the better, the louder, and from a certain point on she does not look any more', () => {
    assert.deepEqual([10, 7, 5, 3, 1].map((score) => verdictOn(score).kind), ['proud', 'pleased', 'polite', 'turns', 'drops']);
    VERDICTS.slice(1).forEach(({ moo }, i) => assert.ok(moo <= VERDICTS[i].moo));
});

test('the signs below the card, and what is on the training screen can be tapped', () => {
    const middle = ({ x, w }) => x + w / 2;
    assert.deepEqual(PRACTICE_BUTTONS.map((button) => hitPractice(middle(button), 190)), ['again', 'enough']);
    assert.equal(hitPractice(50, 190), null);
    const training = new Training(DISCIPLINES);
    const screen = new TrainingScreen({ synth, training, records: new Records(null), isMobile: () => true });
    screen.enter();
    const { mats } = screen;
    assert.ok(mats[0].x > 0 && mats.at(-1).x + mats[0].w < 320);
    screen.handleCanvasTap(mats[2].x + 9, mats[2].y + 9);
    assert.equal(training.event, 0, 'not in the first moment');
    for (let i = 0; i < 40; i++) screen.update(DT, press());
    screen.handleCanvasTap(mats[2].x + 9, mats[2].y + 9);
    assert.equal(training.event, 2);
    for (const row of ['look', 'head', 'friend']) {
        const before = training[row];
        const [left, right] = screen.arrowsOf(row);
        screen.handleCanvasTap(middle(right), right.y + 5);
        assert.notEqual(training[row], before, row);
        screen.handleCanvasTap(middle(left), left.y + 5);
        assert.equal(training[row], before, row);
    }
    assert.equal(screen.choice, null);
    screen.update(DT, press('ROW_DOWN'));
    assert.equal(screen.row, 'event', 'round in a circle, from the friend back to the top');
    screen.update(DT, press('ROW_UP'));
    screen.update(DT, press('BUTTON_B'));
    assert.equal(training.friend, true);
    training.event = 0;
    screen.update(DT, press());
    assert.ok(training.rows.includes(screen.row), 'the cursor does not stay on a row that is gone');
    screen.update(DT, press('START'));
    assert.equal(screen.choice, 'go');
    screen.leave();
});

test('the tent in the morning: benches do not lie on people or outside, and she sweeps where one can see her', () => {
    for (const wing of [0, 40, 92, 180]) {
        for (const row of ['front', 'rear']) {
            const places = upturnedAt(wing, row);
            for (const { x, w } of places) {
                assert.ok(x >= -wing && x + w <= 320 + wing, `${row} at ${x} with ${wing}`);
                if (row === 'front') assert.ok(x > 17 || x + w < 3, 'grandmother keeps her seat');
                if (row === 'front') assert.ok(x + w < 81 || x > 97, 'so does the sleeper');
            }
            places.sort((a, b) => a.x - b.x).slice(1).forEach(({ x }, i) => assert.ok(x > places[i].x + places[i].w));
        }
        for (let t = 0; t < 120; t += 0.1) {
            const { x } = sweeperAt(t, -wing);
            assert.ok(x >= 24 - wing - 1 && x <= 79, `${x}`);
            const next = sweeperAt(t + 0.1, -wing).x;
            assert.ok(Math.abs(next - x) < 5, 'and she does not jump');
        }
    }
    for (let t = 0; t < 10; t += 0.05) assert.ok(snoreAt(t).p >= 0 && snoreAt(t).p <= 1);
});
