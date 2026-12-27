import { shout } from '../../shared/tent/tentSounds.js';
import { at } from '../../shared/trickSounds.js';

// Everything at the table of the regulars that can be heard: tin on wood, tin on tin, tin on people.

const dry = { echo: 0 };

/** The next one steps up. */
export function playStep(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    [0, 0.16].forEach((after, i) => synth.playNoise(now + after, 0.045, 0.5, null, i ? 940 : 780, 'bandpass', 1.4));
}

/** Something is put on the table before a new round; the last one is what makes the most noise. */
export function playPutDown(synth, id) {
    const now = at(synth, 0.22);
    if (now === null) return;
    if (id === 'puddle') { // a mug falls over
        [0, 0.09, 0.2].forEach((after) => synth.playTone(1568 - after * 900, now + after, 0.1, 0.2, 0, 'marimba', null, 0, dry));
        synth.playNoise(now + 0.1, 0.4, 0.26, null, 1500, 'bandpass', 0.8);
    } else if (id === 'arm') { // a radish, and then a whole man
        synth.playNoise(now, 0.05, 0.36, null, 900, 'bandpass', 1.4);
        synth.playNoise(now + 0.2, 0.14, 0.5, null, 480, 'bandpass', 1);
        shout(synth, 0.5, { pitch: 117, to: 98, length: 0.4, volume: 0.2, vowel: 'o' });
        for (let i = 0; i < 6; i++) synth.playNoise(now + 0.5 + i * 0.06, 0.05, 0.2, null, 620, 'bandpass', 3);
    } else if (id === 'teeth') {
        [0, 0.13, 0.24, 0.33].forEach((after) => playClack(synth, after + 0.2));
    } else playCackle(synth, 0.15);
}

/** A finger on wood: that is the direction. */
export function playTouch(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.025, 0.36, null, 1300, 'bandpass', 2);
    synth.playTone(587, now, 0.05, 0.14, 0, 'marimba', null, 0, dry);
}

/** The finger is bent, further and further: `bent` 0 to 1. */
export function playBend(synth, bent) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playTone(392 * 2 ** (bent * 1.1), now, 0.045, 0.1 + bent * 0.07, 0, 'pluck', null, 0, dry);
    if (bent > 0.7) synth.playTone(1250 + bent * 300, now + 0.02, 0.02, 0.07, 0, 'lead', null, 0, dry); // a joint
}

/** "Tschk!", and the cap sings. */
export function playFlick(synth, metres) {
    const now = at(synth, 0);
    if (now === null) return;
    const hard = Math.min(1, metres / 1.6);
    synth.playNoise(now, 0.03, 0.34 + hard * 0.2, null, 3000, 'bandpass', 1.1);
    [2960, 4220].forEach((freq, i) => synth.playTone(freq, now + i * 0.004, 0.09 + hard * 0.08, 0.13 + hard * 0.06, 0, 'marimba', null, 0, dry));
}

/** The nail slips off. */
export function playSlip(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 7; i++) synth.playTone(1318 - i * 128, now + i * 0.028, 0.03, 0.17, 0, 'whistle', null, 0, dry);
    shout(synth, 0.12, { pitch: 330, to: 262, length: 0.22, volume: 0.18, vowel: 'a' });
}

/** Tin on wood, as long as it slides; the faster, the higher. */
export function playScrape(synth, speed) {
    const now = at(synth, 0);
    if (now === null) return;
    const fast = Math.min(1, speed / 1.6);
    synth.playNoise(now, 0.075, 0.1 + fast * 0.12, null, 1300 + fast * 1700, 'bandpass', 1.6);
    if (Math.floor(speed * 31) % 2) synth.playTone(2100 + fast * 1500, now, 0.02, 0.04 + fast * 0.04, 0, 'marimba', null, 0, dry);
}

/** Cheeks: `left` is the breath that is left. */
export function playPuff(synth, left) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.13, 0.3, null, 1250 + left * 700, 'bandpass', 1.3);
    shout(synth, 0, { pitch: 196 + left * 60, to: 165, length: 0.1, volume: 0.07, vowel: 'u' });
}

/** Two caps. */
export function playClick(synth, hard) {
    const now = at(synth, 0);
    if (now === null) return;
    const v = 0.1 + Math.min(1, hard) * 0.16;
    synth.playTone(3300, now, 0.05, v, 0, 'marimba', null, 0, dry);
    synth.playTone(4500, now + 0.012, 0.04, v * 0.7, 0, 'marimba', null, 0, dry);
    synth.playNoise(now, 0.015, v * 1.6, null, 5000, 'bandpass', 1.4);
}

/** Against a radish. */
export function playThud(synth, hard) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.05, 0.3 + Math.min(1, hard) * 0.16, null, 820, 'bandpass', 1.4);
    synth.playTone(440, now, 0.05, 0.16, 0, 'marimba', null, 0, dry);
}

/** Somebody's teeth. */
export function playClack(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    [0, 0.035].forEach((after, i) => {
        synth.playTone(i ? 1480 : 1175, now + after, 0.03, 0.17, 0, 'marimba', null, 0, dry);
        synth.playNoise(now + after, 0.014, 0.24, null, 2600, 'bandpass', 2);
    });
}

/** ...have caught something, and chew. */
export function playBite(synth) {
    playClack(synth);
    const now = at(synth, 0.1);
    if (now === null) return;
    for (let i = 0; i < 4; i++) {
        synth.playNoise(now + i * 0.11, 0.05, 0.28, null, 3400, 'bandpass', 2);
        synth.playTone(2637 - i * 160, now + i * 0.11, 0.04, 0.12, 0, 'marimba', null, 0, dry);
    }
}

export function playSpit(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.05, 0.4, null, 2400, 'bandpass', 1.2);
    synth.playTone(784, now, 0.05, 0.22, 0, 'whistle', null, 0, dry);
    synth.playTone(392, now + 0.05, 0.07, 0.2, 0, 'whistle', null, 0, dry);
}

/** Grandpa would like to be left alone. */
export function playSnort(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 7; i++) synth.playNoise(now + i * 0.045, 0.045, 0.3, null, 560 + (i % 2) * 180, 'bandpass', 3);
    shout(synth, 0.34, { pitch: 147, to: 110, length: 0.34, volume: 0.22, vowel: 'o' });
}

/** The hen had the right of way. */
export function playCackle(synth, delay = 0) {
    [0, 0.12, 0.22, 0.31].forEach((after, i) => shout(synth, delay + after, { pitch: 494 + i * 60, to: i === 3 ? 880 : 440, length: i === 3 ? 0.26 : 0.07, volume: 0.17, vowel: i === 3 ? 'a' : 'o' }));
}

/** What it is worth, chalked up: 1 is a knock, 3, 5 and 8 climb. */
export function playPoints(synth, points) {
    const now = at(synth, 0.05);
    if (now === null) return;
    const tune = { 3: [1047, 1319], 5: [1047, 1319, 1568], 8: [1047, 1319, 1568, 2093] }[points];
    if (!tune) {
        synth.playNoise(now, 0.04, 0.36, null, 1000, 'bandpass', 1.5);
        synth.playTone(523, now, 0.06, 0.14, 0, 'marimba', null, 0, dry);
        return;
    }
    synth.playNoise(now, 0.05, 0.26, null, 640, 'bandpass', 1.2); // cardboard
    tune.forEach((freq, i) => synth.playTone(freq, now + 0.04 + i * 0.07, i === tune.length - 1 ? 0.28 : 0.08, 0.19, 0, 'marimba'));
}

/** Into the Mass: glass, a splash, and the bell of a very small church. */
export function playPling(synth) {
    const now = at(synth, 0.18);
    if (now === null) return;
    [2637, 3520, 3951].forEach((freq, i) => synth.playTone(freq, now + i * 0.05, 0.5 - i * 0.1, 0.2, 0, 'marimba'));
    synth.playNoise(now + 0.05, 0.22, 0.26, null, 1700, 'bandpass', 0.9);
    [523, 659, 784, 1047, 1319].forEach((freq, i) => synth.playTone(freq, now + 0.22 + i * 0.06, 0.16, 0.16, 0, 'trumpet'));
}

/** Over the edge, on somebody's head and on the floor, where it goes on for a while. */
export function playDrop(synth) {
    const now = at(synth, 0.3);
    if (now === null) return;
    synth.playNoise(now, 0.05, 0.34, null, 1100, 'bandpass', 1.4);
    shout(synth, 0.34, { pitch: 294, to: 440, length: 0.24, volume: 0.24, vowel: 'a' });
    [0.12, 0.24, 0.33, 0.4, 0.45, 0.49, 0.52].forEach((after, i) => synth.playTone(3100 + (i % 2) * 500, now + after, 0.035, 0.15 - i * 0.012, 0, 'marimba', null, 0, dry));
}
