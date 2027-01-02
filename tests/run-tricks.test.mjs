/** The Fair Run: what the eight tricks do on the way, that each has its moment, and that none of them is the only right choice. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import ScoringScreen from '../js/ui/ScoringScreen.js';
import FairRun, { scoreOf, stainsOf } from '../js/disciplines/fair-run/FairRun.js';
import Runner, { DOES } from '../js/disciplines/fair-run/Runner.js';
import { LONG, SHORT, dice } from '../js/disciplines/fair-run/course.js';
import fairRun from '../js/disciplines/fair-run/index.js';
import { hicOf, poseOf } from '../js/disciplines/fair-run/scene.js';
import Grill, { KINDS as SAUSAGES } from '../js/disciplines/fair-run/stations/Grill.js';
import Loo from '../js/disciplines/fair-run/stations/Loo.js';
import Ride, { BAR, TURNS } from '../js/disciplines/fair-run/stations/Ride.js';
import Striker from '../js/disciplines/fair-run/stations/Striker.js';
import { QUEUE } from '../js/disciplines/fair-run/stations/Queue.js';
import Wheat from '../js/disciplines/fair-run/stations/Wheat.js';
import { fleeAt } from '../js/disciplines/fair-run/trickViews.js';
import { LINES, TRICKS, TRICK_TEXTS } from '../js/disciplines/fair-run/tricks.js';
import { textWidth } from '../js/render/PixelFont.js';
import { LOOKS } from '../js/shared/athlete/looks.js';
import { PERKS } from '../js/shared/athlete/perks.js';
import { seeded } from './bots.mjs';
import { LEVELS, legs } from './run-bots.mjs';
import { SLOW } from './slow.mjs';

const DT = 1 / 60;
const IDLE = { a: false, b: false, freshA: false, freshB: false, pulse: 0 };

/** One run with a trick; `watch(runner, news)` sees every frame. */
function evening(perk, { level = 'regular', seed = 1, course = LONG, dt = DT, loo = null, watch = () => {} } = {}) {
    const runner = new Runner({ promille: 0.8 }, course.obstacles(dice(seed)), { course, random: dice(seed + 7), perk });
    const bot = legs(level, seeded(seed + 5), { loo });
    runner.start();
    while (runner.does !== DOES.DONE && runner.time < 300) { const { runs, jumps } = bot(runner); watch(runner, runner.update(dt, runs, jumps)); }
    return runner;
}
/** Nobody touches a button. What has happened, and after how many seconds it was over. */
function alone(rules, seconds = 20) {
    const news = [];
    let t = 0;
    for (; t < seconds && !rules.over; t += DT) news.push(...rules.update(DT, IDLE));
    return { news, t };
}
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;

test('eight tricks, two texts each, sixteen people with a word of their own, and all of it fits', () => {
    const fits = (text, width, size = 7) => assert.ok(textWidth(text, `${size}px monospace`) <= width, `"${text}" is ${textWidth(text, `${size}px monospace`)} px wide`);
    assert.deepEqual(Object.keys(TRICKS).sort(), Object.keys(PERKS).sort());
    assert.equal(fairRun.tricks, TRICKS);
    for (const id of Object.keys(PERKS)) { const { pro, con } = TRICK_TEXTS[id]; fits(pro, 190); if (con) fits(con, 190); }
    for (const { id } of LOOKS) fits(LINES[id], 114, 6);
    assert.equal(new Set(Object.values(LINES)).size, 16);
});

test('each of them happens on every run, long or short, and the jury hears of it', () => {
    for (const course of [LONG, SHORT]) for (const perk of Object.keys(TRICKS)) for (const level of ['guest', 'champion']) for (let seed = 1; seed <= 6; seed++) {
        const { tricks, does } = evening(perk, { course, level, seed });
        assert.equal(does, DOES.DONE);
        assert.ok(tricks[perk] >= 1, `${perk}, ${course.short ? 'short' : 'long'}, evening ${seed}: ${JSON.stringify(tricks)}`);
        assert.deepEqual(Object.keys(tricks), [perk]);
        assert.ok(tricks[perk] <= (perk === 'yodel' ? 2 : 1));
    }
    assert.deepEqual(evening(null).tricks, {});
});

test('the regular: the queue steps aside for a judge, but he does not drink it for you', () => {
    const rules = new Wheat({ random: seeded(1), perk: 'regular' });
    const news = [];
    let t = 0;
    for (; rules.phase === 'QUEUE'; t += DT) news.push(...rules.update(DT, IDLE));
    assert.equal(news.filter((what) => what === 'pushed').length, QUEUE);
    assert.ok(t < 1 && rules.slips === 0 && rules.left === 1);
});

test('the turbo gullet: half a metre in one go, hiccups, and it lies heavy on the ride', () => {
    const rules = new Grill({ perk: 'turbo' });
    rules.update(DT, { ...IDLE, b: true, freshB: true });
    const { news, t } = alone(rules);
    assert.deepEqual(news.filter((what) => ['inhales', 'eaten', 'burnt', 'bite'].includes(what)), ['inhales', 'eaten']);
    assert.ok(t < 1.3 && rules.eaten === SAUSAGES.long.bites);
    const start = (perk) => { let queasy = null; evening(perk, { watch: (runner) => { if (runner.station?.id === 'carousel') queasy ??= runner.station.rules.queasy; } }); return queasy; };
    assert.ok(start('turbo') > start(null) + 0.08);
    let hops = 0;
    evening('turbo', { watch: (runner, news2) => { hops += news2.includes('hic'); if (hicOf(runner) !== null && runner.does === DOES.RUNS && !runner.flies) assert.ok(poseOf(runner, 0).up >= 0); } });
    assert.equal(hops, TRICKS.turbo.hiccups.length);
});

test('the charmer: Miss Milk carries somebody over everything, and is paid with a kiss', () => {
    let hits = 0, rode = 0, kissed = 0;
    const { sheAt } = evening('charmer', { watch: (runner, news) => {
        if (runner.does !== DOES.RIDES) return;
        hits += news.filter((what) => runner.mishap && what).length;
        if (runner.kissing === null) rode += DT;
        else kissed += DT;
    } });
    assert.equal(hits, 0);
    assert.ok(rode > 2 && Math.abs(kissed - TRICKS.charmer.kiss) < 0.05, `${rode} s, ${kissed} s`);
    const show = LONG.props.find(({ what }) => what === 'show');
    assert.ok(sheAt > show.x + show.w && sheAt < LONG.station('sausages').at);
});

test('the rocket: over whatever there is, and never past a station', () => {
    let high = 0;
    const runner = evening('fart', { watch: (one) => { if (one.does === DOES.ROCKET) { high = Math.max(high, one.z); assert.ok(one.x < LONG.station('lukas').at); assert.ok(poseOf(one, 0).pose.startsWith('fly')); } } });
    assert.ok(high > 40 && runner.splits.length === 5);
});

test('the sleeper: from the reverse gear on nothing comes up any more, and nobody wakes a sleepwalker', () => {
    const rules = new Ride({ weight: 0.6, perk: 'sleeper' });
    const until = (bar) => { const news = []; while (rules.bar < bar && !rules.over) news.push(...rules.update(DT, IDLE)); return news; };
    until(TURNS - 0.05);
    const { queasy, slips } = rules;
    const news = until(99);
    assert.ok(news.includes('sleeps') && !news.includes('spat') && rules.over);
    assert.ok(rules.queasy < queasy && rules.slips === slips && rules.age > 10 * BAR);
    let walks = 0;
    evening('sleeper', { watch: ({ does, speed }) => { assert.notEqual(does, DOES.REELS); if (does === DOES.DREAMS) { walks++; assert.ok(speed <= TRICKS.sleeper.walks); } } });
    assert.ok(walks > 60);
});

test('the yodeller: what is in the way jumps out of it, twice', () => {
    const seen = [];
    const runner = evening('yodel', { watch: (one, news) => { if (news.includes('trick')) seen.push(one.fled.filter((at) => at !== null).length); } });
    assert.equal(seen.length, 2);
    assert.ok(seen[0] >= 1 && seen[1] > seen[0]);
    runner.fled.forEach((at, i) => { if (at !== null) assert.equal(runner.met[i], 'missed'); });
    assert.ok(fleeAt(0, 1).dy === 0 && fleeAt(0.9, 1).dy > 40 && fleeAt(1, 1) === null); // over the barrier, and gone
});

test('the lucky one: a loo from heaven, but only once', () => {
    const own = new Loo({ random: seeded(3), full: 1, perk: 'lucky' }), other = new Loo({ random: seeded(3), full: 1 });
    const { news, t } = alone(own, 30);
    assert.deepEqual(news, ['free', 'relief']);
    assert.ok(own.slips === 0 && t < alone(other, 40).t - 2);
    const both = [];
    evening('lucky', { loo: [2, 4], watch: (runner, news2) => { if (news2.includes('off') || news2.includes('must')) both.push(runner.station.rules.phase); } });
    assert.deepEqual(both, ['ANGEL', 'SPRINT']);
});

test('the iron forehead: one stroke, and the Smith keeps his finger to himself', () => {
    const rules = new Striker({ strength: 0.6, perk: 'liver' });
    const { news } = alone(rules);
    assert.deepEqual(news, ['bows', 'clang', 'bell']);
    assert.ok(!rules.helped && rules.strokes === 1);
});

test('the frame rate makes no difference to them either', () => {
    for (const perk of Object.keys(TRICKS)) {
        const at = (rate) => mean([1, 2, 3, 4, 5, 6].map((seed) => evening(perk, { seed, dt: 1 / rate }).time));
        const [slow, fast] = [at(60), at(120)];
        assert.ok(Math.abs(slow - fast) < 2.5, `${perk}: ${slow.toFixed(1)} and ${fast.toFixed(1)} s`);
    }
});

test('the jury sees the stains, not every single bump', () => {
    assert.equal(stainsOf({ hits: 2, stitches: 0, slips: 1 }), 0);
    assert.equal(stainsOf({ hits: 3, stitches: 0, slips: 1 }), 1);
    assert.equal(stainsOf({ hits: 30, stitches: 4, slips: 9 }), 2);
    const context = { player: { look: 'hias', name: 'HIAS', promille: 0 }, synth: null, say() {}, isMobile: () => false };
    const run = new FairRun(context);
    Object.assign(run.runner, { time: 100, hits: 9, tricks: { fart: 1 } });
    const { mistakes, tricks, details } = run.outcome();
    assert.deepEqual([mistakes, tricks], [2, { fart: 1 }]);
    assert.ok(details.endsWith('BUMPS:9'));
});

test('no trick is a burden, and none wins the evening alone', SLOW, () => {
    const EVENINGS = 70;
    const found = [];
    for (const course of [LONG, SHORT]) for (const level of LEVELS) {
        const average = (perk) => mean(Array.from({ length: EVENINGS }, (_, n) => {
            const runner = evening(perk, { level, seed: n * 3 + 1, course });
            const score = Math.max(1, scoreOf(runner.time, course) - (runner.spat ? 1 : 0));
            return ScoringScreen.evaluate({ calculated_score: score, mistakes: stainsOf(runner), player_bac: 0.8, perk, tricks: runner.tricks }).finalScore;
        }));
        const without = average(null);
        for (const perk of Object.keys(TRICKS)) {
            const more = average(perk) - without;
            if (more < -0.3 || more > 1.25) found.push(`${course.short ? 'short' : 'long'}, ${level}, ${perk}: ${more.toFixed(2)}`);
        }
    }
    assert.deepEqual(found, []);
});
