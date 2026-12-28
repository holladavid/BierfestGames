/** The Fair Run with a thumb that taps instead of holding: strides, breath, and that hammering does not win. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Runner, { DOES } from '../js/disciplines/fair-run/Runner.js';
import { LONG, RUNS, TROTS, dice } from '../js/disciplines/fair-run/course.js';
import { wordsFor } from '../js/disciplines/fair-run/hud.js';
import { Held, STRIDES, Tapped, legsNow } from '../js/disciplines/fair-run/legs.js';
import { textWidth } from '../js/render/PixelFont.js';
import { seeded } from './bots.mjs';
import { LEVELS, THUMBS, legs, thumb } from './run-bots.mjs';

const DT = 1 / 60;
const median = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
const steady = (pace) => thumb([pace, 0], () => 0.5);

/** Nothing in the way, and somebody who taps that often a second. */
function strides(pace, seconds) {
    const runner = new Runner({}, [], { open: [], legs: new Tapped() });
    const taps = steady(pace);
    runner.start();
    for (let t = 0; t < seconds; t += DT) runner.update(DT, taps(pace > 0, DT), false);
    return runner;
}

/** A whole run. `wants` (runner, what the bot wants): whether the thumb goes on tapping between the stations. */
function evening(level, seed, { tapped = true, rhythm = THUMBS[level], wants = (_, runs) => runs } = {}) {
    const runner = new Runner({ promille: 0.5 }, LONG.obstacles(dice(seed)), { random: seeded(seed + 77), legs: tapped ? new Tapped() : new Held() });
    const bot = legs(level, seeded(seed + 5), { loo: [2] });
    const taps = thumb(rhythm, seeded(seed + 9));
    runner.start();
    while (runner.does !== DOES.DONE && runner.time < 400) {
        const { runs, jumps } = bot(runner);
        runner.update(DT, !tapped || runner.does === DOES.STOPS ? runs : taps(wants(runner, runs), DT), jumps);
    }
    return runner;
}
const evenings = (level, options) => median(Array.from({ length: 40 }, (_, i) => evening(level, i * 3 + 1, options).time));

test('holding is what it always was: run, or do not', () => {
    const held = new Held();
    held.push(DT, true);
    assert.equal(held.drive, 1);
    held.push(DT, false);
    assert.deepEqual([held.drive, held.taps, held.late], [0, false, 0]);
});

test('every tap is a stride: four a second are a run, fewer something in between, one now and then a trot', () => {
    const at = (pace) => (strides(pace, 4).x - strides(pace, 2).x) / 2; // px/s, once they are going
    assert.ok(Math.abs(at(STRIDES.runs) - RUNS) < 6, `${at(STRIDES.runs)}`);
    assert.ok(at(1.2) - TROTS < (RUNS - TROTS) / 3, `${at(1.2)}`);
    const list = [0, 2.2, 3, 3.6, 4.2, 5.4, 6.6].map(at);
    list.slice(1).forEach((speed, i) => assert.ok(speed > list[i], `${list.map(Math.round)}`));
    assert.ok(list.at(-1) < RUNS * 1.12, 'a sprint is only a little faster');
});

test('whoever stops tapping trots within a second, and whoever just holds the button gets nowhere', () => {
    const runner = strides(STRIDES.runs, 3);
    let t = 0;
    while (runner.speed > TROTS + 6) { runner.update(DT, false, false); t += DT; }
    assert.ok(t > 0.2 && t < 1, `${t} s`);
    const held = new Runner({}, [], { open: [], legs: new Tapped() });
    held.start();
    for (t = 0; t < 3; t += DT) held.update(DT, true, false);
    assert.ok(held.speed < TROTS + 2, `${held.speed}`);
});

test('a sprint takes the breath away: the stitch comes in half the time', () => {
    const lasts = (pace) => {
        const runner = new Runner({}, [], { open: [], legs: new Tapped() });
        const taps = steady(pace);
        runner.start();
        while (runner.does !== DOES.STITCH && runner.time < 60) runner.update(DT, taps(true, DT), false);
        return runner.time;
    };
    assert.ok(lasts(4.2) > 9 && lasts(4.2) < 14, `${lasts(4.2)}`);
    assert.ok(lasts(6.8) < lasts(4.2) * 0.6, `${lasts(6.8)}`);
});

test('tapped or held: the same people need about the same time, and hammering does not win', () => {
    for (const level of LEVELS) {
        const [taps, holds] = [evenings(level), evenings(level, { tapped: false })];
        assert.ok(taps >= holds * 0.99 && taps < holds * 1.12, `${level}: ${taps.toFixed(1)} s against ${holds.toFixed(1)} s`);
    }
    const good = evenings('regular');
    for (const pace of [5, 7]) {
        const hammers = evenings('regular', { rhythm: [pace, 0.15], wants: () => true });
        assert.ok(hammers > good + 2, `${pace} a second without a rest: ${hammers.toFixed(1)} s against ${good.toFixed(1)} s`);
    }
});

test('the address says which: the rules and the words say so as well, and they fit', async () => {
    assert.ok(legsNow() instanceof Held);
    const runner = strides(3, 1);
    for (const pace of [0, 2, 3, 4.2, 6.8]) for (const pulse of [0, 0.9]) {
        Object.assign(runner.legs, { pace, since: 0 });
        runner.pulse = pulse;
        for (const started of [true, false]) for (const word of wordsFor({ runner, started })) {
            assert.ok(!word.includes('HOLD') && textWidth(word, 6) <= 45, word);
        }
    }
    globalThis.location = { search: '?event=6&legs=tap' };
    try {
        assert.ok(legsNow() instanceof Tapped);
        const { default: event } = await import('../js/disciplines/fair-run/index.js?tapped');
        assert.ok(event.rules[0].text.includes('TAP') || event.rules.some(({ text }) => text.startsWith('TAP [A]')));
        for (const { text } of event.rules) assert.ok(textWidth(text, 7) <= 190, text);
    } finally {
        delete globalThis.location;
    }
    assert.ok(legsNow() instanceof Held);
});
