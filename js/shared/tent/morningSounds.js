import { at } from '../trickSounds.js';

// The tent before it opens: a broom, and sparrows who have found yesterday's pretzels.

export function playSweep(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    synth.playNoise(now, 0.22, 0.12, null, 3400, 'bandpass', 0.8, -0.6);
    synth.playNoise(now + 0.12, 0.16, 0.05, null, 2300, 'bandpass', 0.9, -0.5);
}

/** `mood` 0 to 1 says which of them it is. */
export function playChirp(synth, mood = 0.5, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    const chirps = 2 + Math.floor(mood * 3);
    for (let i = 0; i < chirps; i++) {
        const pitch = 2900 + mood * 700 + (i % 2) * 320;
        synth.playTone(pitch, now + i * 0.11, 0.035, 0.115, 0, 'flute', null, 0, { pan: mood - 0.5 });
        synth.playTone(pitch * 1.18, now + i * 0.11 + 0.035, 0.03, 0.085, 0, 'flute', null, 0, { pan: mood - 0.5 });
    }
}
