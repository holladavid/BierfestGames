/**
 * The tug of war in front of the jury: everybody who is not at the hose has a say in the total.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Tournament from '../js/core/Tournament.js';
import { halfOfKeyboard } from '../js/input/UnifiedInput.js';
import { ARMS, GOAT, HEADS, OURS, POSES, THEIRS, WALDI } from '../js/shared/tug/pullers.js';
import TugOfWar, { MOST, signed } from '../js/shared/tug/TugOfWar.js';
import ScoringScreen from '../js/ui/ScoringScreen.js';

/** Pulls for `seconds`, with so many taps a second on either side. */
function pull(tug, seconds, left, right) {
    let [l, r] = [0, 0];
    for (let t = 0; t < seconds; t += 1 / 60) {
        l += left / 60;
        r += right / 60;
        tug.update(1 / 60, { left: Math.floor(l), right: Math.floor(r) });
        l %= 1;
        r %= 1;
    }
    return tug;
}
const after = (left, right) => pull(new TugOfWar({ from: 0, to: 4 }), 4.1, left, right).points;

test('what the tent has to say: up to three tenths, and nothing if nobody cares', () => {
    assert.equal(MOST, 0.3);
    assert.equal(after(0, 0), 0);
    assert.equal(after(8, 8), 0, 'a duel of equals');
    assert.equal(after(20, 0), 0.3);
    assert.equal(after(0, 20), -0.3);
    assert.ok(after(7, 0) >= 0.2, 'one friend with one finger, and nobody against it');
    assert.ok(after(10, 7) > 0 && after(7, 10) < 0, 'a duel is decided by who is faster');
});

test('one loyal friend can hold out against two, but not against seven', () => {
    assert.ok(after(8, 16) >= -0.2, `${after(8, 16)}`);
    assert.equal(after(8, 56), -0.3);
});

test('the last second decides, and after the whistle nothing does', () => {
    const tug = new TugOfWar({ from: 0.5, to: 4 });
    pull(tug, 0.4, 0, 30);
    assert.equal(tug.pulled, false, 'before the whistle nobody is pulling yet');
    pull(tug, 2.2, 0, 8);
    assert.ok(tug.points < 0);
    pull(tug, 1.5, 14, 0);
    assert.ok(tug.over && tug.points > 0, `${tug.points}`);
    const { points } = tug;
    pull(tug, 1, 0, 50);
    assert.equal(tug.points, points);
});

test('how it is written', () => {
    assert.deepEqual([0.2, -0.3, 0].map(signed), ['+0.2', '-0.3', '0.0']);
});

test('all the people at the rope are whole', () => {
    const maps = { ...HEADS, ...ARMS, waldi: WALDI.rows, goat: GOAT.rows };
    for (const [pose, { leder, dirndl }] of Object.entries(POSES)) Object.assign(maps, { [`${pose} leder`]: leder, [`${pose} dirndl`]: dirndl });
    for (const [name, rows] of Object.entries(maps)) {
        rows.forEach((row, i) => assert.equal(row.length, rows[0].length, `${name}, row ${i}`));
    }
    const common = ['k', 'e', 'm', 'w', 'd', '.'];
    for (const who of [...OURS, ...THEIRS]) {
        const known = new Set([...common, ...Object.keys(who.colours), 's']);
        const drawn = [HEADS[who.head], ...Object.values(POSES).map((pose) => pose[who.body])].flat().join('');
        assert.deepEqual([...new Set(drawn)].filter((key) => !known.has(key)), [], `${who.body} with a ${who.head}`);
    }
});

test('every key belongs to one half of the keyboard, or has another job', () => {
    const [left, right] = ['left', 'right'].map((side) => (code) => assert.equal(halfOfKeyboard(code), side, code));
    ['KeyQ', 'KeyA', 'KeyD', 'KeyZ', 'KeyV', 'Digit1', 'Digit5', 'ArrowLeft'].forEach(left);
    ['KeyU', 'KeyB', 'KeyL', 'KeyM', 'Digit6', 'Digit0', 'ArrowRight', 'Numpad5', 'Comma'].forEach(right);
    ['Space', 'Enter', 'Escape', 'KeyP', 'F5', 'NumpadEnter', 'ControlLeft'].forEach((code) => assert.equal(halfOfKeyboard(code), null, code));
});

// --- On the jury's screen ----------------------------------------------------------------

const synth = new Proxy({}, { get: (_, key) => (key === 'ctx' ? null : () => {}) });
/** `taps(time)` and `press(time)` say what comes in; returns the screen after `seconds`. */
function judge({ seconds = 12, mode = { crowd: true }, taps = () => [0, 0], press = () => false, result = {} } = {}) {
    const screen = new ScoringScreen({}, synth);
    screen.show({ calculated_score: 7, mistakes: 0, tricks: {}, ...result }, false, { name: 'TEST' }, mode);
    const due = [0, 0];
    let doneAt = null;
    for (let frame = 0; frame < seconds * 60 && doneAt === null; frame++) {
        const time = frame / 60;
        taps(time).forEach((rate, i) => { due[i] += rate / 60; });
        const now = due.map(Math.floor);
        now.forEach((n, i) => { due[i] -= n; });
        screen.update(1 / 60, {
            isJustPressed: (key) => key === 'START' && press(time),
            takeTaps: () => ({ left: now[0], right: now[1] })
        });
        if (screen.finished) doneAt = time;
    }
    return { screen, doneAt };
}

test('the total is what the jury says and what the tent makes of it', () => {
    const alone = judge({ mode: {} }).screen;
    assert.equal(alone.tug, null, 'nobody else is there');
    const silent = judge().screen;
    assert.equal(silent.getFinalScore(), alone.getFinalScore());
    assert.equal(silent.getTentPoints(), 0);
    const cheered = judge({ taps: () => [20, 0] }).screen;
    const booed = judge({ taps: () => [0, 20] }).screen;
    assert.equal(cheered.getTentPoints(), 0.3);
    assert.equal(booed.getTentPoints(), -0.3);
    assert.ok(Math.abs(cheered.getFinalScore() - alone.getFinalScore() - 0.3) < 1e-9);
    assert.ok(cheered.landed && booed.landed);
});

test('nobody gets more than ten or less than nothing', () => {
    const best = judge({ result: { calculated_score: 10 }, taps: () => [20, 0] }).screen;
    assert.equal(best.getFinalScore(), Math.min(10, best.juryScore + 0.3));
    assert.ok(best.getTentPoints() <= 10 - best.juryScore + 1e-9);
    assert.ok(judge({ result: { calculated_score: 1, mistakes: 9 }, taps: () => [0, 20] }).screen.getFinalScore() >= 0);
});

test('START shows everything at once, with the ribbon where it is just now', () => {
    const { screen } = judge({ seconds: 3, taps: () => [20, 0], press: (time) => Math.abs(time - 1.5) < 0.001 });
    assert.ok(screen.finalRevealed && screen.tug.over);
    assert.ok(screen.getTentPoints() > 0);
});

test('whoever is still hammering does not skip the total, but nobody gets stuck either', () => {
    const { doneAt } = judge({ taps: () => [6, 6], press: (time) => time > 5.8 && Math.round(time * 60) % 12 === 0 });
    assert.ok(doneAt > 7.5 && doneAt < 10, `${doneAt}`);
    const calm = judge({ taps: () => [6, 6], press: (time) => time > 7.8 }).doneAt;
    assert.ok(calm < 8.1, `one tap is enough: ${calm}`);
});

test('the first time it is explained, and nothing starts before that', () => {
    const { screen } = judge({ seconds: 2.5, mode: { crowd: true, first: true }, taps: () => [0, 20] });
    assert.equal(screen.tug.pulled, false);
    assert.equal(screen.revealedCount, 0);
    assert.deepEqual(screen.controls()[0], 'many');
    assert.ok(judge({ mode: { crowd: true, first: true } }).screen.landed);
});

test('the jury is in full for the first four, brisk from then on; the rope is explained once', () => {
    const names = ['A', 'B', 'C', 'D', 'E', 'F'];
    const tournament = new Tournament();
    tournament.begin(names.map((name) => ({ id: name, name })), [{ id: 'one' }, { id: 'two' }]);
    const modes = names.map(() => {
        const mode = tournament.juryMode();
        tournament.recordRun({ promille_added: 0 });
        tournament.confirmScore(8, [], 0.2);
        return mode;
    });
    assert.deepEqual(modes.map(({ brisk }) => brisk), [false, false, false, false, true, true]);
    assert.deepEqual(modes.map(({ first }) => first), [true, false, false, false, false, false]);
    assert.equal(tournament.results[0].tent, 0.2);
    tournament.nextEvent();
    assert.deepEqual(tournament.juryMode(), { brisk: true, crowd: true, first: false });
    tournament.begin([{ id: 'A', name: 'A' }], [{ id: 'one' }]);
    assert.deepEqual(tournament.juryMode(), { brisk: false, crowd: false, first: false });
});
