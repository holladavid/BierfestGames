import { shout } from '../../shared/tent/tentSounds.js';
import { at } from '../../shared/trickSounds.js';
export { playMoo } from '../../ui/opening/sounds.js';
export { playChirp } from '../../shared/tent/morningSounds.js';

// What there is to hear behind the tent. Everything whispers, because the innkeeper has ears as well: a hiss, a
// gurgle, and steps on the gravel by which one can tell who is coming. `side` is 0 or 1: whose can it is.

const dry = { echo: 0 };
const panOf = (side) => (side ? 0.5 : -0.5);
const panned = (side) => ({ echo: 0, pan: panOf(side) });

/** One from the pallet, each. */
export function playTake(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (const [side, after] of [[0, 0], [1, 0.09]]) {
        synth.playTone(1320 + side * 180, now + after, 0.06, 0.1, 0, 'marimba', null, 0, panned(side));
        synth.playNoise(now + after, 0.03, 0.14, null, 3200, 'bandpass', 2, panOf(side));
    }
}

/** A key through a sheet of metal, and the hiss of everything that wants to get out. `good` 0..1. */
export function playStab(synth, side, good = 1) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playTone(good > 0.6 ? 1560 : 840, now, 0.07, 0.17, 0, 'marimba', null, 0, panned(side));
    synth.playNoise(now, 0.03, 0.36, null, 2400, 'bandpass', 1.4, panOf(side));
    synth.playNoise(now + 0.03, 0.16 + good * 0.1, 0.17, null, 5600, 'highpass', 1, panOf(side));
    if (good < 0.4) for (let i = 0; i < 4; i++) synth.playTone(700 - i * 60, now + 0.12 + i * 0.05, 0.03, 0.09, 0, 'whistle', null, 0, panned(side)); // drip, drip
}

/** Too early: half a can in the face. */
export function playShower(synth, side) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.5, 0.24, null, 3800, 'highpass', 1, panOf(side));
    synth.playNoise(now + 0.05, 0.5, 0.18, null, 1500, 'bandpass', 1, panOf(side));
    for (let i = 0; i < 5; i++) synth.playTone(1240 - i * 130, now + 0.24 + i * 0.07, 0.05, 0.1, 0, 'whistle', null, 0, panned(side));
}

/** The tractor. It has two horns, and one of them has been repaired by somebody who plays the clarinet. */
export function playHorn(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (const [freq, volume, inst] of [[349, 0.17, 'brass'], [440, 0.17, 'brass'], [880, 0.12, 'trumpet'], [1397, 0.05, 'trumpet']]) synth.playTone(freq, now, 0.42, volume, 0, inst, null, 0, dry);
    synth.playNoise(now, 0.08, 0.2, null, 700, 'bandpass', 1.2);
}

const LADDER = [294, 330, 392, 440, 523, 587, 659, 784]; // five notes and up again: nobody can sing out of tune on that

/** Glug, `full` 0..1: up the ladder as the cheeks fill, so that one can hear when it is time; `left` 1..0: the can sounds hollow. */
export function playGlug(synth, side, left = 1, full = 0) {
    const now = at(synth, 0);
    if (now === null) return;
    const from = LADDER[Math.min(LADDER.length - 1, Math.floor(full * LADDER.length))] * (left < 0.5 ? 1.498 : 1);
    synth.playTone(from, now, 0.045, 0.15, 0, 'whistle', null, 0, panned(side));
    synth.playTone(from * 1.498, now + 0.04, 0.035, 0.11, 0, 'whistle', null, 0, panned(side));
    synth.playNoise(now, 0.07, 0.08, null, 900 + (1 - left) * 700, 'bandpass', 4, panOf(side));
    if (full > 0.7) synth.playTone(1500 + full * 900, now + 0.05, 0.03, 0.07, 0, 'lead', null, 0, panned(side));
}

/** Gold: now. */
export function playNow(synth, side) {
    const now = at(synth, 0);
    if (now === null) return;
    [1568, 2093].forEach((freq, i) => synth.playTone(freq, now + i * 0.03, 0.11, 0.13, 0, 'marimba', null, 0, panned(side)));
}

/** Through the nose, and quickly: the can is on its way up again. */
export function playBreath(synth, side) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 3; i++) synth.playNoise(now + i * 0.03, 0.045, 0.1 + i * 0.03, null, 1500 + i * 700, 'bandpass', 1.4, panOf(side));
}

/** Everything that has been held in for so long. `strokes`: the better it goes, the prouder. */
export function playAah(synth, side, strokes = 0) {
    const pitch = [262, 233][side] * (1 + strokes * 0.05);
    shout(synth, 0, { pitch, to: pitch * 0.74, length: 0.32, volume: 0.17, vowel: 'a', pan: panOf(side) });
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.34, 0.12, null, 1900, 'bandpass', 0.7, panOf(side));
}

/** The one who has been swimming in it is off. */
export function playBuzz(synth, side) {
    const now = at(synth, 0.12);
    if (now === null) return;
    for (let i = 0; i < 20; i++) synth.playTone(233 + Math.sin(i * 0.8) * 34 + (i % 2) * 12, now + i * 0.05, 0.05, 0.12 - i * 0.004, 0, 'lead', null, 0, { echo: 0, pan: panOf(side) * (1 - i / 20) });
}

/** It goes down: in one ('quick', and `strokes`: chalk for it, higher every time), or bit by bit. */
export function playSwallow(synth, side, quick, strokes = 0) {
    const now = at(synth, 0);
    if (now === null) return;
    if (quick) {
        [620, 470, 880].forEach((freq, i) => synth.playTone(freq, now + i * 0.045, 0.05, 0.19, 0, 'whistle', null, 0, panned(side)));
        synth.playNoise(now, 0.1, 0.16, null, 640, 'bandpass', 3, panOf(side));
        if (!strokes) return;
        synth.playNoise(now + 0.12, 0.05, 0.14, null, 4200, 'bandpass', 3, panOf(side)); // chalk
        synth.playTone([784, 880, 1047, 1175, 1568][strokes - 1], now + 0.13, 0.09, 0.12, 0, 'marimba', null, 0, panned(side));
        return;
    }
    for (let i = 0; i < 3; i++) synth.playTone(520 + i * 40, now + i * 0.13, 0.04, 0.1, 0, 'whistle', null, 0, panned(side));
}

/** The wrong way. */
export function playCough(synth, side) {
    for (const [after, pitch] of [[0, 300], [0.24, 330], [0.5, 280], [0.86, 250]]) shout(synth, after, { pitch, to: pitch * 0.7, length: 0.12, volume: 0.17, vowel: 'o', pan: panOf(side) });
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.3, 0.26, null, 3000, 'bandpass', 0.8, panOf(side));
}

/** Nothing comes any more: a can that sounds like a small church. */
export function playEmpty(synth, side) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playTone(1175, now, 0.16, 0.13, 0, 'marimba', null, 0, panned(side));
    synth.playTone(1760, now + 0.07, 0.2, 0.1, 0, 'marimba', null, 0, panned(side));
}

/** KLONK. It is not clear which of the two was hollow. */
export function playKlonk(synth, side) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.05, 0.5, null, 1500, 'bandpass', 1, panOf(side));
    synth.playTone(520, now, 0.12, 0.3, 0, 'marimba', null, 0, panned(side));
    synth.playTone(784, now + 0.01, 0.09, 0.17, 0, 'marimba', null, 0, panned(side));
    for (let i = 0; i < 5; i++) synth.playNoise(now + 0.05 + i * 0.03, 0.025, 0.2 - i * 0.02, null, 3600 + (i % 2) * 1300, 'bandpass', 2, panOf(side)); // it crumples
}

/** ...and where it ends up. */
export function playClatter(synth, side) {
    const now = at(synth, 0);
    if (now === null) return;
    [0, 0.1, 0.17, 0.21].forEach((after, i) => {
        synth.playTone(1480 - i * 90, now + after, 0.05, 0.12 - i * 0.02, 0, 'marimba', null, 0, panned(side));
        synth.playNoise(now + after, 0.02, 0.16 - i * 0.03, null, 4200, 'bandpass', 2, panOf(side));
    });
}

// --- Who is coming -----------------------------------------------------------------------------------------

/** One step of whoever walks along the canvas; `way` 0..1 (from the right to the middle), `n` counts them. */
export function playStep(synth, who, way, n) {
    const now = at(synth, 0);
    if (now === null) return;
    const pan = 0.8 - way * 0.8;
    const near = 0.6 + way * 0.4;
    const tone = (freq, after, length, volume, inst) => synth.playTone(freq, now + after, length, volume * near, 0, inst, null, 0, { echo: 0, pan });
    const noise = (after, length, volume, freq, q = 1) => synth.playNoise(now + after, length, volume * near, null, freq, 'bandpass', q, pan);
    if (who === 'host') { // gravel, and more keys than doors
        noise(0, 0.09, 0.5, 560);
        noise(0.03, 0.09, 0.34, 1900);
        [2637, 3136, 2349].forEach((freq, i) => tone(freq + (n % 2) * 180, 0.05 + i * 0.035, 0.05, 0.15, 'marimba'));
    } else if (who === 'waitress') { // twelve mugs in two hands
        noise(0, 0.04, 0.2, 2600);
        [1568, 2093].forEach((freq, i) => tone(freq + (n % 3) * 120, i * 0.05, 0.09, 0.17, 'vibes'));
    } else if (who === 'grandpa') { // two feet and a stick
        noise(0, 0.12, 0.14, 800);
        if (n % 2) { tone(988, 0.02, 0.06, 0.18, 'marimba'); noise(0.02, 0.02, 0.24, 1800, 2); }
    } else [660, 990].forEach((freq, i) => tone(freq, i * 0.05, 0.06, 0.12, 'whistle')); // boing
}

/** Canvas: open, or shut again. */
export function playCanvas(synth, opens) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 5; i++) synth.playNoise(now + i * 0.04, 0.06, 0.3 - i * 0.03, null, (opens ? 700 : 1500) + (opens ? 1 : -1) * i * 220, 'bandpass', 1.2);
}

/** "Ha!", and everybody has turned to stone. */
export function playHa(synth) {
    shout(synth, 0, { pitch: 220, to: 262, length: 0.2, volume: 0.26, vowel: 'a' });
}

/** What he has to say about it; not a word can be understood, and everybody knows what he means. */
export function playScolding(synth, sides) {
    const pan = sides[0] === sides[1] ? 0 : sides[0] ? -0.3 : 0.3;
    [['a', 262, 0.16], ['o', 233, 0.1], ['e', 247, 0.1], ['a', 294, 0.2], ['u', 220, 0.12], ['a', 262, 0.12], ['e', 233, 0.24]].reduce((after, [vowel, pitch, length]) => {
        shout(synth, after, { pitch, to: pitch * 0.86, length, volume: 0.24, vowel, pan });
        return after + length + 0.07;
    }, 0.04);
}

/** Somebody has never seen a can and whistles. Always the same three bars, and always too high. */
export function playWhistling(synth, side) {
    const now = at(synth, 0.05);
    if (now === null) return;
    [1047, 1397, 1760, 1397].forEach((freq, i) => synth.playTone(freq, now + i * 0.13, i === 3 ? 0.2 : 0.11, 0.085, 0, 'flute', null, 0, { echo: 0.1, pan: panOf(side) }));
}

/** Of three gone out, he is the only one who has wanted something: a sigh of relief, from everybody. */
export function playPhew(synth) {
    shout(synth, 0.05, { pitch: 247, to: 165, length: 0.4, volume: 0.08, vowel: 'u' });
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.4, 0.09, null, 1700, 'bandpass', 0.8);
}

// --- The country at night ------------------------------------------------------------------------------------

/** A cricket under the trailer; he has been told that there is music tonight. */
export function playCricket(synth, mood = 0.5) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) synth.playTone(4200 + mood * 300, now + i * 0.16 + k * 0.026, 0.025, 0.1, 0, 'flute', null, 0, { echo: 0, pan: mood * 1.6 - 0.8 });
}

/** Three cans of it, and what the silo thinks of that: `echo` 0 is the real one, 1 and 2 come back. */
export function playBurp(synth, echo = 0) {
    const volume = [0.34, 0.12, 0.05][echo];
    const length = [0.8, 0.6, 0.4][echo];
    shout(synth, 0, { pitch: 110 + echo * 14, to: 82 + echo * 14, length, volume, vowel: echo ? 'o' : 'a', pan: echo ? -0.7 : 0 });
    const now = at(synth, 0);
    if (now === null) return;
    const steps = Math.round(length * 24);
    for (let i = 0; i < steps; i++) synth.playTone(430 - i * 7 + (i % 3) * 46, now + i * (length / steps), 0.03, volume * 0.5, 0, 'lead', null, 0, { echo: 0, pan: echo ? -0.7 : 0 });
}

/** The battery. It has done what it could. */
export function playBattery(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 14; i++) synth.playTone(880 * 0.92 ** i, now + i * 0.05, 0.045, 0.12 - i * 0.005, 0, 'lead', null, 0, dry);
    synth.playNoise(now + 0.74, 0.03, 0.2, null, 2200, 'bandpass', 2);
}
