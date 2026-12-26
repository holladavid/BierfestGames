/**
 * The sponsors' flags: every sponsor has a crest of its own, large and small, and the cloth
 * hangs on its mast.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { COLOURS, CRESTS, FLAG, flagPicture, MINI, miniPicture } from '../js/shared/flagArt.js';
import { clothPhases, fold, PHASES, shades, STRIP, SWING } from '../js/shared/flagCloth.js';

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

test('the cloth waves in strips, but stays on the mast', () => {
    const strips = FLAG.w / STRIP;
    for (let phase = 0; phase < PHASES; phase++) {
        assert.deepEqual(fold(0, phase), { dy: 0, dark: false }, 'the edge at the mast does not move');
        for (let n = 1; n < strips; n++) {
            const { dy } = fold(n, phase);
            assert.ok(Number.isInteger(dy) && Math.abs(dy) <= SWING);
            assert.ok(Math.abs(dy - fold(n - 1, phase).dy) <= 1, 'the cloth tears');
            assert.deepEqual(fold(n, phase + PHASES), fold(n, phase), 'the last phase does not lead to the first');
        }
        const moved = Array.from({ length: strips - 5 }, (_, i) => i + 4).filter((n) => fold(n + 1, phase + 1).dy !== fold(n, phase).dy);
        assert.deepEqual(moved, [], 'the folds do not run away from the mast');
    }
});

test('as on the real machine: at most sixteen colours in a flag, whatever phase, all of them 9-bit', () => {
    for (const [name, crest] of Object.entries(CRESTS)) {
        const flag = flagPicture(crest);
        const phases = clothPhases(flag);
        assert.equal(phases.length, PHASES);
        const colours = new Set(phases.flatMap((picture) => picture.pixels.filter(Boolean).map(String)));
        assert.ok(colours.size <= 16, `${name}: ${colours.size} colours`);
        assert.ok([...colours].every((colour) => /^[0-7],[0-7],[0-7]$/.test(colour)), name);
        for (const picture of phases) { // no pixel of the cloth is lost at the top or the bottom
            assert.equal(picture.pixels.filter(Boolean).length, FLAG.w * FLAG.h, name);
        }
    }
});

test('the shade is darker, never another colour', () => {
    for (const [name, crest] of Object.entries(CRESTS)) {
        for (const [colour, dark] of shades(flagPicture(crest))) {
            const [from, to] = [[...colour].map(Number), dark].map(([r, g, b]) => 2 * r + 4 * g + b);
            assert.ok(to <= from + 2, `${name}: ${colour} becomes ${dark.join('')}`);
        }
    }
});
