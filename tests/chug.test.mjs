/**
 * Chug Siphon without a browser: a bot presses the buttons, time is simulated.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import DisciplineRunner from '../js/disciplines/DisciplineRunner.js';
import chugSiphon from '../js/disciplines/chug-siphon/index.js';
import ChugSiphonRun from '../js/disciplines/chug-siphon/ChugSiphonRun.js';
import { LEAVES_AT } from '../js/disciplines/chug-siphon/karl.js';
import { beatsOf } from '../js/disciplines/chug-siphon/sounds.js';
import { LEVELS, seeded, throat } from './bots.mjs';

// Every synth method does nothing; without an audio context no tone is scheduled.
const synth = new Proxy({}, { get: (_, key) => (key === 'ctx' ? null : () => {}) });

const input = (pressed = null) => ({ isJustPressed: (action) => action === pressed });

function newTurn() {
    const runner = new DisciplineRunner({ synth });
    runner.start(chugSiphon, { id: 'p1', name: 'BOT', promille: 0 });
    return runner;
}

/**
 * @param {(run: ChugSiphonRun, dt: number) => string|null} bot returns the button to press
 */
function play(bot, fps = 60) {
    const turn = newTurn();
    const dt = 1 / fps;
    for (let frame = 0; frame < fps * 120 && turn.phase !== 'FINISHED'; frame++) {
        let press = null;
        if (turn.phase === 'INTRO' && turn.actionLock <= 0) press = 'START';
        else if (turn.phase === 'PLAYING') press = bot(turn.run, dt);
        turn.update(dt, input(press));
    }
    assert.equal(turn.phase, 'FINISHED', 'run did not finish');
    return turn.result;
}

/** Waits for the green window, then needs `reaction` seconds to hit the right button. */
function rhythmBot(reaction) {
    let waited = 0;
    return (run, dt) => {
        const ready = run.chokeTimer <= 0 &&
            (run.swallowTimer <= 0 || run.getSwallowProgress() >= run.holdRatio);
        if (!ready) {
            waited = 0;
            return null;
        }
        waited += dt;
        if (waited < reaction) return null;
        waited = 0;
        return run.expectedButton;
    };
}

test('the time curve: full marks up to 8 s, then 0.6 per second, and from 12 s on less', () => {
    const points = [[6.8, 10], [8.0, 10], [8.2, 9.9], [9.0, 9.4], [12, 7.6], [14, 6.9], [20, 4.8], [60, 1]];
    for (const [time, score] of points) assert.equal(ChugSiphonRun.scoreForTime(time), score, `${time} s`);
});

test('a flawless run takes about 7 s and scores 10.0', () => {
    const run = play(rhythmBot(0));
    assert.equal(run.mistakes, 0);
    assert.ok(run.raw_value > 6.4 && run.raw_value < 7.5, `${run.raw_value} s`);
    assert.equal(run.calculated_score, 10);
});

test('slower reactions give clearly different scores', () => {
    const [quick, average, slow] = [0.1, 0.18, 0.25].map((r) => play(rhythmBot(r)));
    assert.ok(quick.calculated_score > average.calculated_score);
    assert.ok(average.calculated_score > slow.calculated_score);
    assert.ok(slow.calculated_score < 8.5, `${slow.calculated_score}`);
});

test('mashing is punished', () => {
    let timer = 0;
    const run = play((current, dt) => {
        timer += dt;
        if (timer < 0.1) return null;
        timer = 0;
        return current.expectedButton;
    });
    assert.ok(run.mistakes > 3, `${run.mistakes} chokes`);
    assert.ok(run.calculated_score < 6, `${run.calculated_score}`);
});

test('the frame rate of the device does not decide the game', () => {
    const times = [30, 60, 144].map((fps) => play(rhythmBot(0.1), fps).raw_value);
    assert.ok(Math.max(...times) - Math.min(...times) < 0.8, times.join(' / ')); // thirty gulps, half a frame each
});

// --- The song, the flow and the rush ----------------------------------------------------

/** A run of its own that has just begun, and a frame of it. */
function funnel(promille = 0) {
    const run = new ChugSiphonRun({ player: { name: 'BOT', promille }, synth, say() {}, isMobile: () => false });
    run.begin();
    const frame = (press = null) => { run.animate(1 / 60); return run.play(1 / 60, input(press)); };
    /** Waits for the green and `late` seconds more, then taps. */
    const gulp = (late = 0) => {
        while (run.isSwallowLocked()) frame();
        for (let t = 0; t < late; t += 1 / 60) frame();
        return frame(run.expectedButton);
    };
    return { run, frame, gulp };
}

test('a gulp is as long as its note, and a long one is a big one', () => {
    const { run, gulp } = funnel();
    const seen = [];
    for (let i = 0; i < 7; i++) {
        const before = run.liquid;
        gulp();
        seen.push({ step: run.tuneStep, red: run.swallowDuration * run.holdRatio, size: before - run.liquid });
    }
    // after gulp n the swallow lasts as long as note n + 1: long | long, short short short, long, short
    const long = seen.filter(({ step }) => beatsOf(step) === 3).map(({ red }) => red);
    const short = seen.filter(({ step }) => beatsOf(step) === 1).map(({ red }) => red);
    assert.ok(long.length === 2 && short.length === 5);
    assert.ok(Math.min(...long) > Math.max(...short) * 1.7, 'to be told apart without counting');
    assert.ok(seen[1].size > seen[2].size * 1.25, `${seen[1].size} against ${seen[2].size}`);
});

test('gulp after gulp in the green gets it flowing; too late, and it starts again', () => {
    const { run, gulp } = funnel();
    for (let i = 0; i < 6; i++) gulp();
    assert.equal(run.combo, 5, 'the first one is only the beginning');
    gulp(0.3);
    assert.deepEqual([run.combo, run.chokeCount], [0, 0], 'too late is no cough');
});

test('when Karl jumps there is no more waiting, and the wrong side costs a hiccup, not a cough', () => {
    const { run, frame, gulp } = funnel();
    while (run.rush === null) gulp();
    assert.ok(run.liquid <= run.maxLiquid * LEAVES_AT);
    frame();
    assert.notEqual(run.karlLeft, null, 'he is the signal');
    for (let i = 0; i < 6; i++) frame();
    const wrong = run.expectedButton === 'BUTTON_A' ? 'BUTTON_B' : 'BUTTON_A';
    frame(wrong);
    const before = run.liquid;
    assert.ok(run.hiccup > 0 && run.chokeCount === 0);
    frame(run.expectedButton);
    assert.equal(run.liquid, before, 'nothing goes down during a hiccup');
    let taps = 0;
    for (let i = 0; i < 600 && run.liquid > 0; i++) {
        const tap = i % 7 === 0 && run.hiccup <= 0;
        if (tap) taps++;
        if (frame(tap ? run.expectedButton : null)) break;
    }
    assert.equal(run.liquid, 0);
    assert.ok(taps >= 9 && taps <= 14, `${taps} taps`);
});

test('nobody is through in a moment, and there is something left to learn', () => {
    const runs = 120;
    const middle = {};
    const random = Math.random;
    try {
        for (const level of LEVELS) {
            const times = [];
            for (let seed = 1; seed <= runs; seed++) {
                Math.random = seeded(seed);
                const { run } = funnel();
                const bot = throat(level, seeded(seed * 7919));
                while (!run.play(1 / 60, bot(run))) run.animate(1 / 60);
                times.push(run.elapsed);
            }
            times.sort((a, b) => a - b);
            middle[level] = { time: times[runs / 2], records: times.filter((time) => time < chugSiphon.record).length / runs };
        }
    } finally {
        Math.random = random;
    }
    const text = JSON.stringify(middle);
    assert.ok(middle.first.time > middle.guest.time + 2.5 && middle.guest.time > middle.regular.time + 2 && middle.regular.time > middle.champion.time + 0.6, text);
    assert.ok(middle.champion.time > 7.5, text);
    assert.ok(middle.guest.records < 0.05 && middle.regular.records > 0.05 && middle.regular.records < 0.4, text);
});
