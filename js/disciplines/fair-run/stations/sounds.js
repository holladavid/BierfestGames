import { shout } from '../../../shared/tent/tentSounds.js';
import { at } from '../../../shared/trickSounds.js';

// What one hears at the stations: elbows, tin, fat on embers, and a bell that everybody has been waiting for.

const dry = { echo: 0 };
const noise = (synth, when, length, volume, freq, q = 1, kind = 'bandpass') => synth.playNoise(when, length, volume, null, freq, kind, q);

/** A gingerbread heart: four steps up, and sugar all over them. */
export function playHeart(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    [1047, 1319, 1568, 2093].forEach((freq, i) => {
        synth.playTone(freq, now + i * 0.075, i === 3 ? 0.55 : 0.16, 0.17, 0, 'vibes', null, 0, { echo: 0.2 });
        synth.playTone(freq / 2, now + i * 0.075, 0.12, 0.1, 0, 'marimba', null, 0, dry);
    });
    for (let i = 0; i < 5; i++) synth.playTone(2637 + (i % 3) * 523, now + 0.34 + i * 0.06, 0.05, 0.045, 0, 'flute', null, 0, { echo: 0.2 });
}

// --- The wheat beer stand -----------------------------------------------------------------------------------------

/** "Hm?": the neck of somebody who has noticed something. */
export function playTurn(synth) {
    shout(synth, 0, { pitch: 196, to: 294, length: 0.14, volume: 0.15, vowel: 'u' });
}

/** Past somebody who has a big belly: cloth on cloth, and "'scuse me". */
export function playShuffle(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 5; i++) noise(synth, now + i * 0.05, 0.05, 0.34 - (i % 2) * 0.1, 1300 + i * 260, 1.2);
    shout(synth, 0.06, { pitch: 330, to: 294, length: 0.12, volume: 0.1, vowel: 'e' });
}

/** An elbow, and what comes with it. */
export function playElbow(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    noise(synth, now, 0.08, 0.5, 700);
    synth.playTone(196, now, 0.09, 0.26, 0, 'marimba', null, 0, dry);
    shout(synth, 0.06, { pitch: 233, to: 262, length: 0.22, volume: 0.24, vowel: 'e' });
    shout(synth, 0.3, { pitch: 262, to: 165, length: 0.3, volume: 0.2, vowel: 'o' });
}

/** A full glass on wood, and it rings a little. */
export function playServed(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    noise(synth, now, 0.05, 0.38, 900);
    [[1568, 0.02], [2349, 0.05], [3136, 0.08]].forEach(([freq, after]) => synth.playTone(freq, now + after, 0.3, 0.13, 0, 'vibes', null, 0, { echo: 0.1 }));
}

/** One gulp of half a litre; `left` 1..0: the emptier the glass, the higher. */
export function playGulp(synth, left = 1) {
    const now = at(synth, 0);
    if (now === null) return;
    const from = 300 + (1 - left) * 260;
    for (let i = 0; i < 4; i++) synth.playTone(from * (1 + i * 0.16), now + i * 0.022, 0.028, 0.18, 0, 'whistle', null, 0, dry);
    noise(synth, now + 0.02, 0.07, 0.24, 820 + (1 - left) * 500, 3);
}

/** Aah... aah... TSCHI, with foam. */
export function playSneeze(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    shout(synth, 0, { pitch: 262, to: 392, length: 0.16, volume: 0.14, vowel: 'a' });
    noise(synth, now + 0.2, 0.3, 0.36, 4200, 0.7);
    noise(synth, now + 0.2, 0.12, 0.3, 1700);
    shout(synth, 0.21, { pitch: 440, to: 196, length: 0.24, volume: 0.22, vowel: 'i' });
}

// --- Candy floss, on the children's day ----------------------------------------------------------------------------

/** A tuft on the stick, `size` 1 to 6: the bigger the cloud, the higher; a golden one sparkles. */
export function playTuft(synth, size = 1, golden = false) {
    const now = at(synth, 0);
    if (now === null) return;
    const freq = [523, 587, 659, 784, 880, 1047][Math.min(5, size - 1)];
    noise(synth, now, 0.07, 0.2, 3000, 1);
    synth.playTone(freq, now, 0.16, 0.2, 0, 'marimba', null, 0, { echo: 0.15 });
    if (golden) for (let i = 1; i < 4; i++) synth.playTone(freq * [1, 1.5, 2, 3][i], now + i * 0.045, 0.14, 0.13, 0, 'vibes', null, 0, { echo: 0.2 });
}

/** The stick goes round in the drum, and there was nothing. */
export function playAir(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    noise(synth, now, 0.16, 0.26, 900, 0.8);
    synth.playTone(330, now + 0.04, 0.16, 0.2, 196, 'horn', null, 0, dry);
}

/** It is done, and it is enormous. */
export function playCloud(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    [523, 659, 784, 1047, 1319].forEach((freq, i) => synth.playTone(freq, now + i * 0.05, 0.22, 0.15, 0, 'vibes', null, 0, { echo: 0.2 }));
}

/** A bucket of water for somebody who lies in the grass: so many seconds of it, and somebody gurgles. */
export function playBucket(synth, seconds = 1.8) {
    const now = at(synth, 0);
    if (now === null) return;
    noise(synth, now, 0.18, 0.4, 700, 0.6);
    for (let t = 0.1; t < seconds; t += 0.09) noise(synth, now + t, 0.13, 0.3 * (1 - (t / seconds) * 0.7), 1500 - (t / seconds) * 700 + (Math.round(t * 100) % 4) * 190, 0.9);
    for (let i = 0; i < 5; i++) synth.playTone(190 + (i % 3) * 45, now + 0.35 + i * 0.27, 0.09, 0.16, 330 + (i % 2) * 70, 'horn', null, 0, dry);
}

/** A bite into next to nothing: it crackles, and is gone. */
export function playNibble(synth, n = 0) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 3; i++) noise(synth, now + i * 0.018, 0.02, 0.34, 2600 + ((n + i) % 3) * 700, 2);
    synth.playTone(440 + (n % 4) * 55, now, 0.05, 0.16, 0, 'woodblock', null, 0, dry);
}

/** Everything down, and the glass as well. */
export function playAah(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    shout(synth, 0.04, { pitch: 247, to: 175, length: 0.4, volume: 0.2, vowel: 'a' });
    noise(synth, now + 0.3, 0.05, 0.4, 1000);
    synth.playTone(2093, now + 0.3, 0.2, 0.14, 0, 'vibes', null, 0, dry);
}

// --- The tin can alley ----------------------------------------------------------------------------------------------

export function playThrow(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 6; i++) noise(synth, now + i * 0.035, 0.05, 0.16 + Math.sin((i / 5) * Math.PI) * 0.16, 900 + i * 420, 2);
}

/** So many cans at once: each has its own opinion. */
export function playCans(synth, n = 3) {
    const now = at(synth, 0);
    if (now === null) return;
    noise(synth, now, 0.05, 0.5, 2600);
    for (let i = 0; i < n * 3; i++) {
        const after = 0.02 + i * 0.045 + (i % 3) * 0.012;
        const volume = 0.2 * (1 - i / (n * 3 + 3));
        synth.playTone(880 + ((i * 7) % 5) * 190, now + after, 0.07, volume, 0, 'marimba', null, 0, dry);
        noise(synth, now + after, 0.03, volume * 1.5, 3300 + ((i * 5) % 4) * 600, 2.2);
    }
}

/** Only canvas, and it has been expecting that. */
export function playCanvasThud(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    noise(synth, now, 0.1, 0.46, 560);
    synth.playTone(147, now, 0.12, 0.24, 0, 'marimba', null, 0, dry);
    for (let i = 0; i < 4; i++) noise(synth, now + 0.1 + i * 0.05, 0.05, 0.14 - i * 0.03, 1500);
}

// --- The sausage stand --------------------------------------------------------------------------------------------------

/** Off the grate and into the roll. */
export function playSizzle(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 9; i++) noise(synth, now + i * 0.05, 0.06, 0.21 - i * 0.016, 5200 - (i % 3) * 700, 1, i % 2 ? 'highpass' : 'bandpass');
    synth.playTone(740, now, 0.06, 0.18, 0, 'marimba', null, 0, dry);
}

/** Pfff. */
export function playBlow(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    noise(synth, now, 0.14, 0.36, 1900, 0.8);
    noise(synth, now + 0.04, 0.12, 0.2, 3600, 1);
}

/** The skin cracks, as it should. */
export function playSnap(synth, n = 0, row = 0) {
    const now = at(synth, 0);
    if (now === null) return;
    noise(synth, now, 0.03, 0.5, 2700, 1.6);
    synth.playTone(494 + (n % 3) * 62 + Math.min(row, 8) * 55, now, 0.05, 0.22, 0, 'marimba', null, 0, dry);
    [0.09, 0.17].forEach((after) => noise(synth, now + after, 0.05, 0.22, 900, 2));
}

/** HOT! HOT! HOT! */
export function playHot(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    noise(synth, now, 0.4, 0.2, 5600, 1, 'highpass');
    [0.05, 0.3, 0.55].forEach((after, i) => shout(synth, after, { pitch: 392 + i * 40, to: 494 + i * 40, length: 0.17, volume: 0.2, vowel: 'a' }));
    for (let i = 0; i < 6; i++) noise(synth, now + 0.75 + i * 0.05, 0.04, 0.16, 2200, 1.4);
}

/** Too much at once. */
export function playChoke(synth) {
    [0, 0.16, 0.34].forEach((after, i) => shout(synth, after, { pitch: 247 - i * 20, to: 185, length: 0.1, volume: 0.19, vowel: 'o' }));
    const now = at(synth, 0);
    if (now === null) return;
    [0, 0.16, 0.34].forEach((after) => noise(synth, now + after, 0.08, 0.34, 1200));
}

/** A short one, from the depth of half a metre; `long`: a longer one. */
export function playBelch(synth, long = false) {
    const length = long ? 0.6 : 0.3;
    shout(synth, 0, { pitch: 123, to: 87, length, volume: 0.26, vowel: 'a' });
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < length * 24; i++) synth.playTone(420 - i * 8 + (i % 3) * 44, now + i / 24, 0.03, 0.14, 0, 'lead', null, 0, dry);
}

// --- The high striker ------------------------------------------------------------------------------------------------------

/** The mallet goes up, and so does everything else. */
export function playRaise(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 9; i++) synth.playTone(220 * 1.07 ** i, now + i * 0.065, 0.05, 0.13, 0, 'lead', null, 0, dry);
    shout(synth, 0, { pitch: 147, to: 233, length: 0.45, volume: 0.13, vowel: 'u' });
}

/** Wood on rubber, and then the weight whistles as far up as it gets: `high` 0..1. */
export function playStrike(synth, high = 1) {
    const now = at(synth, 0);
    if (now === null) return;
    noise(synth, now, 0.09, 0.6, 620);
    synth.playTone(131, now, 0.16, 0.34, 0, 'marimba', null, 0, dry);
    const steps = Math.max(3, Math.round(12 * high));
    for (let i = 0; i < steps; i++) synth.playTone(523 * 2 ** ((i / 12) * 1.5), now + 0.04 + i * 0.032, 0.034, 0.17, 0, 'whistle', null, 0, dry);
    if (high < 0.99) for (let i = 0; i < 6; i++) synth.playTone(523 * 2 ** ((steps / 12) * 1.5) * 0.9 ** i, now + 0.46 + i * 0.05, 0.045, 0.12, 0, 'whistle', null, 0, dry);
}

/** The bell. All of them have heard it, in the Lower Village as well. */
export function playBell(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (const after of [0, 0.13, 0.26]) [[1047, 0.9, 0.16], [2637, 0.6, 0.12], [4186, 0.3, 0.06]].forEach(([freq, length, volume]) => synth.playTone(freq, now + after, length, volume * (1 - after), 0, 'vibes', null, 0, { echo: 0.25 }));
    noise(synth, now, 0.03, 0.4, 5200, 1.4);
}

// --- The pit stop ---------------------------------------------------------------------------------------------------------

/** Knees together. */
export function playSquirm(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 6; i++) synth.playTone(880 + (i % 2) * 260 + i * 30, now + i * 0.06, 0.05, 0.15, 0, 'whistle', null, 0, dry);
    shout(synth, 0.1, { pitch: 330, to: 440, length: 0.24, volume: 0.13, vowel: 'u' });
}

/** Off over the meadow, as fast as that goes. */
export function playOff(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 12; i++) {
        synth.playTone(392 * 1.05 ** i, now + i * 0.045, 0.04, 0.17, 0, 'lead', null, 0, dry);
        if (i % 2) noise(synth, now + i * 0.045, 0.03, 0.3, 1300 + (i % 4) * 200, 1.4);
    }
}

/** A door that has heard this before. */
export function playRattle(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 7; i++) {
        noise(synth, now + i * 0.055, 0.04, 0.46 - (i % 2) * 0.14, 820 + (i % 2) * 500, 1.6);
        synth.playTone(165 + (i % 2) * 30, now + i * 0.055, 0.04, 0.2, 0, 'marimba', null, 0, dry);
    }
}

/** "Occupied!", from inside, and it echoes a little in there. */
export function playOccupied(synth) {
    [[0, 175, 'o', 0.13], [0.15, 220, 'u', 0.12], [0.29, 165, 'a', 0.34]].forEach(([after, pitch, vowel, length]) => shout(synth, after, { pitch, to: pitch * 0.86, length, volume: 0.24, vowel }));
    const now = at(synth, 0);
    if (now === null) return;
    noise(synth, now + 0.66, 0.05, 0.3, 700);
}

/** One looks round, and there it stands. */
export function playIdea(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    [[784, 0], [1047, 0.07], [1568, 0.14]].forEach(([freq, after]) => synth.playTone(freq, now + after, 0.22, 0.17, 0, 'vibes', null, 0, { echo: 0.15 }));
}

/** What it sounds like depends on what it falls on; `n` counts, so that no two are the same. */
export function playTrickle(synth, place, n) {
    const now = at(synth, 0);
    if (now === null) return;
    const chance = (n * 7) % 5;
    if (place === 'tuba') { // it gurgles, and it is in tune
        synth.playTone([117, 147, 175, 233, 175][chance] * 2, now, 0.09, 0.2, 0, 'horn', null, 0, { echo: 0.2 });
        synth.playTone(700 + chance * 140, now + 0.02, 0.03, 0.13, 0, 'whistle', null, 0, dry);
    } else if (place === 'bulldog' || place === 'drum') noise(synth, now, 0.09, 0.12, 4300 + chance * 500, 0.8, 'highpass');
    else synth.playTone(1050 + chance * 170, now, 0.025, 0.12, 0, 'whistle', null, 0, dry);
    noise(synth, now, 0.06, 0.17, 1900 + chance * 260, 1.6);
}

/** Somebody hums, and has just now stopped humming. */
export function playComes(synth, place) {
    const low = place === 'bulldog' ? 330 : 165;
    shout(synth, 0, { pitch: low, to: low * 1.25, length: 0.12, volume: 0.17, vowel: 'o' });
    shout(synth, 0.15, { pitch: low * 1.2, to: low * 1.6, length: 0.15, volume: 0.18, vowel: 'a' });
    const now = at(synth, 0);
    if (now === null) return;
    [0, 0.13].forEach((after) => noise(synth, now + after, 0.05, 0.4, 900));
}

/** It is theirs, and they say so. */
export function playScold(synth, place) {
    const low = place === 'bulldog' ? 392 : 196;
    [[0, 1.3, 'e'], [0.2, 1.1, 'a'], [0.38, 1.45, 'e'], [0.58, 0.9, 'u']].forEach(([after, k, vowel]) => shout(synth, after, { pitch: low * k, to: low * k * 0.8, length: 0.16, volume: 0.24, vowel }));
    if (place !== 'tuba') return;
    const now = at(synth, 0.8);
    if (now !== null) synth.playTone(117, now, 0.4, 0.3, 0, 'horn', null, 0, { echo: 0.2 }); // somebody has sat down on it
}

/** Aaaah. And then whatever it was says thank you. */
export function playRelief(synth, place) {
    shout(synth, 0, { pitch: 294, to: 196, length: 0.5, volume: 0.2, vowel: 'a' });
    const now = at(synth, 0.25);
    if (now === null) return;
    if (place === 'geraniums') for (let i = 0; i < 6; i++) synth.playTone(1047 * [1, 1.25, 1.5, 2, 2.5, 3][i], now + i * 0.05, 0.12, 0.12, 0, 'vibes', null, 0, { echo: 0.15 });
    else if (place === 'tuba') [175, 233, 294, 349].forEach((freq, i) => synth.playTone(freq, now + i * 0.09, 0.16, 0.24, 0, 'horn', null, 0, { echo: 0.2 }));
    else if (place === 'bulldog') [0, 0.16, 0.32].forEach((after) => { noise(synth, now + after, 0.07, 0.5, 520); synth.playTone(110, now + after, 0.08, 0.26, 0, 'lead', null, 0, dry); });
    else noise(synth, now, 0.5, 0.3, 3000, 0.7);
}

// --- The chairoplane ------------------------------------------------------------------------------------------------------------

/** The church bell, from far away; `great`: both of them. */
export function playBim(synth, great = true) {
    const now = at(synth, 0);
    if (now === null) return;
    for (const [after, freq] of great ? [[0, 784], [0.15, 988]] : [[0, 784]]) [[1, 0.6, 0.17], [2.4, 0.34, 0.1], [4.1, 0.16, 0.05]].forEach(([k, length, volume]) => synth.playTone(freq * k, now + after, length, volume, 0, 'vibes', null, 0, { echo: 0.2 }));
}

/** Something is on its way up, and it takes the stairs. */
export function playRising(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 8; i++) {
        synth.playTone(196 * 1.11 ** i, now + i * 0.09, 0.07, 0.18, 0, 'whistle', null, 0, dry);
        noise(synth, now + i * 0.09 + 0.03, 0.05, 0.2, 620 + i * 90, 3);
    }
}

/** Down again. */
export function playSwallowed(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    noise(synth, now, 0.05, 0.36, 1300, 2);
    for (let i = 0; i < 7; i++) synth.playTone(620 * 0.86 ** i, now + 0.03 + i * 0.03, 0.035, 0.2, 0, 'whistle', null, 0, dry);
}

/** It has been between the teeth already. */
export function playHick(synth) {
    shout(synth, 0, { pitch: 330, to: 523, length: 0.09, volume: 0.22, vowel: 'i' });
    const now = at(synth, 0.1);
    if (now === null) return;
    noise(synth, now, 0.12, 0.3, 900, 2);
    synth.playTone(233, now, 0.1, 0.18, 0, 'lead', null, 0, dry);
}

/** Out with it, and a dozen umbrellas. */
export function playSpat(synth) {
    shout(synth, 0, { pitch: 196, to: 104, length: 0.55, volume: 0.24, vowel: 'o' });
    shout(synth, 0.6, { pitch: 175, to: 110, length: 0.3, volume: 0.18, vowel: 'u' });
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 9; i++) noise(synth, now + 0.05 + i * 0.06, 0.07, 0.26 - i * 0.015, 1500 - (i % 3) * 300, 1);
    for (let i = 0; i < 6; i++) noise(synth, now + 0.12 + i * 0.07, 0.05, 0.4, 480 + (i % 3) * 160, 1.4); // fwop
}

/** The man at the lever has had an idea. */
export function playReverse(synth) {
    [[0, 262, 'u'], [0.16, 262, 'e'], [0.3, 330, 'a'], [0.55, 392, 'u']].forEach(([after, pitch, vowel]) => shout(synth, after, { pitch, to: pitch * 0.9, length: after > 0.5 ? 0.34 : 0.13, volume: 0.22, vowel }));
    const now = at(synth, 0.1);
    if (now === null) return;
    for (let i = 0; i < 16; i++) synth.playTone(1760 * 0.95 ** i, now + i * 0.045, 0.045, 0.1, 0, 'lead', null, 0, dry); // that is the brake
}
