/**
 * Wide screens: how much of the tent they show beside the stage, where the barrels are, and that
 * nobody in the wings is cut in two by the edge of the screen.
 */
import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_WING, STAGE, view, wingFor } from '../js/render/view.js';
import { neighbours } from '../js/shared/tent/Festzelt.js';
import SchunkelCrowd, { GUESTS, LOOKS, guestsBeside } from '../js/shared/tent/SchunkelCrowd.js';
import { bayShifts } from '../js/shared/tent/bays.js';
import { waitressAt } from '../js/shared/tent/BeerTent.js';
import { titleGuests } from '../js/ui/TitleScreen.js';
import { placesFor, seatAt, teamSeats } from '../js/ui/wings.js';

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

// --- The screens around the events ----------------------------------------------

const wings = Array.from({ length: MAX_WING + 1 }, (_, wing) => wing);

test('the opening ceremony: every seat beside the stage is whole and behind no post', () => {
    for (const wing of wings) {
        const guests = guestsBeside(wing);
        for (const { x, row, look } of guests) {
            assert.ok(LOOKS[look], look);
            assert.ok(x < 0 ? x > -wing && x + 14 <= 1 : x >= 335 && x + 14 < 320 + wing, `wing ${wing}: ${look} at ${x}`);
            if (row === 'mid') assert.ok(x + 9 <= -15 || x >= 335, `${look} sits behind the post`);
        }
        for (const row of ['front', 'mid']) {
            const xs = [...GUESTS, ...guests].filter((guest) => guest.row === row).map(({ x }) => x).sort((p, q) => p - q);
            xs.slice(1).forEach((x, i) => assert.ok(x - xs[i] >= 14, `wing ${wing}, ${row}: ${xs[i]} and ${x}`));
        }
    }
    assert.deepEqual(guestsBeside(0), []);
    assert.ok(guestsBeside(56).length >= 6);
});

test('the crowd takes its new seats when the picture gets wider, and nobody loses a mug', () => {
    show(0);
    const crowd = new SchunkelCrowd(() => 0.4);
    crowd.cheer();
    assert.equal(crowd.guests.length, GUESTS.length);
    const before = crowd.toasts.slice();
    show(101);
    crowd.update(1 / 60, { beat: 0.1 });
    assert.ok(crowd.guests.length > GUESTS.length + 8);
    assert.equal(crowd.toasts.length, crowd.guests.length);
    before.forEach((toast, i) => assert.equal(crowd.toasts[i], toast));
    crowd.guests.forEach((guest) => {
        const side = crowd.pickSide(guest);
        if (guest.x < view.left + 8) assert.equal(side, 1, 'the arm would leave the picture on the left');
        if (guest.x + 14 > view.right - 8) assert.equal(side, -1, 'the arm would leave the picture on the right');
    });
});

test('the tent goes on bay by bay until the edge, without a gap', () => {
    for (const wing of wings) {
        show(wing);
        const shifts = bayShifts();
        if (wing < 23) {
            assert.deepEqual(shifts, []);
            continue;
        }
        const covered = (x) => shifts.some((shift) => x >= shift && x < shift + 93);
        for (let x = view.left; x < -15; x++) assert.ok(covered(x), `wing ${wing}: nothing at ${x}`);
        for (let x = 335; x < view.right; x++) assert.ok(covered(x), `wing ${wing}: nothing at ${x}`);
        assert.ok(!covered(-15) && !covered(0) && !covered(319) && !covered(334), 'a copy over the stage or the post');
    }
});

test('the waitress comes from the edge of the picture, however far that is, and at the same pace', () => {
    const pace = (edge) => (waitressAt(2, edge).x - waitressAt(1, edge).x);
    for (const edge of [0, -56, -110]) {
        assert.equal(waitressAt(0, edge).x, edge - 20, 'she appears in mid-air');
        assert.ok(Math.abs(pace(edge) - pace(0)) < 1e-9);
        for (let t = 0; t < 60; t += 0.1) {
            const walk = waitressAt(t, edge);
            if (walk) assert.ok(walk.x >= edge - 20.001 && walk.x <= 82.001);
        }
    }
});

test('the title: everybody on the bench is whole, and in 4:3 it is the four from before', () => {
    assert.deepEqual(titleGuests(0), [['sepp', 6], ['resi', 25], ['alois', 285], ['vroni', 304]]);
    for (const wing of wings) {
        const guests = titleGuests(wing);
        guests.forEach(([look, x]) => assert.ok(LOOKS[look] && x > -wing && x + 14 < 320 + wing, `wing ${wing}: ${look} at ${x}`));
        guests.slice(1).forEach(([look, x], i) => assert.ok(x - guests[i][1] >= 19 && look !== guests[i][0], `${guests[i][0]} and ${look}`));
    }
});

test('what stands beside menus and tables is whole, or not there', () => {
    for (const wing of wings) {
        for (const edge of [0, Math.min(wing, 25)]) {
            show(wing, { edge });
            for (const width of [29, 44, 52, 54, 92]) {
                const places = placesFor(width);
                assert.equal(places.length, wing >= width + 2 ? 2 : 0);
                if (!places.length) continue;
                const [{ x: left }, { x: right }] = places;
                assert.equal(left, 320 - right, 'not mirrored');
                assert.ok(left - width / 2 >= -wing && left + width / 2 <= 0, `wing ${wing}, edge ${edge}, ${width} wide: at ${left}`);
                if (wing - edge >= width) assert.ok(left - width / 2 >= -wing + edge - 1, 'under the camera without need');
            }
        }
    }
});

test('the team: eight seats beside the stage, each with a tap area of its own', () => {
    show(17);
    assert.deepEqual(teamSeats(), []);
    assert.equal(seatAt(-10, 40), -1);
    show(56, { edge: 25, thumbs: true });
    const seats = teamSeats();
    assert.equal(seats.length, 8);
    seats.forEach(({ x, y }, i) => {
        assert.equal(seatAt(x + 14, y + 18), i);
        assert.ok(y >= 24 && y + 36 <= 178, 'over header or footer');
    });
    assert.equal(seatAt(160, 100), -1, 'the stage is no seat');
});
