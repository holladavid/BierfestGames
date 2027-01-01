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
        for (let i = 0; i < 5; i++) synth.playNoise(now + after + i * 0.018, 0.022, 0.3, null, 1700 + i * 260, 'bandpass', 3);
    });
}

/** The fly of the house takes off, on her way from one side to the other (`from`, `to`: -1 to 1). An octave above a real one: a phone would not know that there is a fly. */
export function playBuzz(synth, from = -0.2, to = 0.2, seconds = 0.45) {
    const now = at(synth, 0.05);
    if (now === null) return;
    const many = Math.max(3, Math.round(seconds / 0.05));
    for (let i = 0; i < many; i++) {
        const p = i / (many - 1);
        synth.playTone(494 + Math.sin(i * 1.3) * 52 + p * 150, now + i * 0.05, 0.05, 0.13 - p * 0.055, 0, 'lead', null, 0, { echo: 0, pan: from + (to - from) * p });
    }
}

/** So many beer mats are put on the table, one after the other. */
export function playDeal(synth, many = 3, apart = 1 / 12) {
    const now = at(synth, 0.04);
    if (now === null) return;
    for (let i = 0; i < many; i++) {
        synth.playNoise(now + i * apart, 0.03, 0.26, null, 1500 + (i % 3) * 260, 'bandpass', 1.3);
        synth.playTone(196 + i * 9, now + i * apart, 0.035, 0.2, 0, 'woodblock');
    }
}

/** Somebody leafs through a thin booklet: page after page, each a little quicker, and then the back of it on the table. */
export function playLeaves(synth, many = 4) {
    let now = at(synth, 0.02);
    if (now === null) return;
    for (let i = 0; i < many; i++) {
        synth.playNoise(now, 0.05, 0.16, null, 2400 + (i % 2) * 700, 'bandpass', 1.1);
        synth.playNoise(now + 0.05, 0.02, 0.24, null, 3600, 'bandpass', 2);
        now += 0.13 - i * 0.015;
    }
    synth.playNoise(now, 0.05, 0.2, null, 900, 'bandpass', 1.2);
    synth.playTone(175, now, 0.05, 0.18, 0, 'woodblock');
}

/** A heavy slate comes down on two ropes: they run over the beam, and `lands` seconds later it hangs. */
export function playHang(synth, lands = 0.35) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 6; i++) synth.playNoise(now + (i / 6) * lands, 0.04, 0.12 + i * 0.02, null, 700 + (i % 2) * 260, 'bandpass', 5);
    synth.playDrum(96, now + lands, 0.16, 0.25, null, 'kick');
    synth.playTone(147, now + lands, 0.09, 0.24, 0, 'woodblock');
    synth.playNoise(now + lands, 0.05, 0.2, null, 520, 'bandpass', 1.4);
    for (let i = 0; i < 7; i++) synth.playTone(330 - Math.abs(3 - i) * 22, now + lands + 0.14 + i * 0.035, 0.035, 0.09 - i * 0.008, 0, 'horn', null, 0, { echo: 0 }); // the ropes complain
}

/** Chalk on slate for so many seconds: strokes, now and then one that goes through your teeth. */
export function playChalk(synth, delay = 0, seconds = 0.6) {
    const now = at(synth, delay);
    if (now === null) return;
    const strokes = Math.round(seconds / 0.055);
    for (let i = 0; i < strokes; i++) {
        synth.playNoise(now + i * 0.055, 0.03, 0.2 + 0.09 * (i % 3 === 0), null, 2300 + ((i * 7) % 5) * 330, 'bandpass', 4);
    }
    if (strokes > 6) synth.playTone(2637, now + seconds * 0.7, 0.05, 0.035, 0, 'whistle', null, 0, { echo: 0 });
}

/** The cat of the house has something to say, and she says it only once. */
export function playMeow(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    [[0, 622, 0.07], [0.06, 740, 0.09], [0.14, 831, 0.12], [0.25, 740, 0.1], [0.34, 587, 0.14]].forEach(([after, freq, length]) => synth.playTone(freq, now + after, length, 0.17, 0, 'erhu', null, 0, { echo: 0.08 }));
}
