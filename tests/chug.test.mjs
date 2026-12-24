/**
 * Chug Siphon without a browser: a bot presses the buttons, time is simulated.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import ChugSiphon from '../js/disciplines/ChugSiphon.js';

// Every synth method does nothing; without an audio context no tone is scheduled.
const synth = new Proxy({}, { get: (_, key) => (key === 'ctx' ? null : () => {}) });

const input = (pressed = null) => ({ isJustPressed: (action) => action === pressed });

function newRun() {
    const chug = new ChugSiphon(null, synth);
    chug.init([{ id: 'p1', name: 'BOT', promille: 0 }], 0);
    return chug;
}

/**
 * @param {(chug: ChugSiphon, dt: number) => string|null} bot returns the button to press
 */
function play(bot, fps = 60) {
    const chug = newRun();
    const dt = 1 / fps;
    for (let frame = 0; frame < fps * 120 && chug.phase !== 'FINISHED'; frame++) {
        let press = null;
        if (chug.phase === 'INTRO' && chug.actionLock <= 0) press = 'START';
        else if (chug.phase === 'PLAYING') press = bot(chug, dt);
        chug.update(dt, input(press));
    }
    assert.equal(chug.phase, 'FINISHED', 'run did not finish');
    return chug.getLastResult();
}

/** Waits for the green window, then needs `reaction` seconds to hit the right button. */
function rhythmBot(reaction) {
    let waited = 0;
    return (chug, dt) => {
        const ready = chug.chokeTimer <= 0 &&
            (chug.swallowTimer <= 0 || chug.getSwallowProgress() >= chug.holdRatio);
        if (!ready) {
            waited = 0;
            return null;
        }
        waited += dt;
        if (waited < reaction) return null;
        waited = 0;
        return chug.expectedButton;
    };
}

test('the time curve: full marks up to 4 s, then 0.6 per second', () => {
    const points = [[3.4, 10], [4.0, 10], [4.12, 9.9], [4.97, 9.4], [6.38, 8.6], [8.08, 7.6], [60, 1]];
    for (const [time, score] of points) assert.equal(ChugSiphon.scoreForTime(time), score, `${time} s`);
});

test('a flawless run takes about 3.5 s and scores 10.0', () => {
    const run = play(rhythmBot(0));
    assert.equal(run.chokes, 0);
    assert.ok(run.raw_value > 3 && run.raw_value < 4, `${run.raw_value} s`);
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
    const run = play((chug, dt) => {
        timer += dt;
        if (timer < 0.1) return null;
        timer = 0;
        return chug.expectedButton;
    });
    assert.ok(run.chokes > 3, `${run.chokes} chokes`);
    assert.ok(run.calculated_score < 6, `${run.calculated_score}`);
});

test('the frame rate of the device does not decide the game', () => {
    const times = [30, 60, 144].map((fps) => play(rhythmBot(0.1), fps).raw_value);
    assert.ok(Math.max(...times) - Math.min(...times) < 0.3, times.join(' / '));
});
