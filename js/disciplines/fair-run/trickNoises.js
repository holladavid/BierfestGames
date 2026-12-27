import { shout } from '../../shared/tent/tentSounds.js';
import { at, playAngel, playClang, playFart, playSmooch, playYodel } from '../../shared/trickSounds.js';
export { playSnore } from '../../shared/trickSounds.js';

// What the tricks sound like out on the fair. The voices they have everywhere are in shared/trickSounds.js; here is
// what comes on top: hooves, a tailwind, and an answer from the mountains.

const dry = { echo: 0 };
const noise = (synth, when, length, volume, freq, q = 1) => synth.playNoise(when, length, volume, null, freq, 'bandpass', q);
const tones = (synth, now, notes, voice, volume, options = dry) => notes.forEach(([after, freq, length]) => synth.playTone(freq, now + after, length, volume, 0, voice, null, 0, options));

/** Two fingers between the teeth, and a "Hey!": the queue knows who that is. */
export function playReserved(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 12; i++) synth.playTone(1500 + Math.sin((i / 11) * Math.PI) * 850, now + i * 0.022, 0.028, 0.15, 0, 'whistle', null, 0, dry);
    for (let i = 0; i < 10; i++) synth.playTone(1750 + i * 110, now + 0.34 + i * 0.02, 0.026, 0.15, 0, 'whistle', null, 0, dry);
    shout(synth, 0.6, { pitch: 196, to: 262, length: 0.22, volume: 0.2, vowel: 'e' });
}

/** Half a metre in less than half a second. The cook has held on to the fork. */
export function playInhale(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 14; i++) {
        noise(synth, now + i * 0.032, 0.05, 0.14 + i * 0.015, 500 + i * 230, 3);
        synth.playTone(260 + i * 74, now + i * 0.032, 0.03, 0.11, 0, 'whistle', null, 0, dry);
    }
    noise(synth, now + 0.47, 0.03, 0.44, 1500);
    tones(synth, now, [[0.47, 523, 0.04], [0.56, 392, 0.06], [0.64, 262, 0.1]], 'whistle', 0.2);
}

export function playHic(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    tones(synth, now, [[0, 620, 0.04], [0.04, 1180, 0.05]], 'whistle', 0.22);
    noise(synth, now, 0.03, 0.2, 2000, 2);
}

/** Three beats and a breath: a cow that gallops, and the bell on top of it. */
export function playGallop(synth, n = 0) {
    const now = at(synth, 0);
    if (now === null) return;
    [0, 0.085, 0.17].forEach((after, i) => {
        synth.playTone([587, 494, 698][i], now + after, 0.045, 0.13, 0, 'marimba', null, 0, dry);
        noise(synth, now + after, 0.03, 0.16, 1100 + i * 250);
    });
    synth.playTone(n % 2 ? 1175 : 1047, now + 0.1, 0.12, 0.09, 0, 'vibes', null, 0, dry);
}

/** The harp, and then a tongue like a doormat. */
export function playLick(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    playSmooch(synth);
    for (let i = 0; i < 6; i++) noise(synth, now + 0.1 + i * 0.045, 0.05, 0.2, 900 + i * 240, 2.4);
}

/** Cabbage and sausage have met. */
export function playLaunch(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    playFart(synth);
    playFart(synth, 0.34);
    noise(synth, now, 0.9, 0.2, 900, 0.7);
    for (let i = 0; i < 16; i++) synth.playTone(520 + i * 74, now + 0.08 + i * 0.05, 0.05, 0.11, 0, 'whistle', null, 0, dry); // and up
    shout(synth, 0.5, { pitch: 392, to: 659, length: 0.6, volume: 0.14, vowel: 'i' });
}
/** It does not smell of cabbage for nothing. */
export function playPopping(synth, n = 0) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 3; i++) synth.playTone(120 + ((n + i) % 3) * 26, now + i * 0.035, 0.03, 0.25, 0, 'lead', null, 0, dry);
    noise(synth, now, 0.1, 0.2, 760, 1.5);
}

/** The sandman has a music box. */
export function playDozeOff(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    tones(synth, now, [[0, 1318, 0.3], [0.2, 1047, 0.3], [0.4, 784, 0.4], [0.7, 659, 0.6]], 'vibes', 0.15, { echo: 0.15 });
}

/** Whoever has slept through everything wakes up now: that is what he is paid for. */
export function playRooster(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    [[0, 880, 0.08], [0.1, 1047, 0.08], [0.2, 988, 0.1], [0.32, 1397, 0.2], [0.52, 1175, 0.1], [0.62, 880, 0.24]].forEach(([after, freq, length]) => {
        synth.playTone(freq, now + after, length, 0.2, 0, 'trumpet', null, 0, dry);
        noise(synth, now + after, length, 0.08, freq * 2, 5);
    });
}

/** Into the valley, and twice back from the other side; and whatever lies in the way has understood. */
export function playValley(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    playYodel(synth);
    [[0.95, 0.1], [1.4, 0.06], [1.85, 0.035]].forEach(([after, volume]) => tones(synth, now + after, [[0, 784, 0.1], [0.12, 1047, 0.2]], 'flute', volume, { echo: 0.4 }));
    for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) synth.playTone(300 + i * 60 + k * 110, now + 0.2 + i * 0.12 + k * 0.02, 0.03, 0.13, 0, 'whistle', null, 0, dry); // boing
}

/** Something is let down from above, on two ropes that have not been oiled for some time. */
export function playHeaven(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    playAngel(synth);
    for (let i = 0; i < 10; i++) synth.playTone(2093 / 2 ** ([0, 4, 7, 12, 16, 19, 24, 28, 31, 36][i] / 12), now + 0.35 + i * 0.1, 0.24, 0.1, 0, 'pluck', null, 0, { echo: 0.15 });
    for (let i = 0; i < 4; i++) noise(synth, now + 0.4 + i * 0.32, 0.12, 0.11, 1300 + (i % 2) * 500, 9);
    noise(synth, now + 1.62, 0.07, 0.42, 500);
}
/** There is even a chain to pull. */
export function playFlush(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playTone(1568, now, 0.04, 0.14, 0, 'marimba', null, 0, dry);
    for (let i = 0; i < 12; i++) noise(synth, now + 0.07 + i * 0.05, 0.08, 0.3 * (1 - i / 15), 1500 - i * 80, 0.8);
    for (let i = 0; i < 5; i++) synth.playTone(520 - i * 60, now + 0.5 + i * 0.05, 0.04, 0.13, 0, 'whistle', null, 0, dry);
}

/** Bone on wood. The wood says ouch. */
export function playForehead(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    playClang(synth);
    noise(synth, now, 0.09, 0.5, 700);
    synth.playTone(147, now, 0.16, 0.3, 0, 'marimba', null, 0, dry);
    for (let i = 0; i < 3; i++) noise(synth, now + 0.06 + i * 0.04, 0.04, 0.2, 2200 - i * 400, 2);
}
