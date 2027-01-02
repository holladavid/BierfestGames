/** The Fair Run: the way and what is in it, legs and pulse, the shadow of the fastest, and whether all of it can be painted. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Tournament from '../js/core/Tournament.js';
import DisciplineRunner from '../js/disciplines/DisciplineRunner.js';
import { DISCIPLINES } from '../js/disciplines/registry.js';
import { scoreOf } from '../js/disciplines/fair-run/FairRun.js';
import Runner, { CROSSED, DOES, MISHAPS, PRESSES, WORTH } from '../js/disciplines/fair-run/Runner.js';
import { KINDS, LONG, RUNS, SHORT, TROTS, blocks, dice, roundOf, waitFor } from '../js/disciplines/fair-run/course.js';
import { drawFar, drawSky } from '../js/shared/fair/backdrop.js';
import { GUESTS, POSES, drawFolk, drawRunner, faceOf } from '../js/shared/fair/folk.js';
import { wordsFor } from '../js/disciplines/fair-run/hud.js';
import fairRun from '../js/disciplines/fair-run/index.js';
import { drawRides } from '../js/disciplines/fair-run/rides.js';
import { hourOf, prepare } from '../js/disciplines/fair-run/scene.js';
import Alley, { PYRAMID } from '../js/disciplines/fair-run/stations/Alley.js';
import Grill, { HOT, KINDS as SAUSAGES } from '../js/disciplines/fair-run/stations/Grill.js';
import Loo, { PLACES } from '../js/disciplines/fair-run/stations/Loo.js';
import { SPOTS } from '../js/disciplines/fair-run/stations/spots.js';
import Ride, { BAR, ENDS, SHOWN, SURGES, TOWERS, roundsAt } from '../js/disciplines/fair-run/stations/Ride.js';
import Striker from '../js/disciplines/fair-run/stations/Striker.js';
import { QUEUE } from '../js/disciplines/fair-run/stations/Queue.js';
import Wheat, { ROOM } from '../js/disciplines/fair-run/stations/Wheat.js';
import { OPEN } from '../js/disciplines/fair-run/stations/index.js';
import { partsOf } from '../js/disciplines/fair-run/things.js';
import { LIGHTS, STEPS } from '../js/render/light.js';
import { Tracing, plate } from '../js/render/plate.js';
import { textWidth } from '../js/render/PixelFont.js';
import { view } from '../js/render/view.js';
import { LOOKS } from '../js/shared/athlete/looks.js';
import { seeded } from './bots.mjs';
import { LEVELS, legs } from './run-bots.mjs';
import { SLOW } from './slow.mjs';

const { props: PROPS, stations: STATIONS, signs: SIGNS, length: LENGTH } = LONG;
const obstacles = (random) => LONG.obstacles(random);
const DT = 1 / 60;
Math.random = seeded(1972);
const synth = new Proxy({}, { get: (_, key) => (key === 'ctx' ? null : () => {}) });

/** Somebody on a way with only these things in it, and all the stations are shut: [kind, x, phase]. */
function on(things = [], player = {}) {
    const runner = new Runner(player, things.map(([kind, x, phase = 0], id) => ({ id, kind, x, w: KINDS[kind].wide, phase })), { open: [] });
    runner.start();
    const go = (seconds, runs = true, jumps = false) => { const news = []; for (let t = 0; t < seconds - 1e-9; t += DT) news.push(...runner.update(DT, runs, jumps)); return news; };
    return { runner, go };
}
const evening = (level, seed, promille = 0, watch = () => {}) => {
    const runner = new Runner({ promille }, obstacles(dice(seed)), { random: dice(seed + 7) });
    const bot = typeof level === 'string' ? legs(level, seeded(seed + 5)) : level;
    runner.start();
    while (runner.does !== DOES.DONE && runner.time < 300) { const { runs, jumps } = bot(runner); runner.update(DT, runs, jumps); watch(runner); }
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
            assert.ok(SIGNS.every(({ from, to }) => one.x + one.w / 2 < from || one.x - one.w / 2 > to), `${one.kind} in front of a sign, where B is for something else`);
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

test('what lies there may be passed close by: the marker says when to jump, and whoever does gets over it', () => {
    for (const [kind, { low }] of Object.entries(KINDS)) for (const runs of [true, false]) {
        if (!low) continue;
        const goods = [];
        for (let wait = 0; wait < 60; wait += 2) {
            const { runner, go } = on([[kind, 400]]);
            go(0.8, runs);
            while (runner.met[0] === null && !runner.hop?.now) runner.update(DT, runs, false);
            assert.equal(runner.met[0], null, `${kind}: the marker lights up before it is too late`);
            for (let k = 0; k < wait && runner.hop?.now; k++) runner.update(DT, runs, false);
            if (!runner.hop?.now) break;
            runner.update(DT, runs, true);
            go(1.5, runs);
            goods.push(runner.met[0] === 'missed');
        }
        assert.ok(goods.length >= 4 && goods.every(Boolean), `${kind}, ${runs ? 'running' : 'trotting'}: ${goods}`);
    }
    // nobody falls over a dog who is still over there
    const { runner, go } = on([['leash', 400]]);
    go(0.8);
    while (runner.met[0] === null) runner.update(DT, true, false);
    assert.ok(runner.at(0) - runner.x <= KINDS.leash.wide / 2 + 6, `${runner.at(0) - runner.x} px from the middle of it`);
});

test('the barrel says let go in time for whatever one would run into', () => {
    for (const kind of ['tray', 'cow', 'drunks']) for (let phase = 0; phase < 1; phase += 0.1) {
        const { runner } = on([[kind, 420, phase]]);
        let told = false;
        while (runner.x < 520 && runner.time < 20) { if (runner.trouble !== null) told = true; runner.update(DT, runner.trouble === null, false); }
        assert.equal(runner.hits, 0, `${kind} at ${phase.toFixed(1)}: ${told}`);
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

// --- What there is to do on the way -------------------------------------------------------------------------------------

/** Plays with the rules of a station: `hands(rules)` says what is held, until it is over or until `seconds` are. */
function play(rules, hands, seconds = 60, pulse = 0.3) {
    const news = [];
    let was = {};
    for (let t = 0; t < seconds && !rules.over; t += DT) {
        const { a = false, b = false } = hands(rules, t);
        news.push(...rules.update(DT, { a, b, freshA: a && !was.a, freshB: b && !was.b, pulse }));
        was = { a, b };
    }
    return news;
}
const count = (news, what) => news.filter((one) => one === what).length;

test('the queue: past whoever does not look, and an elbow for whoever is seen', () => {
    const careful = new Wheat({ random: seeded(3) });
    let news = play(careful, ({ phase, guest: { does }, passing }, t) => ({ a: phase === 'QUEUE' && does === 'away' && !passing && Math.floor(t * 60) % 2 === 0 }), 8);
    assert.equal(count(news, 'pushed'), QUEUE);
    assert.ok(news.includes('served') && !news.includes('elbow'));
    const rude = new Wheat({ random: seeded(3) });
    news = play(rude, ({ guest: { does } }, t) => ({ a: does === 'looks' && Math.floor(t * 60) % 2 === 0 }), 3);
    assert.ok(news.includes('elbow') && rude.slips > 0);
    assert.equal(rude.phase, 'QUEUE');
    news = play(new Wheat({ random: seeded(3) }), () => ({}), 40);
    assert.ok(count(news, 'moves') === QUEUE && news.includes('gone'), 'whoever does nothing gets on as well, only later');
});

test('the glass: further and further, but never too far', () => {
    const glass = () => Object.assign(new Wheat({ random: seeded(3) }), { phase: 'GLASS' });
    const calm = glass();
    const news = play(calm, ({ tilt, need }) => ({ a: tilt - need < ROOM / 2 }));
    assert.ok(news.includes('empty') && !news.includes('sneeze') && calm.over && calm.left === 0);
    assert.ok(calm.age > 2 && calm.age < 5, `${calm.age} s`);
    const greedy = glass();
    assert.ok(count(play(greedy, () => ({ a: true })), 'sneeze') >= 1);
    assert.ok(greedy.age > calm.age + 1.5, 'foam in the nose takes longer');
});

test('the cans: from the bottom, with a calm hand, and nothing stays in the air', () => {
    const falls = (x, y) => { const alley = Object.assign(new Alley({ random: seeded(1) }), { ball: { x, y, age: 1 }, balls: 2 }); const news = alley.update(DT, { freshA: false, pulse: 0 }); alley.stands.forEach((stands, i) => { if (stands) assert.ok(PYRAMID[i][2].every((below) => alley.stands[below]), 'a can hangs in the air'); }); assert.ok(news.includes(alley.left < 6 ? 'hit' : 'thud')); assert.deepEqual([news.includes('struck'), alley.golden], [!alley.left, !alley.left]); return 6 - alley.left; };
    assert.deepEqual([[-9.5, 10], [5, 10], [19, 10], [0, 30], [0, 52], [50, 10]].map((at) => falls(...at)), [5, 4, 3, 3, 1, 0], 'whoever hits between two at the bottom has nearly all of them');
    assert.deepEqual([[0, 10], [3, 14], [-3, 6]].map((at) => falls(...at)), [6, 6, 6], 'and whoever hits the heart has all of them');
    const wide = (pulse) => { const alley = new Alley({ random: seeded(5) }); let far = 0; for (let t = 0; t < 4; t += DT) { alley.update(DT, { freshA: false, pulse }); far = Math.max(far, Math.abs(alley.aim.x)); } return far; };
    assert.ok(wide(0.9) > wide(0.1) * 2, 'the pulse is in the hand');
    const blind = new Alley({ random: seeded(9) });
    const news = play(blind, () => ({}), 30);
    assert.equal(count(news, 'throw'), 3, 'they go off by themselves at last');
    assert.equal(blind.laps, blind.left);
});

test('the sausage: blow, bite, chew; and both of them are worth it', () => {
    const eats = (kind) => { const grill = new Grill(); const news = play(grill, ({ kind: has, heat, chewing, blowing }, t) => { const now = Math.floor(t * 30) % 2 === 0; return has ? { a: now && heat <= HOT && !chewing, b: now && heat > HOT && !blowing } : { a: now && kind === 'short', b: now && kind === 'long' }; }); return { grill, news }; };
    const [short, long] = ['short', 'long'].map(eats);
    assert.equal(count(short.news, 'bite'), SAUSAGES.short.bites);
    assert.equal(count(long.news, 'bite'), SAUSAGES.long.bites);
    assert.ok(!long.news.includes('burnt') && long.grill.age > short.grill.age + 0.8);
    assert.ok(short.grill.golden && long.grill.golden, 'whoever does not dawdle gets a heart');
    const slow = new Grill();
    play(slow, ({ kind: has, heat, free, blowing }) => ({ b: !has || (heat > HOT && !blowing), a: has && free > 0.3 }));
    assert.ok(slow.over && !slow.slips && !slow.golden && slow.age > long.grill.age + 1, 'and whoever does is full as well');
    const hasty = new Grill();
    assert.ok(play(hasty, (_, t) => ({ a: Math.floor(t * 12) % 2 === 0 })).includes('burnt'));
    const fed = new Grill();
    assert.ok(play(fed, () => ({}), 40).includes('eaten') && fed.kind === 'long', 'the cook has a big heart');
    const median20 = (sausage) => median(Array.from({ length: 60 }, (_, i) => { const runner = new Runner({}, obstacles(dice(i * 3 + 1)), { random: dice(i + 5) }); const bot = legs('regular', seeded(i + 1), { sausage }); runner.start(); while (runner.does !== DOES.DONE) { const { runs, jumps } = bot(runner); runner.update(DT, runs, jumps); } return runner.time; }));
    assert.ok(Math.abs(median20('short') - median20('long')) < 3, 'neither of them is the only right one');
});

test('the high striker: the right moment, a hot heart and half a metre', () => {
    const strikes = (wanted, pulse, power = 0) => { const striker = new Striker({ power }); const news = play(striker, ({ does, raised }, t) => ({ a: does === 'RAISES' ? raised < wanted : does === 'READY' && Math.floor(t * 60) % 2 === 0 }), 40, pulse); return { striker, news }; };
    const { striker, news } = strikes(0.6, 0);
    assert.ok(striker.strokes === 1 && striker.golden && news.includes('bell'), 'whoever meets it does not need more than one, however calm: DING');
    assert.ok(!strikes(0.55, 0.05).striker.golden && strikes(0.57, 0.9).striker.golden, 'a hot heart has more gold');
    const wide = (pulse, power) => { const [from, to] = Object.assign(new Striker({ power }), { pulse }).zone; return to - from; };
    assert.ok(wide(0.2, SAUSAGES.long.power) > wide(0.2, 0) + 0.05 && wide(0.9, 0) > wide(0.1, 0) * 1.8);
    assert.ok(strikes(0.54, 0.3).striker.strokes > 1 && strikes(0.54, 0.3).news.includes('bell'), 'everybody shouts along until it is wide enough');
    assert.ok(strikes(0.2, 0.5).news.includes('smith'), 'and whoever cannot do it is helped');
    assert.ok(play(new Striker(), () => ({}), 20).includes('smith'));
});

test('the chairoplane: the tower on the first beat, three times down again, and it goes backwards', () => {
    TOWERS.forEach((bar) => assert.ok(Math.abs(roundsAt(bar) - Math.round(roundsAt(bar))) < 1e-9, `bar ${bar}: the tower is not there`));
    assert.ok(roundsAt(7) > roundsAt(5) && roundsAt(14.5) < roundsAt(12), 'forwards, and then backwards');
    for (let b = 0; b < ENDS; b += 0.02) assert.ok(Math.abs(roundsAt(b + 0.02) - roundsAt(b)) < 0.03, `it jumps at bar ${b}`);
    const rides = (look, swallow, options = {}) => {
        const ride = new Ride(options);
        const news = play(ride, ({ age, tower, gulped }) => { const i = gulped.indexOf(null); return { a: look && tower >= 0 && age >= TOWERS[tower] * BAR && age < TOWERS[tower] * BAR + 0.05, b: swallow && i >= 0 && age >= SURGES[i] * BAR && age < SURGES[i] * BAR + 0.05 }; });
        return { ride, news };
    };
    const calm = rides(true, true, { weight: 0.6, balance: 0.4 });
    assert.equal(count(calm.news, 'great'), TOWERS.length);
    assert.equal(count(calm.news, 'gulp'), SURGES.length);
    assert.ok(!calm.ride.spat && calm.ride.slips === 0);
    const sick = rides(false, false);
    assert.equal(count(sick.news, 'spat'), 1, 'once is enough');
    assert.equal(sick.ride.slips, TOWERS.length + SURGES.length);
    assert.ok(Math.abs(sick.ride.age - calm.ride.age) < 0.02 && calm.ride.age < 18.6, 'the ride takes as long as it takes');
    assert.ok(rides(true, false, { weight: 0.6 }).ride.queasy > rides(true, true, { weight: 0.6 }).ride.queasy);
    const hammers = new Ride({ weight: 0.25 });
    assert.ok(play(hammers, (_, t) => ({ a: Math.floor(t * 14) % 2 === 0, b: Math.floor(t * 14) % 2 === 1 })).includes('spat'), 'whoever hammers looks at cows');
    const early = new Ride({});
    while (early.bar < SHOWN + 0.4) early.update(DT, { freshA: Math.floor(early.age * 9) !== Math.floor((early.age - DT) * 9), freshB: false });
    assert.ok(early.slips === 0 && TOWERS[0] > SHOWN + 1, 'the first time the church is only pointed out');
    const starts = (options) => new Ride(options).queasy;
    assert.ok(starts({ weight: 0.6 }) > starts({ weight: 0.25 }) && starts({ presses: true }) > starts({}));
});

test('after the ride the world goes on turning, the longer the worse one feels; and it costs a point if it came back', () => {
    const reels = (queasy) => { const runner = Object.assign(new Runner({}, [], { open: ['carousel'] }), { x: LONG.station('carousel').at - 1 }); runner.start(); while (runner.does === DOES.RUNS) runner.update(DT, true, false); while (runner.does === DOES.STOPS) { runner.station.rules.queasy = queasy; runner.update(DT, false, false); } assert.equal(runner.does, DOES.REELS); return runner.reels; };
    assert.ok(reels(0.8) > reels(0.1) + 1);
    const { run } = turn('sepp');
    Object.assign(run.runner, { time: 95, spat: false });
    const { score } = run.outcome();
    run.runner.spat = true;
    assert.equal(run.outcome().score, Math.round((score - 1) * 10) / 10);
    Object.assign(run.runner, { time: 400 });
    assert.equal(run.outcome().score, 1);
});

test('from five on it is the short course: the same stations, nothing that stands on something else, and no world record', () => {
    assert.deepEqual(SHORT.stations.map(({ id }) => id), LONG.stations.map(({ id }) => id));
    assert.ok(SHORT.length < LONG.length * 0.72, `${SHORT.length} of ${LONG.length}`);
    assert.equal(SHORT.signs.length, 4);
    for (const course of [LONG, SHORT]) {
        const all = [...course.props, ...course.stations].sort((a, b) => a.x - b.x);
        all.slice(1).forEach((one, i) => assert.ok(all[i].x + all[i].w <= one.x));
        course.poles.slice(1).forEach((x, i) => assert.ok(x - course.poles[i] > 50 && x - course.poles[i] < 300, `${x - course.poles[i]} px between two poles`));
        for (const pole of course.poles) assert.ok(all.every(({ x, w }) => pole <= x || pole >= x + w), `a pole in ${all.find(({ x, w }) => pole > x && pole < x + w)?.what}`);
        for (let seed = 1; seed < 40; seed++) {
            const way = course.obstacles(dice(seed));
            way.slice(1).forEach((one, i) => assert.ok(one.x - one.w / 2 - way[i].x - way[i].w / 2 > 45, `${way[i].kind} and ${one.kind}`));
            assert.ok(way.every((one) => course.signs.every(({ from, to }) => one.x + one.w / 2 < from || one.x - one.w / 2 > to)));
        }
    }
    const few = turn('sepp', { field: 4 });
    const many = turn('sepp', { field: 5 });
    assert.ok(!few.run.course.short && few.run.official);
    assert.ok(many.run.course.short && !many.run.official && many.runner.target === null);
    assert.ok(scoreOf(80, SHORT) < scoreOf(80, LONG));
});

test('B at a sign means the loo, so nobody ever has to jump there', () => {
    for (const course of [LONG, SHORT]) for (let seed = 1; seed < 80; seed++) {
        const way = course.obstacles(dice(seed));
        const runner = new Runner({ promille: 3 }, way, { random: seeded(seed), course });
        runner.start();
        for (const { from, to } of course.signs) {
            runner.speed = RUNS;
            for (runner.x = from; runner.x <= to; runner.x += 4) assert.ok(!runner.hop?.now, `${way[runner.hop?.i]?.kind} at a sign, seed ${seed}`);
        }
        const last = (at) => way.filter(({ x }) => x < at).at(-1);
        course.stations.forEach(({ at }) => assert.ok(at - last(at).x - last(at).w / 2 >= 40, 'and there is room left before the station'));
    }
});

test('a lap round the heap for every can, and the goose sees to it', () => {
    const runner = new Runner({}, [], { random: seeded(2) });
    runner.start();
    let laps = 0;
    let most = 0;
    while (runner.does !== DOES.DONE && runner.time < 200) { laps += runner.update(DT, runner.pulse < 0.7, false).filter((what) => what === 'lap').length; most = Math.max(most, runner.laps); }
    assert.equal(laps, runner.cans);
    assert.equal(most, runner.cans);
    assert.ok(runner.snack && runner.splits.length === 5);
});

test('what has been drunk wants out: first the knees, then the legs, then nobody is asked any more', () => {
    const runner = new Runner({}, [], { random: seeded(2) });
    runner.start();
    const at = {};
    while (runner.does !== DOES.DONE && runner.time < 260) {
        const { does, bladder } = runner;
        for (const what of runner.update(DT, does === DOES.STOPS ? Math.floor(runner.time * 8) % 2 === 0 : runner.pulse < 0.7, false)) at[what] ??= { bladder, time: runner.time };
    }
    assert.equal(runner.does, DOES.DONE);
    assert.ok(at.presses.bladder < PRESSES && at.must.bladder > 0.99 && at.presses.time < at.must.time);
    assert.ok(!at.off && runner.stops >= 1);
    const crossed = Object.assign(new Runner({}, []), { bladder: CROSSED + 0.01 });
    crossed.start();
    assert.ok(crossed.update(DT, true, true).includes('crossed') && !crossed.flies, 'no jump with crossed legs');
    assert.ok(Object.assign(new Runner({}, []), { bladder: PRESSES }).top < new Runner({}, []).top);
    assert.ok(new Runner({ promille: 1.5 }).bladder > new Runner({}).bladder, 'and it counts what one has had before');
    assert.equal(new Runner({}, [], { open: [] }).bladder, 0);
});

test('a sign: B turns off, but only if there is something to turn off for', () => {
    assert.equal(SIGNS.length, 4);
    assert.deepEqual(SIGNS.map(({ place }) => place).sort(), Object.keys(PLACES).sort());
    assert.deepEqual(Object.keys(SPOTS).sort(), Object.keys(PLACES).sort());
    SIGNS.forEach(({ at, place }) => {
        for (const bladder of [WORTH - 0.05, WORTH + 0.1]) {
            const runner = Object.assign(new Runner({}, []), { bladder, x: at });
            runner.start();
            const news = runner.update(DT, true, true);
            assert.equal(news.includes('off'), bladder > WORTH);
            assert.equal(news.includes('jump'), bladder < WORTH);
            if (bladder > WORTH) assert.equal(runner.station.rules.place, place);
        }
    });
});

test('the pit stop: hammer, knock, hide; stop when somebody hums, and nobody is stuck', () => {
    const goes = (place, hands, options = {}) => { const loo = new Loo({ random: seeded(4), full: 0.8, place, ...options }); const news = play(loo, hands); return { loo, news }; };
    const careful = ({ phase, guard: { does } }, t) => ({ a: phase === 'SPOT' ? does === 'away' : Math.floor(t * 14) % 2 === 0 });
    for (const place of Object.keys(PLACES)) {
        const { loo, news } = goes(place, careful);
        assert.deepEqual(['rattle', 'occupied', 'found', 'relief'].map((what) => count(news, what)), [1, 1, 1, 1], `${place}: it has always been occupied`);
        assert.ok(!news.includes('caught') && loo.slips === 0 && loo.over && loo.left === 0);
        const bold = Array.from({ length: 60 }, (_, i) => goes(place, () => ({ a: true }), { full: 1, random: dice(i * 7 + 3) }));
        assert.ok(bold.some(({ news: n }) => n.includes('caught')), 'whoever does not listen is caught, sooner or later');
        assert.ok(bold.every(({ news: n, loo: { golden } }) => golden === !n.includes('caught')), 'and in one go there is a heart');
        assert.ok(goes(place, () => ({})).loo.over, 'nature helps');
    }
    const seconds = (options) => { const loo = new Loo({ random: seeded(4), full: 1, ...options }); let t = 0; let was = false; while (!loo.over && t < 60) { const { a } = careful(loo, t); loo.update(DT, { a, freshA: a && !was }); was = a; t += DT; } return t; };
    assert.ok(seconds({ forced: true }) > seconds({ forced: false }) + 0.4, 'too late is further');
    assert.ok(seconds({ full: 0.4 }) < seconds({ full: 1 }), 'and the more there is, the longer it takes');
});

// --- Who gets how far -------------------------------------------------------------------------------------------------

test('practice helps: every level is faster than the one below it, and thinking beats holding', SLOW, () => {
    const times = (level, promille) => Array.from({ length: 50 }, (_, i) => evening(typeof level === 'string' ? level : level(), i * 3 + 1, promille).time);
    const [first, guest, regular, champion] = LEVELS.map((level) => median(times(level)));
    assert.ok(first > guest + 7 && guest > regular + 1.5 && regular > champion + 0.8, `${[first, guest, regular, champion]}`);
    const holds = median(times(() => () => ({ runs: true, jumps: false })));
    const hammers = median(times(() => (runner) => ({ runs: Math.floor(runner.time * 12) % 2 === 0, jumps: Math.floor(runner.time * 12) % 2 === 1 })));
    const nothing = median(times(() => () => ({ runs: false, jumps: false })));
    assert.ok(holds > guest + 40, `hold: ${holds}`);
    assert.ok(hammers > guest + 25, `hammer: ${hammers}`);
    assert.ok(nothing > 170 && nothing < 230, `nothing: ${nothing}, and even so one gets there`);
    assert.ok(Math.min(...times('champion')) > fairRun.record - 3, 'the record takes a good evening');
    assert.ok(median(times('regular', 2.4)) > regular + 0.6, 'too much is too much');
});

test('gingerbread hearts: easy to get past every stall, hard to win all six', () => {
    const hearts = LEVELS.map((level) => Array.from({ length: 60 }, (_, i) => {
        let [hoped, id] = [true, null];
        const runner = evening(level, i * 3 + 1, 0.3, ({ station, hearts: won }) => { // the one at the corner of the stall tells the truth
            if (station) { hoped = (station.id === id ? hoped : true) && (station.rules.phase === 'QUEUE' || station.rules.hopes); id = station.id; }
            else if (id) { assert.ok(!won.includes(id) || hoped, `${id}: a heart that was broken already`); id = null; }
        });
        assert.equal(runner.hearts.length, new Set(runner.hearts).size);
        assert.ok(runner.hearts.every((won) => runner.tried.includes(won) && runner.heartAt[won] > 0));
        return runner.hearts.length;
    }));
    const mean = hearts.map((list) => list.reduce((a, b) => a + b, 0) / list.length);
    mean.slice(1).forEach((n, i) => assert.ok(n > mean[i] + 0.4, `${mean}: practice has to be worth it at every level`));
    assert.ok(mean[0] > 0.4 && mean[0] < 2, `${mean}: somebody who has never done it gets one, now and then two`);
    const all = hearts.at(-1).filter((n) => n === 6).length / 60;
    assert.ok(all > 0.05 && all < 0.5, `all six: ${all}, and that is a champion`);
});

test('a wheat beer in one: on the golden side of the glass, and without putting it down', () => {
    const glass = () => Object.assign(new Wheat({ random: seeded(3) }), { phase: 'GLASS' });
    const drinks = (far, breaks = false) => { const wheat = glass(); play(wheat, ({ tilt, need, age }) => ({ a: tilt - need < ROOM * far && !(breaks && age > 1.2 && age < 1.7) })); return wheat; };
    const [safe, bold, stops] = [drinks(0.4), drinks(0.78), drinks(0.78, true)];
    assert.deepEqual([safe.golden, bold.golden, stops.golden], [false, true, false]);
    assert.ok([safe, bold, stops].every(({ over, slips }) => over && !slips), 'the beer is gone either way');
    assert.ok(bold.age < safe.age - 0.7 && stops.age > bold.age + 0.3);
});

test('the frame rate makes no difference', () => {
    const at = (rate) => { const runner = new Runner({}, [], { open: [] }); runner.start(); while (runner.does !== DOES.DONE) runner.update(1 / rate, runner.pulse < 0.8 && Math.floor(runner.time / 4) % 2 === 0, false); return runner.time; };
    assert.ok(Math.abs(at(30) - at(144)) < 0.6);
});

test('points: the faster the more', () => {
    const scores = [86, 92, 98, 105, 112, 160].map((seconds) => scoreOf(seconds));
    scores.slice(1).forEach((score, i) => assert.ok(score < scores[i]));
    assert.ok(scores[0] > 9 && scores.at(-1) >= 1 && scores.at(-1) < 1.6 && scoreOf(20) === 10);
});

// --- From the card to the finish ------------------------------------------------------------------------------------------

/** A turn with the whole screen around it; `best` as in a tournament: null for whoever starts. */
function turn(look, { best = null, level = 'champion', seed = 4, field = 1 } = {}) {
    const runner = new DisciplineRunner({ synth });
    runner.start(fairRun, { id: look, name: look.toUpperCase(), sponsor: null, look, promille: 0 }, 6, best, null, { field });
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
    tournament.history[1] = [{ player_id: 'c', calculated_score: 8.3 }, { player_id: 'a', calculated_score: 5 }, { player_id: 'b', calculated_score: 2 }];
    assert.deepEqual(tournament.standings().map(({ player, total }) => [player.id, total]), [['c', 18.6], ['a', 17], ['b', 13]], 'and it counts double');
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
    while (second.runner.phase !== 'FINISHED') { second.go(); const at = second.run.ghostAt(); assert.ok(at.x >= far - 125, `${at.x} after ${far}`); far = Math.max(far, at.x); }
    assert.ok(far >= LENGTH - 1, 'the shadow is there as well');
    assert.ok(second.run.runner.time > time);

    const third = turn('hias', { best: { value: time, name: 'SEPP' } });
    assert.equal(third.run.ghost.time, time, 'the slower one leaves no shadow');
    assert.equal(turn('hias').run.ghost, null);
});

test('everything that is said fits where it is written', () => {
    const fits = (text, width, size = 7) => assert.ok(textWidth(text, `${size}px monospace`) <= width, `"${text}" is ${textWidth(text, `${size}px monospace`)} px wide`);
    for (const { says } of Object.values(KINDS)) fits(says, 114, 6);
    for (const { found, caught, thanks } of Object.values(SPOTS)) [found, caught, thanks].forEach((text) => fits(text, 114, 6));
    for (const { text } of fairRun.rules) fits(text, 190);
    const { run } = turn('sepp');
    for (const time of [60, 70, 80, 95, 160]) {
        Object.assign(run.runner, { time, hits: 12, slips: 11 });
        const { rating, details } = run.outcome();
        fits(`${rating}  |  ${details}`, 200);
    }
    const { runner } = on();
    for (const does of Object.values(DOES)) for (const pulse of [0, 0.9]) {
        Object.assign(runner, { does, pulse });
        if (does !== DOES.STOPS) for (const word of wordsFor({ runner, started: true })) fits(word, 45, 6);
    }
    for (const id of Object.keys(OPEN)) {
        const guest = evening('first', 5, 0, (one) => { if (one.does === DOES.STOPS && one.station.id === id) for (const word of wordsFor({ runner: one, started: true })) fits(word, 45, 6); });
        assert.equal(guest.does, DOES.DONE);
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
    assert.equal(n, (PROPS.length + STATIONS.length) * 2 + 1 + 4 + Object.keys(SPOTS).length);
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

test('a run from the rules to the card, painted all the way, for every figure', SLOW, () => {
    LOOKS.forEach(({ id }, i) => {
        const { runner, run, until, go, step } = turn(id, { level: LEVELS[i % 4], seed: i + 1, best: i % 3 ? { value: 60, name: 'X' } : null });
        run.render(paint);
        until('WARMUP');
        for (let k = 0; k < 40; k++) { step(); if (k % 9 === 0) runner.run.render(paint); }
        until('PLAYING');
        for (let frame = 0; runner.phase !== 'FINISHED'; frame++) { go(); if (frame % 23 === 0 || (run.runner.does === DOES.DOWN && frame % 5 === 0)) run.render(paint); }
        for (let k = 0; k < (i % 4 ? 40 : 480); k++) { step(); if (k % 9 === 0) run.render(paint); } // first aid, and up again
    });
    assert.ok(canvases < 900, `${canvases} canvases`);
});
