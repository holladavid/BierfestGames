import { shout } from '../../shared/tent/tentSounds.js';
import { at } from '../../shared/trickSounds.js';
export { playMoo } from '../../ui/opening/sounds.js';
export { playBark } from '../../shared/Waldi.js';
export { playCackle } from '../bottle-caps/sounds.js';
export { playHorn } from '../can-stab/sounds.js';
export { playHeartbeat } from '../../shared/bodySounds.js';

// What one hears of somebody who runs across a fair at night: gravel, breath, and what gets in the way.

const dry = { echo: 0 };
const tones = (synth, now, notes, voice, volume, options = dry) => notes.forEach(([after, freq, length]) => synth.playTone(freq, now + after, length, volume, 0, voice, null, 0, options));

/** One foot on gravel; `n` counts them, `fast`: it is a run. */
export function playFoot(synth, n, fast) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.035, fast ? 0.38 : 0.33, null, n % 2 ? 1500 : 1250, 'bandpass', 1.4);
    if (fast) synth.playNoise(now + 0.025, 0.03, 0.14, null, 3400, 'bandpass', 1.6);
}

/** The band has only been waiting for that: the tuba is the starting pistol. */
export function playStart(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (const [freq, volume] of [[147, 0.26], [294, 0.18], [440, 0.12], [588, 0.1]]) synth.playTone(freq, now, 0.55, volume, 0, 'horn', null, 0, { echo: 0.2 });
    synth.playNoise(now, 0.06, 0.4, null, 700, 'bandpass', 1);
}

export function playJump(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 8; i++) synth.playTone(330 + i * 62, now + i * 0.02, 0.03, 0.15, 0, 'whistle', null, 0, dry);
    synth.playNoise(now, 0.05, 0.2, null, 1600, 'bandpass', 1.2);
}

export function playLand(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.07, 0.42, null, 620, 'bandpass', 1);
    synth.playNoise(now + 0.02, 0.05, 0.2, null, 2400, 'bandpass', 1.4);
}

/** Flat on the face: first the tumble, then what one says about it. */
export function playFall(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    [0, 0.09, 0.17, 0.3].forEach((after, i) => synth.playNoise(now + after, 0.08, 0.44 - i * 0.04, null, 720 - i * 90, 'bandpass', 1));
    tones(synth, now, [[0, 740, 0.05], [0.07, 587, 0.05], [0.14, 466, 0.05], [0.21, 349, 0.07]], 'whistle', 0.17);
    shout(synth, 0.36, { pitch: 233, to: 147, length: 0.34, volume: 0.17, vowel: 'u' });
}

/** A belly on beer. */
export function playSlide(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 14; i++) synth.playNoise(now + i * 0.045, 0.07, 0.36 - i * 0.02, null, 2300 - i * 95, 'bandpass', 1.6);
    for (let i = 0; i < 12; i++) synth.playTone(1320 - i * 66, now + i * 0.05, 0.05, 0.12, 0, 'whistle', null, 0, dry);
}

/** Five mugs, one after the other. */
export function playMugs(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    [0, 0.09, 0.15, 0.28, 0.37].forEach((after, i) => {
        synth.playTone(1760 + i * 190, now + after, 0.1, 0.16, 0, 'vibes', null, 0, dry);
        synth.playNoise(now + after, 0.05, 0.3, null, 4600 - i * 300, 'bandpass', 1.8);
    });
    synth.playNoise(now + 0.05, 0.5, 0.26, null, 1900, 'bandpass', 0.8);
}

/** "One more song!": and he already has an arm around you. */
export function playHug(synth) {
    [0, 0.34, 0.68, 1.02].forEach((after, i) => shout(synth, after, { pitch: [196, 220, 247, 220][i], length: 0.3, volume: 0.15, vowel: ['o', 'a', 'o', 'a'][i] }));
}

/** A belly, a drum or a cow: whatever it was, it has sent you back. */
export function playBoing(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 14; i++) synth.playTone(190 + Math.abs(Math.sin(i * 0.9)) * (300 - i * 16), now + i * 0.04, 0.045, 0.2 - i * 0.009, 0, 'lead', null, 0, dry);
    synth.playNoise(now, 0.06, 0.4, null, 900, 'bandpass', 1);
}

export function playSticky(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 6; i++) {
        synth.playNoise(now + i * 0.2, 0.04, 0.3, null, 1000 + (i % 2) * 700, 'bandpass', 4);
        synth.playTone(420 + (i % 2) * 160, now + i * 0.2 + 0.03, 0.06, 0.14, 0, 'whistle', null, 0, dry);
    }
}

export function playHonk(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    [0, 0.17].forEach((after) => { for (let i = 0; i < 4; i++) synth.playTone(620 - i * 60, now + after + i * 0.028, 0.035, 0.24, 0, 'lead', null, 0, dry); synth.playNoise(now + after, 0.1, 0.2, null, 1500, 'bandpass', 2.4); });
}

/** A stitch in the side, and no breath to say so. */
export function playStitch(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    [0, 0.42, 0.84, 1.26].forEach((after) => { synth.playNoise(now + after, 0.16, 0.24, null, 1900, 'bandpass', 1); synth.playNoise(now + after + 0.2, 0.17, 0.2, null, 900, 'bandpass', 1); });
    shout(synth, 0.02, { pitch: 294, to: 196, length: 0.26, volume: 0.16, vowel: 'a' });
}

/** A station: somebody has a bell, and the time is chalked up. */
export function playSplit(synth, faster) {
    const now = at(synth, 0);
    if (now === null) return;
    tones(synth, now, [[0, 1319, 0.3], [0.02, 1976, 0.24], [0.16, faster ? 1760 : 1175, 0.4]], 'vibes', 0.2, { echo: 0.2 });
}

/** The tape at the line: it has been waiting for this since yesterday. */
export function playRip(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 7; i++) synth.playNoise(now + i * 0.018, 0.03, 0.4 - i * 0.03, null, 1300 + i * 420, 'bandpass', 1.3);
    synth.playNoise(now + 0.13, 0.05, 0.4, null, 3300, 'bandpass', 0.9);
}

/** Hop, hop, hop: whoever stands beside the way. */
export function playHopp(synth, pan = 0) {
    [0, 0.16, 0.32].forEach((after, i) => shout(synth, after, { pitch: 262 + i * 18, length: 0.09, volume: 0.1, vowel: 'o', pan }));
}

// --- Behind the line --------------------------------------------------------------------------------------------------------

/** In, out, in, out, and a bit slower every time. */
export function playPant(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    [0, 0.34, 0.72, 1.16, 1.66].forEach((after, i) => { synth.playNoise(now + after, 0.14, 0.24 - i * 0.02, null, 1700, 'bandpass', 1); synth.playNoise(now + after + 0.17, 0.17, 0.26 - i * 0.02, null, 850, 'bandpass', 1); });
}

/** Squeak, squeak: the fire brigade is coming. */
export function playBarrow(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 6; i++) {
        synth.playTone(1480 + (i % 2) * 310, now + i * 0.25, 0.09, 0.12, 0, 'whistle', null, 0, dry);
        synth.playNoise(now + i * 0.25 + 0.12, 0.05, 0.2, null, 1200, 'bandpass', 1.4);
    }
}

/** A tablecloth, shaken out once. */
export function playCloth(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 5; i++) synth.playNoise(now + i * 0.03, 0.06, 0.34 - i * 0.04, null, 1100 + i * 320, 'bandpass', 1);
    shout(synth, 0.3, { pitch: 262, to: 233, length: 0.16, volume: 0.12, vowel: 'o' });
}
