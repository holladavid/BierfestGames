import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    direct, glanceOf, HOLD, levelOf, PACES, reactionCues, REVEAL_AT, thinkingCues, VARIANTS
} from '../js/shared/judges/director.js';
import { LINES, lineFor } from '../js/shared/judges/lines.js';
import { landsAt, strikerValue, wrap } from '../js/shared/judges/stage.js';
import { PERKS } from '../js/shared/athlete/perks.js';
import ScoringScreen from '../js/ui/ScoringScreen.js';
import * as sounds from '../js/shared/judges/sounds.js';
import { drawClara } from '../js/shared/judges/clara.js';
import { drawDieter } from '../js/shared/judges/dieter.js';
import { drawSvetlana } from '../js/shared/judges/svetlana.js';

const DRAW = { clara: drawClara, dieter: drawDieter, svetlana: drawSvetlana };
const IDS = Object.keys(DRAW);
const TRICKS = { clara: ['fart'], dieter: ['regular'], svetlana: ['charmer', 'yodel'] };
const SCORES = [10, 8.6, 6, 4, 1]; // one for every level

const pixels = (picture) => picture.filter(Boolean).length;
const picture = (id, pose) => {
    const { back, front } = DRAW[id](pose);
    return Buffer.concat([Buffer.from(back), Buffer.from(front)]).toString('base64');
};

/** Every pose a judge takes, sampled through thinking, the card and the reaction. */
function poses(id, score, trick, variant) {
    const revealedAt = REVEAL_AT[IDS.indexOf(id)];
    const list = [];
    for (let time = 0; time < revealedAt + HOLD + 3; time += 0.07) {
        list.push({ time, ...direct({ id, score, trick }, time, time < revealedAt ? null : revealedAt, variant) });
    }
    return list;
}

test('the levels follow the score', () => {
    assert.deepEqual([10, 9.5, 9.4, 8, 7.9, 5, 4.9, 3.5, 3.4, 0].map(levelOf),
        ['wild', 'wild', 'happy', 'happy', 'fair', 'fair', 'poor', 'poor', 'awful', 'awful']);
});

test('every pose the director asks for can be drawn', () => {
    const drawn = new Set();
    for (const id of IDS) {
        for (const trick of [null, ...TRICKS[id]]) {
            for (const score of SCORES) {
                for (let variant = 0; variant < VARIANTS; variant++) {
                    for (const { pose } of poses(id, score, trick, variant)) {
                        const key = id + JSON.stringify(pose);
                        if (drawn.has(key)) continue;
                        drawn.add(key);
                        const { back, front, card } = DRAW[id](pose);
                        // when Svetlana has fallen all the way, two heels and a fan are left of her
                        assert.ok((pose.fainted || pose.fall || pixels(back) > 800) && pixels(front) > 100, `${key}: half a judge`);
                        assert.equal(Boolean(card), Boolean(pose.card), key);
                    }
                }
            }
        }
    }
});

test('a card is held up first and lies on the desk afterwards', () => {
    for (const id of IDS) {
        for (const moment of poses(id, 7, null, 0)) {
            const age = moment.time - REVEAL_AT[IDS.indexOf(id)];
            assert.equal(moment.onDesk, age >= HOLD, `${id} at ${moment.time.toFixed(2)}`);
            if (age > 0.1 && age < HOLD) assert.ok(moment.pose.card, `${id} shows the card at age ${age.toFixed(2)}`);
            if (age < 0 || age >= HOLD) assert.ok(!moment.pose.card, `${id} has no card at age ${age.toFixed(2)}`);
        }
    }
});

test('each judge thinks in their own ways and reacts to every level in their own way', () => {
    for (const id of IDS) {
        const judge = { id, score: 7, trick: null };
        const ways = Array.from({ length: VARIANTS }, (_, variant) => picture(id, direct(judge, 0.8, null, variant).pose));
        assert.equal(new Set(ways).size, VARIANTS, id);
        const after = SCORES.map((score) => picture(id, direct({ ...judge, score }, 4, 0, 0).pose));
        assert.equal(new Set(after).size, SCORES.length, `${id}: two levels look alike`);
    }
});

test('a trick shows on the judge it is meant for', () => {
    for (const id of IDS) {
        for (const trick of TRICKS[id]) {
            const plain = direct({ id, score: 8.6, trick: null }, 3, 0, 0).pose;
            const swayed = direct({ id, score: 8.6, trick }, 3, 0, 0).pose;
            assert.notEqual(picture(id, swayed), picture(id, plain), `${id}: ${trick}`);
        }
    }
});

test('every sound the director asks for exists, and thinking is over when the card is up', () => {
    for (const id of IDS) {
        for (let variant = 0; variant < VARIANTS; variant++) {
            for (const cue of thinkingCues(id, variant)) {
                assert.equal(typeof sounds[cue.sound], 'function', cue.sound);
                assert.ok(cue.at < REVEAL_AT[IDS.indexOf(id)], `${id}: ${cue.sound} comes after the card`);
            }
        }
        for (const level of ['wild', 'happy', 'fair', 'poor', 'awful']) {
            const cues = reactionCues(id, level);
            assert.ok(cues.length > 0, `${id}, ${level}: not a sound`);
            cues.forEach((cue) => assert.equal(typeof sounds[cue.sound], 'function', cue.sound));
        }
    }
});

test('the others look at a card that has just gone up, its owner does not', () => {
    const reveals = [2, 3.2, null];
    assert.deepEqual([0, 1, 2].map((seat) => glanceOf(seat, reveals, 2.5)), [null, 'l', 'l']);
    assert.deepEqual([0, 1, 2].map((seat) => glanceOf(seat, reveals, 3.5)), ['r', null, 'l']);
    assert.deepEqual([0, 1, 2].map((seat) => glanceOf(seat, reveals, 5)), [null, null, null]);
    const watching = direct({ id: 'svetlana', score: 6, trick: null }, 2.5, null, 0, 'l').pose;
    assert.deepEqual([watching.eyes, watching.gaze], ['open', 'l']);
});

test('their words fit into the bubbles, and an event can add its own', () => {
    const all = Object.values(LINES).flatMap((levels) => Object.values(levels).flat());
    const said = Object.values(PERKS).flatMap((perk) => Object.values(perk.says ?? {}));
    assert.equal(new Set(all).size, 45, 'three lines for every judge and level, none of them twice');
    for (const text of [...all, ...said]) {
        const lines = wrap(text);
        assert.ok(lines.length === 1 ? text.length <= 14 : lines.every((line) => line.length <= 20), text);
        assert.equal(lines.join(' '), text);
    }
    assert.equal(lineFor('clara', 'wild', 0, { clara: { wild: ['STEADY HANDS!'] } }), 'STEADY HANDS!');
    assert.equal(lineFor('clara', 'wild', 0.99, { clara: { wild: ['STEADY HANDS!'] } }), LINES.clara.wild.at(-1));
});

test('the puck stops exactly at the score, and the tent shoves it from there to the total', () => {
    for (const score of [0, 1.8, 7.7, 10]) {
        assert.equal(strikerValue(score, 0), 0);
        assert.ok(Math.abs(strikerValue(score, 2) - score) < 1e-9);
        const total = score === 0 ? 0.3 : score - 0.3;
        assert.ok(Math.abs(strikerValue(score, landsAt(score) + 0.1, total) - score) < 1e-9, 'first the jury, then the tent');
        assert.ok(Math.abs(strikerValue(score, landsAt(score, total), total) - total) < 1e-9);
    }
});

test('brisk is the same show in two thirds of the time', () => {
    const { full, brisk } = PACES;
    for (const { cards, total, tug } of [full, brisk]) {
        assert.ok(cards[0] < cards[1] && cards[1] < cards[2] && cards[2] + 0.6 < total);
        assert.ok(tug[0] < cards[0] && tug[1] > cards[2], 'the cards go up while the rope is pulled');
        assert.ok(tug[1] + 0.5 < total, 'time to fall over');
    }
    assert.ok(brisk.total < full.total * 0.67);
});

/** The whole screen, without a picture and without a sound. */
function openScreen(result, pressAt = Infinity) {
    const synth = new Proxy({}, { get: (_, key) => (key === 'ctx' ? null : () => {}) });
    const screen = new ScoringScreen({}, synth);
    screen.show({ mistakes: 0, tricks: {}, ...result }, false, { name: 'TEST' });
    const log = [];
    for (let frame = 0; frame < 60 * 9; frame++) {
        const before = [screen.revealedCount, screen.finalRevealed, screen.landed];
        screen.update(1 / 60, { isJustPressed: (key) => key === 'START' && frame === Math.round(pressAt * 60) });
        const after = [screen.revealedCount, screen.finalRevealed, screen.landed];
        if (String(before) !== String(after)) log.push([Number(screen.timer.toFixed(1)), ...after]);
    }
    return { screen, log };
}

test('three cards, the hammer, the bell: in that order, or all at once with a tap', () => {
    const { log, screen } = openScreen({ calculated_score: 10 });
    assert.deepEqual(log.map(([, ...state]) => state), [[1, false, false], [2, false, false], [3, false, false], [3, true, false], [3, true, true]]);
    assert.equal(screen.cues.length, 0, 'nothing is left to be played');
    assert.equal(screen.tent.act, 'party');

    const tapped = openScreen({ calculated_score: 2 }, 0.6);
    assert.deepEqual(tapped.log[0], [0.6, 3, true, false]);
    assert.ok(!tapped.screen.finished);
    assert.equal(tapped.screen.finalScore, tapped.screen.getFinalScore());
});

test('the tent falls silent when the judges are left', () => {
    const { screen } = openScreen({ calculated_score: 5 });
    let silent = false;
    screen.tent.hum = { setHeat() {}, stop() { silent = true; } };
    screen.leave();
    assert.ok(silent);
});
