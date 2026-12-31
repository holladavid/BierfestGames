/**
 * The end of a prize-giving: one rope and two villages, everybody in one photograph, and the last dance. The flag always gets to the top,
 * nobody is missing in the picture, and whoever wants to go home can.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Keepsake, { STORAGE_KEY } from '../js/core/Keepsake.js';
import { textWidth } from '../js/render/PixelFont.js';
import { MAX_WING, view } from '../js/render/view.js';
import { FAREWELL_BUTTONS, PHOTO_BUTTONS } from '../js/shared/FooterButtons.js';
import { LOOKS } from '../js/shared/athlete/looks.js';
import { POSES } from '../js/shared/fair/folk.js';
import { MAID, MASTER } from '../js/ui/opening/leads.js';
import Farewell from '../js/ui/prizegiving/Farewell.js';
import Heave, { ALONE, CALLED, ENOUGH, ROUND, RUCK, STUCK, WAVES } from '../js/ui/prizegiving/Heave.js';
import Signs from '../js/ui/prizegiving/Signs.js';
import { FAREWELLS, playNoise } from '../js/ui/prizegiving/farewellSounds.js';
import { FLAG, lowerVillage, ropeTeam } from '../js/ui/prizegiving/flagPicture.js';
import { CUT, PRINT, blinker, captionOf, seatsFor } from '../js/ui/prizegiving/groupPhoto.js';
import { BUS, LEAVE, NOISES, SIGNS, TUBA, broomAt, busAt, coupleAt, homewards, massAt, stillThere } from '../js/ui/prizegiving/lastDance.js';
import { PHOTO } from '../js/ui/prizegiving/photoPicture.js';
import { takeHome } from '../js/ui/prizegiving/takeHome.js';

const STEP = 1 / 60;
const seconds = (from, to, step = 0.1) => Array.from({ length: Math.round((to - from) / step) }, (_, i) => from + i * step);
const guests = (many) => LOOKS.slice(0, many).map(({ id, name }, i) => ({ player_id: `p${i}`, player_name: name, look: id, promille: i * 0.4, sponsor: { id: `s${i}` } }));

// --- One rope -----------------------------------------------------------------------------------------------------------

/** Pulls until it is up: `taps` a second. */
function heaved(taps = 0) {
    const heave = new Heave();
    const news = [];
    const heights = [];
    let owed = 0;
    while (!heave.isOver) {
        owed += taps * STEP;
        heave.pull(Math.floor(owed));
        owed %= 1;
        news.push(...heave.update(STEP));
        heights.push(heave.height);
        assert.ok(heave.time < 20, 'it is still stuck');
    }
    return { heave, news, heights };
}

test('the flag gets stuck, and then it gets there: without anybody, and sooner with everybody', () => {
    const [alone, some, all] = [0, 2, 10].map((taps) => heaved(taps));
    assert.ok(all.heave.up < some.heave.up && some.heave.up < alone.heave.up);
    assert.ok(alone.heave.up + WAVES < 13.5, `${alone.heave.up} s without any help`);
    assert.ok(all.heave.up > 5, 'at least three times HAU, RUCK, or it would not be worth it');
    for (const { news, heights } of [alone, some, all]) {
        assert.equal(news[0], 'stuck');
        assert.equal(news.at(-1), 'up');
        assert.equal(news.filter((what) => what === 'hau').length, news.filter((what) => what === 'ruck').length);
        assert.equal(heights.at(-1), 1);
        heights.slice(1).forEach((height, i) => assert.ok(height > heights[i] - 0.004 && height <= 1.0001, 'it slips, but it does not fall'));
    }
});

test('what is more than enough does not help any more, and before it is stuck nobody needs to pull', () => {
    const heave = new Heave();
    assert.equal(heave.pull(3), false);
    while (heave.time < CALLED + 0.2) heave.update(STEP);
    assert.ok(heave.height <= STUCK + 0.001 && heave.pull(ENOUGH * 3) && heave.power === 1 && !heave.isRuck);
    while (heave.time < CALLED + RUCK + 0.02) heave.update(STEP);
    assert.ok(heave.isRuck);
    while (heave.time < CALLED + ROUND + 0.02) heave.update(STEP);
    assert.equal(heave.taps, 0, 'a new round, and new hands');
});

test('somebody in a hurry has it up there at once, whenever that is', () => {
    for (const when of [0, ALONE, CALLED + 0.4, 6]) {
        const heave = new Heave();
        while (heave.time < when) heave.update(STEP);
        heave.finish();
        assert.ok(heave.up !== null);
        for (let i = 0; i < 20; i++) heave.update(STEP);
        assert.equal(heave.height, 1);
        assert.equal(heave.dragged, 1);
    }
});

test('the Lower Village comes from outside, holds on, and then it hangs there', () => {
    try {
        for (const wing of [0, MAX_WING]) {
            view.wing = wing;
            assert.ok(lowerVillage(0, 1).every(({ feet: [x], hangs }) => x > view.right && !hangs), 'nobody has seen them yet');
            for (const dragged of seconds(0, 1.0001, 0.01)) {
                lowerVillage(dragged, dragged * 7).forEach(({ hand, feet, hangs }, i, all) => {
                    const where = `number ${i + 1} at ${dragged.toFixed(2)}`;
                    assert.ok([...hand, ...feet].every(Number.isInteger));
                    if (!hangs) return assert.equal(feet[1], 169, `${where}: whoever does not hang stands on the ground`);
                    assert.ok(feet[1] <= 169, `${where} is below the ground`);
                    assert.equal(feet[1] - hand[1], 39, 'arms do not get longer');
                    const holds = i ? all[i - 1].feet : [214, FLAG.from + (FLAG.to - FLAG.from) * dragged + FLAG.high]; // legs, or the corner of the flag
                    assert.ok(i < 2 && Math.abs(hand[1] - holds[1]) <= (i ? 6 : 62 - dragged * 54) && Math.abs(hand[0] - holds[0]) <= (i ? 6 : 26), `${where}: nobody floats`);
                });
            }
            for (const time of seconds(0, 5)) {
                const there = lowerVillage(1, time);
                assert.deepEqual(there.map(({ hangs }) => hangs), [true, true, false, false], 'two in the air, and two who pull at them');
                assert.ok(there.every(({ feet: [x] }) => x < 300 && x > 214) && Math.abs(there[2].hand[0] - there[1].feet[0]) < 6);
            }
        }
    } finally { view.wing = 0; }
    for (let many = 1; many <= 8; many++) {
        for (const dragged of [0, 1]) {
            const team = ropeTeam(guests(many), { dragged });
            assert.equal(team.length, many);
            team.forEach(({ x }, i) => assert.ok(x > -2 && x < 190 && (!i || team[i - 1].x - x >= 20), `${many}: ${x}`));
        }
    }
    assert.ok(['hang_0', 'hang_1', 'pull_0', 'pull_1'].every((pose) => POSES.folk.includes(pose)));
    assert.ok(FLAG.to < FLAG.from);
});

// --- One photograph ---------------------------------------------------------------------------------------------------------

test('everybody is on the photograph, nobody twice, and there is always a full row', () => {
    for (let many = 1; many <= 8; many++) {
        const players = guests(many);
        const seats = seatsFor(players);
        assert.equal(seats.length, 8);
        assert.deepEqual(seats.filter(({ player }) => player).map(({ player }) => player), players);
        const looks = seats.filter(({ look }) => look).map(({ look }) => look.id);
        assert.equal(new Set(looks).size, looks.length, `${looks}`);
        const front = seats.filter(({ back }) => !back);
        assert.ok(front.every(({ look, x }) => look && x > CUT.x + 20 && x < CUT.x + CUT.w - 20));
        for (const seat of front) for (const other of front) assert.ok(seat === other || Math.abs(seat.x - other.x) >= 60);
        const blinks = blinker(players);
        assert.ok(blinks >= 0 && blinks < many && blinks === blinker(guests(many)));
        for (const line of captionOf(players.map((player) => ({ ...player, player_name: 'MAXIMILIAN' })))) assert.ok(textWidth(line, '6px monospace') <= PRINT.w - 50, line);
    }
    assert.ok(PRINT.h <= 178 - 25, 'and it hangs above the shelf');
});

test('the word is said before they come, and they are there before the flash', () => {
    const { looks, cheese, pops, flash, hangs, croaks, lasts } = PHOTO;
    const order = [0, looks, cheese, ...pops, flash, hangs, croaks, lasts];
    assert.deepEqual(order, [...order].sort((a, b) => a - b));
    assert.ok(flash - pops.at(-1) > 0.6 && lasts - hangs > 3, 'and there is time to find oneself');
});

test('whoever wants it can take it home: shared on a phone, saved everywhere else, and no word if somebody changes their mind', async () => {
    const [document, create, revoke, later] = [globalThis.document, URL.createObjectURL, URL.revokeObjectURL, globalThis.setTimeout];
    const clicked = [];
    let blank = false;
    globalThis.document = {
        createElement: (what) => (what === 'a' ? { click() { clicked.push(this.download); }, remove() {} } : { getContext: () => ({ drawImage() {} }), toBlob(done) { done(blank ? null : new Blob(['x'])); } }),
        body: { append() {} }
    };
    URL.createObjectURL = () => 'blob:x';
    URL.revokeObjectURL = () => {};
    globalThis.setTimeout = () => 0;
    const warn = console.warn;
    console.warn = () => {};
    try {
        const photo = { width: 4, height: 4 };
        const phone = (share) => ({ canShare: ({ files }) => files.length === 1, share });
        assert.equal(await takeHome(photo, { navigator: phone(async ({ files }) => { assert.equal(files[0].type, 'image/png'); }) }), 'shared');
        assert.equal(await takeHome(photo, { navigator: phone(async () => { throw Object.assign(new Error(), { name: 'AbortError' }); }) }), 'kept');
        assert.equal(clicked.length, 0);
        assert.equal(await takeHome(photo, { navigator: phone(async () => { throw new Error('not allowed'); }) }), 'saved');
        assert.equal(await takeHome(photo, { navigator: {} }), 'saved');
        assert.deepEqual(clicked, ['bierfest-games.png', 'bierfest-games.png']);
        blank = true;
        assert.equal(await takeHome(photo, { navigator: {} }), 'failed');
    } finally {
        Object.assign(globalThis, { document, setTimeout: later });
        Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke });
        console.warn = warn;
    }
});

test('the office remembers who was on it, and nothing else', () => {
    const drawer = new Map();
    const storage = { getItem: (key) => drawer.get(key) ?? null, setItem: (key, value) => drawer.set(key, value) };
    const looks = LOOKS.slice(0, 8).map(({ id }) => id);
    assert.deepEqual(new Keepsake(storage).looks, []);
    new Keepsake(storage).keep([...looks, 'sepp']);
    assert.deepEqual(new Keepsake(storage).looks, looks);
    drawer.set(STORAGE_KEY, JSON.stringify(['sepp', 'the mayor', 7]));
    assert.deepEqual(new Keepsake(storage).looks, ['sepp']);
    for (const nonsense of ['{', '"sepp"', 'null']) { drawer.set(STORAGE_KEY, nonsense); assert.deepEqual(new Keepsake(storage).looks, []); }
    const full = new Keepsake({ getItem: () => null, setItem() { throw new Error('full'); } });
    full.keep(['resi']);
    assert.deepEqual(full.looks, ['resi']);
});

// --- One dance -----------------------------------------------------------------------------------------------------------------

test('he puts it down, he asks, she says yes, and nobody steps on anybody', () => {
    const [his, hers] = [MASTER, MAID].map(({ tags }) => tags.map(([name]) => name));
    for (const time of seconds(0, 40, 0.05)) {
        const { he, she, step } = coupleAt(time);
        assert.ok(his.includes(he.pose) && hers.includes(she.pose), `${he.pose}, ${she.pose}`);
        assert.ok([he.x, she.x].every(Number.isInteger) && step >= 0 && step < 6);
        if (he.pose === 'dance') assert.ok(she.pose === 'dance' && he.flip !== she.flip && Math.abs(he.x - she.x) === 17 && (he.x < she.x) === !he.flip, 'they look at each other');
        assert.ok(Math.min(he.x, she.x) > 130 && Math.max(he.x, she.x) < 200);
    }
    assert.equal(coupleAt(SIGNS).he.pose, 'dance', 'before that nobody may leave');
    assert.ok(!massAt(1).stands && massAt(3).left === 1 && massAt(12).gone);
});

test('everybody else goes home: the bus without the five, the band one by one, and the tuba stays', () => {
    try {
        for (const wing of [0, MAX_WING]) {
            view.wing = wing;
            assert.deepEqual(busAt(BUS.from - 0.1), { bus: null, five: null });
            const seen = seconds(BUS.them, 30).map(busAt).filter(({ bus, five }) => bus !== null && five);
            assert.ok(seen.length > 5 && seen.every(({ bus, five }) => five.every((x) => x < bus)), 'nobody has ever caught it');
            assert.deepEqual(busAt(40), { bus: null, five: null });
        }
    } finally { view.wing = 0; }
    const parts = Object.keys(LEAVE);
    const there = (time) => [...parts, 'tuba'].filter((part) => stillThere(part, time)).length;
    assert.equal(there(0), 7);
    for (const time of seconds(0, 90)) { assert.ok(there(time + 0.1) <= there(time)); assert.ok(homewards(time).length <= 2); }
    assert.equal(there(TUBA.alone), 1);
    assert.ok(there(TUBA.goes + 1) === 0 && TUBA.dark > TUBA.goes, 'somebody has still got the light on');
    let before = 0;
    for (const time of seconds(0, 40)) { const broom = broomAt(time); if (!broom) continue; assert.ok(broom.reach >= before - 1e-9 && broom.reach <= 1); before = broom.reach; }
    assert.equal(before, 1, 'all of it');
});

test('whatever can be heard behind them is known to somebody', () => {
    const elsewhere = ['moo', 'burp', 'honk', 'engine', 'sweep'];
    for (const [moment, what] of NOISES) assert.ok(moment > 0 && (elsewhere.includes(what) || FAREWELLS.includes(what)), what);
    playNoise(null, 'thud');
    playNoise({ ctx: null }, 'thud');
});

// --- Signs, and all of it together -----------------------------------------------------------------------------------------------

test('the signs do not overlap, their words fit, and each of them has a key', () => {
    for (const buttons of [FAREWELL_BUTTONS, PHOTO_BUTTONS]) buttons.forEach(({ x, w, key, label }, i) => {
        assert.ok(x >= 0 && x + w <= 320 && (!i || buttons[i - 1].x + buttons[i - 1].w < x));
        assert.ok(textWidth(`${key}${label}`, 'bold 7px monospace') <= w - 6, label);
    });
    const press = (key) => ({ isJustPressed: (one) => one === key });
    const signs = new Signs({});
    signs.put(FAREWELL_BUTTONS);
    signs.press(press('START'));
    assert.equal(signs.exit, null, 'whoever is still clapping');
    signs.update(2);
    for (const [key, exit] of [['BUTTON_A', 'REMATCH'], ['BUTTON_B', 'SLATE'], ['ROW_UP', 'PHOTO'], ['START', 'LOBBY']]) { signs.press(press(key)); assert.equal(signs.exit, exit); }
    signs.reset();
    signs.press(press('ROW_UP'));
    assert.equal(signs.exit, null, 'on the podium there is no photograph');
});

/** Notes which pictures have been painted; every colour has to be one, and nothing may be half a pixel off. */
const whole = (...at) => assert.ok(at.every(Number.isInteger), `half a pixel: ${at}`);
const paint = {
    font: '', textAlign: '', save() {}, restore() {}, translate: whole, scale() {}, beginPath() {}, clip() {}, rect: whole, clearRect: whole, fillRect: whole,
    drawImage(picture, x, y) { assert.ok(picture, 'no picture'); whole(x, y); },
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
    createImageData: (w, h) => ({ data: { buffer: new ArrayBuffer(w * h * 4), length: w * h * 4 }, width: w, height: h }), putImageData() {},
    set fillStyle(value) { assert.equal(typeof value, 'string'); assert.ok(!/NaN|undefined/.test(value), value); },
    get fillStyle() { return '#000000'; }
};

test('all of it can be painted at any moment, for one and for eight, narrow and wide', async () => {
    globalThis.document ??= { createElement: () => ({ getContext: () => paint }) };
    const { default: Actor } = await import('../js/ui/opening/Actor.js');
    const { default: BrassBand } = await import('../js/shared/tent/BrassBand.js');
    const { BAND } = await import('../js/ui/ceremonyStage.js');
    const played = [];
    const musicPlayer = { isPlaying: false, stop() { this.isPlaying = false; }, getCurrentBeat: () => 3.2, getNotes: () => null, playSponsorAnthem(_, __, options) { this.isPlaying = true; played.push(options); }, playTrack(track) { this.isPlaying = true; played.push(track); } };
    try {
        for (const [wing, many] of [[0, 1], [MAX_WING, 8], [0, 8]]) {
            view.wing = wing;
            const kept = [];
            const end = new Farewell({
                renderer: { ctx: paint, renderStatusHeader(...words) { assert.ok(words.every((word) => word.length)); } }, synth: new Proxy({}, { get: (_, name) => (name === 'ctx' ? null : () => {}) }), musicPlayer, input: { isMobileMode: () => true },
                song: () => 'lullaby', signs: new Signs({}), band: new BrassBand(Math.random, BAND), actors: { he: new Actor(MASTER), she: new Actor(MAID) }, keep: (looks) => kept.push(looks)
            });
            end.start({ results: guests(many), label: 'SOBER CHAMPION 0.0‰' });
            for (const [picture, most] of [['flag', 14], ['photo', 9], ['dance', 105]]) {
                played.length = 0;
                end.show(picture);
                let over = false;
                for (let t = 0; t < most && !over; t += 1 / 12) { over = end.update(1 / 12); end.pull(1); if (picture !== 'dance' || t < 45 || Math.round(t * 12) % 24 === 0) end.render(() => {}); }
                assert.equal(over, picture !== 'dance', picture);
                if (picture === 'flag') assert.ok(played.length > 3 && played.at(-1).startAtChorus && played.slice(1, -1).every(({ startAtBeat }) => startAtBeat === 3), 'the band gets on as far as the flag does');
            }
            assert.equal(kept.length, 1);
            assert.ok(end.isOver && end.hearts.length <= 6);
            end.hang(true);
            end.render(() => {});
            end.signs.lock = 0;
            end.tap(260, 189);
            assert.equal(end.hangs, null, 'BACK');
        }
    } finally { view.wing = 0; }
});
