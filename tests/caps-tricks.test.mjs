/** The eight tricks at the table of the regulars: when they come, what they do, and what they cost. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACTS, BEATS, arrives, pulled, showOf, untilOf } from '../js/disciplines/bottle-caps/acts.js';
import Finger from '../js/disciplines/bottle-caps/Finger.js';
import bottleCaps from '../js/disciplines/bottle-caps/index.js';
import { afterStop, napsIn, whileSliding } from '../js/disciplines/bottle-caps/moments.js';
import Table, { CAP, HALF, LONG, MATS, START, pointsAt } from '../js/disciplines/bottle-caps/Table.js';
import { LINES, TRICKS, TRICK_TEXTS } from '../js/disciplines/bottle-caps/tricks.js';
import DisciplineRunner from '../js/disciplines/DisciplineRunner.js';
import { textWidth } from '../js/render/PixelFont.js';
import { LOOKS } from '../js/shared/athlete/looks.js';
import { PERKS } from '../js/shared/athlete/perks.js';
import { seeded } from './bots.mjs';
import { evening } from './caps-bots.mjs';

const DT = 1 / 60;
const synth = new Proxy({}, { get: (_, key) => (key === 'ctx' ? null : () => {}) });

/** A table with a cap that lies at (x, z), and others where they are wanted. */
function lies(x, z, others = []) {
    const table = new Table();
    const cap = Object.assign(table.flick(0, 0, 0), { x, z, vx: 0, vz: 0 });
    others.forEach(([ox, oz]) => Object.assign(table.flick(1, 0, 0), { x: ox, z: oz, vx: 0, vz: 0 }));
    table.update(DT);
    table.take();
    return { table, cap };
}
/** A run of its own: `look` at the table alone, about to flick its cap number `round`, 0 to 4. */
function alone(look, round = 0) {
    const runner = new DisciplineRunner({ synth });
    runner.start(bottleCaps, { id: 'p', name: 'P', look, promille: 0 }, 4);
    const { run } = runner;
    run.begin();
    run.turn = round;
    run.ritual = null;
    run.takeAim();
    const frame = (held = []) => { run.animate(DT); return run.play(DT, { isPressed: (key) => held.includes(key), isJustPressed: () => false }); };
    const flick = (angle, metres) => {
        run.fresh = true;
        Object.assign(run.finger, { locked: angle, bent: metres / 2, time: 0 });
        frame();
    };
    const until = (phase, most = 600) => { for (let i = 0; i < most && run.phase !== phase; i++) frame(); assert.equal(run.phase, phase); };
    return { runner, run, frame, flick, until };
}
const to = (x, z) => [Math.atan2(x, z - START), Math.hypot(x, z - START)];

test('everybody has a line, every trick a text and a show, and all of them fit on the cards', () => {
    const fits = (text, width, size) => assert.ok(textWidth(text, `${size}px monospace`) <= width, `"${text}" is ${textWidth(text, `${size}px monospace`)} px wide`);
    assert.deepEqual(Object.keys(TRICKS).sort(), Object.keys(PERKS).sort());
    assert.deepEqual(Object.keys(ACTS).sort(), Object.keys(PERKS).sort());
    for (const { pro, con } of Object.values(TRICK_TEXTS)) for (const line of [pro, con].filter(Boolean)) { fits(`+ ${line}`, 236, 7); fits(`GIRGL: ${line}`, 244, 7); }
    for (const { id } of LOOKS) fits(LINES[id], 114, 6);
    assert.equal(new Set(Object.values(LINES)).size, 16);
});

test('a table can be asked what will happen, and it is what happens', () => {
    const dice = seeded(9);
    for (let i = 0; i < 25; i++) {
        const table = new Table();
        for (let r = 1; r < 5; r++) table.setRound(r);
        for (let n = 0; n < 6; n++) { table.flick(1, (dice() - 0.5) * 0.6, 0.4 + dice()); for (let t = 0; t < 4; t += 0.05) table.update(0.05); }
        const cap = table.flick(0, (dice() - 0.5) * 0.6, 0.5 + dice() * 1.2);
        const before = JSON.stringify(table.caps);
        const { x, z, gone } = table.forecast(cap);
        assert.equal(JSON.stringify(table.caps), before, 'nobody has touched anything');
        for (let t = 0; t < 5 && table.moving && !cap.gone; t += 0.05) table.update(0.05);
        assert.deepEqual([cap.x, cap.z, cap.gone], [x, z, gone]);
    }
});

test('Dieter: only what lies beside a mat, never an eight, and the mat goes back', () => {
    const mat = MATS[2];
    const near = lies(mat.x + mat.r + 0.03, mat.z);
    const plan = afterStop('regular', { ...near, round: 0 });
    assert.equal(plan.points, 5);
    assert.ok(Math.hypot(mat.x + plan.dx - near.cap.x, mat.z + plan.dz - near.cap.z) < mat.r - CAP * 0.5, 'it lies on it now');
    assert.equal(afterStop('regular', { ...lies(0, 0.3), round: 4 }), null, 'he does not carry it around');
    const eight = MATS.find(({ points }) => points === 8);
    assert.equal(afterStop('regular', { ...lies(eight.x, eight.z - eight.r - 0.03), round: 4 }), null, 'Clara is looking');
    assert.deepEqual([0, 1.5, 2.8].map((age) => Math.round(pulled(age) * 100) / 100), [0, 1, 0]);

    const { run, flick, until } = alone('sepp');
    flick(...to(mat.x + mat.r + 0.03, mat.z));
    until('TRICK');
    assert.equal(run.show.id, 'regular');
    until('COUNT');
    assert.equal(run.last.points, 5);
    assert.equal(pointsAt(run.cap.x, run.cap.z), 1, 'chalked up is chalked up');
});

test('the turbo gullet: back from the edge, back to a mat, and then hiccups', () => {
    const { run, frame, flick, until } = alone('xaver');
    flick(0.3, 1.9);
    until('TRICK');
    assert.equal(run.show.id, 'turbo');
    assert.ok(!run.cap.gone && run.cap.z > LONG - 0.12);
    until('COUNT');
    assert.ok(run.cap.z < LONG - CAP && Math.abs(run.cap.x) < HALF && run.last.points >= 1);
    assert.deepEqual(run.hiccups, [true]);
    until('AIM');
    const seen = [];
    for (let i = 0; i < 150; i++) { frame(); seen.push(run.finger.jolt); }
    assert.ok(Math.max(...seen) > 0.9 && seen.filter((jolt) => jolt === 0).length > 60, 'and in between it is quiet');
    assert.deepEqual(run.hiccups, [false], 'only for one cap');

    const mat = MATS[4];
    const plan = afterStop('turbo', { ...lies(mat.x * 1.1, mat.z * 1.1), round: 0 });
    assert.equal(plan.points, 8);
    assert.equal(afterStop('turbo', { ...lies(mat.x * 0.6, mat.z * 0.6), round: 4 }), null, 'it does not know another way');
});

test('into the Mass is not over the edge', () => {
    const { run, flick, until } = alone('xaver');
    flick(Math.atan2(0.02, 1.45), 1.55);
    until('COUNT');
    assert.equal(run.last.what, 'mug');
    assert.ok(run.tricks[0], 'nobody breathes that in');
});

test('the charmer: the hen brings it to a mat with room on it, even if she is on the table already', () => {
    const blocked = lies(0.02, 0.4, [[MATS[1].x, MATS[1].z]]);
    const plan = afterStop('charmer', { ...blocked, round: 2 });
    assert.ok(blocked.table.isFree(plan.to.x, plan.to.z, blocked.cap) && pointsAt(plan.to.x, plan.to.z) === plan.points);
    assert.equal(afterStop('charmer', { ...lies(MATS[4].x, MATS[4].z), round: 4 }), null, 'it is fine where it is');

    const { run, flick, until } = alone('flori', 3);
    run.table.setRound(4);
    flick(0.3, 0.25);
    until('TRICK');
    const hen = run.table.things.find(({ id }) => id === 'hen');
    until('COUNT');
    assert.ok(hen.away && run.last.points >= 3 && !run.cap.held && !run.cap.hidden);
    until('COMES');
    assert.ok(!hen.away, 'and back at work');
});

test('two farts take it to the mat behind, unless something is in the way', () => {
    const { run, flick, until } = alone('hias', 1);
    flick(0.05, 0.6);
    until('TRICK');
    const { z } = run.cap;
    until('COUNT');
    assert.ok(run.cap.z > z + 0.1 && run.last.points >= 5, `${run.last.points}`);
    assert.deepEqual(run.outcome()[0].tricks, { fart: 1 });
    const free = lies(0.03, 0.65);
    assert.ok(afterStop('fart', { ...free, round: 2 }));
    const wall = lies(0.03, 0.65, [[-0.03, 0.75], [0.015, 0.76], [0.06, 0.76], [0.105, 0.75]]);
    assert.notEqual(afterStop('fart', { ...wall, round: 0 })?.points, 5);
});

test('the yodeller: over the head of another one, and it stops where the chalk line said', () => {
    const { run, flick, until } = alone('korbi', 2);
    const [x, z] = [MATS[5].x, MATS[5].z];
    Object.assign(run.table.flick(1, 0, 0), { x: x * 0.6, z: 0.8, vz: 0 });
    flick(...to(x, z));
    until('TRICK');
    assert.equal(run.show.id, 'yodel');
    until('SLIDE');
    assert.equal(run.cap.air, 0);
    until('COUNT');
    assert.equal(run.last.points, 8);
    assert.ok(Math.hypot(run.cap.x - x, run.cap.z - z) < 0.03);
    assert.equal(run.table.caps.find(({ owner }) => owner === 1).z, 0.8, 'and the other one has not noticed');
    const { table, cap } = lies(0, 0.4);
    Object.assign(cap, { vz: 1 });
    assert.equal(whileSliding('yodel', { table, cap, round: 4 }), null, 'nothing in the way, nothing to sing about');
});

test('the lucky devil flicks once more, and the angel keeps a point', () => {
    const { run, flick, until } = alone('girgl');
    flick(0.3, 2);
    until('TRICK');
    assert.equal(run.show.id, 'lucky');
    until('AIM');
    assert.deepEqual([run.turn, run.table.caps.length], [0, 0], 'that one has never happened');
    assert.ok(run.finger.led);
    flick(...to(MATS[2].x, MATS[2].z));
    until('COUNT');
    assert.equal(run.last.points, 4);
    until('COMES');
    until('AIM');
    flick(0.3, 2);
    until('COUNT');
    assert.equal(run.last.what, 'floor', 'the second one counts');
    assert.equal(afterStop('lucky', { ...lies(0, 0.3), round: 1 }), null);
    assert.ok(afterStop('lucky', { ...lies(0, 0.3), round: 3 }), 'towards the end he is less patient');
});

test('the hand of a sleeper is slow and calm, does not slip, and does not blow', () => {
    const swing = (asleep) => {
        const finger = new Finger(1.8, () => 0);
        if (asleep) finger.sleep();
        let fastest = 0;
        for (let t = 0, last = finger.angle; t < 6; t += DT) { finger.aim(DT, false); fastest = Math.max(fastest, Math.abs(finger.angle - last)); last = finger.angle; }
        return fastest;
    };
    assert.ok(swing(true) < swing(false) * 0.5);
    const finger = new Finger(0, () => 0);
    finger.sleep();
    for (let t = 0; t < 8; t += DT) assert.equal(finger.aim(DT, true), null);
    assert.equal(finger.puff(DT, true), 0);
    assert.ok(napsIn(1) && !napsIn(0));
    const { run, flick, until } = alone('wastl', 1);
    assert.ok(run.finger.asleep && run.show.id === 'sleeper');
    flick(0, 0.6);
    until('COUNT');
    assert.ok(run.show.wakes, 'HUH?!');
    until('AIM');
    assert.ok(!run.finger.asleep, 'the next one he does himself');
});

test('iron shakes half as much, is not in a hurry, and holds for longer', () => {
    const most = (steel) => { const finger = new Finger(1.6, () => 0, { steel }); finger.aim(DT, true); let far = 0; for (let t = 0; t < 1; t += DT) { finger.aim(DT, true); far = Math.max(far, Math.abs(finger.angle - finger.locked)); } return far; };
    assert.ok(most(true) < most(false) * 0.6);
    const slips = (steel) => { const finger = new Finger(0, () => 0, { steel }); let t = 0; while (!finger.aim(DT, true) && t < 9) t += DT; return t; };
    assert.ok(slips(true) > slips(false) * 1.5);
});

test('everybody has theirs once, it does not take long, and the show is over before the next one flicks', () => {
    for (const { id: look, perk } of LOOKS) {
        let shows = 0;
        let last = null;
        let longest = 0;
        const runner = evening([look], { levels: ['first'], seed: 5, watch: (_, run) => {
            if (run.show && run.show.at !== last) { last = run.show.at; shows++; }
            if (run.phase === 'TRICK') longest = Math.max(longest, run.age);
            if (run.phase === 'AIM' && run.age > 0.1 && !['sleeper', 'liver'].includes(perk)) assert.equal(showOf(run), null, `${look} is still at it`);
        } });
        assert.equal(runner.phase, 'FINISHED');
        assert.ok(shows <= (perk === 'sleeper' ? TRICKS.sleeper.rounds.length : 1), `${look}: ${shows}`);
        assert.ok(longest < 3.6, `${look}: ${longest} s`);
        assert.equal(Object.keys(runner.outcomes[0].tricks).length, Math.min(1, shows));
    }
    assert.ok(untilOf({ id: 'charmer', far: 0.5 }) < 3 && arrives({ far: 0.42 }) === BEATS.picks + 1);
});
