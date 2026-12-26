// The noises of the rituals, synthesised on the spot like those of the tricks (trickSounds.js):
// kept above 400 Hz where it matters, for the speakers of a phone.
import { at } from '../../trickSounds.js';
import { shout } from '../../tent/tentSounds.js';

const dry = { echo: 0 };
/** Calls play(now) with the audio time, or nobody if there is no sound. */
const when = (play) => (synth) => {
    const now = at(synth, 0);
    if (now !== null) play(synth, now);
};
const slide = (synth, now, from, to, seconds, volume, voice = 'whistle', steps = 8) => {
    for (let i = 0; i < steps; i++) {
        synth.playTone(from * (to / from) ** (i / (steps - 1)), now + (i / steps) * seconds, seconds / steps + 0.01, volume, 0, voice, null, 0, dry);
    }
};

/** Air out of a cushion: long, thin and embarrassing. */
export const whoopee = when((synth, now) => {
    for (let i = 0; i < 15; i++) synth.playTone(420 - i * 14 + (i % 2) * 60, now + i * 0.036, 0.03, 0.25 - i * 0.008, 0, 'lead', null, 0, dry);
    synth.playNoise(now, 0.55, 0.22, null, 1500, 'bandpass', 2);
});
export const pat = when((synth, now) => synth.playNoise(now, 0.07, 0.55, null, 800, 'bandpass', 1.2));
export const creak = when((synth, now) => slide(synth, now, 420, 560, 0.22, 0.13, 'lead', 9));
export const sigh = when((synth, now) => { slide(synth, now, 620, 380, 0.4, 0.1); synth.playNoise(now, 0.4, 0.06, null, 1800, 'bandpass', 1); });

/** Steel leaves the sheath. */
export const shing = when((synth, now) => {
    synth.playNoise(now, 0.22, 0.13, null, 6500, 'highpass');
    [2093, 2794, 3520].forEach((freq, i) => synth.playTone(freq, now + 0.05 + i * 0.03, 0.35, 0.07, 0, 'marimba'));
});
export const gulp = when((synth, now) => { slide(synth, now, 520, 230, 0.13, 0.2, 'whistle', 6); synth.playDrum(110, now + 0.1, 0.08, 0.16, null, 'kick'); });
export const pop = when((synth, now) => { slide(synth, now, 380, 1150, 0.06, 0.2, 'whistle', 4); synth.playNoise(now + 0.05, 0.03, 0.2, null, 2400, 'bandpass', 2); });
export const plop = when((synth, now) => slide(synth, now, 900, 420, 0.08, 0.18, 'whistle', 5));
export const tada = when((synth, now) => [523.25, 659.25, 783.99].forEach((freq) => {
    synth.playTone(freq, now, 0.09, 0.09, 0, 'trumpet');
    synth.playTone(freq, now + 0.14, 0.4, 0.1, 0, 'trumpet');
}));
export const burp = when((synth, now) => {
    for (let i = 0; i < 9; i++) synth.playTone(150 + (i % 2) * 40 - i * 4, now + i * 0.035, 0.03, 0.22, 0, 'lead', null, 0, dry);
    synth.playNoise(now, 0.32, 0.18, null, 620, 'bandpass', 2);
});

export const swish = when((synth, now) => synth.playNoise(now, 0.16, 0.12, null, 3400, 'bandpass', 1.4));
export const tingle = when((synth, now) => { synth.playTone(2093, now, 0.3, 0.1, 0, 'marimba'); synth.playTone(3136, now + 0.05, 0.4, 0.09, 0, 'marimba'); });
/** The fan club has seen it too. */
export const shriek = (synth) => {
    shout(synth, 0, { pitch: 620, to: 700, length: 0.5, volume: 0.11, vowel: 'a', pan: -0.6 });
    shout(synth, 0.12, { pitch: 540, to: 640, length: 0.55, volume: 0.09, vowel: 'e', pan: 0.6 });
};

export const rip = when((synth, now) => [0, 0.05, 0.09].forEach((after, i) => synth.playNoise(now + after, 0.05, 0.2 - i * 0.04, null, 2600 - i * 500, 'bandpass', 1.5)));
export const munch = when((synth, now) => [0, 0.045].forEach((after) => synth.playNoise(now + after, 0.035, 0.6, null, 1500, 'bandpass', 2.2)));
export const breeze = when((synth, now) => synth.playNoise(now, 0.7, 0.24, null, 1000, 'bandpass', 1));
/** Two flies come to a sudden end. */
export const flyDown = when((synth, now) => { slide(synth, now, 1500, 500, 0.3, 0.07, 'lead', 12); synth.playTone(1760, now + 0.34, 0.05, 0.1, 0, 'marimba'); });

/** ...or not. */
export const flyUp = when((synth, now) => slide(synth, now, 500, 1300, 0.2, 0.09, 'lead', 9));

export const om = (synth) => shout(synth, 0, { pitch: 117, to: 117, length: 1.1, volume: 0.2, vowel: 'o' });
export const rise = when((synth, now) => [392, 523.25, 587.33, 783.99].forEach((freq, i) => synth.playTone(freq, now + i * 0.13, 0.5, 0.06, 0, 'flute')));
export const thud = when((synth, now) => { synth.playDrum(110, now, 0.16, 0.4, null, 'kick'); synth.playNoise(now, 0.12, 0.3, null, 480, 'lowpass'); });

/** A power chord: root, fifth and octave through a tired amplifier. */
export const chord = (root) => when((synth, now) => [1, 1.5, 2, 3].forEach((ratio, i) =>
    synth.playTone(root * ratio, now, 0.42, 0.12 - i * 0.02, i, i % 2 ? 'brass' : 'lead', null, 0, { echo: 0.2 })));
export const twang = when((synth, now) => { slide(synth, now, 700, 180, 0.3, 0.12, 'lead', 9); synth.playNoise(now + 0.28, 0.1, 0.24, null, 1200, 'bandpass', 1); });

export const inhale = (n) => (synth) => shout(synth, 0, { pitch: 230 + n * 45, to: 300 + n * 50, length: 0.2 + n * 0.05, volume: 0.13 + n * 0.02, vowel: 'a' });
export const sneeze = (synth) => {
    shout(synth, 0, { pitch: 340, to: 170, length: 0.35, volume: 0.24, vowel: 'e' });
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.32, 0.4, null, 2200, 'bandpass', 0.8);
    synth.playDrum(110, now, 0.14, 0.3, null, 'kick');
};

export const tick = (high) => when((synth, now) => synth.playTone(high ? 1568 : 1175, now, 0.03, 0.13, 0, 'marimba', null, 0, dry));
/** The horn of an old bus, twice. */
export const honk = when((synth, now) => [0, 0.26].forEach((after) => [349.23, 440].forEach((freq) =>
    synth.playTone(freq, now + after, after ? 0.34 : 0.18, 0.18, 0, 'brass', null, 0, { echo: 0.1 }))));
export const engine = when((synth, now) => { for (let i = 0; i < 22; i++) synth.playTone(82 + (i % 2) * 14, now + i * 0.05, 0.045, 0.13 * Math.sin(((i + 1) / 23) * Math.PI), 0, 'lead', null, 0, dry); synth.playNoise(now, 1.1, 0.08, null, 500, 'bandpass', 1); });
export const grumble = (synth) => { shout(synth, 0, { pitch: 150, to: 120, length: 0.16, volume: 0.17, vowel: 'e' }); shout(synth, 0.2, { pitch: 165, to: 105, length: 0.3, volume: 0.18, vowel: 'o' }); };

export const clinks = when((synth, now) => [2093, 2349, 2637, 1976].forEach((freq, i) => synth.playTone(freq, now + i * 0.028, 0.14, 0.07, 0, 'marimba')));
export const heave = (synth) => shout(synth, 0, { pitch: 233, to: 262, length: 0.18, volume: 0.13, vowel: 'u' });

/** Faster than anybody can listen. */
export const babble = when((synth, now) => { for (let i = 0; i < 13; i++) synth.playTone([523, 659, 587, 740, 622, 830, 698][i % 7], now + i * 0.062, 0.045, 0.12, 0, 'whistle', null, 0, dry); });
export const gavel = when((synth, now) => { synth.playDrum(900, now, 0.05, 0.28, null, 'woodblock'); synth.playDrum(110, now, 0.09, 0.2, null, 'kick'); });

export const pour = when((synth, now) => { for (let i = 0; i < 9; i++) synth.playTone(500 + ((i * 5) % 7) * 70, now + i * 0.1, 0.05, 0.08, 0, 'whistle', null, 0, dry); synth.playNoise(now, 0.95, 0.09, null, 2400, 'bandpass', 1.5); });
export const squeal = when((synth, now) => { [1318, 1568, 1318].forEach((freq, i) => synth.playTone(freq, now + i * 0.09, 0.08, 0.13, 0, 'whistle')); });
export const grow = when((synth, now) => slide(synth, now, 300, 900, 0.45, 0.13, 'whistle', 12));

export const puff = when((synth, now) => { for (let i = 0; i < 6; i++) synth.playTone(330 - i * 12 + (i % 2) * 50, now + i * 0.034, 0.03, 0.22, 0, 'lead', null, 0, dry); synth.playNoise(now, 0.22, 0.13, null, 1000, 'bandpass', 2); });
export const bliss = (synth) => shout(synth, 0, { pitch: 392, to: 330, length: 0.6, volume: 0.13, vowel: 'a' });

export const bone = when((synth, now) => { synth.playNoise(now, 0.02, 0.5, null, 2800, 'bandpass', 1.5); synth.playDrum(1400, now, 0.03, 0.3, null, 'rim'); synth.playNoise(now + 0.05, 0.02, 0.3, null, 2000, 'bandpass', 1.5); });
/** A crate of beer is pushed under somebody, who hops onto it. */
export const crate = when((synth, now) => {
    synth.playNoise(now, 0.16, 0.24, null, 900, 'bandpass', 1.2);
    [0, 0.05, 0.11].forEach((at, i) => synth.playTone(2300 + i * 330, now + 0.03 + at, 0.05, 0.07, 0, 'marimba', null, 0, dry)); // the bottles
    synth.playDrum(170, now + 0.3, 0.1, 0.34, null, 'drum');
    synth.playNoise(now + 0.3, 0.05, 0.26, null, 1300, 'bandpass', 1.5);
});
export const next = (synth) => shout(synth, 0, { pitch: 165, to: 150, length: 0.3, volume: 0.22, vowel: 'e' });

export const snap = when((synth, now) => { synth.playNoise(now, 0.03, 0.3, null, 3200, 'bandpass', 1.5); synth.playTone(660, now, 0.04, 0.12, 0, 'pluck', null, 0, dry); });
/** The smallest yodel in the world. */
export const smallYodel = when((synth, now) => [[523.25, 0], [880, 0.12], [698.46, 0.24]].forEach(([freq, after]) => synth.playTone(freq, now + after, 0.12, 0.09, 0, 'whistle')));
export const rumble = when((synth, now) => { for (let i = 0; i < 9; i++) { synth.playNoise(now + i * 0.07, 0.09, 0.08 + i * 0.03, null, 420 + (i % 3) * 90, 'bandpass', 1); synth.playDrum(110, now + i * 0.07, 0.07, 0.06 + i * 0.02, null, 'kick'); } });
export const whump = when((synth, now) => { synth.playNoise(now, 0.4, 0.42, null, 700, 'lowpass'); synth.playNoise(now, 0.5, 0.12, null, 3800, 'highpass'); synth.playDrum(110, now, 0.16, 0.4, null, 'kick'); });

export const blank = when((synth, now) => { synth.playTone(233, now, 0.14, 0.14, 0, 'brass'); synth.playTone(185, now + 0.16, 0.3, 0.14, 0, 'brass'); });
export const jackpot = when((synth, now) => [1046.5, 1318.5, 1568, 2093, 1568, 2093].forEach((freq, i) => synth.playTone(freq, now + i * 0.065, 0.16, 0.12, 0, 'marimba')));
export const bleat = when((synth, now) => { for (let i = 0; i < 9; i++) synth.playTone(i % 2 ? 420 : 500, now + i * 0.042, 0.04, 0.2, 0, 'lead', null, 0, dry); });

export const drip = (n) => when((synth, now) => slide(synth, now, 1000 + n * 120, 1500 + n * 160, 0.05, 0.15, 'whistle', 4));
export const glug = when((synth, now) => [0, 0.14, 0.28, 0.42].forEach((after, i) => slide(synth, now + after, 260 + i * 40, 470 + i * 50, 0.1, 0.18, 'whistle', 5)));
export const boing = when((synth, now) => { for (let i = 0; i < 14; i++) synth.playTone(330 + Math.sin(i * 1.5) * 130, now + i * 0.03, 0.03, 0.14 - i * 0.007, 0, 'pluck', null, 0, dry); });

// --- The hand, and what it takes hold of --------------------------------------------

/** A fingertip on glass or on rubber; every finger has its own note. */
export const tap = (kind, finger) => when((synth, now) => {
    if (kind === 'hose') synth.playTone([392, 440, 523.25, 587.33][finger], now, 0.05, 0.13, 0, 'pluck', null, 0, dry);
    else synth.playTone([1568, 1760, 2093, 2349][finger], now, 0.09, 0.09, 0, 'marimba', null, 0, dry);
    synth.playNoise(now, 0.015, 0.12, null, 2600, 'bandpass', 2);
});
export const clasp = (finger) => when((synth, now) => { synth.playDrum(700 - finger * 70, now, 0.04, 0.2, null, 'woodblock'); synth.playNoise(now, 0.03, 0.14, null, 1100, 'bandpass', 1.5); });
export const squeeze = when((synth, now) => { for (let i = 0; i < 9; i++) synth.playTone(250 + i * 18 + (i % 2) * 24, now + i * 0.03, 0.028, 0.1, 0, 'lead', null, 0, dry); synth.playNoise(now, 0.25, 0.08, null, 900, 'bandpass', 3); });
export const spit = when((synth, now) => { synth.playNoise(now, 0.07, 0.3, null, 3000, 'bandpass', 1); synth.playNoise(now + 0.12, 0.05, 0.24, null, 1300, 'bandpass', 2); });
