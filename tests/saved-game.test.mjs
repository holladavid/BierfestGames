/**
 * The tab: whatever happens to the phone, the tournament goes on where it was. A whole evening is played here
 * twice, once in one go and once with an empty battery after every single step, and nobody may see a difference.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import SavedGame, { STAGES, STORAGE_KEY } from '../js/core/SavedGame.js';
import Tournament from '../js/core/Tournament.js';
import { DISCIPLINES } from '../js/disciplines/registry.js';
import { memory } from '../js/disciplines/fair-run/FairRun.js';

const SPONSORS = ['schaedel', 'karpfen', 'huber'].map((id) => ({ id, name: id, ui_accent: '#FFDB00', anthemData: { notes: Array(5000).fill(1) } }));
const LOOKS = ['vroni', 'xaver', 'resi', 'girgl', 'sepp', 'zenzi', 'korbi', 'mitzi'];
const people = (many) => LOOKS.slice(0, many).map((look, i) => ({ id: `p${i}`, name: look.toUpperCase(), look, sponsor: SPONSORS[i % 3], promille: 0 }));

function drawer(content = {}) {
    const data = { ...content };
    return { data, getItem: (key) => data[key] ?? null, setItem: (key, value) => { data[key] = value; }, removeItem: (key) => { delete data[key]; } };
}
const tab = (storage, more = {}) => new SavedGame({ storage, disciplines: DISCIPLINES, sponsors: () => SPONSORS, now: () => 1e12, ...more });

/** What a run comes to: always the same for the same player and event, and nothing round. */
const outcomeOf = (event) => (player, i) => ({
    discipline_id: event.id, player_id: player.id, player_name: player.name, sponsor: player.sponsor, look: player.look,
    raw_value: 7.13 + ((player.id.charCodeAt(1) * 7 + event.id.length * 3 + i) % 11) * 1.37,
    calculated_score: 3 + ((player.id.charCodeAt(1) * 5 + event.id.length) % 13) * 0.5,
    promille_added: event.promille, mistakes: i, perk: null, tricks: { fart: 1 }, rating: 'X', details: 'Y'
});

/** Everything about a tournament that anybody could notice, as text. */
const seen = (t) => JSON.stringify([
    t.players, t.events.map(({ id }) => id), t.turns.map((turn) => turn.map(({ id }) => id)), t.waiting.map(({ id }) => id), t.history, t.results, t.pending,
    t.eventIndex, t.index, t.judged, t.juries, t.ropeExplained, t.hasBreak, t.turnName, t.isEventOver, t.leader, t.jury, t.standings()
], (key, value) => (key === 'sponsor' ? value?.id : value));

/** An evening from beginning to end. `between(tournament, stage)` gives the one it goes on with. */
function evening(many, events, between = (t) => t) {
    let t = new Tournament();
    const pages = [];
    const step = (stage) => { t = between(t, stage); pages.push(`${stage} ${seen(t)}`); };
    t.begin(people(many), events);
    for (;;) {
        while (!t.isEventOver) {
            step('turn');
            while (t.hasBreak) { // every second one has a drink
                const { drinker } = t;
                if (drinker.id.charCodeAt(1) % 2) t.drink(drinker);
                t.leaveBreak(drinker);
                step('turn');
            }
            if (t.eventIndex === 1 && t.index === 0) { t.skipPlayer(); continue; }
            t.activePlayer.introduced = true;
            t.recordRun(t.activePlayers.map(outcomeOf(t.event)));
            do {
                step('judges');
                t.juryMode();
                t.confirmScores(t.jury.map(({ calculated_score: score }) => ({ score: score + 0.3, judges: [{ id: 'dieter', score }], tent: 0.1 })));
            } while (t.pending);
        }
        step('standings');
        if (!t.hasNextEvent) break;
        t.nextEvent();
    }
    step('ceremony');
    return pages;
}

/** The place where two texts part. */
function differs(a = '', b = '') {
    let at = 0;
    while (at < a.length && a[at] === b[at]) at++;
    return `${a.slice(Math.max(0, at - 80), at + 60)} <> ${b.slice(Math.max(0, at - 80), at + 60)}`;
}

test('an evening with an empty battery after every step is the same evening', () => {
    for (const many of [1, 2, 3, 5, 8]) {
        const storage = drawer();
        const stages = new Set();
        const reopened = evening(many, DISCIPLINES, (t, stage) => {
            stages.add(stage);
            tab(storage).save(t, stage);
            const game = tab(storage).load();
            assert.equal(game.stage, stage);
            const next = new Tournament();
            next.resume(game.state);
            assert.ok(next.players[0] !== t.players[0], 'nothing is left of the old page');
            return next;
        });
        const once = evening(many, DISCIPLINES);
        assert.equal(reopened.length, once.length);
        // no deepEqual: a difference between two such long lines takes all the memory there is
        const other = once.findIndex((page, i) => page !== reopened[i]);
        assert.ok(other < 0, `step ${other}: ${differs(once[other], reopened[other])}`);
        assert.deepEqual([...stages].sort(), [...STAGES].sort());
    }
});

test('people are the same people wherever they are mentioned', () => {
    const storage = drawer();
    const t = new Tournament();
    t.begin(people(3), DISCIPLINES.filter(({ duel }) => duel));
    tab(storage).save(t, 'turn');
    const { state } = tab(storage).load();
    assert.ok(state.turns.flat().every((player) => state.players.includes(player) || player === state.events[0].opponent));
    assert.ok(state.waiting.every((player) => state.players.includes(player)));
    assert.ok(state.players[1].sponsor === SPONSORS[1], 'with the flag, the song and all');
    assert.ok(storage.data[STORAGE_KEY].length < 2000, 'but the song is not on the tab');
});

test('a long evening of eight fits on it', () => {
    const storage = drawer();
    let longest = 0;
    evening(8, DISCIPLINES, (t, stage) => { tab(storage).save(t, stage); longest = Math.max(longest, storage.data[STORAGE_KEY].length); return t; });
    assert.ok(longest < 60000, `${longest} characters`);
});

test('the course of the Fair Run is remembered, but only while it is being run', () => {
    const run = DISCIPLINES.at(-1);
    const before = memory.take();
    const kept = { seed: 4711, ghost: { look: 'vroni', name: 'VRONI', time: 91.4, splits: [12, 40], track: [[1, 'run', 0, 0]] }, field: ['vroni'] };
    memory.give(kept);
    const storage = drawer();
    const t = new Tournament();
    t.begin(people(2), [DISCIPLINES[0], run]);
    tab(storage).save(t, 'turn');
    assert.equal(tab(storage).load().memory, null);
    t.nextEvent();
    tab(storage).save(t, 'turn');
    memory.give(null);
    assert.equal(memory.take(), null);
    const game = tab(storage).load();
    game.state.events[1].memory.give(game.memory);
    assert.deepEqual(memory.take(), kept);
    for (const strange of [undefined, {}, { seed: 'x', field: [] }, { seed: 3 }]) {
        memory.give(strange);
        assert.equal(memory.take(), null);
    }
    memory.give(before);
});

test('once it is paid there is none', () => {
    const storage = drawer();
    const game = tab(storage);
    const nothing = () => game.load() === null && game.peek() === null && !game.isOpen;
    assert.ok(nothing());
    const t = new Tournament();
    t.begin(people(2), DISCIPLINES);
    game.save(t, 'turn');
    assert.ok(game.isOpen && game.peek());
    game.clear();
    assert.ok(nothing());
    assert.deepEqual(storage.data, {});
});

test('the title screen hears how far they are, and whether it is still the same evening', () => {
    const storage = drawer();
    const t = new Tournament();
    t.begin(people(4), DISCIPLINES);
    const said = [];
    evening(4, DISCIPLINES, (now, stage) => { tab(storage).save(now, stage); said.push(tab(storage).peek()); return now; });
    assert.deepEqual([said[0].number, said[0].over, said[0].next, said[0].event], [1, 0, ['VRONI'], 'CHUG SIPHON']);
    assert.deepEqual([said.at(-1).stage, said.at(-1).over, said.at(-1).next, said.at(-1).event], ['ceremony', 7, [], 'FAIR RUN']);
    for (let i = 1; i < said.length; i++) assert.ok(said[i].over >= said[i - 1].over);

    const hours = (n) => tab(storage, { now: () => 1e12 + n * 3600e3 }).peek().fresh;
    assert.deepEqual([0, 3, 11, 13, 200, -5].map(hours), [true, true, true, false, false, false]);
});

test('whatever is no tab is none, and nobody gets to see an error', () => {
    const storage = drawer();
    const t = new Tournament();
    t.begin(people(3), DISCIPLINES);
    t.recordRun([outcomeOf(t.event)(t.activePlayer, 0)]);
    tab(storage).save(t, 'judges');
    const good = storage.data[STORAGE_KEY];
    assert.ok(tab(storage).load());

    const broken = ['', '{', 'null', '7', '"x"', '[]', '{}', good.slice(0, -20)];
    const spoil = (change) => { const note = JSON.parse(good); change(note); broken.push(JSON.stringify(note)); };
    for (const key of Object.keys(JSON.parse(good))) {
        if (['juries', 'ropeExplained', 'encore', 'memory'].includes(key)) continue; // it goes without
        spoil((note) => { delete note[key]; });
        spoil((note) => { note[key] = 'x'; });
        if (key !== 'at') spoil((note) => { note[key] = -1; });
    }
    spoil((note) => { note.version = 2; });
    spoil((note) => { note.stage = 'bowling'; });
    spoil((note) => { note.stage = 'standings'; });
    spoil((note) => { note.events[0] = 'bowling'; });
    spoil((note) => { note.eventIndex = 9; });
    spoil((note) => { note.turns[0] = ['nobody']; });
    spoil((note) => { note.turns[0] = []; });
    spoil((note) => { note.index = 99; });
    spoil((note) => { note.judged = 1; });
    spoil((note) => { note.pending = []; });
    spoil((note) => { note.pending[0].calculated_score = null; });
    spoil((note) => { note.players[1].id = note.players[0].id; });
    spoil((note) => { note.players[0].look = 'elvis'; });
    spoil((note) => { note.players[0].promille = 'x'; });
    spoil((note) => { note.players[0].drinks = 40; });
    spoil((note) => { note.players = []; });
    for (const text of broken) {
        const game = tab(drawer({ [STORAGE_KEY]: text }));
        assert.ok(game.load() === null && game.peek() === null, text.slice(0, 300)); // no equal(): it would print all there is
    }
});

test('a sponsor who is gone is replaced, and a browser without a memory plays as ever', () => {
    const storage = drawer();
    const t = new Tournament();
    t.begin(people(2), DISCIPLINES);
    tab(storage).save(t, 'turn');
    const { state } = tab(storage, { sponsors: () => [SPONSORS[2]] }).load();
    assert.deepEqual(state.players.map(({ sponsor }) => sponsor.id), ['huber', 'huber']);

    const blocked = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); }, removeItem() { throw new Error('no'); } };
    for (const none of [blocked, null]) {
        const game = tab(none);
        game.save(t, 'turn');
        assert.ok(!game.isOpen && game.load() === null && game.peek() === null);
        game.clear();
    }
    const old = drawer({ [STORAGE_KEY]: 'from an hour ago' });
    old.setItem = () => { throw new Error('full'); };
    tab(old).save(t, 'turn');
    assert.deepEqual(old.data, {}, 'better none than an old one');
});
