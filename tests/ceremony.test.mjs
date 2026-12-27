/**
 * The opening ceremony as a play: the two leads, their script, the light on the stage, and the people in the hall.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LIGHTS, inLight, lit, litStyle } from '../js/render/light.js';
import { composeSheet } from '../js/shared/athlete/sideSheet.js';
import Actor from '../js/ui/opening/Actor.js';
import { drawFeeling, drawKiss } from '../js/ui/opening/feelings.js';
import Hall, { ROWS, upAt } from '../js/ui/opening/hall.js';
import { MAID, MASTER } from '../js/ui/opening/leads.js';
import { oval } from '../js/ui/opening/painting.js';
import {
    AT_HIS_SIDE, ENTRANCE, ENTRANCE_ENDS, FINALE_LASTS, HER_PLACE, STOPS, blushAfter, crossingAt, entranceAt, finaleAt, fountainAt, tappingAt
} from '../js/ui/opening/script.js';

const CELL = 48;
const LEADS = { master: MASTER, maid: MAID };
const tagsOf = ({ tags }) => tags.map(([name]) => name);

/** Notes every rectangle: [x, y, w, h, colour]. */
function recorder() {
    return { boxes: [], fillStyle: '', save() {}, restore() {}, fillRect(...box) { this.boxes.push([...box, this.fillStyle]); } };
}
const dice = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

test('the leads: whole in every pose, on their feet, and every colour is there', () => {
    for (const [who, { look, poses, draw }] of Object.entries(LEADS)) {
        for (const blush of [0, 1, 2]) {
            const { pixels, palette, width } = composeSheet({ ...look, blush }, poses, draw);
            poses.forEach(({ name }, n) => {
                const [left, top] = [(n % 4) * CELL, Math.floor(n / 4) * CELL];
                let lowest = 0;
                for (let y = 0; y < CELL; y++) {
                    for (let x = 0; x < CELL; x++) {
                        const slot = pixels[(top + y) * width + left + x];
                        if (!slot) continue;
                        assert.ok(palette[slot], `${who} ${name}: no colour ${slot} at ${x}, ${y}`);
                        assert.ok(x > 0 && x < CELL - 1 && y > 0, `${who} ${name}: cut off at ${x}, ${y}`);
                        lowest = y;
                    }
                }
                assert.ok(lowest === CELL - 1 || /miss|jump|climb|march|walk|strut|twirl|clap|cheer/.test(name), `${who} ${name} floats: ${lowest}`);
            });
        }
    }
});

test('the script only asks for what the two of them can do', () => {
    const [his, hers] = [tagsOf(MASTER), tagsOf(MAID)];
    const check = ({ he, she }, when) => {
        assert.ok(his.includes(he), `${when}: he cannot ${he}`);
        assert.ok(hers.includes(she), `${when}: she cannot ${she}`);
    };
    for (let t = 0; t < ENTRANCE_ENDS; t += 0.1) check(entranceAt(t), `entrance ${t}`);
    for (let t = 0; t < 3; t += 0.1) check(fountainAt(t), `fountain ${t}`);
    for (let t = 0; t < FINALE_LASTS * 2; t += 0.1) check(finaleAt(t), `finale ${t}`);
    for (const sinceMiss of [0.2, 5]) {
        for (const sinceHit of [0.2, 5]) for (let marker = -1; marker <= 1; marker += 0.1) check(tappingAt({ time: 3, marker, sinceMiss, sinceHit }), `keg ${marker}`);
    }
});

test('the closer the needle to the green, the further back goes the mallet', () => {
    const he = (marker) => tappingAt({ time: 3, marker }).he;
    assert.deepEqual([1, 0.6, 0.1, -0.1, -0.6, -1].map(he), ['lift', 'wind', 'tremble', 'tremble', 'wind', 'lift']);
    assert.equal(tappingAt({ time: 0.2, marker: 0 }).he, 'spit', 'a man has to prepare himself');
    assert.equal(tappingAt({ time: 3, marker: 0, sinceMiss: 0.1 }).she, 'peek', 'she cannot look');
});

test('he stops for the lady before he goes to the beer, and is there for the last chord', () => {
    assert.equal(crossingAt(0), 0);
    assert.equal(crossingAt(STOPS), 0);
    assert.ok(crossingAt(STOPS + 0.5) > 0);
    assert.equal(crossingAt(ENTRANCE.STAGE_WALK - 1), 1);
    const top = ENTRANCE_ENDS - ENTRANCE.STAGE_WALK;
    assert.deepEqual(entranceAt(top + 0.2), { he: 'greet', she: 'curtsy' });
    assert.equal(entranceAt(ENTRANCE_ENDS).he, 'stand');
});

test('in the finale he looks at her for longer than at his beer, and in the end she has it', () => {
    let [atHer, atBeer] = [0, 0];
    let drinks = null;
    let far = 0;
    for (let t = 0; t < FINALE_LASTS; t += 0.02) {
        const now = finaleAt(t);
        if (now.atHer) atHer++; else atBeer++;
        assert.ok(now.x >= HER_PLACE && now.x <= AT_HIS_SIDE);
        assert.ok(Math.abs(now.x - (finaleAt(t + 0.02).x)) < 2 || t + 0.02 >= FINALE_LASTS, `she jumps at ${t}`);
        far = Math.max(far, now.x);
        if (now.she === 'drink') drinks = now;
    }
    assert.ok(atHer > atBeer);
    assert.equal(drinks.he, 'empty');
    assert.equal(far, AT_HIS_SIDE);
    const again = finaleAt(FINALE_LASTS + 0.01);
    assert.equal(again.x, HER_PLACE, 'and then there is another one');
    assert.equal(again.round, 1);
});

test('red cheeks come slowly and go when he looks at his beer', () => {
    let blush = 0;
    for (let t = 0; t < 0.5; t += 0.02) blush = blushAfter(blush, 0.02, true);
    assert.ok(blush > 0.3 && blush < 0.7);
    for (let t = 0; t < 2; t += 0.02) blush = blushAfter(blush, 0.02, true);
    assert.equal(blush, 1);
    for (let t = 0; t < 0.7; t += 0.02) blush = blushAfter(blush, 0.02, false);
    assert.equal(blush, 0);
});

test('an actor plays on, stops at the last picture, or goes back to where he is told', () => {
    const run = (options, seconds) => {
        const actor = new Actor(MASTER);
        actor.play('miss', options);
        const seen = [];
        for (let t = 0; t < seconds; t += 0.01) { actor.update(0.01); if (seen.at(-1) !== actor.pose) seen.push(actor.pose); }
        return seen;
    };
    assert.deepEqual(run({}, 0.5).slice(0, 4), ['miss_0', 'miss_1', 'miss_2', 'miss_0']);
    assert.deepEqual(run({ loop: 1 }, 0.6).slice(0, 5), ['miss_0', 'miss_1', 'miss_2', 'miss_1', 'miss_2']);
    assert.deepEqual(run({ once: true }, 2), ['miss_0', 'miss_1', 'miss_2']);
});

test('light: another palette, still nine bits, and gone when it is switched off', () => {
    const bright = ([r, g, b]) => r + g + b;
    for (const name of Object.keys(LIGHTS)) {
        for (const colour of [[0, 0, 0], [7, 7, 7], [7, 5, 4], [5, 2, 0], [1, 3, 6]]) {
            const seen = lit(colour, name);
            assert.ok(seen.every((v) => Number.isInteger(v) && v >= 0 && v <= 7), `${name} ${seen}`);
        }
    }
    const skin = [7, 5, 4];
    assert.ok(bright(lit(skin, 'night')) < bright(lit(skin, 'dusk')) && bright(lit(skin, 'dusk')) < bright(skin));
    assert.ok(lit(skin, 'night')[0] > lit(skin, 'night')[2], 'nobody turns into a ghost');

    const ctx = recorder();
    ctx.fillStyle = '#ffffff';
    inLight(ctx, 'night', () => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 1, 1);
        inLight(ctx, 'dusk', () => { ctx.fillStyle = '#ffffff'; ctx.fillRect(1, 0, 1, 1); });
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(2, 0, 1, 1);
    });
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(3, 0, 1, 1);
    const [night, dusk, after, day] = ctx.boxes.map((box) => box[4]);
    assert.equal(night, litStyle('#ffffff', 'night'));
    assert.equal(dusk, litStyle('#ffffff', 'dusk'));
    assert.equal(after, night);
    assert.equal(day, '#ffffff');
    assert.throws(() => inLight(ctx, 'night', () => { throw new Error('a fuse'); }), /a fuse/);
    ctx.fillStyle = '#ffffff';
    assert.equal(ctx.fillStyle, '#ffffff');
});

test('the spotlight has whole pixels', () => {
    const rows = oval(233.4, 101.7, 21, 26);
    assert.equal(rows.length, 53);
    for (const row of rows) assert.ok(row.every(Number.isInteger), row.join());
    assert.ok(rows[26][2] > rows[2][2]);
});

test('far away people get up on a downbeat, never too many of them, and all sit down again', () => {
    const hall = new Hall(dice());
    let most = 0;
    let all = 0;
    let before = new Set();
    for (let beat = 0; beat < 300; beat += 0.05) {
        hall.update(0.05 * 60 / 170, { beat, bpm: 170 });
        const fresh = hall.toasts.filter((toast) => !before.has(toast));
        if (fresh.length) assert.ok(beat % 3 < 0.06, `in the middle of a bar: ${beat}`);
        all += fresh.length;
        before = new Set(hall.toasts);
        most = Math.max(most, hall.toasts.length);
    }
    assert.ok(all > 30, `${all} toasts`);
    assert.ok(most <= 3, `${most} at once`);
    for (let t = 0; t < 4; t += 0.05) hall.update(0.05);
    assert.equal(hall.toasts.length, 0);
    assert.deepEqual([0, 0.5, 1, 3, 6.5, 7].map((age) => upAt(age)), [0, 0.5, 1, 1, 0.5, 0]);
});

test('when the keg is tapped hats fly, and every one of them comes down', () => {
    const hall = new Hall(dice(3));
    hall.cheer();
    assert.ok(hall.hats.length >= 5 && hall.toasts.length >= 4);
    let highest = 200;
    for (let t = 0; t < 4; t += 1 / 60) {
        hall.update(1 / 60);
        const ctx = recorder();
        hall.draw(ctx);
        hall.drawHats(ctx);
        for (const [x, y, w, h, colour] of ctx.boxes) {
            assert.ok([x, y, w, h].every(Number.isInteger) && w > 0 && h > 0, `half a pixel at ${x}, ${y}`);
            assert.match(colour, /^(#[0-9a-f]{6}|rgb\(.+\))$/i);
        }
        for (const { y } of hall.hats) highest = Math.min(highest, y);
    }
    assert.ok(highest < 90 && highest > 24, `as high as ${highest}`);
    assert.equal(hall.hats.length, 0);
    assert.ok(ROWS.every(({ y }, i) => y > (ROWS[i - 1]?.y ?? 0)), 'from far to near');
});

test('hearts, questions and kisses are whole pixels with colours', () => {
    const ctx = recorder();
    for (const kind of ['heart_red', 'heart_gold', 'question']) for (let t = 0; t < 2; t += 0.11) drawFeeling(ctx, kind, 100, 80, t);
    for (let p = 0; p <= 1; p += 0.1) drawKiss(ctx, [212, 90], [250, 96], p);
    assert.ok(ctx.boxes.length > 100);
    for (const [x, y, w, h, colour] of ctx.boxes) assert.ok([x, y, w, h].every(Number.isInteger) && /^(#[0-9a-f]{6}|rgb\(.+\))$/i.test(colour), `${x} ${y} ${colour}`);
});
