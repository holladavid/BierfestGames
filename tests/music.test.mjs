/**
 * MusicPlayer's streaming, with an audio context that only writes down what it is given.
 */
import { test, mock, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import MusicPlayer from '../js/audio/MusicPlayer.js';

const RATE = 8000; // low, so that the chip renders quickly
const round = (x) => Math.round(x * 1000) / 1000;

function fakeSynth() {
    const param = { setValueAtTime() {}, cancelScheduledValues() {}, linearRampToValueAtTime() {}, value: 1 };
    const pieces = [];
    const ctx = {
        currentTime: 0,
        sampleRate: RATE,
        createGain: () => ({ gain: param, connect() {}, disconnect() {} }),
        createBuffer(channels, length) {
            const data = [new Float32Array(length), new Float32Array(length)];
            return { length, getChannelData: (i) => data[i] };
        },
        createBufferSource() {
            const source = {
                connect() {}, disconnect() {}, stop() {}, addEventListener() {},
                start(at) { pieces.push({ at, createdAt: ctx.currentTime, seconds: source.buffer.length / RATE }); }
            };
            return source;
        }
    };
    return { pieces, ctx, masterInput: {}, resume() {} };
}

/** Lets the audio clock and the player's timer move on together. */
function run(synth, seconds) {
    for (let passed = 0; passed < seconds - 1e-9; passed += 0.1) {
        synth.ctx.currentTime += 0.1;
        mock.timers.tick(100);
    }
}

/** One note a second. */
const song = (notes, extra = {}) => ({
    tempo_bpm: 60,
    total_beats: notes,
    ym2149_channels: { channel_A: { track: Array(notes).fill({ note: 'A4', duration: 1 }) } },
    ...extra
});

const soundUntil = (synth) => Math.max(...synth.pieces.map((p) => p.at + p.seconds));

beforeEach(() => mock.timers.enable({ apis: ['setTimeout'] }));
afterEach(() => mock.timers.reset());

test('the testing office learns how much sound was made, and when there was none', () => {
    const synth = fakeSynth();
    const player = new MusicPlayer(synth);
    player.playTrack(song(60, { loop: true }));
    run(synth, 5);
    assert.ok(Math.abs(player.made.seconds - soundUntil(synth)) < 0.2, `${player.made.seconds} s made`);
    assert.ok(player.made.ms > 0);
    assert.deepEqual([player.made.gaps, player.made.missing], [0, 0]);
    synth.ctx.currentTime += 4; // the browser has been busy with something else
    mock.timers.tick(100);
    assert.equal(player.made.gaps, 1);
    assert.ok(player.made.missing > 1.5 && player.made.missing < 2.5, `${player.made.missing} s of silence`);
    run(synth, 5);
    assert.equal(player.made.gaps, 1, 'one, and then it goes on');
});

test('only a couple of seconds of sound are made ahead of time', () => {
    const synth = fakeSynth();
    const player = new MusicPlayer(synth);
    player.playTrack(song(60, { loop: true }));

    assert.ok(soundUntil(synth) > 0.2 && soundUntil(synth) < 0.6, 'starts at once, in a small first step');
    run(synth, 30);
    for (const piece of synth.pieces) {
        assert.ok(piece.at - piece.createdAt <= 2.0, `made ${piece.at - piece.createdAt} s early`);
        assert.ok(piece.at >= piece.createdAt, 'made too late');
    }
    assert.ok(soundUntil(synth) - synth.ctx.currentTime > 1.8, 'not far enough ahead');
    player.stop();
});

test('the pieces join without a gap, also where the song loops', () => {
    const synth = fakeSynth();
    const player = new MusicPlayer(synth);
    player.playTrack(song(4, { loop: true, loop_start_beat: 2 }));

    run(synth, 12);
    const { pieces } = synth;
    for (let i = 1; i < pieces.length; i++) {
        assert.equal(round(pieces[i].at), round(pieces[i - 1].at + pieces[i - 1].seconds), `gap before piece ${i}`);
    }
    // the first time round has 4 beats, the loop only the 2 behind the lead-in
    assert.equal(round(player.getCurrentBeat()), round(2 + ((synth.ctx.currentTime - pieces[0].at - 4) % 2)));
    player.stop();
});

test('a song that does not loop says when it is over', () => {
    const synth = fakeSynth();
    const player = new MusicPlayer(synth);
    player.playTrack(song(3), 0, { loop: false });

    run(synth, 3);
    assert.equal(player.isPlaying, true);
    run(synth, 1);
    assert.equal(player.isPlaying, false);
    assert.ok(soundUntil(synth) >= 3 && soundUntil(synth) < 3.8, 'the last note rings out, no more');
});

test('after a stalled timer the song carries on from now', () => {
    const synth = fakeSynth();
    const player = new MusicPlayer(synth);
    player.playTrack(song(60, { loop: true }));

    run(synth, 3);
    synth.pieces.length = 0;
    synth.ctx.currentTime += 30; // nothing ran for half a minute
    mock.timers.tick(100);
    assert.ok(synth.pieces.every((p) => p.at >= synth.ctx.currentTime), 'no sound in the past');
    assert.ok(soundUntil(synth) - synth.ctx.currentTime > 1.8, 'a throttled timer fills up in one go');
    player.stop();
});

test('stop() ends the supply of sound', () => {
    const synth = fakeSynth();
    const player = new MusicPlayer(synth);
    player.playTrack(song(60, { loop: true }));
    player.stop();
    synth.pieces.length = 0;
    run(synth, 5);
    assert.equal(synth.pieces.length, 0);
});

test('offline rendering gets the whole song at once', () => {
    const synth = fakeSynth();
    const player = new MusicPlayer(synth);
    player.playTrack(song(20), 0, { loop: false, lookAhead: Infinity });
    assert.ok(soundUntil(synth) >= 20);
    player.stop();
});

test('the band is heard through the canvas until somebody opens the tent', () => {
    const synth = fakeSynth();
    const ramps = [];
    synth.ctx.createBiquadFilter = () => ({
        frequency: { value: 20000, cancelScheduledValues() {}, setValueAtTime() {}, exponentialRampToValueAtTime: (hertz, at) => ramps.push([hertz, round(at)]) },
        connect() {}, disconnect() {}
    });
    const player = new MusicPlayer(synth);
    player.playTrack(song(8), 0, { muffled: 750 });
    assert.equal(player.canvas.frequency.value, 750);
    player.setMuffled(5000);
    assert.deepEqual(ramps, [[5000, 0.12]]);
    player.playTrack(song(8), 0, {}); // inside there is nothing in the way
    player.setMuffled(750);
    player.stop();
    player.setMuffled(750);
    assert.equal(ramps.length, 1);
});
