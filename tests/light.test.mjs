/**
 * An ST has 512 colours and no alpha channel: light is another palette, shadow and glow are dots. And the people in the
 * first row, who sit in that light.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { coneAt, inCone, lit } from '../js/render/light.js';
import { castShadow, halo, inRaster, raster } from '../js/render/raster.js';
import { CAST, drawBack } from '../js/shared/tent/firstRow.js';
import { drawFarCrowd } from '../js/shared/tent/farCrowd.js';
import Festzelt, { ACTS } from '../js/shared/tent/Festzelt.js';
import { SLOW } from './slow.mjs';

/** Remembers every box; half a pixel or a colour nobody has mixed is an error. */
function recorder() {
    const boxes = [];
    const clips = [];
    return {
        boxes, clips, save() {}, restore() {}, translate() {}, beginPath() {}, clip() {},
        rect(...at) { assert.ok(at.every(Number.isInteger), `half a pixel: ${at}`); clips.push(at); },
        fillStyle: '#000000',
        fillRect(...at) {
            assert.ok(at.every(Number.isInteger) && at[2] > 0 && at[3] > 0, `not a box: ${at}`);
            assert.match(String(this.fillStyle), /^(#[0-9a-f]{6}|rgb\([\d, ]+\))$/i);
            boxes.push([...at, this.fillStyle]);
        }
    };
}

test('nothing in the game is see-through, except the lines of the monitor and the dark behind a dialog', () => {
    const allowed = new Set(['js/render/AtariRenderer.js', 'js/render/woodwork.js']);
    const files = readdirSync('js', { recursive: true }).map((name) => `js/${name}`.replaceAll('\\', '/')).filter((name) => name.endsWith('.js'));
    assert.ok(files.length > 100);
    for (const file of files) {
        const found = readFileSync(file, 'utf8').match(/rgba\(|globalAlpha|shadowBlur|create(Linear|Radial|Conic)Gradient|globalCompositeOperation/g) ?? [];
        assert.ok(found.length <= (allowed.has(file) ? 1 : 0), `${file}: ${found}`);
    }
});

test('the lamps go down in steps: darker each time, and wood stays wood', () => {
    const bright = (colour, light) => lit(colour, light).reduce((a, b) => a + b);
    for (const colour of [[7, 7, 7], [6, 4, 2], [4, 3, 2], [4, 2, 0], [1, 3, 6]]) {
        const steps = [null, 'low', 'lower', 'hush'].map((light) => bright(colour, light));
        assert.ok(steps.every((v, i) => !i || v <= steps[i - 1]) && steps[3] < steps[0], `${colour}: ${steps}`);
        assert.ok(bright(colour, 'beam') >= steps[0], `${colour} in the beam`);
    }
    for (const wood of [[2, 1, 0], [3, 1, 0], [4, 2, 0], [2.99, 1, 0]]) for (const light of ['low', 'lower', 'beam']) {
        const [r, g] = lit(wood, light);
        assert.ok(r > g, `${wood} turns olive in ${light}: ${lit(wood, light)}`);
    }
    for (const light of ['beam', 'blue', 'red']) assert.deepEqual(lit([0, 0, 0], light), [0, 0, 0], 'an outline stays black');
    for (const colour of [[0, 0, 0], [7, 7, 7], [1, 5, 1], [1, 3, 7], [7, 1, 1]]) { // whatever it was: brown, and darker things stay darker
        const [r, g, b] = lit(colour, 'photo');
        assert.ok(r >= g && g >= b, `${colour} in an old photograph: ${[r, g, b]}`);
    }
    assert.ok(bright([7, 7, 7], 'photo') > bright([4, 4, 4], 'photo') && bright([4, 4, 4], 'photo') > bright([0, 0, 0], 'photo'));
    const [r, , b] = lit([6, 4, 2], 'blue');
    assert.ok(b > r && lit([4, 5, 6], 'red')[0] > lit([4, 5, 6], 'red')[2]);
});

test('a cone is made of whole rows, gets wider all the way down, and what is in it is only drawn again', () => {
    const cone = { x: 60, top: 24, narrow: 6, to: 160, bottom: 174, wide: 38 };
    assert.deepEqual([coneAt(cone, 24), coneAt(cone, 174)], [[60, 6], [160, 38]]);
    const ctx = recorder();
    inCone(ctx, cone, 'beam', () => { ctx.fillStyle = 'rgb(73, 36, 0)'; ctx.fillRect(0, 0, 1, 1); });
    assert.equal(ctx.clips.length, 150);
    assert.ok(ctx.clips.every(([, , w], i) => i < 2 || w >= ctx.clips[i - 2][2]));
    assert.deepEqual(ctx.boxes, [[0, 0, 1, 1, 'rgb(109, 36, 0)']]);
});

test('dots: every second one, every fourth one, and a shadow does not flicker when it moves', () => {
    const count = (every) => { const ctx = recorder(); raster(ctx, [1, 1, 1], 0, 0, 16, 16, every); return ctx.boxes.length; };
    assert.deepEqual([count(2), count(4)], [128, 64]);
    assert.ok(inRaster(3, 1) && !inRaster(3, 2));
    const shadow = (x) => { const ctx = recorder(); castShadow(ctx, x, 180); return ctx.boxes.map(([left, y]) => [left - x, y]); };
    assert.deepEqual(shadow(100), shadow(101));
    const ctx = recorder();
    halo(ctx, 20, 20, [[12, [2, 1, 0], 4], [6, [4, 2, 0], 2]]);
    assert.ok(ctx.boxes.every(([x, y]) => (x - 20) ** 2 + (y - 20) ** 2 <= 144));
    assert.equal(new Set(ctx.boxes.map(([x, y]) => `${x} ${y}`)).size, ctx.boxes.length, 'no dot twice');
});

test('the first row: everybody has a face of their own, seen from behind, and something to do', SLOW, () => {
    const looks = new Set();
    for (const [id, who] of Object.entries(CAST)) {
        const { map } = who.head;
        assert.ok(map.every((row) => row.length === 18), `${id}: ${map.map((row) => row.length)}`);
        for (const key of new Set(map.join(''))) assert.ok(key === '.' || who.colours[key], `${id} has no colour for ${key}`);
        for (const arms of [null, 'clap', 'up', 'mug', 'head']) for (const side of [-1, 1]) for (let time = 0; time < 15; time += 0.23) {
            const ctx = recorder();
            drawBack(ctx, who, { x: 100, y: 184, arms, side, together: time % 1 < 0.5, time });
            const [left, right, top] = [Math.min(...ctx.boxes.map(([x]) => x)), Math.max(...ctx.boxes.map(([x, , w]) => x + w)), Math.min(...ctx.boxes.map(([, y]) => y))];
            assert.ok(left >= 80 && right <= 121, `${id}, ${arms}: ${left} to ${right}`); // neighbours are 24 px away, elbows may touch
            assert.ok(top >= 150, `${id}, ${arms}: up to ${top}`);
            assert.ok(Math.max(...ctx.boxes.map(([, y, , h]) => y + h)) >= 206, 'nobody ends above the edge of the picture, not even when jumping');
            if (!arms && time === 0) looks.add(JSON.stringify(ctx.boxes));
        }
        const poses = new Set(Array.from({ length: 40 }, (_, i) => { const ctx = recorder(); drawBack(ctx, who, { x: 100, y: 184, time: i * 0.37 }); return JSON.stringify(ctx.boxes); }));
        assert.ok(poses.size > 1, `${id} sits like a sack of potatoes`);
        const still = new Set([0, 1.1, 2.2, 3.3].map((time) => { const ctx = recorder(); drawBack(ctx, who, { x: 100, y: 184, time, still: true }); return ctx.boxes.length; }));
        assert.ok(still.size <= 2, `${id} fidgets while everybody holds their breath`);
    }
    assert.equal(looks.size, Object.keys(CAST).length, 'no two of them look the same');
});

test('the village in the dark: whole pixels whatever happens, and nobody sticks out below the table', () => {
    for (const doing of ['watch', 'sway', ...ACTS]) for (const time of [0, 0.7, 3.1]) {
        const ctx = recorder();
        drawFarCrowd(ctx, { doing, time, beat: doing === 'sway' ? time * 3 : null, up: 8, bottom: 107 });
        assert.ok(ctx.boxes.length > 1000);
        assert.deepEqual(ctx.clips, [[0, 24, 320, 83]]);
    }
});

test('the tent knows its light: down in two steps while they hold their breath, blue while the brigade is here', () => {
    const tent = new Festzelt({ random: () => 0.4 });
    const seen = [];
    tent.react('breath', 3);
    for (let i = 0; i < 180; i++) { tent.update(1 / 60, { heat: 0 }); if (seen.at(-1) !== tent.light) seen.push(tent.light); }
    assert.deepEqual(seen, [null, 'low', 'lower']);
    tent.react('party', 9);
    for (let i = 0; i < 180; i++) tent.update(1 / 60, { heat: 1 });
    assert.equal(tent.light, null);
    tent.tint = 'blue';
    assert.equal(tent.light, 'blue');
    tent.tint = null;
    tent.react('hush', 1);
    assert.equal(tent.light, 'hush');
});
