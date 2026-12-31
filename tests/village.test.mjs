/** One village from the entrance to the last dance: whoever is known from one place looks the same at the next, and nobody is in two places at once. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LONG, SHORT, dice } from '../js/disciplines/fair-run/course.js';
import { bannersOf, castOf, drawArchHen, drawBanner, drawClock, drawStop, drawWelcome, tapeParts } from '../js/disciplines/fair-run/village.js';
import { QUEUE } from '../js/disciplines/fair-run/stations/Wheat.js';
import { MAX_WING, view } from '../js/render/view.js';
import { CLARA_LOOK, FIREMEN, LOOKS } from '../js/shared/athlete/looks.js';
import { QUIRKS } from '../js/shared/athlete/quirks.js';
import { SIDE_QUIRKS } from '../js/shared/athlete/sideQuirks.js';
import { BRIGADE } from '../js/shared/fair/folk.js';
import { BAND, GUESTS as STROLLERS, LOWER, MASTER_OF_WALDI, SHOWPEOPLE } from '../js/shared/fair/guests.js';
import { BACKS, GUESTS as SEATED, neighbours } from '../js/shared/tent/Festzelt.js';
import { GUESTS as OPENING, LOOKS as FACES, guestsBeside } from '../js/shared/tent/SchunkelCrowd.js';
import { CAST } from '../js/shared/tent/firstRow.js';
import { drawTribune } from '../js/ui/prizegiving/tribune.js';

const whole = (...at) => assert.ok(at.every(Number.isInteger), `half a pixel: ${at}`);
const paint = {
    font: '', textAlign: '', save() {}, restore() {}, translate: whole, scale() {}, fillText() {}, fillRect: whole, putImageData() {}, setTransform() {},
    drawImage(picture, x, y) { assert.ok(picture, 'no picture'); whole(x, y); },
    createImageData: (w, h) => ({ data: { buffer: new ArrayBuffer(w * h * 4), length: w * h * 4 }, width: w, height: h }),
    set fillStyle(value) { assert.equal(typeof value, 'string'); assert.ok(!/NaN|undefined/.test(value), value); },
    get fillStyle() { return '#000000'; }
};
globalThis.document ??= { createElement: () => ({ getContext: () => paint }) };

const twice = (list) => list.filter((one, i) => list.indexOf(one) !== i);
const WIDEST = 320 + 2 * MAX_WING;

test('nobody has two seats in the tent, however wide the screen is', () => {
    for (let wing = 0; wing <= MAX_WING; wing++) {
        const { guests, backs } = neighbours(wing);
        const seated = [...SEATED, ...guests].map(({ look }) => look);
        const row = [...BACKS, ...backs].map(({ who }) => who);
        assert.deepEqual([twice(seated), twice(row)], [[], []], `${wing} px beside the stage`);
        for (const look of seated) assert.ok(FACES[look], look);
        for (const who of row) assert.ok(CAST[who], who);
        assert.ok(!(row.includes('oma') && seated.includes('oma')), 'she cannot knit and stand in the first row');
        assert.deepEqual(twice([...OPENING, ...guestsBeside(wing)].map(({ look }) => look)), [], `the opening, ${wing} px beside the stage`);
    }
});

test('at the fair nobody is at a barrel and asleep in the dust a few steps further on', () => {
    for (const course of [LONG, SHORT]) for (let seed = 1; seed <= 60; seed++) {
        const way = course.obstacles(dice(seed));
        const { at, queue, crowd } = castOf(course, way);
        assert.equal(queue.length, QUEUE);
        const places = [...at].map(([{ x }, who]) => ({ x, who }));
        places.push({ x: course.station('wheat').x, who: queue }, { x: course.length + 60, who: crowd });
        for (const { x, who } of places) {
            const inSight = places.filter((other) => other.x >= x && other.x - x < WIDEST).flatMap((other) => other.who.map(({ id }) => id));
            assert.deepEqual(twice(inSight), [], `evening ${seed}, from ${x} px on`);
            assert.ok(!who.some(({ id }) => id === 'g_farmer'), 'the light of his tractor is still on');
        }
    }
    assert.equal(castOf(LONG, LONG.obstacles(dice(3))).crowd.length, 6);
});

test('whoever walks about at the fair is from the first row, and whoever sells there is not', () => {
    const row = STROLLERS.map(({ id }) => id).filter((id) => id.startsWith('v_'));
    assert.equal(row.length, 12);
    for (const id of row) assert.ok(CAST[id.slice(2)], `${id} is not in the first row`);
    const ids = [...STROLLERS, ...new Set(Object.values(SHOWPEOPLE)), ...LOWER, BAND, MASTER_OF_WALDI, ...FIREMEN, CLARA_LOOK, ...LOOKS].map(({ id }) => id);
    assert.deepEqual(twice(ids), [], 'the sheets are kept by id: two people with one id would look the same');
    assert.equal(BRIGADE, FIREMEN[1]);
});

test('what one knows somebody by can be seen from the side as well', () => {
    for (const id of Object.keys(QUIRKS)) assert.ok(SIDE_QUIRKS[id]?.over || SIDE_QUIRKS[id]?.behind, `${id} has nothing from the side`);
});

test('the finish: words of comfort in the right order, and a tape that is torn once', () => {
    for (const course of [LONG, SHORT]) {
        const banners = bannersOf(course);
        assert.deepEqual(banners.map(({ text }) => text), ['HALFWAY', 'NOT YET', 'STILL 2 KM']);
        const [half, not, still] = banners.map(({ x }) => x / course.length);
        assert.ok(Math.abs(half - 0.5) < 0.06, `halfway is at ${half}`);
        assert.ok(half < not - 0.08 && not < still - 0.08 && still < 0.97, `${half} ${not} ${still}`);
    }
    const stop = LONG.props.find(({ what }) => what === 'stop');
    assert.equal(stop.w, LONG.props.find(({ what }) => what === 'birch').w, 'the way must not get any longer');
    const o = { light: 'fair6', time: 2 };
    const count = (since) => tapeParts(paint, 100, { ...o, since, x: 100 }).length;
    assert.equal(count(null), 3);
    assert.equal(count(0.1), 5);
});

test('all of it can be painted, in every light and at every width', () => {
    const { wing } = view;
    const crowd = castOf(LONG, LONG.obstacles(dice(9))).crowd;
    for (view.wing of [0, 56, MAX_WING]) for (const light of ['fair0', 'fair6']) {
        const ctx = paint;
        const o = { light, time: 3.3 };
        drawBanner(ctx, 100, 'NOT YET', o);
        for (const past of [-400, -100, 20, 300]) drawStop(ctx, 100, { ...o, past, alois: true });
        for (const since of [null, 0, 0.4, 0.7, 3]) tapeParts(ctx, 200, { ...o, since, x: 210 }).forEach(([y, draw]) => { assert.ok(Number.isFinite(y)); draw(); });
        for (const cheers of [false, true]) drawWelcome(ctx, 100, { ...o, cheers, crowd });
        for (const since of [null, 0.5, 4]) drawArchHen(ctx, 100, { ...o, since });
        for (const arrived of [false, true]) drawClock(ctx, 100, { ...o, arrived });
        for (const pose of [{}, { marks: ['9.0', '10', '4.5'], since: 0.4 }, { marks: ['9.0', '10', '4.5'], since: 3 }]) drawTribune(ctx, 3.3, pose);
    }
    view.wing = wing;
});
