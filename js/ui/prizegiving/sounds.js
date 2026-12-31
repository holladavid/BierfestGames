/** What is to be heard on the meadow and during the entrance, besides the band. */
const dry = { echo: 0 };
/** The moment `delay` seconds from now, or null while there is no sound. */
const at = (synth, delay) => (synth?.ctx ? synth.ctx.currentTime + delay : null);

/** Two of them on the string of lights, and they have been up for hours. */
export function playBirds(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    [[0, 2960, 3520], [0.09, 3320, 2790], [0.2, 2960, 3730], [0.31, 3520, 3140], [0.62, 2350, 2640], [0.72, 2640, 2350], [0.82, 2350, 2790]].forEach(([after, from, to], i) => {
        const pan = i < 4 ? -0.4 : 0.3;
        synth.playTone(from, now + after, 0.05, 0.1, 0, 'whistle', null, 0, { pan, echo: 0.2 });
        synth.playTone(to, now + after + 0.04, 0.05, 0.09, 0, 'whistle', null, 0, { pan, echo: 0.2 });
    });
}

/** She begins as she has learnt it. The longer it takes, the lower it gets, and at the end she only says what she thinks. */
export function playCrow(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    const cry = (after, freq, length, volume = 0.2) => {
        synth.playTone(freq, now + after, length, volume, 0, 'trumpet', null, 0, dry);
        synth.playNoise(now + after, length, 0.07, null, freq * 2, 'bandpass', 5);
    };
    [[0, 880, 0.08], [0.1, 1047, 0.08], [0.22, 988, 0.1], [0.36, 1319, 0.26]].forEach((one) => cry(...one));       // cock-a...
    [[1.1, 784, 0.12], [1.26, 698, 0.14], [1.44, 587, 0.2]].forEach((one) => cry(...one, 0.17));                      // ...doodle...
    [[1.95, 440, 0.07], [2.05, 415, 0.07], [2.15, 392, 0.08], [2.32, 330, 0.3]].forEach((one) => cry(...one, 0.14));  // ...whatever.
}

/** An empty keg, a mallet, and somebody who has practised yesterday. */
export function playKeg(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    synth.playDrum(74, now, 0.5, 0.5, null, 'kick');
    synth.playTone(147, now, 0.5, 0.3, 0, 'marimba', null, 0, { echo: 0.35 });
    synth.playTone(311, now + 0.01, 0.7, 0.26, 0, 'marimba', null, 0, { echo: 0.4 });
    synth.playTone(587, now + 0.01, 0.5, 0.16, 0, 'marimba', null, 0, { echo: 0.4 });
    synth.playNoise(now, 0.06, 0.4, null, 1400, 'bandpass', 1.2);
    synth.playNoise(now + 0.03, 0.45, 0.12, null, 320, 'lowpass', 1);
}

/** Tablecloths, up to eight of them at once. */
export function playCloths(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    [0, 0.05, 0.1, 0.15].forEach((after, i) => {
        synth.playNoise(now + after, 0.16, 0.2, null, 1100 + i * 260, 'bandpass', 0.9, i % 2 ? 0.4 : -0.4);
        synth.playNoise(now + after + 0.1, 0.05, 0.16, null, 2600, 'highpass', 1, i % 2 ? 0.4 : -0.4);
    });
}

/** A pair of hands that belongs to somebody round the phone. `pan`: -1 to 1. */
export function playHands(synth, pan = 0, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    synth.playNoise(now, 0.022, 0.5, null, 1500, 'bandpass', 1.4, pan);
    synth.playNoise(now + 0.012, 0.05, 0.3, null, 2300, 'bandpass', 1.1, pan);
    synth.playTone(1180, now, 0.018, 0.08, 0, 'marimba', null, 0, { pan, echo: 0 });
}

/** The first row claps on the beat: `power` 0 to 1, how many of them. */
export function playRow(synth, power, delay = 0) {
    const now = at(synth, delay);
    if (now === null || power <= 0) return;
    const many = 2 + Math.round(power * 5);
    for (let i = 0; i < many; i++) synth.playNoise(now + i * 0.007, 0.05, 0.18 + power * 0.05, null, 1250 + (i % 4) * 330, 'bandpass', 1.2, ((i * 5) % 7) / 3.5 - 1);
}

/** All hats at once. */
export function playHats(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    [523, 659, 784, 1047].forEach((freq, i) => synth.playTone(freq, now + i * 0.06, 0.14 + i * 0.05, 0.16, 0, 'horn', null, 0, { echo: 0.15 }));
    synth.playNoise(now, 0.4, 0.12, null, 900, 'bandpass', 0.8);
}

/** A slate comes down on two hooks. */
export function playName(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    synth.playNoise(now, 0.03, 0.26, null, 1900, 'bandpass', 1.6);
    synth.playTone(988, now + 0.02, 0.09, 0.13, 0, 'marimba', null, 0, dry);
    synth.playTone(1319, now + 0.08, 0.16, 0.13, 0, 'marimba', null, 0, dry);
}
