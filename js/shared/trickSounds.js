// The sounds of the eight tricks, synthesised on the spot. A phone speaker plays little
// below 400 Hz, so even the low ones (fart, snore) need their rasp higher up.
import { shout } from './tent/tentSounds.js';

/** The audio time `delay` seconds from now, or null without sound. */
export function at(synth, delay) {
    if (!synth) return null;
    synth.resume();
    return synth.ctx ? synth.ctx.currentTime + delay : null;
}

/** Gold means now, on every barrel, and it rings the same everywhere: the ears are faster than the eyes. `pan`: whose barrel. */
export function playGold(synth, pan = 0) {
    const now = at(synth, 0);
    if (now === null) return;
    [1568, 2093].forEach((freq, i) => synth.playTone(freq, now + i * 0.03, 0.11, 0.14, 0, 'marimba', null, 0, { echo: 0, pan }));
}

/** The regular: two mugs meet, twice. */
export function playClink(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    [[0, 2093, 3136], [0.14, 1760, 2637]].forEach(([after, low, high]) => {
        synth.playTone(low, now + after, 0.22, 0.10, 0, 'marimba');
        synth.playTone(high, now + after, 0.10, 0.05, 0, 'marimba');
        synth.playNoise(now + after, 0.02, 0.09, null, 6000, 'highpass');
    });
    synth.playNoise(now + 0.18, 0.22, 0.05, null, 4200, 'highpass'); // foam
}

/** The turbo gullet: down the drain, on every gulp, so short and soft. */
export function playSlurp(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    [440, 660, 990].forEach((freq, i) => {
        synth.playTone(freq, now + 0.04 + i * 0.028, 0.035, 0.11, 0, 'whistle', null, 0, { echo: 0 });
    });
    synth.playNoise(now + 0.04, 0.11, 0.09, null, 1100, 'bandpass', 5);
}

/** ...and what comes of it: a hiccup is a hiccup, at every event. `pan`: where whoever has it stands. */
export function playHic(synth, pan = 0) {
    shout(synth, 0, { pitch: 349, to: 698, length: 0.09, volume: 0.26, vowel: 'i', pan });
    const now = at(synth, 0.07);
    if (now === null) return;
    synth.playNoise(now, 0.03, 0.3, null, 1900, 'bandpass', 2, pan);
    synth.playTone(1175, now, 0.05, 0.18, 0, 'whistle', null, 0, { echo: 0, pan });
}

/** ...and once a turn the whole bath runs out: a long gurgle that rises. */
export function playDrain(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    for (let i = 0; i < 12; i++) {
        synth.playTone(220 + i * 62 + (i % 2) * 110, now + i * 0.055, 0.045, 0.16, 0, 'whistle', null, 0, { echo: 0 });
        if (i % 2 === 0) synth.playNoise(now + i * 0.055, 0.09, 0.14, null, 700 + i * 90, 'bandpass', 6);
    }
    synth.playNoise(now + 0.68, 0.12, 0.22, null, 1800, 'bandpass', 4); // the last drop
}

/** ...and its cough: the fire brigade, nee-naw (the interval of a German siren). */
export function playSiren(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    for (let i = 0; i < 6; i++) {
        const freq = i % 2 === 0 ? 587.33 : 440;
        synth.playTone(freq, now + 0.1 + i * 0.26, 0.25, 0.21, 0, 'trumpet', null, 0, { echo: 0.05 });
    }
}

/** The charmer: a harp, then a kiss. */
export function playSmooch(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
        synth.playTone(freq, now + i * 0.05, 0.2, 0.13, 0, 'pluck');
    });
    synth.playTone(900, now + 0.38, 0.05, 0.14, 0, 'whistle', null, 0, { echo: 0 });
    synth.playTone(1500, now + 0.42, 0.05, 0.18, 0, 'whistle', null, 0, { echo: 0 });
    synth.playNoise(now + 0.47, 0.04, 0.34, null, 2400, 'bandpass', 3);
}

export function playFart(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    for (let i = 0; i < 13; i++) {
        const freq = 112 - i * 3 + (i % 2) * 34;
        synth.playTone(freq, now + i * 0.034, 0.03, 0.30, 0, 'lead', null, 0, { echo: 0 });
    }
    synth.playNoise(now, 0.46, 0.24, null, 720, 'bandpass', 1.6);
}

/** The sleep drinker. */
export function playSnore(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    for (let i = 0; i < 8; i++) { // the snore rattles...
        synth.playNoise(now + i * 0.06, 0.055, 0.26, null, 560, 'bandpass', 3);
        synth.playTone(74 + i * 3, now + i * 0.06, 0.04, 0.22, 0, 'lead', null, 0, { echo: 0 });
    }
    synth.playTone(880, now + 0.66, 0.1, 0.18, 0, 'whistle'); // ...and whistles
    synth.playTone(660, now + 0.76, 0.18, 0.18, 0, 'whistle');
}

/** The yodeller: chest voice, head voice, chest voice... */
export function playYodel(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    [[392, 0], [659.25, 0.1], [523.25, 0.2], [783.99, 0.3], [659.25, 0.42], [1046.5, 0.54]]
        .forEach(([freq, after], i) => {
            synth.playTone(freq, now + after, i === 5 ? 0.34 : 0.09, 0.21, 0, 'whistle');
            synth.playTone(freq / 2, now + after, 0.08, 0.12, 0, 'brass');
        });
}

/** The lucky devil's guardian angel. */
export function playAngel(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    [1046.5, 1318.5, 1568, 2093].forEach((freq, i) => {
        synth.playTone(freq, now + i * 0.07, 0.28, 0.13, 0, 'marimba');
    });
}

/** The iron liver: a hammer on an anvil. */
export function playClang(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    [[523, 0.5, 0.24], [1318, 0.4, 0.17], [2217, 0.3, 0.13], [3520, 0.12, 0.09]].forEach(([freq, length, volume]) => {
        synth.playTone(freq, now, length, volume, 0, 'marimba');
    });
    synth.playNoise(now, 0.035, 0.42, null, 3000, 'bandpass', 1.2);
}
