/**
 * The children's day: what is played, that nobody gets a drop of beer, and that everybody minds their language. Whoever writes
 * a new line for the tent and forgets the children is reminded here; the whole day in a real browser is in tests/e2e/smoke.mjs.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import Programme, { KINDS, STORAGE_KEY } from '../js/core/Programme.js';
import Records from '../js/core/Records.js';
import SavedGame from '../js/core/SavedGame.js';
import Tournament from '../js/core/Tournament.js';
import DisciplineRunner from '../js/disciplines/DisciplineRunner.js';
import { KIDS_EVENTS } from '../js/disciplines/kids.js';
import { ALL_EVENTS, DISCIPLINES, eventsFor } from '../js/disciplines/registry.js';
import { scoreOf } from '../js/disciplines/fair-run/FairRun.js';
import { KIDS, LONG, SHORT, dice } from '../js/disciplines/fair-run/course.js';
import Runner, { DOES } from '../js/disciplines/fair-run/Runner.js';
import Candy, { BITES, FULL, GOLDEN, NEAR } from '../js/disciplines/fair-run/stations/Candy.js';
import { textWidth } from '../js/render/PixelFont.js';
import { occasion, poured, pouredSet } from '../js/render/occasion.js';
import { PERKS } from '../js/shared/athlete/perks.js';
import { STORIES } from '../js/shared/athlete/stories.js';
import { LOOKS } from '../js/shared/athlete/looks.js';
import { S, paletteFor } from '../js/shared/athlete/sideSheet.js';
import { LINES as JURY } from '../js/shared/judges/lines.js';
import { wrap } from '../js/shared/judges/stage.js';
import { isKidsDay, nameOf, poursOf, setKidsDay } from '../js/shared/kids/day.js';
import { LINES, forChildren } from '../js/shared/kids/words.js';
import { HATLESS, MAID, MASTER } from '../js/ui/opening/leads.js';
import { certificatesFor } from '../js/ui/prizegiving/certificates.js';
import { seeded } from './bots.mjs';
import { NOT_FOR_CHILDREN } from './fixtures/not-for-children.mjs';
import { LEVELS, legs } from './run-bots.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const DT = 1 / 60;
const synth = new Proxy({}, { get: (_, key) => (key === 'ctx' ? null : () => {}) });
const median = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
const drawer = (content = {}) => ({ data: { ...content }, getItem(key) { return this.data[key] ?? null; }, setItem(key, value) { this.data[key] = value; }, removeItem(key) { delete this.data[key]; } });
const people = (count) => ['sepp', 'vroni', 'hias', 'zenzi'].slice(0, count).map((look) => ({ id: look, name: look.toUpperCase(), look, sponsor: null }));
/** As if it were their day; afterwards it is not any more. */
function onTheirDay(act) {
    setKidsDay(true);
    try { return act(); } finally { setKidsDay(false); }
}

// --- What is played ------------------------------------------------------------------------------------------

test('four events without anything to drink, each with a record book of its own', () => {
    assert.deepEqual(KIDS_EVENTS.map(({ like }) => like), ['masskrug_stemmen', 'fingerhakeln', 'kronkorken', 'volksfestlauf']);
    for (const event of KIDS_EVENTS) {
        assert.equal(event.kids, true);
        assert.equal(event.promille, 0, `${event.id}: nothing goes to the blood, and nothing comes out of it`);
        assert.ok(ALL_EVENTS.includes(event) && !DISCIPLINES.includes(event));
    }
    const pages = ALL_EVENTS.map(({ id, recordId }) => recordId ?? id);
    assert.equal(new Set(pages).size, pages.length);
    assert.equal(new Set(ALL_EVENTS.map(({ id }) => id)).size, ALL_EVENTS.length);
    const records = new Records(drawer());
    const [lift] = KIDS_EVENTS;
    assert.ok(records.submit(lift, { value: lift.record + 1, player_name: 'MAXI' }));
    assert.equal(records.get(DISCIPLINES.find(({ id }) => id === lift.like)).player_name, null, 'the grown-ups have to beat their own');
});

test('a record of the children can be reached: it is below that of the grown-ups', () => {
    for (const { like, record, metric } of KIDS_EVENTS.slice(0, 3)) {
        assert.equal(metric.better, 'higher');
        assert.ok(record < DISCIPLINES.find(({ id }) => id === like).record, like);
    }
});

test('the slate has a sign for it, and remembers that it was the children who were here last', () => {
    assert.ok(KINDS.includes('kids'));
    const storage = drawer();
    const slate = () => { const one = new Programme(DISCIPLINES, storage, seeded(5), KIDS_EVENTS); one.open(); return one; };
    const first = slate();
    assert.equal(first.kind, 'short');
    first.choose('kids');
    assert.deepEqual(first.events, KIDS_EVENTS);
    first.toggle(KIDS_EVENTS[1]);
    assert.equal(first.kind, 'kids', 'taking one away does not lead to the grown-ups');
    assert.deepEqual(first.settle(), KIDS_EVENTS.filter((_, i) => i !== 1));
    const second = slate();
    assert.equal(second.kind, 'kids', 'START twice, and it is the children\'s day again');
    assert.deepEqual(second.events, KIDS_EVENTS, 'all of it');
    second.choose('whole');
    assert.deepEqual(second.events, DISCIPLINES);
    second.settle();
    assert.equal(slate().kind, 'short');
    for (const broken of ['{"kids":"yes"}', '{"kids":1}', '[]', 'kids']) {
        const one = new Programme(DISCIPLINES, drawer({ [STORAGE_KEY]: broken }), seeded(5), KIDS_EVENTS);
        one.open();
        assert.equal(one.kind, 'short', broken);
    }
});

test('without children there is no children\'s day', () => {
    const programme = new Programme(DISCIPLINES, drawer({ [STORAGE_KEY]: '{"kids":true}' }), seeded(5));
    programme.open();
    assert.equal(programme.kind, 'short');
});

test('a link can ask for it', () => {
    assert.deepEqual(eventsFor('?event=kids'), KIDS_EVENTS);
    assert.deepEqual(eventsFor('?event=k4'), [KIDS_EVENTS[3]]);
    assert.deepEqual(eventsFor('?event=k2,k1'), [KIDS_EVENTS[1], KIDS_EVENTS[0]]);
    assert.deepEqual(eventsFor('?event=k1,3'), [KIDS_EVENTS[0]], 'either or');
    assert.deepEqual(eventsFor('?event=3'), [DISCIPLINES[2]]);
    assert.equal(eventsFor('?event=k9'), null);
});

// --- Nobody gets a drop --------------------------------------------------------------------------------------

test('nobody has brought a bottle, nobody goes behind the tent, and nobody has anything in the blood', () => {
    const tournament = new Tournament();
    tournament.begin(people(3), KIDS_EVENTS);
    assert.equal(tournament.kids, true);
    for (const event of KIDS_EVENTS) {
        assert.equal(tournament.event, event);
        while (!tournament.isEventOver) {
            assert.equal(tournament.hasBreak, false);
            tournament.drink();
            const runner = new DisciplineRunner({ synth });
            runner.start(event, tournament.activePlayers, 1);
            tournament.recordRun(tournament.activePlayers.map((player) => runner.resultOf(player, { value: 9, score: 6, mistakes: 0 })));
            tournament.pending.forEach((result) => assert.equal(result.promille_added, 0));
            while (tournament.jury.length) tournament.confirmScores(tournament.jury.map(() => ({ score: 6, judges: [], tent: 0 })));
            runner.leave();
        }
        assert.ok(tournament.players.every(({ promille, drinks }) => promille === 0 && drinks === 0), event.id);
        if (tournament.hasNextEvent) tournament.nextEvent();
    }
    const given = certificatesFor(tournament, tournament.standings().map(({ player, total }) => ({ player_id: player.id, calculated_score: total })));
    for (const { id, lines } of given.values()) {
        assert.ok(!['cork', 'bottle', 'brewery', 'sober'].includes(id), id);
        for (const line of lines) assert.doesNotMatch(forChildren(line), NOT_FOR_CHILDREN);
    }
    tournament.begin(people(3), DISCIPLINES);
    assert.equal(tournament.kids, false);
    assert.ok(tournament.players.every(({ drinks }) => drinks > 0));
});

test('an empty battery does not turn it into an evening for grown-ups', () => {
    const storage = drawer();
    const tab = () => new SavedGame({ storage, disciplines: ALL_EVENTS, now: () => 1e12 });
    const tournament = new Tournament();
    tournament.begin(people(2), KIDS_EVENTS);
    tab().save(tournament, 'turn');
    const again = new Tournament();
    again.resume(tab().load().state);
    assert.deepEqual(again.events, KIDS_EVENTS);
    assert.equal(again.kids, true);
    assert.ok(again.players.every(({ drinks }) => drinks === 0));
});

test('what is in the mugs is red on their day, and only then', () => {
    const [gold, css] = [[7, 6, 1], 'rgb(255, 182, 0)'];
    assert.equal(poured(gold), gold);
    assert.equal(poured(css), css);
    const colours = { k: '#000000', w: 'rgb(255, 255, 255)', y: css };
    assert.equal(pouredSet(colours, 'y'), colours);
    onTheirDay(() => {
        assert.ok(isKidsDay() && occasion.kids);
        for (const beer of [[7, 7, 4], [7, 6, 1], [7, 5, 0], [7, 4, 0], [6, 4, 0], [6, 3, 0]]) {
            const [r, g, b] = poured(beer);
            assert.ok(r >= 4 && b >= g && [r, g, b].every((v) => v >= 0 && v <= 7), `${beer} -> ${[r, g, b]}`);
        }
        const red = pouredSet(colours, 'y');
        assert.notEqual(red.y, css);
        assert.deepEqual([red.k, red.w], [colours.k, colours.w], 'foam stays foam');
        assert.equal(pouredSet(colours, 'y'), red, 'always the same object, or every stamp is painted again');
    });
    assert.equal(isKidsDay(), false);
    assert.equal(poured(gold), gold);
});

test('nobody has a colour of their own where the drink is', () => {
    for (const look of [...LOOKS, MASTER.look, HATLESS.look, MAID.look]) {
        const colours = paletteFor(look);
        assert.deepEqual([colours[S.DRINK], colours[S.DRINK_DEEP]], [[7, 6, 1], [7, 3, 0]], look.id);
        assert.equal(colours.length, S.DRINK_DEEP + 1, `${look.id} has more colours than there is room for`);
    }
    assert.deepEqual(paletteFor(MASTER.look)[S.X5], MASTER.look.side.colours[4], 'and his cheeks stay rosy');
});

// --- And everybody minds their language -------------------------------------------------------------------------

/** What is said where no child ever comes: the intro, the three other events, behind the tent, and the grown-ups' own screens. */
const ELSEWHERE = /^(ui\/(opening|check)\/|ui\/(IntroAnimation|TitleScreen|JukeboxScreen|BookletReader|CheckScreen|TrainingScreen|BreakScreen|behindTheTent|inTheBeer|fullScreenHelp|FullScreenButton)\.js|disciplines\/(can-stab|chug-siphon|table-four)\/|shared\/(athlete\/drinks|training)\/|shared\/kids\/words\.js|core\/Training\.js|audio\/|input\/|disciplines\/fair-run\/stations\/wheatView\.js)/;
/** And what is written there, but never to be seen on such a day. */
const NEVER = [
    'BIERFEST GAMES', 'THE BREWERY CART HAS NOT COME.', 'A FRESH BARREL HAS COME IN. IT WILL BE TAPPED THE NEXT TIME THE GAME STARTS.', // before anybody has chosen anything
    'ONE WHEAT. DOWN IN ONE!', 'WHEAT BEER', 'WHEAT WANTS OUT: [B] AT A WC SIGN', // another course
    'THERE THE FLOOR DRINKS.', // in training
    'THE BREWERY.', 'TIPSY ANTHEM', 'SOBER CHAMPION', 'BAC', 'BAC IN PERMILLE', '+0.8 BAC', // whoever has nothing in the blood does not hear of it
    'TELL YOUR WIFE. OR DO NOT.', // to whoever has just decided against the children's day
    'GERTRUD IS THIRSTY', 'THE BAND DRINKS THE BEER' // so are flowers, and so are bands
];
const js = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? js(path.join(dir, entry.name)) : entry.name.endsWith('.js') ? [path.join(dir, entry.name)] : []));

test('nothing that is written anywhere in the village is unfit for children once they are here', () => {
    let read = 0;
    for (const file of js(path.join(ROOT, 'js'))) {
        const name = path.relative(path.join(ROOT, 'js'), file).split(path.sep).join('/');
        if (ELSEWHERE.test(name)) continue;
        const code = fs.readFileSync(file, 'utf8').replace(/^import .*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"])\/\/.*$/gm, '$1');
        for (const [, plain, template] of code.matchAll(/'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g)) {
            const text = (plain ?? template).replace(/\\'/g, '\'');
            const words = text.replace(/\$\{[^}]*\}/g, '');
            if (!/[A-Z]{2}/.test(words) || /[a-z]{3}/.test(words) || NEVER.some((one) => text.includes(one)) || /PERMILLE/.test(text)) continue;
            read++;
            assert.doesNotMatch(forChildren(words), NOT_FOR_CHILDREN, `${name}: ${text}`);
        }
    }
    assert.ok(read > 1000, `${read} lines`);
});

test('what stands before a line, or behind it, does not hide it', () => {
    assert.equal(forChildren('YOUR TRICK: IRON LIVER'), 'YOUR TRICK: IRON TUMMY');
    assert.equal(forChildren('SLEEP DRINKER >'), 'SLEEPWALKER >');
    assert.equal(forChildren('- SHE WANTS A KISS'), '- SHE LICKS YOUR FACE');
    assert.equal(forChildren('VRONI: A SCHNAPPS FOR A BREATH'), 'VRONI: A CHILI FOR A BREATH');
    assert.equal(forChildren('ANNA BUYS THE NEXT ROUND'), 'ANNA IS THE STAR OF THE DAY');
    for (const same of ['', ' ', 'KRUG', 'OANS!', '12.3 s', 'A : B', 'BEERENBAUM']) assert.equal(forChildren(same), same);
});

test('what they say instead fits where the other thing was', () => {
    const jury = new Set([...Object.values(JURY), ...KIDS_EVENTS.flatMap(({ judgeLines }) => Object.values(judgeLines))].flatMap((levels) => Object.values(levels).flat()));
    for (const { says } of Object.values(PERKS)) for (const line of Object.values(says ?? {})) jury.add(line);
    const told = new Set(Object.values(STORIES).flatMap(({ job, tale, goal }) => [job, goal, ...tale]));
    for (const [before, after] of Object.entries(LINES)) {
        assert.notEqual(before, after);
        if (jury.has(before)) {
            const lines = wrap(after);
            assert.ok(lines.length === 1 ? after.length <= 14 : lines.every((line) => line.length <= 20), after);
        } else if (!told.has(before)) assert.ok(textWidth(after, 6) <= textWidth(before, 6) + 20, `${before} -> ${after}`);
    }
    onTheirDay(() => {
        for (const [id, { job, tale, goal }] of Object.entries(STORIES)) {
            for (const line of tale) assert.ok(textWidth(line, 7) <= 208, `${id}: ${forChildren(line)}`);
            assert.ok(textWidth(`HERE FOR: ${forChildren(goal)}`, 7) <= 208, `${id}: ${goal}`);
            assert.ok(textWidth(job, 6) <= 84, `${id}: ${forChildren(job)}`);
        }
        for (const { pro, con } of Object.values(PERKS)) for (const line of [pro, con].filter(Boolean)) assert.ok(textWidth(`+ ${line}`, 7) <= 208, forChildren(line));
    });
});

test('everybody who pays has something else on the stall', () => {
    const { sponsors } = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/sponsors.json'), 'utf8'));
    const grown = sponsors.map(nameOf);
    onTheirDay(() => {
        const names = sponsors.map(nameOf);
        assert.equal(new Set(names).size, 8);
        names.forEach((name, i) => {
            assert.notEqual(name, grown[i]);
            assert.ok(name.length <= 14 && textWidth(name, 6) <= 62, name);
            assert.doesNotMatch(`${name} ${poursOf(sponsors[i])}`, NOT_FOR_CHILDREN);
            assert.ok(textWidth(`POURS: ${poursOf(sponsors[i])}`, 7) <= 160);
        });
    });
    assert.deepEqual(sponsors.map(nameOf), grown);
    assert.equal(nameOf({ name: 'Nobody' }), 'NOBODY');
});

// --- The Fair Run of the children ---------------------------------------------------------------------------------

const evening = (level, seed, course = KIDS) => {
    const runner = new Runner({}, course.obstacles(dice(seed)), { course, random: dice(seed + 7) });
    const bot = legs(level, seeded(seed + 5));
    runner.start();
    while (runner.does !== DOES.DONE && runner.time < 300) { const { runs, jumps } = bot(runner); runner.update(DT, runs, jumps); }
    return runner;
};

test('their way is a shorter one: candy floss first, nobody who sways, and a place for whoever cannot wait', () => {
    assert.deepEqual(KIDS.stations.map(({ id }) => id), ['candy', 'cans', 'sausages', 'lukas', 'carousel']);
    assert.ok(KIDS.length < LONG.length * 0.8);
    assert.equal(KIDS.queue.id, 'candy');
    assert.equal(KIDS.signs.length, 4);
    assert.ok(KIDS.props.every(({ what }) => what !== 'candy'), 'one stall with candy floss is enough');
    const all = [...KIDS.props, ...KIDS.stations].sort((a, b) => a.x - b.x);
    all.slice(1).forEach((one, i) => assert.ok(all[i].x + all[i].w <= one.x, `${all[i].what ?? all[i].id} and ${one.what ?? one.id}`));
    for (let seed = 1; seed < 80; seed++) {
        const way = KIDS.obstacles(dice(seed));
        assert.equal(way.length, 15);
        assert.ok(way.every(({ kind }) => kind !== 'drunks'));
        assert.ok(way.slice(1).every(({ x }, i) => x > way[i].x));
    }
});

test('everybody gets through, and the jury is in no hurry', () => {
    const times = Object.fromEntries(LEVELS.map((level) => [level, Array.from({ length: 30 }, (_, i) => evening(level, i * 7 + 1)).map((runner) => { assert.equal(runner.does, DOES.DONE); assert.equal(runner.splits.length, 5); return runner.time; })]));
    const [first, guest, regular, champion] = LEVELS.map((level) => median(times[level]));
    assert.ok(first > guest && guest > regular && regular > champion, `${[first, guest, regular, champion].map(Math.round)}`);
    assert.ok(scoreOf(first, KIDS) > 5.5 && scoreOf(champion, KIDS) > 9 && scoreOf(champion, KIDS) < 10, `${scoreOf(first, KIDS)} to ${scoreOf(champion, KIDS)}`);
    assert.ok(scoreOf(first, KIDS) > scoreOf(first, SHORT));
    const { record, takes } = KIDS_EVENTS[3];
    assert.ok(record < first && record > regular, 'whoever has done it a few times can have the record');
    assert.ok(takes > regular && takes < first + 25);
});

test('the children\'s run is played on their way, whoever many they are, and it counts for the book', () => {
    for (const field of [1, 8]) {
        const runner = new DisciplineRunner({ synth });
        runner.start(KIDS_EVENTS[3], people(1), 4, null, null, { field });
        assert.equal(runner.run.course, KIDS);
        assert.equal(runner.run.official, true);
        runner.leave();
    }
});

// --- Candy floss ---------------------------------------------------------------------------------------------------

/** At the drum already, and the tufts come when dice say so. */
function atTheDrum(random = () => 0.5) {
    const rules = new Candy({ random, perk: 'regular' });
    const step = (freshA = false) => rules.update(DT, { a: freshA, freshA });
    for (let i = 0; i < 600 && rules.phase === 'QUEUE'; i++) step();
    assert.equal(rules.phase, 'DRUM');
    const until = (at) => { for (let i = 0; i < 600 && !(rules.at >= at && rules.at < 0.5); i++) step(); };
    return { rules, step, until };
}

test('a tuft in time is a tuft, and one in the golden moment counts twice', () => {
    const { rules, step, until } = atTheDrum();
    until(-NEAR + 0.01);
    assert.ok(rules.near && !rules.now);
    assert.deepEqual(step(true), ['tuft']);
    assert.equal(rules.cloud, 1);
    until(-GOLDEN + 0.01);
    assert.ok(rules.now);
    assert.deepEqual(step(true), ['fluffy']);
    assert.equal(rules.cloud, 3);
    assert.equal(rules.hopes, false, 'one of them was not golden');
});

test('whoever presses too soon has only air on the stick, and has to wait', () => {
    const { rules, step, until } = atTheDrum();
    until(-0.5);
    assert.deepEqual(step(true), ['air']);
    assert.equal(rules.cloud, 0);
    assert.equal(rules.slips, 1);
    assert.deepEqual(step(true), [], 'hammering does not help');
    assert.ok(rules.stunned > 0);
});

test('nothing but gold, then bite, bite, bite: a gingerbread heart', () => {
    const { rules, step, until } = atTheDrum();
    for (let i = 0; i < FULL / 2; i++) {
        until(-GOLDEN + 0.01);
        step(true);
    }
    assert.equal(rules.phase, 'EATS');
    assert.equal(rules.left, 1);
    const news = [];
    for (let i = 0; i < 400 && !rules.over; i++) news.push(...step(i % 8 === 0));
    assert.equal(news.filter((one) => one === 'nibble').length, BITES - 1);
    assert.equal(news.at(-1), 'empty');
    assert.equal(rules.golden, true);
    assert.ok(rules.over);
});

test('whoever only looks on loses it to the wind, and goes on all the same', () => {
    const { rules, step } = atTheDrum();
    const news = [];
    for (let i = 0; i < 60 * 25 && !rules.over; i++) news.push(...step());
    assert.deepEqual(news, ['gone']);
    assert.ok(rules.over && !rules.golden);
});

test('the same on a slow machine: nobody has to be luckier there', () => {
    for (const rate of [20, 30, 144]) {
        const rules = new Candy({ random: () => 0.5, perk: 'regular' });
        let golden = 0;
        for (let i = 0; i < rate * 20 && rules.phase !== 'EATS'; i++) golden += rules.update(1 / rate, { freshA: rules.now }).filter((one) => one === 'fluffy').length;
        assert.equal(rules.phase, 'EATS', `${rate} pictures a second`);
        assert.equal(golden, FULL / 2);
    }
});
