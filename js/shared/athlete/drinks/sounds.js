// The noises of the drinks behind the tent; what a ritual already has comes from rituals/sounds.js.
import { at } from '../../trickSounds.js';
import { shout } from '../../tent/tentSounds.js';

const dry = { echo: 0 };
const when = (play) => (synth) => {
    const now = at(synth, 0);
    if (now !== null) play(synth, now);
};

/** Wood on wood, a quarter of a turn. */
export const squeak = when((synth, now) => { for (let i = 0; i < 6; i++) synth.playTone(880 + i * 60 + (i % 2) * 90, now + i * 0.022, 0.022, 0.08, 0, 'lead', null, 0, dry); });
export const cork = when((synth, now) => { synth.playTone(420, now, 0.03, 0.2, 0, 'pluck', null, 0, dry); synth.playTone(1050, now + 0.015, 0.05, 0.22, 0, 'whistle', null, 0, dry); synth.playNoise(now, 0.03, 0.3, null, 1400, 'bandpass', 2); });
/** `gulps` of them, one every `every` seconds. */
export const swallow = (gulps = 4, every = 0.22) => when((synth, now) => {
    for (let g = 0; g < gulps; g++) for (let i = 0; i < 4; i++) synth.playTone(300 + g * 24 + i * 62, now + g * every + i * 0.022, 0.026, 0.17, 0, 'whistle', null, 0, dry);
});
/** The last of it, through a straw. */
export const slurp = (seconds = 0.6) => when((synth, now) => {
    for (let i = 0; i * 0.045 < seconds; i++) {
        synth.playNoise(now + i * 0.045, 0.035, 0.24, null, 900 + ((i * 7) % 5) * 260, 'bandpass', 6);
        synth.playTone(520 + ((i * 5) % 4) * 130, now + i * 0.045, 0.025, 0.07, 0, 'whistle', null, 0, dry);
    }
});
export const ignite = when((synth, now) => { synth.playNoise(now, 0.3, 0.18, null, 900, 'bandpass', 1); synth.playNoise(now + 0.05, 0.25, 0.1, null, 3000, 'highpass'); });
export const inferno = when((synth, now) => {
    for (let i = 0; i < 10; i++) synth.playNoise(now + i * 0.085, 0.12, 0.34 - i * 0.022, null, 520 + (i % 3) * 260, 'bandpass', 0.8);
    synth.playNoise(now, 0.8, 0.12, null, 2600, 'highpass');
});
/** He eats that as well. */
export const crunch = when((synth, now) => { [0, 0.03, 0.055].forEach((after, i) => synth.playNoise(now + after, 0.03, 0.4 - i * 0.08, null, 3800 - i * 700, 'bandpass', 2)); synth.playTone(3136, now, 0.05, 0.06, 0, 'marimba', null, 0, dry); });
export const wink = when((synth, now) => [1568, 2093, 2637].forEach((freq, i) => synth.playTone(freq, now + i * 0.05, 0.16, 0.08, 0, 'marimba')));
/** A hum in the air: something flies that should not. */
export const hover = when((synth, now) => { for (let i = 0; i < 12; i++) synth.playTone(587 + Math.sin(i * 0.9) * 50, now + i * 0.075, 0.08, 0.09, 0, 'flute', null, 0, { echo: 0.3 }); });
export const clatter = when((synth, now) => [0, 0.09, 0.16, 0.21].forEach((after, i) => { synth.playTone([1319, 988, 1175, 880][i], now + after, 0.06, 0.16 - i * 0.03, 0, 'marimba', null, 0, dry); synth.playNoise(now + after, 0.03, 0.26 - i * 0.05, null, 2600, 'bandpass', 2); }));
export const third = when((synth, now) => [392, 554.37, 739.99, 1108.7].forEach((freq, i) => synth.playTone(freq, now + i * 0.08, 0.5, 0.07, 0, 'flute')));
export const rattle = when((synth, now) => synth.playNoise(now, 0.05, 0.3, null, 2200, 'bandpass', 3));
/** Pssshhht! And a good deal of it goes elsewhere. */
export const fizz = when((synth, now) => { synth.playNoise(now, 0.03, 0.5, null, 2400, 'bandpass', 2); synth.playNoise(now + 0.04, 0.6, 0.24, null, 5200, 'highpass'); });
export const crush = when((synth, now) => { synth.playNoise(now, 0.05, 0.5, null, 1800, 'bandpass', 1.5); synth.playNoise(now + 0.06, 0.07, 0.3, null, 2900, 'bandpass', 2); synth.playDrum(150, now, 0.08, 0.35, null, 'kick'); });
export const oi = (synth) => { shout(synth, 0, { pitch: 262, to: 233, length: 0.16, volume: 0.24, vowel: 'o' }); shout(synth, 0.18, { pitch: 294, to: 220, length: 0.22, volume: 0.24, vowel: 'i' }); };
/** Nothing to see here: somebody whistles and looks the other way. */
export const tune = when((synth, now) => [784, 880, 784, 659, 698, 784].forEach((freq, i) => synth.playTone(freq, now + i * 0.17, 0.14, 0.09, 0, 'whistle')));
export const wings = when((synth, now) => { for (let i = 0; i < 7; i++) synth.playNoise(now + i * 0.07, 0.04, 0.12, null, 1500, 'bandpass', 2); synth.playTone(1568, now + 0.4, 0.3, 0.07, 0, 'marimba'); });
export const chimney = when((synth, now) => { synth.playDrum(240, now, 0.05, 0.18, null, 'woodblock'); synth.playNoise(now, 0.18, 0.2, null, 700, 'bandpass', 1.5); });
/** A blind that got away. */
export const blind = when((synth, now) => { for (let i = 0; i < 12; i++) { synth.playNoise(now + i * 0.018, 0.016, 0.26, null, 1000 + i * 130, 'bandpass', 3); synth.playTone(400 + i * 70, now + i * 0.018, 0.018, 0.1, 0, 'pluck', null, 0, dry); } });
export const taste = (synth) => shout(synth, 0, { pitch: 247, to: 294, length: 0.5, volume: 0.14, vowel: 'u' });
export const bid = (n) => (synth) => shout(synth, 0, { pitch: 392 + n * 40, to: 440 + n * 50, length: 0.13, volume: 0.17, vowel: 'i' });
/** Twice as fast as nobody could listen anyway. */
export const chatter = when((synth, now) => { for (let i = 0; i < 30; i++) synth.playTone([587, 784, 698, 880, 740, 988, 831][i % 7] * (1 + i * 0.012), now + i * 0.036, 0.03, 0.12, 0, 'whistle', null, 0, dry); });
export const rocket = when((synth, now) => { for (let i = 0; i < 12; i++) synth.playTone(600 * 1.1 ** i, now + i * 0.03, 0.035, 0.12, 0, 'whistle', null, 0, dry); synth.playNoise(now, 0.45, 0.24, null, 3200, 'highpass'); });
export const blubber = when((synth, now) => { for (let i = 0; i < 9; i++) synth.playTone(330 + ((i * 5) % 6) * 90, now + i * 0.07, 0.04, 0.14, 0, 'whistle', null, 0, dry); });
/** Far away, behind the bins: glass, and a cat that did not expect it. */
export const farAway = when((synth, now) => {
    [2637, 3136, 2093].forEach((freq, i) => synth.playTone(freq, now + i * 0.03, 0.08, 0.05, 0, 'marimba'));
    synth.playNoise(now, 0.1, 0.08, null, 4000, 'highpass');
    for (let i = 0; i < 9; i++) synth.playTone(700 + Math.sin((i / 8) * Math.PI) * 420, now + 0.28 + i * 0.045, 0.05, 0.08, 0, 'lead', null, 0, { echo: 0.25 });
});
export const thaw = when((synth, now) => { for (let i = 0; i < 9; i++) synth.playTone(1200 + ((i * 7) % 5) * 180, now + i * 0.12, 0.04, 0.11, 0, 'whistle', null, 0, { echo: 0.2 }); });
export const flurry = when((synth, now) => [2637, 2349, 2093, 1760, 1568].forEach((freq, i) => synth.playTone(freq, now + i * 0.08, 0.2, 0.05, 0, 'marimba')));
/** Too thick to pour, really. */
export const gloop = when((synth, now) => [0, 0.3, 0.62].forEach((after, i) => { for (let k = 0; k < 5; k++) synth.playTone(260 - k * 26 + i * 30, now + after + k * 0.03, 0.035, 0.2, 0, 'whistle', null, 0, dry); }));
export const lid = when((synth, now) => { synth.playNoise(now, 0.12, 0.2, null, 1900, 'bandpass', 4); synth.playTone(494, now + 0.12, 0.12, 0.14, 0, 'marimba', null, 0, dry); });
export const hic = (pitch = 440) => (synth) => shout(synth, 0, { pitch, to: pitch * 1.5, length: 0.09, volume: 0.19, vowel: 'i' });
