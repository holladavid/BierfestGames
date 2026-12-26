import { shout } from '../../shared/tent/tentSounds.js';
import { at } from '../../shared/trickSounds.js';
export { playHeartbeat as playHeart } from '../../shared/bodySounds.js';
export { playBark } from '../../shared/Waldi.js';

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

/** Two people sit down on two old stools. */
export function playSit(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    [0, 0.09].forEach((after, i) => {
        synth.playNoise(now + after, 0.06, 0.34, null, 620, 'bandpass', 1.1);
        for (let k = 0; k < 4; k++) synth.playTone(440 + i * 60 + (k % 2) * 80, now + after + 0.04 + k * 0.03, 0.022, 0.1, 0, 'lead', null, 0, dry);
    });
}

/** The strap gives: a whip, and somebody who has not expected that. */
export function playSnap(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.03, 0.5, null, 3400, 'bandpass', 1);
    synth.playNoise(now + 0.03, 0.12, 0.2, null, 1500, 'bandpass', 1.2);
    shout(synth, 0.04, { pitch: 349, to: 523, length: 0.3, volume: 0.17, vowel: 'a' });
}

/** Into the arms of the fire brigade: "uff". */
export function playCatch(synth) {
    shout(synth, 0.02, { pitch: 185, to: 117, length: 0.22, volume: 0.2, vowel: 'u' });
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.1, 0.36, null, 560, 'bandpass', 1);
}

/** Pulled back over the boards by the feet. */
export function playBack(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 4; i++) synth.playNoise(now + i * 0.11, 0.09, 0.2, null, 900 + (i % 2) * 260, 'bandpass', 1.4);
}

/** The innkeeper takes a good gulp: a fifth of the time is over. */
export function playGulp(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    [0, 0.15].forEach((after, i) => {
        for (let k = 0; k < 5; k++) synth.playTone(560 - k * 62 - i * 40, now + after + k * 0.018, 0.02, 0.16, 0, 'whistle', null, 0, dry);
    });
}

/** The empty Mass on the table: that is enough. */
export function playTime(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    [0, 0.17].forEach((after) => {
        synth.playNoise(now + after, 0.05, 0.4, null, 900, 'bandpass', 1.1);
        synth.playTone(1175, now + after, 0.14, 0.14, 0, 'marimba');
    });
}
