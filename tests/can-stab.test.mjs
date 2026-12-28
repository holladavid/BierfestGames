/**
 * Can Stab: the bubble and the key, the horn and the cow, two cheeks and one innkeeper. And whether all of it
 * can be seen, by every figure, on either side.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import DisciplineRunner from '../js/disciplines/DisciplineRunner.js';
import { scoreOf } from '../js/disciplines/can-stab/CanStabRun.js';
import Drinker, { BRIM, DOES, FULL, PATIENCE, SCOLDED, STROKES } from '../js/disciplines/can-stab/Drinker.js';
import Head, { BURGL } from '../js/disciplines/can-stab/burgl.js';
import { drawBigCan } from '../js/disciplines/can-stab/can.js';
import { excuseOf, poseOf } from '../js/disciplines/can-stab/drinkers.js';
import { drawSays, wordFor } from '../js/disciplines/can-stab/hud.js';
import Pool, { COLUMNS } from '../js/disciplines/can-stab/pool.js';
import canStab from '../js/disciplines/can-stab/index.js';
import Patrol, { OPENS, PLANS } from '../js/disciplines/can-stab/Patrol.js';
import Round, { CANS, LIMIT } from '../js/disciplines/can-stab/Round.js';
import { doorOf, drawGiant, drawVisitor } from '../js/disciplines/can-stab/visitors.js';
import { textWidth } from '../js/render/PixelFont.js';
import { BURGL_LOOK, LOOKS, getLook } from '../js/shared/athlete/looks.js';
import { ritualOf } from '../js/shared/athlete/rituals/index.js';
import { seeded } from './bots.mjs';
import { LEVELS, gullet } from './can-bots.mjs';
import { SLOW } from './slow.mjs';

const DT = 1 / 60;
Math.random = seeded(1958); // the same evening every time
const synth = new Proxy({}, { get: (_, key) => (key === 'ctx' ? null : () => {}) });

/** A can that has been stabbed well and opened: `holes` 0..1. */
function opened(player = {}, hole = 1) {
    const drinker = new Drinker(player, 0, () => 0.5);
    drinker.hole = hole;
    drinker.does = DOES.WAIT;
    drinker.was = false;
    drinker.open();
    return drinker;
}
/** Lets time pass; returns everything that has happened. */
function hold(drinker, pressed, seconds, until = () => false) {
    const news = [];
    for (let t = 0; t < seconds && !until(); t += DT) news.push(...drinker.update(DT, pressed));
    return news;
}

// --- The key and the bubble --------------------------------------------------------------------

test('the hole is as good as the bubble is close to the key', () => {
    const holes = [];
    for (let i = 0; i < 40; i++) {
        const drinker = new Drinker({}, 0, seeded(i));
        hold(drinker, false, 0.3 + i * 0.05);
        const off = Math.abs(drinker.bubble);
        assert.deepEqual(drinker.update(0, true), ['stab']);
        assert.equal(drinker.does, DOES.WAIT);
        holes.push([off, drinker.hole]);
    }
    holes.sort(([a], [b]) => a - b);
    holes.slice(1).forEach(([, hole], i) => assert.ok(hole <= holes[i][1] + 1e-9));
    assert.ok(holes[0][1] === 1 && holes.at(-1)[1] < 0.3);
});

test('whoever cannot make up their mind is jogged, and a button that is still down is no decision', () => {
    const drinker = new Drinker({}, 0, () => 0.5);
    assert.deepEqual(hold(drinker, true, 1), []);
    const news = hold(drinker, false, PATIENCE);
    assert.deepEqual(news, ['stab']);
    assert.ok(drinker.hole <= 0.25);
});

test('the bubble is faster from can to can, and with every drink', () => {
    const pace = (number, promille) => new Drinker({ promille }, number, () => 0.5).wanders;
    assert.ok(pace(0, 0) < pace(1, 0) && pace(1, 0) < pace(2, 0));
    assert.ok(pace(1, 0) < pace(1, 0.8) && pace(1, 0.8) < pace(1, 1.6));
});

// --- The horn, and the cow -------------------------------------------------------------------------

test('too early is a shower, and it does not run before the horn', () => {
    const drinker = new Drinker({}, 0, () => 0.5);
    drinker.was = false;
    drinker.update(DT, true);
    drinker.update(DT, false);
    assert.deepEqual(hold(drinker, true, 1), ['early']);
    assert.deepEqual([drinker.left, drinker.faults.early], [1, 1]);
    drinker.open();
    hold(drinker, false, 0.5);
    hold(drinker, true, 0.3);
    assert.equal(drinker.left, 1, 'still wiping the eyes');
    hold(drinker, false, 0.4);
    hold(drinker, true, 0.4);
    assert.ok(drinker.left < 1);
});

test('nobody can count on the horn, and the cow is never too close to it', () => {
    const waits = [];
    let cows = 0;
    for (let i = 0; i < 300; i++) {
        const round = new Round([{}, {}], i % 3, seeded(i));
        waits.push(round.hootsAt);
        if (round.moosAt === Infinity) continue;
        cows++;
        assert.ok(round.number > 0, 'not in the first can');
        assert.ok(round.moosAt >= 0.5 && round.hootsAt - round.moosAt >= 0.59);
    }
    assert.ok(cows > 100 && Math.max(...waits) - Math.min(...waits) > 1.5);
});

// --- Two cheeks ------------------------------------------------------------------------------------------

test('hold fills the cheeks, let go empties them: at once if they were full, slowly if not', () => {
    const goesDown = (mouth) => {
        const drinker = opened();
        assert.deepEqual(hold(drinker, true, 5, () => drinker.mouth >= mouth), ['lift']);
        const full = drinker.mouth;
        const news = drinker.update(DT, false);
        let t = 0;
        while (drinker.mouth > 0) { drinker.update(DT, false); t += DT; }
        return { news, pace: full / t };
    };
    const [little, much] = [goesDown(0.4), goesDown(FULL + 0.1)];
    assert.deepEqual([little.news, much.news], [['hide', 'sip'], ['hide', 'gulp']]);
    assert.ok(much.pace > little.pace * 2.5);
});

test('whoever cannot get enough coughs, and has to press again', () => {
    const drinker = opened();
    const news = hold(drinker, true, 6);
    assert.deepEqual(news, ['lift', 'cough']);
    assert.equal(drinker.faults.coughs, 1);
    assert.equal(drinker.visible, false, 'the button is still down, but that does not count');
});

/** Fills the cheeks up to `mouth` and lets go until it is all down. */
function gulp(drinker, mouth) {
    const news = hold(drinker, true, 5, () => drinker.mouth >= mouth);
    return [...news, ...hold(drinker, false, 5, () => drinker.mouth === 0 && !drinker.sighs)];
}

test('gold is when it goes down in one: that is a stroke of chalk and a sigh, and two for the brim', () => {
    const drinker = opened();
    assert.deepEqual(gulp(drinker, FULL + 0.05), ['lift', 'hide', 'gulp', 'aah']);
    assert.equal(drinker.strokes, 1);
    assert.deepEqual(gulp(drinker, BRIM + 0.02), ['lift', 'hide', 'brim', 'aah']);
    assert.equal(drinker.strokes, 3);
    assert.deepEqual(gulp(drinker, 0.4), ['lift', 'hide', 'sip'], 'a sip is no gulp');
    assert.equal(drinker.strokes, 3, 'but no shame either');
    gulp(drinker, BRIM + 0.02);
    gulp(drinker, FULL + 0.02);
    assert.equal(drinker.strokes, STROKES);
    hold(drinker, true, 3, () => drinker.cough > 0);
    assert.equal(drinker.strokes, 0, 'somebody has wiped the board');
});

test('there is time to see the gold and let go; and with five strokes it runs faster, so there is less of it', () => {
    const window = (strokes) => {
        const drinker = Object.assign(opened(), { strokes });
        let gold = 0;
        while (!drinker.cough) { drinker.update(DT, true); gold += drinker.golden ? DT : 0; }
        return gold;
    };
    assert.ok(window(0) > 0.27, `${window(0)}`);
    assert.ok(window(STROKES) < window(0) - 0.03 && window(STROKES) > 0.2, `${window(STROKES)}`);
});

test('the beer in the big can is as much as it was, however it slops about, and it comes to rest', () => {
    const pool = new Pool();
    for (let i = 0; i < 30; i++) pool.update(DT, 2);
    assert.ok(pool.at(1) > 0.8 && pool.at(0) < -0.8, 'tipped to the right it runs to the right');
    pool.kick(0.3, 200);
    for (let i = 0; i < 40; i++) {
        pool.update(DT, i % 20 < 10 ? 2 : -2);
        const sum = pool.rises.reduce((all, rise) => all + rise, 0);
        assert.ok(Math.abs(sum) < 0.01, `${sum}`);
        assert.ok(pool.float > 0 && pool.float < 1);
    }
    for (let i = 0; i < 300; i++) pool.update(DT, 0);
    assert.equal(pool.rises.length, COLUMNS);
    assert.ok(pool.rises.every((rise) => Math.abs(rise) < 0.3), `${pool.rises}`);
});

test('a poor hole drips: the same can takes longer', () => {
    const seconds = (hole) => {
        const drinker = opened({}, hole);
        while (drinker.does === DOES.DRINK) drinker.update(DT, drinker.mouth < 0.9 && (drinker.held || drinker.mouth === 0));
        return drinker.clock;
    };
    assert.ok(seconds(0) > seconds(1) * 1.15, `${seconds(0)} ${seconds(1)}`);
});

test('empty is not flat: the clock runs until the tap', () => {
    const drinker = opened();
    drinker.left = 0.01;
    assert.deepEqual(hold(drinker, true, 1), ['lift', 'empty']);
    assert.equal(drinker.time, null);
    hold(drinker, false, 0.5);
    assert.deepEqual(drinker.update(DT, true), ['crush']);
    assert.ok(drinker.time > 1.4 && drinker.does === DOES.DONE);
});

// --- The innkeeper ----------------------------------------------------------------------------------------

/** A round in which everybody has a perfect hole and the horn has just been heard; `who` looks out for `seconds`. */
function lookedAt(who = 'host', seconds = 1) {
    const round = new Round([{}, {}], 0, () => 0.5);
    round.drinkers = [opened(), opened()];
    round.clock = 0;
    Object.assign(round.patrol, { who, steps: [['closes', 0.3]] });
    round.patrol.enter(who === 'host' ? 'looks' : 'stands', seconds);
    return round;
}
const play = (round, seconds, pressed) => {
    const news = [];
    for (let t = 0; t < seconds; t += DT) news.push(...round.update(DT, typeof pressed === 'function' ? pressed(t) : pressed).news);
    return news;
};

test('a can that he can see is one too many; hands off, and he has seen nothing', () => {
    const honest = lookedAt();
    assert.deepEqual(play(honest, 0.9, [false, false]), []);
    const round = lookedAt();
    assert.deepEqual(play(round, 0.5, [true, false]), ['caught']);
    assert.deepEqual(round.drinkers.map(({ faults }) => faults.caught), [1, 0]);
    assert.deepEqual(round.patrol.scolds, [true, false]);
    assert.ok(round.drinkers[0].scolded > 0 && !round.drinkers[0].visible);
});

test('as long as he scolds the one, the other one can drink', () => {
    const round = lookedAt();
    play(round, 0.3, [true, false]);
    assert.equal(round.patrol.does, 'scolds');
    const before = round.drinkers[1].left;
    assert.deepEqual(play(round, 1, [false, true]), []);
    assert.ok(round.drinkers[1].left < before - 0.1);
    assert.equal(round.drinkers[1].faults.caught, 0);
    const word = wordFor({ phase: 'CAN', round }, 1);
    assert.notEqual(word[0], 'HANDS OFF', 'and the barrel does not say anything else');
});

test('both at once are both scolded, and KLONK can be heard as well', () => {
    const both = lookedAt();
    play(both, 0.4, [true, true]);
    assert.deepEqual(both.patrol.scolds, [true, true]);
    const loud = lookedAt();
    Object.assign(loud.drinkers[0], { does: DOES.EMPTY, left: 0 });
    play(loud, 0.3, [false, false]);
    assert.deepEqual(play(loud, DT, [true, false]), ['caught']);
    assert.equal(loud.drinkers[0].does, DOES.DONE);
    assert.ok(loud.drinkers[0].time > SCOLDED, 'that goes onto the clock');
});

test('the waitress, grandpa and the hare have not seen anything', () => {
    for (const who of ['waitress', 'grandpa', 'hare']) {
        const round = lookedAt(who);
        assert.deepEqual(play(round, 0.9, [true, true]), []);
        assert.deepEqual(round.drinkers.map(({ mistakes }) => mistakes), [0, 0]);
    }
});

/** Everything a patrol does in `seconds`: [what, who, how long it was]. */
function diary(number, seed, seconds = 40) {
    const patrol = new Patrol(number, seeded(seed));
    const pages = [];
    for (let t = 0; t < seconds; t += DT) if (patrol.update(DT)) pages.push({ does: patrol.does, who: patrol.who, seconds: patrol.seconds });
    return pages;
}

test('nobody comes without a warning: a shadow on the canvas first, and then it opens', () => {
    for (let seed = 0; seed < 60; seed++) for (const number of [0, 1, 2]) {
        const pages = diary(number, seed);
        pages.forEach(({ does, who }, i) => {
            if (does !== 'looks') return;
            assert.equal(who, 'host');
            if (pages[i - 1].does === 'turns') return;
            assert.deepEqual(pages.slice(i - 2, i).map((page) => page.does), ['walks', 'opens']);
            assert.ok(pages[i - 2].seconds + pages[i - 1].seconds >= 1.6 + OPENS);
        });
        const gaps = pages.filter(({ does }) => does === 'gap');
        assert.ok(gaps.every(({ seconds }) => seconds >= PLANS[number].gap[0]));
    }
});

test('can by can: first only him, then somebody else as well, and in the end he turns round in the door', () => {
    for (let seed = 0; seed < 60; seed++) {
        const walkers = (number) => diary(number, seed).filter(({ does }) => does === 'walks').map(({ who }) => who);
        assert.ok(walkers(0).every((who) => who === 'host'));
        assert.ok(!diary(0, seed).some(({ does }) => does === 'turns'));
        const second = walkers(1).slice(0, 2);
        assert.ok(second.includes('host') && second.some((who) => who !== 'host'), second.join());
        const last = diary(2, seed);
        const looks = last.findIndex(({ does }) => does === 'looks');
        assert.deepEqual(last.slice(looks, looks + 3).map(({ does }) => does), ['looks', 'turns', 'looks']);
    }
});

test('while he only pretends to go, the canvas stays open a crack', () => {
    const patrol = new Patrol(2, seeded(3));
    while (patrol.does !== 'turns') patrol.update(DT);
    for (let t = 0; patrol.does === 'turns'; t += DT) {
        assert.ok(doorOf(patrol) >= 0.29, `${t}`);
        assert.equal(patrol.watching, false);
        patrol.update(DT);
    }
    while (patrol.does !== 'closes') patrol.update(DT);
    while (patrol.does === 'closes') patrol.update(DT);
    assert.equal(doorOf(patrol), 0);
});

test('when both cans are flat he goes home', () => {
    for (const does of ['walks', 'opens', 'looks', 'turns', 'scolds']) {
        const patrol = new Patrol(2, seeded(1));
        while (patrol.who !== 'host') patrol.update(DT);
        patrol.enter(does, 5);
        if (does === 'scolds') patrol.scolds = [true, false];
        for (let t = 0; t < 1; t += DT) patrol.goHome(DT);
        assert.deepEqual([patrol.who, doorOf(patrol)], [null, 0], does);
    }
});

// --- Who wins ------------------------------------------------------------------------------------------------------

/** Three cans of two heads: s and mistakes of each, and the best can. */
function match(a, b, dice, players = [{}, {}], dt = DT) {
    const sums = [0, 1].map(() => ({ total: 0, best: Infinity, mistakes: 0 }));
    for (let n = 0; n < CANS; n++) {
        const round = new Round(players, n, dice);
        while (!round.over) round.update(dt, [a(round, dt), b(round, dt)]);
        round.times.forEach((time, side) => {
            sums[side].total += time;
            sums[side].best = Math.min(sums[side].best, time);
            sums[side].mistakes += round.drinkers[side].mistakes;
        });
    }
    return sums;
}
function series(make, other, { players, runs = 120, dt } = {}) {
    let [wins, total, records] = [0, 0, 0];
    for (let i = 0; i < runs; i++) {
        const dice = seeded(i * 7 + 1);
        const [me, you] = match(make(dice), other(dice), dice, players, dt);
        wins += me.total < you.total ? 1 : 0;
        total += me.total / runs;
        records += me.best < canStab.record ? 1 : 0;
    }
    return { wins: wins / runs, total, records: records / runs };
}
const level = (skill, side) => (dice) => gullet(skill, dice, side);

test('practice helps: every level beats the one below it', SLOW, () => {
    LEVELS.slice(1).forEach((skill, i) => {
        const { wins } = series(level(skill, 0), level(LEVELS[i], 1));
        assert.ok(wins > 0.7, `${skill}: ${wins}`);
    });
    const { wins } = series(level('regular', 0), level('regular', 1), { runs: 300 });
    assert.ok(wins > 0.42 && wins < 0.58, `left and right are the same: ${wins}`);
});

test('neither hammering nor hanging on nor doing nothing gets anywhere', () => {
    const heads = {
        hammers: () => { let t = 0; return (round, dt) => { t += dt; return round.drinkers[0].does !== DOES.WAIT && (t * 6) % 1 < 0.5; }; },
        hangsOn: () => (round) => { const me = round.drinkers[0]; return me.does !== DOES.WAIT && !me.busy && (me.does === DOES.DRINK || Math.floor(me.age * 8) % 2 === 1); },
        sleeps: () => () => false
    };
    for (const [name, make] of Object.entries(heads)) assert.ok(series(make, level('guest', 1), { runs: 40 }).wins < 0.1, name);
    assert.equal(series(heads.sleeps, heads.sleeps, { runs: 1 }).total, LIMIT * CANS, 'and it is over some time');
});

test('whoever never looks at the canvas loses against somebody who does', () => {
    const blind = (dice) => {
        const drinks = gullet('regular', dice, 0);
        let last = null;
        let seen = null;
        return (round, dt) => {
            if (round !== last) { last = round; seen = Object.create(round, { patrol: { value: { visits: 0, does: 'gap', who: null } } }); }
            return drinks(seen, dt);
        };
    };
    assert.ok(series(blind, level('regular', 1)).wins < 0.3);
});

test('a drink or two help a little; too many ruin it', SLOW, () => {
    const with_ = (promille) => series(level('guest', 0), level('guest', 1), { players: [{ promille }, {}], runs: 200 }).wins;
    const [sober, one, two, many] = [0, 0.4, 0.8, 2].map(with_);
    assert.ok(Math.max(one, two) > sober - 0.03 && Math.max(one, two) < sober + 0.15, `${sober} ${one} ${two}`);
    assert.ok(many < sober - 0.12, `${many}`);
});

test('the world record takes a good evening', () => {
    const [guest, champion] = ['guest', 'champion'].map((skill) => series(level(skill, 0), level(skill, 1)).records);
    assert.ok(guest < 0.05 && champion > 0.1 && champion < 0.7, `${guest} ${champion}`);
});

test('Burgl can be beaten, but not by sleeping', SLOW, () => {
    const hers = (dice) => { const head = new Head(dice); return (round, dt) => head.decide(dt, round, 1); };
    const chances = LEVELS.map((skill) => series(level(skill, 0), hers, { players: [{}, BURGL] }).wins);
    assert.ok(chances[0] > 0.12 && chances[0] < 0.45, `${chances}`);
    assert.ok(chances[1] > 0.45 && chances[1] < 0.8, `${chances}`);
    assert.ok(chances[3] > 0.85, `${chances}`);
});

test('the frame rate makes no difference', () => {
    const at = (fps) => series(level('regular', 0), level('regular', 1), { dt: 1 / fps, runs: 80 }).total;
    assert.ok(Math.abs(at(30) - at(120)) < 1.6);
});

test('points: the faster the more, and something on top for whoever was faster than the other one', () => {
    const totals = [23, 26, 30, 36, 45, 72];
    const scores = totals.map((total) => scoreOf(total, false));
    scores.slice(1).forEach((score, i) => assert.ok(score < scores[i]));
    assert.ok(scores[0] > 8.5 && scores.at(-1) >= 1 && scores.at(-1) < 2.5);
    assert.ok(totals.every((total) => scoreOf(total, true) > scoreOf(total, false) && scoreOf(total, true) <= 10));
});

// --- From the card to the result --------------------------------------------------------------------------------------------

function trailer(looks = ['sepp', 'gretl'], { musicPlayer = null, records = null, seed = 5 } = {}) {
    const runner = new DisciplineRunner({ synth, records, musicPlayer });
    const players = looks.map((look, i) => (look === 'burgl' ? BURGL : { id: `p${i}`, name: `P${i}`, sponsor: null, look, promille: 0 }));
    runner.start(canStab, players);
    const { run } = runner;
    const said = [];
    const say = run.say;
    run.say = (text, seconds) => { said.push(text); say(text, seconds); };
    let was = {};
    const step = (seconds, held = []) => {
        for (let left = Math.max(1, Math.round(seconds / DT)); left > 0; left--) {
            const now = Object.fromEntries(['BUTTON_A', 'BUTTON_B', 'START'].map((key) => [key, held.includes(key)]));
            const before = was;
            runner.update(DT, { isPressed: (key) => now[key], isJustPressed: (key) => now[key] && !before[key] });
            was = now;
        }
    };
    const heads = [new Head(seeded(seed)), new Head(seeded(seed + 1))];
    /** Both drink like Burgl until something is the case. */
    const drink = (test_ = () => false, limit = 200) => {
        for (let t = 0; t < limit && !test_(); t += DT) {
            const playing = run.phase === 'CAN';
            step(DT, playing ? ['BUTTON_A', 'BUTTON_B'].filter((_, side) => heads[side].decide(DT, run.round, side)) : []);
        }
        assert.ok(test_(), `never happened: ${test_}`);
    };
    const climbUp = () => { step(0.6); step(0.1, ['START']); step(0.6); step(0.1, ['START']); };
    return { runner, run, step, drink, climbUp, said, players };
}

test('three cans each, and both results are there', () => {
    const { runner, run, drink, climbUp } = trailer();
    assert.deepEqual([run.pallet, run.started], [6, false]);
    climbUp();
    assert.equal(run.phase, 'TAKE');
    drink(() => runner.phase === 'FINISHED');
    assert.deepEqual(run.done.map((cans) => cans.length), [CANS, CANS]);
    assert.equal(run.pallet, 0);
    const [a, b] = run.outcome();
    assert.notEqual(a.won, b.won);
    const [ta, tb] = run.totals;
    assert.equal(a.won, ta < tb);
    [a, b].forEach(({ value, score, details }, side) => {
        assert.equal(value, Math.min(...run.done[side]));
        assert.ok(score >= 1 && score <= 10 && details.startsWith('3 CANS'));
    });
    assert.deepEqual(runner.results.map(({ promille_added: more }) => more), [0.4, 0.4]);
});

test('whoever has needed less time for all three has won, however the last one went', () => {
    let turned = 0;
    for (let seed = 0; seed < 12; seed++) {
        const { runner, run, drink, climbUp } = trailer(['sepp', 'gretl'], { seed });
        climbUp();
        drink(() => runner.phase === 'FINISHED');
        const sums = run.done.map((cans) => cans.reduce((sum, time) => sum + time, 0));
        assert.deepEqual(run.totals, sums);
        assert.deepEqual(run.outcome().map(({ won }) => won), [sums[0] < sums[1], sums[1] < sums[0]]);
        if ((run.done[0][2] < run.done[1][2]) !== (sums[0] < sums[1])) turned++;
    }
    assert.ok(turned > 0, 'none of them was close enough to tell');
});

test('after the last one: a burp, its echo, and then the battery has had enough', () => {
    const { runner, run, step, drink, climbUp } = trailer();
    climbUp();
    drink(() => run.over);
    assert.equal(run.lamp, 1);
    step(3);
    assert.equal(runner.card, null);
    step(1.2);
    assert.equal(run.lamp, 0);
    assert.equal(doorOf(run.round.patrol), 0, 'nobody has left the tent open');
    step(1);
    assert.equal(runner.card, 'result');
});

test('from outside the band is muffled, and it is loud as long as the tent is open', () => {
    const heard = [];
    const musicPlayer = {
        isPlaying: false, currentTrackId: null, getTrack: (id) => ({ id, gain: 1 }), getCurrentBeat: () => 3,
        playTrack(track, _, options) { this.isPlaying = true; this.currentTrackId = track.id; heard.push(options.muffled); },
        setMuffled(hertz) { heard.push(hertz); }, stop() { this.isPlaying = false; }
    };
    const { runner, run, step, drink, climbUp } = trailer(['sepp', 'gretl'], { musicPlayer });
    step(DT);
    assert.deepEqual([musicPlayer.currentTrackId, heard], ['landmann', [heard[0]]]);
    assert.ok(heard[0] < 1200);
    climbUp();
    drink(() => run.round.patrol.does === 'opens');
    assert.ok(heard.at(-1) > 4000);
    drink(() => run.round.patrol.does === 'gap');
    assert.ok(heard.at(-1) < 1200);
    run.onPause();
    assert.equal(musicPlayer.isPlaying, false);
    step(DT);
    assert.equal(musicPlayer.isPlaying, true, 'and it comes back after the pause');
    runner.leave();
    assert.equal(musicPlayer.isPlaying, false);
});

test('Burgl sets no records, has a habit of her own, and nobody can be her', () => {
    const submitted = [];
    const { runner, run, step, drink } = trailer(['sepp', 'burgl'], { records: { get: () => null, submit: (_, entry) => { submitted.push(entry.player_name); return null; } } });
    step(0.6);
    step(0.1, ['BUTTON_A']);
    assert.equal(runner.phase, 'WARMUP', 'she is always ready');
    drink(() => runner.phase === 'FINISHED');
    assert.deepEqual(submitted, ['P0']);
    assert.ok(run.done[1].every((time) => time < LIMIT), 'and she does drink');
    assert.equal(getLook('burgl'), BURGL_LOOK);
    assert.ok(!LOOKS.includes(BURGL_LOOK));
    const { line, cues, seconds } = ritualOf(BURGL_LOOK);
    assert.ok(line.length <= 20 && cues.every(([at]) => at < seconds));
});

test('grandpa and the cow are only once in the picture when training is over', () => {
    const { run } = trailer();
    assert.equal(run.advised, false);
    run.coached();
    assert.equal(run.advised, true);
});

// --- What there is to see -------------------------------------------------------------------------------------------------

const paint = {
    font: '', textAlign: '', globalAlpha: 1, save() {}, restore() {}, translate(x, y) { assert.ok(Number.isInteger(x) && Number.isInteger(y), `${x} ${y}`); },
    scale() {}, rotate() {}, beginPath() {}, moveTo() {}, lineTo() {}, arc() {}, fill() {}, rect() {}, clip() {}, clearRect() {}, fillText() {}, setTransform() {},
    drawImage(_, x, y) { assert.ok(Number.isInteger(x) && Number.isInteger(y), `a picture at ${x} ${y}`); },
    set fillStyle(value) { assert.equal(typeof value, 'string'); },
    get fillStyle() { return '#000000'; },
    fillRect(...at) { assert.ok(at.every(Number.isInteger), `half a pixel: ${at}`); }
};
globalThis.document ??= { createElement: () => ({ getContext: () => paint }) };

test('every moment can be painted, for every figure on either side, in whole pixels', SLOW, () => {
    const all = [...LOOKS, BURGL_LOOK];
    const evening = new Set();
    all.forEach(({ id }, i) => {
        const { runner, run, step } = trailer([id, all[(i + 5) % all.length].id]);
        const seen = new Set();
        const heads = [new Head(seeded(i)), new Head(seeded(i + 90), { delay: 0.3, off: 0.1, wants: 1.05, unsure: 0.1, dreams: 0.9, fooled: 1 })];
        step(0.6);
        run.render(paint);
        step(DT, ['START']);
        for (let frame = 0; frame < 60 * 120 && runner.phase !== 'FINISHED'; frame++) {
            step(DT, run.phase === 'CAN' ? ['BUTTON_A', 'BUTTON_B'].filter((_, side) => heads[side].decide(DT, run.round, side)) : []);
            if (frame % 9) continue;
            run.round.drinkers.forEach((drinker) => seen.add(drinker.cough ? 'COUGH' : drinker.scolded ? 'SCOLDED' : drinker.visible ? 'UP' : drinker.does));
            seen.add(run.rituals ? 'RITUAL' : run.phase);
            run.render(paint);
        }
        for (const what of ['RITUAL', 'TAKE', 'CAN', 'FLAT', 'STAB', 'WAIT', 'UP', 'DRINK', 'EMPTY', 'DONE']) assert.ok(seen.has(what), `${id}: ${what}`);
        seen.forEach((what) => evening.add(what));
        for (let k = 0; k < 60; k++) { step(0.08); run.render(paint); } // the burp, the echo, the dark
    });
    assert.ok(evening.has('SCOLDED') && evening.has('COUGH'));
});

test('everybody who comes can be painted, as a giant and in the flesh', () => {
    for (const who of ['host', 'waitress', 'grandpa', 'hare']) {
        for (let way = 0; way <= 1; way += 0.05) drawGiant(paint, who, way, way * 2, way > 0.5);
        for (const does of ['opens', 'looks', 'stands', 'turns', 'scolds', 'closes']) for (let age = 0; age < 0.35; age += 0.05) {
            const patrol = Object.assign(new Patrol(2), { who, does, seconds: 0.35, scolds: [age > 0.2, true], age });
            const says = drawVisitor(paint, patrol, age, 1);
            if (says) drawSays(paint, says.text, says.x, says.y, says.angry);
        }
    }
    assert.deepEqual([0, 1].map((side) => excuseOf(side, 0)), ['WHAT CAN?', 'IT IS A VASE.']);
});

test('the can is the gauge: the emptier, the smaller', () => {
    const width = (left) => {
        let [from, to] = [Infinity, 0];
        const ruler = { ...paint, fillRect(x, y, w) { from = Math.min(from, x); to = Math.max(to, x + w); } };
        Object.defineProperty(ruler, 'fillStyle', { set() {}, get: () => '' });
        drawBigCan(ruler, { sponsor: null }, 0, 0, { left, hole: 1 });
        return to - from;
    };
    const widths = [1, 0.75, 0.5, 0.25, 0].map(width);
    widths.slice(1).forEach((w, i) => assert.ok(w < widths[i], `${widths}`));
});

test('an innocent face has no can in its hands', () => {
    const { run, drink, climbUp } = trailer();
    climbUp();
    drink(() => run.round.patrol.does === 'looks' && run.round.drinkers.every(({ does, visible, busy }) => does === DOES.DRINK && !visible && !busy));
    for (const side of [0, 1]) {
        const { can, pose } = poseOf(run, side);
        assert.equal(can.hand, 'behind');
        assert.equal(pose.eyes, 'up');
    }
});

test('what is on the card fits between two pictures, and every word on the barrels below them', () => {
    for (const { text } of canStab.rules) assert.ok(textWidth(text, '7px monospace') <= 118, `${text}: ${textWidth(text, '7px monospace')}`);
    assert.ok(canStab.short.length <= 5);
});
