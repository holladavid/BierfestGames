/**
 * The tent around an event: the song in the gulps, the count-in, and what the guests make of it.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import DisciplineRunner from '../js/disciplines/DisciplineRunner.js';
import chugSiphon from '../js/disciplines/chug-siphon/index.js';
import tapSprint from './fixtures/tap-sprint.js';
import { SLOW } from './slow.mjs';
import Festzelt, { ACTS } from '../js/shared/tent/Festzelt.js';
import { gameAt, slams, theftAt } from '../js/shared/tent/tableHabits.js';
import { LOOKS } from '../js/shared/athlete/looks.js';
import { LINES, SHOWERS } from '../js/disciplines/chug-siphon/tricks.js';
import { LINE, TUNE, fanfareNotes, gulpNotes } from '../js/disciplines/chug-siphon/sounds.js';
import { noteFor } from '../js/shared/tent/BrassBand.js';

const synth = new Proxy({}, { get: (_, key) => (key === 'ctx' ? null : () => {}) });
const input = (pressed = null) => ({ isJustPressed: (action) => action === pressed });
const DT = 1 / 60;

function begin(discipline, look = 'sepp', extra = {}) {
    const runner = new DisciplineRunner({ synth, ...extra });
    runner.start(discipline, { id: 'p1', name: 'BOT', look, promille: 0 });
    for (let i = 0; i < 30; i++) runner.update(DT, input());
    runner.update(DT, input('START'));
    return runner;
}

function toPlay(runner) {
    while (runner.phase !== 'PLAYING') runner.update(DT, input());
    return runner.run;
}

const isGreen = (run) => run.chokeTimer <= 0 && run.napTimer <= 0 &&
    (run.swallowTimer <= 0 || run.getSwallowProgress() >= run.holdRatio);

/** One gulp in the green; returns the step of the tune it played. */
function gulp(runner) {
    const { run } = runner;
    while (!isGreen(run)) runner.update(DT, input());
    runner.update(DT, input(run.expectedButton));
    return run.lastGulp.step;
}

test('every gulp plays the next note of the song', () => {
    const runner = begin(chugSiphon);
    toPlay(runner);
    assert.deepEqual([gulp(runner), gulp(runner), gulp(runner), gulp(runner)], [0, 1, 2, 3]);
    assert.equal(TUNE.length, 2 * LINE);
});

test('the song in the gulps is the title waltz, note for note', () => {
    const waltz = JSON.parse(fs.readFileSync(new URL('../data/music/title_waltz.json', import.meta.url), 'utf8'));
    const melody = waltz.ym2149_channels.channel_A.track.filter(({ note }) => note !== 'REST').slice(0, TUNE.length);
    const midi = (name) => {
        const [, letter, sign, octave] = name.match(/^([A-G])([#b]?)(\d)$/);
        return { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[letter] + { '': 0, '#': 1, b: -1 }[sign] + 12 * (Number(octave) + 1);
    };
    assert.deepEqual(TUNE, melody.map(({ note }) => midi(note)));
});

test('a cough takes the song back to the start of its line', () => {
    for (const [reached, back] of [[4, 0], [LINE + 3, LINE]]) {
        const runner = begin(chugSiphon);
        const run = toPlay(runner);
        gulp(runner);
        run.tuneStep = reached;
        gulp(runner);
        assert.ok(run.isSwallowLocked());
        runner.update(DT, input(run.expectedButton)); // too early
        assert.ok(run.chokeTimer > 0);
        assert.equal(run.lastGulp, null, 'the band stops');
        assert.equal(run.tent.act, 'groan');
        assert.equal(gulp(runner), back);
    }
});

test('the band moves to exactly the notes that are heard', () => {
    assert.equal(noteFor('trumpet', gulpNotes(3, 0.05, false))?.midi, TUNE[3]);
    assert.equal(gulpNotes(3, 1, false), null, 'and rests between the gulps');
    assert.equal(fanfareNotes(0), null, 'first the burp');
    assert.equal(fanfareNotes(0.70).melody.midi, 72);
    assert.equal(fanfareNotes(5), null);
});

test('"Oans, zwoa, drei, g\'suffa": evenly, and then the clock runs', () => {
    const runner = new DisciplineRunner({ synth });
    runner.start(tapSprint, { id: 'p1', name: 'BOT', look: 'vroni', promille: 0 });
    const counted = [];
    let started = null;
    runner.run.countIn = (step) => counted.push([step, runner.phaseTimer]);
    runner.run.begin = () => { started = runner.totalTimer; };
    for (let i = 0; i < 30; i++) runner.update(DT, input());
    runner.update(DT, input('START'));
    const from = runner.totalTimer;
    toPlay(runner);
    assert.deepEqual(counted.map(([step]) => step), [0, 1, 2]);
    const beats = [...counted.map(([, at]) => at), started - from];
    for (let i = 1; i < 4; i++) assert.ok(Math.abs(beats[i] - beats[i - 1] - 0.7) < 0.04, `beat ${i}: ${beats}`);
});

test('every figure has a line of its own for the big moment', () => {
    const ids = LOOKS.map((look) => look.id);
    assert.deepEqual(Object.keys(LINES).sort(), [...ids].sort());
    assert.equal(new Set(Object.values(LINES)).size, ids.length);
    for (const id of Object.keys(SHOWERS)) assert.ok(ids.includes(id), id);
});

test('the voices of the tent end with the turn', () => {
    const runner = begin(chugSiphon);
    let running = true;
    runner.run.tent.hum = { setHeat() {}, stop() { running = false; } };
    runner.leave();
    assert.ok(!running);
});

test('a good turn gets the waltz while its card is open, a poor one does not', () => {
    for (const [score, expected] of [[8.2, ['waltz', 'stop']], [3.1, []]]) {
        const heard = [];
        const musicPlayer = {
            currentTrackId: null,
            playTrack(track) { this.currentTrackId = track.id; heard.push(track.id); },
            stop() { if (this.currentTrackId) heard.push('stop'); this.currentTrackId = null; }
        };
        const runner = begin(tapSprint, 'sepp', { musicPlayer, partyTrack: { id: 'waltz', tempo_bpm: 180 } });
        toPlay(runner);
        runner.finish();
        runner.result.calculated_score = score;
        runner.openResultCard();
        runner.leave();
        assert.deepEqual(heard, expected);
    }
});

/** A canvas that takes anything but a colour nobody defined. */
function fakeContext() {
    const target = { calls: 0, createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) };
    return new Proxy(target, {
        get: (_, key) => (key === 'calls' ? target.calls : key in target ? target[key] : (...args) => {
            target.calls++;
            for (const arg of args) assert.ok(typeof arg !== 'number' || Number.isFinite(arg), `${String(key)}(${args})`);
            return { width: 10 };
        }),
        set: (_, key, value) => {
            if (key === 'fillStyle') assert.match(String(value), /^(#[0-9a-f]{6}|rgba?\([\d., ]+\))$/i);
            target[key] = value;
            return true;
        }
    });
}

test('cards at the front table: nobody has more of them than were dealt, and hers are heard', () => {
    let heard = 0;
    let before = 0;
    for (let t = 0; t < 31.2; t += 1 / 60) { // two deals
        const { his, hers, lies, shuffles } = gameAt(t);
        for (const { cards } of [his, hers]) assert.ok(cards >= 0 && cards <= 3, `${cards} at ${t}`);
        assert.ok(lies <= 2 && !(shuffles && his.cards + hers.cards + lies));
        if (his.arm === 'up') assert.equal(lies, 0, 'he leads');
        if (hers.arm === 'up') assert.equal(lies, 1, 'and she has the better one');
        if (slams(before, t)) heard++;
        before = t;
    }
    assert.equal(heard, 6);
});

test('the pretzel only gets smaller while he has it in his mouth, and in the end there is a new one', () => {
    let last = theftAt(0);
    let news = 0;
    for (let t = 0; t < 50; t += 1 / 60) {
        const now = theftAt(t);
        assert.ok(now.left >= 0 && now.left <= 4);
        if (now.left > last.left) assert.equal(now.at, 'mouth');
        if (now.left < last.left) { news++; assert.equal(now.at, 'new'); }
        if (now.whistles) assert.equal(now.at, 'table', 'never with a full mouth');
        last = now;
    }
    assert.equal(news, 1);
});

test('the tent can do everything an event asks of it', SLOW, () => {
    globalThis.document = { createElement: () => ({ getContext: () => fakeContext() }) };
    try {
        for (const [act, early] of [null, ...ACTS].flatMap((each) => [[each, false], [each, true]])) {
            for (const heat of [0, 0.3, 1]) {
                const tent = new Festzelt({ random: () => 0.4, early });
                if (act) tent.react(act, 2, 'PROST!');
                for (let i = 0; i < 12; i++) {
                    if (i % 4 === 0) tent.pulse();
                    tent.update(0.1, { heat, notes: gulpNotes(i, 0.02, true) });
                    const ctx = fakeContext();
                    tent.drawBack(ctx);
                    tent.drawFront(ctx);
                    assert.ok(ctx.calls > 100);
                }
                tent.update(2, { heat });
                assert.equal(tent.act, null, 'and calms down again');
                tent.update(0.1, { heat, beat: 7.5 });
                assert.equal(tent.doing, 'sway');
                tent.drawBack(fakeContext());
                tent.drawFront(fakeContext());
            }
        }
    } finally {
        delete globalThis.document;
    }
});
