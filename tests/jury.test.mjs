import { test } from 'node:test';
import assert from 'node:assert/strict';
import { direct, HOLD, levelOf, REVEAL_AT, thinkingCues, VARIANTS } from '../js/shared/judges/director.js';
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
                        assert.ok(pixels(back) > 800 && pixels(front) > 100, `${key}: half a judge`);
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

test('each judge thinks in two ways and reacts to every level in their own way', () => {
    for (const id of IDS) {
        const judge = { id, score: 7, trick: null };
        assert.notEqual(picture(id, direct(judge, 0.8, null, 0).pose), picture(id, direct(judge, 0.8, null, 1).pose));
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

test('every thinking sound exists', () => {
    for (const id of IDS) {
        for (let variant = 0; variant < VARIANTS; variant++) {
            for (const cue of thinkingCues(id, variant)) {
                assert.equal(typeof sounds[cue.sound], 'function', cue.sound);
                assert.ok(cue.at < REVEAL_AT[IDS.indexOf(id)], `${id}: ${cue.sound} comes after the card`);
            }
        }
    }
});
