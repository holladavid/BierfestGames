/**
 * The festival booklet (guide/) does not lie: every number in it that the game knows as well is compared with the game, and
 * so is every name, job and wish. Whoever changes a rule finds out here which page has to be printed again.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, siteFiles } from '../tools/collect_site.mjs';
import { KIDS_EVENTS } from '../js/disciplines/kids.js';
import { DISCIPLINES } from '../js/disciplines/registry.js';
import ChugSiphonRun from '../js/disciplines/chug-siphon/ChugSiphonRun.js';
import { LEAVES_AT } from '../js/disciplines/chug-siphon/karl.js';
import MassLiftRun, { BREATH } from '../js/disciplines/mass-lift/MassLiftRun.js';
import { scoreOf as toastScore } from '../js/disciplines/table-four/TableFourRun.js';
import { EARLY } from '../js/disciplines/table-four/Toast.js';
import { ROUNDS as TOASTS } from '../js/disciplines/table-four/evening.js';
import { GUESTS } from '../js/disciplines/table-four/guests.js';
import { scoreOf as pullScore } from '../js/disciplines/finger-pull/FingerPullRun.js';
import { ROUNDS as CAPS, scoreOf as capsScore } from '../js/disciplines/bottle-caps/BottleCapsRun.js';
import { MATS, MUG } from '../js/disciplines/bottle-caps/Table.js';
import { scoreOf as cansScore } from '../js/disciplines/can-stab/CanStabRun.js';
import { CANS } from '../js/disciplines/can-stab/Round.js';
import { scoreOf as runScore } from '../js/disciplines/fair-run/FairRun.js';
import { MANY } from '../js/disciplines/fair-run/course.js';
import { BALLS } from '../js/disciplines/fair-run/stations/Alley.js';
import { HOUSE_RULES } from '../js/shared/Overlays.js';
import { LOOKS } from '../js/shared/athlete/looks.js';
import { PERKS } from '../js/shared/athlete/perks.js';
import { STORIES } from '../js/shared/athlete/stories.js';
import { PORTIONS } from '../js/shared/athlete/drinks/index.js';
import { MOST } from '../js/shared/tug/TugOfWar.js';
import { nextStop } from '../js/ui/BookletReader.js';

const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const booklet = read('guide/index.html').replace(/<!--.*?-->/gs, '');
const SIGNS = { '&minus;': '-', '&nbsp;': ' ', '&rsquo;': '’', '&amp;': '&' };
const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/&\w+;/g, (sign) => SIGNS[sign] ?? sign).trim();
/** What stands in the booklet, as { fact: [text, ...] }. */
const printed = {};
for (const [, , fact, text] of booklet.matchAll(/<(\w+)[^>]*\sdata-fact="([^"]+)"[^>]*>(.*?)<\/\1>/gs)) (printed[fact] ??= []).push(plain(text));

const [chug, lift, toast, pull, caps, cans, run] = DISCIPLINES;
const EVENTS = { chug, lift, toast, pull, caps, cans, run };
const inUnits = ({ record, metric }) => `${record.toFixed(metric.decimals)} ${metric.unit}`.trim();
const permille = ({ promille }) => `${promille > 0 ? '+' : ''}${promille} ‰`;
const jerk = { won: true, own: 2, kilos: pull.record, lost: [] };
const weightOf = (judge) => read('js/ui/ScoringScreen.js').match(new RegExp(`${judge}Score \\* (0\\.\\d+)`))[1] * 100;

/** What the game says. `at` becomes the points for whatever stands at the end of the name: chug.at.8 = 8 seconds. */
const FACTS = {
    players: read('js/ui/LobbyManager.js').match(/maxPlayers = (\d+)/)[1],
    portions: PORTIONS,
    ...Object.fromEntries(Object.entries(EVENTS).flatMap(([id, event]) => [[`${id}.record`, inUnits(event)], [`${id}.promille`, permille(event)]])),
    ...Object.fromEntries(LOOKS.flatMap(({ id }) => STORIES[id] ? [[`${id}.job`, STORIES[id].job], [`${id}.goal`, STORIES[id].goal]] : [])),
    ...Object.fromEntries(GUESTS.map(({ id, word }) => [`${id}.word`, word])),
    'chug.karl': `${LEAVES_AT * 100} %`,
    'lift.breath': BREATH.every,
    'toast.early': `${EARLY} s`, 'toast.table': toast.table, 'toast.rounds': TOASTS,
    'pull.clean': pullScore({ ...jerk, others: 0 }).toFixed(1), 'pull.close': pullScore({ ...jerk, others: 1 }).toFixed(1),
    'grandpa.rule': HOUSE_RULES.find(([, order]) => order === 'LET GRANDPA SLEEP.')[0],
    'caps.mats': [...new Set(MATS.map(({ points }) => points))].sort((a, b) => a - b).join(', ').replace(/, (\d+)$/, ' and $1'),
    'caps.mug': MUG.points, 'caps.table': caps.table, 'caps.rounds': CAPS,
    'cans.cans': CANS,
    'run.counts': { 2: 'double' }[run.counts], 'run.many': MANY, 'run.balls': BALLS,
    'clara.weight': `${weightOf('clara')} %`, 'dieter.weight': `${weightOf('dieter')} %`, 'svetlana.weight': `${weightOf('svetlana')} %`,
    'tug.most': MOST, 'kids.events': KIDS_EVENTS.length
};
const POINTS = {
    chug: ChugSiphonRun.scoreForTime, lift: MassLiftRun.scoreForTime, toast: toastScore, caps: capsScore,
    cans: (seconds) => cansScore(seconds, true), run: (seconds) => runScore(seconds)
};

test('every number and every name in the booklet is the one in the game', () => {
    assert.ok(Object.keys(printed).length > 80, `${Object.keys(printed).length} facts`);
    for (const [fact, texts] of Object.entries(printed)) {
        const [, id, at] = fact.match(/^(\w+)\.at\.([\d.]+)$/) ?? [];
        const right = id ? POINTS[id](Number(at)).toFixed(1) : FACTS[fact];
        assert.notEqual(right, undefined, `${fact}: nobody can check that`);
        for (const text of texts) assert.equal(text.toUpperCase(), String(right).toUpperCase(), fact);
    }
    for (const [, table] of booklet.matchAll(/<table class="points">(.*?)<\/table>/gs)) { // and each of the points stands below its own seconds
        const [above, below] = [...table.matchAll(/<tr>(.*?)<\/tr>/gs)].map(([, row]) => [...row.matchAll(/<td(?: data-fact="([^"]+)")?>(.*?)<\/td>/g)]);
        assert.equal(above.length, below.length);
        below.forEach(([, fact], i) => { if (fact.includes('.at.')) assert.equal(fact.split('.at.')[1], above[i][2]); });
    }
    for (const id of Object.keys(EVENTS)) for (const fact of ['record', 'promille']) assert.ok(printed[`${id}.${fact}`], `${id}.${fact} is missing`);
    assert.deepEqual(Object.keys(printed).filter((fact) => fact.endsWith('.word')), GUESTS.map(({ id }) => `${id}.word`), 'all five guests');
});

test('whatever is measured is checked: no seconds, kilos, per cent or per mille without a fact', () => {
    const rest = plain(booklet.replace(/<(\w+)[^>]*\sdata-fact="[^"]+"[^>]*>.*?<\/\1>/gs, '~')).replaceAll('WC 2 km', '');
    assert.deepEqual(rest.match(/\d[\d.,]* ?(s\b|kg|km|‰|%|seconds|points)/g) ?? [], []);
});

test('all sixteen of them are in it, each below the trick they have', () => {
    const tricks = [...booklet.matchAll(/<article[^>]*data-trick="(\w+)"[^>]*>(.*?)<\/article>/gs)];
    assert.deepEqual(tricks.map(([, id]) => id).sort(), Object.keys(PERKS).sort());
    for (const [, id, text] of tricks) {
        assert.equal(plain(text.match(/<h3>(.*?)<\/h3>/s)[1]).toUpperCase(), PERKS[id].name, id);
        const who = [...text.matchAll(/data-fact="(\w+)\.job"/g)].map(([, one]) => one);
        assert.deepEqual(who.sort(), LOOKS.filter((look) => look.perk === id && STORIES[look.id]).map((look) => look.id).sort(), id);
    }
    const goals = Object.keys(printed).filter((fact) => fact.endsWith('.goal'));
    assert.equal(goals.length, 16);
});

test('every event has its double page, in the order they are played, and its line on the last one', () => {
    const at = Object.keys(EVENTS).map((id) => booklet.indexOf(`id="${id}"`));
    assert.ok(at.every((place, i) => place > (at[i - 1] ?? 0)), String(at));
    const short = booklet.slice(booklet.indexOf('id="short"'));
    assert.deepEqual([...short.matchAll(/<th scope="row">(.*?)<\/th>/g)].map(([, name]) => name.toUpperCase()), DISCIPLINES.map(({ name }) => name));
    assert.equal((booklet.match(/<section class="page/g) ?? []).length, 24, 'a booklet is folded from sheets of four pages');
});

/** Width and height as they stand in the first chunk of a PNG. */
const sizeOf = (file) => { const head = fs.readFileSync(path.join(ROOT, file)).subarray(16, 24); return [head.readUInt32BE(0), head.readUInt32BE(4)]; };

test('every picture is there, has the size it says, and somebody has described it', () => {
    const used = new Set([...booklet.matchAll(/(?:src|srcset)="(pictures\/[^"]+)"/g)].map(([, file]) => `guide/${file}`));
    const there = siteFiles().filter((file) => file.startsWith('guide/pictures/'));
    assert.deepEqual([...used].sort(), there.sort(), 'none is missing, and none is there that nobody looks at');
    for (const [tag] of booklet.matchAll(/<img[^>]+>/g)) {
        const [, file] = tag.match(/src="([^"]+)"/);
        const size = ['width', 'height'].map((side) => Number(tag.match(new RegExp(` ${side}="(\\d+)"`))[1]));
        assert.deepEqual(size, sizeOf(`guide/${file}`), file);
        const [, alt] = tag.match(/ alt="([^"]*)"/) ?? assert.fail(`${file} has no alt`);
        assert.ok(alt || file.includes('/ad-') || file.includes('/who-'), `${file}: only what stands beside its own name needs no words`);
    }
    for (const file of there.filter((name) => name.endsWith('-still.png'))) assert.ok(used.has(file.replace('-still', '')), `${file} is the first leaf of a flip book`);
    const bytes = siteFiles().filter((file) => file.startsWith('guide/')).reduce((sum, file) => sum + fs.statSync(path.join(ROOT, file)).size, 0);
    assert.ok(bytes < 1e6, `${bytes} bytes: somebody reads that in a beer tent, with one bar`);
});

test('every way in the booklet leads somewhere, and nothing comes from another server', () => {
    const has = new Set(siteFiles());
    const targets = new Set([...booklet.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id));
    const style = read('guide/booklet.css');
    for (const [, target] of booklet.matchAll(/ href="([^"]+)"/g)) {
        if (target.startsWith('#')) assert.ok(targets.has(target.slice(1)), target);
        else assert.ok(has.has(path.posix.normalize(`guide/${target}`)), target);
    }
    for (const [, target] of style.matchAll(/url\("(?!data:)([^"]+)"\)/g)) assert.ok(has.has(`guide/${target}`), target);
    assert.doesNotMatch(booklet + style.replaceAll('http://www.w3.org/2000/svg', ''), /https?:|<script/, 'it can be read without a network, and without a script');
    assert.ok(has.has('guide/fonts/OFL.txt'), 'whoever passes on the letters passes on their licence');
});

test('it keeps its secrets: who has the teeth, what the mayor looks like, and what the winner gets', () => {
    const words = plain(booklet).toUpperCase();
    assert.match(words, /FOUND THEM\. THANK YOU\./);
    for (const { name } of LOOKS) assert.doesNotMatch(words, new RegExp(`${name.toUpperCase()}[^.]*\\bTEETH|\\bTEETH[^.]*${name.toUpperCase()}`));
    const ending = booklet.slice(booklet.indexOf('id="prizes"'), booklet.indexOf('id="short"'));
    for (const { name } of LOOKS) assert.doesNotMatch(plain(ending).toUpperCase(), new RegExp(`\\b${name.toUpperCase()}\\b`), 'win and see');
});

test('whoever turns the pages lands at the top of the next one, or a bit further down a long one', () => {
    const tops = [0, 900, 1500];
    assert.deepEqual([[0, 1000], [900, 1000], [0, 400], [340, 400], [680, 400]].map(([at, height]) => nextStop(tops, at, height, 1)), [850, 1500, 340, 680, 900]);
    assert.deepEqual([[1500, 1000], [910, 1000], [900, 400], [0, 400]].map(([at, height]) => nextStop(tops, at, height, -1)), [900, 60, 560, 0]);
    assert.equal(nextStop(tops, 1500, 1000, 1), 2350, 'the browser knows where the end is');
});
