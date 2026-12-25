/**
 * MusicPlayer's timing, with a synth that only writes down what it is asked to play.
 */
import { test, mock, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import MusicPlayer from '../js/audio/MusicPlayer.js';

const PITCH = { A4: 440, B4: 494, C5: 523 };
const round = (seconds) => Math.round(seconds * 100) / 100;

function fakeSynth() {
    const param = { setValueAtTime() {}, cancelScheduledValues() {}, linearRampToValueAtTime() {}, value: 1 };
    const played = [];
    const synth = {
        played,
        ctx: { currentTime: 0, createGain: () => ({ gain: param, connect() {}, disconnect() {} }) },
        masterInput: {},
        resume() {},
        noteToFreq: (note) => PITCH[note] || 0,
        playTone(frequency, time) {
            played.push({ frequency, time: round(time), createdAt: synth.ctx.currentTime });
            return [];
        }
    };
    return synth;
}

const heard = (synth) => synth.played.map(({ frequency, time }) => [frequency, time]);

/** Lets the audio clock and the player's timer move on together. */
function run(synth, seconds) {
    for (let passed = 0; passed < seconds; passed += 0.25) {
        synth.ctx.currentTime += 0.25;
        mock.timers.tick(250);
    }
}

/** One note a second. */
const scale = (notes, extra = {}) => ({
    tempo_bpm: 60,
    total_beats: notes.length,
    ym2149_channels: { channel_A: { track: notes.map((note) => ({ note, duration: 1 })) } },
    ...extra
});

beforeEach(() => mock.timers.enable({ apis: ['setTimeout'] }));
afterEach(() => mock.timers.reset());

test('a note becomes an audio node only shortly before it sounds', () => {
    const synth = fakeSynth();
    const player = new MusicPlayer(synth);
    player.playTrack(scale(Array(60).fill('A4'), { loop: false }));

    assert.equal(synth.played.length, 2, 'a minute of music must not exist at once');
    run(synth, 62);
    assert.deepEqual(synth.played.map((n) => n.time), Array.from({ length: 60 }, (_, i) => round(0.05 + i)));
    for (const note of synth.played) {
        assert.ok(note.time - note.createdAt <= 2.0, `created ${note.time - note.createdAt} s early`);
        assert.ok(note.time >= note.createdAt, 'created too late');
    }
    assert.equal(player.isPlaying, false);
});

test('a lead-in is played once, then the track loops behind it without a gap', () => {
    const synth = fakeSynth();
    const player = new MusicPlayer(synth);
    player.playTrack(scale(['A4', 'A4', 'B4', 'C5'], { loop: true, loop_start_beat: 2 }));

    run(synth, 6);
    assert.deepEqual(heard(synth), [
        [440, 0.05], [440, 1.05], [494, 2.05], [523, 3.05],
        [494, 4.05], [523, 5.05],
        [494, 6.05], [523, 7.05]
    ]);
    player.stop();
});

test('the beat follows the sounding round, not the one already laid out', () => {
    const synth = fakeSynth();
    const player = new MusicPlayer(synth);
    player.playTrack(scale(['A4', 'A4', 'B4', 'C5'], { loop: true, loop_start_beat: 2 }));

    run(synth, 3.5); // the second round is prepared, but has not started
    assert.equal(round(player.getCurrentBeat()), 3.45);
    run(synth, 1);
    assert.equal(round(player.getCurrentBeat()), 2.45);
    player.stop();
});

test('after a stalled timer, missed notes are skipped instead of played all at once', () => {
    const synth = fakeSynth();
    const player = new MusicPlayer(synth);
    player.playTrack(scale(Array(60).fill('A4'), { loop: false }));

    synth.played.length = 0;
    synth.ctx.currentTime = 30; // nothing ran for half a minute
    mock.timers.tick(250);
    assert.deepEqual(synth.played.map((n) => n.time), [30.05, 31.05]);
    player.stop();
});

test('stop() ends the supply of notes', () => {
    const synth = fakeSynth();
    const player = new MusicPlayer(synth);
    player.playTrack(scale(Array(60).fill('A4'), { loop: true }));
    player.stop();
    synth.played.length = 0;
    run(synth, 10);
    assert.equal(synth.played.length, 0);
});

test('offline rendering asks for everything at once', () => {
    const synth = fakeSynth();
    const player = new MusicPlayer(synth);
    player.playTrack(scale(Array(60).fill('A4')), 0, { loop: false, lookAhead: Infinity });
    assert.equal(synth.played.length, 60);
    player.stop();
});
