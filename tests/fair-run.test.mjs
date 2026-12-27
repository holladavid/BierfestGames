/** The Fair Run: the way and what is in it, legs and pulse, the shadow of the fastest, and whether all of it can be painted. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Tournament from '../js/core/Tournament.js';
import DisciplineRunner from '../js/disciplines/DisciplineRunner.js';
import { DISCIPLINES } from '../js/disciplines/registry.js';
import { scoreOf } from '../js/disciplines/fair-run/FairRun.js';
import Runner, { DOES, MISHAPS } from '../js/disciplines/fair-run/Runner.js';
import { KINDS, LENGTH, PROPS, RUNS, STATIONS, TROTS, blocks, dice, obstacles, roundOf, waitFor } from '../js/disciplines/fair-run/course.js';
import { drawFar, drawSky } from '../js/disciplines/fair-run/backdrop.js';
import { GUESTS, POSES, drawFolk, drawRunner, faceOf } from '../js/disciplines/fair-run/folk.js';
import { wordsFor } from '../js/disciplines/fair-run/hud.js';
import fairRun from '../js/disciplines/fair-run/index.js';
import { drawRides } from '../js/disciplines/fair-run/rides.js';
import { hourOf, prepare } from '../js/disciplines/fair-run/scene.js';
import { partsOf } from '../js/disciplines/fair-run/things.js';
import { LIGHTS, STEPS } from '../js/render/light.js';
import { Tracing, plate } from '../js/render/plate.js';
import { textWidth } from '../js/render/PixelFont.js';
import { view } from '../js/render/view.js';
import { LOOKS } from '../js/shared/athlete/looks.js';
import { seeded } from './bots.mjs';
import { LEVELS, legs } from './run-bots.mjs';

const DT = 1 / 60;
Math.random = seeded(1972);
const synth = new Proxy({}, { get: (_, key) => (key === 'ctx' ? null : () => {}) });

/** Somebody on a way with only these things in it: [kind, x, phase]. */
function on(things = [], player = {}) {
    const runner = new Runner(player, things.map(([kind, x, phase = 0], id) => ({ id, kind, x, w: KINDS[kind].wide, phase })));
    runner.start();
    const go = (seconds, runs = true, jumps = false) => { const news = []; for (let t = 0; t < seconds - 1e-9; t += DT) news.push(...runner.update(DT, runs, jumps)); return news; };
    return { runner, go };
}
const evening = (level, seed, promille = 0) => {
    const runner = new Runner({ promille }, obstacles(dice(seed)));
    const bot = typeof level === 'string' ? legs(level, seeded(seed + 5)) : level;
    runner.start();
    while (runner.does !== DOES.DONE && runner.time < 300) { const { runs, jumps } = bot(runner); runner.update(DT, runs, jumps); }
    return runner;
};
const median = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];

// --- The way ------------------------------------------------------------------------------------------------

test('five stretches, five stations, and nothing beside the way stands on something else', () => {
    assert.deepEqual(STATIONS.map(({ id }) => id), ['wheat', 'cans', 'sausages', 'lukas', 'carousel']);
    STATIONS.forEach(({ at, from }) => assert.ok(at - from > 800 && at - from < 1300, `${at - from} px`));
    const all = [...PROPS, ...STATIONS].sort((a, b) => a.x - b.x);
    all.slice(1).forEach((one, i) => assert.ok(all[i].x + all[i].w <= one.x, `${all[i].what ?? all[i].id} and ${one.what ?? one.id}`));
    assert.ok(LENGTH > STATIONS.at(-1).at + 100);
});

test('everybody of one evening meets the same, and another evening is another one', () => {
    assert.deepEqual(obstacles(dice(7)), obstacles(dice(7)));
    assert.notDeepEqual(obstacles(dice(7)), obstacles(dice(8)));
});

test('there is always room to land, to look and to breathe', () => {
    const met = new Set();
    for (let seed = 1; seed < 60; seed++) {
        const way = obstacles(dice(seed));
        assert.ok(way[0].x > 150);
        way.forEach((one, i) => {
            met.add(one.kind);
            const next = way[i + 1];
            if (next) assert.ok(next.x - next.w / 2 - one.x - one.w / 2 > 45, `${one.kind} and ${next.kind}: ${next.x - one.x} px`);
            if (next && Math.abs(next.x - one.x) < 170) assert.ok(next.kind !== one.kind, `${one.kind} twice`);
            assert.ok(STATIONS.every(({ at }) => Math.abs(at - one.x) > 40), 'not in front of a station');
        });
    }
    assert.deepEqual([...met].sort(), Object.keys(KINDS).sort(), 'everybody has come');
});

test('what moves is in the way for a while and then it is not', () => {
    for (const [kind, { moves }] of Object.entries(KINDS)) {
        const one = { kind, phase: 0.3 };
        if (!moves) { assert.ok(blocks(one, 5)); continue; }
        let busy = 0;
        for (let t = 0; t < moves[0]; t += 0.01) { busy += blocks(one, t) ? 0.01 : 0; if (blocks(one, t)) assert.ok(!blocks(one, t + waitFor(one, t) + 0.02)); }
        assert.ok(Math.abs(busy / moves[0] - moves[1]) < 0.02);
        assert.ok(moves[0] * (1 - moves[1]) > (KINDS[kind].wide + 14) / RUNS + 0.3, `${kind}: nobody gets through`);
    }
});

// --- Legs and heart ---------------------------------------------------------------------------------------------

test('hold to run, let go to trot; the pulse goes up, and down again twice as fast', () => {
    const { runner, go } = on();
    go(2);
    assert.ok(Math.abs(runner.speed - RUNS) < 1);
    const high = runner.pulse;
    assert.ok(high > 0.15);
    go(1, false);
    assert.equal(runner.speed, TROTS);
    assert.ok(runner.pulse < high * 0.2 + 0.05);
});

test('whoever overdoes it gets a stitch, and that takes longer than a rest', () => {
    const { runner, go } = on();
    while (runner.does === DOES.RUNS && runner.time < 20) go(DT);
    assert.equal(runner.does, DOES.STITCH);
    assert.ok(runner.time > 7 && runner.time < 12);
    go(1);
    assert.ok(runner.speed < TROTS);
    go(1.2);
    assert.equal(runner.does, DOES.RUNS);
    assert.ok(runner.pulse >= 0.45, 'and one is not fresh after it');
});

test('everything that lies there can be jumped over, running or trotting', () => {
    for (const [kind, { low }] of Object.entries(KINDS)) for (const runs of [true, false]) {
        if (!low) continue;
        let over = 0;
        for (let lead = 4; lead < 40; lead += 3) {
            const { runner, go } = on([[kind, 400]]);
            go(0.8, runs);
            while (runner.met[0] === null && runner.at(0) - runner.way[0].w / 2 - runner.x - 7 > lead) runner.update(DT, runs, false);
            runner.update(DT, runs, true);
            go(1.5, runs);
            if (runner.met[0] === 'missed') over++;
        }
        assert.ok(over >= 2, `${kind}, ${runs ? 'running' : 'trotting'}: ${over} of 12 moments are good`);
    }
});

test('running into something costs, once, and then nothing else happens for a moment', () => {
    for (const kind of Object.keys(KINDS)) {
        const { runner, go } = on([[kind, 300, KINDS[kind].moves ? 1 - ((300 / RUNS + 0.35) / KINDS[kind].moves[0]) % 1 + 0.15 : 0], ['crate', 330]]);
        const news = go(6);
        assert.ok(news.includes(KINDS[kind].costs), `${kind}: ${news}`);
        assert.equal(news.filter((what) => what in MISHAPS).length, runner.hits);
        assert.ok(runner.hits <= 2);
        assert.ok(runner.met.every(Boolean), 'and it is behind them');
    }
});

test('whoever trots ducks under a tray and waits for a cow', () => {
    const tray = on([['tray', 300]]);
    tray.go(6, false);
    assert.equal(tray.runner.hits, 0);
    assert.equal(tray.runner.met[0], 'missed');
    const cow = on([['cow', 200, 0.4]]);
    cow.go(12, false);
    assert.equal(cow.runner.hits, 0);
    assert.equal(cow.runner.met[0], 'missed');
    let waited = 0;
    for (let phase = 0; phase < 1; phase += 0.1) { const { runner, go } = on([['cow', 200, phase]]); if (go(12, false).includes('waits')) waited++; assert.equal(runner.hits, 0); }
    assert.ok(waited >= 3 && waited < 10, `${waited} of 10 had to wait`);
});

test('the times at the stations, and the end', () => {
    const runner = evening('champion', 3);
    assert.equal(runner.splits.length, 5);
    runner.splits.slice(1).forEach((time, i) => assert.ok(time > runner.splits[i]));
    assert.ok(runner.time > runner.splits.at(-1));
    assert.deepEqual(runner.update(DT, true, true), [], 'whoever is there is there');
});

// --- Who gets how far -------------------------------------------------------------------------------------------------

test('practice helps: every level is faster than the one below it, and thinking beats holding', () => {
    const times = (level, promille) => Array.from({ length: 50 }, (_, i) => evening(typeof level === 'string' ? level : level(), i * 3 + 1, promille).time);
    const [first, guest, regular, champion] = LEVELS.map((level) => median(times(level)));
    assert.ok(first > guest + 4 && guest > regular + 2 && regular > champion + 0.8, `${[first, guest, regular, champion]}`);
    const holds = median(times(() => () => ({ runs: true, jumps: false })));
    const hammers = median(times(() => (runner) => ({ runs: true, jumps: Math.floor(runner.time * 12) % 2 === 0 })));
    const nothing = median(times(() => () => ({ runs: false, jumps: false })));
    assert.ok(holds > guest + 12, `hold: ${holds}`);
    assert.ok(hammers > guest + 6, `hammer: ${hammers}`);
    assert.ok(nothing > 95 && nothing < 130, `nothing: ${nothing}`);
    assert.ok(Math.min(...times('champion')) > fairRun.record - 3, 'the record takes a good evening');
    assert.ok(median(times('regular', 2.4)) > regular + 0.6, 'too much is too much');
});

test('the frame rate makes no difference', () => {
    const at = (rate) => { const runner = new Runner({}, []); runner.start(); while (runner.does !== DOES.DONE) runner.update(1 / rate, runner.pulse < 0.8 && Math.floor(runner.time / 4) % 2 === 0, false); return runner.time; };
    assert.ok(Math.abs(at(30) - at(144)) < 0.6);
});

test('points: the faster the more', () => {
    const scores = [54, 58, 62, 67, 79, 112].map(scoreOf);
    scores.slice(1).forEach((score, i) => assert.ok(score < scores[i]));
    assert.ok(scores[0] > 9.5 && scores.at(-1) >= 1 && scores.at(-1) < 1.6 && scoreOf(20) === 10);
});

// --- From the card to the finish ------------------------------------------------------------------------------------------

/** A turn with the whole screen around it; `best` as in a tournament: null for whoever starts. */
function turn(look, { best = null, level = 'champion', seed = 4 } = {}) {
    const runner = new DisciplineRunner({ synth });
    runner.start(fairRun, { id: look, name: look.toUpperCase(), sponsor: null, look, promille: 0 }, 6, best);
    const bot = legs(level, seeded(seed));
    let was = {};
    const step = (held = []) => {
        const now = Object.fromEntries(['BUTTON_A', 'BUTTON_B', 'START'].map((key) => [key, held.includes(key)]));
        const before = was;
        runner.update(DT, { isPressed: (key) => now[key], isJustPressed: (key) => now[key] && !before[key] });
        was = now;
    };
    const until = (phase) => { for (let i = 0; i < 60 * 20 && runner.phase !== phase; i++) step(i % 40 === 39 ? ['START'] : []); };
    const go = () => { const { runs, jumps } = bot(runner.run.runner); step([runs && 'BUTTON_A', jumps && 'BUTTON_B'].filter(Boolean)); };
    return { runner, run: runner.run, step, until, go };
}

test('the finale is the last event, and the leader runs last', () => {
    assert.equal(DISCIPLINES.at(-1), fairRun);
    const tournament = new Tournament();
    const players = ['a', 'b', 'c'].map((id) => ({ id, name: id }));
    tournament.begin(players, [DISCIPLINES[0], fairRun]);
    tournament.history = [[{ player_id: 'b', calculated_score: 9 }, { player_id: 'a', calculated_score: 7 }, { player_id: 'c', calculated_score: 2 }]];
    tournament.nextEvent();
    assert.deepEqual(tournament.turns.map(([{ id }]) => id), ['c', 'a', 'b']);
});

test('the fastest so far runs along as a shadow, and a new evening has none', () => {
    const first = turn('sepp');
    assert.equal(first.run.ghost, null);
    first.until('PLAYING');
    assert.equal(first.run.ghostAt(), null);
    while (first.runner.phase !== 'FINISHED') first.go();
    const { time } = first.run.runner;
    assert.equal(first.runner.outcomes[0].value, Math.round(time * 10) / 10);
    assert.ok(first.runner.outcomes[0].score >= 5);

    const second = turn('gretl', { best: { value: time, name: 'SEPP' }, level: 'first' });
    assert.equal(second.run.ghost.look, 'sepp');
    assert.deepEqual(second.run.runner.way, first.run.runner.way, 'the same way');
    second.until('PLAYING');
    let far = 0;
    while (second.runner.phase !== 'FINISHED') { second.go(); const at = second.run.ghostAt(); assert.ok(at.x >= far - 25, `${at.x} after ${far}`); far = Math.max(far, at.x); }
    assert.ok(far >= LENGTH - 1, 'the shadow is there as well');
    assert.ok(second.run.runner.time > time);

    const third = turn('hias', { best: { value: time, name: 'SEPP' } });
    assert.equal(third.run.ghost.time, time, 'the slower one leaves no shadow');
    assert.equal(turn('hias').run.ghost, null);
});

test('everything that is said fits where it is written', () => {
    const fits = (text, width, size = 7) => assert.ok(textWidth(text, `${size}px monospace`) <= width, `"${text}" is ${textWidth(text, `${size}px monospace`)} px wide`);
    for (const { says } of Object.values(KINDS)) fits(says, 114, 6);
    for (const { text } of fairRun.rules) fits(text, 190);
    const { runner } = on();
    for (const does of Object.values(DOES)) for (const pulse of [0, 0.9]) {
        Object.assign(runner, { does, pulse });
        for (const word of wordsFor({ runner, started: true })) fits(word, 45, 6);
    }
});

// --- Pictures ------------------------------------------------------------------------------------------------------------------

let canvases = 0;
const whole = (...at) => assert.ok(at.every(Number.isInteger), `half a pixel: ${at}`);
const paint = {
    font: '', textAlign: '', globalAlpha: 1, save() {}, restore() {}, translate: whole, scale() {}, beginPath() {}, clip() {}, rect: whole, clearRect: whole, fillText() {}, setTransform() {},
    drawImage(picture, x, y) { assert.ok(picture, 'no picture'); whole(x, y); },
    createImageData: (w, h) => ({ data: { buffer: new ArrayBuffer(w * h * 4), length: w * h * 4 }, width: w, height: h }), putImageData() {},
    set fillStyle(value) { assert.equal(typeof value, 'string'); assert.ok(!/NaN|undefined/.test(value), value); },
    get fillStyle() { return '#000000'; },
    fillRect: whole
};
globalThis.document ??= { createElement: () => { canvases++; return { getContext: () => paint }; } };

test('a plate keeps numbers and a palette: another light, the same picture; and a lamp stays a lamp', () => {
    const tracing = new Tracing(4, 2);
    tracing.fillStyle = '#ff0000';
    tracing.fillRect(-3, 0, 5, 1);
    tracing.lamp(() => { tracing.fillStyle = '#ff0000'; tracing.fillRect(2, 1, 9, 9); });
    tracing.clearRect(0, 0, 1, 1);
    assert.deepEqual([...tracing.pixels], [0, 1, 0, 0, 0, 0, 2, 2]);
    assert.deepEqual(tracing.colours.slice(1).map(({ shines }) => shines), [false, true]);
    let painted = 0;
    const picture = plate(4, 2, () => { painted++; });
    picture('fair0');
    picture('fair3');
    assert.equal(painted, 1);
});

test('from midnight to sunrise it only ever gets lighter', () => {
    const sum = (colour) => colour.reduce((a, b) => a + b, 0);
    for (const name of ['fair', 'far']) for (const colour of [[7, 7, 7], [5, 3, 1], [1, 4, 1]]) {
        for (let step = 1; step <= STEPS; step++) assert.ok(sum(LIGHTS[`${name}${step}`](colour)) >= sum(LIGHTS[`${name}${step - 1}`](colour)) - 0.35, `${name}${step} ${colour}`);
    }
    assert.equal(hourOf(0), 0);
    assert.ok(hourOf(LENGTH) >= 1 && hourOf(LENGTH * 0.5) < 0.4, 'and it takes its time');
});

test('every pose of everybody, and a face where one is needed', () => {
    for (const { id } of LOOKS) for (const pose of POSES.runner) drawRunner(paint, id, pose, 100, 177);
    for (const look of GUESTS) for (const pose of POSES.folk) drawFolk(paint, look, pose, 100, 160, { flip: true });
    for (const pose of POSES.runner) { const { x, y } = faceOf(pose); assert.ok(Math.abs(x) < 20 && y < 0 && y > -46, `${pose}: ${x} ${y}`); }
});

test('the whole way can be painted, narrow and wide, at any hour', () => {
    const before = view.wing;
    for (const wing of [0, 110]) {
        view.wing = wing;
        for (let x = 0; x <= LENGTH; x += 260) {
            const p = hourOf(x);
            const step = Math.min(STEPS, Math.round(p * STEPS));
            drawSky(paint, { step, p, time: x / 97 });
            drawFar(paint, { step, cam: x, time: x / 97 });
            drawRides(paint, { step, cam: x, time: x / 97 });
        }
    }
    view.wing = before;
    let n = 0;
    while (prepare(paint, n)) n++;
    assert.equal(n, (PROPS.length + STATIONS.length) * 2);
});

test('everything that gets in the way can be painted in every moment, and stands there when it is in the way', () => {
    for (const [i, kind] of Object.keys(KINDS).entries()) for (let id = 0; id < 5; id++) for (let t = 0; t < 6; t += 0.13) {
        const one = { id: id + i, kind, phase: id * 0.21, w: KINDS[kind].wide };
        const parts = partsOf(paint, one, 150.4, { p: roundOf(one, t), time: t, met: id === 3 ? 'hit' : null, light: 'fair4', hitFor: id === 3 ? t : null, near: id % 2 === 0 });
        assert.ok(parts.length > 0, kind);
        parts.forEach(([, draw]) => draw());
        if (KINDS[kind].moves && blocks(one, t) && kind !== 'band') assert.ok(parts.some(([y]) => y >= 175), `${kind} is not there, and still one runs into it`);
        if (KINDS[kind].moves && roundOf(one, t) > KINDS[kind].moves[1] + 0.2 && roundOf(one, t) < 0.8 && kind !== 'band') assert.ok(parts.every(([y]) => y < 168), `${kind} is still there`);
    }
});

test('a run from the rules to the card, painted all the way, for every figure', () => {
    LOOKS.forEach(({ id }, i) => {
        const { runner, run, until, go, step } = turn(id, { level: LEVELS[i % 4], seed: i + 1, best: i % 3 ? { value: 60, name: 'X' } : null });
        run.render(paint);
        until('WARMUP');
        for (let k = 0; k < 40; k++) { step(); if (k % 9 === 0) runner.run.render(paint); }
        until('PLAYING');
        for (let frame = 0; runner.phase !== 'FINISHED'; frame++) { go(); if (frame % 23 === 0 || (run.runner.does === DOES.DOWN && frame % 5 === 0)) run.render(paint); }
        for (let k = 0; k < 40; k++) { step(); if (k % 9 === 0) run.render(paint); }
    });
    assert.ok(canvases < 900, `${canvases} canvases`);
});
