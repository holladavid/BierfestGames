/**
 * The figures: enough of them, all different, every pose drawn.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LOOKS, MEN, WOMEN, suggestLook } from '../js/shared/athlete/looks.js';
import { drawFrontFigure } from '../js/shared/athlete/front.js';
import { QUIRKS } from '../js/shared/athlete/quirks.js';
import { composeSheet, SHEET_DATA } from '../js/shared/athlete/sideSheet.js';

const ids = (looks) => looks.map((look) => look.id);

/** One 48 px cell of a figure's sheet as colour strings ('' = see-through). */
function cell(look, frame) {
    const { pixels, palette, width } = composeSheet(look);
    const { x, y, w, h } = Object.values(SHEET_DATA.frames)[frame].frame;
    return Array.from({ length: w * h }, (_, i) => {
        const slot = pixels[(y + Math.floor(i / w)) * width + x + (i % w)];
        return slot ? String(palette[slot]) : '';
    });
}

test('eight per row, each with its own colour and its own head', () => {
    assert.equal(MEN.length, 8);
    assert.equal(WOMEN.length, 8);
    assert.equal(new Set(ids(LOOKS)).size, 16);
    for (const row of [MEN, WOMEN]) {
        assert.equal(new Set(row.map((look) => look.top)).size, row.length, 'two wear the same colour');
        const heads = row.map((look) => [look.style, look.hat, look.beard, look.glasses].join());
        assert.equal(new Set(heads).size, row.length, 'two have the same head');
    }
});

test('every figure has every pose, feet on the ground', () => {
    const tags = SHEET_DATA.meta.frameTags.map((tag) => tag.name);
    assert.deepEqual(tags, ['run', 'climb', 'idle', 'windup', 'strike', 'miss', 'triumph']);
    for (const look of LOOKS) {
        for (let frame = 0; frame < 12; frame++) {
            const pixels = cell(look, frame);
            assert.ok(pixels.slice(46 * 48).some(Boolean), `${look.id}: pose ${frame} floats`);
        }
        const { pixels, palette } = composeSheet(look);
        assert.ok(pixels.every((slot) => !slot || palette[slot]?.length === 3), `${look.id}: a colour is missing`);
    }
});

test('in one row no two figures look alike, standing or from the neck up', () => {
    const standing = SHEET_DATA.meta.frameTags.find((tag) => tag.name === 'idle').from;
    for (const row of [MEN, WOMEN]) {
        const drawn = row.map((look) => cell(look, standing));
        for (let a = 0; a < row.length; a++) {
            for (let b = a + 1; b < row.length; b++) {
                const differs = drawn[a].map((color, i) => color !== drawn[b][i]);
                const pair = `${row[a].id} and ${row[b].id}`;
                assert.ok(differs.filter(Boolean).length >= 80, `${pair} are too similar`);
                assert.ok(differs.slice(0, 22 * 48).filter(Boolean).length >= 20, `${pair} have too similar heads`);
            }
        }
    }
});

test('the next player is offered a free figure', () => {
    assert.equal(suggestLook([]).id, 'sepp');
    assert.equal(suggestLook(['sepp']).id, 'xaver');
    assert.equal(suggestLook(['vroni']).id, 'resi', 'after a woman, another woman');
    assert.equal(suggestLook(['sepp', 'vroni']).id, 'resi');

    const taken = [];
    for (let player = 0; player < 8; player++) taken.push(suggestLook(taken).id);
    assert.deepEqual(taken, ids(MEN), 'eight taps, eight different men');
    assert.equal(suggestLook(taken).body, 'dirndl', 'the row is full, so the other one');
    assert.equal(suggestLook(ids(LOOKS).slice(0, 15)).id, LOOKS[15].id);
});

/** Notes every rectangle the front view draws, in its own layout (feet at y = 172, middle x = 158). */
function recorder() {
    const boxes = [];
    let fill = '';
    return {
        boxes, save() {}, restore() {}, translate() {}, font: '', textAlign: '',
        set fillStyle(value) { assert.equal(typeof value, 'string'); fill = value; },
        get fillStyle() { return fill; },
        fillRect(x, y, w, h) {
            assert.ok([x, y, w, h].every(Number.isFinite), 'a rectangle without a place');
            boxes.push({ x, y, w, h, fill });
        }
    };
}

test('everybody carries what their story is about, in every mood', () => {
    for (const look of LOOKS) {
        assert.ok(QUIRKS[look.id], `${look.id} has no trademark`);
        for (const mood of ['normal', 'asleep', 'choking', 'burpSwell', 'burpBlast', 'done']) {
            for (const arms of ['rest', 'hold']) {
                for (const time of [0, 0.31, 0.77]) {
                    const ctx = recorder();
                    drawFrontFigure(ctx, look, 158, 172, { mood, arms, time, belly: 4, lift: -6, tilt: 3 });
                    const [left, right] = [Math.min(...ctx.boxes.map((b) => b.x)), Math.max(...ctx.boxes.map((b) => b.x + b.w))];
                    assert.ok(left >= 158 - 44 && right <= 158 + 40, `${look.id} is too wide: ${left} to ${right}`);
                }
            }
        }
    }
});

test('no trademark is in the way of the hose', () => {
    for (const look of LOOKS) {
        const ctx = recorder();
        const at = {
            look, hx: 151, hy: 106, ty: 124, time: 0.4, tilt: 0, lift: 0, hands: true, rest: false,
            left: { x: 0, y: 0 }, knees: [0, 0], feet: [0, 0], crouch: 0, bloom: 0, act: {}
        };
        for (const layer of ['legs', 'body', 'front']) QUIRKS[look.id][layer]?.(ctx, at);
        for (const { x, y, w } of ctx.boxes) {
            assert.ok(x + w <= 173 || y > 130, `${look.id}: something at ${x},${y} covers the hose`);
        }
    }
});

test('nobody shares hair, hat, glasses, eyes and mouth with anybody else', () => {
    const faces = LOOKS.map((look) => [look.style, look.hat, look.glasses, look.eyes, look.mouth, look.beard].join());
    assert.equal(new Set(faces).size, LOOKS.length);
});
