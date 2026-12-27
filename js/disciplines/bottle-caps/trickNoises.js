import { shout } from '../../shared/tent/tentSounds.js';
import { at, playClang } from '../../shared/trickSounds.js';

// What the tricks sound like at the table of the regulars. The voices they have everywhere (fart, snore, yodel,
// angel) are in shared/trickSounds.js.

const dry = { echo: 0 };
const tone = (synth, now, notes, voice, volume, options = dry) => notes.forEach(([after, freq, length]) => synth.playTone(freq, now + after, length, volume, 0, voice, null, 0, options));

/** Somebody who has nothing at all to do with it. */
export function playWhistle(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    tone(synth, now, [[0, 1568, 0.09], [0.1, 1760, 0.09], [0.2, 1976, 0.16], [0.42, 1568, 0.1], [0.54, 1319, 0.2]], 'whistle', 0.16);
}

/** Cardboard over wood, one tug of it. */
export function playDrag(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.16, 0.4, null, 900, 'bandpass', 1.6);
    synth.playNoise(now + 0.02, 0.1, 0.24, null, 2100, 'bandpass', 2.4);
    synth.playTone(330, now + 0.15, 0.04, 0.18, 0, 'marimba', null, 0, dry);
}

/** The whole tent through one pair of lips. */
export function playInhale(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 16; i++) {
        synth.playNoise(now + i * 0.05, 0.07, 0.12 + i * 0.018, null, 700 + i * 170, 'bandpass', 3.2);
        if (i % 2) synth.playTone(330 + i * 46, now + i * 0.05, 0.045, 0.06 + i * 0.006, 0, 'whistle', null, 0, dry);
    }
}

/** A cap is put down. */
export function playPock(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.03, 0.4, null, 1500, 'bandpass', 1.6);
    tone(synth, now, [[0, 2349, 0.05], [0.03, 3136, 0.06]], 'marimba', 0.2);
}

export function playGulp(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    tone(synth, now, [[0, 523, 0.05], [0.05, 392, 0.05], [0.1, 262, 0.07], [0.17, 587, 0.05]], 'whistle', 0.22);
    synth.playNoise(now + 0.04, 0.12, 0.2, null, 640, 'bandpass', 4);
}

/** That was one breath too many. */
export function playHic(synth) {
    shout(synth, 0, { pitch: 349, to: 698, length: 0.09, volume: 0.26, vowel: 'i' });
    const now = at(synth, 0.07);
    if (now === null) return;
    synth.playNoise(now, 0.03, 0.3, null, 1900, 'bandpass', 2);
    synth.playTone(1175, now, 0.05, 0.18, 0, 'whistle', null, 0, dry);
}

/** "Mwah!", all the way over the table. */
export function playKiss(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    tone(synth, now, [[0, 900, 0.05], [0.04, 1500, 0.05]], 'whistle', 0.2);
    synth.playNoise(now + 0.09, 0.04, 0.36, null, 2400, 'bandpass', 3);
    tone(synth, now, [[0.14, 784, 0.12], [0.2, 988, 0.12], [0.26, 1175, 0.12], [0.32, 1568, 0.24]], 'pluck', 0.15);
}

/** Wings, and what she thinks about flying. */
export function playFlutter(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    for (let i = 0; i < 7; i++) synth.playNoise(now + i * 0.055, 0.035, 0.3, null, 1100 + (i % 2) * 500, 'bandpass', 1.6);
    [0, 0.15, 0.27].forEach((after, i) => shout(synth, delay + after, { pitch: 523 + i * 70, to: 494, length: 0.06, volume: 0.14, vowel: 'o' }));
}

/** Tin in a beak. */
export function playPeck(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    [0, 0.09].forEach((after) => {
        synth.playNoise(now + after, 0.02, 0.36, null, 2700, 'bandpass', 2);
        synth.playTone(3136, now + after, 0.05, 0.16, 0, 'marimba', null, 0, dry);
    });
}

/** Two feet in a hurry, for so many seconds, and she sings. */
export function playTrot(synth, seconds) {
    const now = at(synth, 0);
    if (now === null) return;
    const steps = Math.max(2, Math.round(seconds / 0.085));
    for (let i = 0; i < steps; i++) synth.playNoise(now + i * 0.085, 0.018, 0.26, null, i % 2 ? 1700 : 2100, 'bandpass', 2.4);
    const tune = [784, 988, 1175, 988];
    for (let i = 0; i * 0.17 < seconds; i++) synth.playTone(tune[i % 4], now + i * 0.17, 0.1, 0.14, 0, 'pluck');
}

/** Leather, and a bench that has to bear it. */
export function playTurn(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    [0, 0.13].forEach((after, i) => synth.playNoise(now + after, 0.045, 0.4, null, i ? 940 : 760, 'bandpass', 1.4));
    for (let i = 0; i < 6; i++) synth.playTone(330 + i * 38 + (i % 2) * 24, now + 0.24 + i * 0.035, 0.03, 0.15, 0, 'lead', null, 0, dry);
}

/** What comes after it, over the table. */
export function playWind(synth) {
    const now = at(synth, 0.12);
    if (now === null) return;
    for (let i = 0; i < 7; i++) synth.playNoise(now + i * 0.06, 0.08, 0.36 - i * 0.03, null, 1300 - i * 90, 'bandpass', 2);
}

/** Everything that stands on the table says so. */
export function playRattle(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.07, 0.42, null, 620, 'bandpass', 1.2);
    tone(synth, now, [[0, 2637, 0.04], [0.03, 3520, 0.03], [0.055, 2960, 0.04], [0.09, 3951, 0.03]], 'marimba', 0.14);
}

/** Up, and it takes its time. */
export function playHop(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 9; i++) synth.playTone(523 * 2 ** (i / 6), now + i * 0.03, 0.035, 0.18, 0, 'whistle', null, 0, dry);
}

export function playYawn(synth) {
    shout(synth, 0, { pitch: 262, to: 392, length: 0.3, volume: 0.17, vowel: 'a' });
    shout(synth, 0.3, { pitch: 392, to: 165, length: 0.5, volume: 0.17, vowel: 'o' });
}

/** Where is it, and who has won? */
export function playWake(synth) {
    shout(synth, 0, { pitch: 262, to: 523, length: 0.2, volume: 0.24, vowel: 'a' });
    const now = at(synth, 0.05);
    if (now === null) return;
    for (let i = 0; i < 6; i++) synth.playTone(1760 + (i % 2) * 440, now + i * 0.04, 0.035, 0.16, 0, 'marimba', null, 0, dry); // an alarm clock, somewhere
}

/** A finger comes down on the table, and it is the table that hurts. */
export function playIron(synth) {
    playClang(synth);
    const now = at(synth, 0.02);
    if (now === null) return;
    synth.playNoise(now, 0.08, 0.4, null, 700, 'bandpass', 1.2);
}

/** ...and every cap knows it, too. */
export function playSteelFlick(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    tone(synth, now, [[0, 1318, 0.18], [0, 2217, 0.14], [0.01, 3520, 0.08]], 'marimba', 0.12);
}
