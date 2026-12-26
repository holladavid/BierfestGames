import { at } from '../../shared/trickSounds.js';

// The animals of the opening ceremony.

/** A falling third on two wooden pipes. */
export function playCuckoo(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    [[783.99, 0], [622.25, 0.24]].forEach(([freq, after]) => {
        synth.playTone(freq, now + after, 0.17, 0.2, 0, 'flute');
        synth.playNoise(now + after, 0.03, 0.05, null, 3000, 'bandpass', 2);
    });
}

/** From somewhere behind the canvas. */
export function playMoo(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    for (let i = 0; i < 16; i++) {
        const bend = Math.sin((i / 15) * Math.PI);
        synth.playTone(138 + bend * 34, now + i * 0.06, 0.065, 0.06 + bend * 0.1, 0, 'horn', null, 0, { echo: 0.1, pan: 0.6 });
    }
    synth.playNoise(now + 0.1, 0.8, 0.05, null, 620, 'bandpass', 3);
}

/** The dachshund joins in, a little too high. */
export function playHowl(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    for (let i = 0; i < 14; i++) {
        const p = i / 13;
        synth.playTone(520 + Math.sin(Math.min(1, p * 1.7) * Math.PI * 0.5) * 260 - p * p * 160, now + i * 0.055, 0.06, 0.11 * (1 - p * 0.5), 0, 'whistle', null, 0, { echo: 0.1, pan: -0.5 });
    }
}
