/**
 * What everybody has signed up for, and gets if they win: sixteen scenes on the podium. All of them get it, nothing of it is
 * cut off, and nobody comes to any harm.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_WING, view } from '../js/render/view.js';
import { LOOKS } from '../js/shared/athlete/looks.js';
import { STORIES } from '../js/shared/athlete/stories.js';
import { rgb } from '../js/render/palette.js';
import { textWidth } from '../js/render/PixelFont.js';
import VictoryPodium from '../js/ui/VictoryPodium.js';
import Wish, { linesOf } from '../js/ui/prizegiving/Wish.js';
import { SLATE, SLATE_ROOM } from '../js/ui/prizegiving/call.js';
import { placeInRow } from '../js/ui/prizegiving/villagers.js';
import { READ, WISHES, lastsOf, soundsOf } from '../js/ui/prizegiving/wishes/index.js';

/** Notes what is painted where; every colour has to be one. */
function recorder() {
    const boxes = [];
    const stack = [];
    let [dx, dy, sx, sy, fill] = [0, 0, 1, 1, ''];
    return {
        boxes, font: '', textAlign: '', canvas: { width: 320, height: 200 },
        save() { stack.push([dx, dy, sx, sy]); }, restore() { [dx, dy, sx, sy] = stack.pop(); },
        translate(x, y) { dx += sx * x; dy += sy * y; }, scale(x, y) { sx *= x; sy *= y; },
        clearRect() {}, beginPath() {}, rect() {}, clip() {},
        set fillStyle(value) { assert.equal(typeof value, 'string'); assert.ok(!/NaN|undefined/.test(value), value); fill = value; }, get fillStyle() { return fill; },
        fillRect(x, y, w, h) {
            for (const v of [x, y, w, h]) assert.ok(Number.isFinite(v), `${[x, y, w, h]}`);
            boxes.push({ x: dx + Math.min(sx * x, sx * (x + w)), y: dy + sy * y, w, h, fill });
        },
        drawImage(image, x, y) { assert.ok(Number.isFinite(x + y)); boxes.push({ x: dx + x, y: dy + y, w: image.width, h: image.height, fill: 'picture' }); }
    };
}
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: recorder }) };

const [WHITE, BLACK] = [rgb([7, 7, 7]), '#000000'];
/** A podium in the middle of the wish of `look`, with the others beside. */
function podiumOf(look, others = LOOKS.filter((other) => other !== look).slice(0, 2)) {
    const podium = new VictoryPodium({}, undefined, null, null);
    podium.start([look, ...others].map(({ id, name }, i) => ({ player_id: id, player_name: name, look: id, calculated_score: 9 - i })), [], {});
    podium.cues = [];
    return podium;
}
const paint = (podium, t) => {
    podium.timer = podium.plan.wish + READ + t;
    podium.wish.time = READ + t;
    const ctx = recorder();
    podium.wish.drawFar(ctx);
    [2, 1, 0].forEach((rank) => podium.drawPlace(ctx, rank, podium.timer * 2));
    podium.wish.drawOver(ctx, { bodies: podium.bodies, seat: placeInRow('kommandant') });
    podium.drawVillage(ctx, podium.timer * 2, false);
    return ctx.boxes;
};

test('all sixteen get what they have signed up for, and that takes as long as it should', () => {
    assert.deepEqual(Object.keys(WISHES).sort(), LOOKS.map(({ id }) => id).sort());
    for (const look of LOOKS) {
        const wish = WISHES[look.id];
        assert.ok(wish.seconds >= 5 && wish.seconds <= 6.5, `${look.id}: ${wish.seconds} s`);
        for (const [from, play] of wish.cues) assert.ok(from >= 0 && from < wish.seconds && typeof play === 'function', `${look.id}: a sound at ${from}`);
        assert.ok(wish.cues.length >= 5, `${look.id} can be heard`);
        assert.ok(soundsOf(look).every(({ at }) => at < lastsOf(look)), `${look.id}: a sound after the end`);
        assert.ok(wish.seconds - Math.max(...wish.cues.map(([from]) => from)) > 0.3, `${look.id}: there is time for the punchline`);
    }
    assert.equal(lastsOf(null), 0);
});

test('the slate says why they are here, in the words of the sign-up book', () => {
    for (const look of LOOKS) {
        const lines = linesOf(STORIES[look.id].goal);
        assert.equal(lines.join(' '), STORIES[look.id].goal);
        assert.ok(lines.length <= 3 && lines.every((line) => textWidth(line, '6px monospace') <= SLATE_ROOM), `${lines}`);
    }
});

test('every moment of every wish can be painted, narrow and wide, and nobody talks behind the slate or the beam', () => {
    let bubbles = 0;
    try {
        for (const wing of [0, MAX_WING]) {
            view.wing = wing;
            for (const look of LOOKS) {
                const podium = podiumOf(look);
                for (let t = 0; t < WISHES[look.id].seconds; t += 1 / 6) {
                    const where = `${look.id} at ${t.toFixed(2)}`;
                    let boxes;
                    try { boxes = paint(podium, t); } catch (error) { throw new Error(`${where}: ${error.message}`, { cause: error }); }
                    // bubbles: white, 13 high (say) or 9 high (bubble)
                    for (const [i, { x, y, w, h, fill }] of boxes.entries()) {
                        const frame = boxes.slice(Math.max(0, i - 2), i).some((box) => box.fill === BLACK && box.x === x - 1 && box.y === y - 1 && box.w === w + 2 && box.h === h + 2);
                        if (fill !== WHITE || !frame || !(h === 13 || h === 9) || w < 14) continue;
                        bubbles++;
                        assert.ok(y >= 24, `${where}: a bubble at y ${y} is behind the beam`);
                        assert.ok(x >= view.left && x + w <= view.right, `${where}: a bubble from ${x} to ${x + w}`);
                        if (y < 66) assert.ok(x + w <= SLATE.x, `${where}: a bubble up to ${x + w} is behind the slate`);
                    }
                }
            }
        }
    } finally {
        view.wing = 0;
    }
    assert.ok(bubbles > 100, `${bubbles} bubbles found`);
});

test('the winner stays where the winner belongs: on the block, below the beam', () => {
    for (const look of LOOKS) {
        const podium = podiumOf(look);
        for (let t = 0; t < WISHES[look.id].seconds; t += 1 / 6) {
            paint(podium, t);
            const { head, belt } = podium.bodies[0];
            assert.ok(Math.abs(belt.x - 104) < 12, `${look.id} at ${t}: ${belt.x}`);
            assert.ok(head.y > 34, `${look.id} at ${t}: the face is at ${head.y}`);
        }
    }
});

test('hands and medal: whatever is given arrives, and what is left stays until everybody goes home', () => {
    for (const look of LOOKS) {
        const podium = podiumOf(look);
        podium.phase = 'HOIST';
        podium.timer = podium.plan.hoist + 2;
        podium.wish.time = podium.wish.lasts + 2;
        assert.ok(podium.wish.isOver && !podium.wish.isOn && !podium.wish.isQuiet);
        for (const phase of ['HOIST', 'CELEBRATE']) {
            podium.phase = phase;
            [2, 1, 0].forEach((rank) => podium.drawPlace(recorder(), rank, 3.2));
        }
        assert.equal(podium.wish.rush, 1);
        assert.deepEqual([podium.wish.row, podium.wish.others(1)], [{}, {}]);
    }
    const kept = LOOKS.filter(({ id }) => WISHES[id].stays).map(({ id }) => id);
    assert.ok(kept.length >= 10, `${kept}`);
});

test('it is quiet for two of them, and the bus only stops for one', () => {
    const quiet = LOOKS.filter(({ id }) => WISHES[id].quiet).map(({ id }) => id);
    assert.deepEqual(quiet.sort(), ['resi', 'toni']);
    assert.deepEqual(LOOKS.filter(({ id }) => WISHES[id].far).map(({ id }) => id), ['alois']);
    const podium = podiumOf(LOOKS.find(({ id }) => id === 'resi'));
    paint(podium, 1);
    assert.ok(podium.wantsSilence && !podium.hushed);
    paint(podium, 5.5);
    assert.ok(!podium.wantsSilence);
});

test('nobody without a story, nobody without a wish: a guest who has none goes straight to the flag', () => {
    const wish = new Wish(null);
    assert.deepEqual([wish.lasts, wish.isOn, wish.isOver, wish.sounds.length], [0, false, false, 0]);
    wish.time = 3;
    assert.ok(!wish.isOn && !wish.isActing);
    const podium = new VictoryPodium({}, undefined, null, null);
    podium.start([], [], {});
    assert.equal(podium.plan.wish, podium.plan.hoist);
});
