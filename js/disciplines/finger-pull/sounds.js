import { shout } from '../../shared/tent/tentSounds.js';
import { at } from '../../shared/trickSounds.js';
export { playHeartbeat as playHeart } from '../../shared/bodySounds.js';

// Everything the table of the finger pullers makes you hear. `side` is 0 or 1: who sits on the
// left is heard on the left, as far as a phone has such a thing.

const dry = { echo: 0 };
const panOf = (side) => (side ? 0.5 : -0.5);

/** The referee: step 0 "Fer-tig!", step 1 "Ziagt's!" */
export function playCall(synth, step) {
    if (step === 0) {
        shout(synth, 0, { pitch: 262, length: 0.14, volume: 0.2, vowel: 'e' });
        shout(synth, 0.2, { pitch: 233, to: 220, length: 0.2, volume: 0.18, vowel: 'i' });
        return;
    }
    shout(synth, 0, { pitch: 330, to: 440, length: 0.3, volume: 0.28, vowel: 'i' });
    const now = at(synth, 0);
    if (now === null) return;
    [1568, 2093].forEach((freq, i) => synth.playTone(freq, now + i * 0.02, 0.3, 0.14, 0, 'marimba')); // and a spoon on a mug
}

/** That was before the call. */
export function playFault(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 16; i++) synth.playTone(i % 2 ? 2640 : 2350, now + i * 0.028, 0.03, 0.12, 0, 'whistle', null, 0, dry);
}

/** Two fingers in one strap: leather that has seen better days. */
export function playHook(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.05, 0.3, null, 900, 'bandpass', 1.4);
    for (let i = 0; i < 6; i++) synth.playTone(520 + (i % 2) * 90 - i * 14, now + 0.08 + i * 0.04, 0.026, 0.11, 0, 'lead', null, 0, dry);
}

/** Leather under load; the higher, the closer to the edge. */
export function playStrain(synth, close = 0) {
    const now = at(synth, 0);
    if (now === null) return;
    const from = 420 + close * 320;
    for (let i = 0; i < 4; i++) synth.playTone(from + i * 26 + (i % 2) * 70, now + i * 0.035, 0.024, 0.1 + close * 0.03, 0, 'lead', null, 0, dry);
}

/** "RUCK!" `power` 0..1. */
export function playJerk(synth, side, power = 1) {
    shout(synth, 0, { pitch: side ? 196 : 165, to: side ? 294 : 262, length: 0.2, volume: 0.14 + power * 0.12, vowel: 'u', pan: panOf(side) });
    const now = at(synth, 0.03);
    if (now === null) return;
    synth.playNoise(now, 0.05, 0.2 + power * 0.2, null, 1300, 'bandpass', 1.1);
    synth.playNoise(now + 0.05, 0.16, 0.1 + power * 0.14, null, 620, 'bandpass', 2.2); // the table moves
}

/** Pulls against somebody who pulls: nothing gives. */
export function playThud(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.05, 0.3, null, 900, 'bandpass', 1.4);
}

/** Lets go and breathes: that is what the other one waits for, so it can be heard. */
export function playPuff(synth, side) {
    const now = at(synth, 0);
    if (now === null) return;
    const freq = side ? 1700 : 1350;
    synth.playNoise(now, 0.16, 0.2, null, freq, 'bandpass', 1.4);
    synth.playNoise(now + 0.14, 0.2, 0.1, null, freq * 1.5, 'bandpass', 1.8);
}

/** Not a breath left. */
export function playDry(synth, side) {
    shout(synth, 0, { pitch: side ? 330 : 262, to: 131, length: 0.4, volume: 0.17, vowel: 'a', pan: panOf(side) });
    playPuff(synth, side);
}

/** Over the table on the belly, through whatever stood on it. */
export function playSlide(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.42, 0.26, null, 900, 'bandpass', 0.9);
    [1760, 2349, 1397, 2093].forEach((freq, i) => synth.playTone(freq, now + 0.1 + i * 0.09, 0.2, 0.12, 0, 'marimba'));
    synth.playNoise(now + 0.46, 0.09, 0.34, null, 480, 'bandpass', 1.2);
}
