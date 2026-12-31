import { shout } from '../../shared/tent/tentSounds.js';
import { playHeave } from '../../shared/tug/sounds.js';

/** The flag, the photograph and the last dance, besides the band. */
const dry = { echo: 0 };
/** The moment `delay` seconds from now, or null while there is no sound. */
const at = (synth, delay = 0) => (synth?.ctx ? synth.ctx.currentTime + delay : null);

// --- The flag ---------------------------------------------------------------------------------------------------------

/** It has been going so well. */
export function playStuck(synth) {
    const now = at(synth);
    if (now === null) return;
    synth.playDrum(150, now, 0.16, 0.4, null, 'kick');
    synth.playNoise(now, 0.08, 0.4, null, 900, 'bandpass', 1.4);
    [440, 392, 415, 370, 392, 349, 370, 330].forEach((freq, i) => synth.playTone(freq, now + 0.04 + i * 0.05, 0.05, 0.2 - i * 0.02, 0, 'erhu', null, 0, dry)); // the rope thinks about it
}

/** Another pair of hands on the rope: the more, the tighter it is. */
export function playPull(synth, many) {
    const now = at(synth);
    if (now === null) return;
    const tight = Math.min(8, many);
    synth.playNoise(now, 0.04, 0.34, null, 700 + tight * 130, 'bandpass', 3.5, -0.3);
    synth.playTone(330 * 2 ** (tight / 12), now, 0.05, 0.13, 0, 'pluck', null, 0, dry);
}

/** HAU..., and then RUCK!: everybody, and heels in the boards. `power`: 0 to 1. */
export function playHau(synth, power = 0) {
    playHeave(synth, 0, 0.7 + power * 0.3);
    const now = at(synth);
    if (now === null) return;
    for (let i = 0; i < 6; i++) synth.playNoise(now + 0.2 + i * 0.09, 0.05, 0.12 + i * 0.02, null, 480 + i * 60, 'bandpass', 6, 0.1); // creaks
}
export function playRuck(synth, power = 0) {
    playHeave(synth, 1, 0.8 + power * 0.2);
    shout(synth, 0.02, { pitch: 262, to: 220, length: 0.2, volume: 0.13 + power * 0.05, vowel: 'u', pan: -0.4 });
    const now = at(synth);
    if (now === null) return;
    [0, 0.03, 0.07].forEach((after, i) => synth.playDrum(170 - i * 20, now + after, 0.1, 0.26, null, 'drum'));
    synth.playNoise(now + 0.02, 0.14, 0.24, null, 1500, 'bandpass', 1.2);
}

/** There is no ground below four of them any more. */
export function playLift(synth) {
    const now = at(synth);
    if (now === null) return;
    for (let i = 0; i < 12; i++) synth.playTone(392 * 2 ** (i / 9), now + i * 0.035, 0.04, 0.12, 0, 'whistle', null, 0, { ...dry, pan: 0.4 });
    [[0.1, 233], [0.18, 208], [0.27, 262], [0.35, 196]].forEach(([after, pitch]) => shout(synth, after, { pitch, to: pitch * 1.5, length: 0.3, volume: 0.09, vowel: 'o', pan: 0.5 }));
}

// --- The photograph ---------------------------------------------------------------------------------------------------

/** From below the cloth. */
export function playAsks(synth, high = false) {
    const pitches = high ? [330, 440] : [262, 294, 262, 330];
    pitches.forEach((pitch, i) => shout(synth, i * 0.14, { pitch, to: pitch * (i === pitches.length - 1 ? 1.12 : 1), length: 0.12, volume: 0.13, vowel: 'aeio'[i % 4], pan: -0.1 }));
}
/** Somebody has been called: number `i` of the three, and they are musicians. */
export function playYes(synth, i) {
    shout(synth, 0, { pitch: [196, 247, 294][i], to: [262, 330, 392][i], length: 0.22, volume: 0.15, vowel: 'e', pan: [-0.5, 0.5, 0.2][i] });
}
/** A spoonful of powder too many. */
export function playFlash(synth) {
    const now = at(synth);
    if (now === null) return;
    synth.playNoise(now, 0.07, 0.36, null, 2600, 'highpass', 0.8);
    synth.playNoise(now + 0.02, 0.5, 0.3, null, 700, 'lowpass', 0.8);
    synth.playDrum(110, now, 0.3, 0.28, null, 'kick');
    for (let i = 0; i < 7; i++) synth.playNoise(now + 0.2 + i * 0.07, 0.02, 0.12, null, 3200 - i * 200, 'bandpass', 3, (i % 3) * 0.4 - 0.4);
}
/** It has only got the one word, and it has waited for the silence. */
export function playQuak(synth) {
    const now = at(synth);
    if (now === null) return;
    for (let i = 0; i < 7; i++) synth.playTone(i < 4 ? 415 : 349, now + i * 0.028, 0.017, 0.24, 0, 'erhu', null, 0, dry);
    synth.playNoise(now, 0.19, 0.2, null, 1100, 'bandpass', 4);
}

// --- The last dance -------------------------------------------------------------------------------------------------------

const NOISES = {
    /** Glass on wood: he has really done it. */
    thud(synth, now) { synth.playDrum(210, now, 0.09, 0.3, null, 'woodblock'); synth.playTone(1568, now + 0.01, 0.25, 0.1, 0, 'marimba'); },
    curtsy(synth, now) { [784, 988, 1175].forEach((freq, i) => synth.playTone(freq, now + i * 0.08, 0.16, 0.12, 0, 'zither', null, 0, { echo: 0.3 })); },
    slurp(synth, now) { for (let i = 0; i < 14; i++) synth.playNoise(now + i * 0.2, 0.13, 0.42 + (i % 3) * 0.06, null, 900 + ((i * 7) % 5) * 110, 'bandpass', 2.4, -0.3); for (let i = 0; i < 6; i++) synth.playTone(330 + (i % 2) * 40, now + 0.3 + i * 0.44, 0.07, 0.13, 0, 'whistle', null, 0, { ...dry, pan: -0.3 }); },
    wait(synth) { [0, 0.42].forEach((after) => shout(synth, after, { pitch: 330, to: 262, length: 0.3, volume: 0.11, vowel: 'e', pan: -0.6 })); },
    feet(synth, now) { for (let i = 0; i < 22; i++) synth.playNoise(now + i * 0.09, 0.035, 0.5, null, 850 + ((i * 5) % 4) * 140, 'bandpass', 1.4, -0.7 + i * 0.06); },
    creak(synth, now) { for (let i = 0; i < 9; i++) synth.playTone(311 + i * 14 + (i % 2) * 22, now + i * 0.05, 0.05, 0.13, 0, 'erhu', null, 0, { ...dry, pan: -0.7 }); },
    slam(synth, now) { synth.playDrum(180, now, 0.12, 0.3, null, 'woodblock'); synth.playNoise(now, 0.06, 0.3, null, 1000, 'bandpass', 1.2, -0.7); },
    click(synth, now) { synth.playDrum(1500, now, 0.03, 0.5, null, 'rim'); synth.playNoise(now, 0.02, 0.4, null, 2400, 'bandpass', 1.4); }
};
/** One of the noises behind the two who dance; what is not in here belongs to somebody else already. */
export function playNoise(synth, what) {
    const now = at(synth);
    if (now !== null) NOISES[what]?.(synth, now);
}
export const FAREWELLS = Object.keys(NOISES);
