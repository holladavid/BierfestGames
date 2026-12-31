/**
 * The prize-giving: a script that fits its music, everybody who has taken part and nobody twice, hands that clap and never
 * end anything, and a way out for whoever is in a hurry.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { textWidth } from '../js/render/PixelFont.js';
import { MAX_WING, view } from '../js/render/view.js';
import { LOOKS } from '../js/shared/athlete/looks.js';
import { STORIES } from '../js/shared/athlete/stories.js';
import { POSES } from '../js/shared/fair/folk.js';
import { CAST } from '../js/shared/tent/firstRow.js';
import { HATLESS, MAID, MASTER } from '../js/ui/opening/leads.js';
import PrizeGiving from '../js/ui/PrizeGiving.js';
import Applause, { SNAP } from '../js/ui/prizegiving/Applause.js';
import { GAITS, gaitAt } from '../js/ui/prizegiving/gaits.js';
import {
    BEDS, BOOM, CALL, MARKS, MEADOW, MORNING_LASTS, allThere, bedsFor, calledAt, cowHasHat, entranceOf, henAt, leadsAt, masterAt, sleeperAt, walkAt, wordsAt
} from '../js/ui/prizegiving/script.js';
import { rowOf } from '../js/ui/prizegiving/villagers.js';

const song = (id) => JSON.parse(fs.readFileSync(new URL(`../data/music/${id}.json`, import.meta.url), 'utf8'));
const seconds = (from, to, step = 1 / 20) => Array.from({ length: Math.round((to - from) / step) }, (_, i) => from + i * step);
const tagsOf = ({ tags }) => tags.map(([name]) => name);
const SIDE = [...POSES.runner, ...POSES.folk];

// --- The script -------------------------------------------------------------------------------------------------

test('the mallet comes down where the flute would have had her last note', () => {
    const { tempo_bpm: bpm, ym2149_channels: { channel_A: { track } } } = song('morgenstimmung');
    const last = track.findLastIndex(({ note }) => note !== 'REST');
    const ends = (track.slice(0, last + 1).reduce((sum, { duration }) => sum + duration, 0) * 60) / bpm;
    assert.ok(Math.abs(ends - BOOM) < 0.05, `the tune stops after ${ends} s, the keg rings at ${BOOM} s`);
});

test('the march begins when the trumpets are done, and the first one comes in after that', () => {
    const { tempo_bpm: bpm, loop_start_beat: from, loop } = song('radetzky');
    assert.ok(loop);
    assert.ok(Math.abs((from * 60) / bpm - CALL) < 0.01);
    for (let many = 1; many <= 8; many++) assert.ok(entranceOf(many).arrives[0] > CALL);
});

test('he finds his hat, and she has had it all the time', () => {
    for (const time of seconds(0, MORNING_LASTS)) {
        const { pose, x, hatless } = masterAt(time);
        assert.ok(tagsOf(hatless ? HATLESS : MASTER).includes(pose), pose);
        assert.equal(cowHasHat(time), hatless, `there is one hat, and at ${time} s it is ${hatless ? 'nowhere' : 'there twice'}`);
        assert.ok(x < MEADOW.keg, 'he does not walk through the keg');
        assert.ok(['sits', 'stands', 'pecks', 'flutters'].includes(henAt(time).kind));
    }
    const steps = seconds(0, MORNING_LASTS, 1 / 60).map((time) => masterAt(time).x);
    steps.slice(1).forEach((x, i) => assert.ok(x - steps[i] >= 0 && x - steps[i] < 3, `he jumps from ${steps[i]} to ${x}`));
    assert.equal(masterAt(BOOM).pose, 'strike');
    assert.equal(masterAt(5.5).x, masterAt(5.9).x, 'nobody walks while talking to a lady');
});

test('one of them talks at a time, and it fits into the picture', () => {
    for (const time of seconds(0, MORNING_LASTS)) assert.ok(!(henAt(time).says && wordsAt(time)), `two bubbles at ${time} s`);
    for (const text of ['LADIES AND GENTLEMEN: THE SURVIVORS!', 'MADAM. MY HAT.']) assert.ok(textWidth(text, '6px monospace') < 200, text);
});

test('everybody sleeps until the keg rings, and is awake when the picture ends', () => {
    BEDS.forEach((bed, i) => {
        assert.equal(sleeperAt(BOOM - 0.01, i).awake, false);
        assert.deepEqual([sleeperAt(MORNING_LASTS, i).awake, sleeperAt(MORNING_LASTS, i).up], [true, 0]);
        for (const time of seconds(BOOM, MORNING_LASTS)) assert.ok(sleeperAt(time, i).pose === 'dizzy' || SIDE.includes(sleeperAt(time, i).pose) || !sleeperAt(time, i).awake);
        BEDS.slice(i + 1).forEach((other) => assert.ok(Math.abs(bed.x - other.x) >= 46 || Math.abs(bed.y - other.y) >= 20, 'nobody lies on anybody'));
        assert.ok(bed.x > 24 && bed.x < 296);
    });
});

test('whoever brings a chair to bed gets one at the back, and nobody is lost', () => {
    for (let many = 1; many <= 8; many++) {
        for (let at = 0; at < many; at++) {
            const looks = LOOKS.filter(({ id }) => id !== 'sepp').slice(0, many).map(({ id }) => id);
            looks[at] = 'sepp';
            const beds = bedsFor(looks);
            assert.deepEqual([...beds].sort(), [...looks].sort());
            if (many > 1) assert.ok(BEDS[beds.indexOf('sepp')].y < 170, `${many} sleep here, and he is number ${at + 1}`);
        }
    }
});

test('one to eight march in: all of them get a place, nobody overtakes, and nobody waits for long', () => {
    for (const short of [false, true]) {
        for (let many = 1; many <= 8; many++) {
            const plan = entranceOf(many, { short });
            const where = `${many} of them${short ? ', short' : ''}`;
            assert.equal(plan.marks.length, many);
            plan.marks.forEach((mark, i) => {
                assert.ok(mark >= 12 && mark <= MARKS.maid - 16, `${where}: ${mark}`);
                if (i) assert.ok(plan.marks[i - 1] - mark >= 20 && plan.arrives[i] > plan.arrives[i - 1], where);
            });
            assert.ok(plan.lasts <= (short ? 7 : 16), `${where}: ${plan.lasts} s`);
            assert.ok(allThere(plan.lasts, plan) && !allThere(plan.arrives.at(-1), plan));
            for (const time of seconds(0, plan.lasts, 0.1)) {
                const ways = plan.marks.map((mark, i) => walkAt(time, mark, plan.arrives[i]).x);
                ways.slice(1).forEach((x, i) => assert.ok(ways[i] - x >= 12, `${where}: ${i + 2} runs into ${i + 1} at ${time} s`));
                const { he, she } = leadsAt(time, plan);
                assert.ok(tagsOf(MASTER).includes(he.pose) && tagsOf(MAID).includes(she.pose), `${he.pose}, ${she.pose}`);
                assert.ok(he.x > she.x && (time < plan.leads || she.x > ways[0]), `${where}: who is in front at ${time} s?`);
            }
            const called = seconds(0, plan.lasts, 0.05).map((time) => calledAt(time, plan)).filter((who) => who !== null);
            assert.deepEqual([...new Set(called)], plan.marks.map((_, i) => i), 'every name is on the board once');
        }
    }
});

// --- Who comes ------------------------------------------------------------------------------------------------------

test('each of the sixteen has a way of coming in, and all of it has been drawn', () => {
    for (const { id } of LOOKS) {
        assert.ok(GAITS[id], `${id} has not decided yet`);
        for (const merry of [false, true]) for (const cheers of [false, true]) for (const since of seconds(-4, 4, 0.13)) {
            const { pose, dx } = gaitAt(id, { time: since + 9, since, merry, cheers });
            assert.ok(SIDE.includes(pose), `${id}: ${pose}`);
            assert.ok(Math.abs(dx) <= 2);
        }
        assert.ok(textWidth(STORIES[id].job, '7px monospace') <= 122, `${STORIES[id].job} on the board`);
    }
    const ways = new Set(Object.values(GAITS).map((gait) => JSON.stringify([gait.walks, gait.pace, gait.greets, gait.with])));
    assert.ok(ways.size >= 14, `${ways.size} ways of coming in`);
});

test('nobody of the first row is there twice, however wide the picture is', () => {
    for (const wing of [0, 40, MAX_WING]) {
        const row = rowOf({ left: -wing, right: 320 + wing });
        assert.equal(new Set(row.map(({ who }) => who)).size, row.length);
        assert.ok(row.every(({ who }) => CAST[who]));
        assert.ok(row[0].x <= 20 - wing + 12 && row.at(-1).x >= 300 + wing - 12, `there is a gap at the edge of ${wing}`);
    }
});

// --- Hands -----------------------------------------------------------------------------------------------------------

test('the more hands, the more of the village; and in the end the hats fly', () => {
    const applause = new Applause();
    const row = Array.from({ length: 11 }, (_, n) => n);
    const clapping = (polite) => row.filter((n) => applause.claps(n, polite)).length;
    assert.equal(clapping(0), 0);
    assert.ok(clapping(0.3) >= 2 && clapping(0.3) <= 6, `${clapping(0.3)} out of politeness`);
    let before = 0;
    let taps = 0;
    while (!applause.tap(1)) {
        assert.ok(clapping(0) >= before);
        before = clapping(0);
        assert.ok(++taps < 30);
    }
    assert.equal(before, row.length, 'all of them');
    assert.equal(applause.hats, 1);
    assert.ok(applause.together(null));
    applause.update(SNAP + 0.01);
    assert.ok(!applause.together(null) && applause.together(3.1) && !applause.together(3.6));
    for (let i = 0; i < 20; i++) applause.update(0.5);
    assert.equal(clapping(0), 0, 'and it dies down again');
    assert.equal(applause.tap(0), false);
});

// --- Pictures ------------------------------------------------------------------------------------------------------------

const whole = (...at) => assert.ok(at.every(Number.isInteger), `half a pixel: ${at}`);
const paint = {
    font: '', textAlign: '', save() {}, restore() {}, translate: whole, scale() {}, beginPath() {}, clip() {}, rect: whole, clearRect: whole, fillRect: whole,
    drawImage(picture, x, y) { assert.ok(picture, 'no picture'); whole(x, y); },
    createImageData: (w, h) => ({ data: { buffer: new ArrayBuffer(w * h * 4), length: w * h * 4 }, width: w, height: h }), putImageData() {},
    set fillStyle(value) { assert.equal(typeof value, 'string'); assert.ok(!/NaN|undefined/.test(value), value); },
    get fillStyle() { return '#000000'; }
};
globalThis.document ??= { createElement: () => ({ getContext: () => paint }) };

test('everybody can be painted at any moment, sober, merry and in a barrow, narrow and wide', () => {
    for (const [wing, from] of [[0, 0], [MAX_WING, 8]]) {
        view.wing = wing;
        for (const promille of [0, 1.4, 2.3]) {
            const { show, step } = stage(8);
            show.renderer = { ctx: paint, renderStatusHeader() {} };
            show.players = LOOKS.slice(from, from + 8).map(({ id, name }, i) => ({ id: `p${i}`, name, look: id, promille }));
            show.hats.fly();
            while (show.picture !== 'podium') {
                show.render();
                step(0.35);
            }
        }
    }
    view.wing = 0;
});

// --- The whole evening's end --------------------------------------------------------------------------------------------

/** A prize-giving without a picture. Whatever is played is noted down. */
function stage(many, options = {}) {
    const heard = [];
    const synth = new Proxy({}, { get: (_, name) => (name === 'ctx' ? null : () => {}) });
    const musicPlayer = {
        isPlaying: false, stop() { this.isPlaying = false; }, getCurrentBeat: () => 0, getNotes: () => null,
        playTrack(track, _, { startAtBeat = 0 } = {}) { this.isPlaying = true; heard.push([track.id, startAtBeat]); }, playSponsorAnthem(sponsor) { heard.push([sponsor.id, 0]); }
    };
    const players = LOOKS.slice(0, many).map(({ id, name }, i) => ({ id: `p${i}`, name, look: id, sponsor: { id: `s${i}` }, promille: i * 0.35 }));
    const results = [...players].reverse().map(({ id, name, look, sponsor }, i) => ({ player_id: id, player_name: name, look, sponsor, calculated_score: 9 - i }));
    const cuts = [];
    const kept = [];
    let taps = { left: 0, right: 0 };
    const input = { isMobileMode: () => true, takeTaps: () => { const now = taps; taps = { left: 0, right: 0 }; return now; } };
    const show = new PrizeGiving({
        renderer: {}, synth, musicPlayer, input, tracks: () => ({ morgenstimmung: { id: 'morgenstimmung' }, radetzky: { id: 'radetzky' }, hoch: { id: 'hoch' }, gute_nacht: { id: 'gute_nacht' } }), keep: (looks) => kept.push(looks), cut: () => cuts.push(show.picture)
    });
    show.start(results, players, options);
    let held = {};
    const step = (time, keys = {}) => {
        for (let t = 0; t < time - 1e-9; t += 1 / 60) {
            const was = held;
            held = keys;
            show.update(1 / 60, { ...input, isPressed: (key) => Boolean(held[key]), isJustPressed: (key) => Boolean(held[key] && !was[key]) });
        }
    };
    return { show, step, heard, cuts, kept, players, results, tap: (left, right = 0) => { taps.left += left; taps.right += right; } };
}

test('from the meadow to the last dance: from one to eight, each picture with its music, and nobody has to do anything', () => {
    for (let many = 1; many <= 8; many++) {
        const { show, step, heard, cuts, kept, players, results } = stage(many);
        const seen = [];
        let time = 0;
        for (; !show.isOver && time < 120; time += 0.1) {
            if (seen.at(-1) !== show.picture) seen.push(show.picture);
            step(0.1);
        }
        assert.deepEqual(seen, ['morning', 'entrance', ...(many > 3 ? ['desk'] : []), 'podium', 'flag', 'photo', 'dance'], `${many} players`);
        assert.deepEqual(cuts, seen.slice(0, -1));
        const songs = heard.map(([id]) => id);
        assert.deepEqual(songs.filter((id, i) => id !== songs[i - 1]), ['morgenstimmung', 'radetzky', 'hoch', results[0].sponsor.id, 'gute_nacht']);
        assert.ok(time < (many > 3 ? 102 : 80), `${many} players: ${time} s until somebody can leave`);
        assert.deepEqual(kept, [results.map(({ look }) => look)], 'all of them are on the photograph, once');
        assert.deepEqual(show.players, players, 'they come in as they have signed up: nobody can guess anything');
        assert.equal(show.podium.standings, results);
        assert.equal(show.exitAction, null);
    }
});

test('a tap is a pair of hands, and never the end', () => {
    const { show, step, tap } = stage(3);
    tap(1);
    step(0.1);
    assert.equal(show.applause.taps, 0, 'the tap that has opened this');
    step(1);
    while (!show.isOver) {
        const { picture } = show;
        tap(1, 1);
        step(0.2);
        assert.ok(show.picture !== picture || !show.isOver || picture === 'dance');
    }
    assert.ok(show.applause.taps > 100 && show.applause.hats > 1, `${show.applause.taps} claps`);
    step(2);
    assert.equal(show.handleCanvasTap(160, 90), true);
    step(0.2);
    assert.ok(show.exitAction === null && show.farewell.hearts.length, 'wishing them well, although there are signs now');
    show.handleCanvasTap(160, 189);
    assert.equal(show.exitAction, 'LOBBY');
});

test('SHORTER, PLEASE: to the point of each picture, and then on', () => {
    const { show, step } = stage(8);
    const press = () => { step(0.4); step(0.05, { START: true }); step(0.05); };
    step(0.2, { START: true });
    assert.ok(show.picture === 'morning' && show.time < 1, 'not by the press that has opened it');
    step(1);
    press();
    assert.ok(show.picture === 'morning' && show.time > BOOM - 0.5 && show.time < BOOM, 'the keg still rings');
    step(0.5);
    press();
    assert.equal(show.picture, 'entrance');
    press();
    assert.ok(show.picture === 'entrance' && show.time > show.plan.arrives.at(-1), 'everybody is there');
    press();
    assert.deepEqual([show.picture, show.desk.atOnce], ['desk', false]);
    press();
    assert.deepEqual([show.picture, show.desk.atOnce, show.sheet.guests.length], ['desk', true, 5], 'all of them on one sheet');
    press();
    assert.equal(show.picture, 'podium');
    press();
    assert.ok(!show.isOver && show.podium.timer < show.podium.plan.calls[0] && show.podium.awarded === 2, 'nobody shall miss who has won');
    press();
    assert.equal(show.podium.awarded, 3);
    assert.ok(!show.isOver && show.podium.wish.isOn && show.podium.wish.time < 1, 'nor what for');
    press();
    assert.deepEqual([show.picture, show.farewell.isPulling], ['flag', true]);
    press();
    assert.ok(show.picture === 'flag' && !show.farewell.isPulling, 'it is up there, and so are they');
    press();
    assert.equal(show.picture, 'photo');
    press();
    assert.ok(show.picture === 'photo' && show.farewell.time > 4 && show.farewell.time < 5, 'right before the flash');
    press();
    assert.ok(show.picture === 'dance' && !show.isOver);
    press();
    assert.ok(show.isOver);
    assert.equal(show.exitAction, null);
    step(1.2);
    press();
    assert.equal(show.exitAction, 'LOBBY');
});

test('a rematch does not sleep again, and is quickly there', () => {
    const { show, step, heard } = stage(8, { short: true });
    assert.equal(show.picture, 'entrance');
    assert.deepEqual(heard, [['radetzky', 8]], 'without the call of the trumpets');
    let time = 0;
    for (; show.picture === 'entrance'; time += 0.1) step(0.1);
    assert.ok(time < 7.5, `${time} s`);
    assert.deepEqual([show.picture, show.desk.atOnce], ['desk', true], 'one certificate has to do');
    for (; !show.isOver && time < 60; time += 0.1) step(0.1);
    assert.ok(time < 39, `${time} s for all of it`);
    assert.ok(show.podium.wish.isOver, 'whoever wins twice gets it twice');
    assert.deepEqual([show.picture, show.podium.phase], ['podium', 'CELEBRATE'], 'they have been on a photograph already');
});

test('whoever has not played is not there, and if nobody has a place there is only the podium', () => {
    const { show, results, players } = stage(4);
    show.start(results.slice(0, 2), players);
    assert.deepEqual(show.players.map(({ id }) => id), ['p2', 'p3']);
    show.start(results, []);
    assert.equal(show.picture, 'podium');
});

test('the phone in a pocket: silence, and then this picture once more', () => {
    const { show, step, heard } = stage(2);
    step(3);
    show.setHidden(true);
    assert.equal(show.musicPlayer.isPlaying, false);
    show.setHidden(false);
    assert.deepEqual([show.picture, show.time, heard.length], ['morning', 0, 2]);
});

test('in the silence before gold a tap is a mistake, and nothing moves', () => {
    const { show, step, tap } = stage(3);
    show.show('podium');
    step(1);
    while (!show.podium.hushed) step(0.05);
    const [{ taps }, { scenery }] = [show.applause, show.podium];
    tap(1);
    step(0.1);
    assert.equal(show.applause.taps, taps, 'nobody claps');
    assert.ok(show.podium.timer - show.podium.shushed < 0.2, 'and everybody turns round');
    step(0.6);
    assert.equal(show.podium.scenery, scenery, 'the wheel stands still');
    while (show.podium.hushed) step(0.05);
    step(0.1);
    assert.ok(show.podium.scenery > scenery);
});

test('the final result hangs behind a sign of its own, and any tap takes it away again', () => {
    const { show, step } = stage(5, { short: true });
    show.show('podium');
    step(1);
    for (let i = 0; i < 3; i++) { show.shorten(); step(0.4); }
    step(0.8);
    assert.ok(show.isOver);
    show.handleCanvasTap(270, 189);
    step(0.1);
    assert.ok(show.slate !== null && show.exitAction === null);
    assert.equal(show.controls().labels.start, 'BACK');
    step(0.5);
    show.handleCanvasTap(160, 90);
    assert.equal(show.slate, null);
    step(0.5);
    step(0.05, { BUTTON_B: true });
    assert.ok(show.slate !== null, 'the same with a key');
    step(0.5);
    step(0.05, { BUTTON_B: true });
    assert.equal(show.exitAction, 'LOBBY');
});
