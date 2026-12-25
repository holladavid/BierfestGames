/**
 * The sponsors' flags: every sponsor has a crest of its own, large and small, and the cloth
 * hangs on its mast.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { COLOURS, CRESTS, FLAG, flagPicture, MINI, miniPicture } from '../js/shared/flagArt.js';
import { ripple } from '../js/shared/Flags.js';

const { sponsors } = JSON.parse(fs.readFileSync(new URL('../data/sponsors.json', import.meta.url), 'utf8'));
const crestOf = (sponsor) => CRESTS[sponsor.flag.logo_symbol];

test('every sponsor has a crest of its own', () => {
    for (const sponsor of sponsors) assert.ok(crestOf(sponsor), `${sponsor.id}: ${sponsor.flag.logo_symbol}`);
    assert.equal(new Set(sponsors.map(crestOf)).size, sponsors.length);
});

test('cloth and mini are painted to the last pixel, in 9-bit colours', () => {
    for (const [name, crest] of Object.entries(CRESTS)) {
        assert.equal(crest.mini.length, MINI.h, name);
        for (const row of crest.mini) {
            assert.equal(row.length, MINI.w, `${name}: ${row}`);
            for (const letter of row) assert.ok(COLOURS[letter], `${name}: no colour ${letter}`);
        }
        for (const [picture, size] of [[flagPicture(crest), FLAG], [miniPicture(crest), MINI]]) {
            assert.deepEqual([picture.width, picture.height], [size.w, size.h]);
            for (const colour of picture.pixels) {
                assert.ok(colour?.length === 3 && colour.every((c) => Number.isInteger(c) && c >= 0 && c <= 7), `${name}: ${colour}`);
            }
        }
    }
});

test('in the tables no two flags can be mistaken for each other', () => {
    const distance = (a, b) => a.pixels.reduce((sum, colour, i) => sum + colour.reduce((s, c, k) => s + Math.abs(c - b.pixels[i][k]), 0), 0) / a.pixels.length;
    const minis = Object.entries(CRESTS).map(([name, crest]) => [name, miniPicture(crest)]);
    minis.forEach(([name, mini], i) => minis.slice(i + 1).forEach(([other, theirs]) => {
        assert.ok(distance(mini, theirs) > 4, `${name} and ${other}: ${distance(mini, theirs).toFixed(1)}`);
    }));
});

test('from a distance no flag is a red cloth with a white disc and a dark sign on it', () => {
    const mean = (picture, x0, x1) => {
        const sum = [0, 0, 0];
        let n = 0;
        for (let y = 2; y < FLAG.h - 2; y++) for (let x = x0; x < x1; x++, n++) picture.get(x, y).forEach((c, k) => { sum[k] += c; });
        return sum.map((c) => c / n);
    };
    const red = ([r, g, b]) => r > 5 && g < 1.5 && b < 1.5;
    for (const [name, crest] of Object.entries(CRESTS)) {
        const flag = flagPicture(crest);
        assert.ok(!(red(mean(flag, 1, 9)) && red(mean(flag, 39, 47))), name);
    }
});

test('the cloth waves, but stays on the mast', () => {
    for (const scale of [1, 2]) {
        for (let time = 0; time < 3; time += 0.05) {
            assert.ok(ripple(0, time, scale).dy === 0, 'the edge at the mast does not move');
            for (let x = 0; x < FLAG.w * scale; x++) {
                const { dy } = ripple(x / scale, time, scale);
                assert.ok(Math.abs(dy) <= 2 * scale);
                assert.ok(Math.abs(ripple((x + 1) / scale, time, scale).dy - dy) <= 1, 'the cloth tears');
            }
        }
    }
});
