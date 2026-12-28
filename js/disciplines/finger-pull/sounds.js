import { shout } from '../../shared/tent/tentSounds.js';
import { at } from '../../shared/trickSounds.js';
export { playAngel, playClang, playClink, playFart, playSmooch, playSnore, playYodel } from '../../shared/trickSounds.js';
export { playHowl } from '../../ui/opening/sounds.js';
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
    synth.playNoise(now, 0.05, 0.34, null, 900, 'bandpass', 1.4);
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
    synth.playNoise(now, 0.06, 0.38, null, 900, 'bandpass', 1.4);
    synth.playTone(620, now, 0.04, 0.1, 0, 'marimba', null, 0, { echo: 0 }); // noise alone is a different thud every time
}

/** Lets go and breathes: that is what the other one waits for, so it can be heard. */
export function playPuff(synth, side) {
    const now = at(synth, 0);
    if (now === null) return;
    const freq = side ? 1700 : 1350;
    synth.playNoise(now, 0.16, 0.2, null, freq, 'bandpass', 1.4);
    synth.playNoise(now + 0.14, 0.2, 0.1, null, freq * 1.5, 'bandpass', 1.8);
}

/** Now! Two short high ones, on the side of whoever could pull: the ears are faster than the eyes. */
export function playChance(synth, side) {
    const now = at(synth, 0);
    if (now === null) return;
    [1760, 2349].forEach((freq, i) => synth.playTone(freq, now + i * 0.045, 0.05, 0.13, 0, 'marimba', null, 0, { echo: 0, pan: panOf(side) }));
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
    for (let i = 0; i < 4; i++) synth.playNoise(now + i * 0.11, 0.09, 0.28, null, 900 + (i % 2) * 260, 'bandpass', 1.4);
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

// --- The tricks (those that are not the same everywhere: shared/trickSounds.js) ------------------

/** Somebody knocks at the table top, from below. */
export function playKnock(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    [0, 0.11, 0.22].forEach((after) => {
        synth.playNoise(now + after, 0.035, 0.4, null, 760, 'bandpass', 2.4);
        synth.playTone(392, now + after, 0.05, 0.2, 0, 'marimba', null, 0, dry);
    });
}

/** "Proost!", from the depths of a beard. */
export function playProst(synth) {
    shout(synth, 0, { pitch: 147, to: 175, length: 0.36, volume: 0.24, vowel: 'o' });
}

/** A small glass, one gulp, and it is set down again. */
export function playSchnapps(synth, side) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playTone(2794, now, 0.12, 0.12, 0, 'marimba');
    for (let k = 0; k < 6; k++) synth.playTone(740 - k * 74, now + 0.16 + k * 0.022, 0.024, 0.2, 0, 'whistle', null, 0, dry);
    synth.playNoise(now + 0.42, 0.03, 0.34, null, 2200, 'bandpass', 1.4);
    shout(synth, 0.46, { pitch: side ? 294 : 247, to: 392, length: 0.2, volume: 0.14, vowel: 'a', pan: panOf(side) });
}

/** Seventy per cent, and a candle on the table. */
export function playFire(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.5, 0.28, null, 900, 'bandpass', 0.7);
    synth.playNoise(now + 0.05, 0.4, 0.14, null, 2600, 'bandpass', 0.8);
    for (let i = 0; i < 9; i++) synth.playTone(1480 + i * 88, now + 0.04 + i * 0.05, 0.045, 0.07, 0, 'whistle', null, 0, dry); // the kettle
}

export function playHiccup(synth, side) {
    const now = at(synth, 0);
    if (now === null) return;
    const freq = side ? 660 : 523;
    synth.playTone(freq, now, 0.045, 0.24, 0, 'lead', null, 0, dry);
    synth.playTone(freq * 2.1, now + 0.045, 0.06, 0.24, 0, 'lead', null, 0, dry);
}

/** The whole table melts. */
export function playAww(synth, side) {
    [[220, 0], [277, 0.03], [330, 0.05]].forEach(([pitch, after]) => shout(synth, after, { pitch: pitch * 1.25, to: pitch, length: 0.55, volume: 0.1, vowel: 'o', pan: -panOf(side) }));
}

/** Somebody tries not to breathe, for quite a while. */
export function playStifled(synth, side) {
    const pan = -panOf(side);
    [0, 0.34, 0.66].forEach((after, i) => shout(synth, after, { pitch: 294 + i * 50, to: 262 + i * 70, length: 0.16, volume: 0.13, vowel: 'u', pan }));
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 14; i++) synth.playTone(494 + (i % 2) * 40 + Math.sin(i) * 40, now + 0.1 + i * 0.07, 0.06, 0.06, 0, 'lead', null, 0, dry); // and there are flies
}

export function playYawn(synth, side) {
    shout(synth, 0, { pitch: side ? 294 : 220, to: side ? 392 : 294, length: 0.16, volume: 0.13, vowel: 'a', pan: panOf(side) });
}

/** A padlock snaps shut. */
export function playLock(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.025, 0.42, null, 3000, 'bandpass', 1.4);
    synth.playTone(1661, now + 0.01, 0.07, 0.16, 0, 'marimba', null, 0, dry);
}

/** As worn by the mayor's best cow. Two tones that do not get on. */
export function playCowbell(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 7; i++) {
        [587, 845].forEach((freq) => synth.playTone(freq * (i % 2 ? 1.02 : 1), now + i * 0.085, 0.09, 0.2, 0, 'marimba', null, 0, dry));
        synth.playNoise(now + i * 0.085, 0.02, 0.2, null, 2400, 'bandpass', 2);
    }
}

/** Where, who, what? */
export function playWake(synth, side) {
    shout(synth, 0, { pitch: side ? 330 : 262, to: side ? 587 : 494, length: 0.2, volume: 0.2, vowel: 'a', pan: panOf(side) });
}

/** A pair of braces, longer than they were meant to be. */
export function playBraces(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 12; i++) synth.playTone(262 * 1.075 ** i + (i % 2) * 24, now + i * 0.04, 0.042, 0.17, 0, 'whistle', null, 0, dry);
}

/** The braces snap back, and somebody small has to sit down. */
export function playPhew(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.03, 0.4, null, 2600, 'bandpass', 1.2);
    for (let i = 0; i < 6; i++) synth.playTone(1568 - i * 130, now + 0.05 + i * 0.045, 0.05, 0.13, 0, 'whistle', null, 0, dry);
}

/** Four cards are put in order. That may mean something. */
export function playCards(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 4; i++) synth.playNoise(now + i * 0.03, 0.018, 0.34, null, 2100 + i * 300, 'bandpass', 1.8);
}
