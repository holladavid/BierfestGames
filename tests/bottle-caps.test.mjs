/**
 * Bottle Caps, and what comes with it: a whole table that takes turns within one turn of the
 * tournament, and a jury that looks at two of them at a time.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Tournament from '../js/core/Tournament.js';
import DisciplineRunner from '../js/disciplines/DisciplineRunner.js';
import { scoreOf } from '../js/disciplines/bottle-caps/BottleCapsRun.js';
import { placeOf } from '../js/disciplines/bottle-caps/cast.js';
import Finger from '../js/disciplines/bottle-caps/Finger.js';
import bottleCaps from '../js/disciplines/bottle-caps/index.js';
import { project } from '../js/disciplines/bottle-caps/perspective.js';
import Table, { CAP, HALF, LONG, MATS, MUG, START, THINGS, pointsAt } from '../js/disciplines/bottle-caps/Table.js';
import { LOOKS } from '../js/shared/athlete/looks.js';
import { seeded } from './bots.mjs';

const DT = 1 / 60;
const synth = new Proxy({}, { get: (_, key) => (key === 'ctx' ? null : () => {}) });

// --- A table in the tournament -------------------------------------------------------------------

const party = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}` }));
const single = { id: 'single' };

/** After an ordinary event in which P0 was best, P1 second and so on. */
function afterOne(n) {
    const t = new Tournament();
    t.begin(party(n), [single, bottleCaps]);
    for (let i = 0; i < n; i++) {
        t.recordRun({ player_id: `p${i}`, player_name: `P${i}`, raw_value: 1, calculated_score: 9 - i, promille_added: 0.4 });
        t.confirmScore(9 - i, []);
    }
    t.nextEvent();
    return t;
}
const tables = (t) => t.turns.map((turn) => turn.map(({ name }) => name).join(' '));

test('up to four at a table, the last one in the standings begins, the best table comes last', () => {
    assert.deepEqual(tables(afterOne(1)), ['P0']);
    assert.deepEqual(tables(afterOne(3)), ['P2 P1 P0']);
    assert.deepEqual(tables(afterOne(5)), ['P4 P3', 'P2 P1 P0']);
    assert.deepEqual(tables(afterOne(6)), ['P5 P4 P3', 'P2 P1 P0']);
    assert.deepEqual(tables(afterOne(8)), ['P7 P6 P5 P4', 'P3 P2 P1 P0']);
});

test('the jury sees two at a time, the best two last, and then it is the next table', () => {
    for (let n = 1; n <= 8; n++) {
        const t = afterOne(n);
        const seen = [];
        while (!t.isEventOver) {
            const { index } = t;
            const last = t.isLastTurn;
            t.recordRun(t.activePlayers.map(({ id, name }, i) => ({ player_id: id, player_name: name, raw_value: i, calculated_score: 3 + i, promille_added: 0 })));
            const scores = [];
            while (t.index === index) {
                assert.ok(t.jury.length === 1 || t.jury.length === 2);
                assert.equal(t.isLastJury, last && scores.length + t.jury.length === t.pending.length);
                scores.push(...t.jury.map(({ calculated_score: score }) => score));
                seen.push(...t.jury.map(({ player_name: name }) => name));
                t.confirmScores(t.jury.map(({ calculated_score: score }) => ({ score, judges: [] })));
            }
            assert.deepEqual(scores, [...scores].sort(), 'from the worst to the best');
        }
        assert.deepEqual([...seen].sort(), party(n).map(({ name }) => name));
        assert.equal(t.results.length, n);
        assert.ok(t.players.every(({ promille }) => promille === 0.4), 'nothing to drink here');
    }
});

test('everybody of a table may go behind the tent first', () => {
    const t = afterOne(3);
    const went = [];
    while (t.hasBreak) { went.push(t.drinker.name); t.leaveBreak(t.drinker); }
    assert.deepEqual(went, ['P2', 'P1', 'P0']);
});

// --- The table ---------------------------------------------------------------------------------

/** One flick until everything lies still; returns the cap. */
function flick(table, angle, metres, { owner = 0, dt = DT, x = 0 } = {}) {
    const cap = table.flick(owner, angle, metres, x);
    for (let t = 0; t < 12 && (table.moving || t === 0); t += dt) table.update(dt);
    return cap;
}
const events = (table, what) => table.take().filter((event) => event.what === what);

test('a cap stops where the chalk line has ended, at any frame rate', () => {
    for (const dt of [1 / 30, 1 / 60, 1 / 144]) {
        for (const [angle, metres] of [[0, 0.6], [0.2, 1.1], [-0.3, 0.9]]) {
            const cap = flick(new Table(), angle, metres, { dt });
            assert.ok(Math.hypot(cap.x - Math.sin(angle) * metres, cap.z - START - Math.cos(angle) * metres) < 0.015, `${cap.x} ${cap.z}`);
        }
    }
});

test('the mats: every one can be reached, none of them touch, and next to them it is one point', () => {
    MATS.forEach((mat, i) => {
        assert.equal(pointsAt(mat.x, mat.z), mat.points);
        assert.ok(Math.abs(mat.x) + mat.r < HALF && mat.z + mat.r < LONG);
        MATS.slice(i + 1).forEach((other) => assert.ok(Math.hypot(mat.x - other.x, mat.z - other.z) > mat.r + other.r));
        const angle = Math.atan2(mat.x, mat.z - START);
        assert.equal(flick(new Table(), angle, Math.hypot(mat.x, mat.z - START)).points, mat.points);
        assert.ok(Math.abs(angle) < 0.34, 'the hand does not sway that far');
    });
    assert.equal(pointsAt(0, 0.2), 1);
});

test('over the edge: into the Mass, over the Mass, or among the people', () => {
    const straight = Math.atan2(MUG.x, LONG - START);
    const table = new Table();
    const hit = flick(table, straight, 1.55);
    assert.deepEqual([hit.gone, hit.points], ['mug', 10]);
    assert.equal(events(table, 'mug').length, 1);
    const wild = flick(new Table(), straight, 2);
    assert.deepEqual([wild.gone, wild.points, wild.leaves.over], ['floor', 0, true]);
    assert.deepEqual([flick(new Table(), 0.34, 2).gone, flick(new Table(), 0.2, 2).points], ['floor', 0]);
});

test('chalked up is chalked up: whoever is pushed keeps the points, and may even get more', () => {
    const table = new Table();
    const mat = MATS.find(({ points }) => points === 5);
    const angle = Math.atan2(mat.x, mat.z - START);
    const far = Math.hypot(mat.x, mat.z - START);
    const mine = flick(table, angle, far, { owner: 0 });
    assert.equal(mine.points, 5);
    const other = flick(table, angle, 2, { owner: 1 });
    assert.ok(Math.hypot(mine.x - mat.x, mine.z - mat.z) > mat.r, 'it has been hit');
    assert.ok(mine.points >= 5);
    assert.ok(events(table, 'click').length > 0 && other.points >= 0);

    const lucky = new Table();
    const short = flick(lucky, 0.0138, 1.3);
    assert.equal(short.points, 1);
    flick(lucky, 0.0138, 1.62, { owner: 1 });
    assert.deepEqual([short.gone, short.points], ['mug', 10], 'thank you');
});

test('caps neither gain speed when they meet nor lie on top of each other', () => {
    const table = new Table();
    const dice = seeded(5);
    let last = Infinity;
    for (let i = 0; i < 18; i++) {
        table.flick(0, (dice() - 0.5) * 0.6, 0.5 + dice() * 0.8);
        last = Infinity;
        for (let t = 0; t < 6 && (table.moving || t === 0); t += DT) {
            table.update(DT);
            const energy = table.lying.reduce((sum, { vx, vz }) => sum + vx * vx + vz * vz, 0);
            assert.ok(energy <= last + 1e-9, `${last} -> ${energy}`);
            last = energy;
        }
    }
    const { lying } = table;
    lying.forEach((a, i) => lying.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > CAP * 2 - 0.004)));
});

test('something new comes onto the table every round, and pushes aside what lies there', () => {
    const table = new Table();
    const radish = THINGS.find(({ id }) => id === 'radish');
    const cap = flick(table, Math.atan2(radish.x, radish.z - START), Math.hypot(radish.x, radish.z - START));
    const came = [0, 1, 2, 3, 4].map((round) => table.setRound(round).map(({ id }) => id));
    assert.deepEqual(came, [[], ['puddle'], ['radish', 'arm'], ['teeth'], ['hen']]);
    assert.ok(Math.hypot(cap.x - radish.x, cap.z - radish.z) >= CAP + radish.r);
});

/** A table with only one thing on it. */
function with1(id) {
    const table = new Table();
    table.setRound(THINGS.find((thing) => thing.id === id).from);
    table.things = table.things.filter((thing) => thing.id === id);
    return { table, thing: table.things[0] };
}

test('a puddle holds it up, a radish does not move, and grandpa does not want to be woken', () => {
    const wet = with1('puddle');
    const through = Math.atan2(wet.thing.x, wet.thing.z - START);
    assert.ok(flick(wet.table, through, 1).z < flick(new Table(), through, 1).z - 0.08);
    const hard = with1('radish');
    const back = flick(hard.table, Math.atan2(hard.thing.x, hard.thing.z - START), 1.4);
    assert.ok(back.z < hard.thing.z);
    assert.equal(events(hard.table, 'bump')[0].thing.id, 'radish');
    const { table, thing } = with1('arm');
    assert.ok(flick(table, 0.36, 1.5).z < thing.z, 'nobody gets past an arm');
    assert.equal(events(table, 'bump')[0].thing.id, 'arm');
});

test('the teeth: shut they are a wall, open they are a gate, and in between they are teeth', () => {
    const shoot = (wait) => {
        const { table, thing } = with1('teeth');
        for (let t = 0; t < wait; t += DT) table.update(DT);
        table.take();
        const cap = flick(table, Math.atan2(thing.x, thing.z - START), 1.62);
        return { cap, table, thing, seen: table.take().map(({ what }) => what) };
    };
    const ways = Array.from({ length: 18 }, (_, i) => shoot(i * 0.1));
    assert.ok(ways.some(({ cap }) => cap.gone === 'mug'), 'through');
    assert.ok(ways.some(({ seen }) => seen.includes('bump')), 'against');
    const bitten = ways.find(({ seen }) => seen.includes('bite'));
    assert.ok(bitten.seen.includes('spit') && bitten.cap.z < bitten.thing.z, 'and out it comes again');
});

test('the hen walks to and fro, and flies up if she is hit', () => {
    const { table, thing } = with1('hen');
    const places = [];
    for (let t = 0; t < 9; t += DT) { table.update(DT); places.push(thing.x); }
    assert.ok(Math.min(...places) < -0.39 && Math.max(...places) > 0.39);
    let hits = 0;
    for (let i = 0; i < 30 && !hits; i++) {
        table.caps = [];
        for (let t = 0; t < 0.37; t += DT) table.update(DT);
        flick(table, 0, 1.3);
        hits = events(table, 'bump').length;
    }
    assert.ok(hits, 'nobody has hit her');
});

// --- The finger --------------------------------------------------------------------------------

test('A down is the direction, A held is the strength, and too long is too long', () => {
    const finger = new Finger(0, seeded(3));
    for (let t = 0; t < 1; t += DT) assert.equal(finger.aim(DT, false), null);
    finger.aim(DT, true);
    const { locked } = finger;
    let far = 0;
    for (let t = 0; t < 0.6; t += DT) {
        assert.equal(finger.aim(DT, true), null);
        assert.ok(finger.metres > far);
        far = finger.metres;
    }
    const flick1 = finger.aim(DT, false);
    assert.ok(Math.abs(flick1.angle - locked) < 0.02 && flick1.metres === far && !flick1.slipped);

    finger.ready();
    let slip = null;
    for (let t = 0; t < 3 && !slip; t += DT) slip = finger.aim(DT, true);
    assert.ok(slip.slipped && slip.metres < 0.5);
});

test('there is breath for five puffs, and the first ones carry further', () => {
    const finger = new Finger();
    let puffs = 0;
    for (let t = 0; t < 3; t += DT) if (finger.puff(DT, true)) puffs++;
    assert.equal(puffs, 5);
    const far = (when) => {
        const table = new Table();
        const cap = table.flick(0, 0, 0.8);
        let blown = false;
        for (let t = 0; t < 4; t += DT) { if (!blown && t >= when) blown = table.blow(cap, 0.15); table.update(DT); }
        return cap.z;
    };
    assert.ok(far(0.1) > far(0.9) && far(0.9) > far(9));
});

test('the more somebody has had, the more the hand shakes', () => {
    const shaking = (promille) => {
        const finger = new Finger(promille, () => 0);
        finger.aim(DT, true);
        const angles = [];
        for (let t = 0; t < 1; t += DT) { finger.aim(DT, true); angles.push(finger.angle); }
        return Math.max(...angles) - Math.min(...angles);
    };
    const [sober, merry, drunk] = [0, 0.8, 2].map(shaking);
    assert.ok(sober < merry && merry < drunk && sober < 0.03, `${sober} ${merry} ${drunk}`);
});

// --- An evening at the table ---------------------------------------------------------------------

const ERRORS = { first: [0.11, 0.16], guest: [0.07, 0.1], champion: [0.02, 0.03] }; // s: direction, strength

/** Presses like somebody of that level; `dice` for the hand. */
function thumb(level, dice) {
    const [aims, bends] = ERRORS[level];
    const gauss = () => Math.sqrt(-2 * Math.log(1 - dice())) * Math.cos(2 * Math.PI * dice());
    let turn = -1;
    let plan = null;
    return (run) => {
        if (run.phase !== 'AIM') return [];
        if (turn !== run.turn) {
            turn = run.turn;
            const goals = level === 'champion' ? [4, 5] : level === 'guest' ? [2, 3] : [0, 1, 2, 3, 4, 5];
            const mat = MATS[goals[Math.floor(dice() * goals.length)]];
            plan = { angle: Math.atan2(mat.x, mat.z - START), metres: Math.hypot(mat.x, mat.z - START), late: Math.abs(gauss()) * aims, off: gauss() * bends, press: null };
        }
        const { finger } = run;
        if (plan.press === null && run.age > 0.2 && (Math.abs(finger.angle - plan.angle) < 0.02 || run.age > 4)) plan.press = run.age + plan.late;
        const held = plan.press !== null && run.age >= plan.press && (finger.locked === null || finger.metres < plan.metres + plan.off * 1.67);
        return held ? ['BUTTON_A'] : [];
    };
}

function evening(looks, { levels = looks.map(() => 'guest'), seed = 1, records, musicPlayer = null, watch = () => {} } = {}) {
    const runner = new DisciplineRunner({ synth, records, musicPlayer });
    const players = looks.map((look, i) => ({ id: `p${i}`, name: `P${i}`, look, sponsor: null, promille: 0 }));
    const random = Math.random;
    Math.random = seeded(seed);
    try {
        runner.start(bottleCaps, players, 4);
        const { run } = runner;
        const thumbs = levels.map((level, i) => thumb(level, seeded(seed * 100 + i)));
        let was = [];
        const frame = (now) => {
            runner.update(DT, { isPressed: (key) => now.includes(key), isJustPressed: (key) => now.includes(key) && !was.includes(key) });
            was = now;
        };
        for (let t = 0; t < 0.5; t += DT) frame([]);
        frame(['START']);
        for (let t = 0; t < 400 && runner.phase === 'PLAYING'; t += DT) {
            frame(run.phase === 'RITUAL' && Math.floor(t * 10) % 4 === 0 ? ['BUTTON_A'] : thumbs[run.current](run));
            watch(runner, run);
        }
    } finally { Math.random = random; }
    return runner;
}

test('one cap each, then it is the next one, five times round', () => {
    const order = [];
    const heads = new Set();
    const runner = evening(['sepp', 'resi', 'wastl'], { watch: (_, run) => { if (run.phase === 'SLIDE' && order.length === run.turn) { order.push(run.cap.owner); heads.add(run.headline); } } });
    assert.equal(runner.phase, 'FINISHED');
    assert.deepEqual(order, Array.from({ length: 15 }, (_, i) => i % 3));
    assert.ok(heads.has('P0  1/5') && heads.has('P2  5/5'));
    assert.equal(runner.results.length, 3);
    runner.outcomes.forEach(({ value, caps, mistakes }) => {
        assert.equal(caps.length, 5);
        assert.equal(value, caps.reduce((a, b) => a + b));
        assert.equal(mistakes, caps.filter((points) => !points).length);
    });
    assert.ok(runner.results.every(({ promille_added: added }) => added === 0));
});

test('somebody alone at the table plays as well, and so do four', () => {
    assert.equal(evening(['gretl']).results.length, 1);
    assert.equal(evening(['gretl', 'hias', 'korbi', 'toni']).results.length, 4);
});

test('of a whole table only the best one can have set the record', () => {
    const submitted = [];
    const runner = evening(['sepp', 'resi', 'wastl', 'alois'], { records: { get: () => null, submit: (_, entry) => { submitted.push(entry); return null; } } });
    assert.equal(submitted.length, 1);
    assert.equal(submitted[0].value, Math.max(...runner.outcomes.map(({ value }) => value)));
});

test('the song starts with the first cap, sings "alles ist hin" when one is lost, and goes up a tone for the last round', () => {
    const starts = [];
    const musicPlayer = {
        isPlaying: false, currentTrackId: null, getTrack: (id) => ({ id }), getCurrentBeat: () => 0, getNotes: () => null, stop() { this.isPlaying = false; },
        playTrack(track, _, options) { this.isPlaying = true; this.currentTrackId = track.id; if (options) starts.push(options.startAtBeat); }
    };
    let lost = 0;
    let last = null;
    evening(['sepp', 'resi'], { levels: ['first', 'first'], seed: 4, musicPlayer, watch: (_, run) => { if (run.last && run.last !== last) { last = run.last; if (last.what === 'floor' && run.round < 4) lost++; } } });
    assert.equal(starts[0], 0);
    assert.equal(starts.filter((beat) => beat === 96).length, lost);
    assert.equal(starts.filter((beat) => beat === 174).length, 1);
});

test('who is better gets more, and it does not matter who begins', () => {
    const sums = (level) => {
        const all = [];
        for (let seed = 1; seed <= 14; seed++) all.push(evening(['sepp', 'resi', 'wastl', 'alois'], { levels: Array(4).fill(level), seed }).outcomes.map(({ value }) => value));
        return all;
    };
    const mean = (list) => list.reduce((a, b) => a + b) / list.length;
    const [first, guest, champion] = ['first', 'guest', 'champion'].map(sums);
    const [low, middle, high] = [first, guest, champion].map((all) => mean(all.flat()));
    assert.ok(low < middle && middle < high, `${low} ${middle} ${high}`);
    const seats = [0, 1, 2, 3].map((i) => mean([...first, ...guest, ...champion].map((round) => round[i])));
    assert.ok(Math.max(...seats) - Math.min(...seats) < 4.5, `${seats}`);
});

test('the score climbs with the points', () => {
    let last = 0;
    for (let points = 0; points <= 50; points++) { assert.ok(scoreOf(points) >= last && scoreOf(points) <= 10); last = scoreOf(points); }
    assert.deepEqual([scoreOf(0), scoreOf(18), scoreOf(50)], [1, 7, 10]);
});

// --- What there is to see ------------------------------------------------------------------------

test('in the middle whoever flicks, on the right the next one, on the left the last one', () => {
    assert.deepEqual([0, 1, 2, 3].map((i) => placeOf(i, 0, 4, 1)), [0, 41, 100, -41]);
    assert.deepEqual([0, 1, 2, 3].map((i) => placeOf(i, 1, 4, 1)), [-41, 0, 41, 100]);
    assert.deepEqual([0, 1].map((i) => placeOf(i, 1, 2, 1)), [41, 0]);
    assert.equal(placeOf(0, 7, 1, 0), 0);
    assert.ok(placeOf(1, 1, 4, 0.2) > 0 && placeOf(1, 1, 4, 0.2) < 41, 'on the way');
});

test('what is nearer is lower and bigger', () => {
    let last = project(0, 0);
    for (let z = 0.1; z <= LONG; z += 0.1) {
        const now = project(0, z);
        assert.ok(now.y > last.y && now.size > last.size);
        last = now;
    }
    assert.deepEqual([project(HALF, LONG), project(-HALF, 0)].map(({ x, y }) => [Math.round(x), Math.round(y)]), [[260, 168], [106, 92]]);
});

test('every moment can be painted, for every figure, in whole pixels', () => {
    const paint = {
        font: '', textAlign: '', globalAlpha: 1, save() {}, restore() {}, translate(x, y) { assert.ok(Number.isInteger(x) && Number.isInteger(y)); },
        scale() {}, rotate() {}, beginPath() {}, moveTo() {}, lineTo() {}, arc() {}, fill() {}, rect() {}, clip() {}, clearRect() {}, fillText() {},
        drawImage(_, ...at) { assert.ok(at.every(Number.isInteger), `${at}`); },
        set fillStyle(value) { assert.equal(typeof value, 'string'); },
        fillRect(...at) { assert.ok(at.every(Number.isInteger), `${at}`); }
    };
    globalThis.document ??= { createElement: () => ({ getContext: () => paint }) };
    const seen = new Set();
    for (let i = 0; i < LOOKS.length; i += 4) {
        let frame = 0;
        evening(LOOKS.slice(i, i + 4).map(({ id }) => id), {
            levels: ['first', 'guest', 'champion', 'first'], seed: 2 + i,
            watch: (_, run) => {
                if (frame === 0) run.tent = { ...run.tent, doing: 'party', pulseAge: 1, drawBack() {}, drawFront() {}, update() {}, react() {}, pulse() {}, hum: { stop() {}, setHeat() {} } };
                if (frame++ % 5) return;
                seen.add(run.phase);
                if (run.last) seen.add(run.last.what);
                run.render(paint);
            }
        });
    }
    for (const what of ['COMES', 'RITUAL', 'AIM', 'SLIDE', 'COUNT', 'lies', 'floor']) assert.ok(seen.has(what), what);
});
