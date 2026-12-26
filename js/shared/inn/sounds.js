// The sounds of the festival office and of the slate: a stamp, a pencil, chalk.
import { at } from '../trickSounds.js';

/** Wood on paper on wood. */
export function playStamp(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    synth.playDrum(170, now, 0.09, 0.3, null, 'kick');
    synth.playNoise(now, 0.035, 0.3, null, 900, 'bandpass', 1.2);
    synth.playTone(247, now, 0.05, 0.22, 0, 'woodblock');
    synth.playNoise(now + 0.13, 0.05, 0.1, null, 2600, 'bandpass', 2); // and it comes off the paper again
}

/** A red pencil, twice across a name. */
export function playStrike(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    [0, 0.14].forEach((after) => {
        for (let i = 0; i < 5; i++) synth.playNoise(now + after + i * 0.018, 0.022, 0.24, null, 1700 + i * 260, 'bandpass', 3);
    });
}

/** Chalk on slate for so many seconds: strokes, now and then one that goes through your teeth. */
export function playChalk(synth, delay = 0, seconds = 0.6) {
    const now = at(synth, delay);
    if (now === null) return;
    const strokes = Math.round(seconds / 0.055);
    for (let i = 0; i < strokes; i++) {
        synth.playNoise(now + i * 0.055, 0.03, 0.15 + 0.08 * (i % 3 === 0), null, 2300 + ((i * 7) % 5) * 330, 'bandpass', 4);
    }
    if (strokes > 6) synth.playTone(2637, now + seconds * 0.7, 0.05, 0.035, 0, 'whistle', null, 0, { echo: 0 });
}
