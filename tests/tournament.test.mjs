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
    assert.ok(t.isLastPlayer);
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
