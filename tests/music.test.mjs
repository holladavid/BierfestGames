/**
 * MusicPlayer's looping, with a synth that only writes down what it is asked to play.
 */
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import MusicPlayer from '../js/audio/MusicPlayer.js';

const PITCH = { A4: 440, B4: 494, C5: 523 };

function fakeSynth() {
    const param = { setValueAtTime() {}, cancelScheduledValues() {}, linearRampToValueAtTime() {}, value: 1 };
    const played = [];
    return {
        played,
        ctx: { currentTime: 0, createGain: () => ({ gain: param, connect() {}, disconnect() {} }) },
        masterInput: {},
        resume() {},
        noteToFreq: (note) => PITCH[note] || 0,
        playTone(frequency, time) {
            played.push([frequency, Math.round(time * 100) / 100]);
            return [];
        }
    };
}

test('a lead-in is played once, then the track loops behind it', () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    const synth = fakeSynth();
    const player = new MusicPlayer(synth);
    player.playTrack({
        tempo_bpm: 60,
        loop: true,
        loop_start_beat: 2,
        total_beats: 4,
        ym2149_channels: {
            channel_A: {
                track: [{ note: 'A4', duration: 2 }, { note: 'B4', duration: 1 }, { note: 'C5', duration: 1 }]
            }
        }
    });
    assert.deepEqual(synth.played.map(([frequency]) => frequency), [440, 494, 523]);

    synth.played.length = 0;
    synth.ctx.currentTime = 3.96; // the player wakes shortly before the loop ends
    mock.timers.tick(3960);
    assert.deepEqual(synth.played, [[494, 4.05], [523, 5.05]]);
    player.stop();
    mock.timers.reset();
});
