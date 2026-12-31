/**
 * The testing office: what it makes of the pictures it has counted, what stands in the report, and the way through
 * its form. Whether the scenes really run is seen in a real browser (tests/e2e/smoke.mjs).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import Meter, { GRADES, gradeOf, lateShare, rateOf, savesBattery } from '../js/core/Meter.js';
import CheckScreen, { SAYS, VERDICTS } from '../js/ui/CheckScreen.js';
import { canWrite, reportOf } from '../js/ui/check/report.js';
import { SCENES } from '../js/ui/check/scenes.js';
import { textWidth } from '../js/render/PixelFont.js';
import { STATES } from '../js/core/StateMachine.js';

/** `pattern`: the gaps between the pictures, over and over; `work` on each of them. */
function measured(pattern, work = 5, many = 300) {
    const meter = new Meter();
    for (let i = 0; i < many; i++) meter.add(pattern[i % pattern.length], work);
    return meter.result;
}

test('the meter counts pictures, and not what happens while nobody looks', () => {
    const meter = new Meter();
    assert.equal(meter.result, null);
    for (let i = 0; i < 60; i++) meter.add(1000 / 60, i < 50 ? 4 : 9);
    meter.add(42000, 3); // the phone was in a pocket
    meter.add(0, 3);
    const { frames, fps, beat, work, busiest, longest } = meter.result;
    assert.deepEqual([frames, Math.round(fps), Math.round(beat), work, busiest, Math.round(longest)], [60, 60, 17, 4, 9, 17]);
});

test('which screen it is, is told by the scene that runs best', () => {
    for (const rate of [30, 60, 90, 120, 144]) {
        const best = measured([1000 / rate]);
        assert.equal(rateOf([measured([1000 / rate * 2]), best]), rate);
        assert.equal(gradeOf(best, rate), 'smooth', `${rate}/s, every one on time`);
    }
});

test('the grades say what somebody sees who plays', () => {
    const hitch = (every, ms) => measured([...Array(every).fill(16.7), ms]);
    assert.equal(gradeOf(measured([16.7]), 60), 'smooth');
    assert.equal(gradeOf(measured([16.7]), 120), 'smooth', '60 of 120 are enough for beer');
    assert.equal(gradeOf(hitch(20, 34), 60), 'smooth', 'one in twenty comes late');
    assert.equal(gradeOf(hitch(99, 200), 60), 'fine', 'it has jumped once or twice');
    assert.equal(gradeOf(measured([16.7, 16.7, 33.4]), 60), 'limps');
    assert.equal(gradeOf(hitch(99, 700), 60), 'limps', 'everything stands still, and then goes on');
    assert.equal(gradeOf(measured([50]), 60), 'stuck');
    assert.equal(gradeOf(measured([33.4]), 60), 'limps', 'half of them on a screen that could do more');
    assert.equal(lateShare(measured([16.7, 33.4]), 60), 0.5);
    for (const grade of GRADES) assert.ok(VERDICTS[grade], grade);
});

test('half the pictures and nothing to do: that is the battery, not the game', () => {
    assert.ok(savesBattery([measured([33.4], 6)], 30));
    assert.ok(!savesBattery([measured([33.4], 25)], 30), 'this one is really busy');
    assert.ok(!savesBattery([measured([16.7], 6)], 60));
});

const DEVICE = {
    browser: 'Mozilla/5.0 (a telephone)', window: [844, 390], screen: [844, 390], pixels: 3, picture: [2532, 1170], shown: 'in the browser', cores: 6, memory: undefined,
    fingers: 5, pads: 0, loaded: 1900, files: 250, bytes: 2.2e6, storage: true, sound: { state: 'running', rate: 48000, latency: 12, muted: false }
};
const QUIET = { ms: 40, seconds: 7, gaps: 0, missing: 0 };
const report = (over = {}) => reportOf({
    version: 'v1.2.3', now: new Date(Date.UTC(2026, 11, 31, 8)), device: DEVICE, thumbs: 'both', ear: 'yes',
    scenes: [{ name: 'THE FULL TENT', opened: 120, result: measured([16.7]), music: QUIET }], ...over
});

test('the report names what does not work, and leaves nothing half said', () => {
    const good = report();
    assert.match(good, /^BIERFEST GAMES v1\.2\.3 - TESTING OFFICE, FORM 7B\n2026-12-31 08:00 UTC\n/);
    assert.match(good, /THE FULL TENT +60 +5\.0 +5\.0 +17 +0% +120 +1% {2}smooth/);
    assert.doesNotMatch(good, /undefined|NaN|\?|GAP|battery|has left/);

    const bad = report({
        device: { ...DEVICE, storage: false, sound: null }, thumbs: 'one', ear: 'no', away: 2,
        scenes: [{ name: 'THE FAIR RUN', opened: 900, result: measured([33.4], 6), music: { ms: 700, seconds: 7, gaps: 3, missing: 1.24 } }]
    });
    for (const line of [/NOTHING CAN BE KEPT HERE/, /Sound +NONE/, /ONLY ONE AT A TIME/, /HAS HEARD NOTHING/, /10%, 3 GAPS, 1\.2 s/, /saving its battery/, /left 2 times/]) assert.match(bad, line);
    assert.match(report({ scenes: [], thumbs: null, ear: null, device: { ...DEVICE, cores: undefined } }), /Thumbs +not asked/, 'somebody has stopped him');
});

test('a browser that keeps nothing is found out, and nothing is left behind', () => {
    const drawer = {};
    assert.ok(canWrite({ setItem: (key, value) => { drawer[key] = value; }, removeItem: (key) => { delete drawer[key]; } }));
    assert.deepEqual(drawer, {});
    assert.ok(!canWrite(null));
    assert.ok(!canWrite({ setItem() { throw new Error('full'); } }));
});

test('what he says fits beside him, and he says it once', () => {
    const lines = [...Object.values(SAYS), ...Object.values(VERDICTS).map(({ says }) => says), ...SCENES.map(({ says }) => says)];
    assert.equal(new Set(lines).size, lines.length);
    for (const line of lines) assert.ok(textWidth(line, '6px monospace') + 5 <= 250, line);
    for (const { name } of SCENES) assert.ok(textWidth(name, 'bold 7px monospace') < 96, `${name} runs into the next column of the plate`);
    assert.equal(STATES.CHECK, 'CHECK');
});

// --- The way through the form ------------------------------------------------------------------------

/** An app in which every scene is a black box. */
function office() {
    const heard = [];
    const synth = new Proxy({}, { get: (_, name) => (name === 'ctx' ? null : name === 'getMuted' ? () => false : () => heard.push(name)) });
    const app = {
        version: 'v0', renderer: { ctx: {}, renderStatusHeader() {} }, synth, loop: { onFrame: null }, transition: { start() {} },
        input: { isMobileMode: () => true }, musicPlayer: { made: { ms: 0, seconds: 0, gaps: 0, missing: 0 }, stop() { heard.push('silence'); } }
    };
    const open = { now: 0, closed: 0 };
    const screen = new CheckScreen(app, {
        scenes: SCENES.map((scene) => ({ ...scene, open: () => { open.now++; return { update() {}, render() {}, close() { open.now--; open.closed++; } }; } }))
    });
    screen.enter();
    let held = {};
    const step = (seconds, keys = {}) => {
        for (let t = 0; t < seconds; t += 1 / 60) {
            const was = held;
            held = keys;
            screen.update(1 / 60, { isPressed: (key) => Boolean(held[key]), isJustPressed: (key) => Boolean(held[key] && !was[key]) });
            app.loop.onFrame?.(1000 / 60, 5);
        }
    };
    return { app, screen, step, open };
}

test('two thumbs, one ear, five scenes, one stamp', () => {
    const { app, screen, step, open } = office();
    step(0.2, { START: true });
    assert.equal(screen.step, 'ask', 'the tap that has called him does not start anything');
    step(1);
    step(0.1, { START: true });
    assert.equal(screen.step, 'thumbs');
    step(1, { BUTTON_A: true });
    assert.equal(screen.thumbs, null);
    step(2, { BUTTON_A: true, BUTTON_B: true });
    assert.deepEqual([screen.step, screen.thumbs], ['thumbs', 'both'], 'as long as they are down he waits');
    step(0.1);
    assert.equal(screen.step, 'ear');
    step(1.2);
    step(0.05, { BUTTON_B: true });
    assert.deepEqual([screen.ear, screen.step, open.now], ['yes', 'scene', 1]);
    step(SCENES.reduce((sum, { seconds }) => sum + seconds, 0) + 1);
    assert.deepEqual([screen.step, screen.scenes.length, open.now, open.closed], ['form', SCENES.length, 0, SCENES.length]);
    assert.deepEqual([screen.grade, screen.rate], ['smooth', 60]);
    assert.ok(screen.scenes.every(({ result, music }) => result.frames > 200 && music.gaps === 0));
    step(1);
    step(0.1, { BUTTON_A: true });
    assert.ok(screen.wantsExit);
    screen.leave();
    assert.equal(app.loop.onFrame, null, 'and from now on nobody is measured any more');
});

test('nobody does anything: he writes that down and goes on', () => {
    const { screen, step } = office();
    step(1);
    step(0.05, { START: true });
    step(26);
    assert.deepEqual([screen.thumbs, screen.ear, screen.step], ['none', null, 'scene']);
});

test('only one thumb at a time is written down as well', () => {
    const { screen, step } = office();
    step(1);
    step(0.05, { START: true });
    step(1);
    for (let i = 0; i < 10; i++) { step(0.5, { BUTTON_A: true }); step(0.5, { BUTTON_B: true }); }
    assert.equal(screen.thumbs, 'one');
});

test('in a pocket nothing is measured, and Esc ends it', () => {
    const { screen, step, open } = office();
    step(1);
    step(0.05, { START: true });
    step(26);
    const seen = screen.scenes.length;
    screen.setHidden(true);
    assert.equal(open.now, 0);
    step(20);
    assert.equal(screen.scenes.length, seen);
    screen.setHidden(false);
    assert.deepEqual([open.now, screen.away, screen.time], [1, 1, 0], 'the same scene, from the beginning');
    step(1);
    step(0.05, { PAUSE: true });
    assert.deepEqual([screen.step, open.now, screen.scenes.length, screen.says], ['ask', 0, 0, SAYS.stopped]);
});
