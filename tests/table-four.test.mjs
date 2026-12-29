/**
 * Table Four: five guests, five ways to say it, and a thumb that has to wait. The rules of one toast (Toast.js), who
 * calls whom (evening.js), a whole table of players, and that all of it can be painted.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { textWidth } from '../js/render/PixelFont.js';
import { VESSELS } from '../js/shared/athlete/drinks/vessels.js';
import { LOOKS } from '../js/shared/athlete/looks.js';
import { COURSE, ROUNDS, seating, sides, toastFor } from '../js/disciplines/table-four/evening.js';
import { ANSWERS, KNOWS, TIPS, WELCOMES, hearsay } from '../js/disciplines/table-four/gossip.js';
import { GUESTS, guestBy } from '../js/disciplines/table-four/guests.js';
import tableFour from '../js/disciplines/table-four/index.js';
import { LABELS, linesOf } from '../js/disciplines/table-four/hud.js';
import { SAYS, SIGNS, scoreOf, stainsOf } from '../js/disciplines/table-four/TableFourRun.js';
import { waiting, whoShouts } from '../js/disciplines/table-four/company.js';
import { CUSTOMS, patience } from '../js/disciplines/table-four/customs.js';
import Toast, { DOES, EARLY, FUMBLE, LOST, PATIENCE } from '../js/disciplines/table-four/Toast.js';
import { bodyAt } from '../js/shared/promille.js';
import { seeded } from './bots.mjs';
import { SLOW } from './slow.mjs';
import { evening } from './toast-bots.mjs';

const DT = 1 / 60;
const IDS = GUESTS.map(({ id }) => id).sort();
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;

// --- Who calls whom ------------------------------------------------------------------------------

test('everybody has had all five in the end, and nobody has the same guest as somebody else in the same round', () => {
    for (let players = 1; players <= 4; players++) {
        for (let seed = 1; seed <= 40; seed++) {
            const plan = seating(players, seeded(seed));
            assert.equal(plan.length, ROUNDS);
            for (const round of plan) assert.equal(new Set(round).size, players);
            for (let i = 0; i < players; i++) assert.deepEqual(plan.map((round) => round[i]).sort(), IDS);
        }
    }
});

test('neither thumb is the right one all evening', () => {
    for (let seed = 1; seed <= 60; seed++) {
        const right = sides(seeded(seed)).reduce((a, b) => a + b, 0);
        assert.ok(right === 2 || right === 3);
    }
});

test('it gets a little meaner every round, and it is always possible to know better', () => {
    const words = GUESTS.map(({ word }) => word);
    assert.ok(GUESTS.every(({ twin }) => !words.includes(twin[0])), 'a toast from somewhere else is no toast from here');
    for (let round = 0; round < ROUNDS; round++) {
        const { feints: [least, most], sketch, late, twins } = COURSE[round];
        const seen = new Set();
        for (let seed = 1; seed <= 200; seed++) {
            const guest = IDS[seed % 5];
            const plan = toastFor({ guest, round, side: seed % 2 }, seeded(seed));
            const [right, wrong] = plan.side ? [plan.mats[1], plan.mats[0]] : plan.mats;
            assert.equal(right.word, guestBy(guest).word);
            assert.notEqual(wrong.word, right.word);
            assert.equal(wrong.word === guestBy(guest).twin[0], twins);
            assert.deepEqual([plan.sketch, plan.late], [sketch, late]);
            assert.ok(plan.feints.length >= least && plan.feints.length <= most);
            seen.add(plan.feints.length);
            plan.feints.forEach((feint, i) => {
                if (guestBy(feint.who)) assert.ok(guestBy(feint.who).feint.says.includes(feint.says));
                assert.ok(feint.at >= (plan.feints[i - 1]?.until ?? 0) && feint.until < plan.callsAt - 0.45, 'one after the other, and then a moment of peace');
            });
            assert.ok(plan.callsAt >= 0.85 && plan.callsAt < 7, `${plan.callsAt}`);
        }
        assert.equal(seen.size, most - least + 1, `round ${round}`);
    }
});

test('the tuba only greets the horn, always, and always just before it', () => {
    for (let seed = 1; seed <= 300; seed++) {
        const [guest, round] = [IDS[seed % 5], seed % ROUNDS];
        const { feints } = toastFor({ guest, round, side: 0 }, seeded(seed));
        const at = feints.findIndex(({ who }) => who === 'tuba');
        if (guest === 'giorgi' && round) assert.equal(at, feints.length - 1, `round ${round}`);
        else assert.equal(at, -1, `${guest} is no colleague of a tuba`);
    }
});

test('grandpa reads one of the two words on the mats, the right one or the other', () => {
    const read = { right: 0, wrong: 0 };
    let all = 0;
    for (let seed = 1; seed <= 600; seed++) {
        const { feints, mats } = toastFor({ guest: IDS[seed % 5], round: 2 + (seed % 3), side: seed % 2 }, seeded(seed));
        all++;
        for (const { who, says } of feints) {
            if (who !== 'opa') continue;
            const mat = mats.find(({ word }) => says.startsWith(word.split(/[!,]/)[0]));
            assert.ok(mat && says.endsWith('ZZZ'), says);
            read[mat.right ? 'right' : 'wrong']++;
        }
    }
    assert.ok(read.right > 60 && read.wrong > 60 && read.right + read.wrong < all / 2, `${read.right} ${read.wrong}`);
    for (let seed = 1; seed <= 100; seed++) for (const round of [0, 1]) assert.ok(toastFor({ guest: 'lan', round, side: 0 }, seeded(seed)).feints.every(({ who }) => who !== 'opa'));
});

test('the fly comes in the second round, and likes both mats', () => {
    const seen = new Set();
    for (let seed = 1; seed <= 60; seed++) {
        assert.equal(toastFor({ guest: 'lan', round: 0, side: 0 }, seeded(seed)).fly, null);
        seen.add(toastFor({ guest: 'lan', round: 1 + (seed % 4), side: 0 }, seeded(seed)).fly);
    }
    assert.deepEqual([...seen].sort(), [0, 1]);
});

test('whoever shouts from behind the bench stands beside the big cloud, not under it', () => {
    for (const guest of GUESTS) {
        assert.equal(whoShouts(0, guest), null);
        for (const count of [2, 3]) for (const dice of [0, 0.5, 0.99]) {
            const k = whoShouts(count, guest, () => dice);
            assert.ok(k >= 0 && k < count, `${guest.id}: ${k}`);
            const { x } = waiting({ players: [{}, {}, {}, {}].slice(0, count + 1), current: 0 })[k];
            assert.ok(Math.abs(x - guest.seat) > 100, `${guest.id} would cover ${x}`);
        }
    }
    assert.equal(whoShouts(1, guestBy('tanaka')), null, 'he sits right in front of the only one');
});

test('those behind the bench are right more often than not, but not always', () => {
    const dice = seeded(4);
    const right = Array.from({ length: 2000 }, (_, i) => hearsay(i % 2, dice) === (i % 2 ? 'RIGHT!' : 'LEFT!')).filter(Boolean).length / 2000;
    assert.ok(Math.abs(right - KNOWS) < 0.05, `${right}`);
});

// --- One toast -----------------------------------------------------------------------------------

const planOf = (guest, more = {}) => ({ ...toastFor({ guest, round: 0, side: 0 }, seeded(5)), feints: [], callsAt: 1, ...more });
/** Plays one toast: `hands(toast)` says what is down. */
function drink(plan, hands, { promille = 0, dt = DT, limit = 40 } = {}) {
    const toast = new Toast(plan, { promille });
    const news = [];
    for (let t = 0; t < limit && !toast.done; t += dt) news.push(...toast.update(dt, hands(toast)));
    return { toast, news };
}
/** Somebody who has understood everything: `after` s for the answer, `sees` s for gold. Leaves the thumb on A where that helps. */
const knows = (after = 0.5, sees = 0.2) => (toast) => {
    const { does, age, plan, custom, moment } = toast;
    if (does === DOES.LURK) return [false, false];
    if (does === DOES.CALL) return [age >= after && plan.side === 0, age >= after && plan.side === 1];
    const acts = Boolean(moment) && moment.age >= sees;
    if (moment?.up) return acts ? [false, false] : [true, custom.hands === 2];
    return [true, custom.hands === 2 || (acts && moment.thumb === 1)];
};

test('the clock runs from the call to the empty glass, and not a moment longer', () => {
    const { toast, news } = drink(planOf('hinnerk'), knows());
    assert.deepEqual(news, ['call', 'right', 'clink', 'lifts', 'gold', 'custom', 'empty']);
    assert.equal(toast.mistakes, 0);
    assert.ok(Math.abs(toast.reacted - 0.5) < 0.05);
    assert.ok(Math.abs(toast.clock - (0.5 + 0.3 + toast.plan.guest.takes)) < 0.1, `${toast.clock}`);
    const later = drink(planOf('hinnerk', { callsAt: 4 }), knows());
    assert.ok(Math.abs(later.toast.clock - toast.clock) < 0.04, 'waiting costs nothing');
    const slower = drink(planOf('hinnerk'), knows(), { dt: 1 / 30 });
    assert.ok(Math.abs(slower.toast.clock - toast.clock) < 0.12, 'at any frame rate');
});

test('the frame rate makes no difference', () => {
    for (const { id } of GUESTS) {
        const times = [30, 60, 144].map((fps) => drink(planOf(id), knows(0.5, 0.2), { dt: 1 / fps }).toast.clock);
        assert.ok(Math.max(...times) - Math.min(...times) < 0.12, `${id}: ${times}`);
    }
});

test('whoever answers with A and keeps it down drinks at once, whoever answers with B has to change thumbs', () => {
    const holds = drink(planOf('hinnerk'), (toast) => [toast.does !== DOES.LURK && (toast.does !== DOES.CALL || toast.age > 0.3), false]);
    assert.ok(holds.news.includes('lifts'));
    const forgets = drink(planOf('hinnerk'), (toast) => [toast.does === DOES.CALL && toast.age > 0.3, false], { limit: 6 });
    assert.equal(forgets.toast.left, 1, 'it does not drink itself');
    const thumbStays = drink(planOf('hinnerk', { side: 1, mats: planOf('hinnerk').mats.toReversed() }), (toast) => [toast.does === DOES.DRINK, toast.does !== DOES.LURK && (toast.does !== DOES.CALL || toast.age > 0.3)]);
    assert.ok(!thumbStays.news.includes('fumble') && !thumbStays.news.includes('custom'), 'a thumb that is still on B from the answer is neither rude nor polite');
});

test('an answer before the question is on the clock at once, but not twice for the same excitement', () => {
    const twitchy = (at) => (toast) => (toast.does === DOES.LURK ? [at.some((when) => Math.abs(toast.quiet - when) < 0.02), false] : knows()(toast));
    const good = drink(planOf('hinnerk'), knows()).toast.clock;
    const once = drink(planOf('hinnerk'), twitchy([0.4]));
    assert.equal(once.toast.faults.early, 1);
    assert.ok(Math.abs(once.toast.clock - good - EARLY) < 0.05);
    assert.equal(drink(planOf('hinnerk'), twitchy([0.2, 0.3, 0.4])).toast.faults.early, 1);
    assert.equal(drink(planOf('hinnerk'), twitchy([0.1, 0.85])).toast.faults.early, 2);
    const thumbStillDown = drink(planOf('hinnerk'), (toast) => (toast.does === DOES.LURK ? [toast.quiet < 0.5, false] : knows()(toast)));
    assert.equal(thumbStillDown.toast.faults.early, 0, 'a button from before does not count');
});

test('another language costs as much as it takes the neighbour to whisper the right one', () => {
    const good = drink(planOf('hinnerk'), knows()).toast.clock;
    const wrong = drink(planOf('hinnerk'), (toast) => (toast.does === DOES.CALL ? [false, toast.age >= 0.5] : knows()(toast)));
    assert.deepEqual(wrong.news.slice(0, 3), ['call', 'wrong', 'clink']);
    assert.ok(Math.abs(wrong.toast.clock - good - LOST) < 0.06);
    const both = drink(planOf('hinnerk'), (toast) => (toast.does === DOES.CALL ? [toast.age >= 0.5, toast.age >= 0.5] : knows()(toast)));
    assert.equal(both.toast.faults.wrong, 1, 'both at once is no language at all');
    const silent = drink(planOf('hinnerk'), (toast) => (toast.does === DOES.CALL ? [false, false] : knows()(toast)));
    assert.equal(silent.toast.faults.slow, 1);
    assert.ok(silent.toast.clock > PATIENCE);
});

test('nobody gets rid of a toast by hammering', () => {
    const hammer = (both) => (toast) => { const on = Math.floor((toast.quiet + toast.clock) * 9) % 2 === 0; return [on || (both && toast.does !== DOES.LURK), both && on]; };
    const sum = (hands) => { let all = 0; for (let seed = 1; seed <= 60; seed++) all += drink(toastFor({ guest: IDS[seed % 5], round: seed % 5, side: seed % 2 }, seeded(seed)), hands).toast.clock; return all / 60; };
    const [one, two, waits] = [sum(hammer(false)), sum(hammer(true)), sum(knows(0.9, 0.35))];
    assert.ok(one > waits + 2 && two > waits + 1.5, `${one} ${two} ${waits}`);
});

test('a glass that has been put down half full stays half full, and somebody who has had some drinks faster', () => {
    const pauses = drink(planOf('giorgi'), (toast) => (toast.does === DOES.DRINK && !toast.moment ? [Math.floor(toast.age * 4) % 2 === 0, false] : knows()(toast)));
    const goes = drink(planOf('giorgi'), knows());
    assert.ok(pauses.toast.clock > goes.toast.clock + 0.9);
    assert.ok(drink(planOf('giorgi'), knows(), { promille: 1 }).toast.clock < goes.toast.clock - 0.3);
    const never = drink(planOf('giorgi'), (toast) => (toast.does === DOES.DRINK ? [false, false] : knows()(toast)));
    assert.ok(never.toast.done, 'then the hen has it');
});

// --- What belongs to it ----------------------------------------------------------------------------

test('each of the five has a custom of its own, and whoever keeps it loses nothing', () => {
    const golden = { hinnerk: 1, lan: 2, giorgi: 3, astrid: 1, tanaka: 1 };
    for (const [id, times] of Object.entries(golden)) {
        const { toast, news } = drink(planOf(id), knows());
        assert.equal(news.filter((each) => each === 'gold').length, times, id);
        assert.equal(toast.kept, times, id);
        assert.ok(!news.includes('missed') && !news.includes('fumble') && toast.mistakes === 0, `${id}: ${news}`);
        assert.equal(news.at(-1), 'empty');
    }
});

test('whoever does not look at the barrels pays for it, but only once in front of the jury', () => {
    const blind = (toast) => knows(0.5, Infinity)(toast);
    for (const id of IDS) {
        const [good, rude] = [drink(planOf(id), knows()), drink(planOf(id), blind)];
        assert.equal(rude.toast.faults.custom, 1, id);
        assert.ok(rude.news.includes('missed') && rude.toast.done);
        const lost = rude.toast.clock - good.toast.clock;
        assert.ok(lost > 0.3 && lost < 1.9, `${id}: ${lost}`);
    }
});

test('a B that nobody has asked for costs a little, and is no custom', () => {
    const tooSoon = drink(planOf('hinnerk'), (toast) => { const [a, b] = knows()(toast); return [a, b || (toast.does === DOES.DRINK && toast.age > 0.1 && toast.age < 0.2)]; });
    assert.equal(tooSoon.news.filter((each) => each === 'fumble').length, 1);
    assert.equal(tooSoon.toast.kept, 1, 'there is still time to do it properly');
    assert.equal(tooSoon.toast.mistakes, 0, 'nobody writes that down');
    assert.ok(Math.abs(tooSoon.toast.clock - drink(planOf('hinnerk'), knows()).toast.clock - FUMBLE) < 0.05);
});

test('Lan counts to four: B on the fourth beat, and not on the third', () => {
    const at = (when) => drink(planOf('lan'), (toast) => (toast.does === DOES.CLINK ? [true, toast.age >= when && toast.age < when + 0.05] : knows()(toast)));
    const beats = CUSTOMS.tumbler.counts;
    assert.deepEqual(at(beats[3]).news.filter((each) => each === 'beat').length, 4);
    for (const off of [-0.1, 0, 0.15]) assert.equal(at(beats[3] + off).toast.faults.custom, 0, `${off} s off the beat`);
    assert.ok(at(beats[2]).news.includes('fumble'));
    assert.equal(at(beats[2]).toast.faults.custom, 1);
    assert.ok(at(beats[3] - 0.1).toast.clock < at(beats[3] + 0.15).toast.clock, 'whoever feels it drinks sooner');
});

test('a masu wants both hands; with one it takes four times as long', () => {
    const one = drink(planOf('tanaka'), (toast) => { const [a] = knows()(toast); return [a, false]; });
    const two = drink(planOf('tanaka'), knows());
    assert.ok(one.toast.clock > two.toast.clock + 2.5 && one.toast.done, `${one.toast.clock} ${two.toast.clock}`);
    assert.equal(two.toast.kept, 1);
});

test('the aquavit is not over before somebody has looked up', () => {
    const { news, toast } = drink(planOf('astrid'), knows());
    assert.deepEqual(news.slice(-4), ['look', 'gold', 'custom', 'empty']);
    const faster = drink(planOf('astrid'), knows(0.5, 0.1));
    assert.ok(faster.toast.clock < toast.clock - 0.05, 'and the clock runs until then');
});

test('no golden moment is shorter than a slow thumb, and drink makes it shorter', () => {
    for (const [name, { moments, after, lasts, early }] of Object.entries(CUSTOMS)) {
        for (const each of [...moments, after, lasts ? { lasts: lasts + early } : null].filter(Boolean)) {
            assert.ok(each.lasts * patience(bodyAt(0.8).technique) > 0.28, name);
            assert.ok(each.lasts * patience(bodyAt(1.6).technique) < each.lasts * patience(bodyAt(0.4).technique));
        }
    }
});

// --- A whole table ---------------------------------------------------------------------------------

test('one toast each, then it is the next one, five times round', () => {
    const order = [];
    const heads = new Set();
    const runner = evening(['sepp', 'alois', 'wastl'], { watch: (_, run) => { if (run.phase === 'TOAST' && order.length === run.turn) { order.push(run.current); heads.add(run.headline); } } });
    assert.equal(runner.phase, 'FINISHED');
    assert.deepEqual(order, Array.from({ length: 15 }, (_, i) => i % 3));
    assert.ok(heads.has('P0  1/5') && heads.has('P2  5/5'));
    runner.outcomes.forEach(({ value, toasts, mistakes }) => {
        assert.deepEqual(toasts.map(({ guest }) => guest).sort(), IDS);
        assert.ok(Math.abs(value - toasts.reduce((sum, { seconds }) => sum + seconds, 0)) < 0.01);
        assert.equal(mistakes, stainsOf(toasts.reduce((sum, { early, wrong, custom }) => sum + early + wrong + custom, 0)));
    });
    assert.deepEqual(runner.results.map(({ promille_added: added }) => added), [0.3, 0.15, 0.3], 'five small ones; an iron liver keeps half');
});

test('somebody alone plays as well, so do four, and it does not take all evening', () => {
    const alone = evening(['gretl']);
    assert.equal(alone.results.length, 1);
    assert.ok(alone.took < 60, `${alone.took} s`);
    const four = evening(['gretl', 'hias', 'korbi', 'toni']);
    assert.equal(four.results.length, 4);
    assert.ok(four.took < 190, `${four.took} s`);
});

test('of a whole table only the fastest one can have set the record', () => {
    const submitted = [];
    const runner = evening(['sepp', 'resi', 'wastl', 'alois'], { records: { get: () => null, submit: (_, entry) => { submitted.push(entry); return null; } } });
    assert.equal(submitted.length, 1);
    assert.equal(submitted[0].value, Math.min(...runner.outcomes.map(({ value }) => value)));
});

test('who is better is faster, and it does not matter where somebody sits', () => {
    const times = (level) => Array.from({ length: 16 }, (_, n) => evening([null, null, null, null], { levels: Array(4).fill(level), seed: n + 1 }).outcomes.map(({ value }) => value));
    const all = ['first', 'guest', 'regular', 'champion'].map(times);
    const [first, guest, regular, champion] = all.map((rounds) => mean(rounds.flat()));
    assert.ok(first > guest + 1 && guest > regular + 1 && regular > champion + 0.5, `${[first, guest, regular, champion]}`);
    const seats = [0, 1, 2, 3].map((i) => mean(all.flat().map((round) => round[i])));
    assert.ok(Math.max(...seats) - Math.min(...seats) < 1.6, `${seats}`);
    assert.ok(champion > tableFour.record, 'sober, not even a champion breaks the record every time');
});

test('the score falls with the seconds', () => {
    let last = 11;
    for (let s = 5; s < 60; s += 0.5) { assert.ok(scoreOf(s) <= last && scoreOf(s) >= 1 && scoreOf(s) <= 10); last = scoreOf(s); }
    assert.equal(scoreOf(9), 10);
    assert.ok(scoreOf(tableFour.record) >= 9 && scoreOf(18) > 4.5 && scoreOf(18) < 6 && scoreOf(28) < 3);
    assert.deepEqual([0, 1, 2, 3, 6, 20].map(stainsOf), [0, 1, 1, 2, 3, 3], 'the jury does not count everything twice');
});

test('the band stops before anybody calls, always at the end of a bar, and goes on where it has stopped', () => {
    const log = [];
    const musicPlayer = {
        currentTrackId: null, getTrack: (id) => ({ id }), getCurrentBeat: () => 0, getNotes: () => null,
        stop() { if (this.currentTrackId) log.push('stop'); this.currentTrackId = null; },
        playTrack(track, _, options) { this.currentTrackId = track.id; if (options) log.push(options.startAtBeat); }
    };
    let silent = 0;
    const phases = [];
    evening(['sepp', 'resi'], {
        musicPlayer,
        watch: (_, run) => {
            if (phases.at(-1) !== run.phase) phases.push(run.phase);
            if (run.phase !== 'TOAST') return;
            silent++;
            assert.equal(musicPlayer.currentTrackId, null, 'music while they are lurking');
        }
    });
    assert.ok(silent > 1000);
    const beats = log.filter((each) => each !== 'stop');
    assert.equal(beats.length, 11, 'once for the start, and after every toast');
    assert.ok(beats.every((beat) => beat % 3 === 0));
    assert.ok(new Set(beats).size > 6, 'and not the same line every time');
    assert.deepEqual(phases.slice(0, 5), ['COMES', 'RITUAL', 'SWAY', 'TOAST', 'DOWN']);
});

test('everybody is greeted once, those who wait shout from the third round on, and somebody alone hears nobody', () => {
    const [greeted, shouted, alone, late] = [new Set(), [], [], []];
    evening(['alois', 'girgl', 'resi'], { seed: 6, levels: ['first', 'first', 'first'], watch: (_, run) => {
        if (run.phase === 'SWAY' && run.welcome) greeted.add(run.welcome.join(' '));
        if (run.prompt && shouted.at(-1)?.prompt !== run.prompt) shouted.push({ prompt: run.prompt, round: run.round });
        if (run.prompt?.says === TIPS.lage && run.toast?.moment) late.push(run.turn);
    } });
    evening(['alois'], { watch: (_, run) => { if (run.prompt) alone.push(run.prompt); } });
    assert.deepEqual([...greeted].sort(), ['alois', 'girgl', 'resi'].map((look) => WELCOMES[look].join(' ')).sort());
    const [sides, tips] = [shouted.filter(({ prompt }) => ['LEFT!', 'RIGHT!'].includes(prompt.says)), shouted.filter(({ prompt }) => Object.values(TIPS).includes(prompt.says))];
    assert.equal(sides.length, 9, 'three rounds, three players');
    assert.ok(sides.every(({ round }) => round >= 2) && tips.length > 1);
    assert.equal(alone.length, 0);
    assert.deepEqual(late, [], 'nobody says "not yet" when it is time');
});

test('every round the band is a little faster', () => {
    const paces = new Set();
    evening(['sepp'], { watch: (_, run) => paces.add(run.pace) });
    const list = [...paces];
    assert.equal(list.length, ROUNDS);
    assert.ok(list.every((pace, i) => !i || pace > list[i - 1]) && list[0] === 1 && list.at(-1) < 1.2);
});

test('whoever trains a second time does not have to see a ritual again', () => {
    const run = tableFour.createRun({ player: { look: 'sepp', name: 'SEPP' }, synth: null, say() {}, again: true });
    run.begin();
    assert.equal(run.ritual, null);
    run.destroy();
});

// --- What there is to read and to see ------------------------------------------------------------

test('everything they say fits: on the mats, in the bubbles, and on the sign', () => {
    const wide = (text, font) => textWidth(text, font);
    for (const guest of GUESTS) {
        assert.ok(VESSELS[guest.vessel], guest.vessel);
        assert.ok(guest.voice.length >= 1 && guest.look.coat, guest.id);
        for (const word of [guest.word, guest.twin[0]]) {
            for (const line of linesOf(word)) assert.ok(wide(line, 'bold 8px monospace') <= 72, line);
            assert.ok(wide(word, 'bold 12px monospace') <= 296, word);
        }
        for (const tongue of [guest.tongue, guest.twin[1]]) assert.ok(wide(`THAT IS ${tongue}!`, 'bold 8px monospace') <= 114, tongue);
        for (const line of SIGNS[guest.vessel]) assert.ok(wide(line, 'bold 8px monospace') <= 114, line);
        for (const line of [...guest.feint.says, ...SAYS[guest.id], guest.hint]) assert.ok(wide(line, 'bold 8px monospace') <= 130, line);
    }
    assert.deepEqual(Object.keys(WELCOMES).sort(), LOOKS.map(({ id }) => id).sort(), 'one for everybody');
    for (const [who, line] of Object.values(WELCOMES)) assert.ok(guestBy(who) && wide(line, 'bold 8px monospace') <= 136, line);
    for (const answers of Object.values(ANSWERS)) for (const [who, line] of Object.entries(answers)) assert.ok(guestBy(who) && wide(line, 'bold 8px monospace') <= 130, line);
    for (const { vessel } of GUESTS) assert.ok(wide(TIPS[vessel], '6px monospace') <= 70, vessel);
    for (const [names, how] of Object.values(LABELS)) {
        for (const line of names) assert.ok(wide(line, 'bold 8px monospace') <= 46, line);
        for (const line of how) assert.ok(wide(line, '6px monospace') <= 46, line);
    }
    for (const { text } of tableFour.rules) assert.ok(wide(text, '7px monospace') <= 124, text);
});

test('every moment can be painted, for every figure, in whole pixels', SLOW, () => {
    const paint = {
        font: '', textAlign: '', globalAlpha: 1, save() {}, restore() {}, translate(x, y) { assert.ok(Number.isInteger(x) && Number.isInteger(y)); },
        scale() {}, rotate() {}, beginPath() {}, moveTo() {}, lineTo() {}, arc() {}, fill() {}, rect() {}, clip() {}, clearRect() {}, fillText() {},
        drawImage(_, ...at) { assert.ok(at.every(Number.isInteger), `${at}`); },
        set fillStyle(value) { assert.equal(typeof value, 'string'); assert.ok(!value.startsWith('rgba'), 'nothing is see-through'); },
        fillRect(...at) { assert.ok(at.every(Number.isInteger), `${at}`); }
    };
    globalThis.document ??= { createElement: () => ({ getContext: () => paint }) };
    const seen = new Set();
    for (let i = 0; i < LOOKS.length; i += 4) {
        let frame = 0;
        evening(LOOKS.slice(i, i + 4).map(({ id }) => id), {
            levels: ['first', 'first', 'champion', 'first'], seed: 2 + i, promille: 0.4 * i / 4,
            watch: (_, run) => {
                if (frame === 0) run.tent = { doing: 'watch', act: null, light: null, drawBack() {}, drawFront() {}, update() {}, react() {}, pulse() {}, hum: { stop() {}, setHeat() {} } };
                const { toast } = run;
                if (frame++ % 7 && !(toast?.moment && frame % 2)) return;
                seen.add(run.phase).add(toast?.does).add(toast?.feint?.how).add(toast?.moment?.word).add(toast?.result && `${toast.plan.guest.id} ${toast.result.what}`);
                if (toast?.hands === 1 && toast.custom.hands === 2) seen.add('corner');
                if (run.last?.met) seen.add('met');
                if (run.prompt) seen.add('prompt');
                if (run.shamed) seen.add('shamed');
                run.render(paint);
            }
        });
    }
    for (const what of ['COMES', 'RITUAL', 'SWAY', 'DOWN', ...Object.values(DOES).filter((does) => does !== 'DONE'), 'shamed', 'corner', 'met', 'honk', 'mumbles', 'prompt', 'KORN!', 'DÔ!', 'STOP!', 'BLUBB!', 'LOOK!', ...IDS.flatMap((id) => [`${id} custom`, `${id} missed`]), 'hat', 'counts', 'speech', 'hums', 'polishes']) assert.ok(seen.has(what), what);
});
