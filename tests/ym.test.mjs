/**
 * The software YM2149 and the replayer that arranges the songs for its three voices.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ym2149, { DAC, envelopeLevel } from '../js/audio/Ym2149.js';
import { TUNE } from '../js/disciplines/chug-siphon/sounds.js';
import YmReplayer, { noteToMidi } from '../js/audio/YmReplayer.js';
import { SLOW } from './slow.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RATE = 22050;
const songs = fs.readdirSync(path.join(ROOT, 'data/music'), { recursive: true })
    .filter((file) => file.endsWith('.json'))
    .map((file) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data/music', file), 'utf8')));

function render(player, seconds) {
    const left = new Float32Array(Math.round(seconds * player.sampleRate));
    const right = new Float32Array(left.length);
    const written = player.render(left, right);
    return { left, right, written };
}

test('envelope shapes: saw down, triangle, and up then hold', () => {
    const levels = (shape) => [0, 31, 32, 63, 64].map((step) => envelopeLevel(shape, step));
    assert.deepEqual(levels(0x08), [31, 0, 31, 0, 31]);
    assert.deepEqual(levels(0x0a), [31, 0, 0, 31, 31]);
    assert.deepEqual(levels(0x0d), [0, 31, 31, 31, 31]);
    assert.deepEqual(levels(0x00), [31, 0, 0, 0, 0]);
});

test('the DAC is logarithmic and rises with every step', () => {
    assert.equal(DAC.length, 32);
    for (let i = 2; i < 32; i++) assert.ok(DAC[i] > DAC[i - 1], `step ${i}`);
});

test('a voice plays in tune', () => {
    const chip = new Ym2149(RATE);
    Object.assign(chip.voices[0], { freq: 440, volume: 15 });
    const left = new Float32Array(RATE);
    chip.render(left, new Float32Array(RATE), 0, RATE);
    let crossings = 0;
    for (let i = 1; i < RATE; i++) if (left[i - 1] < 0 && left[i] >= 0) crossings++;
    assert.ok(Math.abs(crossings - 440) <= 2, `${crossings} Hz`);
});

test('a song is arranged onto three voices: melody, second voice or chords, bass with offbeats', () => {
    const waltz = songs.find((song) => song.id === 'title_waltz');
    const { round } = new YmReplayer(waltz, { sampleRate: RATE });
    const [lead, middle, low] = round.voices;
    assert.ok(lead.every((e) => e.role === 'lead'));
    assert.ok(middle.some((e) => e.role === 'harmony') && middle.some((e) => e.role === 'pad'));
    assert.ok(low.some((e) => e.role === 'bass') && low.some((e) => e.role === 'stab'));
    for (const events of round.voices) {
        for (let i = 1; i < events.length; i++) {
            assert.ok(events[i].start >= events[i - 1].end - 0.01,
                `two notes at once on one voice at ${events[i].start.toFixed(2)} s`);
        }
    }
});

test('the wall of photographs: Denza wrote it, the refrain comes three times, and the last time a tone higher', () => {
    const song = songs.find(({ id }) => id === 'funiculi');
    const { round } = new YmReplayer(song, { sampleRate: RATE });
    const [lead, middle, low] = round.voices;
    const bar = (event) => event.beat / 3 + 1e-6;
    const line = (from, bars) => lead.filter((e) => bar(e) >= from && bar(e) < from + bars && e.inst !== 'whistle').map(({ midi }) => midi);
    const refrain = ['A4', 'A4', 'A4', 'A4', 'A4', 'A4', 'A4', 'A4', 'A4', 'A4', 'A4', 'A4', 'F5', 'G5', 'F5', 'D5', 'F5', 'C5', 'A4', 'A4', 'Bb4', 'C5', 'Bb4', 'A4', 'G4', 'F4'].map(noteToMidi);
    assert.deepEqual(line(48, 8), refrain, 'funiculi, funicula, funiculi, funiculaaa');
    assert.deepEqual(line(64, 8), refrain.map((midi) => midi + 12), 'up in the air');
    assert.deepEqual(line(96, 8), refrain.map((midi) => midi + 2), 'and in the wrong key, as every band does it in the end');
    const roles = (events, from, to) => new Set(events.filter((e) => bar(e) >= from && bar(e) < to).map(({ role }) => role));
    assert.ok(roles(middle, 40, 56).has('pad') && !roles(middle, 40, 56).has('harmony'), 'first the shimmering chord');
    assert.ok(roles(middle, 56, 72).has('harmony'), 'and then somebody sings along');
    const speed = (from, to) => low.filter((e) => e.role === 'bass' && bar(e) >= from && bar(e) < to).length / (to - from);
    assert.ok(speed(8, 16) < speed(24, 32) && speed(24, 32) < speed(40, 48), 'on tiptoe, at a trot, at a gallop');
    assert.equal(song.loop_start_beat, 24);
});

test('the bossa: a guitar and a shaker share the chord voice, the bass has its own to itself', () => {
    const bossa = songs.find((song) => song.id === 'bossa_noagerl');
    const { round } = new YmReplayer(bossa, { sampleRate: RATE });
    const [lead, middle, low] = round.voices;
    assert.ok(middle.some((e) => e.role === 'comp') && middle.some((e) => e.role === 'harmony'));
    assert.ok(middle.every((e) => e.role !== 'pad') && low.every((e) => e.role === 'bass'));
    assert.ok(Math.abs(round.shaker[0].start - 8 * round.secPerBeat) < 1e-6, 'the shaker waits for the third bar');
    assert.ok(Math.abs(round.shaker[1].start - round.shaker[0].start - round.secPerBeat / 2) < 1e-6);

    // three notes to a chord leave no room for one that rubs against the tune
    for (const note of lead) {
        for (const chord of middle.filter((e) => e.role === 'comp')) {
            const beats = (Math.min(note.end, chord.end) - Math.max(note.start, chord.start)) / round.secPerBeat;
            if (beats < 0.3) continue;
            for (const step of chord.chord) {
                assert.ok(![1, 13].includes(Math.abs(note.midi - chord.midi - step)), `bar ${Math.floor(note.beat / 4) + 1}`);
            }
        }
    }
});

test('the bossa hides the refrain of the title waltz, first in the sax, then in the brass', () => {
    const bossa = songs.find((song) => song.id === 'bossa_noagerl');
    const [lead] = new YmReplayer(bossa, { sampleRate: RATE }).round.voices;
    const played = (inst) => lead.filter((e) => e.inst === inst).map((e) => e.midi);
    assert.deepEqual(played('sax'), TUNE);
    assert.deepEqual(played('trumpet').slice(0, 13), TUNE.slice(0, 13).map((midi) => midi + 12));
});

test('no bass note gets lost: all of a song are equally loud', SLOW, () => {
    for (const song of songs.filter(({ ym }) => ym?.bass !== 'pluck')) {
        const player = new YmReplayer(song, { sampleRate: RATE, loop: false });
        player.round.drums.length = 0;
        player.round.shaker.length = 0;
        player.chip.voices[0].gain = player.chip.voices[1].gain = 0;
        const { left } = render(player, player.round.seconds);
        const levels = player.round.voices[2].filter((e) => e.role === 'bass').map((e) => {
            const piece = left.subarray(Math.round((e.start + 0.03) * RATE), Math.round((Math.min(e.end, e.start + 0.4) - 0.01) * RATE));
            return 10 * Math.log10(piece.reduce((sum, x) => sum + x * x, 1e-9) / piece.length);
        });
        const spread = Math.max(...levels) - Math.min(...levels);
        assert.ok(spread < 2, `${song.id}: ${spread.toFixed(1)} dB between the bass notes`);
    }
});

test('the pace of a song can change while it plays: the beat follows, the pitch does not', () => {
    const march = songs.find((song) => song.id === 'holzhackerbuam');
    const player = new YmReplayer(march, { sampleRate: RATE, startBeat: 1 });
    render(player, 2); // 120 beats a minute
    assert.ok(Math.abs(player.beatAt(2 * RATE) - 5) < 0.01, `${player.beatAt(2 * RATE)}`);
    player.setPace(1.5);
    render(player, 2);
    assert.ok(Math.abs(player.beatAt(RATE) - 3) < 0.01, 'what was played before stays where it was');
    assert.ok(Math.abs(player.beatAt(4 * RATE) - 11) < 0.01, `${player.beatAt(4 * RATE)}`);
    player.setPace(1);
    render(player, 1);
    assert.ok(Math.abs(player.beatAt(5 * RATE) - 13) < 0.02);
    const freq = (pace) => { // of the first note of the tune, G4
        const other = new YmReplayer(march, { sampleRate: RATE, startBeat: 2 });
        other.setPace(pace);
        render(other, 0.1);
        return other.chip.voices[0].freq;
    };
    assert.equal(freq(1.6), freq(1));
    const quick = new YmReplayer(march, { sampleRate: RATE, startBeat: 100, loop: true });
    quick.setPace(2);
    render(quick, 9); // 30 beats to the end, then round again
    assert.ok(Math.abs(quick.beatAt(9 * RATE) - 8) < 0.1, `${quick.beatAt(9 * RATE)}`);
});

test('a snare roll leads into each chorus', () => {
    const rover = songs.find((song) => song.id === 'grinness');
    const player = new YmReplayer(rover, { sampleRate: RATE, loop: false });
    const chorus = rover.sections.find((s) => s.name === 'CHORUS').startBeat;
    const at = (chorus - 1) * player.round.secPerBeat;
    const roll = player.round.drums.filter((d) => d.start >= at - 0.001 && d.start < at + player.round.secPerBeat - 0.001);
    assert.deepEqual(roll.map((d) => d.inst), ['snare', 'snare', 'snare', 'clap']);
});

test('every song renders: audible, finite and without clipping, sober and drunk', SLOW, () => {
    for (const song of songs) {
        for (const bac of [0, 2.4]) {
            const player = new YmReplayer(song, { sampleRate: RATE, bac });
            const { left, right } = render(player, 8);
            let peak = 0;
            let energy = 0;
            for (let i = 0; i < left.length; i++) {
                assert.ok(Number.isFinite(left[i]) && Number.isFinite(right[i]), `${song.id}: broken sample`);
                peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
                energy += left[i] * left[i];
            }
            assert.ok(peak < 0.6, `${song.id}: peak ${peak.toFixed(2)}`);
            assert.ok(Math.sqrt(energy / left.length) > 0.02, `${song.id}: too quiet`);
        }
    }
});

test('the drunker the slower, and Kalinka speeds up each time round', () => {
    const kalinka = songs.find((song) => song.id === 'schmirnoffski');
    const sober = new YmReplayer(kalinka, { sampleRate: RATE });
    const drunk = new YmReplayer(kalinka, { sampleRate: RATE, bac: 3 });
    assert.ok(drunk.round.seconds > sober.round.seconds * 1.5);

    const first = sober.round;
    render(sober, first.seconds + 0.5);
    assert.ok(sober.round.secPerBeat < first.secPerBeat);
    assert.equal(sober.round.startBeat, kalinka.loop_start_beat);
    assert.equal(sober.round.startSample, first.samples);
});

test('a song can start at its chorus, and one that does not loop comes to an end', () => {
    const prosit = songs.find((song) => song.id === 'ein_prosit');
    const player = new YmReplayer(prosit, { sampleRate: RATE, startBeat: 4 });
    assert.equal(player.round.startBeat, 4);
    const { written } = render(player, 60);
    assert.equal(player.done, true);
    const expected = ((prosit.total_beats - 4) * 60) / prosit.tempo_bpm + 0.5;
    assert.ok(Math.abs(written / RATE - expected) < 0.05, `${written / RATE} s instead of ${expected}`);
});

test('note names', () => {
    assert.equal(noteToMidi('A4'), 69);
    assert.equal(noteToMidi('Bb3'), 58);
    assert.equal(noteToMidi('REST'), null);
});
