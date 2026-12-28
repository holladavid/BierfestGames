/**
 * The inn: whatever is written on wood, paper and slate has to fit there, whoever lives between
 * the tables stays where they belong, and every drawing uses whole pixels and colours that exist.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { textWidth } from '../js/render/PixelFont.js';
import { drawSign, drawFly, chalkDust, chalkLine } from '../js/render/woodwork.js';
import { MAX_WING, view } from '../js/render/view.js';
import { ANNOUNCEMENTS, drawHorn, playAnnouncement, ticker } from '../js/shared/inn/announcements.js';
import { callerHeight, drawCaller } from '../js/shared/inn/callers.js';
import { FULL_BENCH, NOBODY_GOES, REMARKS, WELCOME_BACK, WHO_GOES, drawClerk, gone } from '../js/shared/inn/clerk.js';
import { drawBook, drawMat, drawNote, drawPrint, drawTally } from '../js/shared/inn/paper.js';
import { CLEAN, NOTICES, WRITTEN, drawSlate, playSlate, reads, spongeAt } from '../js/shared/inn/slate.js';
import { playChalk, playStamp, playStrike } from '../js/shared/inn/sounds.js';
import { HOUSE_RULES } from '../js/shared/Overlays.js';
import { LOOKS } from '../js/shared/athlete/looks.js';
import { ACTS } from '../js/shared/tent/Festzelt.js';
import { HECKLES, playHeckle } from '../js/shared/tent/heckles.js';
import { EARLY_HECKLES } from '../js/shared/tent/morning.js';
import { BAND_NAME, POSTER, POSTERS, drawHen, drawPeeper, drawPoster, drawPosters, drawShoes, henAt, placesIn } from '../js/shared/tent/tableLife.js';
import OverlayMenu from '../js/ui/OverlayMenu.js';
import { drawFlotsam } from '../js/ui/inTheBeer.js';
import { DESK, lineOf, slotAt } from '../js/ui/signUpDesk.js';
import { writingTime, writtenOf } from '../js/ui/Standings.js';
import { BOWL, LEAVES_AT, karlAt } from '../js/disciplines/chug-siphon/karl.js';
import { snailAt } from '../js/disciplines/mass-lift/scene.js';

/** Takes rectangles, and only good ones. */
function strictContext() {
    const boxes = [];
    let fill = '#000000';
    let offset = [0, 0];
    const stack = [];
    return {
        boxes, font: '', textAlign: '',
        get fillStyle() { return fill; },
        set fillStyle(value) { assert.match(String(value), /^(#[0-9a-f]{3,6}|rgba?\([\d., ]+\))$/i); fill = value; },
        save() { stack.push(offset.slice()); }, restore() { offset = stack.pop(); },
        translate(x, y) { offset = [offset[0] + x, offset[1] + y]; },
        beginPath() {}, rect() {}, clip() {},
        fillRect(x, y, w, h) { boxes.push({ x: x + offset[0], y: y + offset[1], w, h }); }
    };
}
const paint = (draw) => { const ctx = strictContext(); draw(ctx); return ctx.boxes; };
const wide = (text) => textWidth(text, '7px monospace');

test('every line fits on what it is written on', () => {
    for (const lines of ANNOUNCEMENTS) {
        assert.equal(lines.length, 2);
        for (const line of lines) assert.ok(wide(line) <= 204, `note: ${line}`);
    }
    for (const line of [...Object.values(REMARKS), FULL_BENCH, NOBODY_GOES, WELCOME_BACK, WHO_GOES, gone('WWWWWWWWWW')]) {
        assert.ok(60 + wide(line) + 5 <= 262, `Frau Huber runs into her sandwich: ${line}`);
    }
    for (const line of [...HECKLES, ...EARLY_HECKLES]) assert.ok(wide(line) <= 88, `bubble: ${line}`);
    for (const [, ...lines] of HOUSE_RULES) for (const line of lines) assert.ok(wide(line) <= 86, `house rule: ${line}`);
    for (const [title, , ...lines] of POSTERS) for (const line of [title, ...lines]) assert.ok(wide(line) <= POSTER.w - 6, `poster: ${line}`);
    assert.ok(wide(BAND_NAME) <= 70);
});

test('Frau Huber knows something about everybody, and nothing twice', () => {
    assert.deepEqual(Object.keys(REMARKS).sort(), LOOKS.map(({ id }) => id).sort());
    assert.equal(new Set(Object.values(REMARKS)).size, LOOKS.length);
    for (const list of [HECKLES, EARLY_HECKLES, ANNOUNCEMENTS.map(String)]) assert.equal(new Set(list).size, list.length);
    assert.ok(ticker(3).startsWith(ANNOUNCEMENTS[3][0]) && ticker(3).includes(ANNOUNCEMENTS[2][1]));
});

test('a tap on a line of the book hits that line and nothing else', () => {
    for (let slot = 0; slot < 8; slot++) {
        const { x, y } = lineOf(slot);
        assert.equal(slotAt(x + 40, y - 3), slot);
        assert.ok(y < DESK.y, 'the book ends above the desk');
    }
    assert.equal(slotAt(100, 30), -1);
    assert.equal(slotAt(100, 120), -1);
});

test('the slate is written from the last place to the first, and then it is done', () => {
    for (const count of [1, 3, 8]) {
        assert.equal(writtenOf(0, count, 0), 0);
        const end = writingTime(count);
        assert.ok(end < 1.8, 'nobody wants to wait for chalk');
        for (let idx = 0; idx < count; idx++) assert.equal(writtenOf(idx, count, end + 0.001), 1);
        for (let t = 0; t < end; t += 0.02) {
            for (let idx = 1; idx < count; idx++) assert.ok(writtenOf(idx, count, t) >= writtenOf(idx - 1, count, t));
        }
    }
});

test('the hen walks from one end of the table to the other and does not jump', () => {
    for (const [from, to] of [[4, 64], [-52, 64], [-100, 64], [4, 40]]) {
        let before = henAt(0, from, to);
        const seen = new Set();
        for (let t = 1 / 60; t < 120; t += 1 / 60) {
            const now = henAt(t, from, to);
            assert.ok(now.x >= from && now.x <= to, `at ${now.x}`);
            assert.ok(Math.abs(now.x - before.x) <= 1, `from ${before.x} to ${now.x}`);
            if (now.x !== before.x) assert.equal(now.left, now.x < before.x, 'she does not walk backwards');
            seen.add(now.x);
            before = now;
        }
        assert.equal(seen.size, to - from + 1, 'she gets everywhere');
    }
});

test('Karl stays in the beer, and leaves before it is gone', () => {
    for (let fill = 1; fill > LEAVES_AT; fill -= 0.01) {
        for (let t = 0; t < 8; t += 0.1) {
            const { x, y } = karlAt(t, fill);
            const wall = 5 + (31 * (82 - y)) / 40; // of the funnel at his height
            assert.ok(y > 42 + 40 * (1 - fill) - 1 && y < 82, `${y} at ${fill}`);
            assert.ok(Math.abs(x - 160) + 4 <= wall + 2, `through the glass at ${x}, ${y}`);
        }
    }
    assert.ok(LEAVES_AT * 1.5 > 0.1, 'there is a mouthful left when he goes');
    assert.ok(BOWL.x - 9 > 113 && BOWL.x + 9 < 135, 'the bowl stands between the pole and the contestant');
});

test('the snail reaches the flag on the second of the world record', () => {
    for (const record of [12.4, 32, 61]) {
        assert.equal(snailAt(record, record), snailAt(1e4, record));
        assert.ok(snailAt(record * 0.97, record) < snailAt(record, record));
        for (let t = 0; t < record; t += 0.5) assert.ok(snailAt(t + 0.5, record) >= snailAt(t, record));
    }
});

test('what is pinned to the cloths has room there, and leaves the buttons alone', () => {
    const was = [view.wing, view.thumbs];
    for (const thumbs of [false, true]) {
        for (let wing = 0; wing <= MAX_WING; wing++) {
            [view.wing, view.thumbs] = [wing, thumbs];
            const { a } = view.buttons;
            const boxes = paint((ctx) => drawPosters(ctx, 0, 98, 122));
            for (const { x, w } of boxes) {
                assert.ok(x + w <= 101 && x >= view.left - 1, `wing ${wing}: ${x} to ${x + w}`);
                assert.ok(x + w <= a - 20 || x >= a + 20, `wing ${wing}: under button A (${a})`);
            }
        }
    }
    [view.wing, view.thumbs] = was;
    const places = placesIn(0, 200, 46);
    places.slice(1).forEach((x, i) => assert.ok(x - places[i] >= 46));
    assert.deepEqual(placesIn(10, 40, 46), []);
});

test('whoever looks over the edge of a sign has room above it', () => {
    const menu = new OverlayMenu(null, null, null);
    menu.open({ title: '?', options: [{ label: 'A' }, { label: 'B' }] });
    for (const who of ['house', 'host']) {
        assert.ok(menu.box.y - 24 >= callerHeight(who));
        for (const time of [0, 0.5, 4.15, 9]) {
            const boxes = paint((ctx) => drawCaller(ctx, { who, says: 'THERE IS A GOOSE IN HERE!' }, menu.box.x + 46, menu.box.y, time));
            assert.ok(Math.min(...boxes.map(({ y }) => y)) >= 24, `${who} bumps into the beam`);
            assert.ok(Math.max(...boxes.map(({ x, w }) => x + w)) <= 292);
        }
    }
});

test('all of it is drawn in whole pixels and colours that exist', () => {
    const draw = [];
    for (const time of [0, 0.004, 0.3, 1.7, 3.65, 7.39, 8.2, 21]) {
        draw.push(
            (ctx) => drawClerk(ctx, 14, 91, { time, talks: time, stamped: time / 4, look: 1 }),
            (ctx) => drawClerk(ctx, 14, 91, { time, cross: true }),
            (ctx) => drawFly(ctx, time, { x: 10, y: 10, w: 90, h: 30 }, 4),
            (ctx) => drawHorn(ctx, 5, 5, time, true),
            (ctx) => drawFlotsam(ctx, time, { top: 38, bottom: 167, surface: () => 33 }),
            (ctx) => drawShoes(ctx, [{ x: 3 }, { x: 22 }], 172, 1)
        );
        for (const doing of ['watch', 'clap', 'chant', 'sway', ...ACTS]) {
            draw.push((ctx) => drawHen(ctx, { clock: time * 3, time, doing }, 4, 64, 114), (ctx) => drawPeeper(ctx, 237, 172, time, doing));
        }
    }
    for (const kind of ['plain', 'go', 'bad', 'off']) for (const hot of [false, true]) draw.push((ctx) => drawSign(ctx, { x: 4, y: 4, w: 88, h: 22 }, 'START!', { kind, hot }));
    for (const kind of ['plain', 'hot', 'go', 'gone']) draw.push((ctx) => drawMat(ctx, 3, 3, 23, 20, kind));
    draw.push(
        (ctx) => drawBook(ctx, 8, 28, 304, 54, [21, 31, 41]), (ctx) => drawNote(ctx, 5, 5, 88, 29), (ctx) => drawPrint(ctx, 'DABEI', 5, 5),
        (ctx) => drawTally(ctx, 5, 5, 9), (ctx) => chalkDust(ctx, 5, 5, 200, 80), (ctx) => chalkLine(ctx, 5, 5, 200),
        ...POSTERS.map((poster) => (ctx) => drawPoster(ctx, 5, 5, poster))
    );
    for (const one of draw) {
        const boxes = paint(one);
        assert.ok(boxes.length > 0, one);
        for (const { x, y, w, h } of boxes) for (const n of [x, y, w, h]) assert.ok(Number.isInteger(n), `${one}: ${x}, ${y}, ${w}, ${h}`);
    }
});

test('without sound everything goes on in silence', () => {
    for (const play of [playAnnouncement, playChalk, playSlate, playStamp, playStrike]) assert.doesNotThrow(() => play(null));
    assert.doesNotThrow(() => playHeckle(null, 'MORE RADISH!'));
});

test('the slate is clean after six strokes, down and up in turns, and only then there are numbers on it', () => {
    assert.deepEqual(spongeAt(0), { n: 0, part: 0, down: true, over: false });
    let far = -1;
    for (let age = 0; age < WRITTEN + 1; age += 1 / 60) {
        const { n, part, down, over } = spongeAt(age);
        assert.ok(n + part >= far, 'it never goes back');
        far = n + part;
        assert.equal(down, n % 2 === 0);
        if (!over) assert.ok(!reads(age, 0), 'nobody writes where it is still wet');
        for (let line = 1; line < 5; line++) if (reads(age, line)) assert.ok(reads(age, line - 1), 'from top to bottom');
    }
    assert.ok(CLEAN < 1.2 && WRITTEN < 1.5, 'nobody wants to wait for it');
    assert.ok([0, 1, 2, 3, 4].every((line) => reads(WRITTEN, line)));
    for (const [title, ...lines] of NOTICES) {
        assert.ok(textWidth(title, 'bold 12px monospace') <= 220 && lines.length <= 3, title);
        for (const line of lines) assert.ok(textWidth(line, 'bold 8px monospace') <= 220, line);
    }
    for (const place of [{ x: 42, y: 46, w: 236, h: 114 }, { x: 34, y: 46, w: 252, h: 114 }, { x: 40, y: 67, w: 240, h: 82 }]) {
        for (let age = 0; age < 4; age += 0.07) {
            for (const { x, y, w, h } of paint((ctx) => drawSlate(ctx, place, age, 3))) {
                for (const v of [x, y, w, h]) assert.ok(Number.isInteger(v), `${x}, ${y}, ${w}, ${h} at ${age}`);
                assert.ok(x >= place.x - 26 && x + w <= place.x + place.w + 12 && y >= 22 && y + h <= place.y + place.h + 4, `${x}, ${y}, ${w}, ${h} at ${age}`);
            }
        }
    }
});
