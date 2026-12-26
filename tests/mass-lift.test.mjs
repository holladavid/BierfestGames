/**
 * Mass Lift without a browser: bots hold the mug, time is simulated.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import DisciplineRunner from '../js/disciplines/DisciplineRunner.js';
import massLift from '../js/disciplines/mass-lift/index.js';
import MassLiftRun from '../js/disciplines/mass-lift/MassLiftRun.js';
import Arm, { LEVEL } from '../js/disciplines/mass-lift/Arm.js';
import { NUISANCES, ROUND, nuisance } from '../js/disciplines/mass-lift/nuisances.js';
import { LINES, TRICKS, TRICK_TEXTS } from '../js/disciplines/mass-lift/tricks.js';
import { FINALE } from '../js/disciplines/mass-lift/timing.js';
import { LAST_LINE, lastLineNotes, songBeat, syllableAt } from '../js/disciplines/mass-lift/sounds.js';
import ScoringScreen from '../js/ui/ScoringScreen.js';
import { LOOKS } from '../js/shared/athlete/looks.js';
import { PERKS } from '../js/shared/athlete/perks.js';
import { noteToMidi } from '../js/audio/YmReplayer.js';
import { textWidth } from '../js/render/PixelFont.js';
import { SMALL } from '../js/render/glyphs.js';
import { hands, seeded } from './bots.mjs';

const synth = new Proxy({}, { get: (_, key) => (key === 'ctx' ? null : () => {}) });
const track = (name) => JSON.parse(fs.readFileSync(new URL(`../data/music/${name}.json`, import.meta.url), 'utf8'));
const press = (a, b = false) => ({
    isPressed: (action) => action === 'BUTTON_A' && a,
    isJustPressed: (action) => action === 'BUTTON_B' && b
});

function begin(look = 'sepp', extra = {}) {
    const said = [];
    const run = new MassLiftRun({
        player: { look, name: 'BOT', promille: 0 }, synth, say: (text) => said.push(text), isMobile: () => false, random: seeded(5), ...extra
    });
    run.countIn(0);
    run.begin();
    run.said = said;
    return run;
}

/** Holds as steadily as it goes. `until(run)` ends it early; returns true when the mug is down. */
function hold(run, { until = () => false, breathe = () => false, fps = 60, seconds = 90 } = {}) {
    for (let t = 0; t < seconds && !until(run); t += 1 / fps) {
        const lift = run.arm.height + run.arm.speed * 0.15 < 0;
        if (run.play(1 / fps, press(lift, breathe(run)))) return true;
        run.animate(1 / fps);
    }
    return false;
}
const at = (second) => (run) => run.elapsed >= second;

// --- The arm -----------------------------------------------------------------

test('the time curve: 4.0 for ten seconds, then 0.2 a second, 10.0 from forty', () => {
    const points = [[0, 1], [5, 2.5], [10, 4], [20, 6], [30, 8], [32, 8.4], [40, 10], [2702, 10]];
    for (const [time, score] of points) assert.equal(MassLiftRun.scoreForTime(time), score, `${time} s`);
});

test('no simple pattern gets far, a steady hand does, and breathing pays', () => {
    const lasts = (choose) => {
        const arm = new Arm({ random: seeded(3) });
        for (let frame = 0; frame < 60 * 90; frame++) if (arm.update(1 / 60, choose(arm, frame)) === 'down') return arm.time;
        return Infinity;
    };
    const idle = lasts(() => false);
    assert.ok(idle > 2.2 && idle < 5, `doing nothing: ${idle}`); // time enough to find the button
    assert.ok(lasts(() => true) < 13, 'just holding the button');
    assert.ok(lasts((arm, frame) => frame % 10 < 5) < 19, 'hammering');
    const steady = lasts((arm) => arm.height + arm.speed * 0.15 < 0);
    assert.ok(steady > 32 && steady < 60, `a steady hand: ${steady}`);

    const [plain, breathing] = [begin(), begin()];
    hold(plain);
    hold(breathing, { breathe: (run) => run.cooldown <= 0 && run.arm.steady });
    assert.ok(breathing.elapsed > plain.elapsed + 5, `${breathing.elapsed} against ${plain.elapsed}`);
});

test('off the cord the arm tires faster', () => {
    const [level, high] = [0, 0.9].map((height) => {
        const arm = new Arm({ random: () => 0 });
        for (let i = 0; i < 240; i++) {
            arm.height = height;
            arm.speed = 0;
            arm.step(true);
        }
        return arm.burn;
    });
    assert.ok(high > level * 4, `${high} against ${level}`);
});

test('the frame rate makes no difference', () => {
    const times = [30, 60, 144].map((fps) => {
        const run = begin();
        hold(run, { fps });
        return run.elapsed;
    });
    assert.ok(Math.max(...times) - Math.min(...times) < 4, times.join(', '));
});

test('who has been drinking trembles more', () => {
    const [sober, drunk] = [0, 1.2].map((promille) => new Arm({ promille }).tremor);
    assert.ok(drunk > sober * 2);
});

test('a jerk sends beer over the rim: a mistake, a yellow card, a lighter sausage', () => {
    const run = begin();
    hold(run, { until: at(3) });
    const before = run.arm.burn;
    run.arm.kick(4);
    run.play(1 / 60, press(false));
    assert.equal(run.spills, 1);
    assert.equal(run.card, 0);
    assert.ok(run.arm.burn > before + 0.015);
    assert.ok(run.mass.level < 1);
    run.play(1 / 60, press(false));
    assert.equal(run.spills, 1, 'not every frame again');
});

// --- The breath and the visitors --------------------------------------------------

test('a breath needs a break, and is worth more on the cord', () => {
    const gain = (height) => {
        const run = begin();
        hold(run, { until: at(6) });
        run.arm.burn = 0.5;
        run.arm.height = height;
        run.breathe();
        return 0.5 - run.arm.burn;
    };
    assert.ok(gain(0) > gain(LEVEL + 0.3) * 2);
    const run = begin();
    hold(run, { until: at(6) });
    run.arm.burn = 0.5;
    run.arm.height = 0;
    run.breathe();
    const after = run.arm.burn;
    run.breathe();
    assert.equal(run.arm.burn, after, 'twice in a row');
    assert.equal(run.breaths, 1);
});

test('the visitors come at the same second for everybody, and announce themselves', () => {
    for (const { hits, seconds } of NUISANCES) {
        assert.ok(hits >= 1, 'less than a second of warning');
        assert.ok(seconds > hits);
    }
    assert.equal(nuisance(NUISANCES.length).at, NUISANCES[0].at + ROUND);
    const seen = ['sepp', 'mitzi'].map((look) => {
        const run = begin(look);
        const kinds = [];
        hold(run, {
            until: (r) => {
                r.visitors.forEach((one) => { if (!kinds.includes(one.kind)) kinds.push(one.kind, Math.round(one.at)); });
                return r.elapsed > 33;
            }
        });
        return kinds;
    });
    assert.deepEqual(seen[0], NUISANCES.flatMap(({ kind, at: second }) => [kind, second]));
    assert.deepEqual(seen[1], seen[0]);
});

test('Waldi takes a bite, unless he is blown away', () => {
    const dog = NUISANCES.find(({ kind }) => kind === 'dog');
    const strength = (breathe) => {
        const run = begin();
        hold(run, { until: at(dog.at + 1) });
        run.arm.burn = 0.3;
        run.cooldown = 0;
        run.arm.height = 0;
        if (breathe) run.breathe();
        const before = run.arm.burn;
        hold(run, { until: at(dog.at + dog.hits + 0.1) });
        return { lost: run.arm.burn - before, said: run.said, gone: run.visitors.find((one) => one.kind === 'dog').gone };
    };
    const [fed, shooed] = [strength(false), strength(true)];
    assert.ok(fed.lost > shooed.lost + 0.045);
    assert.equal(fed.gone, null);
    assert.ok(shooed.gone > 0);
    assert.ok(fed.said.includes('HE GOT A PIECE!') && !shooed.said.includes('HE GOT A PIECE!'));
});

test('a breath takes the wasp away, and its trembling', () => {
    const wasp = NUISANCES.find(({ kind }) => kind === 'wasp');
    const run = begin();
    hold(run, { until: at(wasp.at + wasp.hits + 0.2) });
    assert.equal(run.arm.shakes.length, 1);
    run.cooldown = 0;
    run.breathe();
    assert.equal(run.arm.shakes.length, 0);
});

// --- The tent -----------------------------------------------------------------------

test('the tent goes from a song to holding its breath to counting', () => {
    const run = begin();
    run.musicPlayer = { isPlaying: true, getCurrentBeat: () => run.elapsed * 2, getNotes: () => null, stop() {} };
    const doing = {};
    hold(run, { until: (r) => { doing[Math.floor(r.elapsed)] ??= r.tent.doing; return r.elapsed > 29; } });
    assert.equal(doing[4], 'sway');
    assert.equal(doing[22], 'breath');
    assert.equal(doing[28], 'count');
    assert.ok(run.heat() < 0.1, 'and it is quiet');
});

test('the best of the evening and the world record are called out', () => {
    const run = begin('sepp', { best: { value: 12.5, name: 'VRONI' }, record: 14 });
    hold(run, { until: at(15) });
    assert.ok(run.said.includes('VRONI IS BEATEN!'));
    assert.ok(run.said.includes('WORLD RECORD!'));
    const other = begin('sepp', { best: { value: 12.5, name: 'VRONI' } });
    hold(other, { until: at(12) });
    assert.ok(!other.said.includes('VRONI IS BEATEN!'));
});

test('the song: two beats a second, and after a pause it goes on where the clock is', () => {
    const song = track('mass_lift');
    assert.equal(song.tempo_bpm, 120);
    assert.equal(songBeat(song, 7), 7);
    assert.equal(songBeat(song, song.total_beats), song.loop_start_beat);
    assert.equal(songBeat(song, song.total_beats + 3), song.loop_start_beat + 3);

    const played = [];
    const player = {
        isPlaying: false, currentTrackId: null, getTrack: (id) => (id === 'mass_lift' ? song : undefined),
        getCurrentBeat: () => 0, getNotes: () => null,
        playTrack(data, _bac, { startAtBeat }) { this.isPlaying = true; this.currentTrackId = data.id; played.push(startAtBeat); },
        stop() { this.isPlaying = false; }
    };
    const run = begin('sepp', { musicPlayer: player });
    hold(run, { until: at(5) });
    run.onPause();
    assert.equal(player.isPlaying, false);
    hold(run, { until: at(5.1) });
    assert.equal(played.length, 2);
    assert.ok(Math.abs(played[1] - 10) < 0.2, `${played[1]}`);
    run.destroy();
    assert.equal(player.isPlaying, false);
});

test('the last line is the last line of the song, and the lullaby its first', () => {
    const song = track('bier_her').ym2149_channels.channel_A.track.filter(({ note }) => note !== 'REST');
    const melody = song.slice(0, 20).map(({ note }) => noteToMidi(note)); // up to the first "... fall um!"
    assert.deepEqual(LAST_LINE.map(([, midi]) => midi), melody.slice(15));
    assert.equal(syllableAt(-0.1), null);
    assert.equal(syllableAt(1.2), 'UM!!');
    assert.equal(lastLineNotes(-1), null);
    assert.equal(lastLineNotes(1.2).drum.inst, 'kick');
    const source = fs.readFileSync(new URL('../js/disciplines/mass-lift/sounds.js', import.meta.url), 'utf8');
    const lullaby = [...source.match(/const LULLABY = \[(.*)\];/)[1].matchAll(/\[(\d+),/g)].map(([, midi]) => Number(midi) - 12);
    assert.deepEqual(lullaby, melody.slice(0, lullaby.length));
});

test('the end: crash, the last line, "um!", and then the card', () => {
    const played = [];
    const runner = new DisciplineRunner({ synth });
    runner.start(massLift, { id: 'p', name: 'BOT', look: 'sepp', promille: 0 });
    const step = (input = press(false)) => runner.update(1 / 60, input);
    for (let i = 0; i < 30; i++) step();
    step({ ...press(false), isJustPressed: (action) => action === 'START' });
    while (runner.phase !== 'FINISHED') step();
    assert.ok(runner.result.raw_value > 2 && runner.result.raw_value < 5, 'nobody lifted anything');
    assert.equal(runner.run.touched, false);
    let cardAt = null;
    for (let t = 0; t < 5; t += 1 / 60) {
        step();
        const { run } = runner;
        for (const moment of run.done) if (!played.includes(moment)) played.push(moment);
        if (runner.card && cardAt === null) cardAt = runner.phaseTimer;
    }
    assert.deepEqual(played, ['smash', 'sing', 'um', 'party']);
    assert.ok(cardAt >= FINALE.seconds && cardAt < FINALE.seconds + 0.05);
});

// --- The tricks ------------------------------------------------------------------------

test('the rules card and the board have room for every text', () => {
    const fits = (text, width, font) => {
        assert.ok(textWidth(text, font) <= width, `"${text}" is ${textWidth(text, font)} px wide`);
        for (const char of text) assert.ok(char in SMALL, `no glyph for "${char}"`);
    };
    for (const { text } of massLift.rules) fits(text, 186, 7);
    for (const { pro, con } of Object.values(TRICK_TEXTS)) for (const line of [pro, con].filter(Boolean)) fits(`+ ${line}`, 236, 7);
    for (const { id } of LOOKS) fits(LINES[id], 114, 6);
    for (const id of Object.keys(PERKS)) assert.ok(TRICKS[id], `${id} does nothing here`);
    const runner = new DisciplineRunner({ synth });
    runner.start(massLift, { id: 'p', name: 'BOT', look: 'wastl', promille: 0 });
    assert.equal(runner.trick().pro, TRICK_TEXTS.sleeper.pro, 'the card says what it does here');
    assert.equal(runner.trick().name, PERKS.sleeper.name);
});

test('every trick has its moment, and only those count that did something', () => {
    const shown = {};
    for (const look of LOOKS) {
        const run = begin(look.id);
        const effects = new Set();
        hold(run, { until: (r) => { if (r.effect) effects.add(r.effect); return r.elapsed > 22; }, breathe: (r) => r.cooldown <= 0 && r.arm.steady });
        shown[look.id] = [...effects];
        assert.ok(run.said.includes(LINES[look.id]) || look.perk === 'lucky', `${look.id} said nothing`);
        assert.deepEqual(Object.keys(run.played), { turbo: ['turbo'], fart: ['fart'], sleeper: ['sleeper'], yodel: ['yodel'] }[look.perk] ?? [], look.id);
    }
    assert.deepEqual(shown.sepp, ['toast']);
    assert.deepEqual(shown.gretl, ['press', 'jet']);
    assert.deepEqual(shown.toni, ['yawn', 'nap', 'wake']);
    assert.deepEqual(shown.traudl, ['steam']);
});

test('what the tricks do to the arm', () => {
    const after = (look, second, read) => {
        const run = begin(look);
        hold(run, { until: at(second) });
        return read(run);
    };
    const weight = (run) => run.arm.weight;
    assert.ok(after('xaver', 13, weight) < after('sepp', 13, weight) - 0.06, 'the sip');
    assert.ok(after('girgl', 1, weight) > after('sepp', 1, weight) + 0.04, 'the angel has to sit somewhere');
    assert.equal(after('hias', 12, (run) => run.played.fart), 1);
    assert.equal(after('hias', 21, (run) => run.played.fart), 2);
    assert.ok(after('korbi', 13, (run) => run.arm.tremor) < after('sepp', 13, (run) => run.arm.tremor) * 0.6);

    // asleep nothing can go wrong, whatever the buttons say
    const run = begin('toni');
    hold(run, { until: (r) => r.asleep });
    for (let t = 0; t < TRICKS.sleeper.nap - 0.1; t += 1 / 60) {
        assert.equal(run.play(1 / 60, press(true, true)), false);
        run.animate(1 / 60);
    }
    assert.ok(run.arm.steady);
    assert.equal(run.breaths, 0);
});

test('the angel catches the first drop, not the second', () => {
    const run = begin('girgl');
    const drops = [];
    for (let t = 0; t < 20; t += 1 / 60) {
        const down = run.play(1 / 60, press(false));
        run.animate(1 / 60);
        if (run.effect === 'rescue' && !drops.length) drops.push('saved');
        if (down) { drops.push('down'); break; }
    }
    assert.deepEqual(drops, ['saved', 'down']);
    assert.deepEqual(run.outcome().tricks, { lucky: 1 });
});

test('Clara holds her nose, Svetlana covers her ears: here too', () => {
    const cards = (perk, tricks) => ScoringScreen.evaluate({ calculated_score: 7, mistakes: 0, player_bac: 0, perk, tricks }).finalScore;
    assert.ok(cards('fart', { fart: 1 }) < cards('fart', {}));
    assert.ok(cards('yodel', { yodel: 1 }) < cards('yodel', {}));
});

test('people hold it about as long as planned', () => {
    const median = (skill) => {
        const times = Array.from({ length: 41 }, (_, seed) => {
            const run = begin('sepp', { random: seeded(seed + 1), player: { look: undefined, name: 'BOT', promille: 0.4 } });
            const bot = hands(skill, seeded(seed * 31 + 7));
            while (!run.play(1 / 60, bot(run)));
            return run.elapsed;
        }).sort((a, b) => a - b);
        return times[20];
    };
    const [first, guest, regular, champion] = ['first', 'guest', 'regular', 'champion'].map(median);
    assert.ok(first > 6 && first < 16, `the first time: ${first}`);
    assert.ok(guest > 14 && guest < 25, `a guest: ${guest}`);
    assert.ok(regular > 25 && regular < 34, `a regular: ${regular}`);
    assert.ok(champion > massLift.record, `a champion: ${champion}`);
    assert.ok(regular < massLift.record, 'the world record is too easy');
});
