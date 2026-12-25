/**
 * The software YM2149 and the replayer that arranges the songs for its three voices.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ym2149, { DAC, envelopeLevel } from '../js/audio/Ym2149.js';
import YmReplayer, { noteToMidi } from '../js/audio/YmReplayer.js';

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

test('a snare roll leads into each chorus', () => {
    const rover = songs.find((song) => song.id === 'grinness');
    const player = new YmReplayer(rover, { sampleRate: RATE, loop: false });
    const chorus = rover.sections.find((s) => s.name === 'CHORUS').startBeat;
    const at = (chorus - 1) * player.round.secPerBeat;
    const roll = player.round.drums.filter((d) => d.start >= at - 0.001 && d.start < at + player.round.secPerBeat - 0.001);
    assert.deepEqual(roll.map((d) => d.inst), ['snare', 'snare', 'snare', 'clap']);
});

test('every song renders: audible, finite and without clipping, sober and drunk', () => {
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
