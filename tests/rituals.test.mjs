/**
 * What happens between the rules and the countdown: sixteen rituals, and a hand from close up
 * that takes hold finger by finger. Anybody in a hurry can skip it.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import DisciplineRunner from '../js/disciplines/DisciplineRunner.js';
import Tournament from '../js/core/Tournament.js';
import { DISCIPLINES as ALL } from '../js/disciplines/registry.js';
import { textWidth } from '../js/render/PixelFont.js';
import WarmUp from '../js/shared/WarmUp.js';
import { GRIP, HANDS, cuesOf, drawCloseUp, fingerAt } from '../js/shared/athlete/closeUp.js';
import { LOOKS } from '../js/shared/athlete/looks.js';
import { RITUALS, drawRitual } from '../js/shared/athlete/rituals/index.js';
import tapSprint from './fixtures/tap-sprint.js';

const DISCIPLINES = ALL.filter(({ duel, table }) => !duel && !table); // those have a flow of their own (duel.test.mjs, bottle-caps.test.mjs)

/** Notes where everything lands on the screen. */
function recorder() {
    const boxes = [];
    const stack = [];
    let [dx, dy, fill] = [0, 0, ''];
    return {
        boxes, font: '', textAlign: '',
        save() { stack.push([dx, dy]); }, restore() { [dx, dy] = stack.pop(); },
        translate(x, y) { dx += x; dy += y; }, beginPath() {}, rect() {}, clip() {}, clearRect() {},
        set fillStyle(value) { assert.equal(typeof value, 'string'); fill = value; }, get fillStyle() { return fill; },
        fillRect(x, y, w, h) {
            assert.ok([x, y, w, h].every(Number.isInteger), `half a pixel: ${[x, y, w, h]}`);
            boxes.push({ x: x + dx, y: y + dy, w, h, fill });
        },
        drawImage() {}
    };
}
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: recorder }) };

const FRAME = 1 / 12;
const moments = (seconds) => Array.from({ length: Math.floor(seconds / FRAME) + 1 }, (_, i) => i * FRAME + 0.001);
const poseAt = (id, t) => ({ crouch: 0, air: 0, feet: [0, 0], act: {}, ...RITUALS[id].pose(t) });

test('everybody has a habit and a hand of their own, and it does not take long', () => {
    const ids = LOOKS.map((look) => look.id).sort();
    assert.deepEqual(Object.keys(RITUALS).sort(), ids);
    assert.deepEqual(Object.keys(HANDS).sort(), ids);
    assert.equal(new Set(Object.values(RITUALS).map((ritual) => ritual.line)).size, 16);
    for (const id of ids) {
        const { seconds, line, cues } = RITUALS[id];
        assert.ok(seconds >= 3.5 && seconds <= 4.5, `${id}: ${seconds} s`);
        const plate = textWidth('MMMMMMMMMM: ', 'bold 8px monospace') + textWidth(line, 'bold 8px monospace') + textWidth('SPACE: SKIP', '7px monospace');
        assert.ok(plate < 300, `${id}: the line does not fit the sign`);
        assert.ok(cues.length >= 4, `${id} is too quiet`);
        assert.ok(cues.every(([at, play]) => at >= 0 && at < seconds && typeof play === 'function'), `${id}: a sound that nobody hears`);
    }
});

test('no part of it is cut off, neither in the headline nor at the edge', () => {
    for (const look of LOOKS) {
        for (const x of [138, 140]) { // where they stand at the funnel and at the maypoles
            for (const t of moments(RITUALS[look.id].seconds)) {
                const ctx = recorder();
                drawRitual(ctx, look, x, 172, t);
                const words = ctx.boxes.filter((b) => b.fill === '#000000' && b.h === 15); // the bubbles
                for (const b of words) assert.ok(b.x + b.w <= 320 && b.y >= 26, `${look.id} at ${t.toFixed(2)}: a bubble to ${b.x + b.w}, ${b.y}`);
                assert.ok(ctx.boxes.every((b) => b.y + b.h <= 180), `${look.id} at ${t.toFixed(2)}: below the stage`);
            }
        }
    }
});

test('twelve drawn phases a second, and at the end everybody stands as if nothing had been', () => {
    const picture = (look, t) => { const ctx = recorder(); drawRitual(ctx, look, 140, 172, t); return JSON.stringify(ctx.boxes); };
    for (const look of LOOKS) {
        const { seconds } = RITUALS[look.id];
        assert.equal(picture(look, 1.01), picture(look, 1.07), `${look.id} moves between two phases`);
        const pictures = new Set(moments(seconds).map((t) => picture(look, t)));
        assert.ok(pictures.size > 18, `${look.id}: only ${pictures.size} different pictures`);
        const last = poseAt(look.id, seconds);
        assert.deepEqual([last.crouch, last.air, last.feet], [0, 0, [0, 0]], look.id);
        assert.ok(!Object.values(last.act).some(Boolean), `${look.id} leaves something behind`);
    }
});

test('nobody stretches one straight arm up: here that would be no joke', () => {
    for (const { id } of LOOKS) {
        for (const t of moments(RITUALS[id].seconds)) {
            const pose = poseAt(id, t);
            if (pose.arms === 'stretch') assert.ok(pose.angle <= 0.1, `${id} at ${t.toFixed(2)}`);
        }
    }
});

test('the fingers play, then they close one after the other', () => {
    for (const { id } of LOOKS) {
        const fingers = (t) => [0, 1, 2, 3].map((i) => fingerAt(id, t, i));
        const played = moments(GRIP.closes).some((t) => fingers(t).some(({ lift, curl }) => Math.abs(lift) > 0.3 || curl > 0.5));
        assert.ok(played, `${id} just takes hold`);
        const when = [0, 1, 2, 3].map((i) => moments(GRIP.seconds).find((t) => t > GRIP.closes && fingerAt(id, t, i).curl === 1));
        const posh = HANDS[id].plays === 'posh'; // the little finger stays out
        assert.equal(when[3] === undefined, posh, id);
        assert.ok(when[0] < when[1] && when[1] < when[2] && (posh || when[2] < when[3]), `${id}: ${when}`);
        for (const kind of ['handle', 'hose']) {
            const cues = cuesOf(id, kind);
            assert.ok(cues.every(([at], i) => at < GRIP.seconds && (i === 0 || at >= cues[i - 1][0])), `${id}: sounds out of order`);
            for (const t of moments(GRIP.seconds)) drawCloseUp(recorder(), LOOKS.find((look) => look.id === id), kind, t);
        }
    }
});

// --- In a turn ---------------------------------------------------------------------

const synth = new Proxy({}, { get: (_, key) => (key === 'ctx' ? null : () => {}) });
const input = (...pressed) => ({ isJustPressed: (action) => pressed.includes(action), isPressed: () => false });
const step = (runner, seconds, ...pressed) => {
    runner.update(1 / 60, input(...pressed));
    for (let t = 1 / 60; t < seconds; t += 1 / 60) runner.update(1 / 60, input());
};
function open(discipline, look = 'sepp') {
    const runner = new DisciplineRunner({ synth });
    runner.start(discipline, { id: 'p1', name: 'BOT', sponsor: null, look, promille: 0 });
    let held = 0;
    const take = runner.run.takeHold.bind(runner.run);
    runner.run.takeHold = () => { held++; take(); };
    step(runner, 0.5);
    step(runner, 0.1, 'START');
    return { runner, held: () => held };
}

test('rules, ritual, grip, countdown: whoever waits sees all of it', () => {
    for (const discipline of DISCIPLINES) {
        const { runner, held } = open(discipline);
        assert.equal(runner.phase, 'WARMUP', discipline.id);
        assert.equal(runner.controls().labels.start, 'SKIP');
        assert.ok(runner.run.warmUp.acting);
        step(runner, RITUALS.sepp.seconds);
        assert.equal(held(), 1, `${discipline.id}: the hand does not know what to hold`);
        step(runner, runner.warmUp.seconds - runner.warmUp.age + 0.05);
        assert.equal(runner.phase, 'COUNTDOWN');
        assert.equal(runner.run.warmUp, null);
        step(runner, 2.5);
        assert.equal(runner.phase, 'PLAYING');
        assert.equal(held(), 1);
    }
});

test('a tap skips it, but not the one that closed the rules', () => {
    for (const discipline of DISCIPLINES) {
        const { runner, held } = open(discipline);
        step(runner, 0.1, 'START');
        assert.equal(runner.phase, 'WARMUP', 'a double tap');
        step(runner, 0.4);
        step(runner, 0.1, 'BUTTON_A');
        assert.equal(runner.phase, 'COUNTDOWN');
        assert.equal(held(), 1, 'the hand is in place all the same');
        step(runner, 2.5);
        assert.equal(runner.phase, 'PLAYING');
    }
});

test('nothing to take hold of, or nobody to do it: straight to the countdown', () => {
    assert.equal(open(tapSprint).runner.phase, 'COUNTDOWN');
    assert.equal(open(DISCIPLINES[0], null).runner.phase, 'COUNTDOWN');
});

test('every sound is heard once', () => {
    const heard = [];
    const warmUp = new WarmUp({ look: 'resi', kind: 'hose', after: 0.4, synth });
    warmUp.cues = warmUp.cues.map(([at]) => [at, () => heard.push(at)]);
    const all = warmUp.cues.map(([at]) => at);
    while (!warmUp.over) warmUp.update(1 / 60);
    assert.deepEqual(heard, all);
});

test('whoever has been seen before gets to the point: the best two seconds and a grip', () => {
    for (const { id } of LOOKS) {
        const { highlight: [from, to], seconds, cues } = RITUALS[id];
        assert.ok(from > 0 && to <= seconds && to - from >= 1.6 && to - from <= 2.1, `${id}: ${from} to ${to}`);
        assert.ok(cues.some(([at]) => at >= from && at < to), `${id}: the best of it is silent`);
        const full = new WarmUp({ look: id, kind: 'handle', after: 0.4, synth });
        const short = new WarmUp({ look: id, kind: 'handle', after: 0.4, short: true, synth });
        assert.ok(short.seconds < full.seconds * 0.66, `${id}: ${short.seconds}`);
        assert.ok(short.cues.length < full.cues.length);
        assert.ok(short.cues.every(([at], i) => at >= 0 && at <= short.seconds && (i === 0 || at >= short.cues[i - 1][0])), id);
        short.update(0.1);
        assert.ok(short.acting);
        short.update(to - from);
        assert.ok(!short.acting && !short.over);
    }
});

test('the full ritual is shown once per contestant and evening', () => {
    const runner = new DisciplineRunner({ synth });
    const player = { id: 'p1', name: 'BOT', sponsor: null, look: 'sepp', promille: 0 };
    const tournament = new Tournament();
    tournament.begin([player], DISCIPLINES);
    const seen = DISCIPLINES.map((discipline) => {
        runner.start(discipline, player);
        step(runner, 0.5);
        step(runner, 0.1, 'START');
        return runner.warmUp.short;
    });
    assert.deepEqual(seen, seen.map((_, i) => i > 0));
    tournament.restart();
    assert.equal(player.introduced, true, 'a rematch: everybody knows him');
    tournament.begin([player], DISCIPLINES);
    assert.equal(player.introduced, false, 'a new evening');
});
