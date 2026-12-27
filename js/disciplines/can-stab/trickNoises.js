import { shout } from '../../shared/tent/tentSounds.js';
import { at } from '../../shared/trickSounds.js';
export { playAngel, playClang, playFart, playSmooch, playSnore, playYodel } from '../../shared/trickSounds.js';

// What the tricks sound like behind the tent. The voices they have everywhere (fart, snore, yodel, angel) are in
// shared/trickSounds.js. `side` is 0 or 1: who it is.

const dry = { echo: 0 };
const panOf = (side) => (side ? 0.5 : -0.5);
const tones = (synth, now, notes, voice, volume, options = dry) => notes.forEach(([after, freq, length]) => synth.playTone(freq, now + after, length, volume, 0, voice, null, 0, options));

/** The same three notes, from somewhere else, and nobody has sung there. */
export function playEcho(synth, side) {
    const now = at(synth, 0);
    if (now === null) return;
    tones(synth, now, [[0, 523, 0.12], [0.13, 880, 0.12], [0.26, 698, 0.22]], 'flute', 0.15, { echo: 0.35, pan: panOf(side) });
}

/** Two fingers between the teeth: somebody is coming. */
export function playLookout(synth, side) {
    const now = at(synth, 0.25);
    if (now === null) return;
    const steps = 14;
    for (let i = 0; i < steps; i++) synth.playTone(1500 + Math.sin((i / (steps - 1)) * Math.PI) * 900, now + i * 0.024, 0.03, 0.15, 0, 'whistle', null, 0, { echo: 0, pan: panOf(side) });
    for (let i = 0; i < steps; i++) synth.playTone(1700 + (i / steps) * 1100, now + 0.44 + i * 0.022, 0.028, 0.15, 0, 'whistle', null, 0, { echo: 0, pan: panOf(side) });
}

/** A judge on his break: a sip, and what one says after it. */
export function playSip(synth, side) {
    const now = at(synth, 0);
    if (now === null) return;
    tones(synth, now, [[0, 440, 0.05], [0.08, 523, 0.05], [0.16, 392, 0.06]], 'whistle', 0.16, { echo: 0, pan: panOf(side) });
    shout(synth, 0.34, { pitch: 165, to: 130, length: 0.4, volume: 0.15, vowel: 'a', pan: panOf(side) });
}

/** A third of a can in less than half a second: the can has no choice. */
export function playImplosion(synth, side) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 12; i++) {
        synth.playNoise(now + i * 0.034, 0.05, 0.14 + i * 0.016, null, 600 + i * 260, 'bandpass', 3, panOf(side));
        synth.playTone(300 + i * 84, now + i * 0.034, 0.03, 0.11, 0, 'whistle', null, 0, { echo: 0, pan: panOf(side) });
    }
    for (let i = 0; i < 4; i++) synth.playNoise(now + 0.4 + i * 0.035, 0.03, 0.34, null, 2900 + (i % 2) * 1500, 'bandpass', 2, panOf(side)); // tin
    tones(synth, now, [[0.46, 392, 0.06], [0.53, 262, 0.09], [0.64, 620, 0.05]], 'whistle', 0.2, { echo: 0, pan: panOf(side) });
}

export function playHic(synth, side) {
    const now = at(synth, 0);
    if (now === null) return;
    tones(synth, now, [[0, 620, 0.04], [0.04, 1180, 0.05]], 'whistle', 0.22, { echo: 0, pan: panOf(side) });
    synth.playNoise(now, 0.03, 0.2, null, 2000, 'bandpass', 2, panOf(side));
}

/** Four hooves on four boards; she is not in a hurry, she is on her way. */
export function playHooves(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 10; i++) {
        synth.playTone(i % 2 ? 660 : 784, now + i * 0.13, 0.05, 0.17, 0, 'marimba', null, 0, dry);
        synth.playNoise(now + i * 0.13, 0.04, 0.2, null, 1100, 'bandpass', 1.6);
    }
    tones(synth, now, [[0.1, 1319, 0.2], [0.55, 1175, 0.2], [1.0, 1319, 0.24]], 'vibes', 0.09); // the bell
}

/** A tongue like a wet towel. */
export function playLick(synth, side) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 9; i++) synth.playNoise(now + i * 0.035, 0.05, 0.26, null, 500 + i * 230, 'bandpass', 2.4, panOf(side));
    tones(synth, now, [[0.3, 880, 0.05], [0.36, 1320, 0.07]], 'whistle', 0.16, { echo: 0, pan: panOf(side) });
}

/** Ignition, and what comes down again. */
export function playLiftOff(synth, side) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 12; i++) synth.playNoise(now + i * 0.036, 0.06, 0.3 - i * 0.012, null, 420 + i * 190, 'bandpass', 1.1, panOf(side));
    for (let i = 0; i < 12; i++) synth.playTone(420 + i * 70, now + 0.05 + i * 0.034, 0.03, 0.12, 0, 'lead', null, 0, { echo: 0, pan: panOf(side) });
    synth.playNoise(now + 0.7, 0.12, 0.5, null, 520, 'bandpass', 1, panOf(side));
    synth.playTone(494, now + 0.7, 0.07, 0.2, 0, 'marimba', null, 0, { echo: 0, pan: panOf(side) });
}

/** At a rubber teat, like forty years ago. */
export function playSuckle(synth, side) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 4; i++) tones(synth, now + i * 0.17, [[0, 740, 0.03], [0.035, 990, 0.03]], 'whistle', 0.13, { echo: 0, pan: panOf(side) });
}

/** Everybody shushes, and that is what would wake anybody else up. */
export function playShush(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.5, 0.2, null, 4300, 'bandpass', 0.8);
}

/** Out of a can grows a geranium. */
export function playBloom(synth, side) {
    const now = at(synth, 0);
    if (now === null) return;
    [523, 659, 784, 1047, 1319, 1568].forEach((freq, i) => synth.playTone(freq, now + i * 0.055, 0.2, 0.13, 0, 'pluck', null, 0, { echo: 0.2, pan: panOf(side) }));
    synth.playNoise(now + 0.3, 0.1, 0.12, null, 5200, 'highpass', 1, panOf(side));
}

/** An umbrella, just in time, and what falls onto it. */
export function playUmbrella(synth, side) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.07, 0.4, null, 900, 'bandpass', 1.2, panOf(side));
    for (let i = 0; i < 9; i++) synth.playNoise(now + 0.14 + i * 0.07, 0.03, 0.2 - i * 0.012, null, 2300 + (i % 3) * 700, 'bandpass', 3, panOf(side));
}

/** Pat, pat, pat: small hands, but they have practice. */
export function playPats(synth, side) {
    const now = at(synth, 0);
    if (now === null) return;
    [0, 0.14, 0.28].forEach((after) => { synth.playNoise(now + after, 0.05, 0.4, null, 760, 'bandpass', 1.3, panOf(side)); synth.playTone(587, now + after, 0.04, 0.13, 0, 'marimba', null, 0, { echo: 0, pan: panOf(side) }); });
    tones(synth, now, [[0.44, 520, 0.05], [0.5, 390, 0.07]], 'whistle', 0.2, { echo: 0, pan: panOf(side) });
}
