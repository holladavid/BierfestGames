/**
 * The eight tricks: each does at the funnel and at the judges' desk what it says.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import ChugSiphonRun from '../js/disciplines/chug-siphon/ChugSiphonRun.js';
import { TRICKS } from '../js/disciplines/chug-siphon/tricks.js';
import ScoringScreen from '../js/ui/ScoringScreen.js';
import { MEN, WOMEN } from '../js/shared/athlete/looks.js';
import { PERKS } from '../js/shared/athlete/perks.js';
import { STORIES } from '../js/shared/athlete/stories.js';
import { textWidth } from '../js/render/PixelFont.js';
import { SMALL } from '../js/render/glyphs.js';

const synth = new Proxy({}, { get: (_, key) => (key === 'ctx' ? null : () => {}) });
const DT = 1 / 60;
const tap = (button = null) => ({ isJustPressed: (action) => action === button });

function begin(look) {
    const run = new ChugSiphonRun({ player: { look, promille: 0 }, synth, say: () => {}, isMobile: () => false });
    run.begin();
    return run;
}

/** Taps the right button as soon as the bar is green, for up to `seconds`. */
function drink(run, until = () => false, seconds = 30) {
    for (let t = 0; t < seconds && !until(run); t += DT) {
        const green = run.swallowTimer <= 0 || run.getSwallowProgress() >= run.holdRatio;
        const press = run.napTimer <= 0 && run.chokeTimer <= 0 && green ? run.expectedButton : null;
        if (run.play(DT, tap(press))) return true;
        run.animate(DT);
    }
    return false;
}

/** One tap with the wrong hand. */
const slip = (run) => run.play(DT, tap(run.expectedButton === 'BUTTON_A' ? 'BUTTON_B' : 'BUTTON_A'));

test('men and women share the eight tricks, one column each', () => {
    const column = MEN.map((look) => look.perk);
    assert.deepEqual(column, Object.keys(PERKS));
    assert.deepEqual(WOMEN.map((look) => look.perk), column);
    for (const id of Object.keys(TRICKS)) assert.ok(PERKS[id], `${id} is not a perk`);
});

test('every figure has a story that fits the box in the lobby', () => {
    for (const { id } of [...MEN, ...WOMEN]) {
        const { job, tale, goal } = STORIES[id];
        assert.equal(tale.length, 3, id);
        for (const line of tale) assert.ok(textWidth(line, 7) <= 208, `${id}: "${line}" is too wide`);
        assert.ok(textWidth(`HERE FOR: ${goal}`, 7) <= 208, `${id}: "${goal}" is too wide`);
        assert.ok(textWidth(job, 6) <= 84, `${id}: "${job}" is too wide`);
        for (const char of [job, ...tale, goal].join('')) assert.ok(char in SMALL, `${id}: no glyph for "${char}"`);
    }
    for (const perk of Object.values(PERKS)) {
        for (const line of [perk.pro, perk.con].filter(Boolean)) {
            assert.ok(textWidth(`+ ${line}`, 7) <= 208, `"${line}" is too wide`);
        }
    }
});

test('rocket fart: two of them push the beer down', () => {
    const run = begin('hias');
    assert.ok(drink(run));
    assert.deepEqual(run.outcome().tricks, { fart: 2 });

    const plain = begin(undefined);
    drink(plain);
    assert.ok(run.elapsed < plain.elapsed - 0.15, `${run.elapsed} against ${plain.elapsed}`);
});

test('sleep drinker: the beer runs on by itself', () => {
    const run = begin('toni');
    drink(run, (r) => r.napTimer > 0);
    const before = run.liquid;
    for (let t = 0; t < 2; t += DT) run.play(DT, tap());
    assert.equal(run.napTimer, 0);
    assert.ok(before - run.liquid > 18, `only ${before - run.liquid} % while asleep`);
    assert.equal(run.chokeCount, 0);
});

test('sleep drinker: waking them ends in coughing, but not at the very first moment', () => {
    const run = begin('wastl');
    drink(run, (r) => r.napTimer > 0);
    run.play(DT, tap('BUTTON_A')); // a tap that was already on its way
    assert.equal(run.chokeCount, 0);
    for (let t = 0; t < 0.5; t += DT) run.play(DT, tap());
    run.play(DT, tap('BUTTON_A'));
    assert.equal(run.chokeCount, 1);
    assert.equal(run.napTimer, 0);
});

test('lucky devil: the first mistake does not count, the second does', () => {
    const run = begin('liesl');
    assert.ok(run.maxLiquid > 103 && run.maxLiquid < 110, 'the angel wants a bigger share');
    slip(run);
    assert.deepEqual([run.chokeCount, run.chokeTimer], [0, 0]);
    slip(run);
    assert.equal(run.chokeCount, 1);
});

test('turbo gullet: a shorter red part, the same green one, a longer cough', () => {
    const [turbo, plain] = [begin('xaver'), begin(undefined)];
    [turbo, plain].forEach((run) => run.play(DT, tap('BUTTON_A')));
    const red = (run) => run.swallowDuration * run.holdRatio;
    const green = (run) => run.swallowDuration * (1 - run.holdRatio);
    assert.ok(Math.abs(red(turbo) - red(plain) * TRICKS.turbo.hold) < 0.001 && TRICKS.turbo.hold < 1);
    assert.ok(Math.abs(green(turbo) - green(plain)) < 0.001);
    slip(turbo);
    slip(plain);
    assert.ok(turbo.chokeTimer > plain.chokeTimer);
});

test('iron liver: coughs are over sooner', () => {
    const run = begin('alois');
    slip(run);
    const plain = begin(undefined);
    slip(plain);
    assert.ok(run.chokeTimer < plain.chokeTimer * 0.6);
});

test('yodeller: bigger gulps after the yodel', () => {
    const run = begin('mitzi');
    drink(run, (r) => r.played.yodel);
    assert.ok(run.getDrunkProgress() >= 0.5);
    const plain = begin(undefined);
    assert.ok(drink(run) && drink(plain));
    assert.ok(run.elapsed < plain.elapsed);
});

test('every trick gets its moment in the funnel', () => {
    const moments = {
        sepp: ['toast'], xaver: ['slurp', 'siren'], flori: ['sigh'], hias: ['fart'],
        korbi: ['yodel'], girgl: ['angel'], alois: ['clang']
    };
    for (const [look, expected] of Object.entries(moments)) {
        const run = begin(look);
        const seen = new Set();
        const watch = () => { if (run.effect) seen.add(run.effect); return false; };
        drink(run, (r) => watch() || r.getDrunkProgress() >= 0.75);
        slip(run);
        watch();
        assert.deepEqual([...seen], expected, look);
    }
    const sleeper = begin('wastl'); // the eighth: a nap is its own picture
    drink(sleeper, (r) => r.napTimer > 0);
    assert.ok(sleeper.napTimer > 0);
});

test('showing off changes nothing: toast, sigh and clang stay out of the outcome', () => {
    for (const look of ['sepp', 'flori', 'alois']) {
        const run = begin(look);
        drink(run);
        assert.deepEqual(run.outcome().tricks, {}, look);
    }
});

test('the judges are swayed as the figures promise', () => {
    const judge = (perk, extra = {}) => {
        const result = { calculated_score: 8.0, mistakes: 1, player_bac: 0, perk, ...extra };
        const { judges } = ScoringScreen.evaluate(result);
        return Object.fromEntries(judges.map((j) => [j.id, j]));
    };
    const plain = judge(null);
    assert.equal(judge('regular').dieter.score, plain.dieter.score + 1);
    assert.equal(judge('regular').dieter.bonus, 1);
    assert.equal(judge('charmer').svetlana.score, plain.clara.score);
    assert.equal(judge('fart').clara.score, plain.clara.score, 'no smell without a fart');
    assert.equal(judge('fart', { tricks: { fart: 1 } }).clara.bonus, -0.6);
    assert.equal(judge('fart', { tricks: { fart: 1 } }).clara.said, 'WHAT IS THAT SMELL?!');
    assert.equal(judge('yodel', { tricks: { yodel: 1 } }).svetlana.bonus, -0.5);
    assert.equal(judge('lucky').clara.said, null, 'the angel was not needed');
});

test('the judges\' desk shows a trick only where it acts', () => {
    const shown = (perk, tricks = {}) => ScoringScreen.evaluate({ calculated_score: 8.0, perk, tricks })
        .judges.filter((judge) => judge.trick).map((judge) => judge.id);
    assert.deepEqual(shown('regular'), ['dieter']);
    assert.deepEqual(shown('charmer'), ['svetlana']);
    assert.deepEqual(shown('fart'), []);
    assert.deepEqual(shown('fart', { fart: 1 }), ['clara']);
    assert.deepEqual(shown('yodel', { yodel: 1 }), ['svetlana']);
    assert.deepEqual(shown('liver'), []);
});
