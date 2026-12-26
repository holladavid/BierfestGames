/**
 * The scene of the opening ceremony: what lives in the tent, who stands in front of whom, and
 * that nothing of it happens too early.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { WAITRESS_LOOK, getLook } from '../js/shared/athlete/looks.js';
import { composeSheet, SHEET_DATA, WAITRESS } from '../js/shared/athlete/sideSheet.js';
import { edgeAt, floorAt } from '../js/shared/tent/frontTable.js';
import { waitressAt } from '../js/shared/tent/Waitress.js';
import { drawClock, drawOverflow, drawPostThings, drawSparrows } from '../js/ui/opening/oddities.js';
import { playCuckoo, playHowl, playMoo } from '../js/ui/opening/sounds.js';
import { MAX_WING, view } from '../js/render/view.js';

/** Notes every rectangle: { x, y, w, h, colour }. */
function recorder() {
    const boxes = [];
    let offset = [0, 0];
    const stack = [];
    return {
        boxes, fillStyle: '', font: '', textAlign: '',
        save() { stack.push(offset.slice()); }, restore() { offset = stack.pop(); },
        translate(x, y) { offset = [offset[0] + x, offset[1] + y]; }, scale() {},
        beginPath() {}, rect() {}, clip() {}, drawImage() {}, fillText() {}, measureText: (text) => ({ width: text.length * 4 }),
        fillRect(x, y, w, h) { boxes.push({ x: x + offset[0], y: y + offset[1], w, h, colour: this.fillStyle }); }
    };
}
const paints = (draw) => { const ctx = recorder(); draw(ctx); return ctx.boxes; };
const STANDING = SHEET_DATA.meta.frameTags.find(({ name }) => name === 'idle');
const SCENE = { time: 3, beat: null, runnerX: 60, sinceTap: Infinity, sinceMiss: Infinity };

/** First and last row with a pixel in a 48 px cell. */
function extent(look, sheet, name) {
    const { pixels, palette, width } = composeSheet(look, sheet.poses);
    const { x, y, w, h } = sheet.data.frames[name].frame;
    const rows = [];
    for (let row = 0; row < h; row++) {
        for (let col = 0; col < w; col++) {
            const slot = pixels[(y + row) * width + x + col];
            if (!slot) continue;
            assert.equal(palette[slot]?.length, 3, `${name}: a colour is missing`);
            assert.ok(row > 0 && col > 0 && col < w - 1, `${name} is cut off at ${col}, ${row}`);
            rows.push(row);
        }
    }
    return [Math.min(...rows), Math.max(...rows)];
}

test('the waitress is as tall as the man on the stairs, whole in every pose, and stands on the floor', () => {
    const [top, feet] = extent(getLook('sepp'), { data: SHEET_DATA }, Object.keys(SHEET_DATA.frames)[STANDING.from]);
    for (const name of Object.keys(WAITRESS.data.frames)) {
        const [head, shoes] = extent(WAITRESS_LOOK, WAITRESS, name);
        assert.ok(Math.abs(shoes - feet) <= 1, `${name} floats`);
        assert.ok(head >= top - 2 && head <= top + 8, `${name}: her head is at ${head}, his hat at ${top}`);
    }
});

test('she turns round before the end of the table and is never seen through the stage', () => {
    for (const edge of [0, -56, -MAX_WING]) {
        for (let t = 0; t < 80; t += 0.05) {
            const walk = waitressAt(t, edge);
            if (walk) assert.ok(walk.x + 24 < 95, 'she would walk into the stairs');
        }
    }
    assert.ok(floorAt(47) > 160 && edgeAt(47) > 140, 'the bench is nearer than she is');
});

test('the keg runs over only when it is tapped and the mug is full', () => {
    for (const mood of ['calm', 'hush']) assert.equal(paints((ctx) => drawOverflow(ctx, { ...SCENE, mood })).length, 0, mood);
    assert.equal(paints((ctx) => drawOverflow(ctx, { ...SCENE, mood: 'party', sinceTap: 1 })).length, 0);
    const beer = paints((ctx) => drawOverflow(ctx, { ...SCENE, mood: 'party', sinceTap: 10 }));
    assert.ok(beer.length > 20);
    assert.ok(Math.max(...beer.map(({ y, h }) => y + h)) >= 170, 'it reaches the man in the tub');
});

test('the cuckoo comes out to mock a miss, and the waltz brings him out too', () => {
    const inside = paints((ctx) => drawClock(ctx, { ...SCENE, mood: 'party', beat: 20 }));
    const mocks = paints((ctx) => drawClock(ctx, { ...SCENE, mood: 'hush', sinceMiss: 0.3 }));
    const sings = paints((ctx) => drawClock(ctx, { ...SCENE, mood: 'party', beat: 48.5 }));
    const left = (boxes) => Math.min(...boxes.map(({ x }) => x));
    assert.ok(left(mocks) < left(inside) - 30, 'he has something to say');
    assert.ok(left(sings) < left(inside), 'he sings');
});

test('what lives in the tent has all its colours, whatever the moment', () => {
    const wing = view.wing;
    view.wing = 56;
    for (const mood of ['calm', 'hush', 'party']) {
        for (const beat of [null, 0, 1.4, 46.3, 95]) {
            for (const draw of [drawClock, drawSparrows, drawOverflow, drawPostThings]) {
                const boxes = paints((ctx) => draw(ctx, { ...SCENE, mood, beat, sinceTap: 9, sinceMiss: 0.4 }));
                for (const { x, y, w, h, colour } of boxes) {
                    assert.match(colour, /^(#[0-9a-f]{6}|rgb\(.+\))$/i, `${draw.name}: ${colour}`);
                    for (const n of [x, y, w, h]) assert.ok(Number.isInteger(n), `${draw.name}: half a pixel at ${x}, ${y}`);
                }
            }
        }
    }
    view.wing = 0;
    assert.equal(paints((ctx) => drawPostThings(ctx, { ...SCENE, mood: 'calm' })).length, 0, 'no post, no trophy');
    view.wing = wing;
});

test('the posts are drawn after everybody who walks past them', () => {
    const source = fs.readFileSync(new URL('../js/ui/IntroAnimation.js', import.meta.url), 'utf8');
    const render = source.slice(source.indexOf('\n    render() {'), source.indexOf('\n    renderFlash('));
    const order = ['this.painting.draw(', 'drawBays(', 'this.crowd.draw(', 'this.dirndlAnimator.draw(', 'this.animator.draw(', 'this.particles', 'drawPosts(', 'this.renderUI('].map((call) => render.indexOf(call));
    assert.ok(order.every((at, i) => at > (order[i - 1] ?? 0)), order.join());
});

test('without sound the animals keep quiet', () => {
    for (const play of [playCuckoo, playMoo, playHowl]) assert.doesNotThrow(() => play(null));
});
