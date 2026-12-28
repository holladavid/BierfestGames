/** The title screen: who stands beside the signs, and who has made the game. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { LARGE as LETTERS } from '../js/render/glyphs.js';
import { COMPANY, SQUIRREL, drawSquirrel } from '../js/ui/company.js';
import TitleScreen, { twosomeAt } from '../js/ui/TitleScreen.js';
import { MAID, MASTER } from '../js/ui/opening/leads.js';

/** Notes every rectangle: [x, y, w, h, colour]. */
function recorder() {
    return { boxes: [], fillStyle: '', save() {}, restore() {}, fillRect(...box) { this.boxes.push([...box, this.fillStyle]); } };
}

test('the two of them only do what they can, on the beat, and then again', () => {
    const [his, hers] = [MASTER, MAID].map(({ tags }) => tags.map(([name]) => name));
    const seen = new Set();
    for (let beat = -3; beat < 96; beat += 0.5) {
        const { he, she, love, age } = twosomeAt(beat);
        assert.ok(his.includes(he) && hers.includes(she), `${beat}: ${he}, ${she}`);
        assert.ok(age >= 0 && [null, 'his', 'hers'].includes(love));
        seen.add(`${he} ${she}`);
    }
    assert.ok(seen.size >= 8, 'they have something to do');
    assert.deepEqual(twosomeAt(50), twosomeAt(2));
});

test('three small signs below the big one: a finger finds them, and so does somebody without a finger', () => {
    const title = new TitleScreen({ isMobile: () => false });
    assert.deepEqual([96, 160, 224].map((x) => title.signAt(x, 171)), ['training', 'jukebox', 'intro']);
    assert.deepEqual([title.signAt(160, 152), title.signAt(128, 171), title.signAt(30, 171)], [null, null, null], 'neither beside nor between them');
    const round = [];
    for (let i = 0; i < 4; i++) { round.push(title.choice); title.choose(1); }
    assert.deepEqual([...round, title.choice], ['signup', 'training', 'jukebox', 'intro', 'signup']);
    title.choose(-1);
    assert.equal(title.choice, 'intro', 'the show again: one step to the left');
    title.enter();
    assert.equal(title.choice, 'signup', 'whoever comes back finds the big one first');
});

test('the game comes from Albhörnchen, and says so', () => {
    assert.equal(COMPANY, 'ALBHÖRNCHEN');
    for (const letter of COMPANY.replace('Ö', 'O')) assert.ok(LETTERS[letter], letter);
    for (const large of [false, true]) {
        const { w, h } = SQUIRREL[large ? 'large' : 'small'];
        for (const time of [0, 0.35, 2]) {
            const ctx = recorder();
            drawSquirrel(ctx, 0, 0, { large, time });
            for (const [x, y, wide, high, colour] of ctx.boxes) {
                assert.ok(x >= 0 && y >= 0 && x + wide <= w && y + high <= h, `outside at ${x}, ${y}`);
                assert.match(colour, /^(#[0-9a-f]{6}|rgb\(.+\))$/i);
            }
        }
    }
    const root = new URL('../', import.meta.url);
    for (const file of ['js/core/App.js', 'js/ui/TitleScreen.js', 'package.json', 'doc/bierfest-games-ui-lobby.md']) {
        assert.doesNotMatch(fs.readFileSync(new URL(file, root), 'utf8'), /gemini/i, file);
    }
});
