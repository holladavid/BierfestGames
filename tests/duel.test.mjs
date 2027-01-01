/**
 * Two at a time: who meets whom, how a duel gets from the rules card to the jury and into the
 * tables, and the rules of Finger Pull, the first event of that kind.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import DisciplineRunner from '../js/disciplines/DisciplineRunner.js';
import Tournament from '../js/core/Tournament.js';
import Bout, { LIMIT, OPEN, chanceOf } from '../js/disciplines/finger-pull/Bout.js';
import fingerPull from '../js/disciplines/finger-pull/index.js';
import SmithsHead, { SMITH } from '../js/disciplines/finger-pull/smith.js';
import { levelAt } from '../js/disciplines/finger-pull/crew.js';
import { BACK, momentOf } from '../js/disciplines/finger-pull/finale.js';
import { breathOf, chancesOf } from '../js/disciplines/finger-pull/hud.js';
import { drawSeated, seated } from '../js/disciplines/finger-pull/pullers.js';
import { drawScene } from '../js/disciplines/finger-pull/scene.js';
import { SEAT, STRAP } from '../js/disciplines/finger-pull/stage.js';
import { LASTS, isPoker, showOf } from '../js/disciplines/finger-pull/trickPoses.js';
import { APART, LINES, TRICKS } from '../js/disciplines/finger-pull/tricks.js';
import { HOOK_CUES, HOOKS, drawHookUp } from '../js/shared/athlete/closeUp.js';
import { LOOKS, SMITH_LOOK, getLook } from '../js/shared/athlete/looks.js';
import { RITUALS, ritualOf } from '../js/shared/athlete/rituals/index.js';
import { leanAt } from '../js/render/leaning.js';
import { textWidth } from '../js/render/PixelFont.js';
import ScoringScreen from '../js/ui/ScoringScreen.js';
import { SLOW } from './slow.mjs';

const DT = 1 / 60;
const synth = new Proxy({}, { get: (_, key) => (key === 'ctx' ? null : () => {}) });
/** The same dice every time. */
const dice = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// --- Who meets whom ----------------------------------------------------------------------

const party = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}` }));
const single = { id: 'single' };
const names = (tournament) => tournament.turns.map((turn) => turn.map(({ name }) => name));

/** A tournament after one ordinary event in which P0 was best, P1 second and so on. */
function afterOne(n) {
    const t = new Tournament();
    t.begin(party(n), [single, fingerPull]);
    for (let i = 0; i < n; i++) {
        t.recordRun({ player_id: `p${i}`, player_name: `P${i}`, raw_value: 1, calculated_score: 9 - i, promille_added: 0.4 });
        t.confirmScore(9 - i, []);
    }
    t.nextEvent();
    return t;
}
const outcomeOf = (player, score = 5) => ({ player_id: player.id, player_name: player.name, raw_value: 80, calculated_score: score, promille_added: -0.1 });

test('the frame rate makes no difference', () => {
    const times = [30, 60, 144].map((fps) => {
        const bout = new Bout([{}, {}]);
        while (bout.winner === null) bout.update(1 / fps, [bout.time % 2.2 < 1.6, (bout.time + 0.9) % 2.6 < 1.5]);
        assert.equal(bout.winner, 1);
        return bout.time;
    });
    assert.ok(Math.max(...times) - Math.min(...times) < 0.15, `${times}`);
});

test('neighbours in the table meet, the best two last; whoever is left over gets the Smith', () => {
    assert.deepEqual(names(afterOne(4)), [['P2', 'P3'], ['P0', 'P1']]);
    assert.deepEqual(names(afterOne(5)), [['P4', SMITH.name], ['P2', 'P3'], ['P0', 'P1']]);
    assert.deepEqual(names(afterOne(1)), [['P0', SMITH.name]]);
    assert.equal(afterOne(8).turns.length, 4);
    const first = new Tournament(); // nobody has any points yet
    first.begin(party(3), [fingerPull]);
    assert.deepEqual(names(first), [['P2', SMITH.name], ['P0', 'P1']]);
    assert.deepEqual(names(afterOne(2)).flat().sort(), ['P0', 'P1']);
});

test('everybody ends up in the table once, the Smith does not', () => {
    for (let n = 1; n <= 8; n++) {
        const t = afterOne(n);
        while (!t.isEventOver) {
            const results = t.recordRun(t.activePlayers.map((player) => outcomeOf(player)));
            assert.ok(results.every(({ player_bac: bac }) => bac === 0.4 || bac === 0));
            t.confirmScores(results.map((_, i) => ({ score: 8 - i, judges: [], tent: i ? -0.1 : 0.1 })));
        }
        assert.equal(t.results.length, n);
        assert.deepEqual(t.results.map(({ player_name: name }) => name).sort(), party(n).map(({ name }) => name));
        assert.ok(t.players.every(({ promille }) => promille === 0.3), 'pulling is work');
        assert.equal(t.standings().length, n);
        assert.ok(t.standings().every(({ scores }) => scores.length === 2));
    }
    assert.equal(SMITH.promille, 0);
});

test('a duel is skipped as a whole', () => {
    const t = afterOne(4);
    assert.equal(t.turnName, 'P2 & P3');
    t.skipPlayer();
    assert.equal(t.turnName, 'P0 & P1');
    assert.ok(t.isLastTurn);
    t.skipPlayer();
    assert.ok(t.isEventOver);
    assert.equal(t.results.length, 0);
});

test('both go behind the tent before they meet, one after the other', () => {
    const t = afterOne(3);
    assert.deepEqual([t.hasBreak, t.drinker.name], [true, 'P2']);
    t.leaveBreak(t.drinker);
    assert.equal(t.hasBreak, false, 'the Smith has brought nothing');
    t.skipPlayer();
    assert.equal(t.drinker.name, 'P0');
    t.drink(t.drinker);
    assert.equal(t.players[0].drinks, 2);
    t.leaveBreak(t.drinker);
    assert.deepEqual([t.hasBreak, t.drinker.name], [true, 'P1'], 'one drink does not end the other one\'s break');
    t.leaveBreak(t.drinker);
    assert.equal(t.hasBreak, false);

    const dry = afterOne(2);
    dry.players[0].drinks = 0;
    assert.equal(dry.drinker.name, 'P1', 'whoever has nothing left does not wait there');
});

// --- From the card to the result ------------------------------------------------------------

function table(looks = ['sepp', 'gretl'], { records = null, promille = [0, 0], musicPlayer = null } = {}) {
    const said = [];
    const runner = new DisciplineRunner({ synth, records, musicPlayer });
    const players = looks.map((look, i) => (look === 'smith' ? SMITH : { id: `p${i}`, name: `P${i}`, sponsor: null, look, promille: promille[i] }));
    runner.start(fingerPull, players);
    const { run } = runner;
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
    const until = (test, held = [], limit = 60) => {
        for (let t = 0; t < limit; t += DT) {
            if (test()) return;
            step(DT, held);
        }
        assert.fail(`never happened: ${test}`);
    };
    const sitDown = () => {
        step(0.6);
        step(0.1, ['START']);
        until(() => run.phase === 'READY');
    };
    return { runner, run, step, until, sitDown, said };
}

test('it starts when both have said so', () => {
    const { runner, step } = table();
    step(0.6);
    assert.deepEqual(runner.controls().mode, 'two');
    step(0.1, ['BUTTON_A']);
    step(0.3);
    step(0.1, ['BUTTON_A']);
    assert.deepEqual([runner.phase, runner.ready], ['INTRO', [true, false]], 'nobody can be ready for the other one');
    step(0.1, ['BUTTON_B']);
    assert.equal(runner.phase, 'WARMUP');

    for (const button of ['BUTTON_A', 'BUTTON_B', 'START']) {
        const alone = table(['sepp', 'smith']);
        alone.step(0.6);
        assert.equal(alone.runner.controls().mode, 'start', 'the whole picture is one button');
        alone.step(0.1, [button]);
        assert.equal(alone.runner.phase, 'WARMUP', `the Smith has been ready for years, and whoever is alone may press ${button}`);
    }
});

test('both do what they always do, at the same time; then they sit down, and only then can a finger hook in', () => {
    const { runner, run, step, until } = table(['sepp', 'gretl']);
    step(0.6);
    step(0.1, ['START']);
    assert.deepEqual(run.rituals.map(({ ritual }) => ritual.line), [RITUALS.sepp.line, RITUALS.gretl.line]);
    assert.ok(run.rituals.every(({ acting }) => acting) && !run.hooked);
    assert.equal(runner.controls().labels.start, 'SKIP');
    const longest = Math.max(...['sepp', 'gretl'].map((id) => RITUALS[id].highlight[1] - RITUALS[id].highlight[0]));
    step(longest + 0.1);
    assert.deepEqual([runner.phase, run.phase, run.rituals], ['PLAYING', 'HOOK', null]);
    let seen = 0;
    while (run.phase === 'HOOK') {
        if (run.closeUpAge !== null) seen += DT;
        step(DT);
    }
    assert.ok(run.hooked && seen > HOOKS.seconds, `${seen} s of the close-up`);
    until(() => run.phase === 'PULL');
    run.bout.pull = 1;
    step(DT);
    until(() => run.phase === 'HOOK');
    assert.equal(run.round, 2);
    let again = false;
    while (run.phase === 'HOOK') {
        again ||= run.closeUpAge !== null;
        step(DT);
    }
    assert.equal(again, false, 'once is enough');

    const hasty = table();
    hasty.step(0.6);
    hasty.step(0.1, ['START']);
    hasty.step(0.5);
    hasty.step(0.1, ['BUTTON_B']);
    assert.equal(hasty.runner.phase, 'PLAYING', 'either of them can skip it');
});

test('the march starts with the call, runs towards the edge and stops with the round', () => {
    const heard = [];
    const musicPlayer = {
        isPlaying: false, currentTrackId: null, getTrack: (id) => ({ id }), getCurrentBeat: () => 0, getNotes: () => null,
        playTrack(track, _, options) { this.isPlaying = true; this.currentTrackId = track.id; heard.push(options.startAtBeat); },
        stop() { this.isPlaying = false; }, setPace(pace) { this.pace = pace; }
    };
    const { run, step, until, sitDown } = table(['sepp', 'gretl'], { musicPlayer });
    sitDown();
    assert.equal(musicPlayer.isPlaying, false, 'the tent holds its breath');
    until(() => run.phase === 'PULL');
    assert.deepEqual([musicPlayer.currentTrackId, heard.length], ['holzhackerbuam', 1]);
    step(0.2);
    const calm = musicPlayer.pace;
    run.bout.pull = 0.9;
    step(0.6);
    assert.ok(calm < 1.05 && musicPlayer.pace > 1.2, `${calm} -> ${musicPlayer.pace}`);
    run.onPause();
    assert.equal(musicPlayer.isPlaying, false);
    step(DT);
    assert.equal(heard.length, 2, 'it comes back after a pause');
    run.bout.pull = 1;
    step(DT);
    assert.deepEqual([run.phase, musicPlayer.isPlaying], ['WON', false]);
    until(() => run.phase === 'PULL');
    assert.notEqual(heard.at(-1), heard[0], 'the next round has another part of it');
});

test('A pulls, B sleeps: two rounds, and both results are there', () => {
    const submitted = [];
    const records = { get: () => ({ value: 110 }), submit: (_, entry) => { submitted.push(entry); return null; } };
    const { runner, run, step, until, sitDown } = table(['sepp', 'gretl'], { records });
    sitDown();
    let held = true;
    for (let t = 0; t < 90 && runner.phase === 'PLAYING'; t += DT) {
        const puller = run.bout.pullers[0];
        if (puller.breath < 0.2) held = false;
        else if (puller.breath > 0.9) held = true;
        step(DT, run.phase === 'PULL' && held ? ['BUTTON_A'] : []);
    }
    assert.deepEqual(run.wins, [2, 0]);
    const [winner, loser] = runner.results;
    assert.deepEqual([winner.player_name, loser.player_name], ['P0', 'P1']);
    assert.ok(winner.calculated_score > loser.calculated_score + 3, `${winner.calculated_score} : ${loser.calculated_score}`);
    assert.deepEqual([winner.promille_added, winner.mistakes, loser.mistakes], [0, 0, 0]);
    assert.ok(winner.raw_value > 40 && loser.raw_value === 0);
    assert.deepEqual(submitted.map(({ player_name: name, value }) => [name, value]), [['P0', winner.raw_value]], 'one entry, for the better one');
    until(() => runner.card === 'result');
    step(1.5);
    assert.ok(!runner.done);
    step(0.1, ['BUTTON_B']);
    assert.ok(runner.done, 'the one on the right can tap it away, too');
});

test('the judges are told whose trick has happened, and the Smith has none', () => {
    const { runner, run, step, sitDown, until, said } = table(['korbi', 'gretl']);
    assert.deepEqual(run.tricks, ['yodel', 'fart']);
    sitDown();
    until(() => run.phase === 'PULL');
    until(() => run.played[0].yodel, ['BUTTON_A', 'BUTTON_B']);
    assert.equal(said.at(-1), LINES.korbi);
    assert.deepEqual([run.shows[0].id, run.tricks], ['yodel', [null, 'fart']]);
    step(0.1, ['BUTTON_A']);
    run.bout.pull = 1;
    step(DT, ['BUTTON_A']);
    assert.deepEqual(run.shows, [null, null], 'what comes now needs the room');
    until(() => run.phase === 'PULL');
    assert.deepEqual(run.bout.tricks, [null, 'fart'], 'once in a duel');
    run.bout.pull = 1;
    step(DT);
    until(() => runner.phase === 'FINISHED');
    assert.deepEqual(runner.results.map(({ perk, tricks }) => [perk, tricks]), [['yodel', { yodel: 1 }], ['fart', {}]]);
    assert.deepEqual(table(['sepp', 'smith']).run.perks, ['regular', null]);
});

/** A round in which `tricks` are still to come; `held(t, bout)` says who pulls. */
function round(tricks, held, seconds, look = () => {}) {
    const bout = new Bout(tricks.map((trick) => ({ trick, steel: trick === 'liver' })));
    const played = [];
    while (bout.time < seconds && bout.winner === null) {
        const done = bout.update(DT, held(bout.time, bout));
        played.push(...bout.takeTricks().map(({ side, trick }) => `${side} ${trick}`));
        look(bout, done, played);
    }
    return { bout, played };
}
const both = () => [true, true];

test('a jerk: whoever starts to pull while the other one breathes, once for every breath, and the sooner the harder', () => {
    const jerks = (held, seconds = 2.4) => {
        const list = [];
        const chances = [];
        round([null, null], held, seconds, (bout, done) => {
            if (done[0]?.act === 'jerk' && bout.time > 0.5) list.push(done[0]); // the first one is about who has the better ears
            chances.push([bout.time, chanceOf(bout.pullers[0], bout.pullers[1])?.how ?? null]);
        });
        return { list, toldAt: (t) => chances.find(([time]) => time >= t)[1] };
    };
    const breathes = (t) => t < 1; // the other one lets go after a second
    const answer = (after) => jerks((t) => [t < 0.8 || t > 1 + after, breathes(t)]);
    const [soon, later, late] = [0.1, 0.6, OPEN + 0.15].map(answer);
    assert.deepEqual([soon, later, late].map(({ list }) => list.map(({ home }) => home)), [[true], [true], [false]]);
    assert.ok(soon.list[0].kilos > later.list[0].kilos + 10, `${soon.list[0].kilos} and ${later.list[0].kilos}`);
    assert.deepEqual([late.toldAt(0.9), late.toldAt(1.1), late.toldAt(1.02 + OPEN)], [null, 'now', null], 'the barrel is gold as long as it works');
    assert.equal(jerks((t) => [true, breathes(t)]).toldAt(1.1), 'again', 'whoever is pulling has to let go first');
    const again = jerks((t) => [t < 1.1 || t > 1.2, breathes(t)]);
    assert.deepEqual(again.list.map(({ home }) => home), [true], 'and then it is as good as any other');
    assert.equal(jerks((t) => [t < 1 || Math.floor(t * 12) % 2 === 0, breathes(t)]).list.length, 1, 'hammering is no technique');
});

test('a schnapps is as good as a breath, and three hiccups later it is paid for', () => {
    let breath = null;
    const hiccups = [];
    const { played } = round(['turbo', null], (t) => [t < 2.1 || t > 2.2, t < 2 || t > 2.8], 6, (bout, done, seen) => {
        if (seen.length && breath === null) breath = bout.pullers[0].breath;
        if (done[0]?.act === 'hiccup') hiccups.push(bout.pullers[0].force);
    });
    assert.deepEqual(played, ['0 turbo']);
    assert.equal(breath, 1);
    assert.equal(hiccups.length, TRICKS.turbo.hiccups);
    assert.ok(hiccups.every((force) => force < 0.5), `${hiccups}`);
});

test('the first big jerk against a charmer melts, the second does not', () => {
    const jerks = [];
    const { played } = round(['charmer', null], (t) => [t % 1.6 < 1, t % 1.6 > 1.1], 4, (_, done) => { if (['jerk', 'melt'].includes(done[1]?.act)) jerks.push(done[1].act); });
    assert.deepEqual(played, ['0 charmer']);
    assert.deepEqual(jerks.slice(0, 2), ['melt', 'jerk']);
});

test('there is no air in the cloud', () => {
    let from = null;
    let least = null;
    round(['fart', null], (t) => [true, t < 2.3], 3.2, (bout, _, played) => {
        if (played.length && from === null) from = { at: bout.time, breath: bout.pullers[1].breath, pull: bout.pull };
        if (from && bout.time - from.at < TRICKS.fart.cloud - DT) least = bout.pullers[1].breath;
    });
    assert.ok(from.pull > TRICKS.fart.push * 0.9, 'recoil');
    assert.equal(least, from.breath);
});

test('a sleeping finger holds, until a cowbell rings', () => {
    let slept = 0;
    let jump = 0;
    let last = 0;
    const { bout } = round(['sleeper', null], both, 6, (now, done) => {
        if (now.pullers[0].asleep > 0) slept += DT;
        if (done[0]?.act === 'wake') jump = last - now.pull;
        last = now.pull;
    });
    assert.ok(Math.abs(slept - TRICKS.sleeper.nap) < 0.05, `${slept} s`);
    assert.ok(jump > TRICKS.sleeper.costs * 0.8, `${jump}`);
    assert.equal(bout.tricks[0], null);
});

test('a yodel in the ear, and both hands are off the strap', () => {
    let off = 0;
    const { played } = round([null, 'yodel'], both, 2.8, (bout, _, seen) => { if (seen.length && !bout.pullers[0].holding) off += DT; });
    assert.deepEqual(played, ['1 yodel']);
    assert.ok(Math.abs(off - TRICKS.yodel.startles) < 0.05, `${off} s`);
});

test('an angel holds on at the edge, but only once', () => {
    const { bout, played } = round([null, 'lucky'], (t) => [t % 1.5 < 1.1, false], 20);
    assert.deepEqual(played, ['1 lucky']);
    assert.equal(bout.winner, 0);
    const alone = round([null, null], (t) => [t % 1.5 < 1.1, false], 20);
    assert.ok(bout.time > alone.bout.time + 0.2, `${bout.time} s, without it ${alone.bout.time} s`);
});

test('one after the other: nobody has to follow two tricks at once', () => {
    const at = [];
    round(['regular', 'yodel'], (t) => [t < 2 || t > 2.5, t < 2 || t > 2.5], 4.5, (bout, _, played) => { if (played.length > at.length) at.push(bout.time); });
    assert.equal(at.length, 2);
    assert.ok(at[1] - at[0] >= APART - DT, `${at}`);
});

test('whoever has an iron liver keeps the breath to himself, all evening', () => {
    const { run, sitDown, until } = table(['alois', 'sepp']);
    sitDown();
    until(() => run.phase === 'PULL');
    const [steel, plain] = run.bout.pullers;
    assert.ok(steel.gasps < plain.gasps);
    assert.ok(isPoker(run, 0) && !isPoker(run, 1));
    steel.breath = plain.breath = 0.1;
    steel.holding = plain.holding = true;
    assert.deepEqual([seated(run, 0).pose.red, seated(run, 0).pose.sweat, seated(run, 1).pose.sweat], [0, false, true]);
    assert.deepEqual(breathOf(run), [[0, '? ? ?'], [0.9, 'LET GO!']], 'nor do the barrels say anything');
    assert.deepEqual(chancesOf(run), [null, null]);
    plain.gasp = 0.5;
    plain.holding = steel.holding = false;
    plain.breath = steel.breath = 0.5;
    plain.since = steel.since = 0.1;
    assert.deepEqual([chancesOf(run)[0]?.how, chancesOf(run)[1]], ['now', null], 'the other one is an open book');
    [plain.gasp, steel.gasp] = [0, 0.5];
    assert.deepEqual(chancesOf(run), [null, null], 'and nobody is told when he puffs');
});

test('every trick can be seen from the first to the last picture, on either side', () => {
    const paint = {
        font: '', textAlign: '', save() {}, restore() {}, translate(x, y) { assert.ok(Number.isInteger(x) && Number.isInteger(y)); },
        scale() {}, beginPath() {}, moveTo() {}, lineTo() {}, arc() {}, fill() {}, rect() {}, clip() {}, clearRect() {}, rotate() {}, fillText() {},
        drawImage(_, ...at) { assert.ok(at.every(Number.isInteger), `${at}`); },
        set fillStyle(value) { assert.equal(typeof value, 'string'); },
        fillRect(...at) { assert.ok(at.every(Number.isInteger), `${at}`); boxes++; }
    };
    let boxes = 0;
    globalThis.document ??= { createElement: () => ({ getContext: () => paint }) };
    for (const { id, perk } of LOOKS) {
        assert.ok(LINES[id], id);
        for (const side of [0, 1]) {
            const { run, sitDown, until } = table(side ? ['host', id] : [id, 'host']);
            sitDown();
            until(() => run.phase === 'PULL');
            const picture = () => { boxes = 0; drawScene(paint, run); return boxes; };
            run.time = run.acts[0] = 0;
            run.acts = [null, null];
            const without = picture();
            run.showTrick(side, perk);
            let more = 0;
            for (let age = 0; age < LASTS[perk] + 0.2; age += 1 / 12) {
                run.time = run.shows[side].at + age;
                more = Math.max(more, picture() - without);
            }
            assert.ok(more > 20, `${id}: ${more}`);
            assert.equal(showOf(run, side), null);
        }
    }
});

test('the Smith sets no records', () => {
    const submitted = [];
    const { runner, sitDown, until } = table(['sepp', 'smith'], { records: { get: () => null, submit: (_, entry) => { submitted.push(entry.player_name); return null; } } });
    sitDown();
    until(() => runner.phase === 'FINISHED', [], 90);
    assert.equal(runner.results[1].player_name, SMITH.name);
    assert.ok(runner.results[1].raw_value > runner.results[0].raw_value);
    assert.deepEqual(submitted, ['P0']);
});

test('too soon: a warning first, then it costs the round; both at once only get told off', () => {
    const { run, step, until, sitDown, said } = table();
    sitDown();
    step(DT, ['BUTTON_B']);
    assert.deepEqual([run.phase, run.faults, run.wins], ['FAULT', [0, 1], [0, 0]]);
    assert.match(said.at(-1), /TOO SOON, P1/);
    until(() => run.phase === 'READY');
    step(DT, ['BUTTON_A', 'BUTTON_B']);
    assert.deepEqual([run.phase, run.faults, run.wins], ['FAULT', [1, 2], [0, 0]]);
    until(() => run.phase === 'READY');
    step(DT, ['BUTTON_A']);
    assert.deepEqual([run.phase, run.faults, run.wins, run.last], ['WON', [2, 2], [0, 1], { winner: 1, why: 'fault' }]);
});

test('a button that is still down from before is neither a false start nor a pull', () => {
    const { run, step, until, sitDown } = table();
    sitDown();
    step(DT, ['BUTTON_A']);
    assert.equal(run.phase, 'FAULT');
    until(() => run.phase === 'PULL', ['BUTTON_A']); // never lets go
    assert.deepEqual(run.faults, [1, 0]);
    step(0.3, ['BUTTON_A']);
    assert.equal(run.bout.pullers[0].holding, false);
    step(DT);
    step(0.1, ['BUTTON_A']);
    assert.equal(run.bout.pullers[0].holding, true);
});

test('every phase can be painted, for every figure on either side, in whole pixels', SLOW, () => {
    const paint = {
        font: '', textAlign: '', globalAlpha: 1, save() {}, restore() {}, translate(x, y) { assert.ok(Number.isInteger(x) && Number.isInteger(y)); },
        scale() {}, rotate() {}, beginPath() {}, moveTo() {}, lineTo() {}, arc() {}, fill() {}, rect() {}, clip() {}, clearRect() {}, drawImage() {}, fillText() {},
        set fillStyle(value) { assert.equal(typeof value, 'string'); },
        fillRect(...at) { assert.ok(at.every(Number.isFinite), `${at}`); }
    };
    globalThis.document ??= { createElement: () => ({ getContext: () => paint }) };
    const all = [...LOOKS, SMITH_LOOK];
    all.forEach(({ id }, i) => {
        const { runner, run, step } = table([id, all[(i + 5) % all.length].id]);
        run.tent = { drawBack() {}, drawFront() {}, update() {}, react() {}, pulse() {}, hum: { stop() {}, setHeat() {} } };
        const seen = new Set();
        step(0.6);
        step(DT, ['START']);
        for (let frame = 0; frame < 60 * 60 && ['WARMUP', 'PLAYING'].includes(runner.phase); frame++) {
            const early = run.phase === 'READY' && !run.faults.some(Boolean); // the Smith is never early
            const a = early || (run.phase === 'PULL' && frame % 130 < 90);
            const b = early || (run.phase === 'PULL' && frame % 97 < 60);
            step(DT, [a && 'BUTTON_A', b && 'BUTTON_B'].filter(Boolean));
            if (frame % 6) continue;
            seen.add(run.rituals ? 'RITUAL' : run.phase);
            run.render(paint);
        }
        assert.deepEqual([...seen].sort(), ['FAULT', 'HOOK', 'PULL', 'READY', 'RITUAL', 'WON'], id);
        for (let k = 0; k < 40; k++) { run.age += 0.08; run.time += 0.08; run.render(paint); } // the last flight, to the end
    });
});

test('everybody sits, and every fist is at the height of the strap', () => {
    const quiet = new Proxy({ font: '', textAlign: '' }, { get: (target, key) => target[key] ?? (() => {}), set: (target, key, value) => { target[key] = value; return true; } });
    for (const look of [...LOOKS, SMITH_LOOK]) {
        for (const mirrored of [false, true]) {
            const at = drawSeated(quiet, look, { x: 100, lean: 0, pose: { seat: SEAT, arms: 'stretch', time: 0, mirrored } });
            assert.ok(Math.abs(at.fist.y - STRAP) <= 1, `${look.id}: ${at.fist.y}`);
            assert.ok(mirrored ? at.fist.x < 75 : at.fist.x > 125, `${look.id}: ${at.fist.x}`);
        }
    }
});

test('who leans keeps the feet on the ground', () => {
    const bow = { lean: -14, from: 16, height: 92 };
    assert.deepEqual([0, 16, 54, 92].map((up) => leanAt(up, bow)), [0, 0, -7, -14]);
    let last = 0;
    for (let up = 0; up < 100; up++) {
        const now = leanAt(up, bow);
        assert.ok(Math.abs(now - last) <= 1, 'a gap in the picture');
        last = now;
    }
});

test('the Mass of the innkeeper is the clock: five gulps, and it is empty when the time is up', () => {
    assert.equal(levelAt(0), 1);
    assert.ok(levelAt(LIMIT - 0.5) > 0);
    assert.equal(levelAt(LIMIT), 0);
    const levels = new Set(Array.from({ length: LIMIT * 60 }, (_, i) => levelAt(i / 60)));
    assert.equal(levels.size, 6);
});

test('whoever flew over the table is back on the stool for the next round, and stays there after the last', () => {
    assert.equal(momentOf(1.4, false), 1.4);
    assert.equal(momentOf(BACK.to, false), 0);
    assert.equal(momentOf(4, true), 4);
    let last = Infinity;
    for (let t = BACK.from; t <= BACK.to; t += DT) {
        assert.ok(momentOf(t, false) <= last);
        last = momentOf(t, false);
    }
});

test('the close-up: every hand, from either side, and its sounds in time', () => {
    let boxes = 0;
    const pen = { save() {}, restore() {}, translate(x) { assert.ok(Number.isInteger(x)); }, scale() {}, set fillStyle(_) {}, fillRect(...at) { boxes++; assert.ok(at.every(Number.isInteger), `${at}`); } };
    const all = [...LOOKS, SMITH_LOOK];
    all.forEach((look, i) => { for (let t = 0; t < HOOKS.seconds; t += 0.1) drawHookUp(pen, [look, all[(i + 3) % all.length]], t); });
    assert.ok(boxes > 10000);
    assert.ok(HOOK_CUES.every(([at], i) => at < HOOKS.seconds && (i === 0 || at >= HOOK_CUES[i - 1][0])));
});

test('the Smith has a habit, too, and its line fits onto the slate like everybody else\'s', () => {
    const { line, highlight: [from, to], seconds, cues } = ritualOf(SMITH_LOOK);
    assert.ok(from > 0 && to <= seconds && to - from >= 1.6 && to - from <= 2.1);
    assert.ok(cues.some(([at]) => at >= from && at < to));
    for (const each of [line, ...Object.values(RITUALS).map((ritual) => ritual.line)]) assert.ok(textWidth(each, 'bold 8px monospace') <= 130, each);
});

test('the Smith can be looked up, but nobody can be him', () => {
    assert.equal(getLook('smith'), SMITH_LOOK);
    assert.ok(!LOOKS.includes(SMITH_LOOK));
});

// --- The jury ----------------------------------------------------------------------------

/** Both results before the jury; `taps` a second for the left and the right end of the rope. */
function judged(scores, taps = [0, 0], crowd = true) {
    const screen = new ScoringScreen({}, synth);
    screen.show(scores.map((score, i) => ({ player_name: `P${i}`, calculated_score: score, mistakes: 0, tricks: {} })), false, { name: 'TEST' }, { crowd });
    const due = [0, 0];
    for (let frame = 0; frame < 12 * 60; frame++) {
        const now = due.map((sum, i) => { due[i] = sum + taps[i] / 60; const n = Math.floor(due[i]); due[i] -= n; return n; });
        screen.update(DT, { isJustPressed: () => false, takeTaps: () => ({ left: now[0], right: now[1] }) });
    }
    return screen;
}

test('every judge has a card for either of them', () => {
    const screen = judged([8, 4], [0, 0], false);
    const alone = [8, 4].map((score) => ScoringScreen.evaluate({ calculated_score: score, mistakes: 0, tricks: {} }));
    assert.ok(screen.landed);
    assert.deepEqual(screen.getScores().map(({ score }) => score), alone.map(({ finalScore }) => finalScore));
    screen.judges.forEach((judge, seat) => {
        assert.deepEqual(judge.cards.map(({ score }) => score), alone.map(({ judges }) => judges[seat].score));
    });
    assert.deepEqual(screen.getScores()[1].judges.map(({ name }) => name), ['CLARA', 'DIETER', 'SVETLANA']);
    assert.match(screen.prompt(), /NEXT DUEL/);
});

test('what the rope gives to one it takes from the other', () => {
    for (const [taps, points] of [[[20, 0], [0.3, -0.3]], [[0, 20], [-0.3, 0.3]], [[0, 0], [0, 0]]]) {
        const scores = judged([7, 5], taps).getScores();
        assert.deepEqual(scores.map(({ tent }) => tent), points);
    }
    const screen = new ScoringScreen({}, synth);
    screen.show([{ player_name: 'ANNA', calculated_score: 5 }, { player_name: 'BEN', calculated_score: 6 }], true, { name: 'TEST' }, { crowd: true });
    assert.deepEqual(screen.controls(), ['many', { a: 'ANNA', start: '—', b: 'BEN' }]);
});

// --- The rules of a round --------------------------------------------------------------------

/** Heads to play with: what they see of the other one, and hear of the call, is `lag` seconds old. */
const HEADS = {
    holds: { lag: 0.25, make: () => (me) => me.holding || me.breath > 0.15 },
    hammers: { lag: 0.25, make: (random) => { let down = false; return () => { if (random() < 0.2) down = !down; return down; }; } },
    guesses: { lag: 0.45, make: (random) => { let [until, on] = [0, true]; return (me, other, t) => { if (t > until) { on = !on; until = t + (on ? 0.8 + random() * 1.5 : 0.5 + random() * 0.8); } return on; }; } },
    reads: {
        lag: 0.27,
        make: (random) => {
            const nerve = 0.25 + random() * 0.15;
            return (me, other) => (me.holding ? me.breath > nerve || (!other.holding && me.breath > 0.08) : (!other.holding && me.breath > 0.35) || me.breath > 0.97);
        }
    },
    smith: { lag: 0, handicap: SMITH.handicap, make: (random) => { const head = new SmithsHead(random); return (me, other) => head.decide(DT, me, other); } }
};

function fight(heads, random, promille = [0, 0]) {
    const bout = new Bout(heads.map((name, i) => ({ promille: promille[i], handicap: HEADS[name].handicap })));
    const minds = heads.map((name) => HEADS[name].make(random));
    const memory = [[], []];
    while (bout.winner === null) {
        bout.pullers.forEach(({ holding, breath, gasp, since }, i) => memory[i].push({ holding, breath, gasp, since }));
        const seen = (i) => memory[1 - i][Math.max(0, memory[1 - i].length - 1 - Math.round(HEADS[heads[i]].lag / DT))];
        bout.update(DT, bout.pullers.map((me, i) => bout.time >= HEADS[heads[i]].lag && minds[i](me, seen(i), bout.time)));
    }
    return bout;
}
/** How often `one` beats `two`, sitting on either side, and how long that takes. */
function series(one, two, { n = 200, promille = 0 } = {}) {
    const random = dice();
    let [won, seconds] = [0, 0];
    for (let i = 0; i < n; i++) {
        const turned = i % 2;
        const bout = fight(turned ? [two, one] : [one, two], random, turned ? [0, promille] : [promille, 0]);
        won += bout.winner === turned ? 1 : 0;
        seconds += bout.time;
    }
    return { share: won / n, seconds: seconds / n };
}

test('pulling costs breath, and whoever runs dry has to gasp', () => {
    const bout = new Bout([{}, {}]);
    let done = null;
    for (let t = 0; t < 4 && done?.act !== 'gasp'; t += DT) [done] = bout.update(DT, [true, true]);
    assert.equal(done.act, 'gasp');
    assert.ok(bout.time > 2 && bout.time < 3.5, `${bout.time}`);
    assert.equal(bout.pull, 0, 'two of the same strength: nothing moves');
    bout.update(0.3, [true, false]);
    assert.equal(bout.pullers[0].holding, false, 'no air, no pull');
});

test('a jerk is strongest the moment the other one lets go', () => {
    const jerkAfter = (wait) => {
        const bout = new Bout([{}, {}]);
        bout.update(DT, [false, true]);
        bout.update(DT, [false, false]);
        for (let t = 0; t < wait; t += DT) bout.update(DT, [false, false]);
        return bout.update(DT, [true, false])[0];
    };
    const [at, soon, late, asleep] = [0, 0.25, 0.55, 1.2].map(jerkAfter);
    assert.ok(at.kilos > soon.kilos && soon.kilos > late.kilos && late.kilos > asleep.kilos, [at, soon, late, asleep].map(({ kilos }) => kilos.toFixed(1)).join(' '));
    assert.deepEqual([at.home, late.home, asleep.home], [true, true, false]);
    const blocked = new Bout([{}, {}]);
    blocked.update(DT, [false, true]);
    assert.equal(blocked.update(DT, [true, true])[0].act, 'pull', 'against somebody who pulls there is no jerk');
});

test('whoever pulls has pulled something, jerk or not', () => {
    const bout = new Bout([{}, {}]);
    bout.update(DT, [false, true]);
    for (let t = 0; t < 1; t += DT) bout.update(DT, [true, true]);
    assert.ok(bout.kilos[0] > 35 && bout.kilos[0] < 43, `${bout.kilos[0]}`);
    assert.ok(bout.kilos[1] > bout.kilos[0], 'the one who was there first has had a jerk');
});

test('whoever does nothing is pulled over the table all the same', () => {
    const bout = new Bout([{}, {}]);
    for (let t = 0; t < 12 && bout.winner === null; t += DT) {
        const { breath, holding } = bout.pullers[0];
        bout.update(DT, [holding ? breath > 0.1 : breath > 0.9, false]);
    }
    assert.equal(bout.winner, 0);
    assert.ok(bout.time < 8, `${bout.time}`);
});

test('no round takes longer than the referee has patience, and somebody always wins', () => {
    const bout = new Bout([{}, {}]);
    while (bout.winner === null) bout.update(DT, [false, false]);
    assert.ok(Math.abs(bout.time - LIMIT) < 0.1 && bout.timedOut);
    assert.ok([0, 1].includes(bout.winner));
});

test('left and right are the same', () => {
    const [one, two] = [new Bout([{}, { promille: 1 }]), new Bout([{ promille: 1 }, {}])];
    const random = dice();
    for (let i = 0; i < 600; i++) {
        const [a, b] = [random() < 0.7, random() < 0.6];
        one.update(DT, [a, b]);
        two.update(DT, [b, a]);
        assert.ok(Math.abs(one.pull + two.pull) < 1e-9);
    }
});

test('looking at the other one beats hammering and hanging on', () => {
    for (const blunt of ['holds', 'hammers', 'guesses']) {
        const { share, seconds } = series('reads', blunt);
        assert.ok(share > 0.9, `reads against ${blunt}: ${share}`);
        assert.ok(seconds > 2 && seconds < 14, `${blunt}: ${seconds} s`);
    }
    const { share, seconds } = series('reads', 'reads');
    assert.ok(share > 0.4 && share < 0.6 && seconds < 15, `${share}, ${seconds} s`);
});

test('the Smith can be beaten, but not by hanging on', () => {
    const chances = Object.fromEntries(['holds', 'guesses', 'reads'].map((head) => [head, series(head, 'smith').share]));
    assert.ok(chances.holds < 0.1, `${chances.holds}`);
    assert.ok(chances.guesses > 0.2 && chances.guesses < 0.6, `${chances.guesses}`);
    assert.ok(chances.reads > 0.75, `${chances.reads}`);
});

test('a drink or two help a little; too many ruin the moment', () => {
    const [tipsy, plastered] = [0.6, 2.6].map((promille) => series('reads', 'reads', { n: 600, promille }).share);
    assert.ok(tipsy > 0.45 && tipsy < 0.68, `${tipsy}`);
    assert.ok(plastered < 0.38, `${plastered}`);
});

test('the world record takes a good evening', () => {
    const random = dice();
    const best = Array.from({ length: 300 }, () => Math.max(...[0, 1].map(() => fight(['reads', 'guesses'], random).kilos[0]))).sort((a, b) => a - b);
    const share = best.filter((kilos) => kilos > fingerPull.record).length / best.length;
    assert.ok(share > 0.01 && share < 0.25, `${share}; ${best[150].toFixed(1)} kg as a rule, ${best.at(-1).toFixed(1)} at best`);
});
