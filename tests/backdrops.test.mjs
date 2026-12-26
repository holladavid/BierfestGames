/**
 * The places behind the figures in the picker: one for everybody, drawn as a machine with sixteen
 * colours could show it, and in keeping with what the stories say.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BACKDROPS } from '../js/ui/backdrops/index.js';
import Scene, { P, PHASES, SIZE } from '../js/ui/backdrops/Scene.js';
import { LOOKS } from '../js/shared/athlete/looks.js';

const phasesOf = (id) => Array.from({ length: PHASES }, (_, phase) => BACKDROPS[id](phase));

test('every figure comes from somewhere', () => {
    assert.deepEqual(Object.keys(BACKDROPS).sort(), LOOKS.map((look) => look.id).sort());
    assert.equal(new Set(Object.values(BACKDROPS)).size, LOOKS.length);
});

test('each place fills its box, in at most sixteen 9-bit colours for all phases together', () => {
    for (const { id } of LOOKS) {
        const colours = new Set();
        for (const scene of phasesOf(id)) {
            assert.deepEqual([scene.width, scene.height], [SIZE.w, SIZE.h]);
            scene.pixels.forEach((colour, i) => {
                assert.ok(colour?.length === 3 && colour.every((c) => Number.isInteger(c) && c >= 0 && c <= 7),
                    `${id}: ${colour} at ${i % SIZE.w}, ${Math.floor(i / SIZE.w)}`);
                colours.add(String(colour));
            });
        }
        assert.ok(colours.size <= 16, `${id}: ${colours.size} colours`);
    }
});

test('something moves in every place, but it stays in the background', () => {
    for (const { id } of LOOKS) {
        const phases = phasesOf(id);
        const changed = phases.map((scene, i) => scene.pixels.filter((colour, k) => String(colour) !== String(phases[(i + 1) % PHASES].pixels[k])).length);
        assert.ok(changed.some((n) => n > 0), `${id} stands still`);
        const share = Math.max(...changed) / (SIZE.w * SIZE.h);
        assert.ok(share < (id === 'wastl' ? 0.35 : 0.1), `${id}: ${Math.round(share * 100)} % of the picture changes at once`);
    }
});

test('the pictures say what the stories say', () => {
    const count = (id, letters) => {
        const wanted = [...letters].map((letter) => String(P[letter]));
        const scene = BACKDROPS[id](1);
        let found = 0;
        for (let y = 0; y < SIZE.h; y++) {
            for (let x = 0; x <= SIZE.w - wanted.length; x++) if (wanted.every((colour, i) => String(scene.get(x + i, y)) === colour)) found++;
        }
        return found;
    };
    assert.equal(count('liesl', 'kaaaaaaaaaak'), 14, 'Liesl has won fourteen toasters');
    assert.equal(count('traudl', 'fkfkf'), 9, 'Traudl has nine grandchildren');
});

test('lettering: a sign is as wide as it says and its text stays inside', () => {
    for (const [lines, width] of [[['COWS', 'ONLY'], 21], [['LESSON 1'], 39], [['NEXT', 'BUS', '1962'], 21], [['PSST!'], 24], [['QUIET', 'PLS'], 24]]) {
        const scene = new Scene(P.b).sign(lines, 10, 10, width, P.w, P.r);
        const ink = scene.pixels.flatMap((colour, i) => (colour === P.r ? [i % SIZE.w] : []));
        assert.ok(Math.min(...ink) >= 12 && Math.max(...ink) <= 10 + width - 2, `${lines}: ink from ${Math.min(...ink)} to ${Math.max(...ink)}`);
    }
});
