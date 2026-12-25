/**
 * The guests at the front tables of the opening ceremony: still before the keg is tapped,
 * swaying to the waltz afterwards, and toasting on the downbeat.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import SchunkelCrowd, { GUESTS, TOAST_BEATS, swayOffset, toastPose } from '../js/shared/tent/SchunkelCrowd.js';

const FRAME = 1 / 60;
const BPM = 170;

/** A repeatable stand-in for Math.random. */
function dice(seed = 7) {
    let state = seed;
    return () => {
        state = (state * 48271) % 2147483647;
        return state / 2147483647;
    };
}

/** A canvas context that notes every pixel and rejects a colour that does not exist. */
function recorder() {
    const ops = [];
    let fill = '#000000';
    return {
        ops,
        set fillStyle(value) {
            assert.ok(typeof value === 'string', 'a sprite uses a letter without a colour');
            fill = value;
        },
        get fillStyle() { return fill; },
        fillRect: (x, y, w, h) => ops.push(`${fill} ${x},${y},${w},${h}`),
        save() {}, restore() {}, beginPath() {}, rect() {}, clip() {},
        font: '', textAlign: 'left'
    };
}

const picture = (crowd, beat) => {
    const ctx = recorder();
    crowd.draw(ctx, { beat });
    return ctx.ops.join(';');
};

const standing = (crowd) => GUESTS.map((_, i) => i).filter((i) => crowd.toasts[i]);

/** Runs the waltz for a while and calls back after every frame. */
function dance(crowd, seconds, onFrame = () => {}, from = 0) {
    for (let t = 0; t < seconds; t += FRAME) {
        const beat = (from + (t * BPM) / 60) % 192; // the waltz starts over after 192 beats
        crowd.update(FRAME, { beat, bpm: BPM });
        onFrame(beat);
    }
}

test('before the keg is tapped the guests sit still', () => {
    const crowd = new SchunkelCrowd(dice());
    dance(crowd, 20, () => assert.deepEqual(standing(crowd), []));
    assert.equal(picture(crowd, 0), picture(crowd, 3), 'they sway before the tap');
});

test('afterwards they sway to the side on every downbeat, left and right in turn', () => {
    assert.deepEqual([0, 3, 6].map((beat) => swayOffset(beat, 2)), [2, -2, 2]);
    assert.equal(swayOffset(1.5, 2), 0);
    assert.deepEqual([0, 3].map((beat) => swayOffset(beat, 1, Math.PI)), [-1, 1], 'the bench behind');

    const crowd = new SchunkelCrowd(dice());
    crowd.cheer();
    crowd.toasts = GUESTS.map(() => null);
    assert.notEqual(picture(crowd, 0), picture(crowd, 3));
    assert.equal(picture(crowd, 0), picture(crowd, 6));
});

test('a toast rises, holds the mug high and sits down again', () => {
    assert.equal(toastPose(-0.1), null);
    assert.deepEqual(toastPose(0.2), { up: 0.5, mug: 'chest' });
    assert.deepEqual(toastPose(0.7), { up: 1, mug: 'chest' });
    assert.deepEqual(toastPose(3), { up: 1, mug: 'high' });
    assert.deepEqual(toastPose(TOAST_BEATS - 0.2), { up: 0.5, mug: 'chest' });
    assert.equal(toastPose(TOAST_BEATS), null);
});

test('the tap brings everybody to their feet, and they sit down as the waltz begins', () => {
    const crowd = new SchunkelCrowd(dice());
    crowd.cheer();
    assert.equal(standing(crowd).length, GUESTS.length);
    for (let t = 0; t < 3.2; t += FRAME) crowd.update(FRAME, {}); // the Tusch, no music
    assert.deepEqual(standing(crowd), []);
});

test('later toasts start on a downbeat, never more than three and only a clink side by side', () => {
    const crowd = new SchunkelCrowd(dice());
    crowd.cheer();
    for (let t = 0; t < 3.2; t += FRAME) crowd.update(FRAME, {});

    let before = new Set();
    let bar = 0;
    let started = 0;
    let clinks = 0;
    let groups = 0;
    dance(crowd, 180, (beat) => {
        const now = new Set(standing(crowd));
        const newcomers = [...now].filter((i) => !before.has(i));
        const barNow = Math.floor(beat / 3);
        if (newcomers.length) assert.notEqual(barNow, bar, `a toast in the middle of a bar at beat ${beat}`);
        started += newcomers.length;
        if (newcomers.length === 3) groups++;
        bar = barNow;
        before = now;

        assert.ok(now.size <= 3, `${now.size} guests standing`);
        for (const i of now) {
            for (const j of crowd.neighbours(i)) {
                if (now.has(j)) {
                    assert.ok(crowd.toasts[i].clink && crowd.toasts[j].clink, 'neighbours up without clinking');
                    clinks++;
                }
            }
        }
    });
    assert.ok(started > 40 && started < 200, `${started} toasts in three minutes`);
    assert.ok(clinks > 0, 'nobody ever clinked');
    assert.ok(groups >= 5, `${groups} group toasts at new phrases`);
});

test('every guest can be drawn in every pose without a missing colour', () => {
    const crowd = new SchunkelCrowd(dice());
    crowd.cheer();
    for (const side of [1, -1]) {
        for (const clink of [false, true]) {
            for (const age of [0.2, 0.7, 2.8, 3]) {
                crowd.toasts = GUESTS.map(() => ({ age, length: TOAST_BEATS, side, clink, shout: true }));
                for (const beat of [0, 1.5, 3]) picture(crowd, beat);
            }
        }
    }
});
