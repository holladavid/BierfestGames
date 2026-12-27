/**
 * The guests of the opening ceremony: at a real table with legs under it, still before the keg is
 * tapped, swaying to the waltz afterwards, and toasting on the downbeat. Some have habits.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { view } from '../js/render/view.js';
import SchunkelCrowd, { DRAUGHT, GUESTS, LOOKS, SHOUTS, TOAST_BEATS, shoutSpace, swayOffset, toastPose } from '../js/shared/tent/SchunkelCrowd.js';
import { drawLegs, edgeAt, floorAt, seatAt } from '../js/shared/tent/frontTable.js';
import { scarfLength } from '../js/shared/tent/regulars.js';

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
        save() {}, restore() {}, beginPath() {}, rect() {}, clip() {}, translate() {},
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
    assert.ok(groups >= 3, `${groups} group toasts at new phrases`);
});

test('a long toast: up, mug high, a good pull, foam on the lip, down', () => {
    const seen = [];
    for (let age = 0; age < DRAUGHT; age += 0.25) { const { mug, foam } = toastPose(age, DRAUGHT); const now = foam ? 'foam' : mug; if (seen.at(-1) !== now) seen.push(now); }
    assert.deepEqual(seen, ['chest', 'high', 'chest', 'mouth', 'foam', 'chest']);
    assert.equal(toastPose(DRAUGHT, DRAUGHT), null);
    const crowd = new SchunkelCrowd(dice());
    crowd.cheer();
    for (const age of [2, 4.7, 5.2, 5.8, 8, 9.5, 11]) {
        for (const shout of SHOUTS) {
            crowd.toasts = GUESTS.map((g, i) => ({ age, length: DRAUGHT, side: i % 2 ? 1 : -1, shout }));
            picture(crowd, 3);
        }
    }
});

test('they clap to the march, hold their breath, and are shocked, all with colours', () => {
    const crowd = new SchunkelCrowd(dice());
    for (const scene of [{ march: 0.1 }, { march: 1.7 }, { mood: 'hush' }, { mood: 'shock' }]) crowd.draw(recorder(), scene);
});

test('what is shouted has room between the posts, and most of them get up where one can see it', () => {
    const [wing, edge] = [view.wing, view.edge];
    for (const wide of [0, 23, 30, 56, 101]) {
        view.wing = wide;
        for (const x of [-60, 5, 90, 340]) {
            if (x < -wide || x > 320 + wide) continue;
            const [from, to] = shoutSpace(x);
            assert.ok(from >= -wide && to <= 320 + wide && (to < -14 || from > 334 || (from > 0 && to < 116)), `${x}: ${from} to ${to}`);
        }
    }
    Object.assign(view, { wing: 56, edge });
    const crowd = new SchunkelCrowd(dice());
    crowd.cheer();
    for (let t = 0; t < 3.2; t += FRAME) crowd.update(FRAME, {});
    let [close, all, before] = [0, 0, new Set()];
    dance(crowd, 120, () => {
        const now = new Set(standing(crowd));
        for (const i of now) if (!before.has(i)) { all++; if (crowd.guests[i].row === 'front' && !crowd.guests[i].shift) close++; }
        before = now;
    });
    assert.ok(close > all * 0.35, `${close} of ${all}`);
    view.wing = wing;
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

test('everybody at the front table has legs, and they stand on the floor below it', () => {
    for (const { row, x, seat, look } of GUESTS) {
        if (row !== 'front') continue;
        assert.equal(seat, seatAt(x), look);
        assert.ok(seat < edgeAt(x) && floorAt(x) - edgeAt(x) >= 14, 'no room for legs');
        for (const foot of [-1, 0, 1]) {
            const boxes = recorder();
            drawLegs(boxes, LOOKS[look], x, floorAt(x), foot);
            const bottoms = boxes.ops.map((op) => { const [, y, , h] = op.slice(op.lastIndexOf(' ') + 1).split(',').map(Number); return y + h; });
            assert.equal(Math.max(...bottoms), floorAt(x), `${look} floats`);
        }
    }
    // the table goes back as the floorboards do, a few pixels from seat to seat
    const seats = GUESTS.filter(({ row }) => row === 'front').map(({ seat }) => seat);
    seats.slice(1).forEach((seat, i) => assert.ok(seats[i] - seat >= 3 && seats[i] - seat <= 5));
});

test('whoever sleeps, knits or holds a balloon has no hand free, except when the keg is tapped', () => {
    const busy = GUESTS.map((guest, i) => (guest.busy ? i : -1)).filter((i) => i >= 0);
    assert.deepEqual(busy.map((i) => GUESTS[i].habit), ['sleeps', 'knits', 'child']);
    const crowd = new SchunkelCrowd(dice(3));
    crowd.cheer();
    for (const i of busy) assert.ok(crowd.toasts[i], 'the sleeper raises his mug without waking up');
    for (let t = 0; t < 3.2; t += FRAME) crowd.update(FRAME, {});
    dance(crowd, 90, () => { for (const i of busy) assert.equal(crowd.toasts[i], null); });
});

test('the scarf gets longer, but it does not climb the stage', () => {
    assert.ok(scarfLength(0) > 40, 'it reaches the dog, who sleeps on it');
    assert.ok(scarfLength(20) > scarfLength(5));
    assert.equal(scarfLength(500), scarfLength(5000));
});
