/** The title screen: who stands beside the signs, and who has made the game. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { LARGE as LETTERS } from '../js/render/glyphs.js';
import { textWidth } from '../js/render/PixelFont.js';
import { COMPANY, SQUIRREL, drawSquirrel } from '../js/ui/company.js';
import TitleScreen, { tabLine, twosomeAt } from '../js/ui/TitleScreen.js';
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

test('four small signs below the big one: a finger finds them, and so does somebody without a finger', () => {
    const title = new TitleScreen({ isMobile: () => false });
    assert.deepEqual([77, 128, 188, 241].map((x) => title.signAt(x, 171)), ['guide', 'training', 'jukebox', 'intro']);
    assert.deepEqual([160, 99, 158, 219, 30].map((x, i) => title.signAt(x, i ? 171 : 152)), [null, null, null, null, null], 'neither beside nor between them');
    const round = [];
    for (let i = 0; i < 5; i++) { round.push(title.choice); title.choose(1); }
    assert.deepEqual([...round, title.choice], ['signup', 'guide', 'training', 'jukebox', 'intro', 'signup']);
    title.choose(-1);
    assert.equal(title.choice, 'intro', 'the show again: one step to the left');
    title.enter();
    assert.equal(title.choice, 'signup', 'whoever comes back finds the big one first');
});

test('while a tab is open the big sign goes on with it, and a smaller one begins something new', () => {
    const title = new TitleScreen({ isMobile: () => true });
    const tab = { stage: 'turn', number: 3, events: 7, event: 'TABLE FOUR', next: ['ANNA'], over: 2, players: [], fresh: true };
    title.enter(tab);
    assert.deepEqual([title.choice, title.main], ['carry', 'carry']);
    assert.deepEqual([[100, 152], [216, 152], [216, 90], [128, 171]].map(([x, y]) => title.signAt(x, y)), [null, 'signup', null, 'training']);
    title.choose(1);
    assert.equal(title.choice, 'signup');
    title.choose(-2);
    assert.equal(title.choice, 'intro', 'and round again');

    title.enter({ ...tab, fresh: false }); // from some other evening: it is there, but nobody falls into it
    assert.deepEqual([title.choice, title.signAt(100, 152), title.signAt(216, 152)], ['signup', null, 'carry']);

    title.enter(null);
    assert.deepEqual([title.row, title.signAt(216, 152)], [['signup', 'guide', 'training', 'jukebox', 'intro'], null]);
});

test('the tab says what comes next, and whose turn it is', () => {
    const at = (more) => tabLine({ stage: 'turn', number: 4, events: 7, event: 'FINGER PULL', next: ['ANNA', 'BEN'], ...more });
    assert.equal(at({}), 'EVENT 4/7: FINGER PULL - ANNA & BEN');
    assert.equal(at({ event: 'BOTTLE CAPS', next: ['ANNA', 'BEN', 'CLEO'] }), 'EVENT 4/7: BOTTLE CAPS - 3 OF YOU');
    assert.equal(at({ number: 1, events: 1, event: 'MASS LIFT', next: ['ANNA'] }), 'MASS LIFT - ANNA');
    assert.equal(at({ stage: 'judges' }), 'EVENT 4/7: THE JUDGES ARE WAITING.');
    assert.equal(at({ next: ['KATHARINAX', 'MAXIMILIAN'] }), 'EVENT 4/7: KATHARINAX & MAXIMILIAN');
    assert.equal(at({ stage: 'standings', next: [] }), 'EVENT 4/7 IS OVER. NEXT ONE!');
    assert.equal(at({ stage: 'standings', next: [], number: 7 }), 'EVENT 7/7 IS OVER. WHO HAS WON?');
    assert.equal(at({ stage: 'ceremony', next: [] }), 'THE PRIZE-GIVING IS WAITING.');
    const names = [['KATHARINAX'], ['KATHARINAX', 'MAXIMILIAN'], ['KATHARINA', 'BEATRI'], ['A', 'B', 'C', 'D']];
    for (const event of ['BOTTLE CAPS', 'FINGER PULL', 'CHUG SIPHON', 'TABLE FOUR']) for (const next of names) for (const stage of ['turn', 'judges', 'standings', 'ceremony']) {
        const line = at({ event, next, stage });
        assert.ok(textWidth(line, '6px monospace') <= 196 - 16 - 24, `${line}: ${textWidth(line, '6px monospace')}`);
    }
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
