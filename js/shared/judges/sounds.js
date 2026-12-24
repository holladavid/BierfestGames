// What the jury sounds like while it makes up its mind. As with the tricks, everything
// sits above what a phone speaker can play, or has its rasp up there.

import { at } from '../trickSounds.js';

/** "Hm-HM": two notes, the second one up (a question) or down (a verdict forming). */
function hum(synth, delay, [first, second], inst, volume) {
    const now = at(synth, delay);
    if (now === null) return;
    synth.playTone(first, now, 0.13, volume, 0, inst, null, 0.2, { echo: 0.05 });
    synth.playTone(second, now + 0.17, 0.26, volume * 1.1, 0, inst, null, 0.5, { echo: 0.08 });
}

export const hmmClara = (synth, delay = 0) => hum(synth, delay, [587.33, 739.99], 'horn', 0.2);
export const hmmDieter = (synth, delay = 0) => hum(synth, delay, [196, 233.08], 'horn', 0.3);
export const hmmSvetlana = (synth, delay = 0) => hum(synth, delay, [659.25, 554.37], 'erhu', 0.16);

/** Clara's pen on the clipboard. */
export function ticks(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    [0, 0.11, 0.22, 0.55].forEach((after) => {
        synth.playNoise(now + after, 0.018, 0.42, null, 2600, 'bandpass', 3);
    });
}

/** Dieter's swig: gluck, gluck, gluck... */
export function gulps(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    for (let i = 0; i < 3; i++) {
        const t = now + i * 0.24;
        synth.playTone(300 + i * 20, t, 0.05, 0.2, 0, 'whistle', null, 0, { echo: 0 });
        synth.playTone(520 + i * 30, t + 0.05, 0.07, 0.17, 0, 'whistle', null, 0, { echo: 0 });
        synth.playNoise(t, 0.06, 0.12, null, 800, 'bandpass', 4);
    }
}

/** ...and aaah. */
export function aah(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    synth.playNoise(now, 0.4, 0.18, null, 1200, 'bandpass', 1.4);
    synth.playTone(392, now, 0.34, 0.18, 0, 'horn', null, 0.6, { echo: 0.05 });
}

/** Svetlana's fan. */
export function whoosh(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    [0, 0.16, 0.32, 0.48].forEach((after, i) => {
        synth.playNoise(now + after, 0.12, 0.27, null, i % 2 === 0 ? 900 : 1400, 'bandpass', 1.2);
    });
}

/** A card put down on the desk. */
export function thud(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    synth.playTone(330, now, 0.05, 0.55, 0, 'woodblock');
    synth.playNoise(now, 0.03, 0.2, null, 1100, 'bandpass');
}

/** The roll before the last card, getting louder. */
export function drumroll(synth, delay = 0, duration = 0.6) {
    const now = at(synth, delay);
    if (now === null) return;
    const strokes = Math.round(duration / 0.038);
    for (let i = 0; i < strokes; i++) {
        synth.playDrum(200, now + i * 0.038, 0.05, 0.06 + (0.16 * i) / strokes, null, 'snare');
    }
}
