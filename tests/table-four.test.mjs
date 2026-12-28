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
import { GUESTS, guestBy } from '../js/disciplines/table-four/guests.js';
import tableFour from '../js/disciplines/table-four/index.js';
import { linesOf } from '../js/disciplines/table-four/hud.js';
import { SAYS, scoreOf } from '../js/disciplines/table-four/TableFourRun.js';
import Toast, { DOES, EARLY, LOST, PATIENCE } from '../js/disciplines/table-four/Toast.js';
import { seeded } from './bots.mjs';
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
                assert.ok(guestBy(feint.who).feint.says.includes(feint.says));
                assert.ok(feint.at >= (plan.feints[i - 1]?.until ?? 0) && feint.until < plan.callsAt - 0.45, 'one after the other, and then a moment of peace');
            });
            assert.ok(plan.callsAt >= 0.85 && plan.callsAt < 7, `${plan.callsAt}`);
        }
        assert.equal(seen.size, most - least + 1, `round ${round}`);
    }
});

// --- One toast -----------------------------------------------------------------------------------

const planOf = (more = {}) => ({ ...toastFor({ guest: 'tanaka', round: 0, side: 0 }, seeded(5)), feints: [], callsAt: 1, ...more });
/** Plays one toast: `hands(toast)` says what is down. */
function drink(plan, hands, { promille = 0, dt = DT, limit = 40 } = {}) {
    const toast = new Toast(plan, { promille });
    const news = [];
    for (let t = 0; t < limit && !toast.done; t += dt) news.push(...toast.update(dt, hands(toast)));
    return { toast, news };
}
const knows = (after = 0.5) => (toast) => [(toast.does === DOES.CALL && toast.age >= after && toast.plan.side === 0) || [DOES.CLINK, DOES.DRINK].includes(toast.does), toast.does === DOES.CALL && toast.age >= after && toast.plan.side === 1];

test('the clock runs from the call to the empty glass, and not a moment longer', () => {
    const { toast, news } = drink(planOf(), knows());
    assert.deepEqual(news, ['call', 'right', 'clink', 'lifts', 'empty']);
    assert.equal(toast.mistakes, 0);
    assert.ok(Math.abs(toast.reacted - 0.5) < 0.05);
    assert.ok(Math.abs(toast.clock - (0.5 + 0.3 + toast.plan.guest.takes)) < 0.1, `${toast.clock}`);
    const later = drink(planOf({ callsAt: 4 }), knows());
    assert.ok(Math.abs(later.toast.clock - toast.clock) < 0.04, 'waiting costs nothing');
    const slower = drink(planOf(), knows(), { dt: 1 / 30 });
    assert.ok(Math.abs(slower.toast.clock - toast.clock) < 0.12, 'at any frame rate');
});

test('whoever answers with A and keeps it down drinks at once, whoever answers with B has to change thumbs', () => {
    const holds = drink(planOf(), (toast) => [toast.does !== DOES.LURK && (toast.does !== DOES.CALL || toast.age > 0.3), false]);
    assert.ok(holds.news.includes('lifts'));
    const forgets = drink(planOf(), (toast) => [toast.does === DOES.CALL && toast.age > 0.3, false], { limit: 6 });
    assert.equal(forgets.toast.left, 1, 'it does not drink itself');
    const other = drink(planOf({ side: 1, mats: planOf().mats.toReversed() }), knows());
    assert.equal(other.toast.mistakes, 0);
});

test('an answer before the question is on the clock at once, but not twice for the same excitement', () => {
    const twitchy = (at) => (toast) => (toast.does === DOES.LURK ? [at.some((when) => Math.abs(toast.quiet - when) < 0.02), false] : knows()(toast));
    const good = drink(planOf(), knows()).toast.clock;
    const once = drink(planOf(), twitchy([0.4]));
    assert.equal(once.toast.faults.early, 1);
    assert.ok(Math.abs(once.toast.clock - good - EARLY) < 0.05);
    assert.equal(drink(planOf(), twitchy([0.2, 0.3, 0.4])).toast.faults.early, 1);
    assert.equal(drink(planOf(), twitchy([0.1, 0.85])).toast.faults.early, 2);
    const thumbStillDown = drink(planOf(), (toast) => (toast.does === DOES.LURK ? [toast.quiet < 0.5, false] : knows()(toast)));
    assert.equal(thumbStillDown.toast.faults.early, 0, 'a button from before does not count');
});

test('another language costs as much as it takes the neighbour to whisper the right one', () => {
    const good = drink(planOf(), knows()).toast.clock;
    const wrong = drink(planOf(), (toast) => (toast.does === DOES.CALL ? [false, toast.age >= 0.5] : knows()(toast)));
    assert.deepEqual(wrong.news.slice(0, 3), ['call', 'wrong', 'clink']);
    assert.ok(Math.abs(wrong.toast.clock - good - LOST) < 0.06);
    const both = drink(planOf(), (toast) => (toast.does === DOES.CALL ? [toast.age >= 0.5, toast.age >= 0.5] : knows()(toast)));
    assert.equal(both.toast.faults.wrong, 1, 'both at once is no language at all');
    const silent = drink(planOf(), (toast) => (toast.does === DOES.CALL ? [false, false] : knows()(toast)));
    assert.equal(silent.toast.faults.slow, 1);
    assert.ok(silent.toast.clock > PATIENCE);
});

test('nobody gets rid of a toast by hammering', () => {
    const hammer = (toast) => { const on = Math.floor((toast.quiet + toast.clock) * 9) % 2 === 0; return [on, false]; };
    const sum = (hands) => { let all = 0; for (let seed = 1; seed <= 60; seed++) all += drink(toastFor({ guest: IDS[seed % 5], round: seed % 5, side: seed % 2 }, seeded(seed)), hands).toast.clock; return all / 60; };
    const [hammers, waits] = [sum(hammer), sum(knows(0.9))];
    assert.ok(hammers > waits + 2, `${hammers} ${waits}`);
});

test('a glass that has been put down half full stays half full, and somebody who has had some drinks faster', () => {
    const pauses = drink(planOf(), (toast) => (toast.does === DOES.DRINK ? [Math.floor(toast.age * 4) % 2 === 0, false] : knows()(toast)));
    const goes = drink(planOf(), knows());
    assert.ok(pauses.toast.clock > goes.toast.clock + 0.9);
    assert.ok(drink(planOf(), knows(), { promille: 1 }).toast.clock < goes.toast.clock - 0.3);
    const never = drink(planOf(), (toast) => (toast.does === DOES.DRINK ? [false, false] : knows()(toast)));
    assert.ok(never.toast.done, 'then the hen has it');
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
        assert.equal(mistakes, toasts.reduce((sum, { early, wrong }) => sum + early + wrong, 0));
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
    assert.ok(scoreOf(tableFour.record) >= 9 && scoreOf(16) > 5 && scoreOf(16) < 6.5 && scoreOf(26) < 3);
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
        for (const line of [...guest.feint.says, ...SAYS[guest.id]]) assert.ok(wide(line, 'bold 8px monospace') <= 130, line);
    }
    for (const { text } of tableFour.rules) assert.ok(wide(text, '7px monospace') <= 124, text);
});

test('every moment can be painted, for every figure, in whole pixels', () => {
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
                if (frame++ % 7) return;
                seen.add(run.phase).add(run.toast?.does).add(run.toast?.feint?.how);
                if (run.shamed) seen.add('shamed');
                run.render(paint);
            }
        });
    }
    for (const what of ['COMES', 'RITUAL', 'SWAY', 'DOWN', ...Object.values(DOES).filter((does) => does !== 'DONE'), 'shamed', 'hat', 'counts', 'speech', 'hums', 'polishes']) assert.ok(seen.has(what), what);
});
