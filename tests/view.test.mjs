/**
 * Wide screens: how much of the tent they show beside the stage, where the barrels are, and that
 * nobody in the wings is cut in two by the edge of the screen.
 */
import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_WING, STAGE, view, wingFor } from '../js/render/view.js';
import { neighbours } from '../js/shared/tent/Festzelt.js';
import { LOOKS } from '../js/shared/tent/SchunkelCrowd.js';

const BARREL = 19; // radius, frame and all
const show = (wing, { edge = 0, thumbs = false } = {}) => Object.assign(view, { wing, edge, thumbs });

afterEach(() => show(0));

test('the wings take what the screen has to spare, evenly on both sides', () => {
    for (const [name, width, height, wing] of [
        ['4:3', 1024, 768, 0], ['16:10', 1280, 800, 0], ['upright', 390, 844, 0], ['16:9', 1920, 1080, 17],
        ['phone 19.5:9', 844, 390, 56], ['phone 20:9 with the browser bar', 915, 350, 101], ['21:9', 2560, 1080, 77]
    ]) {
        assert.equal(wingFor(width, height), wing, name);
        const shown = (STAGE.width + 2 * wing) / STAGE.height;
        assert.ok(shown <= Math.max(width / height, 1.6), `${name}: wider than the screen`);
    }
    assert.equal(wingFor(5000, 500), MAX_WING, 'there is an end to the tent');
    for (const [w, h] of [[0, 0], [100, 0], [-5, 10], [NaN, 200]]) assert.equal(wingFor(w, h), 0, 'no room yet');
});

test('left, right and width follow the wing, the stage stays at 0 to 319', () => {
    show(0);
    assert.deepEqual([view.left, view.right, view.width], [0, 320, 320]);
    show(56);
    assert.deepEqual([view.left, view.right, view.width], [-56, 376, 432]);
});

test('the barrels: whole in the picture, mirrored, on a phone out at the thumbs', () => {
    for (let wing = 0; wing <= MAX_WING; wing++) {
        for (const thumbs of [true, false]) {
            for (const edge of thumbs ? [0, Math.min(wing, 25)] : [0]) {
                show(wing, { edge, thumbs });
                const { a, b } = view.buttons;
                const where = `wing ${wing}, edge ${edge}, ${thumbs ? 'phone' : 'monitor'}`;
                assert.equal(a, 320 - b, where);
                assert.ok(a - BARREL >= view.left + edge, `${where}: A is cut off or under the camera`);
                assert.ok(a <= 50 && b >= 270, `${where}: closer to the athlete than on a small screen`);
            }
        }
    }
    show(101, { thumbs: true });
    assert.ok(view.buttons.a < -60, 'under the thumb');
    show(101);
    assert.ok(view.buttons.a > 0, 'on a monitor still in sight while playing');
});

test('guests beside the stage are there as a whole, never two on one seat', () => {
    for (let wing = 0; wing <= MAX_WING; wing++) {
        const { guests, backs } = neighbours(wing);
        for (const { x, look } of guests) {
            const left = x < 0;
            assert.ok(left ? x >= -wing && x + 14 <= 0 : x >= 320 && x + 14 <= 320 + wing, `wing ${wing}: ${look} at ${x}`);
        }
        for (const row of ['front', 'rear']) {
            const xs = guests.filter((guest) => guest.row === row).map((guest) => guest.x).sort((p, q) => p - q);
            xs.slice(1).forEach((x, i) => assert.ok(x - xs[i] >= 15, `wing ${wing}, ${row}: ${xs[i]} and ${x}`));
        }
        backs.forEach(({ x }) => assert.ok(Math.abs(x < 0 ? x + wing : 320 + wing - x) >= 11, `wing ${wing}: a back at ${x}`));
    }
    assert.deepEqual(neighbours(0), { guests: [], backs: [] });
    assert.ok(neighbours(56).guests.length >= 8, 'a phone shows some more people');
});

test('every guest in the wings is somebody the crowd can draw, and nobody sits next to a twin', () => {
    const { guests } = neighbours(MAX_WING);
    guests.forEach(({ look }) => assert.ok(LOOKS[look], look));
    for (const row of ['front', 'rear']) {
        for (const side of [-1, 1]) {
            const looks = guests.filter((guest) => guest.row === row && Math.sign(guest.x) === side).map((guest) => guest.look);
            looks.slice(1).forEach((look, i) => assert.notEqual(look, looks[i], `${row}: two of ${look}`));
        }
    }
});
