// What the jury sounds like while it makes up its mind. As with the tricks, everything
// sits above what a phone speaker can play, or has its rasp up there.

import { at, playSmooch, playSnore } from '../trickSounds.js';
import { flightTime, LETTER } from './director.js';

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
    synth.playTone(330, now, 0.05, 0.24, 0, 'woodblock');
    synth.playNoise(now, 0.03, 0.2, null, 1100, 'bandpass');
}

/** The roll before the last card, getting louder. */
export function drumroll(synth, delay = 0, duration = 0.9) {
    const now = at(synth, delay);
    if (now === null) return;
    const strokes = Math.round(duration / 0.038);
    for (let i = 0; i < strokes; i++) {
        synth.playDrum(200, now + i * 0.038, 0.05, 0.06 + (0.16 * i) / strokes, null, 'snare');
    }
}

// ---------------------------------------------------------------------------
// Thinking and reacting
// ---------------------------------------------------------------------------
export const snore = (synth, delay = 0) => playSnore(synth, delay);
export const kiss = (synth, delay = 0) => playSmooch(synth, delay);

/** A run of short notes: [[after, frequency, length], ...]. */
function run(synth, delay, notes, inst, volume, options = { echo: 0.04 }) {
    const now = at(synth, delay);
    if (now === null) return;
    notes.forEach(([after, freq, length]) => synth.playTone(freq, now + after, length, volume, 0, inst, null, 0, options));
}

/** Paper: Clara goes through her notes. */
export function rustle(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    [0, 0.07, 0.62, 0.70].forEach((after, i) => synth.playNoise(now + after, 0.06, 0.24, null, i % 2 ? 3400 : 2400, 'bandpass', 0.9));
}

/** Svetlana can hardly keep her eyes open. */
export function yawn(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    [523, 587, 659, 622, 554, 494, 440].forEach((freq, i) => {
        synth.playTone(freq, now + i * 0.11, 0.14, 0.17, 0, 'erhu', null, 0, { echo: 0 });
    });
    synth.playNoise(now + 0.1, 0.6, 0.06, null, 1500, 'bandpass', 1);
}

export const yippee = (synth, delay = 0) => run(synth, delay,
    [[0, 784, 0.07], [0.08, 1047, 0.07], [0.16, 1319, 0.07], [0.24, 1568, 0.22]], 'whistle', 0.2);

/** Thumb up, with a click of the fingers. */
export function snap(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    synth.playNoise(now, 0.02, 0.5, null, 2100, 'bandpass', 4);
    synth.playTone(1175, now + 0.03, 0.09, 0.14, 0, 'marimba');
}

/** "Tut, tut, tut." */
export function tut(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    [0, 0.2, 0.4].forEach((after) => {
        synth.playNoise(now + after, 0.03, 0.4, null, 1700, 'bandpass', 2.5);
        synth.playTone(1480, now + after, 0.03, 0.12, 0, 'marimba', null, 0, { echo: 0 });
    });
}

export function slap(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    synth.playNoise(now, 0.05, 0.4, null, 1300, 'bandpass', 0.8);
    synth.playDrum(260, now, 0.06, 0.2, null, 'clap');
}

/** Clara's whistle, with the pea rattling in it. */
export function referee(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    [0, 0.17].forEach((start, i) => {
        const pulses = i ? 13 : 4;
        for (let k = 0; k < pulses; k++) {
            synth.playTone(k % 2 ? 2350 : 2140, now + start + k * 0.028, 0.03, 0.15, 0, 'whistle', null, 0, { echo: 0 });
        }
        synth.playNoise(now + start, pulses * 0.028, 0.07, null, 2300, 'bandpass', 2);
    });
}

/** Dieter laughs from the belly. */
export function hohoho(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    [262, 247, 233, 208].forEach((freq, i) => {
        synth.playTone(freq, now + i * 0.17, 0.11, 0.3, 0, 'horn', null, 0.3, { echo: 0.03 });
        synth.playTone(freq * 2, now + i * 0.17, 0.09, 0.14, 0, 'brass', null, 0.3, { echo: 0 });
        synth.playNoise(now + i * 0.17, 0.05, 0.10, null, 900, 'bandpass', 2);
    });
}

export function grumble(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    [196, 185, 196, 165, 156].forEach((freq, i) => {
        synth.playTone(freq, now + i * 0.10, 0.09, 0.28, 0, 'brass', null, 0.2, { echo: 0 });
        synth.playNoise(now + i * 0.10, 0.06, 0.10, null, 700, 'bandpass', 3);
    });
}

/** Down he goes: a slide whistle. */
export const sink = (synth, delay = 0) => run(synth, delay,
    Array.from({ length: 12 }, (_, i) => [i * 0.055, 880 * 0.93 ** i, 0.06]), 'whistle', 0.17, { echo: 0 });

export const giggle = (synth, delay = 0) => run(synth, delay,
    [[0, 988, 0.05], [0.09, 880, 0.05], [0.18, 1047, 0.05], [0.27, 932, 0.05], [0.36, 831, 0.09]], 'erhu', 0.18);

export function sigh(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    synth.playNoise(now, 0.45, 0.16, null, 1400, 'bandpass', 1);
    [622, 587, 523, 466].forEach((freq, i) => synth.playTone(freq, now + i * 0.1, 0.12, 0.13, 0, 'erhu', null, 0, { echo: 0 }));
}

/** The fan flies open. */
export function fanSnap(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    for (let i = 0; i < 6; i++) synth.playNoise(now + i * 0.018, 0.016, 0.3, null, 1500 + i * 350, 'bandpass', 2);
    synth.playNoise(now + 0.12, 0.03, 0.5, null, 2600, 'bandpass', 1.5);
}

/** "Aaah..." up, and over. */
export const swoon = (synth, delay = 0) => run(synth, delay, [
    [0, 659, 0.1], [0.1, 784, 0.1], [0.2, 932, 0.34], [0.56, 880, 0.09], [0.65, 831, 0.09], [0.74, 784, 0.09],
    [0.86, 698, 0.07], [0.93, 587, 0.07], [1.0, 466, 0.07], [1.07, 370, 0.07]
], 'erhu', 0.2, { echo: 0.08 });

/** ...and there she lies. */
export function thump(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    synth.playDrum(90, now, 0.16, 0.38, null, 'kick');
    synth.playNoise(now, 0.09, 0.32, null, 700, 'bandpass', 0.8);
    synth.playTone(1568, now + 0.2, 0.3, 0.1, 0, 'marimba'); // something of hers rolls away
    synth.playTone(1568, now + 0.36, 0.2, 0.07, 0, 'marimba');
}

// ---------------------------------------------------------------------------
// Voices: everybody chatters in their own, a syllable for every other letter
// ---------------------------------------------------------------------------
const VOICES = {
    clara: { inst: 'whistle', pitches: [880, 988, 784, 1047, 880], volume: 0.13, length: 0.04 },
    dieter: { inst: 'horn', pitches: [247, 220, 262, 208, 233], volume: 0.30, length: 0.05 },
    svetlana: { inst: 'erhu', pitches: [587, 523, 622, 494, 554], volume: 0.17, length: 0.055 }
};

export function chatter(synth, delay = 0, { id = 'clara', text = 'PURE RHYTHM!' } = {}) {
    const now = at(synth, delay);
    if (now === null) return;
    const { inst, pitches, volume, length } = VOICES[id];
    for (let i = 0; i < text.length; i += 2) {
        if (!/[A-Z]/.test(text.slice(i, i + 2))) continue; // a breath
        const last = i >= text.length - 3;
        const freq = pitches[(text.charCodeAt(i) + i) % pitches.length] * (last && text.endsWith('!') ? 1.19 : last ? 0.84 : 1);
        synth.playTone(freq, now + i * LETTER, length, volume, 0, inst, null, 0, { echo: 0 });
        if (id === 'dieter') synth.playNoise(now + i * LETTER, 0.03, 0.10, null, 1000, 'bandpass', 2);
    }
}

// ---------------------------------------------------------------------------
// The band: it plays the cards. Clara's in F, Dieter's in B flat, Svetlana's on C7, which
// wants to go home; the total takes it there, or not.
// ---------------------------------------------------------------------------
const hertz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const SEATS = [
    { bass: 41, chord: [57, 60, 65], top: 72 },
    { bass: 46, chord: [58, 62, 65], top: 74 },
    { bass: 48, chord: [58, 60, 64], top: 76 }
];

function chord(synth, now, { bass, chord: tones }, length, volume, inst = 'brass') {
    synth.playTone(hertz(bass), now, length, 0.24, 0, 'bass');
    tones.forEach((midi) => synth.playTone(hertz(midi), now, length, volume, 0, inst));
}

/** The suspense between two cards: a clock, and a tuba that creeps up under it. */
export function clock(synth, delay = 0, step = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    synth.playTone(step % 2 ? 620 : 780, now, 0.04, 0.09, 0, 'woodblock', null, 0, { echo: 0 });
    synth.playTone(hertz(41 + step), now, 0.12, 0.13, 0, 'bass', null, 0, { echo: 0 });
}

/** What the band thinks of a card: `seat` 0 to 2, `level` as in director.js. */
export function verdict(synth, delay = 0, { seat = 0, level = 'happy' } = {}) {
    const now = at(synth, delay);
    if (now === null) return;
    const home = SEATS[seat];
    const { top } = home;
    const lead = (midi, after, length, volume = 0.26, inst = 'trumpet') => synth.playTone(hertz(midi), now + after, length, volume, 0, inst);
    if (level === 'wild') {
        [0, 0.08, 0.16].forEach((after) => lead(top, after, 0.06));
        lead(top + (seat === 2 ? 3 : 4), 0.25, 0.42, 0.3);
        chord(synth, now + 0.25, home, 0.42, 0.13);
        synth.playDrum(110, now + 0.25, 0.14, 0.24, null, 'kick');
        synth.playDrum(260, now + 0.25, 0.10, 0.18, null, 'clap');
    } else if (level === 'happy') {
        lead(top - 3, 0, 0.09);
        lead(top, 0.11, 0.32);
        chord(synth, now + 0.11, home, 0.3, 0.11);
        synth.playDrum(260, now + 0.11, 0.08, 0.14, null, 'clap');
    } else if (level === 'fair') {
        lead(top - 7, 0, 0.3, 0.24, 'horn');
        chord(synth, now, home, 0.28, 0.10, 'horn');
    } else {
        const fall = level === 'poor' ? [0, -1, -3] : [0, -1, -2, -3, -6];
        fall.forEach((step, i) => lead(top - 12 + step, i * 0.13, i === fall.length - 1 ? 0.4 : 0.13, 0.28, 'horn'));
        if (level === 'awful') synth.playTone(hertz(29 + seat), now + 0.52, 0.4, 0.3, 0, 'bass');
    }
}

/** It passes point after point on its way up. */
export function climb(synth, delay = 0, score = 10) {
    const now = at(synth, delay);
    if (now === null) return;
    synth.playNoise(now, 0.05, 0.4, null, 900, 'bandpass', 1); // the hammer
    synth.playDrum(90, now, 0.12, 0.4, null, 'kick');
    for (let point = 1; point <= score; point++) {
        const t = (1 - Math.sqrt(1 - point / Math.max(point, score))) * flightTime(score);
        synth.playTone(hertz(64 + point * 2), now + t, 0.05, 0.15, 0, 'marimba', null, 0, { echo: 0 });
    }
}

/** The bell at the top. */
export function bell(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    [0, 0.12, 0.24].forEach((after) => {
        [[1865, 0.16], [2794, 0.09], [3951, 0.05]].forEach(([freq, volume]) => synth.playTone(freq, now + after, 0.5, volume, 0, 'marimba'));
    });
}

/** The band brings it home: a Tusch, a nod, or nothing of the sort. */
export function total(synth, delay = 0, score = 10) {
    const now = at(synth, delay);
    if (now === null) return;
    const lead = (midi, after, length, volume = 0.27) => synth.playTone(hertz(midi), now + after, length, volume, 0, 'trumpet');
    const full = (after, length) => {
        chord(synth, now + after, { bass: 41, chord: [57, 60, 65, 69] }, length, 0.13);
        synth.playDrum(110, now + after, 0.14, 0.26, null, 'kick');
        synth.playDrum(260, now + after, 0.10, 0.18, null, 'clap');
    };
    if (score >= 8) {
        [0, 0.11, 0.22].forEach((after) => lead(72, after, 0.09));
        lead(77, 0.33, 0.2);
        full(0.33, 0.2);
        if (score >= 9.5) {
            lead(72, 0.56, 0.1);
            lead(77, 0.68, 0.1);
            lead(81, 0.80, 0.8, 0.3);
            full(0.80, 0.8);
        } else {
            lead(81, 0.56, 0.5, 0.3);
            full(0.56, 0.5);
        }
    } else if (score >= 5) {
        lead(72, 0, 0.14, 0.22);
        lead(69, 0.16, 0.14, 0.22);
        lead(65, 0.32, 0.4, 0.24);
        chord(synth, now + 0.32, { bass: 41, chord: [57, 60] }, 0.4, 0.10, 'horn');
    } else {
        synth.playSadTromboneSFX();
    }
}
