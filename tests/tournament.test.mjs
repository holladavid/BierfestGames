import { test } from 'node:test';
import assert from 'node:assert/strict';
import Tournament from '../js/core/Tournament.js';

const players = () => ['ANNA', 'BEN', 'CLEO'].map((name, i) => ({ id: i, name, promille: 9 }));
const run = (player, time = 5, score = 9) =>
    ({ player_id: player.id, player_name: player.name, raw_value: time, calculated_score: score, promille_added: 0.4 });

function turn(tournament, finalScore, time) {
    tournament.recordRun(run(tournament.activePlayer, time, finalScore));
    tournament.confirmScore(finalScore, []);
}

test('a new tournament starts sober', () => {
    const t = new Tournament();
    t.begin(players());
    assert.deepEqual(t.players.map((p) => p.promille), [0, 0, 0]);
});

test('judges see the promille from before the drink', () => {
    const t = new Tournament();
    t.begin(players());
    const result = t.recordRun(run(t.activePlayer));
    assert.equal(result.player_bac, 0);
    assert.equal(t.players[0].promille, 0.4);
});

test('a rematch keeps the promille and starts a fresh table', () => {
    const t = new Tournament();
    t.begin(players());
    [7, 8, 9].forEach((score) => turn(t, score));
    assert.ok(t.isEventOver);
    t.startEvent();
    assert.equal(t.results.length, 0);
    assert.equal(t.activePlayer.name, 'ANNA');
    assert.equal(t.players[0].promille, 0.4);
    assert.equal(t.recordRun(run(t.activePlayer)).player_bac, 0.4);
    assert.equal(t.players[0].promille, 0.8);
});

test('ranking: best score first, ties go to the faster run', () => {
    const t = new Tournament();
    t.begin(players());
    turn(t, 8.5, 6.0);
    turn(t, 9.5, 5.0);
    turn(t, 9.5, 4.5);
    assert.deepEqual(t.results.map((r) => r.player_name), ['CLEO', 'BEN', 'ANNA']);
    assert.equal(t.results[0].base_score, 9.5);
});

test('a skipped player gets no result and no promille', () => {
    const t = new Tournament();
    t.begin(players());
    turn(t, 8);
    t.skipPlayer();
    assert.equal(t.activePlayer.name, 'CLEO');
    assert.ok(t.isLastTurn);
    turn(t, 9);
    assert.ok(t.isEventOver);
    assert.deepEqual(t.results.map((r) => r.player_name), ['CLEO', 'ANNA']);
    assert.equal(t.players[1].promille, 0);
});

test('aborting drops every result, also the one being judged', () => {
    const t = new Tournament();
    t.begin(players());
    turn(t, 9);
    t.recordRun(run(t.activePlayer)); // aborted while the judges are still busy
    t.abortEvent();
    assert.deepEqual(t.results, []);
    assert.equal(t.pending, null);
    assert.ok(t.isEventOver);
    t.begin(t.players);
    assert.deepEqual(t.players.map((p) => p.promille), [0, 0, 0]);
});

const events = (...better) => better.map((direction, i) => ({ id: `e${i}`, metric: { better: direction } }));

function playEvent(tournament, scores, times = scores.map(() => 5)) {
    scores.forEach((score, i) => {
        if (score === null) tournament.skipPlayer();
        else turn(tournament, score, times[i]);
    });
}

const table = (tournament) => tournament.standings().map((row) => [row.player.name, row.total, row.wins]);

test('the overall table adds up all events; a tie goes to whoever won more of them', () => {
    const t = new Tournament();
    t.begin(players().slice(0, 2), events('lower', 'lower', 'lower'));
    playEvent(t, [9, 8]);
    assert.ok(t.hasNextEvent);
    t.nextEvent();
    playEvent(t, [8, 8.5]);
    t.nextEvent();
    playEvent(t, [8, 8.5]);
    assert.ok(!t.hasNextEvent);
    assert.equal(t.finishedEvents, 3);
    assert.deepEqual(table(t), [['BEN', 25, 2], ['ANNA', 25, 1]]);
    assert.deepEqual(t.standings()[0].scores, [8, 8.5, 8.5]);
    assert.deepEqual(t.standings()[0].won, [false, true, true]);
});

test('a rematch replaces that event and leaves the others alone', () => {
    const t = new Tournament();
    t.begin(players(), events('lower', 'lower'));
    playEvent(t, [9, 8, 7]);
    t.nextEvent();
    playEvent(t, [5, 6, 7]);
    t.startEvent();
    assert.equal(t.finishedEvents, 1, 'the old table is gone as soon as the rematch starts');
    playEvent(t, [6, 6, null]);
    assert.deepEqual(table(t), [['ANNA', 15, 2], ['BEN', 14, 0], ['CLEO', 7, 0]]);
});

test('where more is better, equal scores go to the higher value', () => {
    const t = new Tournament();
    t.begin(players(), events('higher'));
    playEvent(t, [9, 9, 9], [3.1, 4.2, 2.0]);
    assert.deepEqual(t.results.map((r) => r.player_name), ['BEN', 'ANNA', 'CLEO']);
});

test('restart plays all events again and keeps the promille', () => {
    const t = new Tournament();
    t.begin(players(), events('lower', 'lower'));
    playEvent(t, [9, 8, 7]);
    t.nextEvent();
    playEvent(t, [9, 8, 7]);
    t.restart();
    assert.equal(t.eventNumber, 1);
    assert.equal(t.finishedEvents, 0);
    assert.deepEqual(t.standings(), []);
    assert.equal(t.players[0].promille, 0.8);
});

test('whoever plays for the house is as sober on the tenth evening as on the first', () => {
    const opponent = { id: 'house', name: 'BURGL', house: true, promille: 0 };
    for (let evening = 0; evening < 10; evening++) {
        const t = new Tournament();
        t.begin(players().slice(0, 1), [{ id: 'cans', duel: true, opponent, promille: 0.4 }]);
        t.recordRun(t.activePlayers.map((player) => run(player)));
        assert.deepEqual(t.pending.map(({ player_bac: bac }) => bac), [0, 0]);
        assert.deepEqual([t.players[0].promille, opponent.promille], [0.4, 0]);
    }
});
