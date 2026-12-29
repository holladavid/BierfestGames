import { shout } from '../../shared/tent/tentSounds.js';
import { at } from '../../shared/trickSounds.js';

// What the tricks sound like at table four, as far as they do not sound like that everywhere (shared/trickSounds.js).

const dry = { echo: 0 };

/** Dieter's straw: up it goes, and at the end there is more air than wine. */
export function playStraw(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    for (let i = 0; i < 9; i++) {
        synth.playTone(392 + i * 74 + (i % 2) * 60, now + i * 0.058, 0.05, 0.13, 0, 'whistle', null, 0, { echo: 0, pan: 0.15 });
        synth.playNoise(now + i * 0.058, 0.05, 0.16, null, 900 + i * 130, 'bandpass', 5, 0.15);
    }
    for (let i = 0; i < 4; i++) synth.playNoise(now + 0.54 + i * 0.045, 0.03, 0.26, null, 620 + (i % 2) * 260, 'bandpass', 4, 0.15);
}

/** Beer on ice, in one: a waterfall, and then something with corners goes down as well. */
export function playGulpAll(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 10; i++) {
        synth.playTone(784 - i * 46 + (i % 2) * 90, now + i * 0.045, 0.04, 0.16, 0, 'whistle', null, 0, dry);
        synth.playNoise(now + i * 0.045, 0.05, 0.18, null, 1300 - i * 70, 'bandpass', 3);
    }
}
export function playIceDown(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    [[2637, 0], [2093, 0.13], [1661, 0.28], [1245, 0.45], [932, 0.62]].forEach(([freq, after]) => { // from rib to rib
        synth.playTone(freq, now + after, 0.07, 0.17, 0, 'marimba', null, 0, dry);
        synth.playNoise(now + after, 0.02, 0.16, null, freq * 1.4, 'bandpass', 2);
    });
    for (let i = 0; i < 6; i++) synth.playTone(1480 + (i % 2) * 180, now + 0.75 + i * 0.05, 0.03, 0.1, 0, 'marimba', null, 0, dry); // teeth
}

/** Two beer mats that pass each other in the air. */
export function playHop(synth) {
    const now = at(synth, 0.12);
    if (now === null) return;
    for (let i = 0; i < 5; i++) synth.playNoise(now + i * 0.05, 0.035, 0.2, null, 1500 + i * 260, 'bandpass', 2, -0.3 + i * 0.15);
    [0.3, 0.36].forEach((after, i) => synth.playNoise(now + after, 0.04, 0.44, null, i ? 1350 : 1150, 'bandpass', 1.6));
}

/** Five people who cannot yodel, one after the other. */
export function playEchoes(synth) {
    [[392, 'o'], [659, 'a'], [523, 'i'], [784, 'i'], [659, 'o']].forEach(([pitch, vowel], i) => {
        shout(synth, 0.1 + i * 0.13, { pitch: pitch / 2, to: pitch / 2.1, length: i === 4 ? 0.3 : 0.12, volume: 0.13, vowel, pan: -0.6 + i * 0.3, throats: [1, 2.004], breath: 0.15 });
    });
}

/** There is a mountain behind the village, and it answers when it feels like it. */
export function playMountain(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    [[523, 0], [784, 0.14], [659, 0.3]].forEach(([freq, after], i) => synth.playTone(freq, now + after, i === 2 ? 0.4 : 0.12, 0.11, 0, 'whistle', null, 0, { echo: 0.5, pan: 0.6 }));
}

/** Somebody who was asleep has a glass in his hand. */
export function playStart(synth) {
    shout(synth, 0, { pitch: 262, to: 494, length: 0.18, volume: 0.22, vowel: 'a' });
    const now = at(synth, 0.02);
    if (now === null) return;
    [1397, 1865, 2349].forEach((freq, i) => synth.playTone(freq, now + i * 0.03, 0.05, 0.13, 0, 'marimba', null, 0, dry));
}

/** Everything on the table that is made of glass, and the teeth. */
export function playRattle(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    for (let i = 0; i < 12; i++) synth.playTone([2349, 2794, 2093, 3136][i % 4], now + i * 0.045, 0.025, 0.13 - i * 0.009, 0, 'marimba', null, 0, { echo: 0, pan: i % 2 ? 0.4 : -0.4 });
    for (let i = 0; i < 5; i++) synth.playNoise(now + i * 0.1, 0.02, 0.2 - i * 0.03, null, 1700, 'bandpass', 3, -0.5);
}

/** Drops that have changed their minds. */
export function playBackIn(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    [523, 587, 698, 880, 1175].forEach((freq, i) => synth.playTone(freq, now + i * 0.04, 0.035, 0.17, 0, 'whistle', null, 0, dry));
    synth.playNoise(now + 0.2, 0.05, 0.3, null, 900, 'bandpass', 3);
}

/** Everybody holds their nose, and wants to know who it was. */
export function playYikes(synth) {
    [[330, -0.4], [262, 0.4], [294, -0.1]].forEach(([pitch, pan], i) => shout(synth, i * 0.16, { pitch, to: pitch * 0.8, length: 0.24, volume: 0.13, vowel: 'u', pan }));
}

/** How nice. */
export function playSwoon(synth, pan = 0) {
    [[277, 0], [349, 0.04], [415, 0.07]].forEach(([pitch, after]) => shout(synth, after, { pitch: pitch * 1.25, to: pitch, length: 0.5, volume: 0.1, vowel: 'o', pan }));
}

/** An angel that has no time. */
export function playPsst(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.05, 0.2, null, 3400, 'bandpass', 1.4, 0.2);
    synth.playNoise(now + 0.07, 0.16, 0.26, null, 5200, 'bandpass', 1.2, 0.2);
}
