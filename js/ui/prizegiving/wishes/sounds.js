// What the wishes sound like, where the rituals (shared/athlete/rituals/sounds.js) do not have it already.
import { at } from '../../../shared/trickSounds.js';

const dry = { echo: 0 };
const when = (play) => (synth) => {
    const now = at(synth, 0);
    if (now !== null) play(synth, now);
};

/** The chair has waited for this for twenty years: old wood breathes out. */
export const woodSigh = when((synth, now) => {
    for (let i = 0; i < 12; i++) synth.playTone(392 - i * 13, now + i * 0.06, 0.07, 0.17 - i * 0.008, 0, 'horn', null, 0, dry);
    synth.playNoise(now, 0.7, 0.14, null, 900, 'bandpass', 1.4);
});
/** The whole village chews. */
export const munches = when((synth, now) => [0, 0.02, 0.05, 0.07].forEach((after, i) => synth.playNoise(now + after, 0.05, 0.4, null, 900 + i * 260, 'bandpass', 1.6, (i % 2 ? 1 : -1) * 0.5)));
/** One letter, slowly; with a full stop behind the last one. */
export const letter = (n) => when((synth, now) => synth.playTone([523, 587, 659, 587, 698, 659][n % 6], now, 0.08, 0.16, 0, 'whistle', null, 0, dry));
export const fullStop = when((synth, now) => { synth.playDrum(700, now, 0.07, 0.3, null, 'woodblock'); [1046.5, 1318.5, 1568].forEach((freq) => synth.playTone(freq, now + 0.02, 0.6, 0.1, 0, 'marimba')); });
export const clack = when((synth, now) => { synth.playDrum(1300, now, 0.03, 0.34, null, 'rim'); synth.playDrum(900, now + 0.05, 0.03, 0.26, null, 'woodblock'); });
/** From over the mountains, and they did not ask for it. */
export const gale = when((synth, now) => { for (let i = 0; i < 9; i++) synth.playNoise(now + i * 0.2, 0.3, 0.1 + 0.18 * Math.sin((i / 8) * Math.PI), null, 700 + Math.sin(i * 1.9) * 350, 'bandpass', 1.6); });
/** Behind the Alps somebody has to cough. */
export const cough = (loud, pan) => when((synth, now) => [0, 0.17].forEach((after) => { synth.playNoise(now + after, 0.1, 0.34 * loud, null, 1000, 'bandpass', 2, pan); synth.playTone(262, now + after, 0.08, 0.12 * loud, 0, 'horn', null, 0, { echo: 0.4, pan }); }));
/** Eight breaths long, and it does not break off. */
export const release = when((synth, now) => {
    for (let i = 0; i < 44; i++) synth.playTone(250 + Math.sin(i * 0.5) * 26 + i * 4 + (i % 2) * 34, now + i * 0.042, 0.04, 0.2 - i * 0.002, 0, 'lead', null, 0, dry);
    synth.playNoise(now, 1.9, 0.2, null, 1300, 'bandpass', 1.4);
});
export const coo = when((synth, now) => [[0, 587, 0.12], [0.16, 698, 0.2], [0.42, 587, 0.16]].forEach(([after, freq, length]) => synth.playTone(freq, now + after, length, 0.15, 0, 'flute', null, 0, { echo: 0.2 })));
export const flutter = when((synth, now) => { for (let i = 0; i < 7; i++) synth.playNoise(now + i * 0.07, 0.035, 0.24, null, 1500 + (i % 2) * 500, 'bandpass', 1.3, 0.3); });
/** Somebody taps on two shoulders. */
export const knock = when((synth, now) => [0, 0.12].forEach((after) => synth.playDrum(420, now + after, 0.05, 0.3, null, 'woodblock')));
/** Glass, a spring, and the end of a picture. */
export const crunch = when((synth, now) => { synth.playNoise(now, 0.09, 0.5, null, 2600, 'bandpass', 0.9); [2637, 2093, 1760].forEach((freq, i) => synth.playTone(freq, now + 0.03 + i * 0.05, 0.06, 0.12, 0, 'marimba', null, 0, dry)); });
export const sizzle = when((synth, now) => { for (let i = 0; i < 16; i++) synth.playTone(1200 + ((i * 7) % 5) * 180, now + i * 0.11, 0.03, 0.1, 0, 'whistle', null, 0, dry); synth.playNoise(now, 1.7, 0.08, null, 3000, 'bandpass', 1.2); });
export const downhill = when((synth, now) => { for (let i = 0; i < 12; i++) synth.playNoise(now + i * 0.07, 0.08, 0.2, null, 1400 + Math.sin(i * 1.7) * 500, 'bandpass', 1.8, 0.2 - i * 0.07); });
/** He has been waiting since May. */
export const longDrink = when((synth, now) => { for (let i = 0; i < 6; i++) { synth.playTone(360 + i * 34, now + i * 0.15, 0.07, 0.2, 0, 'whistle', null, 0, dry); synth.playTone(250 + i * 26, now + i * 0.15 + 0.06, 0.06, 0.18, 0, 'whistle', null, 0, dry); } });
export const ding = when((synth, now) => { synth.playTone(2093, now, 0.7, 0.2, 0, 'marimba'); synth.playDrum(1100, now, 0.03, 0.3, null, 'rim'); synth.playNoise(now, 0.05, 0.2, null, 2200, 'bandpass', 1.5); });
export const lever = when((synth, now) => { synth.playDrum(500, now, 0.05, 0.3, null, 'woodblock'); synth.playNoise(now + 0.03, 0.03, 0.3, null, 1700, 'bandpass', 2); });
/** The doors of a bus that nobody has ever heard. */
export const doors = when((synth, now) => { synth.playNoise(now, 0.38, 0.3, null, 2800, 'bandpass', 0.8); synth.playDrum(220, now + 0.36, 0.08, 0.3, null, 'kick'); });
export const brakes = when((synth, now) => { for (let i = 0; i < 12; i++) synth.playTone(1480 - i * 28, now + i * 0.04, 0.045, 0.1, 0, 'erhu', null, 0, dry); synth.playNoise(now, 0.45, 0.13, null, 2300, 'bandpass', 2.4); });
/** Heels on a podium, faster and faster: [from s, how many]. */
export const taps = (many, step) => when((synth, now) => { for (let i = 0; i < many; i++) synth.playDrum(i % 2 ? 1300 : 950, now + i * step, 0.03, i % 4 ? 0.22 : 0.34, null, i % 4 ? 'rim' : 'woodblock'); });
export const twoStep = when((synth, now) => [[0, 523], [0.12, 659], [0.24, 784], [0.36, 659], [0.48, 587], [0.6, 698], [0.72, 880], [0.84, 698], [0.96, 523], [1.08, 659], [1.2, 1046.5]].forEach(([after, freq]) => synth.playTone(freq, now + after, 0.1, 0.13, 0, 'accordion', null, 0, dry)));
