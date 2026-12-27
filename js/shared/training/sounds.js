import { at } from '../trickSounds.js';

// Training: the coach, who is asleep, and the jury, who is a cow.

/** In through the nose... */
export function playSnoreIn(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    for (let i = 0; i < 11; i++) {
        synth.playNoise(now + i * 0.09, 0.055, 0.16 + i * 0.012, null, 420 + i * 34, 'bandpass', 1.6, 0.4);
        synth.playNoise(now + i * 0.09, 0.03, 0.08 + i * 0.008, null, 1150, 'bandpass', 1.8, 0.4);
    }
}

/** ...and out through a whistle with a pea in it. */
export function playSnoreWhistle(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    for (let i = 0; i < 16; i++) {
        const p = i / 15;
        synth.playTone((i % 2 ? 2350 : 2140) - p * 330, now + i * 0.045, 0.042, 0.065 * (1 - p * 0.75), 0, 'whistle', null, 0, { pan: 0.5 });
    }
    synth.playNoise(now, 0.6, 0.03, null, 2600, 'bandpass', 1.4, 0.5);
}

/** `mood` 0 to 1: from a grunt to an aria. */
export function playMoo(synth, mood = 0.5, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    const steps = Math.round(9 + mood * 15);
    for (let i = 0; i < steps; i++) {
        const p = i / (steps - 1);
        const bend = Math.sin(Math.min(1, p * 1.25) * Math.PI);
        synth.playTone(118 + mood * 30 + bend * (18 + mood * 46), now + i * 0.06, 0.068, 0.09 + bend * 0.12, 0, 'horn', null, 0, { echo: 0.08, pan: 0.3 });
    }
    synth.playNoise(now + 0.05, steps * 0.055, 0.06, null, 640, 'bandpass', 3, 0.3);
}

/** She shakes her head, and the bell with it. */
export function playCowbells(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    for (let i = 0; i < 6; i++) {
        const hit = now + i * 0.17 + (i % 2) * 0.03;
        for (const [freq, volume] of [[587, 0.11], [845, 0.09], [1420, 0.04]]) synth.playTone(freq * (i % 2 ? 1 : 0.94), hit, 0.16, volume, 0, 'square', null, 0, { pan: 0.3 });
        synth.playNoise(hit, 0.025, 0.1, null, 2100, 'bandpass', 2, 0.3);
    }
}

/** Her last word on it. */
export function playSplat(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    synth.playNoise(now, 0.12, 0.42, null, 420, 'lowpass', 1, 0.3);
    synth.playNoise(now + 0.05, 0.16, 0.2, null, 950, 'bandpass', 1.2, 0.3);
    synth.playDrum(92, now, 0.13, 0.3, null, 'kick');
}
